/**
 * Cliente do assistente de chat. Chama /assistant-api/chat (proxy do Vite para
 * server/assistant) com o token da sessão e lê a resposta em streaming (SSE).
 */
import { supabase } from "@/integrations/supabase/client";

export type AssistantTurn = { role: "user" | "assistant"; content: string };

type StreamEvent =
  | { type: "text"; text: string }
  | { type: "done" }
  | { type: "error"; message: string };

export class AssistantError extends Error {}

export const streamAssistantReply = async (
  messages: AssistantTurn[],
  onText: (text: string) => void,
  signal: AbortSignal,
): Promise<void> => {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new AssistantError("Sessão expirada. Entre novamente no MetronLog.");

  let response: Response;
  try {
    response = await fetch("/assistant-api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ messages }),
      signal,
    });
  } catch (error) {
    if (signal.aborted) throw error;
    throw new AssistantError("Assistente indisponível no momento. Tente novamente.");
  }

  if (!response.ok || !response.body) {
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new AssistantError(body?.error ?? "Assistente indisponível no momento. Tente novamente.");
  }

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value;
    const events = buffer.split("\n\n");
    buffer = events.pop() ?? "";
    for (const raw of events) {
      const line = raw.split("\n").find((part) => part.startsWith("data: "));
      if (!line) continue;
      const event = JSON.parse(line.slice(6)) as StreamEvent;
      if (event.type === "text") onText(event.text);
      else if (event.type === "error") throw new AssistantError(event.message);
      else if (event.type === "done") return;
    }
  }
};
