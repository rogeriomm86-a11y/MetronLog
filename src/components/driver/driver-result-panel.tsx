import type { ReactNode } from "react";
import { BookmarkPlus, ClipboardCheck, Loader2, MapPin, RotateCcw, Truck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AnimatedMoney } from "@/components/shared/animated-money";
import { BreakdownRow } from "@/components/shared/breakdown-row";
import { cn } from "@/lib/utils";
import { formatBRL, formatDecimal, formatKm, formatPercent } from "@/lib/freight/format";
import { getCategoryLabel } from "@/lib/driver/categories";
import {
  LOW_MARGIN_PCT,
  TARGET_MARGIN_PCT,
  type DriverResult,
  type DriverVerdict,
} from "@/lib/driver/calculate";
import type { DriverCheck } from "@/hooks/use-driver-check";

const VERDICT_META: Record<
  DriverVerdict,
  { label: string; variant: "success" | "warning" | "destructive" }
> = {
  bom: { label: "Vale a pena", variant: "success" },
  atencao: { label: "Margem apertada", variant: "warning" },
  ruim: { label: "Frete baixo", variant: "destructive" },
  prejuizo: { label: "Prejuízo", variant: "destructive" },
};

const verdictMessage = (result: DriverResult): string => {
  if (result.verdict === "prejuizo") {
    return "Os custos passam do frete recebido. Essa viagem fecha no vermelho.";
  }
  if (result.verdict === "bom") {
    return `Margem de ${formatPercent(result.marginPct)}, acima da meta de ${TARGET_MARGIN_PCT}%.`;
  }
  if (result.verdict === "atencao") {
    return `Margem entre ${LOW_MARGIN_PCT}% e ${TARGET_MARGIN_PCT}%. Um imprevisto na estrada pode zerar o lucro.`;
  }
  return `Margem abaixo de ${LOW_MARGIN_PCT}%. Negocie o valor do frete ou reveja os custos.`;
};

const StatTile = ({ label, value }: { label: string; value: ReactNode }) => (
  <Card className="p-3 sm:p-4">
    <p className="label-caps text-[10px] sm:text-[11px]">{label}</p>
    <p className="num mt-1 text-[15px] font-bold leading-tight text-foreground sm:text-[17px]">
      {value}
    </p>
  </Card>
);

const CostShareBar = ({ result }: { result: DriverResult }) => {
  const denominator = Math.max(result.freight, result.totalCost) || 1;
  const segments = [
    { key: "diesel", label: "Diesel", value: result.dieselCost, className: "bg-primary" },
    { key: "toll", label: "Pedágio", value: result.tollCost, className: "bg-warning" },
    {
      key: "depreciation",
      label: "Depreciação",
      value: result.depreciationCost,
      className: "bg-border-strong",
    },
    { key: "commission", label: "Comissão", value: result.commissionCost, className: "bg-success" },
    {
      key: "expenses",
      label: "Despesas",
      value: result.additionalCost,
      className: "bg-muted-foreground/50",
    },
    {
      key: "profit",
      label: result.netProfit >= 0 ? "Sobra" : "Prejuízo",
      value: Math.abs(result.netProfit),
      className: result.netProfit >= 0 ? "bg-gradient-money" : "bg-destructive",
    },
  ].filter((segment) => segment.value > 0);

  return (
    <div className="space-y-3">
      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted">
        {segments.map((segment) => (
          <div
            key={segment.key}
            className={cn("h-full transition-[width] duration-500 ease-out", segment.className)}
            style={{ width: `${(segment.value / denominator) * 100}%` }}
          />
        ))}
      </div>
      <ul className="grid gap-1.5 sm:grid-cols-2">
        {segments.map((segment) => (
          <li key={segment.key} className="flex items-center justify-between gap-2 text-[12px]">
            <span className="flex min-w-0 items-center gap-1.5">
              <span className={cn("h-2 w-2 shrink-0 rounded-full", segment.className)} />
              <span className="truncate text-muted-foreground">{segment.label}</span>
            </span>
            <span className="num shrink-0 font-semibold text-foreground">
              {formatBRL(segment.value)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};

const EmptyDriverResult = () => (
  <Card className="border-dashed shadow-none animate-fade-up">
    <CardContent className="flex flex-col items-center gap-4 px-6 py-10 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-soft text-primary-soft-foreground">
        <ClipboardCheck className="h-6 w-6" />
      </span>
      <div className="space-y-1.5">
        <p className="font-display text-[16px] font-semibold text-foreground">
          O frete compensa para você?
        </p>
        <p className="max-w-[290px] text-[13px] leading-relaxed text-muted-foreground">
          Informe a rota, o valor do frete e os custos da viagem para ver a sobra real do caminhão.
        </p>
      </div>
      <ul className="mt-1 space-y-2 text-left">
        {[
          "KM e pedágio automáticos pela rota",
          "Diesel, comissão e depreciação por km",
          "Despesas extras categorizadas",
        ].map((text) => (
          <li key={text} className="flex items-center gap-2.5">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-money" />
            <span className="text-[12.5px] text-muted-foreground">{text}</span>
          </li>
        ))}
      </ul>
    </CardContent>
  </Card>
);

export const DriverResultPanel = ({
  check,
  onSaveQuery,
  savingQuery,
  onAddToFleet,
}: {
  check: DriverCheck;
  onSaveQuery: () => void;
  savingQuery: boolean;
  onAddToFleet: () => void;
}) => {
  const { result } = check;

  if (!result.ready) return <EmptyDriverResult />;

  const verdict = VERDICT_META[result.verdict];
  const isLoss = result.netProfit < 0;
  const routeLabel =
    check.origin && check.destination
      ? `${check.origin.label} → ${check.destination.label}`
      : "Rota não definida";

  return (
    <div className="space-y-4">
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
            <Badge variant="secondary">{formatKm(result.km)}</Badge>
            <Badge variant={verdict.variant}>{verdict.label}</Badge>
          </div>

          <div>
            <p className="label-caps">Sobra para o caminhão</p>
            <AnimatedMoney
              value={result.netProfit}
              className={cn(
                "mt-1.5 block text-[36px] font-bold leading-none tracking-[-0.02em] md:text-[42px]",
                isLoss ? "text-destructive" : "text-foreground",
              )}
            />
            <p className="mt-2.5 text-[12.5px] leading-snug text-muted-foreground">
              {formatPercent(result.marginPct)} do frete recebido ·{" "}
              {formatBRL(result.profitPerKm)} por km
            </p>
            {result.emptyKm > 0 || result.returnKm > 0 ? (
              <p className="mt-1 text-[11.5px] leading-snug text-muted-foreground">
                {formatKm(result.loadedKm)} carregado
                {result.emptyKm > 0 ? ` + ${formatKm(result.emptyKm)} vazio` : ""}
                {result.returnKm > 0 ? ` + ${formatKm(result.returnKm)} de volta` : ""} ·{" "}
                {formatKm(result.totalKm)} no total
              </p>
            ) : null}
          </div>

          <p className="rounded-lg border border-border bg-muted/40 px-3.5 py-2.5 text-[12.5px] leading-snug text-muted-foreground">
            {verdictMessage(result)}
          </p>
        </CardContent>
      </Card>

      <Card className="animate-fade-up">
        <CardHeader className="pb-2">
          <CardTitle>Para onde vai o frete</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <CostShareBar result={result} />

          <div className="flex flex-col">
            <BreakdownRow
              label="Frete recebido"
              variant="strong"
              hint={`${formatBRL(result.revenuePerKm)} por km`}
              value={formatBRL(result.freight)}
            />
            <BreakdownRow
              label="Diesel"
              hint={`${formatDecimal(result.liters, 1)} L × ${formatBRL(check.dieselPrice)} · ${formatKm(result.totalKm)} rodados`}
              value={formatBRL(result.dieselCost)}
            />
            <BreakdownRow
              label="Pedágio"
              hint={`${result.tollPlazas} praça(s) × ${check.axles} eixos${
                result.emptyToll > 0 ? ` + ${formatBRL(result.emptyToll)} ida vazia` : ""
              }${result.returnToll > 0 ? ` + ${formatBRL(result.returnToll)} volta` : ""} · estimativa`}
              value={formatBRL(result.tollCost)}
            />
            <BreakdownRow
              label="Depreciação"
              hint={`${formatBRL(check.depreciationPerKm)} × ${formatKm(result.totalKm)}`}
              value={formatBRL(result.depreciationCost)}
            />
            <BreakdownRow
              label={`Comissão ${formatPercent(check.commissionPct)}`}
              hint={`Sobre ${formatBRL(result.freight)}`}
              value={formatBRL(result.commissionCost)}
            />
            <BreakdownRow
              label="Despesas adicionais"
              hint={
                result.categoryTotals.length > 0
                  ? `${result.categoryTotals.length} categoria(s) lançada(s)`
                  : "Nenhuma despesa lançada"
              }
              value={formatBRL(result.additionalCost)}
            />
            <BreakdownRow
              label="Total de custos"
              variant="strong"
              value={formatBRL(result.totalCost)}
            />
            <BreakdownRow
              label={isLoss ? "Prejuízo" : "Sobra para o caminhão"}
              variant="total"
              value={formatBRL(result.netProfit)}
            />
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <StatTile label="Custo por km" value={formatBRL(result.costPerKm)} />
        <StatTile label="Lucro por km" value={formatBRL(result.profitPerKm)} />
        <StatTile label="Margem" value={formatPercent(result.marginPct)} />
      </div>

      <Card className="animate-fade-up">
        <CardContent className="space-y-2 pt-5 md:pt-6">
          <p className="label-caps">Referências</p>
          <div className="flex items-center justify-between gap-3 text-[12.5px]">
            <span className="text-muted-foreground">Frete mínimo (empata)</span>
            <span className="num font-semibold text-foreground">
              {formatBRL(result.breakEvenFreight)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3 text-[12.5px]">
            <span className="text-muted-foreground">Para {TARGET_MARGIN_PCT}% de margem</span>
            <span className="num font-semibold text-money-strong">
              {formatBRL(result.targetFreight)}
            </span>
          </div>

          {result.categoryTotals.length > 0 ? (
            <div className="border-t border-dashed border-border pt-2.5">
              <p className="label-caps mb-1.5">Despesas por categoria</p>
              <ul className="space-y-1">
                {result.categoryTotals.map((category) => (
                  <li
                    key={category.key}
                    className="flex items-center justify-between gap-3 text-[12.5px]"
                  >
                    <span className="text-muted-foreground">{getCategoryLabel(category.key)}</span>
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

      <div className="flex flex-col gap-2">
        <div className="grid gap-2 sm:grid-cols-2">
          <Button type="button" variant="outline" className="w-full" onClick={onSaveQuery} disabled={savingQuery}>
            {savingQuery ? <Loader2 className="animate-spin" /> : <BookmarkPlus />}
            Salvar consulta
          </Button>
          <Button type="button" className="w-full" onClick={onAddToFleet}>
            <Truck />
            Incluir no controle de frota
          </Button>
        </div>
        <Button type="button" variant="outline" className="w-full" onClick={check.reset}>
          <RotateCcw />
          Nova análise
        </Button>
      </div>
    </div>
  );
};
