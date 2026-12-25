import { Copy, MessageCircle } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { buildWhatsAppLink } from "@/lib/freight/client-message";
import type { FreightQuote } from "@/hooks/use-freight-quote";

type ClientMessageCardProps = {
  quote: FreightQuote;
  disabled?: boolean;
};

export const ClientMessageCard = ({ quote, disabled = false }: ClientMessageCardProps) => {
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(quote.clientMessage);
      toast.success("Mensagem copiada para o cliente");
    } catch {
      toast.error("Não foi possível copiar automaticamente");
    }
  };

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
          <Button type="button" className="flex-1" onClick={handleCopy} disabled={disabled}>
            <Copy />
            Copiar mensagem
          </Button>
          <Button asChild variant="outline" className="flex-1">
            <a
              href={disabled ? undefined : buildWhatsAppLink(quote.clientMessage)}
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
              WhatsApp
            </a>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
