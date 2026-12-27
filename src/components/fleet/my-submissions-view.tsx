import { useState } from "react";
import { Pencil, Plus, Send, Trash2 } from "lucide-react";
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
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EditTripDialog } from "@/components/driver/edit-trip-dialog";
import type { TripHistory } from "@/hooks/use-trip-history";
import { formatBRL } from "@/lib/freight/format";
import { formatTripDate } from "@/lib/history/periods";
import { plateLabel } from "@/lib/history/plate";
import type { TripInput, TripRecord } from "@/lib/history/trips";

/** Subusuário: viagens que ele lançou e ainda não foram aprovadas (pendentes e recusadas). */
export const MySubmissionsView = ({ history }: { history: TripHistory }) => {
  const [editing, setEditing] = useState<TripRecord | "new" | null>(null);

  const handleSave = async (id: string | null, input: TripInput) => {
    if (id) await history.editTrip(id, input);
    else await history.saveTrip(input);
    toast.success(id ? "Viagem reenviada para aprovação" : "Viagem enviada para aprovação");
  };

  const handleDelete = (trip: TripRecord) => {
    history
      .removeTrip(trip.id)
      .then(() => toast.success("Viagem removida"))
      .catch((error: unknown) => {
        console.error(error);
        toast.error("Não foi possível remover a viagem");
      });
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button type="button" size="sm" onClick={() => setEditing("new")}>
          <Plus />
          Lançar viagem
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle>Viagens enviadas</CardTitle>
          <CardDescription>
            Cada viagem espera a aprovação do responsável. As aprovadas aparecem em Minhas viagens.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {history.reviewQueue.length === 0 ? (
            <p className="flex items-center gap-2 text-[13px] text-muted-foreground">
              <Send className="h-4 w-4" />
              Nenhuma viagem esperando aprovação.
            </p>
          ) : (
            <ul className="space-y-2">
              {history.reviewQueue.map((trip) => (
                <li key={trip.id} className="rounded-lg border border-border bg-card px-3 py-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <p className="flex flex-wrap items-center gap-1.5">
                        <span className="chip chip-muted shrink-0">{plateLabel(trip.vehiclePlate)}</span>
                        <span className="truncate text-[13px] font-semibold text-foreground">
                          {trip.origin} → {trip.destination}
                        </span>
                        <span className={trip.status === "pendente" ? "chip chip-muted" : "chip text-destructive"}>
                          {trip.status === "pendente" ? "Aguardando aprovação" : "Recusada"}
                        </span>
                      </p>
                      <p className="text-[11.5px] text-muted-foreground">
                        Carreg. {formatTripDate(trip.loadDate)} · Frete {formatBRL(trip.freightValue)} · Custos{" "}
                        {formatBRL(trip.totalCost)}
                      </p>
                      {trip.status === "recusada" && trip.reviewNote ? (
                        <p className="text-[12px] text-destructive">Motivo: {trip.reviewNote}</p>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-0.5">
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
                              {trip.origin} → {trip.destination}. Ela sai da fila de aprovação.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              onClick={() => handleDelete(trip)}
                            >
                              Remover
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <EditTripDialog
        trip={editing}
        drivers={[]}
        saving={history.saving}
        hideDriver
        title={editing === "new" ? "Lançar viagem realizada" : "Corrigir e reenviar"}
        saveLabel={editing === "new" ? "Enviar para aprovação" : "Reenviar para aprovação"}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
        onSave={handleSave}
      />
    </div>
  );
};
