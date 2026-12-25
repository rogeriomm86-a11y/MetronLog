import type { ReactNode } from "react";

import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

type ToggleRowProps = {
  title: string;
  description?: ReactNode;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
};

export const ToggleRow = ({
  title,
  description,
  checked,
  onCheckedChange,
  disabled,
  className,
}: ToggleRowProps) => {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-4 rounded-lg border border-border bg-muted/40 px-4 py-3",
        className,
      )}
    >
      <div className="min-w-0">
        <p className="text-[13px] font-semibold leading-snug text-foreground">{title}</p>
        {description ? (
          <p className="mt-0.5 text-[12px] leading-snug text-muted-foreground">{description}</p>
        ) : null}
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} disabled={disabled} />
    </div>
  );
};
