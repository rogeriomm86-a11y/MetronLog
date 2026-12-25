import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { ANTT_AXLE_COLUMNS } from "@/lib/freight/antt-tables";

type AxleSelectorProps = {
  value: number;
  onChange: (value: number) => void;
  label?: string;
  hint?: string | null;
};

export const AxleSelector = ({
  value,
  onChange,
  label = "Eixos carregados",
  hint = "Colunas oficiais da tabela ANTT: 2, 3, 4, 5, 6, 7 e 9 eixos carregados.",
}: AxleSelectorProps) => {
  return (
    <div>
      <Label className="mb-1.5">{label}</Label>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
        {ANTT_AXLE_COLUMNS.map((axle) => {
          const active = axle === value;
          return (
            <button
              key={axle}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(axle)}
              className={cn(
                "h-11 w-14 rounded-md border text-sm font-semibold tabular-nums transition-[background-color,border-color,color,box-shadow] duration-150 ease-out",
                active
                  ? "border-primary bg-primary text-primary-foreground shadow-xs"
                  : "border-input bg-card text-muted-foreground hover:border-primary/45 hover:text-foreground",
              )}
            >
              {axle}
            </button>
          );
        })}
      </div>
      {hint ? (
        <p className="mt-1.5 text-[12px] leading-snug text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
};
