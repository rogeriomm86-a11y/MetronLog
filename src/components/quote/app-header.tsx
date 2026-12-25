import { BadgeCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { AccountMenu } from "@/components/auth/account-menu";
import { ThemeToggle } from "@/components/quote/theme-toggle";
import { ANTT_SOURCE } from "@/lib/freight/antt-tables";

export const AppHeader = () => {
  return (
    <header className="relative isolate overflow-hidden bg-gradient-brand">
      <div className="pointer-events-none absolute inset-0 bg-gradient-payout" aria-hidden />
      <div className="relative mx-auto flex w-full max-w-[1280px] flex-col gap-4 px-4 py-4 md:flex-row md:items-center md:justify-between md:px-6 md:py-5 xl:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <img
            src="/metronlog-logo.svg"
            alt="MetronLog - gestão de fretes e operações"
            className="h-16 w-auto shrink-0 sm:h-20 md:h-24"
          />
        </div>

        <div className="flex flex-nowrap items-center gap-2">
          <Badge variant="brand" className="hidden md:inline-flex">
            <BadgeCheck className="h-3.5 w-3.5" />
            {ANTT_SOURCE.resolution.replace(" (Anexo II)", "")}
          </Badge>
          <Badge variant="brand" className="hidden xl:inline-flex">
            {ANTT_SOURCE.update}
          </Badge>
          <AccountMenu />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
};
