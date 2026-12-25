import { AlertTriangle, MapPin } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { AnimatedMoney } from "@/components/shared/animated-money";
import { formatBRL, formatKm } from "@/lib/freight/format";
import { getLoadTypeLabel, getOperationShort } from "@/lib/freight/antt-tables";
import type { FreightQuote } from "@/hooks/use-freight-quote";

export const ResultHero = ({ quote }: { quote: FreightQuote }) => {
  const { result } = quote;
  const routeLabel =
    quote.origin && quote.destination
      ? `${quote.origin.label} → ${quote.destination.label}`
      : "Rota não definida";

  return (
    <Card className="relative overflow-hidden bg-gradient-surface animate-fade-up">
      <div
        className="pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full bg-money/10 blur-3xl"
        aria-hidden
      />
      <CardContent className="relative space-y-4 pt-5 md:pt-6">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="default" className="max-w-full">
            <MapPin className="h-3 w-3 shrink-0" />
            <span className="truncate">{routeLabel}</span>
          </Badge>
          <Badge variant="secondary">{formatKm(result.billingKm)}</Badge>
          <Badge variant="outline">{getOperationShort(quote.operation)}</Badge>
          {result.deliveryCount > 0 ? (
            <Badge variant="money">{result.deliveryCount} entrega{result.deliveryCount > 1 ? "s" : ""}</Badge>
          ) : null}
        </div>

        <div>
          <p className="label-caps">Frete final ao cliente</p>
          <AnimatedMoney
            value={result.finalClient}
            className="mt-1.5 block text-[36px] font-bold leading-none tracking-[-0.02em] text-foreground md:text-[42px]"
          />
          <p className="mt-2.5 text-[12.5px] leading-snug text-muted-foreground">
            {formatBRL(result.finalPerKm)} por km
            {quote.client ? ` · ${quote.client}` : " · cliente não informado"}
          </p>
          <p className="mt-1 text-[12px] leading-snug text-muted-foreground">
            {getLoadTypeLabel(quote.loadType)} · {quote.axles} eixos
            {quote.returnEmpty ? " · com retorno vazio" : ""}
            {result.deliveryCount > 0
              ? ` · ${result.deliveryCount + 1} paradas`
              : ""}
          </p>
        </div>

        {result.unavailable ? (
          <div className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning-soft px-3.5 py-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning-soft-foreground" />
            <p className="text-[12.5px] leading-snug text-warning-soft-foreground">
              Sem piso ANTT para {getLoadTypeLabel(quote.loadType)} com {quote.axles} eixos na{" "}
              {getOperationShort(quote.operation)}. Ajuste os eixos ou a tabela na aba Tabela ANTT.
            </p>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
};
