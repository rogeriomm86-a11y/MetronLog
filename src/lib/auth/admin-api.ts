import { supabase } from "@/integrations/supabase/client";

export type AdminAccount = {
  login: string;
  password: string;
  userId: string;
  fullName?: string;
};

const callAdminApi = async (body: Record<string, unknown>): Promise<Record<string, unknown>> => {
  const { data, error } = await supabase.functions.invoke("metronlog-users", { body });

  if (error) {
    console.error("admin api error", error);
    throw new Error("Não foi possível falar com o servidor. Tente novamente.");
  }

  const result = (data ?? {}) as Record<string, unknown>;
  if (result.ok !== true) {
    throw new Error(
      typeof result.error === "string" ? result.error : "Não foi possível concluir a ação.",
    );
  }

  return result;
};

export const createAccount = async (input: {
  fullName: string;
  login: string;
  phone?: string;
  email?: string;
}): Promise<AdminAccount> => {
  const result = await callAdminApi({ action: "create", ...input });
  return result.account as AdminAccount;
};

export const resetAccountPassword = async (userId: string): Promise<AdminAccount> => {
  const result = await callAdminApi({ action: "reset", userId });
  return result.account as AdminAccount;
};

export const setDeviceLimit = async (userId: string, maxDevices: number): Promise<number> => {
  const result = await callAdminApi({ action: "set-limit", userId, maxDevices });
  return Number(result.maxDevices ?? maxDevices);
};

export const deleteAccount = async (userId: string): Promise<void> => {
  await callAdminApi({ action: "delete", userId });
};
