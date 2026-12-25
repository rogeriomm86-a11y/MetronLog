import { useState } from "react";
import { CalendarRange, Gauge } from "lucide-react";
import { toast } from "sonner";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AdditionalExpensesCard } from "@/components/driver/additional-expenses-card";
import { DriverCostsCard } from "@/components/driver/driver-costs-card";
import { DriverResultPanel } from "@/components/driver/driver-result-panel";
import { DriverRouteCard } from "@/components/driver/driver-route-card";
import { DriverSummaryBar } from "@/components/driver/driver-summary-bar";
import { SaveTripDialog, type TripDates } from "@/components/driver/save-trip-dialog";
import { TripHistoryView } from "@/components/driver/trip-history-view";
import { useDriverCheck } from "@/hooks/use-driver-check";
import { useTripHistory } from "@/hooks/use-trip-history";
import { todayIsoDate } from "@/lib/history/periods";

type DriverView = "viagem" | "historico";

export const DriverPanel = () => {
  const check = useDriverCheck();
  const history = useTripHistory();
  const [view, setView] = useState<DriverView>("viagem");
  const [saveOpen, setSaveOpen] = useState(false);

  const { result } = check;

  const handleSave = async (dates: TripDates) => {
    await history.saveTrip({
      loadDate: dates.loadDate,
      unloadDate: dates.unloadDate,
      vehiclePlate: dates.plate,
      origin: check.origin?.label ?? "Origem não informada",
      destination: check.destination?.label ?? "Destino não informado",
      distanceKm: result.totalKm,
      freightValue: result.freight,
      dieselCost: result.dieselCost,
      tollCost: result.tollCost,
      depreciationCost: result.depreciationCost,
      commissionCost: result.commissionCost,
      additionalCost: result.additionalCost,
      axles: check.axles,
      expenses: check.expenses,
    });
    toast.success("Viagem salva no histórico");
  };

  const routeLabel =
    check.origin && check.destination
      ? `${check.origin.label} → ${check.destination.label}`
      : "Rota não definida";

  return (
    <div>
      <Tabs value={view} onValueChange={(value) => setView(value as DriverView)}>
        <TabsList className="mb-1 h-9 w-auto">
          <TabsTrigger value="viagem" className="h-7 flex-none px-3 text-[12.5px]">
            <Gauge className="h-3.5 w-3.5" />
            Analisar viagem
          </TabsTrigger>
          <TabsTrigger value="historico" className="h-7 flex-none px-3 text-[12.5px]">
            <CalendarRange className="h-3.5 w-3.5" />
            Histórico
            {history.totals.trips > 0 ? (
              <span className="rounded-full bg-primary-soft px-1.5 py-0.5 text-[10.5px] font-semibold leading-none text-primary-soft-foreground">
                {history.totals.trips}
              </span>
            ) : null}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="viagem" className="mt-4">
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <DriverRouteCard check={check} />
              <DriverCostsCard check={check} />
              <AdditionalExpensesCard check={check} />
            </div>

            <div className="lg:col-span-5" id="resultado-motorista">
              <div className="lg:sticky lg:top-6">
                <DriverResultPanel check={check} onSave={() => setSaveOpen(true)} />
              </div>
            </div>
          </div>

          <DriverSummaryBar check={check} />
        </TabsContent>

        <TabsContent value="historico" className="mt-4">
          <TripHistoryView history={history} />
        </TabsContent>
      </Tabs>

      <SaveTripDialog
        open={saveOpen}
        onOpenChange={setSaveOpen}
        defaultDate={todayIsoDate()}
        saving={history.saving}
        summary={{
          route: routeLabel,
          km: result.totalKm,
          freight: result.freight,
          profit: result.netProfit,
        }}
        onSave={handleSave}
      />
    </div>
  );
};
