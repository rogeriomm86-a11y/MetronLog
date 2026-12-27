import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { formatBRL, formatKm, formatPercent } from "@/lib/freight/format";
import { getCategoryLabel } from "@/lib/driver/categories";
import type { ExpenseCategoryKey } from "@/lib/driver/categories";
import { isCustomPeriod, tripCountLabel } from "@/lib/history/periods";
import type { TripHistory } from "@/hooks/use-trip-history";

const Kpi = ({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: ReactNode;
  tone?: "default" | "money" | "danger";
}) => (
  <div className="rounded-lg border border-border bg-card px-3 py-2.5">
    <p className="label-caps text-[10px]">{label}</p>
    <p
      className={cn(
        "num mt-1 text-[15px] font-bold leading-tight",
        tone === "money" && "text-money-strong",
        tone === "danger" && "text-destructive",
        tone === "default" && "text-foreground",
      )}
    >
      {value}
    </p>
  </div>
);

export const HistorySummaryCard = ({ history }: { history: TripHistory }) => {
  const summary = history.selectedPeriod;
  if (!summary) return null;

  const isCurrent = summary.period.key === history.currentPeriod.key;
  const isCustom = isCustomPeriod(summary.period);
  const revenue = summary.revenue;
  const costShare = revenue > 0 ? Math.min((summary.cost / revenue) * 100, 100) : 0;
  const profitShare = revenue > 0 ? Math.max((summary.profit / revenue) * 100, 0) : 0;

  const categoryTotals = (() => {
    const totals = new Map<ExpenseCategoryKey, number>();
    for (const trip of history.selectedTrips) {
      for (const expense of trip.expenses) {
        if (!expense.value) continue;
        totals.set(expense.category, (totals.get(expense.category) ?? 0) + expense.value);
      }
    }
    return [...totals.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([key, total]) => ({ key, label: getCategoryLabel(key), total }));
  })();

  return (
    <Card className="animate-fade-up">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-1">
            <CardTitle>Resumo do período</CardTitle>
            <CardDescription>{summary.period.label}</CardDescription>
          </div>
          {isCustom ? (
            <Badge variant="secondary">Datas escolhidas</Badge>
          ) : isCurrent ? (
            <Badge variant="money">Período atual</Badge>
          ) : (
            <Badge variant="secondary">Fechado</Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          <Kpi label="Viagens" value={summary.trips} />
          <Kpi label="KM rodados" value={formatKm(summary.km)} />
          <Kpi label="Receita" value={formatBRL(summary.revenue)} />
          <Kpi label="Custos" value={formatBRL(summary.cost)} tone="danger" />
          <Kpi
            label="Sobra"
            value={formatBRL(summary.profit)}
            tone={summary.profit < 0 ? "danger" : "money"}
          />
          <Kpi label="Margem" value={formatPercent(summary.marginPct)} />
        </div>

        <div className="space-y-1.5">
          <div className="flex h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full bg-destructive/70 transition-[width] duration-500 ease-out"
              style={{ width: `${costShare}%` }}
            />
            <div
              className="h-full bg-gradient-money transition-[width] duration-500 ease-out"
              style={{ width: `${profitShare}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-destructive/70" />
              Custos {formatBRL(summary.cost)}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-gradient-money" />
              Sobra {formatBRL(summary.profit)} · {formatBRL(summary.profitPerKm)}/km
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-border pt-3 text-[12px] text-muted-foreground">
          <span>
            Total geral:{" "}
            <strong className="font-semibold text-foreground">
              {tripCountLabel(history.totals.trips)}
            </strong>{" "}
            · receita {formatBRL(history.totals.revenue)}
          </span>
          <span>
            Sobra acumulada{" "}
            <strong
              className={cn(
                "font-semibold",
                history.totals.profit < 0 ? "text-destructive" : "text-money-strong",
              )}
            >
              {formatBRL(history.totals.profit)}
            </strong>
          </span>
        </div>

        {categoryTotals.length > 0 ? (
          <div className="border-t border-dashed border-border pt-3">
            <p className="label-caps mb-1.5">Despesas extras por categoria</p>
            <ul className="space-y-1">
              {categoryTotals.map((category) => (
                <li
                  key={category.key}
                  className="flex items-center justify-between gap-3 text-[12.5px]"
                >
                  <span className="text-muted-foreground">{category.label}</span>
                  <span className="num font-semibold text-foreground">
                    {formatBRL(category.total)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
};
