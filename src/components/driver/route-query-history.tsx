import { useState } from "react";
import { AlertTriangle, History, RefreshCw, Search, Trash2, Truck } from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { RouteQueries } from "@/hooks/use-route-queries";
import { formatBRL, formatKm, formatPercent } from "@/lib/freight/format";
import type { RouteQuery } from "@/lib/history/route-queries";
import { cn } from "@/lib/utils";

const formatWhen = (iso: string): string =>
  new Date(iso).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  });

const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

export const RouteQueryHistory = ({
  history,
  onAddToFleet,
}: {
  history: RouteQueries;
  onAddToFleet?: (query: RouteQuery) => void;
}) => {
  const [search, setSearch] = useState("");
  const term = normalize(search.trim());
  const visible = term
    ? history.queries.filter((query) =>
        normalize(`${query.origin} ${query.destination} ${query.note ?? ""}`).includes(term),
      )
    : history.queries;

  const handleDelete = (id: string) => {
    history
      .remove(id)
      .then(() => toast.success("Consulta removida do histórico"))
      .catch((error: unknown) => {
        console.error(error);
        toast.error("Não foi possível remover a consulta");
      });
  };

  return (
    <Card className="animate-fade-up">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1">
            <CardTitle>Histórico de consultas</CardTitle>
            <CardDescription>
              Rotas que você analisou e salvou. Viagens feitas ficam no Controle de frota.
            </CardDescription>
          </div>
          <Badge variant="secondary">
            {history.queries.length} consulta
            {history.queries.length === 1 ? "" : "s"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {history.error ? (
          <div className="flex flex-col items-start gap-2 rounded-lg border border-destructive/30 bg-destructive-soft px-3 py-2.5">
            <p className="flex items-center gap-2 text-[13px] font-semibold text-destructive">
              <AlertTriangle className="h-4 w-4" />
              {history.error}
            </p>
            <Button type="button" variant="outline" size="sm" onClick={() => void history.refresh()}>
              <RefreshCw />
              Tentar novamente
            </Button>
          </div>
        ) : null}

        {history.queries.length > 3 ? (
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar cidade"
              aria-label="Buscar consulta por cidade"
              className="pl-9"
            />
          </div>
        ) : null}

        {history.loading ? (
          <div className="space-y-2">
            {[0, 1].map((item) => (
              <div key={item} className="skeleton-bar h-16 animate-shimmer" />
            ))}
          </div>
        ) : history.queries.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border-strong px-4 py-8 text-center">
            <History className="h-6 w-6 text-muted-foreground" />
            <p className="max-w-[360px] text-[13px] leading-relaxed text-muted-foreground">
              Nenhuma consulta salva. Analise uma viagem e use{" "}
              <span className="font-semibold text-foreground">Salvar consulta</span> para guardar a rota e o resultado.
            </p>
          </div>
        ) : visible.length === 0 ? (
          <p className="text-[13px] text-muted-foreground">Nenhuma consulta com “{search}”.</p>
        ) : (
          <ul className="space-y-2">
            {visible.map((query) => (
              <li key={query.id} className="rounded-lg border border-border bg-card px-3 py-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold leading-snug text-foreground">
                      {query.origin} → {query.destination}
                    </p>
                    <p className="mt-0.5 truncate text-[11.5px] leading-snug text-muted-foreground">
                      Consultada em {formatWhen(query.createdAt)} · {formatKm(query.distanceKm)} · {query.axles} eixos
                    </p>
                    <p className="truncate text-[11.5px] leading-snug text-muted-foreground">
                      frete {formatBRL(query.freightValue)} · custos {formatBRL(query.totalCost)} ·{" "}
                      {formatPercent(query.marginPct)} margem
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span
                      className={cn(
                        "num text-[13px] font-semibold",
                        query.netProfit < 0 ? "text-destructive" : "text-foreground",
                      )}
                    >
                      {formatBRL(query.netProfit)}
                    </span>
                    <div className="flex items-center gap-0.5">
                      {onAddToFleet ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Incluir ${query.origin} - ${query.destination} no controle de frota`}
                          title="Incluir no controle de frota como viagem realizada"
                          className="h-8 w-8 text-muted-foreground hover:bg-primary-soft hover:text-primary-soft-foreground"
                          onClick={() => onAddToFleet(query)}
                        >
                          <Truck />
                        </Button>
                      ) : null}
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Remover consulta ${query.origin} - ${query.destination}`}
                            className="h-8 w-8 text-muted-foreground hover:bg-destructive-soft hover:text-destructive"
                          >
                            <Trash2 />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Remover esta consulta?</AlertDialogTitle>
                            <AlertDialogDescription>
                              {query.origin} → {query.destination}, consultada em {formatWhen(query.createdAt)}. As
                              viagens do Controle de frota não mudam.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              onClick={() => handleDelete(query.id)}
                            >
                              Remover
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
};
