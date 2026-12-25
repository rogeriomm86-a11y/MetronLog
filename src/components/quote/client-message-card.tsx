import { useState } from "react";
import { CheckCheck, Copy, Loader2, MessageCircle, Send } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/components/auth/auth-provider";
import { useWhatsappConnected } from "@/hooks/use-whatsapp-connected";
import { buildWhatsAppLink } from "@/lib/freight/client-message";
import { isValidPhone, toInternational } from "@/lib/whatsapp/phone";
import { sendText } from "@/lib/whatsapp/waha-api";
import type { FreightQuote } from "@/hooks/use-freight-quote";

type ClientMessageCardProps = {
  quote: FreightQuote;
  disabled?: boolean;
};

const timeLabel = (date: Date) =>
  new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" }).format(date);

export const ClientMessageCard = ({ quote, disabled = false }: ClientMessageCardProps) => {
  const { isAdmin } = useAuth();
  // Envio automático usa o número da empresa (WAHA): só para administradores.
  const connected = useWhatsappConnected(isAdmin);
  const [sending, setSending] = useState(false);
  const [lastSent, setLastSent] = useState<{ key: string; at: Date } | null>(null);

  const phoneOk = isValidPhone(quote.clientPhone);
  const canAutoSend = isAdmin && connected === true && phoneOk;
  const sendKey = `${toInternational(quote.clientPhone)}|${quote.clientMessage}`;
  const alreadySent = lastSent?.key === sendKey;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(quote.clientMessage);
      toast.success("Mensagem copiada para o cliente");
    } catch {
      toast.error("Não foi possível copiar automaticamente");
    }
  };

  const handleSend = async () => {
    setSending(true);
    try {
      await sendText(quote.clientPhone, quote.clientMessage);
      setLastSent({ key: sendKey, at: new Date() });
      toast.success(`Cotação enviada para ${quote.clientPhone}`);
    } catch (sendError) {
      toast.error(sendError instanceof Error ? sendError.message : "Não foi possível enviar.");
    } finally {
      setSending(false);
    }
  };

  const hint = !phoneOk
    ? "Preencha o WhatsApp do cliente em “Rota e entregas” para enviar direto para ele."
    : isAdmin && connected === false
      ? "Envio automático desligado: conecte o número da empresa na aba Config. Por enquanto o botão abre o WhatsApp com a mensagem pronta."
      : null;

  return (
    <Card className="animate-fade-up">
      <CardHeader className="pb-3">
        <CardTitle>Mensagem para o cliente</CardTitle>
        <CardDescription>
          Texto pronto com cliente, rota, veículo e valor final do frete.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <pre className="max-h-[250px] overflow-y-auto whitespace-pre-wrap break-words rounded-lg border border-border bg-muted/50 p-4 font-sans text-[13px] leading-relaxed text-foreground">
          {quote.clientMessage}
        </pre>

        {disabled ? (
          <p className="rounded-md bg-warning-soft px-3 py-2 text-[11.5px] font-medium leading-snug text-warning-soft-foreground">
            Aguardando o recálculo da rota. O envio é liberado assim que o valor estiver atualizado.
          </p>
        ) : null}

        <div className="flex flex-col gap-2 sm:flex-row">
          <Button
            type="button"
            variant={canAutoSend ? "outline" : "default"}
            className="flex-1"
            onClick={handleCopy}
            disabled={disabled}
          >
            <Copy />
            Copiar mensagem
          </Button>

          {canAutoSend ? (
            <Button type="button" className="flex-1" onClick={handleSend} disabled={disabled || sending}>
              {sending ? <Loader2 className="animate-spin" /> : <Send />}
              {alreadySent ? "Reenviar" : "Enviar"} para {quote.clientPhone}
            </Button>
          ) : (
            <Button asChild variant="outline" className="flex-1">
              <a
                href={
                  disabled
                    ? undefined
                    : buildWhatsAppLink(
                        quote.clientMessage,
                        phoneOk ? toInternational(quote.clientPhone) : undefined,
                      )
                }
                target="_blank"
                rel="noopener noreferrer"
                aria-disabled={disabled}
                tabIndex={disabled ? -1 : undefined}
                className={disabled ? "pointer-events-none opacity-55" : undefined}
                onClick={(event) => {
                  if (disabled) event.preventDefault();
                }}
              >
                <MessageCircle />
                {phoneOk ? "Abrir conversa no WhatsApp" : "WhatsApp"}
              </a>
            </Button>
          )}
        </div>

        {alreadySent && lastSent ? (
          <p className="flex items-center gap-1.5 text-[12px] font-medium text-success">
            <CheckCheck className="h-3.5 w-3.5" />
            Enviada para {quote.clientPhone} às {timeLabel(lastSent.at)}
          </p>
        ) : hint ? (
          <p className="text-[11.5px] leading-snug text-muted-foreground">{hint}</p>
        ) : null}
      </CardContent>
    </Card>
  );
};
