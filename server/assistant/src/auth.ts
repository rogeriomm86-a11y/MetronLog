/**
 * Valida a sessão do Supabase enviada pelo app e lê o perfil da pessoa
 * (nome e papel) com o próprio token dela, respeitando as regras de acesso (RLS).
 */

export type AssistantUser = { id: string; name: string; role: "admin" | "user" };

const SUPABASE_URL = process.env.SUPABASE_URL ?? "";
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY ?? "";

export const authConfigured = () => Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const verifyUser = async (token: string): Promise<AssistantUser | null> => {
  const headers = { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token}` };

  const userResponse = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers });
  if (!userResponse.ok) return null;
  const user = (await userResponse.json()) as { id?: string };
  if (!user.id) return null;

  const profileResponse = await fetch(
    `${SUPABASE_URL}/rest/v1/metronlog_profiles?user_id=eq.${encodeURIComponent(user.id)}&select=full_name,role`,
    { headers },
  );
  // Sem perfil a pessoa não usa o app (AuthGate); aqui também não.
  if (!profileResponse.ok) return null;
  const rows = (await profileResponse.json()) as { full_name?: string; role?: string }[];
  const profile = rows[0];
  if (!profile) return null;

  return {
    id: user.id,
    name: profile.full_name?.trim() || "usuário",
    role: profile.role === "admin" ? "admin" : "user",
  };
};
