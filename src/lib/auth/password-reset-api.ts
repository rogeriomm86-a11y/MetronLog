/**
 * "Esqueceu a senha?" automático: /assistant-api/password-reset/* (proxy do Vite para
 * server/assistant), que envia o código e a senha provisória pelo WhatsApp (WAHA).
 */

const post = async (path: string, body: Record<string, string>): Promise<string> => {
  let response: Response;
  try {
    response = await fetch(`/assistant-api/password-reset/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Sem conexão com o servidor. Tente de novo em instantes.");
  }
  const data = (await response.json().catch(() => null)) as
    | { ok?: boolean; message?: string; error?: string }
    | null;
  if (!response.ok || !data?.ok) {
    throw new Error(data?.error ?? "Não foi possível concluir. Fale com o suporte.");
  }
  return data.message ?? "";
};

export const requestResetCode = (login: string) => post("request", { login });

export const confirmResetCode = (login: string, code: string) => post("confirm", { login, code });
