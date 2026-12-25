import { ArrowDownRight, ArrowUpRight } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { formatBRL, formatPercent } from "@/lib/freight/format";
import type { PeriodSummary } from "@/lib/history/periods";
import { tripCountLabel } from "@/lib/history/periods";

type HistoryPeriodComparisonProps = {
  periods: PeriodSummary[];
  selectedKey: string;
  currentKey: string;
  onSelect: (key: string) => void;
};

export const HistoryPeriodComparison = ({
  periods,
  selectedKey,
  currentKey,
  onSelect,
}: HistoryPeriodComparisonProps) => {
  const maxAbsProfit = Math.max(...periods.map((item) => Math.abs(item.profit)), 1);

  return (
    <Card className="animate-fade-up">
      <CardHeader className="pb-3">
        <CardTitle>Comparar períodos</CardTitle>
        <CardDescription>
          Toque em um período para ver as viagens. A variação compara com o período anterior.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {periods.map((item, index) => {
          const previous = periods[index + 1];
          const variation =
            item.trips > 0 && previous && previous.trips > 0 && previous.profit !== 0
              ? ((item.profit - previous.profit) / Math.abs(previous.profit)) * 100
              : null;
          const active = item.period.key === selectedKey;
          const isCurrent = item.period.key === currentKey;

          return (
            <button
              key={item.period.key}
              type="button"
              onClick={() => onSelect(item.period.key)}
              aria-pressed={active}
              className={cn(
                "w-full rounded-lg border px-3 py-2.5 text-left transition-colors duration-150 ease-out",
                active
                  ? "border-primary/45 bg-primary-soft/60"
                  : "border-border bg-card hover:border-border-strong hover:bg-muted/40",
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <span className="flex flex-wrap items-center gap-1.5">
                  <span className="font-display text-[13px] font-semibold text-foreground">
                    {item.period.shortLabel}
                  </span>
                  {isCurrent ? <Badge variant="money">Atual</Badge> : null}
                  {variation !== null ? (
                    <span className={cn("chip", variation >= 0 ? "chip-success" : "chip-danger")}>
                      {variation >= 0 ? (
                        <ArrowUpRight className="h-3 w-3" />
                      ) : (
                        <ArrowDownRight className="h-3 w-3" />
                      )}
                      {formatPercent(Math.abs(variation))}
                    </span>
                  ) : null}
                </span>

                <span
                  className={cn(
                    "num text-[13px] font-semibold",
                    item.profit < 0 ? "text-destructive" : "text-foreground",
                  )}
                >
                  {formatBRL(item.profit)}
                </span>
              </div>

              <p className="mt-0.5 text-[11.5px] leading-snug text-muted-foreground">
                {item.period.range} · {tripCountLabel(item.trips)} · receita {formatBRL(item.revenue)}
              </p>

              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className={cn(
                    "h-full rounded-full transition-[width] duration-500 ease-out",
                    item.profit >= 0 ? "bg-gradient-money" : "bg-destructive",
                  )}
                  style={{ width: `${(Math.abs(item.profit) / maxAbsProfit) * 100}%` }}
                />
              </div>
            </button>
          );
        })}
      </CardContent>
    </Card>
  );
};
