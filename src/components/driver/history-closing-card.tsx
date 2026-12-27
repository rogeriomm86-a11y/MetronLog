import { useState } from "react";
import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { todayIsoDate } from "@/lib/history/periods";
import { cn } from "@/lib/utils";
import type { TripHistory } from "@/hooks/use-trip-history";

const DAYS = Array.from({ length: 31 }, (_, index) => index + 1);

type Mode = "fechamento" | "personalizado";

const rangeProblem = (start: string, end: string): string | null => {
  if (!start) return "Escolha a data de início.";
  if (start > todayIsoDate() && !end) return "A data de início está no futuro.";
  if (end && end < start) return "A data de fim é anterior à data de início.";
  return null;
};

export const HistoryClosingCard = ({ history }: { history: TripHistory }) => {
  const [mode, setMode] = useState<Mode>(history.customRange ? "personalizado" : "fechamento");
  const [start, setStart] = useState(history.customRange?.start ?? "");
  const [end, setEnd] = useState(history.customRange?.end ?? "");

  // Escolher um período na comparação limpa as datas: o card volta para "Por fechamento".
  const [lastRange, setLastRange] = useState(history.customRange);
  if (history.customRange !== lastRange) {
    setLastRange(history.customRange);
    if (lastRange && !history.customRange) setMode("fechamento");
  }

  const problem = start || end ? rangeProblem(start, end) : null;

  const apply = (nextStart: string, nextEnd: string) => {
    setStart(nextStart);
    setEnd(nextEnd);
    if (!rangeProblem(nextStart, nextEnd)) {
      history.setCustomRange({ start: nextStart, end: nextEnd || null });
    }
  };

  const changeMode = (next: Mode) => {
    setMode(next);
    if (next === "fechamento") history.setCustomRange(null);
    else if (start && !rangeProblem(start, end)) history.setCustomRange({ start, end: end || null });
  };

  const custom = mode === "personalizado" && history.customRange !== null;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle>Fechamento e períodos</CardTitle>
        <CardDescription>
          Agrupe as viagens pelo dia em que o seu mês fecha, ou escolha as datas do período.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div role="radiogroup" aria-label="Tipo de período" className="flex flex-wrap gap-1.5">
          {(
            [
              ["fechamento", "Por fechamento"],
              ["personalizado", "Escolher datas"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={mode === value}
              onClick={() => changeMode(value)}
              className={cn(
                "chip transition-colors duration-150 ease-out",
                mode === value
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-secondary-foreground hover:bg-primary-soft hover:text-primary-soft-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          {mode === "fechamento" ? (
            <div className="sm:max-w-[200px]">
              <Label className="mb-1.5">Fechamento no dia</Label>
              <Select
                value={String(history.closingDay)}
                onValueChange={(value) => history.setClosingDay(Number(value))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-[260px]">
                  {DAYS.map((day) => (
                    <SelectItem key={day} value={String(day)}>
                      {day === 1 ? "Dia 1 (mês cheio)" : `Dia ${day}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-end gap-2">
                <div>
                  <Label htmlFor="periodo-inicio" className="mb-1.5">
                    Data de início
                  </Label>
                  <Input
                    id="periodo-inicio"
                    type="date"
                    value={start}
                    max={end || undefined}
                    onChange={(event) => apply(event.target.value, end)}
                    className="w-[170px]"
                  />
                </div>
                <div>
                  <Label htmlFor="periodo-fim" className="mb-1.5">
                    Data de fim <span className="font-normal normal-case text-muted-foreground">(opcional)</span>
                  </Label>
                  <Input
                    id="periodo-fim"
                    type="date"
                    value={end}
                    min={start || undefined}
                    onChange={(event) => apply(start, event.target.value)}
                    className="w-[170px]"
                  />
                </div>
                {end ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => apply(start, "")}
                    aria-label="Limpar data de fim (até hoje)"
                  >
                    <X />
                    Até hoje
                  </Button>
                ) : null}
              </div>
              <p className={cn("text-[11.5px]", problem ? "text-destructive" : "text-muted-foreground")}>
                {problem ?? "Sem data de fim, o resumo vai da data de início até hoje."}
              </p>
            </div>
          )}

          <div className="rounded-lg border border-border bg-muted/40 px-3.5 py-2.5">
            <p className="label-caps">{custom ? "Período escolhido" : "Período atual"}</p>
            <p className="num mt-0.5 text-[13.5px] font-semibold text-foreground">
              {custom && history.selectedPeriod
                ? history.selectedPeriod.period.label
                : history.currentPeriod.label}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
