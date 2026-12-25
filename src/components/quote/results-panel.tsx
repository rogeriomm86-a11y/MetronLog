import { ClipboardList, Copy, Loader2, RotateCcw, Route, Truck } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ResultHero } from "@/components/quote/result-hero";
import { ResultBreakdown } from "@/components/quote/result-breakdown";
import { DriverPayoutCard } from "@/components/quote/driver-payout-card";
import { ClientMessageCard } from "@/components/quote/client-message-card";
import type { FreightQuote } from "@/hooks/use-freight-quote";

const EmptyResults = () => (
  <Card className="border-dashed shadow-none animate-fade-up">
    <CardContent className="flex flex-col items-center gap-4 px-6 py-10 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-soft text-primary-soft-foreground">
        <Route className="h-6 w-6" />
      </span>
      <div className="space-y-1.5">
        <p className="font-display text-[16px] font-semibold text-foreground">
          Sua cotação aparece aqui
        </p>
        <p className="max-w-[280px] text-[13px] leading-relaxed text-muted-foreground">
          Informe origem, destino e a carga para ver o frete final e o valor do motorista em tempo
          real.
        </p>
      </div>
      <ul className="mt-1 space-y-2 text-left">
        {[
          { icon: Route, text: "KM rodoviário calculado automaticamente" },
          { icon: Truck, text: "Pedágio estimado por eixo e praça" },
          { icon: ClipboardList, text: "ANTT + pedágio + margem + imposto" },
        ].map((item) => (
          <li key={item.text} className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-secondary text-secondary-foreground">
              <item.icon className="h-3.5 w-3.5" />
            </span>
            <span className="text-[12.5px] text-muted-foreground">{item.text}</span>
          </li>
        ))}
      </ul>
    </CardContent>
  </Card>
);

export const ResultsPanel = ({ quote }: { quote: FreightQuote }) => {
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(quote.summaryText);
      toast.success("Resumo da cotação copiado");
    } catch {
      toast.error("Não foi possível copiar automaticamente");
    }
  };

  if (!quote.result.ready) {
    return (
      <div className="space-y-4">
        <EmptyResults />
      </div>
    );
  }

  return (
    <div className="space-y-4" aria-busy={quote.distanceLoading}>
      {quote.distanceLoading ? (
        <div className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning-soft px-3.5 py-2.5">
          <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-warning-soft-foreground" />
          <p className="text-[12px] font-medium leading-snug text-warning-soft-foreground">
            Recalculando a rota — os valores serão atualizados em instantes.
          </p>
        </div>
      ) : null}

      <div
        className={
          quote.distanceLoading
            ? "pointer-events-none space-y-4 opacity-50 transition-opacity"
            : "space-y-4 transition-opacity"
        }
      >
        <ResultHero quote={quote} />
        <ResultBreakdown quote={quote} />
        <DriverPayoutCard quote={quote} />
      </div>

      <ClientMessageCard quote={quote} disabled={quote.distanceLoading} />

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          type="button"
          variant="outline"
          className="flex-1"
          onClick={handleCopy}
          disabled={quote.distanceLoading}
        >
          <Copy />
          Resumo completo
        </Button>
        <Button
          type="button"
          variant="ghost"
          className="flex-1"
          onClick={() => {
            quote.reset();
            toast.success("Nova cotação iniciada");
          }}
          disabled={quote.distanceLoading}
        >
          <RotateCcw />
          Nova cotação
        </Button>
      </div>
    </div>
  );
};
