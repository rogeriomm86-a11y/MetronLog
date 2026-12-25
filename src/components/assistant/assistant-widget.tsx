import { useEffect, useState } from "react";
import { MessageCircleQuestion, X } from "lucide-react";

import { AssistantPanel } from "@/components/assistant/assistant-panel";
import { useAuth } from "@/components/auth/auth-provider";
import { useAssistantChat } from "@/hooks/use-assistant-chat";
import { cn } from "@/lib/utils";

/** Botão flutuante (canto inferior direito) que abre o chat do assistente. */
export const AssistantWidget = () => {
  const { profile, isAdmin } = useAuth();
  const chat = useAssistantChat();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const firstName = profile?.fullName?.split(" ")[0] ?? "tudo bem";

  return (
    <>
      {open ? (
        <AssistantPanel
          chat={chat}
          firstName={firstName}
          isAdmin={isAdmin}
          onClose={() => setOpen(false)}
        />
      ) : null}

      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={open ? "Fechar assistente" : "Abrir assistente de ajuda"}
        aria-expanded={open}
        className={cn(
          // No celular fica acima da barra de resumo da cotação.
          "fixed bottom-24 right-4 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-elevated transition-transform duration-150 ease-out hover:scale-105 focus-visible:outline-none focus-visible:shadow-focus lg:bottom-6 lg:right-6",
          open && "hidden sm:flex",
        )}
      >
        {open ? <X className="h-6 w-6" /> : <MessageCircleQuestion className="h-6 w-6" />}
      </button>
    </>
  );
};
