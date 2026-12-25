import { TrendingDown, Truck } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { AnimatedMoney } from "@/components/shared/animated-money";
import { formatBRL, formatDecimal } from "@/lib/freight/format";
import type { FreightQuote } from "@/hooks/use-freight-quote";

export const DriverPayoutCard = ({ quote }: { quote: FreightQuote }) => {
  const { result } = quote;
  const share = Math.min(Math.max(result.driverSharePct, 0), 100);

  return (
    <Card className="relative overflow-hidden border-money/30 shadow-glow animate-fade-up">
      <div className="pointer-events-none absolute inset-0 bg-gradient-payout" aria-hidden />
      <span
        className="pointer-events-none absolute inset-y-0 left-0 w-[3px] bg-gradient-money"
        aria-hidden
      />
      <CardContent className="relative space-y-4 pt-5 md:pt-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="label-caps text-money-strong">Frete do motorista</p>
            <AnimatedMoney
              value={result.driverValue}
              className="mt-1.5 block text-[30px] font-bold leading-none tracking-[-0.02em] text-money-strong md:text-[34px]"
            />
          </div>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-money-soft text-money-soft-foreground">
            <Truck className="h-5 w-5" />
          </span>
        </div>

        <p className="text-[12.5px] leading-snug text-muted-foreground">
          Piso ANTT {formatBRL(result.anttBase)} + pedágio {formatBRL(result.toll.value)} · sem
          margem nem impostos
        </p>

        <div className="space-y-2">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-gradient-money transition-[width] duration-500 ease-out"
              style={{ width: `${share}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[12px] font-medium text-muted-foreground">
              {formatDecimal(share, 1)}% do frete final
            </span>
            <span className="chip chip-success">
              <TrendingDown className="h-3 w-3" />
              Retido: {formatBRL(result.companyValue)}
            </span>
          </div>
        </div>

        <p className="text-[12px] leading-snug text-muted-foreground">
          {formatBRL(result.driverPerKm)} por km rodado · margem e impostos ficam com a operação.
        </p>
      </CardContent>
    </Card>
  );
};
