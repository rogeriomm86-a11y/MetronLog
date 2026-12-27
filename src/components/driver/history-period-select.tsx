import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { isCustomPeriod, tripCountLabel } from "@/lib/history/periods";
import type { TripHistory } from "@/hooks/use-trip-history";

/** Seletor compacto dos mesmos períodos da comparação, para as abas sem o card "Comparar períodos". */
export const HistoryPeriodSelect = ({ history }: { history: TripHistory }) => {
  const selected = history.selectedPeriod;
  const custom = selected && isCustomPeriod(selected.period) ? selected : null;

  return (
    <div className="max-w-[360px]">
      <Label htmlFor="comprovantes-periodo" className="mb-1.5">
        Período
      </Label>
      <Select value={history.selectedPeriodKey} onValueChange={history.selectPeriod}>
        <SelectTrigger id="comprovantes-periodo">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {custom ? (
            <SelectItem value={custom.period.key} disabled>
              Datas escolhidas: {custom.period.label} · {tripCountLabel(custom.trips)}
            </SelectItem>
          ) : null}
          {history.periods.map((item) => (
            <SelectItem key={item.period.key} value={item.period.key}>
              {item.period.shortLabel} · {item.period.range} · {tripCountLabel(item.trips)}
              {item.period.key === history.currentPeriod.key ? " (atual)" : ""}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};
