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

    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: caller, error: callerError } = await admin
      .from("metronlog_profiles")
      .select("role")
      .eq("user_id", userData.user.id)
      .maybeSingle();

    if (callerError) {
      console.error("users: caller profile lookup failed", callerError);
      return json(500, { ok: false, error: "Falha ao validar permissões." });
    }

    if (!caller || caller.role !== "admin") {
      return json(403, { ok: false, error: "Apenas o administrador pode gerenciar contas." });
    }

    const body = await req.json().catch(() => ({}));
    const action = String(body?.action ?? "");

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
