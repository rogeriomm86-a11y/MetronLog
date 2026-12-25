import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BreakdownRow } from "@/components/shared/breakdown-row";
import { ANTT_SOURCE } from "@/lib/freight/antt-tables";
import { formatBRL, formatDecimal } from "@/lib/freight/format";
import type { FreightQuote } from "@/hooks/use-freight-quote";

export const ResultBreakdown = ({ quote }: { quote: FreightQuote }) => {
  const { result } = quote;
  const coefficient = result.coefficient;

  return (
    <Card className="animate-fade-up">
      <CardHeader className="pb-2">
        <CardTitle>Composição do frete</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col">
          <BreakdownRow
            label="Piso mínimo ANTT"
            hint={
              coefficient
                ? `${formatBRL(coefficient.ccd)}/km x ${formatDecimal(result.billingKm, 0)} km + ${formatBRL(coefficient.cc)}`
                : "Combinação indisponível na tabela"
            }
            value={formatBRL(result.anttBase)}
          />
          <BreakdownRow
            label="Pedágio"
            hint={
              result.toll.mode === "manual"
                ? "Valor informado manualmente"
                : `${result.toll.plazas} praça(s) x ${quote.axles} eixos x ${formatBRL(quote.tollRate)}`
            }
            value={formatBRL(result.toll.value)}
          />
          <BreakdownRow
            label="Subtotal (ANTT + pedágio)"
            variant="strong"
            value={formatBRL(result.subtotal)}
          />
          <BreakdownRow
            label={`Margem ${formatDecimal(quote.marginPct, 2)}%`}
            hint={`Aplicada sobre ${formatBRL(result.subtotal)}`}
            value={formatBRL(result.marginValue)}
          />
          <BreakdownRow
            label={`Impostos ${formatDecimal(quote.taxPct, 2)}%`}
            hint={`Aplicados sobre ${formatBRL(result.subtotal + result.marginValue)}`}
            value={formatBRL(result.taxValue)}
          />
          {result.deliverySurcharge > 0 ? (
            <BreakdownRow
              label={`Acréscimo de entregas (${result.deliveryCount} × ${formatBRL(quote.surchargePerDelivery)})`}
              hint="Entregas intermediárias, somadas ao frete final"
              value={formatBRL(result.deliverySurcharge)}
            />
          ) : null}
          <BreakdownRow
            label="Frete final ao cliente"
            variant="total"
            value={formatBRL(result.finalClient)}
          />
        </div>

        <p className="mt-4 border-t border-dashed border-border pt-3 text-[11.5px] leading-snug text-muted-foreground">
          Coeficientes de {ANTT_SOURCE.resolution} - {ANTT_SOURCE.update}. O piso é obrigatório por
          lei: o frete não pode ser contratado abaixo dele.
        </p>
      </CardContent>
    </Card>
  );
};
