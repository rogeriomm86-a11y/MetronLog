import { useState } from "react";
import { AlertTriangle, BarChart3, CalendarRange, MessageCircle, Paperclip, Printer, RefreshCw, Truck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { HistoryClosingCard } from "@/components/driver/history-closing-card";
import { HistorySummaryCard } from "@/components/driver/history-summary-card";
import { HistoryReceiptsView } from "@/components/driver/history-receipts-view";
import { HistoryPeriodComparison } from "@/components/driver/history-period-comparison";
import { HistoryTripList } from "@/components/driver/history-trip-list";
import { PrintHistoryDialog } from "@/components/driver/print-history-dialog";
import { SendHistoryDialog } from "@/components/driver/send-history-dialog";
import { printHistory, type PrintMode } from "@/lib/history/print";
import { plateLabel, sortPlates } from "@/lib/history/plate";
import { cn } from "@/lib/utils";
import type { TripHistory } from "@/hooks/use-trip-history";

const HistoryLoading = () => (
  <div className="space-y-4">
    <Card>
      <CardContent className="space-y-3 pt-6">
        <div className="skeleton-bar h-5 w-40 animate-shimmer" />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <div key={item} className="skeleton-bar h-16 animate-shimmer" />
          ))}
        </div>
        <div className="skeleton-bar h-2 w-full animate-shimmer" />
      </CardContent>
    </Card>
  </div>
);

const HistoryError = ({ message, onRetry }: { message: string; onRetry: () => Promise<void> }) => (
  <Card className="border-destructive/30 bg-destructive-soft">
    <CardContent className="flex flex-col items-start gap-3 pt-6">
      <p className="flex items-center gap-2 text-[13px] font-semibold text-destructive">
        <AlertTriangle className="h-4 w-4" />
        {message}
      </p>
      <Button type="button" variant="outline" size="sm" onClick={() => void onRetry()}>
        <RefreshCw />
        Tentar novamente
      </Button>
    </CardContent>
  </Card>
);

const HistoryEmpty = () => (
  <Card className="border-dashed shadow-none">
    <CardContent className="flex flex-col items-center gap-4 px-6 py-10 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-money-soft text-money-soft-foreground">
        <Truck className="h-6 w-6" />
      </span>
      <div className="space-y-1.5">
        <p className="font-display text-[16px] font-semibold text-foreground">
          Nenhuma viagem salva ainda
        </p>
        <p className="max-w-[330px] text-[13px] leading-relaxed text-muted-foreground">
          Preencha a análise de uma viagem e use o botão{" "}
          <span className="font-semibold text-foreground">Salvar no histórico</span> para acompanhar
          o mês e comparar com os anteriores.
        </p>
      </div>
    </CardContent>
  </Card>
);

export const TripHistoryView = ({ history }: { history: TripHistory }) => {
  const [printOpen, setPrintOpen] = useState(false);
  const [sendOpen, setSendOpen] = useState(false);

  if (history.loading) return <HistoryLoading />;

  const handlePrint = (plates: string[], mode: PrintMode) => {
    if (!history.selectedPeriod) return;
    printHistory({
      mode,
      periodLabel: history.selectedPeriod.period.label,
      closingDay: history.closingDay,
      periods: history.periods,
      trips: history.periodTrips,
      plates,
      allTime: history.totals,
    });
    setPrintOpen(false);
  };

  const periodPlateValues = history.periodTrips.map((trip) =>
    (trip.vehiclePlate ?? "").toUpperCase(),
  );
  const periodPlates = [
    ...(periodPlateValues.some((value) => value === "") ? [""] : []),
    ...sortPlates(periodPlateValues.filter(Boolean)),
  ];

  return (
    <div className="space-y-4">
      {history.error ? <HistoryError message={history.error} onRetry={history.refresh} /> : null}

      <HistoryClosingCard history={history} />

      {history.totals.trips === 0 ? (
        <HistoryEmpty />
      ) : (
        <>
          <div className="space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[12.5px] leading-snug text-muted-foreground">
                Período selecionado:{" "}
                <span className="font-semibold text-foreground">
                  {history.selectedPeriod?.period.label}
                </span>
                {history.selectedPlate !== null ? (
                  <> · <span className="font-semibold text-foreground">{plateLabel(history.selectedPlate)}</span></>
                ) : null}
              </p>
              <div className="flex gap-2 self-start sm:self-auto">
                <Button type="button" variant="outline" size="sm" onClick={() => setSendOpen(true)}>
                  <MessageCircle />
                  WhatsApp
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => setPrintOpen(true)}>
                  <Printer />
                  Imprimir
                </Button>
              </div>
            </div>

            {history.plates.length > 1 ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="label-caps mr-1">Veículo</span>
                <button
                  type="button"
                  aria-pressed={history.selectedPlate === null}
                  onClick={() => history.selectPlate(null)}
                  className={cn(
                    "chip transition-colors duration-150 ease-out",
                    history.selectedPlate === null
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-secondary-foreground hover:bg-primary-soft hover:text-primary-soft-foreground",
                  )}
                >
                  Todos
                </button>
                {history.plates.map((plate) => {
                  const active = history.selectedPlate === plate;
                  return (
                    <button
                      key={plate || "sem-placa"}
                      type="button"
                      aria-pressed={active}
                      onClick={() => history.selectPlate(plate)}
                      className={cn(
                        "chip gap-1 transition-colors duration-150 ease-out",
                        active
                          ? "bg-primary text-primary-foreground"
                          : "bg-secondary text-secondary-foreground hover:bg-primary-soft hover:text-primary-soft-foreground",
                      )}
                    >
                      <Truck className="h-3 w-3" />
                      {plateLabel(plate)}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>

          <Tabs defaultValue="resumo">
            <TabsList className="h-9 w-auto">
              <TabsTrigger value="resumo" className="h-7 flex-none px-3 text-[12.5px]">
                <BarChart3 className="h-3.5 w-3.5" />
                Resumo
              </TabsTrigger>
              <TabsTrigger value="comprovantes" className="h-7 flex-none px-3 text-[12.5px]">
                <Paperclip className="h-3.5 w-3.5" />
                Comprovantes
              </TabsTrigger>
            </TabsList>

            <TabsContent value="resumo" className="mt-4 space-y-4">
              <HistorySummaryCard history={history} />
              <HistoryPeriodComparison
                periods={history.periods}
                selectedKey={history.selectedPeriodKey}
                currentKey={history.currentPeriod.key}
                onSelect={history.selectPeriod}
              />
              <HistoryTripList
                trips={history.selectedTrips}
                periodLabel={history.selectedPeriod?.period.label ?? ""}
                saving={history.saving}
                onUpdate={history.editTrip}
                onDuplicate={history.duplicateTrip}
                onDelete={history.removeTrip}
              />
            </TabsContent>

            <TabsContent value="comprovantes" className="mt-4">
              <HistoryReceiptsView
                trips={history.selectedTrips}
                periodLabel={history.selectedPeriod?.period.label ?? ""}
              />
            </TabsContent>
          </Tabs>
        </>
      )}

      <p className="flex items-center justify-center gap-1.5 text-center text-[11.5px] leading-relaxed text-muted-foreground">
        <CalendarRange className="h-3.5 w-3.5" />
        Histórico salvo na sua conta — abra em qualquer dispositivo onde você entrar.
      </p>

      <PrintHistoryDialog
        open={printOpen}
        onOpenChange={setPrintOpen}
        periodLabel={history.selectedPeriod?.period.label ?? ""}
        plates={periodPlates}
        onPrint={handlePrint}
      />

      <SendHistoryDialog open={sendOpen} onOpenChange={setSendOpen} history={history} />
    </div>
  );
};
