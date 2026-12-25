import { useCallback, useEffect, useRef, useState } from "react";

import { streamAssistantReply, type AssistantTurn } from "@/lib/assistant/assistant-api";

const STORAGE_KEY = "metronlog-assistant-chat";

const loadHistory = (): AssistantTurn[] => {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AssistantTurn[]) : [];
  } catch {
    return [];
  }
};

/** Conversa com o assistente: histórico (guardado na aba do navegador), envio e streaming. */
export const useAssistantChat = () => {
  const [messages, setMessages] = useState<AssistantTurn[]>(loadHistory);
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!streaming) window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
  }, [messages, streaming]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const send = useCallback(
    async (text: string) => {
      const question = text.trim();
      if (!question || streaming) return;

      const history: AssistantTurn[] = [...messages, { role: "user", content: question }];
      setMessages([...history, { role: "assistant", content: "" }]);
      setError(null);
      setStreaming(true);

      const controller = new AbortController();
      abortRef.current = controller;
      try {
        await streamAssistantReply(
          history,
          (chunk) =>
            setMessages((current) => {
              const next = [...current];
              const last = next[next.length - 1];
              next[next.length - 1] = { ...last, content: last.content + chunk };
              return next;
            }),
          controller.signal,
        );
      } catch (sendError) {
        if (!controller.signal.aborted) {
          setError(sendError instanceof Error ? sendError.message : "Não foi possível responder.");
        }
        // Sem nenhum texto recebido: tira a bolha vazia da resposta.
        setMessages((current) =>
          current[current.length - 1]?.content ? current : current.slice(0, -1),
        );
      } finally {
        if (abortRef.current === controller) abortRef.current = null;
        setStreaming(false);
      }
    },
    [messages, streaming],
  );

  const stop = useCallback(() => abortRef.current?.abort(), []);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    setMessages([]);
    setError(null);
  }, []);

  return { messages, streaming, error, send, stop, reset };
};
