import { useState } from "react";
import { CopyPlus, Pencil, Trash2 } from "lucide-react";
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
import { EditTripDialog } from "@/components/driver/edit-trip-dialog";
import { formatBRL, formatKm, formatPercent } from "@/lib/freight/format";
import { plateLabel } from "@/lib/history/plate";
import { formatTripDate, tripCountLabel } from "@/lib/history/periods";
import { cn } from "@/lib/utils";
import type { FleetDriver } from "@/lib/fleet/drivers";
import type { TripInput, TripRecord } from "@/lib/history/trips";

type HistoryTripListProps = {
  trips: TripRecord[];
  periodLabel: string;
  saving: boolean;
  drivers: FleetDriver[];
  onUpdate: (id: string, trip: TripInput) => Promise<void>;
  onDuplicate: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  /** Sem editar, duplicar ou remover (motorista vendo viagens já aprovadas). */
  readOnly?: boolean;
};

export const HistoryTripList = ({
  trips,
  periodLabel,
  saving,
  drivers,
  onUpdate,
  onDuplicate,
  onDelete,
  readOnly = false,
}: HistoryTripListProps) => {
  const [editing, setEditing] = useState<TripRecord | null>(null);
  const totalProfit = trips.reduce((total, trip) => total + trip.netProfit, 0);

  const handleDelete = (id: string) => {
    onDelete(id)
      .then(() => toast.success("Viagem removida do histórico"))
      .catch((error: unknown) => {
        console.error(error);
        toast.error("Não foi possível remover a viagem");
      });
  };

  const handleUpdate = async (id: string | null, input: TripInput) => {
    if (!id) return;
    await onUpdate(id, input);
    toast.success("Viagem atualizada");
  };

  const handleDuplicate = (id: string) => {
    onDuplicate(id)
      .then(() => toast.success("Viagem duplicada com a data de hoje"))
      .catch((error: unknown) => {
        console.error(error);
        toast.error("Não foi possível duplicar a viagem");
      });
  };

  return (
    <Card className="animate-fade-up">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1">
            <CardTitle>Viagens do período</CardTitle>
            <CardDescription>{periodLabel || "Selecione um período"}</CardDescription>
          </div>
          <div className="flex items-center gap-1.5">
            <Badge variant="secondary">{tripCountLabel(trips.length)}</Badge>
            <Badge variant={totalProfit < 0 ? "destructive" : "money"}>{formatBRL(totalProfit)}</Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {trips.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border-strong px-4 py-6 text-center">
            <p className="text-[13px] leading-relaxed text-muted-foreground">
              Nenhuma viagem neste período. Analise uma viagem e salve no histórico para começar.
            </p>
          </div>
        ) : (
          <ul className="space-y-2">
            {trips.map((trip) => (
              <li key={trip.id} className="rounded-lg border border-border bg-card px-3 py-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5">
                      <span className="chip chip-muted shrink-0">{plateLabel(trip.vehiclePlate)}</span>
                      <span className="truncate text-[13px] font-semibold leading-snug text-foreground">
                        {trip.origin} → {trip.destination}
                      </span>
                    </p>
                    {trip.driverName ? (
                      <p className="mt-0.5 truncate text-[11.5px] leading-snug text-foreground/80">
                        Motorista: {trip.driverName}
                      </p>
                    ) : null}
                    <p className="mt-0.5 truncate text-[11.5px] leading-snug text-muted-foreground">
                      Carreg. {formatTripDate(trip.loadDate)}
                      {trip.unloadDate ? ` · Descarga ${formatTripDate(trip.unloadDate)}` : ""}
                    </p>
                    <p className="truncate text-[11.5px] leading-snug text-muted-foreground">
                      {formatKm(trip.distanceKm)} · frete {formatBRL(trip.freightValue)} ·{" "}
                      {formatPercent(trip.marginPct)} margem
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span
                      className={cn(
                        "num text-[13px] font-semibold",
                        trip.netProfit < 0 ? "text-destructive" : "text-foreground",
                      )}
                    >
                      {formatBRL(trip.netProfit)}
                    </span>
                    {readOnly ? null : (
                      <div className="flex items-center gap-0.5">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Duplicar viagem ${trip.origin} - ${trip.destination}`}
                          title="Duplicar viagem com a data de hoje"
                          className="h-8 w-8 text-muted-foreground hover:bg-primary-soft hover:text-primary-soft-foreground"
                          onClick={() => handleDuplicate(trip.id)}
                        >
                          <CopyPlus />
                        </Button>

                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Editar viagem ${trip.origin} - ${trip.destination}`}
                          className="h-8 w-8 text-muted-foreground hover:bg-primary-soft hover:text-primary-soft-foreground"
                          onClick={() => setEditing(trip)}
                        >
                          <Pencil />
                        </Button>

                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              aria-label={`Remover viagem ${trip.origin} - ${trip.destination}`}
                              className="h-8 w-8 text-muted-foreground hover:bg-destructive-soft hover:text-destructive"
                            >
                              <Trash2 />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Remover esta viagem?</AlertDialogTitle>
                              <AlertDialogDescription>
                                {trip.origin} → {trip.destination}, com carregamento em {formatTripDate(trip.loadDate)}.
                                Essa ação não pode ser desfeita.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                onClick={() => handleDelete(trip.id)}
                              >
                                Remover
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>

      <EditTripDialog
        trip={editing}
        drivers={drivers}
        saving={saving}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
        onSave={handleUpdate}
      />
    </Card>
  );
};
