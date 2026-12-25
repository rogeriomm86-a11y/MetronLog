import { useEffect, useRef, useState } from "react";
import { RotateCcw, Send, Sparkles, Square, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { AssistantMessage } from "@/components/assistant/assistant-message";
import type { useAssistantChat } from "@/hooks/use-assistant-chat";

const CLIENT_SUGGESTIONS = [
  "Como faço uma cotação de frete?",
  "Como funciona o piso mínimo ANTT?",
  "Como cotar com várias entregas?",
  "Como sei se um frete vale a pena?",
];

const ADMIN_SUGGESTIONS = [
  "Como crio uma conta para um cliente?",
  "Como conecto o WhatsApp da empresa?",
  "Como envio a cotação para o cliente?",
  "Como funciona o limite de dispositivos?",
];

type AssistantPanelProps = {
  chat: ReturnType<typeof useAssistantChat>;
  firstName: string;
  isAdmin: boolean;
  onClose: () => void;
};

export const AssistantPanel = ({ chat, firstName, isAdmin, onClose }: AssistantPanelProps) => {
  const { messages, streaming, error, send, stop, reset } = chat;
  const [input, setInput] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages, error]);

  const submit = (text: string) => {
    if (!text.trim() || streaming) return;
    setInput("");
    void send(text);
  };

  const suggestions = isAdmin ? ADMIN_SUGGESTIONS : CLIENT_SUGGESTIONS;

  return (
    <div
      role="dialog"
      aria-label="Assistente do MetronLog"
      className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-background shadow-elevated animate-fade-up sm:inset-auto sm:bottom-[10.5rem] sm:right-4 sm:h-[min(600px,calc(100vh-12rem))] lg:bottom-24 lg:right-6 lg:h-[min(600px,calc(100vh-8rem))] sm:w-[390px] sm:rounded-2xl sm:border sm:border-border"
    >
      <header className="flex items-center justify-between gap-2 border-b border-border bg-card px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <p className="font-display text-[14px] font-semibold leading-tight text-foreground">
              Assistente MetronLog
            </p>
            <p className="text-[11px] text-muted-foreground">Dúvidas sobre como usar o sistema</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {messages.length ? (
            <Button type="button" variant="ghost" size="sm" onClick={reset} title="Nova conversa">
              <RotateCcw />
              <span className="sr-only sm:not-sr-only">Nova</span>
            </Button>
          ) : null}
          <Button type="button" variant="ghost" size="sm" onClick={onClose} aria-label="Fechar assistente">
            <X />
          </Button>
        </div>
      </header>

      <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-muted/30 px-4 py-4">
        {messages.length === 0 ? (
          <div className="space-y-3">
            <AssistantMessage
              role="assistant"
              content={`Olá, ${firstName}! Sou o assistente do MetronLog. Posso explicar qualquer tela, o passo a passo de uma cotação, o cálculo do piso ANTT ou o painel do motorista. Como posso ajudar?`}
            />
            <div className="flex flex-wrap gap-1.5">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => submit(suggestion)}
                  className="chip bg-secondary text-left text-secondary-foreground transition-colors hover:bg-primary-soft hover:text-primary-soft-foreground"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((message, index) => (
            <AssistantMessage
              key={index}
              role={message.role}
              content={message.content}
              pending={streaming && index === messages.length - 1}
            />
          ))
        )}
        {error ? (
          <p className="rounded-lg border border-destructive/30 bg-destructive-soft px-3 py-2 text-[12px] font-medium text-destructive">
            {error}
          </p>
        ) : null}
      </div>

      <form
        className="flex items-end gap-2 border-t border-border bg-card p-3"
        onSubmit={(event) => {
          event.preventDefault();
          submit(input);
        }}
      >
        <textarea
          ref={inputRef}
          rows={1}
          value={input}
          maxLength={2000}
          placeholder="Escreva sua dúvida…"
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              submit(input);
            }
          }}
          className="max-h-32 min-h-[40px] flex-1 resize-none rounded-lg border border-input bg-background px-3 py-2 text-[13px] leading-relaxed text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:shadow-focus"
        />
        {streaming ? (
          <Button type="button" size="icon" variant="outline" onClick={stop} aria-label="Parar resposta">
            <Square />
          </Button>
        ) : (
          <Button type="submit" size="icon" disabled={!input.trim()} aria-label="Enviar pergunta">
            <Send />
          </Button>
        )}
      </form>
      <p className="bg-card px-3 pb-2 text-center text-[10.5px] text-muted-foreground">
        Respostas geradas por IA podem conter erros. Confira valores antes de fechar um frete.
      </p>
    </div>
  );
};
