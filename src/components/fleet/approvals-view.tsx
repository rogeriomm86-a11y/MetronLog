import { useState } from "react";
import { Check, ClipboardCheck, FileText, Image, Pencil, RefreshCw, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { EditTripDialog } from "@/components/driver/edit-trip-dialog";
import { openReceipt } from "@/components/driver/history-receipts-view";
import type { TripHistory } from "@/hooks/use-trip-history";
import type { useTripReceipts } from "@/hooks/use-trip-receipts";
import type { FleetDriver } from "@/lib/fleet/drivers";
import { formatBRL } from "@/lib/freight/format";
import { formatTripDate } from "@/lib/history/periods";
import { plateLabel } from "@/lib/history/plate";
import { formatFileSize, type ReceiptRecord } from "@/lib/history/receipts";
import type { TripInput, TripRecord } from "@/lib/history/trips";

type Receipts = ReturnType<typeof useTripReceipts>;

/** Pede o motivo da recusa, que o motorista vê junto do item recusado. */
export const RejectDialog = ({
  open,
  subject,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  subject: string;
  onOpenChange: (open: boolean) => void;
  onConfirm: (note: string) => Promise<void>;
}) => {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const confirm = () => {
    setBusy(true);
    onConfirm(note)
      .then(() => {
        setNote("");
        onOpenChange(false);
      })
      .catch((error: unknown) => {
        console.error(error);
        toast.error("Não foi possível recusar agora");
      })
      .finally(() => setBusy(false));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Recusar {subject}?</DialogTitle>
          <DialogDescription>O motorista vê o motivo e pode corrigir e enviar de novo.</DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5">
          <Label htmlFor="reject-note">Motivo</Label>
          <Textarea
            id="reject-note"
            value={note}
            maxLength={300}
            placeholder="Ex.: o valor do diesel não bate com a nota."
            onChange={(event) => setNote(event.target.value)}
          />
        </div>
        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancelar
          </Button>
          <Button
            type="button"
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            disabled={busy || !note.trim()}
            onClick={confirm}
          >
            <X />
            Recusar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const tripTitle = (trip: TripRecord) => `${trip.origin} → ${trip.destination}`;

export const pendingApprovals = (history: TripHistory, receipts: Receipts): number =>
  history.reviewQueue.filter((trip) => trip.status === "pendente").length +
  receipts.receipts.filter((receipt) => receipt.status === "pendente").length;

export const ApprovalsView = ({
  history,
  receipts,
  drivers,
}: {
  history: TripHistory;
  receipts: Receipts;
  drivers: FleetDriver[];
}) => {
  const [correcting, setCorrecting] = useState<TripRecord | null>(null);
  const [rejectingTrip, setRejectingTrip] = useState<TripRecord | null>(null);
  const [rejectingReceipt, setRejectingReceipt] = useState<ReceiptRecord | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const pendingTrips = history.reviewQueue.filter((trip) => trip.status === "pendente");
  const rejectedTrips = history.reviewQueue.filter((trip) => trip.status === "recusada");
  const pendingReceipts = receipts.receipts.filter((receipt) => receipt.status === "pendente");
  const allTrips = [...history.trips, ...history.reviewQueue];

  const run = (id: string, action: Promise<void>, success: string) => {
    setBusyId(id);
    action
      .then(() => toast.success(success))
      .catch((error: unknown) => {
        console.error(error);
        toast.error("Não foi possível concluir agora");
      })
      .finally(() => setBusyId(null));
  };

  const approveCorrected = async (_id: string | null, input: TripInput) => {
    if (!correcting) return;
    await history.editTrip(correcting.id, input);
    await history.reviewTrip(correcting.id, "aprovada");
    toast.success("Viagem corrigida e aprovada");
  };

  const refresh = () => {
    void history.refresh();
    void receipts.refresh();
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button type="button" variant="outline" size="sm" onClick={refresh}>
          <RefreshCw />
          Atualizar
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle>Viagens para aprovar</CardTitle>
          <CardDescription>
            Lançadas pelos motoristas. Só entram no controle de frota depois de aprovadas.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {pendingTrips.length === 0 ? (
            <p className="flex items-center gap-2 text-[13px] text-muted-foreground">
              <ClipboardCheck className="h-4 w-4" />
              Nenhuma viagem esperando aprovação.
            </p>
          ) : (
            <ul className="space-y-2">
              {pendingTrips.map((trip) => (
                <li key={trip.id} className="rounded-lg border border-border bg-card px-3 py-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <p className="flex items-center gap-1.5">
                        <span className="chip chip-muted shrink-0">{plateLabel(trip.vehiclePlate)}</span>
                        <span className="truncate text-[13px] font-semibold text-foreground">{tripTitle(trip)}</span>
                      </p>
                      <p className="text-[11.5px] text-muted-foreground">
                        {trip.driverName ?? "Motorista"} · Carreg. {formatTripDate(trip.loadDate)}
                        {trip.unloadDate ? ` · Descarga ${formatTripDate(trip.unloadDate)}` : ""}
                      </p>
                      <p className="num text-[12px] text-foreground">
                        Frete {formatBRL(trip.freightValue)} · Custos {formatBRL(trip.totalCost)} · Sobra{" "}
                        {formatBRL(trip.netProfit)}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        disabled={busyId !== null}
                        aria-label={`Aprovar viagem ${trip.origin} - ${trip.destination}`}
                        onClick={() => run(trip.id, history.reviewTrip(trip.id, "aprovada"), "Viagem aprovada")}
                      >
                        <Check />
                        Aprovar
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busyId !== null}
                        aria-label={`Corrigir viagem ${trip.origin} - ${trip.destination}`}
                        onClick={() => setCorrecting(trip)}
                      >
                        <Pencil />
                        Corrigir
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busyId !== null}
                        aria-label={`Recusar viagem ${trip.origin} - ${trip.destination}`}
                        className="text-destructive hover:bg-destructive-soft hover:text-destructive"
                        onClick={() => setRejectingTrip(trip)}
                      >
                        <X />
                        Recusar
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {rejectedTrips.length > 0 ? (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle>Recusadas</CardTitle>
            <CardDescription>
              Esperando o motorista corrigir e reenviar. Remova as que não vão voltar.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {rejectedTrips.map((trip) => (
                <li
                  key={trip.id}
                  className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2.5"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="truncate text-[13px] font-semibold text-foreground">{tripTitle(trip)}</p>
                    <p className="text-[11.5px] text-muted-foreground">
                      {trip.driverName ?? "Motorista"} · Carreg. {formatTripDate(trip.loadDate)}
                    </p>
                    {trip.reviewNote ? (
                      <p className="text-[12px] text-destructive">Motivo: {trip.reviewNote}</p>
                    ) : null}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={busyId !== null}
                    aria-label={`Remover viagem recusada ${trip.origin} - ${trip.destination}`}
                    className="text-muted-foreground hover:bg-destructive-soft hover:text-destructive"
                    onClick={() => run(trip.id, history.removeTrip(trip.id), "Viagem removida")}
                  >
                    <Trash2 />
                    Remover
                  </Button>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader className="pb-3">
          <CardTitle>Comprovantes para aprovar</CardTitle>
          <CardDescription>Abra o arquivo, confira e aprove ou recuse.</CardDescription>
        </CardHeader>
        <CardContent>
          {pendingReceipts.length === 0 ? (
            <p className="flex items-center gap-2 text-[13px] text-muted-foreground">
              <ClipboardCheck className="h-4 w-4" />
              Nenhum comprovante esperando aprovação.
            </p>
          ) : (
            <ul className="space-y-2">
              {pendingReceipts.map((receipt) => {
                const trip = allTrips.find((item) => item.id === receipt.tripId);
                const Icon = receipt.mimeType === "application/pdf" ? FileText : Image;
                return (
                  <li
                    key={receipt.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2.5"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <button
                        type="button"
                        onClick={() => void openReceipt(receipt)}
                        className="flex max-w-full items-center gap-1.5 text-left text-[13px] font-semibold text-foreground underline-offset-2 hover:underline"
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        <span className="truncate">{receipt.fileName}</span>
                      </button>
                      <p className="text-[11.5px] text-muted-foreground">
                        {receipt.costLabel} · {formatBRL(receipt.costValue)} · {formatFileSize(receipt.sizeBytes)}
                      </p>
                      {trip ? (
                        <p className="text-[11.5px] text-muted-foreground">
                          {trip.driverName ?? "Motorista"} · {tripTitle(trip)} · {formatTripDate(trip.loadDate)}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        disabled={busyId !== null}
                        aria-label={`Aprovar comprovante ${receipt.fileName}`}
                        onClick={() => run(receipt.id, receipts.review(receipt, "aprovado"), "Comprovante aprovado")}
                      >
                        <Check />
                        Aprovar
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busyId !== null}
                        aria-label={`Recusar comprovante ${receipt.fileName}`}
                        className="text-destructive hover:bg-destructive-soft hover:text-destructive"
                        onClick={() => setRejectingReceipt(receipt)}
                      >
                        <X />
                        Recusar
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      <EditTripDialog
        trip={correcting}
        drivers={drivers}
        saving={history.saving}
        title="Corrigir e aprovar"
        saveLabel="Salvar e aprovar"
        onOpenChange={(open) => {
          if (!open) setCorrecting(null);
        }}
        onSave={approveCorrected}
      />

      <RejectDialog
        open={rejectingTrip !== null}
        subject="esta viagem"
        onOpenChange={(open) => {
          if (!open) setRejectingTrip(null);
        }}
        onConfirm={async (note) => {
          if (!rejectingTrip) return;
          await history.reviewTrip(rejectingTrip.id, "recusada", note);
          toast.success("Viagem recusada");
        }}
      />

      <RejectDialog
        open={rejectingReceipt !== null}
        subject="este comprovante"
        onOpenChange={(open) => {
          if (!open) setRejectingReceipt(null);
        }}
        onConfirm={async (note) => {
          if (!rejectingReceipt) return;
          await receipts.review(rejectingReceipt, "recusado", note);
          toast.success("Comprovante recusado");
        }}
      />
    </div>
  );
};
