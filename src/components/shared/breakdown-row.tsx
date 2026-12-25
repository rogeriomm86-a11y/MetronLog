import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type BreakdownRowProps = {
  label: string;
  hint?: ReactNode;
  value: ReactNode;
  variant?: "default" | "strong" | "total";
  className?: string;
};

export const BreakdownRow = ({
  label,
  hint,
  value,
  variant = "default",
  className,
}: BreakdownRowProps) => {
  const isTotal = variant === "total";

  return (
    <div
      className={cn(
        "flex items-start justify-between gap-4 border-b border-border py-2.5 last:border-b-0",
        isTotal && "mt-2 border-t border-border-strong border-b-0 pt-3.5",
        className,
      )}
    >
      <div className="min-w-0">
        <p
          className={cn(
            "text-[13px] leading-snug text-muted-foreground",
            variant !== "default" && "font-semibold text-foreground",
          )}
        >
          {label}
        </p>
        {hint ? (
          <p className="mt-0.5 text-[11.5px] leading-snug text-muted-foreground/85">{hint}</p>
        ) : null}
      </div>
      <span
        className={cn(
          "num shrink-0 text-right font-semibold",
          isTotal ? "text-[20px] tracking-[-0.01em] text-foreground" : "text-sm text-foreground",
        )}
      >
        {value}
      </span>
    </div>
  );
};
