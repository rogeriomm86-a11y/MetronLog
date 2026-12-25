import { useEffect, useState } from "react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { numberToInput, parseNumber } from "@/lib/freight/format";

type CurrencyInputProps = {
  value: number | null;
  onChange: (value: number | null) => void;
  ariaLabel: string;
  placeholder?: string;
  className?: string;
};

export const CurrencyInput = ({
  value,
  onChange,
  ariaLabel,
  placeholder = "0,00",
  className,
}: CurrencyInputProps) => {
  const [raw, setRaw] = useState(() => numberToInput(value, 2));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) setRaw(numberToInput(value, 2));
  }, [value, focused]);

  return (
    <div className={cn("relative", className)}>
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] font-semibold text-muted-foreground">
        R$
      </span>
      <Input
        aria-label={ariaLabel}
        inputMode="decimal"
        value={raw}
        placeholder={placeholder}
        variant="money"
        className="pl-11"
        onChange={(event) => {
          setRaw(event.target.value);
          onChange(parseNumber(event.target.value));
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          setRaw(numberToInput(value, 2));
        }}
      />
    </div>
  );
};
