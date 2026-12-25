import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { TripHistory } from "@/hooks/use-trip-history";

const DAYS = Array.from({ length: 31 }, (_, index) => index + 1);

export const HistoryClosingCard = ({ history }: { history: TripHistory }) => {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle>Fechamento e períodos</CardTitle>
        <CardDescription>
          Defina o dia em que o seu mês fecha. As viagens são agrupadas pelo período de fechamento.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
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

        <div className="rounded-lg border border-border bg-muted/40 px-3.5 py-2.5">
          <p className="label-caps">Período atual</p>
          <p className="num mt-0.5 text-[13.5px] font-semibold text-foreground">
            {history.currentPeriod.label}
          </p>
        </div>
      </CardContent>
    </Card>
  );
};
