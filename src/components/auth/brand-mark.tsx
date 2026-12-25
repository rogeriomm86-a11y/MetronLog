import { cn } from "@/lib/utils";
import { BRAND } from "@/lib/brand";

type BrandMarkProps = {
  size?: "sm" | "md";
  className?: string;
};

export const BrandMark = ({ size = "md", className }: BrandMarkProps) => {
  const markSize = size === "sm" ? "h-9 w-9" : "h-11 w-11";
  const textSize = size === "sm" ? "text-[17px]" : "text-[20px]";

  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <img
        src="/metronlog-mark.svg"
        alt=""
        aria-hidden="true"
        className={cn("shrink-0", markSize)}
      />
      <div className="min-w-0">
        <p className={cn("font-display font-semibold leading-tight tracking-[-0.02em]", textSize)}>
          Metron<span className="text-money-strong">Log</span>
        </p>
        <p className="text-[11px] leading-snug text-muted-foreground">{BRAND.tagline}</p>
      </div>
    </div>
  );
};
