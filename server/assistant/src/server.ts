/**
 * Servidor do assistente do MetronLog.
 *
 * POST /chat  { messages: [{ role, content }] }  (Authorization: Bearer <token do Supabase>)
 *   -> text/event-stream com eventos JSON: {type:"text",text} | {type:"done"} | {type:"error",message}
 * GET  /health -> status e provedor em uso
 * POST /password-reset/request | /password-reset/confirm -> "Esqueceu a senha?" (password-reset.ts)
 *
 * Só é acessível pela rede interna do Docker; o app chega aqui pelo proxy /assistant-api do Vite.
 */
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";

import { authConfigured, verifyUser, type AssistantUser } from "./auth.ts";
import { KNOWLEDGE, SUPPORT_WHATSAPP } from "./knowledge.ts";
import { confirmCode, passwordResetConfigured, requestCode, ResetError } from "./password-reset.ts";
import { setupProvider } from "./providers/index.ts";
import type { ChatTurn } from "./providers/types.ts";

const PORT = Number(process.env.PORT ?? 8787);
const MAX_TURNS = 20; // histórico enviado ao modelo (últimas mensagens)
const MAX_USER_CHARS = 2000;
const MAX_ASSISTANT_CHARS = 8000;
const MAX_BODY_BYTES = 200_000;
const RATE_LIMIT = { requests: 30, windowMs: 10 * 60_000 };

const setup = setupProvider();
if (setup.ok) {
  console.log(`assistente: provedor ${setup.provider.name} (${setup.provider.model})`);
} else {
  console.warn(`assistente: desligado - ${setup.reason}`);
}
if (!authConfigured()) console.warn("assistente: defina SUPABASE_URL e SUPABASE_ANON_KEY");
if (!passwordResetConfigured()) {
  console.warn("recuperação de senha: defina METRONLOG_RELAY_SECRET, WAHA_URL e WAHA_API_KEY");
}

/* ---------- limite de uso por pessoa (em memória) ---------- */
const usage = new Map<string, number[]>();
const allowRequest = (userId: string): boolean => {
  const now = Date.now();
  const recent = (usage.get(userId) ?? []).filter((t) => now - t < RATE_LIMIT.windowMs);
  if (recent.length >= RATE_LIMIT.requests) {
    usage.set(userId, recent);
    return false;
  }
  recent.push(now);
  usage.set(userId, recent);
  return true;
};

/* ---------- validação do histórico ---------- */
const parseMessages = (body: unknown): ChatTurn[] | null => {
  if (!body || typeof body !== "object" || !("messages" in body) || !Array.isArray(body.messages)) {
    return null;
  }
  const turns: ChatTurn[] = [];
  for (const item of body.messages as unknown[]) {
    if (!item || typeof item !== "object") return null;
    const { role, content } = item as { role?: unknown; content?: unknown };
    if ((role !== "user" && role !== "assistant") || typeof content !== "string") return null;
    const text = content.trim();
    if (!text) continue;
    const limit = role === "user" ? MAX_USER_CHARS : MAX_ASSISTANT_CHARS;
    turns.push({ role, content: text.slice(0, limit) });
  }
  const recent = turns.slice(-MAX_TURNS);
  while (recent.length && recent[0].role !== "user") recent.shift(); // começa com user
  if (!recent.length || recent[recent.length - 1].role !== "user") return null; // termina com user
  return recent;
};

const userContext = (user: AssistantUser) =>
  [
    "# Quem está conversando",
    `- Nome: ${user.name}`,
    `- Perfil: ${user.role === "admin" ? "Administrador (vê as abas Contas e Config)" : "Cliente (não vê as abas Contas e Config; não explique telas de administrador, a não ser que pergunte)"}`,
    `- Data de hoje: ${new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}`,
  ].join("\n");

/* ---------- HTTP ---------- */
const sendJson = (res: ServerResponse, status: number, body: unknown) => {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
};

const readBody = async (req: IncomingMessage): Promise<unknown> => {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > MAX_BODY_BYTES) throw new Error("body too large");
    chunks.push(chunk as Buffer);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
};

const handleChat = async (req: IncomingMessage, res: ServerResponse) => {
  if (!setup.ok) {
    return sendJson(res, 503, {
      error: `O assistente ainda não está configurado. Fale com o suporte no WhatsApp ${SUPPORT_WHATSAPP}.`,
    });
  }

  const token = (req.headers.authorization ?? "").replace(/^Bearer\s+/i, "");
  const user = token && authConfigured() ? await verifyUser(token).catch(() => null) : null;
  if (!user) return sendJson(res, 401, { error: "Sessão expirada. Entre novamente no MetronLog." });

  if (!allowRequest(user.id)) {
    return sendJson(res, 429, { error: "Você enviou muitas perguntas seguidas. Aguarde alguns minutos." });
  }

  let messages: ChatTurn[] | null;
  try {
    messages = parseMessages(await readBody(req));
  } catch {
    messages = null;
  }
  if (!messages) return sendJson(res, 400, { error: "Mensagem inválida." });

  res.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  });
  const send = (event: Record<string, unknown>) => res.write(`data: ${JSON.stringify(event)}\n\n`);

  // Se a pessoa fechar o chat no meio da resposta, para de gerar (e de gastar).
  const controller = new AbortController();
  res.on("close", () => {
    if (!res.writableEnded) controller.abort();
  });

  const { provider } = setup;
  try {
    for await (const text of provider.stream({
      knowledge: KNOWLEDGE,
      userContext: userContext(user),
      messages,
      signal: controller.signal,
    })) {
      send({ type: "text", text });
    }
    send({ type: "done" });
  } catch (error) {
    if (controller.signal.aborted) return;
    console.error(`assistente: erro do provedor ${provider.name}`, error);
    send({ type: "error", message: provider.describeError(error) });
  } finally {
    res.end();
  }
};

const handlePasswordReset = async (req: IncomingMessage, res: ServerResponse, step: string) => {
  if (!passwordResetConfigured()) {
    return sendJson(res, 503, {
      error: `A recuperação automática não está configurada. Fale com o suporte no WhatsApp ${SUPPORT_WHATSAPP}.`,
    });
  }
  let body: { login?: unknown; code?: unknown };
  try {
    body = ((await readBody(req)) ?? {}) as typeof body;
  } catch {
    return sendJson(res, 400, { error: "Pedido inválido." });
  }
  try {
    const message =
      step === "request" ? await requestCode(body.login) : await confirmCode(body.login, body.code);
    sendJson(res, 200, { ok: true, message });
  } catch (error) {
    if (error instanceof ResetError) return sendJson(res, error.status, { error: error.message });
    console.error("recuperação: erro inesperado", error);
    sendJson(res, 500, { error: `Erro inesperado. Fale com o suporte no WhatsApp ${SUPPORT_WHATSAPP}.` });
  }
};

createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  if (req.method === "GET" && url.pathname === "/health") {
    return sendJson(res, 200, {
      ok: setup.ok,
      provider: setup.ok ? setup.provider.name : null,
      model: setup.ok ? setup.provider.model : null,
      reason: setup.ok ? undefined : setup.reason,
    });
  }
  if (req.method === "POST" && url.pathname === "/chat") {
    handleChat(req, res).catch((error) => {
      console.error("assistente: erro inesperado", error);
      if (!res.headersSent) sendJson(res, 500, { error: "Erro inesperado no assistente." });
      else res.end();
    });
    return;
  }
  const reset = /^\/password-reset\/(request|confirm)$/.exec(url.pathname);
  if (req.method === "POST" && reset) {
    void handlePasswordReset(req, res, reset[1]);
    return;
  }
  sendJson(res, 404, { error: "Não encontrado." });
}).listen(PORT, () => console.log(`assistente: ouvindo na porta ${PORT}`));
