import { Calculator, ClipboardCheck, Settings, UsersRound } from "lucide-react";

import { TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

export type PageMode = "cotacao" | "motorista" | "contas" | "config";

type PageModeTabsProps = {
  className?: string;
  showAdmin?: boolean;
};

export const PageModeTabs = ({ className, showAdmin = false }: PageModeTabsProps) => {
  return (
    <TabsList className={cn("h-12 md:w-auto", className)}>
      <TabsTrigger value="cotacao" className="md:flex-none md:px-5">
        <Calculator className="h-3.5 w-3.5" />
        <span className="sm:hidden">Cotação</span>
        <span className="hidden sm:inline">Cotação de frete</span>
      </TabsTrigger>
      <TabsTrigger value="motorista" className="md:flex-none md:px-5">
        <ClipboardCheck className="h-3.5 w-3.5" />
        Vale a pena?
      </TabsTrigger>
      {showAdmin ? (
        <TabsTrigger value="contas" className="md:flex-none md:px-5">
          <UsersRound className="h-3.5 w-3.5" />
          Contas
        </TabsTrigger>
      ) : null}
      {showAdmin ? (
        <TabsTrigger value="config" className="md:flex-none md:px-5">
          <Settings className="h-3.5 w-3.5" />
          Config
        </TabsTrigger>
      ) : null}
    </TabsList>
  );
};
