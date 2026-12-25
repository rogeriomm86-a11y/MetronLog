import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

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
    const authHeader = req.headers.get("Authorization") ?? "";
    if (!authHeader.startsWith("Bearer ")) {
      return json(401, { ok: false, error: "Sessão não informada." });
    }

    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anonKey || !serviceKey) {
      console.error("devices: missing environment configuration");
      return json(500, { ok: false, error: "Configuração indisponível." });
    }

    const userClient = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: authHeader } },
    });

    const { data: userData, error: userError } = await userClient.auth.getUser();
    if (userError || !userData.user) {
      console.error("devices: invalid session", userError?.message);
      return json(401, { ok: false, error: "Sessão inválida. Entre novamente." });
    }

    const userId = userData.user.id;
    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const body = await req.json().catch(() => ({}));
    const action = String(body?.action ?? "");
    const deviceId = String(body?.deviceId ?? "").trim();

    if (!deviceId || deviceId.length < 8 || deviceId.length > 100) {
      return json(200, { ok: false, error: "Dispositivo inválido." });
    }

    if (action === "register") {
      const { data: profile, error: profileError } = await admin
        .from("metronlog_profiles")
        .select("max_devices")
        .eq("user_id", userId)
        .maybeSingle();

      if (profileError) {
        console.error("devices: profile lookup failed", profileError);
        return json(500, { ok: false, error: "Falha ao validar o limite de dispositivos." });
      }

      const limit = Math.min(Math.max(Number(profile?.max_devices ?? 1), 1), 999);
      const userAgent = (req.headers.get("user-agent") ?? "").slice(0, 300);
      const now = new Date().toISOString();

      const { error: upsertError } = await admin.from("metronlog_devices").upsert(
        {
          user_id: userId,
          device_id: deviceId,
          user_agent: userAgent,
          last_seen_at: now,
        },
        { onConflict: "user_id,device_id" },
      );

      if (upsertError) {
        console.error("devices: upsert failed", upsertError);
        return json(500, { ok: false, error: "Falha ao registrar o dispositivo." });
      }

      const { error: loginError } = await admin
        .from("metronlog_profiles")
        .update({ last_login_at: now })
        .eq("user_id", userId);

      if (loginError) console.error("devices: last login update failed", loginError);

      const { data: devices, error: listError } = await admin
        .from("metronlog_devices")
        .select("id")
        .eq("user_id", userId)
        .order("last_seen_at", { ascending: false });

      if (listError) {
        console.error("devices: list failed", listError);
        return json(500, { ok: false, error: "Falha ao validar os dispositivos ativos." });
      }

      const all = devices ?? [];
      const evicted = all.slice(limit).map((device) => device.id);

      if (evicted.length > 0) {
        const { error: deleteError } = await admin
          .from("metronlog_devices")
          .delete()
          .in("id", evicted);
        if (deleteError) console.error("devices: eviction failed", deleteError);
      }

      return json(200, {
        ok: true,
        active: true,
        limit,
        activeDevices: all.length - evicted.length,
        evicted: evicted.length,
      });
    }

    if (action === "heartbeat") {
      const { data: device, error: deviceError } = await admin
        .from("metronlog_devices")
        .select("id")
        .eq("user_id", userId)
        .eq("device_id", deviceId)
        .maybeSingle();

      if (deviceError) {
        console.error("devices: heartbeat lookup failed", deviceError);
        return json(500, { ok: false, error: "Falha ao validar a sessão do dispositivo." });
      }

      if (!device) {
        return json(200, { ok: true, active: false });
      }

      await admin
        .from("metronlog_devices")
        .update({ last_seen_at: new Date().toISOString() })
        .eq("id", device.id);

      return json(200, { ok: true, active: true });
    }

    if (action === "unregister") {
      await admin.from("metronlog_devices").delete().eq("user_id", userId).eq("device_id", deviceId);
      return json(200, { ok: true });
    }

    return json(400, { ok: false, error: "Ação inválida." });
  } catch (error) {
    console.error("devices: unexpected failure", error);
    return json(500, { ok: false, error: "Erro inesperado." });
  }
});
