import { ChevronUp } from "lucide-react";

import { Button } from "@/components/ui/button";
import { AnimatedMoney } from "@/components/shared/animated-money";
import { cn } from "@/lib/utils";
import { formatPercent } from "@/lib/freight/format";
import type { DriverCheck } from "@/hooks/use-driver-check";

export const DriverSummaryBar = ({ check }: { check: DriverCheck }) => {
  if (!check.result.ready) return null;

  const isLoss = check.result.netProfit < 0;

  const handleScroll = () => {
    document
      .getElementById("resultado-motorista")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 backdrop-blur-md lg:hidden">
      <div className="mx-auto flex w-full max-w-[1280px] items-center justify-between gap-3 px-4 py-3">
        <div className="min-w-0">
          <p className="label-caps">{isLoss ? "Prejuízo" : "Sobra"}</p>
          <AnimatedMoney
            value={check.result.netProfit}
            className={cn(
              "block text-[17px] font-bold leading-tight",
              isLoss ? "text-destructive" : "text-money-strong",
            )}
          />
        </div>

        <div className="shrink-0 text-right">
          <p className="label-caps">Margem</p>
          <p className="num text-[17px] font-bold leading-tight text-foreground">
            {formatPercent(check.result.marginPct)}
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Ver análise completa"
          onClick={handleScroll}
        >
          <ChevronUp />
        </Button>
      </div>
    </div>
  );
};
