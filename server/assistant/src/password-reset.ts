/**
 * "Esqueceu a senha?" automático pelo WhatsApp (WAHA), sem ninguém logado.
 *
 * POST /password-reset/request { login }        -> manda um código de 6 dígitos ao WhatsApp da conta
 * POST /password-reset/confirm { login, code }  -> confere o código, gera a senha provisória
 *                                                  (edge function metronlog-users) e manda no WhatsApp
 *
 * A resposta do pedido é sempre a mesma, exista o login ou não, para não revelar contas.
 * Os códigos ficam só em memória (valem 10 minutos); reiniciar o container os descarta.
 */
import { createHash, randomInt, timingSafeEqual } from "node:crypto";

const SUPABASE_URL = process.env.SUPABASE_URL ?? "";
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY ?? "";
const RELAY_SECRET = process.env.METRONLOG_RELAY_SECRET ?? "";
const WAHA_URL = process.env.WAHA_URL ?? "";
const WAHA_API_KEY = process.env.WAHA_API_KEY ?? "";
const WAHA_SESSION = "default";

const CODE_TTL_MS = 10 * 60_000;
const MAX_ATTEMPTS = 5;
const PER_LOGIN = { requests: 3, windowMs: 15 * 60_000 };
const GLOBAL = { requests: 30, windowMs: 15 * 60_000 };
// Mais largo que a regra de criação (5 a 9): a conta mestre "admmetronlog" vem do bootstrap.
const LOGIN_PATTERN = /^[a-z][a-z0-9]{2,31}$/;

export const REQUEST_ACCEPTED =
  "Se esse login tiver WhatsApp cadastrado, enviamos um código de 6 dígitos. Ele vale por 10 minutos.";

export class ResetError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export const passwordResetConfigured = () =>
  Boolean(SUPABASE_URL && SUPABASE_ANON_KEY && RELAY_SECRET && WAHA_URL && WAHA_API_KEY);

type Pending = { codeHash: Buffer; phone: string; expiresAt: number; attempts: number };
const pending = new Map<string, Pending>();
const requestsByLogin = new Map<string, number[]>();
let globalRequests: number[] = [];

const hash = (code: string) => createHash("sha256").update(code).digest();

const withinLimit = (times: number[], limit: { requests: number; windowMs: number }) => {
  const now = Date.now();
  const recent = times.filter((t) => now - t < limit.windowMs);
  return { recent, ok: recent.length < limit.requests };
};

const normalizeLogin = (value: unknown) =>
  typeof value === "string" ? value.trim().toLowerCase() : "";

/** DDD + 8 ou 9 dígitos, com ou sem 55 (mesma regra de src/lib/whatsapp/phone.ts). */
const toInternational = (value: string): string | null => {
  const digits = value.replace(/\D/g, "");
  const national = digits.length > 11 && digits.startsWith("55") ? digits.slice(2) : digits;
  return national.length === 10 || national.length === 11 ? `55${national}` : null;
};

const callUsersFunction = async (body: Record<string, unknown>) => {
  const response = await fetch(`${SUPABASE_URL}/functions/v1/metronlog-users`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      "x-metronlog-relay": RELAY_SECRET,
    },
    body: JSON.stringify(body),
  });
  const data = (await response.json().catch(() => null)) as {
    ok?: boolean;
    error?: string;
    account?: { login: string; phone?: string | null; password?: string } | null;
  } | null;
  if (!response.ok || !data?.ok) {
    console.error(`recuperação: edge function ${body.action} falhou`, response.status, data?.error);
    throw new ResetError("Recuperação de senha indisponível agora. Fale com o suporte.", 503);
  }
  return data.account ?? null;
};

const waha = async (path: string, init: RequestInit = {}) => {
  const response = await fetch(`${WAHA_URL}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", "X-Api-Key": WAHA_API_KEY, ...init.headers },
  });
  if (!response.ok) throw new Error(`waha ${path} ${response.status}`);
  return response.json() as Promise<Record<string, unknown>>;
};

const whatsappReady = async () => {
  try {
    const session = await waha(`/api/sessions/${WAHA_SESSION}`);
    return session.status === "WORKING";
  } catch {
    return false;
  }
};

const sendWhatsapp = async (phone: string, text: string) => {
  const check = await waha(
    `/api/contacts/check-exists?session=${WAHA_SESSION}&phone=${encodeURIComponent(phone)}`,
  );
  if (!check.numberExists) throw new Error("número sem WhatsApp");
  const chatId = typeof check.chatId === "string" ? check.chatId : `${phone}@c.us`;
  await waha("/api/sendText", {
    method: "POST",
    body: JSON.stringify({ session: WAHA_SESSION, chatId, text }),
  });
};

export const requestCode = async (rawLogin: unknown): Promise<string> => {
  const login = normalizeLogin(rawLogin);
  if (!LOGIN_PATTERN.test(login)) return REQUEST_ACCEPTED;

  const global = withinLimit(globalRequests, GLOBAL);
  const perLogin = withinLimit(requestsByLogin.get(login) ?? [], PER_LOGIN);
  if (!global.ok || !perLogin.ok) {
    throw new ResetError("Muitos pedidos seguidos. Aguarde alguns minutos e tente de novo.", 429);
  }
  globalRequests = [...global.recent, Date.now()];
  requestsByLogin.set(login, [...perLogin.recent, Date.now()]);

  // Antes de consultar a conta, para que uma falha aqui não revele se o login existe.
  if (!(await whatsappReady())) {
    throw new ResetError("O envio pelo WhatsApp está fora do ar. Fale com o suporte.", 503);
  }

  const account = await callUsersFunction({ action: "relay-lookup", login });
  const phone = account?.phone ? toInternational(account.phone) : null;
  if (!phone) return REQUEST_ACCEPTED;

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  pending.set(login, { codeHash: hash(code), phone, expiresAt: Date.now() + CODE_TTL_MS, attempts: 0 });
  try {
    await sendWhatsapp(
      phone,
      [
        "MetronLog - código para redefinir a senha",
        "",
        `Código: ${code}`,
        "",
        "Ele vale por 10 minutos. Se não foi você que pediu, ignore esta mensagem: sua senha continua a mesma.",
      ].join("\n"),
    );
  } catch (error) {
    pending.delete(login);
    console.error("recuperação: falha ao enviar o código", error);
  }
  return REQUEST_ACCEPTED;
};

export const confirmCode = async (rawLogin: unknown, rawCode: unknown): Promise<string> => {
  const login = normalizeLogin(rawLogin);
  const code = typeof rawCode === "string" ? rawCode.replace(/\D/g, "") : "";
  const entry = pending.get(login);
  const invalid = new ResetError("Código inválido ou expirado. Peça um novo código.", 400);

  if (!entry || Date.now() > entry.expiresAt || code.length !== 6) {
    if (entry && Date.now() > entry.expiresAt) pending.delete(login);
    throw invalid;
  }
  if (!timingSafeEqual(hash(code), entry.codeHash)) {
    entry.attempts += 1;
    if (entry.attempts >= MAX_ATTEMPTS) pending.delete(login);
    throw invalid;
  }
  pending.delete(login);

  const account = await callUsersFunction({ action: "relay-reset", login });
  if (!account?.password) {
    throw new ResetError("Não foi possível redefinir a senha. Fale com o suporte.", 503);
  }
  try {
    await sendWhatsapp(
      entry.phone,
      [
        "MetronLog - nova senha",
        "",
        `Login: ${account.login}`,
        `Senha provisória: ${account.password}`,
        "",
        "No próximo acesso o app vai pedir para você criar uma nova senha (6 a 10 caracteres).",
      ].join("\n"),
    );
  } catch (error) {
    console.error("recuperação: senha redefinida mas o envio falhou", error);
    throw new ResetError(
      "A senha foi redefinida, mas o WhatsApp não foi enviado. Fale com o suporte.",
      502,
    );
  }
  return "Senha provisória enviada no seu WhatsApp. Entre com ela e crie uma nova senha.";
};
