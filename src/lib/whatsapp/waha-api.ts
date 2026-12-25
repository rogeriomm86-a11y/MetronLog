/**
 * Cliente da WAHA (WhatsApp HTTP API).
 *
 * O navegador fala com `/waha-api/*`; o servidor do Vite repassa ao container WAHA
 * adicionando a chave (X-Api-Key). A edição Core da WAHA tem uma única sessão: "default".
 */

const BASE = "/waha-api";
export const WAHA_SESSION = "default";

export type WahaStatus =
  | "STOPPED"
  | "STARTING"
  | "SCAN_QR_CODE"
  | "PASSKEY_REQUIRED"
  | "PASSKEY_CONFIRMATION_REQUIRED"
  | "WORKING"
  | "FAILED";

/** "MISSING" = a sessão ainda não foi criada no servidor. */
export type WahaSessionState = {
  status: WahaStatus | "MISSING";
  me: { id: string; pushName?: string } | null;
};

export type WahaProfile = { id: string; name?: string; picture?: string | null };

export class WahaError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

const request = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
  let response: Response;
  try {
    response = await fetch(`${BASE}${path}`, {
      ...init,
      headers: { Accept: "application/json", "Content-Type": "application/json", ...init.headers },
    });
  } catch {
    throw new WahaError("Servidor do WhatsApp indisponível. Verifique se o WAHA está rodando.", 0);
  }

  if (response.status === 401) {
    throw new WahaError("Chave da API do WhatsApp inválida (WAHA_API_KEY).", 401);
  }
  if (response.status === 502 || response.status === 503 || response.status === 504) {
    throw new WahaError("Servidor do WhatsApp indisponível. Verifique se o WAHA está rodando.", response.status);
  }

  const text = await response.text();
  const body = text ? (JSON.parse(text) as unknown) : null;
  if (!response.ok) {
    const message =
      body && typeof body === "object" && "message" in body && typeof body.message === "string"
        ? body.message
        : `Erro ${response.status} no servidor do WhatsApp.`;
    throw new WahaError(message, response.status);
  }
  return body as T;
};

const sessionPath = `/api/sessions/${WAHA_SESSION}`;

export const getSessionState = async (): Promise<WahaSessionState> => {
  try {
    const info = await request<{ status: WahaStatus; me: WahaSessionState["me"] }>(sessionPath);
    return { status: info.status, me: info.me ?? null };
  } catch (error) {
    if (error instanceof WahaError && error.status === 404) return { status: "MISSING", me: null };
    throw error;
  }
};

/** Cria a sessão (se ainda não existir) e inicia; depois disso o QR fica disponível. */
export const startSession = async (current: WahaSessionState["status"]): Promise<void> => {
  if (current === "MISSING") {
    await request("/api/sessions", {
      method: "POST",
      body: JSON.stringify({ name: WAHA_SESSION, start: true }),
    });
    return;
  }
  await request(`${sessionPath}/start`, { method: "POST" });
};

export const restartSession = () => request(`${sessionPath}/restart`, { method: "POST" });

export const stopSession = () => request(`${sessionPath}/stop`, { method: "POST" });

/** Desconecta o número do WhatsApp (será preciso escanear o QR de novo). */
export const logoutSession = () => request(`${sessionPath}/logout`, { method: "POST", body: "{}" });

/** QR code como data URL (PNG), pronto para um <img>. */
export const getQrCode = async (): Promise<string> => {
  const qr = await request<{ mimetype: string; data: string }>(
    `/api/${WAHA_SESSION}/auth/qr?format=image`,
  );
  return `data:${qr.mimetype};base64,${qr.data}`;
};

/** Alternativa ao QR: código de 8 caracteres para digitar no celular. */
export const requestPairingCode = async (phoneNumber: string): Promise<string> => {
  const result = await request<{ code: string }>(`/api/${WAHA_SESSION}/auth/request-code`, {
    method: "POST",
    body: JSON.stringify({ phoneNumber: onlyDigits(phoneNumber) }),
  });
  return result.code;
};

export const getProfile = () => request<WahaProfile>(`${sessionPath}/me`);

export const onlyDigits = (value: string) => value.replace(/\D/g, "");

/** Número brasileiro sem DDI ganha o 55 na frente. */
export const toInternational = (value: string): string => {
  const digits = onlyDigits(value);
  return digits.length === 10 || digits.length === 11 ? `55${digits}` : digits;
};

/** Confere se o número tem WhatsApp e devolve o chatId correto (ex.: 5511999999999@c.us). */
export const checkNumber = async (phone: string): Promise<string | null> => {
  const result = await request<{ numberExists: boolean; chatId?: string }>(
    `/api/contacts/check-exists?session=${WAHA_SESSION}&phone=${toInternational(phone)}`,
  );
  return result.numberExists ? (result.chatId ?? `${toInternational(phone)}@c.us`) : null;
};

export const sendText = async (phone: string, text: string): Promise<void> => {
  const chatId = await checkNumber(phone);
  if (!chatId) throw new WahaError("Esse número não tem WhatsApp.", 404);
  await request("/api/sendText", {
    method: "POST",
    body: JSON.stringify({ session: WAHA_SESSION, chatId, text }),
  });
};

/** Formata o id do WhatsApp (5519999999999@c.us) como +55 (19) 99999-9999. */
export const formatWhatsappId = (id: string): string => {
  const digits = onlyDigits(id.split("@")[0] ?? "");
  const match = /^55(\d{2})(\d{4,5})(\d{4})$/.exec(digits);
  return match ? `+55 (${match[1]}) ${match[2]}-${match[3]}` : `+${digits}`;
};
