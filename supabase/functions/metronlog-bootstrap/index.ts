import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const MASTER_LOGIN = "admmetronlog";
const MASTER_PASSWORD = "jnqkg4yd";
const MASTER_NAME = "Administrador MetronLog";
const AUTH_EMAIL_DOMAIN = "metronlog.app";

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !serviceKey) {
      console.error("bootstrap: missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
      return json(500, { ok: false, error: "Configuração indisponível." });
    }

    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: admins, error: adminCheckError } = await admin
      .from("metronlog_profiles")
      .select("user_id")
      .eq("role", "admin")
      .limit(1);

    if (adminCheckError) {
      console.error("bootstrap: admin check failed", adminCheckError);
      return json(500, { ok: false, error: "Falha ao verificar administradores." });
    }

    if ((admins ?? []).length > 0) {
      return json(200, { ok: true, status: "already_initialized" });
    }

    const email = `${MASTER_LOGIN}@${AUTH_EMAIL_DOMAIN}`;
    let userId: string | null = null;

    const created = await admin.auth.admin.createUser({
      email,
      password: MASTER_PASSWORD,
      email_confirm: true,
      user_metadata: { login: MASTER_LOGIN, full_name: MASTER_NAME },
    });

    if (created.error) {
      console.warn("bootstrap: createUser failed, searching existing user", created.error.message);
      const listed = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
      const found = listed.data?.users?.find(
        (user) => (user.email ?? "").toLowerCase() === email.toLowerCase(),
      );
      if (!found) {
        console.error("bootstrap: master user not found", listed.error);
        return json(500, { ok: false, error: "Não foi possível criar o administrador." });
      }
      userId = found.id;
    } else {
      userId = created.data.user?.id ?? null;
    }

    if (!userId) {
      console.error("bootstrap: missing user id");
      return json(500, { ok: false, error: "Não foi possível criar o administrador." });
    }

    const { error: profileError } = await admin.from("metronlog_profiles").upsert(
      {
        user_id: userId,
        login: MASTER_LOGIN,
        full_name: MASTER_NAME,
        role: "admin",
        must_change_password: false,
      },
      { onConflict: "user_id" },
    );

    if (profileError) {
      console.error("bootstrap: profile upsert failed", profileError);
      return json(500, { ok: false, error: "Não foi possível salvar o perfil do administrador." });
    }

    return json(200, { ok: true, status: "created" });
  } catch (error) {
    console.error("bootstrap: unexpected failure", error);
    return json(500, { ok: false, error: "Erro inesperado." });
  }
});
