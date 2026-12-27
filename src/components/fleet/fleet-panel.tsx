import { useState, type ReactNode } from "react";
import { ClipboardCheck, Route, Send, UsersRound } from "lucide-react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/components/auth/auth-provider";
import { TripHistoryView } from "@/components/driver/trip-history-view";
import { ApprovalsView, pendingApprovals } from "@/components/fleet/approvals-view";
import { DriversView } from "@/components/fleet/drivers-view";
import { MySubmissionsView } from "@/components/fleet/my-submissions-view";
import { useFleetDrivers } from "@/hooks/use-fleet-drivers";
import { useTripHistory } from "@/hooks/use-trip-history";
import { useTripReceipts } from "@/hooks/use-trip-receipts";

type FleetView = "viagens" | "aprovacoes" | "enviadas" | "motoristas";

const CountBadge = ({ count, alert = false }: { count: number; alert?: boolean }) =>
  count > 0 ? (
    <span
      className={
        alert
          ? "rounded-full bg-destructive px-1.5 py-0.5 text-[10.5px] font-semibold leading-none text-destructive-foreground"
          : "rounded-full bg-primary-soft px-1.5 py-0.5 text-[10.5px] font-semibold leading-none text-primary-soft-foreground"
      }
    >
      {count}
    </span>
  ) : null;

const Trigger = ({ value, children }: { value: FleetView; children: ReactNode }) => (
  <TabsTrigger value={value} className="h-7 flex-none px-3 text-[12.5px]">
    {children}
  </TabsTrigger>
);

export const FleetPanel = () => {
  const history = useTripHistory();
  const fleet = useFleetDrivers();
  const receipts = useTripReceipts();
  const { isSubuser, can } = useAuth();

  // Motorista (subusuário): vê as viagens dele e as que enviou; o master aprova e cadastra.
  const showTrips = !isSubuser || can("frota_ver") || can("comprovantes");
  const showSubmitted = isSubuser && can("frota_incluir");
  const views: FleetView[] = isSubuser
    ? [...(showTrips ? (["viagens"] as const) : []), ...(showSubmitted ? (["enviadas"] as const) : [])]
    : ["viagens", "aprovacoes", "motoristas"];
  const [chosen, setView] = useState<FleetView>("viagens");
  const view = views.includes(chosen) ? chosen : views[0];
  const pending = pendingApprovals(history, receipts);

  return (
    <Tabs value={view} onValueChange={(value) => setView(value as FleetView)}>
      <TabsList className="mb-1 h-9 w-auto">
        {showTrips ? (
          <Trigger value="viagens">
            <Route className="h-3.5 w-3.5" />
            {isSubuser ? "Minhas viagens" : "Viagens realizadas"}
            <CountBadge count={history.trips.length} />
          </Trigger>
        ) : null}
        {showSubmitted ? (
          <Trigger value="enviadas">
            <Send className="h-3.5 w-3.5" />
            Enviadas
            <CountBadge count={history.reviewQueue.length} />
          </Trigger>
        ) : null}
        {isSubuser ? null : (
          <Trigger value="aprovacoes">
            <ClipboardCheck className="h-3.5 w-3.5" />
            Aprovações
            <CountBadge count={pending} alert />
          </Trigger>
        )}
        {isSubuser ? null : (
          <Trigger value="motoristas">
            <UsersRound className="h-3.5 w-3.5" />
            Motoristas
            <CountBadge count={fleet.drivers.length} />
          </Trigger>
        )}
      </TabsList>

      {showTrips ? (
        <TabsContent value="viagens" className="mt-4">
          <TripHistoryView history={history} drivers={fleet.drivers} />
        </TabsContent>
      ) : null}

      {showSubmitted ? (
        <TabsContent value="enviadas" className="mt-4">
          <MySubmissionsView history={history} />
        </TabsContent>
      ) : null}

      {isSubuser ? null : (
        <TabsContent value="aprovacoes" className="mt-4">
          <ApprovalsView history={history} receipts={receipts} drivers={fleet.drivers} />
        </TabsContent>
      )}

      {isSubuser ? null : (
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
      )}
    </Tabs>
  );
};
