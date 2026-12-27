import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const LOGIN_PATTERN = /^[a-z][a-z0-9]{4,8}$/;
const RELAY_LOGIN_PATTERN = /^[a-z][a-z0-9]{2,31}$/;
const LETTERS = "abcdefghjkmnpqrstuvwxyz";
const DIGITS = "23456789";
const AUTH_EMAIL_DOMAIN = "metronlog.app";

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const pick = (source: string, count: number): string[] => {
  const bytes = new Uint8Array(count);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => source[byte % source.length]);
};

/** Senha inicial de 8 caracteres (letras e números), dentro da regra de 6 a 10. */
const generatePassword = (): string => {
  const chars = [...pick(LETTERS, 5), ...pick(DIGITS, 3)];
  const shuffle = new Uint8Array(chars.length);
  crypto.getRandomValues(shuffle);
  for (let index = chars.length - 1; index > 0; index -= 1) {
    const target = shuffle[index] % (index + 1);
    const temp = chars[index];
    chars[index] = chars[target];
    chars[target] = temp;
  }
  return chars.join("");
};

const safeEqual = (a: string, b: string): boolean => {
  const left = new TextEncoder().encode(a);
  const right = new TextEncoder().encode(b);
  let diff = left.length ^ right.length;
  for (let index = 0; index < Math.max(left.length, right.length); index += 1) {
    diff |= (left[index] ?? 0) ^ (right[index] ?? 0);
  }
  return diff === 0;
};

/**
 * "Esqueceu a senha?" sem ninguém logado. Quem chama é o servidor local
 * (server/assistant), que confere o código enviado pelo WhatsApp antes do reset;
 * ele se identifica com o segredo METRONLOG_RELAY_SECRET no header x-metronlog-relay.
 */
const handleRelay = async (
  req: Request,
  relayHeader: string,
  url: string,
  serviceKey: string,
): Promise<Response> => {
  const secret = Deno.env.get("METRONLOG_RELAY_SECRET");
  if (!secret) {
    console.error("users: METRONLOG_RELAY_SECRET not configured");
    return json(503, { ok: false, error: "Recuperação de senha indisponível." });
  }
  if (!safeEqual(relayHeader, secret)) {
    return json(401, { ok: false, error: "Não autorizado." });
  }

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const body = await req.json().catch(() => ({}));
  const action = String(body?.action ?? "");
  const login = String(body?.login ?? "").trim().toLowerCase();
  // Mais largo que LOGIN_PATTERN (regra de criação): a conta mestre vem do bootstrap.
  if (!RELAY_LOGIN_PATTERN.test(login)) {
    return json(200, { ok: true, account: null });
  }

  const { data: profile, error: profileError } = await admin
    .from("metronlog_profiles")
    .select("user_id, login, phone")
    .eq("login", login)
    .maybeSingle();
  if (profileError) {
    console.error("users: relay profile lookup failed", profileError);
    return json(500, { ok: false, error: "Falha ao consultar a conta." });
  }
  if (!profile) {
    return json(200, { ok: true, account: null });
  }

  if (action === "relay-lookup") {
    return json(200, { ok: true, account: { login: profile.login, phone: profile.phone } });
  }

  if (action === "relay-reset") {
    const password = generatePassword();
    const { error: updateError } = await admin.auth.admin.updateUserById(profile.user_id, {
      password,
    });
    if (updateError) {
      console.error("users: relay password reset failed", updateError);
      return json(200, { ok: false, error: "Não foi possível redefinir a senha." });
    }
    const { error: flagError } = await admin
      .from("metronlog_profiles")
      .update({ must_change_password: true })
      .eq("user_id", profile.user_id);
    if (flagError) {
      console.error("users: relay reset flag update failed", flagError);
    }
    return json(200, { ok: true, account: { login: profile.login, password } });
  }

  return json(400, { ok: false, error: "Ação inválida." });
};

const sha256Hex = async (value: string): Promise<string> => {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
};

/** Permissões iniciais do motorista convidado; o master muda depois. */
const DEFAULT_SUBUSER_PERMISSIONS = {
  ativo: true,
  cotacao: false,
  vale_a_pena: true,
  frota_ver: true,
  frota_incluir: true,
  comprovantes: true,
  pdf: false,
  whatsapp: false,
  assistente: true,
};

type Admin = ReturnType<typeof createClient>;

/** Convite válido (não usado, no prazo) com o motorista e o master, ou null. */
const findInvite = async (admin: Admin, token: string) => {
  if (!/^[0-9a-f]{48}$/.test(token)) return null;
  const { data: invite, error } = await admin
    .from("metronlog_driver_invites")
    .select("id, master_id, driver_id, expires_at, used_at")
    .eq("token_hash", await sha256Hex(token))
    .maybeSingle();
  if (error) {
    console.error("users: invite lookup failed", error);
    throw new Error("invite lookup");
  }
  if (!invite || invite.used_at || new Date(invite.expires_at).getTime() < Date.now()) return null;

  const [{ data: driver }, { data: master }] = await Promise.all([
    admin.from("metronlog_fleet_drivers").select("id, full_name, phone, email").eq("id", invite.driver_id).maybeSingle(),
    admin.from("metronlog_profiles").select("full_name, master_id").eq("user_id", invite.master_id).maybeSingle(),
  ]);
  if (!driver || !master || master.master_id) return null;
  return { invite, driver, master };
};

/**
 * Convite de motorista, sem ninguém logado: "invite-preview" mostra de quem é o convite;
 * "invite-accept" cria a conta do subusuário com o login e a senha que ele escolheu.
 */
const handleInvite = async (admin: Admin, body: Record<string, unknown>): Promise<Response> => {
  const action = String(body?.action ?? "");
  const token = String(body?.token ?? "").trim().toLowerCase();
  const found = await findInvite(admin, token);
  if (!found) {
    return json(200, { ok: false, error: "Convite inválido, expirado ou já usado. Peça um novo link." });
  }

  if (action === "invite-preview") {
    return json(200, { ok: true, invite: { masterName: found.master.full_name, driverName: found.driver.full_name } });
  }

  if (action !== "invite-accept") return json(400, { ok: false, error: "Ação inválida." });

  const login = String(body?.login ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");
  if (!LOGIN_PATTERN.test(login)) {
    return json(200, {
      ok: false,
      error: "O login deve ter de 5 a 9 caracteres, começar com letra e usar apenas letras e números.",
    });
  }
  if (password.length < 6 || password.length > 10) {
    return json(200, { ok: false, error: "A senha deve ter de 6 a 10 caracteres." });
  }

  const { data: taken } = await admin
    .from("metronlog_profiles")
    .select("user_id, login, fleet_driver_id")
    .or(`login.eq.${login},fleet_driver_id.eq.${found.driver.id}`);
  if ((taken ?? []).some((row) => row.fleet_driver_id === found.driver.id)) {
    return json(200, { ok: false, error: "Este motorista já tem acesso. Peça um novo link ao responsável." });
  }
  if ((taken ?? []).some((row) => row.login === login)) {
    return json(200, { ok: false, error: "Esse login já está em uso. Escolha outro." });
  }

  // Reserva o convite antes de criar a conta: dois envios ao mesmo tempo não criam duas contas.
  const { data: claimed } = await admin
    .from("metronlog_driver_invites")
    .update({ used_at: new Date().toISOString() })
    .eq("id", found.invite.id)
    .is("used_at", null)
    .select("id");
  if (!claimed || claimed.length === 0) {
    return json(200, { ok: false, error: "Convite inválido, expirado ou já usado. Peça um novo link." });
  }
  const releaseInvite = () =>
    admin.from("metronlog_driver_invites").update({ used_at: null }).eq("id", found.invite.id);

  const created = await admin.auth.admin.createUser({
    email: `${login}@${AUTH_EMAIL_DOMAIN}`,
    password,
    email_confirm: true,
    user_metadata: { login, full_name: found.driver.full_name },
  });
  if (created.error || !created.data.user) {
    console.error("users: invite createUser failed", created.error);
    await releaseInvite();
    return json(200, { ok: false, error: "Não foi possível criar o acesso. Tente outro login." });
  }

  const userId = created.data.user.id;
  const { error: profileError } = await admin.from("metronlog_profiles").insert({
    user_id: userId,
    login,
    full_name: found.driver.full_name,
    role: "user",
    must_change_password: false,
    phone: found.driver.phone,
    email: found.driver.email,
    master_id: found.invite.master_id,
    fleet_driver_id: found.driver.id,
    permissions: DEFAULT_SUBUSER_PERMISSIONS,
  });
  if (profileError) {
    console.error("users: invite profile insert failed", profileError);
    await admin.auth.admin.deleteUser(userId);
    await releaseInvite();
    return json(200, { ok: false, error: "Não foi possível salvar o acesso." });
  }

  const { error: usedError } = await admin
    .from("metronlog_driver_invites")
    .update({ used_by: userId })
    .eq("id", found.invite.id);
  if (usedError) console.error("users: invite mark used failed", usedError);

  return json(200, { ok: true, account: { login } });
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anonKey || !serviceKey) {
      console.error("users: missing environment configuration");
      return json(500, { ok: false, error: "Configuração indisponível." });
    }

    const relayHeader = req.headers.get("x-metronlog-relay");
    if (relayHeader !== null) {
      return await handleRelay(req, relayHeader, url, serviceKey);
    }

    const body = await req.json().catch(() => ({}));
    const action = String(body?.action ?? "");

    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    if (action === "invite-preview" || action === "invite-accept") {
      return await handleInvite(admin, body);
    }

    const authHeader = req.headers.get("Authorization") ?? "";
    if (!authHeader.startsWith("Bearer ")) {
      return json(401, { ok: false, error: "Sessão não informada." });
    }

    const userClient = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: authHeader } },
    });

    const { data: userData, error: userError } = await userClient.auth.getUser();
    if (userError || !userData.user) {
      console.error("users: invalid session", userError?.message);
      return json(401, { ok: false, error: "Sessão inválida. Entre novamente." });
    }

    const { data: caller, error: callerError } = await admin
      .from("metronlog_profiles")
      .select("role, master_id")
      .eq("user_id", userData.user.id)
      .maybeSingle();

    if (callerError) {
      console.error("users: caller profile lookup failed", callerError);
      return json(500, { ok: false, error: "Falha ao validar permissões." });
    }

    // O master exclui o acesso de um subusuário dele (qualquer conta que não seja subusuário).
    if (action === "delete-subuser") {
      const userId = String(body?.userId ?? "");
      if (!caller || caller.master_id) {
        return json(403, { ok: false, error: "Sem permissão." });
      }
      const { data: target } = await admin
        .from("metronlog_profiles")
        .select("user_id, master_id")
        .eq("user_id", userId)
        .maybeSingle();
      if (!target || target.master_id !== userData.user.id) {
        return json(200, { ok: false, error: "Subusuário não encontrado." });
      }
      const { error: deleteError } = await admin.auth.admin.deleteUser(userId);
      if (deleteError) {
        console.error("users: delete subuser failed", deleteError);
        return json(200, { ok: false, error: "Não foi possível excluir o acesso." });
      }
      return json(200, { ok: true, userId });
    }

    if (!caller || caller.role !== "admin") {
      return json(403, { ok: false, error: "Apenas o administrador pode gerenciar contas." });
    }

    if (action === "create") {
      const fullName = String(body?.fullName ?? "").trim();
      const login = String(body?.login ?? "").trim().toLowerCase();
      const phone = body?.phone ? String(body.phone).trim() : null;
      const contactEmail = body?.email ? String(body.email).trim() : null;

      if (fullName.length < 3) {
        return json(200, { ok: false, error: "Informe o nome completo da pessoa ou da empresa." });
      }
      if (!LOGIN_PATTERN.test(login)) {
        return json(200, {
          ok: false,
          error: "O login deve ter de 5 a 9 caracteres, começar com letra e usar apenas letras e números.",
        });
      }

      const { data: existing, error: existingError } = await admin
        .from("metronlog_profiles")
        .select("user_id")
        .eq("login", login)
        .maybeSingle();

      if (existingError) {
        console.error("users: login lookup failed", existingError);
        return json(500, { ok: false, error: "Falha ao validar o login." });
      }
      if (existing) {
        return json(200, { ok: false, error: "Esse login já está em uso. Escolha outro." });
      }

      const password = generatePassword();
      const email = `${login}@${AUTH_EMAIL_DOMAIN}`;

      const created = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { login, full_name: fullName },
      });

      if (created.error || !created.data.user) {
        console.error("users: createUser failed", created.error);
        return json(200, {
          ok: false,
          error: "Não foi possível criar a conta. Verifique se o login já existe.",
        });
      }

      const userId = created.data.user.id;
      const { error: insertError } = await admin.from("metronlog_profiles").insert({
        user_id: userId,
        login,
        full_name: fullName,
        role: "user",
        must_change_password: true,
        phone,
        email: contactEmail,
      });

      if (insertError) {
        console.error("users: profile insert failed", insertError);
        await admin.auth.admin.deleteUser(userId);
        return json(200, { ok: false, error: "Não foi possível salvar o perfil da conta." });
      }

      return json(200, { ok: true, account: { login, password, userId, fullName } });
    }

    if (action === "reset") {
      const userId = String(body?.userId ?? "");
      if (!userId) {
        return json(200, { ok: false, error: "Conta inválida." });
      }

      const password = generatePassword();
      const { error: updateError } = await admin.auth.admin.updateUserById(userId, { password });
      if (updateError) {
        console.error("users: password reset failed", updateError);
        return json(200, { ok: false, error: "Não foi possível redefinir a senha." });
      }

      const { error: flagError } = await admin
        .from("metronlog_profiles")
        .update({ must_change_password: true })
        .eq("user_id", userId);

      if (flagError) {
        console.error("users: reset flag update failed", flagError);
      }

      return json(200, { ok: true, account: { password, userId } });
    }

    if (action === "set-limit") {
      const userId = String(body?.userId ?? "");
      const maxDevices = Number(body?.maxDevices ?? 0);

      if (!userId) {
        return json(200, { ok: false, error: "Conta inválida." });
      }
      if (!Number.isInteger(maxDevices) || maxDevices < 1 || maxDevices > 999) {
        return json(200, {
          ok: false,
          error: "Informe um limite entre 1 e 999 dispositivos simultâneos.",
        });
      }

      const { error: limitError } = await admin
        .from("metronlog_profiles")
        .update({ max_devices: maxDevices })
        .eq("user_id", userId);

      if (limitError) {
        console.error("users: set limit failed", limitError);
        return json(200, { ok: false, error: "Não foi possível salvar o limite." });
      }

      const { data: devices, error: devicesError } = await admin
        .from("metronlog_devices")
        .select("id")
        .eq("user_id", userId)
        .order("last_seen_at", { ascending: false });

      if (devicesError) {
        console.error("users: device list failed", devicesError);
        return json(200, { ok: true, maxDevices });
      }

      const evicted = (devices ?? []).slice(maxDevices).map((device) => device.id);
      if (evicted.length > 0) {
        const { error: deleteError } = await admin
          .from("metronlog_devices")
          .delete()
          .in("id", evicted);
        if (deleteError) console.error("users: device eviction failed", deleteError);
      }

      return json(200, { ok: true, maxDevices, evicted: evicted.length });
    }

    if (action === "delete") {
      const userId = String(body?.userId ?? "");
      if (!userId) {
        return json(200, { ok: false, error: "Conta inválida." });
      }
      if (userId === userData.user.id) {
        return json(200, { ok: false, error: "Você não pode excluir a própria conta." });
      }

      const { error: deleteError } = await admin.auth.admin.deleteUser(userId);
      if (deleteError) {
        console.error("users: delete failed", deleteError);
        return json(200, { ok: false, error: "Não foi possível excluir a conta." });
      }

      return json(200, { ok: true, userId });
    }

    return json(400, { ok: false, error: "Ação inválida." });
  } catch (error) {
    console.error("users: unexpected failure", error);
    return json(500, { ok: false, error: "Erro inesperado." });
  }
});
