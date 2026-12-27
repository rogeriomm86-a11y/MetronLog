import { Calculator, ClipboardCheck, Settings, Truck, UsersRound } from "lucide-react";

import { TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

export type PageMode = "cotacao" | "motorista" | "frota" | "contas" | "config";

type PageModeTabsProps = {
  className?: string;
  showAdmin?: boolean;
  /** Abas liberadas (subusuário). Sem a lista, todas as abas comuns aparecem. */
  allowed?: PageMode[];
};

export const PageModeTabs = ({ className, showAdmin = false, allowed }: PageModeTabsProps) => {
  const shows = (mode: PageMode) => !allowed || allowed.includes(mode);
  return (
    <TabsList className={cn("h-12 md:w-auto", className)}>
      {shows("cotacao") ? (
        <TabsTrigger value="cotacao" className="md:flex-none md:px-5">
          <Calculator className="h-3.5 w-3.5" />
          <span className="sm:hidden">Cotação</span>
          <span className="hidden sm:inline">Cotação de frete</span>
        </TabsTrigger>
      ) : null}
      {shows("motorista") ? (
        <TabsTrigger value="motorista" className="md:flex-none md:px-5">
          <ClipboardCheck className="h-3.5 w-3.5" />
          Vale a pena?
        </TabsTrigger>
      ) : null}
      {shows("frota") ? (
        <TabsTrigger value="frota" className="md:flex-none md:px-5">
          <Truck className="h-3.5 w-3.5" />
          <span className="sm:hidden">Frota</span>
          <span className="hidden sm:inline">Controle de frota</span>
        </TabsTrigger>
      ) : null}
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
