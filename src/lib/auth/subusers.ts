import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { toPermissions, type SubuserPermissions } from "@/lib/auth/permissions";

export type Subuser = {
  userId: string;
  login: string;
  fullName: string;
  fleetDriverId: string | null;
  permissions: SubuserPermissions;
  lastLoginAt: string | null;
};

const callUsersApi = async (body: Record<string, unknown>): Promise<Record<string, unknown>> => {
  const { data, error } = await supabase.functions.invoke("metronlog-users", {
    body,
  });
  if (error) {
    console.error("users api error", error);
    throw new Error("Não foi possível falar com o servidor. Tente novamente.");
  }
  const result = (data ?? {}) as Record<string, unknown>;
  if (result.ok !== true) {
    throw new Error(typeof result.error === "string" ? result.error : "Não foi possível concluir.");
  }
  return result;
};

/** Endereço público do app para o link do convite (no localhost o celular do motorista não abre). */
export const publicAppUrl = (): string =>
  (import.meta.env.VITE_PUBLIC_APP_URL as string | undefined)?.replace(/\/$/, "") || window.location.origin;

export const inviteLink = (token: string): string => `${publicAppUrl()}/convite?token=${token}`;

export const createDriverInvite = async (driverId: string): Promise<string> => {
  const { data, error } = await supabase.rpc("metronlog_create_driver_invite", {
    p_driver: driverId,
  });
  if (error) {
    console.error("create invite failed", error);
    throw new Error(
      error.message.includes("já tem acesso") ? "Este motorista já tem acesso." : "Não foi possível gerar o convite.",
    );
  }
  return inviteLink(String(data));
};

export const previewInvite = async (token: string) => {
  const result = await callUsersApi({ action: "invite-preview", token });
  return result.invite as { masterName: string; driverName: string };
};

export const acceptInvite = async (token: string, login: string, password: string) => {
  await callUsersApi({ action: "invite-accept", token, login, password });
};

export const listSubusers = async (masterId: string): Promise<Subuser[]> => {
  const { data, error } = await supabase
    .from("metronlog_profiles")
    .select("user_id, login, full_name, fleet_driver_id, permissions, last_login_at")
    .eq("master_id", masterId);
  if (error) throw error;
  return (data ?? []).map((row) => ({
    userId: row.user_id,
    login: row.login,
    fullName: row.full_name,
    fleetDriverId: row.fleet_driver_id,
    permissions: toPermissions(row.permissions),
    lastLoginAt: row.last_login_at,
  }));
};

export const saveSubuserPermissions = async (
  userId: string,
  permissions: SubuserPermissions,
): Promise<SubuserPermissions> => {
  const { data, error } = await supabase.rpc("metronlog_set_subuser_permissions", {
    p_user: userId,
    p_permissions: permissions as unknown as Json,
  });
  if (error) throw error;
  return toPermissions(data);
};

export const deleteSubuser = async (userId: string): Promise<void> => {
  await callUsersApi({ action: "delete-subuser", userId });
};
