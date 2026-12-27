import { useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  CalendarRange,
  FileDown,
  MessageCircle,
  Paperclip,
  Plus,
  RefreshCw,
  Truck,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/components/auth/auth-provider";
import { EditTripDialog } from "@/components/driver/edit-trip-dialog";
import { HistoryClosingCard } from "@/components/driver/history-closing-card";
import { HistorySummaryCard } from "@/components/driver/history-summary-card";
import { HistoryPeriodSelect } from "@/components/driver/history-period-select";
import { HistoryReceiptsView } from "@/components/driver/history-receipts-view";
import { HistoryPeriodComparison } from "@/components/driver/history-period-comparison";
import { HistoryTripList } from "@/components/driver/history-trip-list";
import { PrintHistoryDialog } from "@/components/driver/print-history-dialog";
import { SendHistoryDialog } from "@/components/driver/send-history-dialog";
import { groupTripsByPeriod, summarizePeriod } from "@/lib/history/periods";
import { printHistory, type PrintMode } from "@/lib/history/print";
import { plateLabel, sortPlates } from "@/lib/history/plate";
import { cn } from "@/lib/utils";
import type { TripHistory } from "@/hooks/use-trip-history";
import type { FleetDriver } from "@/lib/fleet/drivers";
import type { TripInput } from "@/lib/history/trips";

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

const HistoryEmpty = ({ onAdd }: { onAdd: (() => void) | null }) => (
  <Card className="border-dashed shadow-none">
    <CardContent className="flex flex-col items-center gap-4 px-6 py-10 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-money-soft text-money-soft-foreground">
        <Truck className="h-6 w-6" />
      </span>
      <div className="space-y-1.5">
        <p className="font-display text-[16px] font-semibold text-foreground">Nenhuma viagem realizada ainda</p>
        <p className="max-w-[360px] text-[13px] leading-relaxed text-muted-foreground">
          Inclua aqui as viagens feitas, ou use{" "}
          <span className="font-semibold text-foreground">Incluir no controle de frota</span> no "Vale a pena?", para
          acompanhar gastos e receitas por veículo e motorista.
        </p>
      </div>
      {onAdd ? (
        <Button type="button" size="sm" onClick={onAdd}>
          <Plus />
          Incluir viagem
        </Button>
      ) : null}
    </CardContent>
  </Card>
);

export const TripHistoryView = ({ history, drivers }: { history: TripHistory; drivers: FleetDriver[] }) => {
  const [printOpen, setPrintOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const { isSubuser, can } = useAuth();
  const canAdd = can("frota_incluir");

  const handleCreate = async (_id: string | null, input: TripInput) => {
    await history.saveTrip(input);
    toast.success(isSubuser ? "Viagem enviada para aprovação" : "Viagem incluída no controle");
  };

  const driverLabel =
    history.selectedDriver === null
      ? null
      : (history.driverOptions.find((option) => option.id === history.selectedDriver)?.name ?? null);
  const [sendOpen, setSendOpen] = useState(false);

  if (history.loading) return <HistoryLoading />;

  const handlePrint = (plates: string[], mode: PrintMode, driverId: string | null) => {
    if (!history.selectedPeriod) return;
    const printDriver =
      driverId === null ? null : (history.driverOptions.find((option) => option.id === driverId)?.name ?? null);
    // Total geral e comparativo seguem o motorista escolhido aqui, não o filtro da tela.
    const ofDriver = <T extends { driverId: string | null }>(trips: T[]) =>
      driverId === null ? trips : trips.filter((trip) => (trip.driverId ?? "") === driverId);
    const driverTrips = ofDriver(history.trips);
    const allTime = summarizePeriod(history.selectedPeriod.period, driverTrips);
    printHistory({
      mode,
      periodLabel: history.selectedPeriod.period.label,
      closingDay: history.closingDay,
      periods: groupTripsByPeriod(driverTrips, history.closingDay).periods,
      trips: ofDriver(history.allPeriodTrips),
      plates,
      allTime,
      driverLabel: printDriver,
    });
    setPrintOpen(false);
  };

  const periodPlateValues = history.allPeriodTrips.map((trip) => (trip.vehiclePlate ?? "").toUpperCase());
  const periodPlates = [
    ...(periodPlateValues.some((value) => value === "") ? [""] : []),
    ...sortPlates(periodPlateValues.filter(Boolean)),
  ];

  return (
    <div className="space-y-4">
      {history.error ? <HistoryError message={history.error} onRetry={history.refresh} /> : null}

      {canAdd ? (
        <div className="flex justify-end">
          <Button type="button" size="sm" onClick={() => setAdding(true)}>
            <Plus />
            Incluir viagem
          </Button>
        </div>
      ) : null}

      <HistoryClosingCard history={history} />

      {history.trips.length === 0 ? (
        <HistoryEmpty onAdd={canAdd ? () => setAdding(true) : null} />
      ) : (
        <>
          <div className="space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[12.5px] leading-snug text-muted-foreground">
                Período selecionado:{" "}
                <span className="font-semibold text-foreground">{history.selectedPeriod?.period.label}</span>
                {history.selectedPlate !== null ? (
                  <>
                    {" "}
                    · <span className="font-semibold text-foreground">{plateLabel(history.selectedPlate)}</span>
                  </>
                ) : null}
                {driverLabel ? (
                  <>
                    {" "}
                    · <span className="font-semibold text-foreground">{driverLabel}</span>
                  </>
                ) : null}
              </p>
              <div className="flex gap-2 self-start sm:self-auto">
                {can("whatsapp") ? (
                  <Button type="button" variant="outline" size="sm" onClick={() => setSendOpen(true)}>
                    <MessageCircle />
                    WhatsApp
                  </Button>
                ) : null}
                {can("pdf") ? (
                  <Button type="button" variant="outline" size="sm" onClick={() => setPrintOpen(true)}>
                    <FileDown />
                    Gerar PDF
                  </Button>
                ) : null}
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

            {!isSubuser &&
            (history.driverOptions.length > 1 || history.driverOptions.some((option) => option.id !== "")) ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="label-caps mr-1">Motorista</span>
                <button
                  type="button"
                  aria-pressed={history.selectedDriver === null}
                  onClick={() => history.selectDriver(null)}
                  className={cn(
                    "chip transition-colors duration-150 ease-out",
                    history.selectedDriver === null
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-secondary-foreground hover:bg-primary-soft hover:text-primary-soft-foreground",
                  )}
                >
                  Todos
                </button>
                {history.driverOptions.map((option) => {
                  const active = history.selectedDriver === option.id;
                  return (
                    <button
                      key={option.id || "sem-motorista"}
                      type="button"
                      aria-pressed={active}
                      onClick={() => history.selectDriver(option.id)}
                      className={cn(
                        "chip gap-1 transition-colors duration-150 ease-out",
                        active
                          ? "bg-primary text-primary-foreground"
                          : "bg-secondary text-secondary-foreground hover:bg-primary-soft hover:text-primary-soft-foreground",
                      )}
                    >
                      <UserRound className="h-3 w-3" />
                      {option.name}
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
              {!isSubuser || can("comprovantes") ? (
                <TabsTrigger value="comprovantes" className="h-7 flex-none px-3 text-[12.5px]">
                  <Paperclip className="h-3.5 w-3.5" />
                  Comprovantes
                </TabsTrigger>
              ) : null}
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
                drivers={drivers}
                onUpdate={history.editTrip}
                onDuplicate={history.duplicateTrip}
                onDelete={history.removeTrip}
                readOnly={isSubuser}
              />
            </TabsContent>

            <TabsContent value="comprovantes" className="mt-4 space-y-4">
              <HistoryPeriodSelect history={history} />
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
        Controle salvo na sua conta — abra em qualquer dispositivo onde você entrar.
      </p>

      <PrintHistoryDialog
        open={printOpen}
        onOpenChange={setPrintOpen}
        periodLabel={history.selectedPeriod?.period.label ?? ""}
        plates={periodPlates}
        drivers={history.driverOptions}
        defaultDriver={history.selectedDriver}
        onPrint={handlePrint}
      />

      <EditTripDialog
        trip={adding ? "new" : null}
        drivers={drivers}
        saving={history.saving}
        hideDriver={isSubuser}
        title={isSubuser ? "Lançar viagem realizada" : undefined}
        saveLabel={isSubuser ? "Enviar para aprovação" : undefined}
        onOpenChange={(open) => {
          if (!open) setAdding(false);
        }}
        onSave={handleCreate}
      />

      <SendHistoryDialog open={sendOpen} onOpenChange={setSendOpen} history={history} />
    </div>
  );
};
