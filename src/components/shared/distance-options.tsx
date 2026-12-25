import { cn } from "@/lib/utils";
import { formatKm } from "@/lib/freight/format";
import type { RouteOptions } from "@/lib/freight/geo";

export type DistanceOptionKey = "menor" | "medio" | "maior";

const OPTIONS: { key: DistanceOptionKey; label: string }[] = [
  { key: "menor", label: "Menor km" },
  { key: "medio", label: "Médio km" },
  { key: "maior", label: "Maior km" },
];

type DistanceOptionsProps = {
  options: RouteOptions | null;
  value: DistanceOptionKey;
  auto: boolean;
  onSelect: (option: DistanceOptionKey) => void;
};

export const DistanceOptions = ({ options, value, auto, onSelect }: DistanceOptionsProps) => {
  if (!options) return null;

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {OPTIONS.map((option) => {
        const active = auto && value === option.key;
        return (
          <button
            key={option.key}
            type="button"
            aria-pressed={active}
            aria-label={`${option.label}: ${formatKm(options[option.key])}`}
            title={`Usar ${option.label.toLowerCase()}`}
            onClick={() => onSelect(option.key)}
            className={cn(
              "chip gap-1 transition-colors duration-150 ease-out",
              active
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-secondary-foreground hover:bg-primary-soft hover:text-primary-soft-foreground",
            )}
          >
            {option.label}
            <span className={cn("num", active ? "text-primary-foreground" : "text-foreground/70")}>
              {formatKm(options[option.key])}
            </span>
          </button>
        );
      })}

      {!auto ? (
        <span className="text-[11px] leading-snug text-muted-foreground">usando KM manual</span>
      ) : options.estimada ? (
        <span className="text-[11px] leading-snug text-muted-foreground">
          variação estimada em 4%
        </span>
      ) : null}
    </div>
  );
};
