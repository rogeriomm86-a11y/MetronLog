import { ChevronUp } from "lucide-react";

import { Button } from "@/components/ui/button";
import { AnimatedMoney } from "@/components/shared/animated-money";
import { cn } from "@/lib/utils";
import { formatBRL } from "@/lib/freight/format";
import type { FreightQuote } from "@/hooks/use-freight-quote";

export const MobileSummaryBar = ({ quote, className }: { quote: FreightQuote; className?: string }) => {
  if (!quote.result.ready) return null;

  const handleScroll = () => {
    document.getElementById("resultado")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 backdrop-blur-md lg:hidden",
        className,
      )}
    >
      <div className="mx-auto flex w-full max-w-[1280px] items-center justify-between gap-3 px-4 py-3">
        <div className="min-w-0">
          <p className="label-caps">Frete final</p>
          <AnimatedMoney
            value={quote.result.finalClient}
            className="block text-[17px] font-bold leading-tight text-foreground"
          />
        </div>

        <div className="shrink-0 text-right">
          <p className="label-caps text-money-strong">Motorista</p>
          <p className="num text-[17px] font-bold leading-tight text-money-strong">
            {formatBRL(quote.result.driverValue)}
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Ver detalhes do resultado"
          onClick={handleScroll}
        >
          <ChevronUp />
        </Button>
      </div>
    </div>
  );
};
