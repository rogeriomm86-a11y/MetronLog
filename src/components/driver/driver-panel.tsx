import { useState } from "react";
import { Gauge, History } from "lucide-react";
import { toast } from "sonner";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/components/auth/auth-provider";
import { AdditionalExpensesCard } from "@/components/driver/additional-expenses-card";
import { DriverCostsCard } from "@/components/driver/driver-costs-card";
import { DriverResultPanel } from "@/components/driver/driver-result-panel";
import { DriverRouteCard } from "@/components/driver/driver-route-card";
import { DriverSummaryBar } from "@/components/driver/driver-summary-bar";
import { RouteQueryHistory } from "@/components/driver/route-query-history";
import { SaveTripDialog, type TripDates } from "@/components/driver/save-trip-dialog";
import { useDriverCheck } from "@/hooks/use-driver-check";
import { useFleetDrivers } from "@/hooks/use-fleet-drivers";
import { useRouteQueries } from "@/hooks/use-route-queries";
import { todayIsoDate } from "@/lib/history/periods";
import type { RouteQuery, RouteQueryInput } from "@/lib/history/route-queries";
import { createTrip } from "@/lib/history/trips";

type DriverView = "viagem" | "historico";

/** De onde vem a viagem que vai para o controle de frota: a análise aberta ou uma consulta salva. */
type FleetSource = { kind: "analise" } | { kind: "consulta"; query: RouteQuery };

export const DriverPanel = () => {
  const check = useDriverCheck();
  const queries = useRouteQueries();
  const fleet = useFleetDrivers();
  const [view, setView] = useState<DriverView>("viagem");
  const [source, setSource] = useState<FleetSource | null>(null);
  const [savingTrip, setSavingTrip] = useState(false);
  const { isSubuser, can, profile } = useAuth();
  // Motorista (subusuário) lança na frota do master, pendente e sempre como ele mesmo.
  const submitAs = isSubuser && profile?.masterId ? { ownerId: profile.masterId } : undefined;

  const { result } = check;

  const currentAnalysis = (): RouteQueryInput => ({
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
    note: null,
  });

  const handleSaveQuery = () => {
    queries
      .save(currentAnalysis())
      .then(() => toast.success("Consulta salva no histórico"))
      .catch((error: unknown) => {
        console.error(error);
        toast.error("Não foi possível salvar a consulta");
      });
  };

  const sourceData: RouteQueryInput | null =
    source?.kind === "consulta" ? source.query : source?.kind === "analise" ? currentAnalysis() : null;

  const handleAddToFleet = async (dates: TripDates) => {
    if (!sourceData) return;
    setSavingTrip(true);
    try {
      await createTrip(
        {
          loadDate: dates.loadDate,
          unloadDate: dates.unloadDate,
          vehiclePlate: dates.plate,
          driverId: submitAs ? (profile?.fleetDriverId ?? null) : dates.driverId,
          origin: sourceData.origin,
          destination: sourceData.destination,
          distanceKm: sourceData.distanceKm,
          freightValue: sourceData.freightValue,
          dieselCost: sourceData.dieselCost,
          tollCost: sourceData.tollCost,
          depreciationCost: sourceData.depreciationCost,
          commissionCost: sourceData.commissionCost,
          additionalCost: sourceData.additionalCost,
          axles: sourceData.axles,
          expenses: sourceData.expenses,
        },
        submitAs,
      );
      toast.success(submitAs ? "Viagem enviada para aprovação" : "Viagem incluída no Controle de frota");
    } finally {
      setSavingTrip(false);
    }
  };

  const summary = sourceData
    ? {
        route: `${sourceData.origin} → ${sourceData.destination}`,
        km: sourceData.distanceKm,
        freight: sourceData.freightValue,
        profit:
          sourceData.freightValue -
          (sourceData.dieselCost +
            sourceData.tollCost +
            sourceData.depreciationCost +
            sourceData.commissionCost +
            sourceData.additionalCost),
      }
    : { route: "", km: 0, freight: 0, profit: 0 };

  return (
    <div>
      <Tabs value={view} onValueChange={(value) => setView(value as DriverView)}>
        <TabsList className="mb-1 h-9 w-auto">
          <TabsTrigger value="viagem" className="h-7 flex-none px-3 text-[12.5px]">
            <Gauge className="h-3.5 w-3.5" />
            Analisar viagem
          </TabsTrigger>
          <TabsTrigger value="historico" className="h-7 flex-none px-3 text-[12.5px]">
            <History className="h-3.5 w-3.5" />
            Histórico
            {queries.queries.length > 0 ? (
              <span className="rounded-full bg-primary-soft px-1.5 py-0.5 text-[10.5px] font-semibold leading-none text-primary-soft-foreground">
                {queries.queries.length}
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
                <DriverResultPanel
                  check={check}
                  onSaveQuery={handleSaveQuery}
                  savingQuery={queries.saving}
                  onAddToFleet={can("frota_incluir") ? () => setSource({ kind: "analise" }) : undefined}
                />
              </div>
            </div>
          </div>

          <DriverSummaryBar check={check} />
        </TabsContent>

        <TabsContent value="historico" className="mt-4">
          <RouteQueryHistory
            history={queries}
            onAddToFleet={can("frota_incluir") ? (query) => setSource({ kind: "consulta", query }) : undefined}
          />
        </TabsContent>
      </Tabs>

      <SaveTripDialog
        open={source !== null}
        onOpenChange={(open) => {
          if (!open) setSource(null);
        }}
        defaultDate={todayIsoDate()}
        saving={savingTrip}
        summary={summary}
        drivers={fleet.drivers}
        hideDriver={isSubuser}
        onSave={handleAddToFleet}
      />
    </div>
  );
};
