import { useState } from "react";
import { Route, UsersRound } from "lucide-react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TripHistoryView } from "@/components/driver/trip-history-view";
import { DriversView } from "@/components/fleet/drivers-view";
import { useFleetDrivers } from "@/hooks/use-fleet-drivers";
import { useTripHistory } from "@/hooks/use-trip-history";

type FleetView = "viagens" | "motoristas";

export const FleetPanel = () => {
  const history = useTripHistory();
  const fleet = useFleetDrivers();
  const [view, setView] = useState<FleetView>("viagens");

  return (
    <Tabs value={view} onValueChange={(value) => setView(value as FleetView)}>
      <TabsList className="mb-1 h-9 w-auto">
        <TabsTrigger value="viagens" className="h-7 flex-none px-3 text-[12.5px]">
          <Route className="h-3.5 w-3.5" />
          Viagens realizadas
          {history.trips.length > 0 ? (
            <span className="rounded-full bg-primary-soft px-1.5 py-0.5 text-[10.5px] font-semibold leading-none text-primary-soft-foreground">
              {history.trips.length}
            </span>
          ) : null}
        </TabsTrigger>
        <TabsTrigger value="motoristas" className="h-7 flex-none px-3 text-[12.5px]">
          <UsersRound className="h-3.5 w-3.5" />
          Motoristas
          {fleet.drivers.length > 0 ? (
            <span className="rounded-full bg-primary-soft px-1.5 py-0.5 text-[10.5px] font-semibold leading-none text-primary-soft-foreground">
              {fleet.drivers.length}
            </span>
          ) : null}
        </TabsTrigger>
      </TabsList>

      <TabsContent value="viagens" className="mt-4">
        <TripHistoryView history={history} drivers={fleet.drivers} />
      </TabsContent>

      <TabsContent value="motoristas" className="mt-4">
        <DriversView
          fleet={{
            ...fleet,
            // Renomear um motorista muda o nome nas viagens: recarrega a lista.
            save: async (...args) => {
              const saved = await fleet.save(...args);
              if (args[1]) void history.refresh();
              return saved;
            },
          }}
        />
      </TabsContent>
    </Tabs>
  );
};
