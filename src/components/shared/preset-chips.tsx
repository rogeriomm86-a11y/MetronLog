import { cn } from "@/lib/utils";

type PresetChipsProps = {
  options: readonly number[];
  value: number;
  onSelect: (value: number) => void;
  suffix?: string;
};

export const PresetChips = ({ options, value, onSelect, suffix = "%" }: PresetChipsProps) => {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((option) => {
        const active = Math.abs(value - option) < 0.001;
        return (
          <button
            key={option}
            type="button"
            onClick={() => onSelect(option)}
            aria-pressed={active}
            className={cn(
              "chip transition-colors duration-150 ease-out",
              active
                ? "bg-primary text-primary-foreground shadow-xs"
                : "bg-secondary text-secondary-foreground hover:bg-primary-soft hover:text-primary-soft-foreground",
            )}
          >
            {option}
            {suffix}
          </button>
        );
      })}
    </div>
  );
};
