import { useEffect, useRef, useState, type ReactNode } from "react";

import { Input, type InputProps } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { numberToInput, parseNumber } from "@/lib/freight/format";

type NumberFieldProps = {
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
  placeholder?: string;
  prefix?: string;
  suffix?: string;
  variant?: InputProps["variant"];
  disabled?: boolean;
  fractionDigits?: number;
  hint?: ReactNode;
  badge?: ReactNode;
  trailing?: ReactNode;
  className?: string;
};

export const NumberField = ({
  label,
  value,
  onChange,
  placeholder,
  prefix,
  suffix,
  variant = "default",
  disabled,
  fractionDigits = 2,
  hint,
  badge,
  trailing,
  className,
}: NumberFieldProps) => {
  const [raw, setRaw] = useState(() => numberToInput(value, fractionDigits));
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!focused) setRaw(numberToInput(value, fractionDigits));
  }, [value, focused, fractionDigits]);

  return (
    <div className={cn("min-w-0", className)}>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <Label htmlFor={label} className="mb-0">
          {label}
        </Label>
        {badge}
      </div>
      <div className="relative">
        {prefix ? (
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] font-semibold text-muted-foreground">
            {prefix}
          </span>
        ) : null}
        <Input
          id={label}
          ref={inputRef}
          inputMode="decimal"
          value={raw}
          disabled={disabled}
          variant={variant}
          placeholder={placeholder}
          className={cn(prefix && "pl-11", (suffix || trailing) && "pr-12")}
          onChange={(event) => {
            setRaw(event.target.value);
            onChange(parseNumber(event.target.value));
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            setRaw(numberToInput(value, fractionDigits));
          }}
        />
        {trailing ? (
          <span className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center text-[13px] font-semibold text-muted-foreground">
            {trailing}
          </span>
        ) : suffix ? (
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[13px] font-semibold text-muted-foreground">
            {suffix}
          </span>
        ) : null}
      </div>
      {hint ? (
        <p className="mt-1.5 text-[12px] leading-snug text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
};
