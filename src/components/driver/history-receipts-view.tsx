import { useRef, useState } from "react";
import { AlertTriangle, ExternalLink, FileText, Image, Loader2, Paperclip, RefreshCw, Trash2 } from "lucide-react";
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
import { useAuth } from "@/components/auth/auth-provider";
import { useTripReceipts } from "@/hooks/use-trip-receipts";
import { formatBRL } from "@/lib/freight/format";
import { formatTripDate } from "@/lib/history/periods";
import { plateLabel } from "@/lib/history/plate";
import {
  formatFileSize,
  RECEIPT_ACCEPT,
  receiptUrl,
  tripCosts,
  validateReceiptFile,
  type ReceiptRecord,
  type TripCost,
} from "@/lib/history/receipts";
import type { TripRecord } from "@/lib/history/trips";

type Target = { trip: TripRecord; cost: TripCost };

/** Abre o arquivo num link temporário. A aba abre antes do await para não virar pop-up bloqueado. */
export const openReceipt = async (receipt: ReceiptRecord) => {
  const tab = window.open("", "_blank");
  try {
    const url = await receiptUrl(receipt);
    if (tab) {
      tab.opener = null;
      tab.location.href = url;
    } else {
      window.location.assign(url);
    }
  } catch (error) {
    tab?.close();
    console.error(error);
    toast.error("Não foi possível abrir o comprovante");
  }
};

export const ReceiptStatusChip = ({ receipt }: { receipt: ReceiptRecord }) =>
  receipt.status === "aprovado" ? null : (
    <span
      className={receipt.status === "pendente" ? "chip chip-muted shrink-0" : "chip shrink-0 text-destructive"}
      title={receipt.reviewNote ?? undefined}
    >
      {receipt.status === "pendente" ? "Aguardando aprovação" : "Recusado"}
    </span>
  );

const ReceiptItem = ({
  receipt,
  onRemove,
}: {
  receipt: ReceiptRecord;
  /** Sem onRemove, o comprovante não pode ser apagado por quem está vendo. */
  onRemove?: (receipt: ReceiptRecord) => void;
}) => {
  const Icon = receipt.mimeType === "application/pdf" ? FileText : Image;
  const open = () => openReceipt(receipt);

  return (
    <li className="flex flex-wrap items-center gap-2 rounded-md bg-secondary/60 px-2 py-1.5">
      <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
      <button
        type="button"
        onClick={() => void open()}
        className="min-w-0 flex-1 truncate text-left text-[12px] text-foreground underline-offset-2 hover:underline"
        title="Abrir comprovante"
      >
        {receipt.fileName}
      </button>
      <ReceiptStatusChip receipt={receipt} />
      <span className="shrink-0 text-[11px] text-muted-foreground">{formatFileSize(receipt.sizeBytes)}</span>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={`Abrir ${receipt.fileName}`}
        className="h-7 w-7 text-muted-foreground"
        onClick={() => void open()}
      >
        <ExternalLink />
      </Button>
      {onRemove ? (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Remover ${receipt.fileName}`}
              className="h-7 w-7 text-muted-foreground hover:bg-destructive-soft hover:text-destructive"
            >
              <Trash2 />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remover este comprovante?</AlertDialogTitle>
              <AlertDialogDescription>
                {receipt.fileName} ({receipt.costLabel}). O arquivo será apagado e não pode ser recuperado.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={() => onRemove(receipt)}
              >
                Remover
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ) : null}
      {receipt.status === "recusado" && receipt.reviewNote ? (
        <p className="w-full text-[11.5px] text-destructive">Motivo: {receipt.reviewNote}</p>
      ) : null}
    </li>
  );
};

export const HistoryReceiptsView = ({ trips, periodLabel }: { trips: TripRecord[]; periodLabel: string }) => {
  const { receipts, loading, error, uploadingKey, refresh, upload, remove } = useTripReceipts();
  const { isSubuser, can, profile } = useAuth();
  const canUpload = can("comprovantes");
  // Motorista só apaga o que ele mesmo enviou e ainda não foi aprovado.
  const removable = (receipt: ReceiptRecord) =>
    !isSubuser || (receipt.createdBy === profile?.userId && receipt.status !== "aprovado");
  const inputRef = useRef<HTMLInputElement>(null);
  const [target, setTarget] = useState<Target | null>(null);

  const pickFile = (trip: TripRecord, cost: TripCost) => {
    setTarget({ trip, cost });
    inputRef.current?.click();
  };

  const handleFile = (file: File | undefined) => {
    if (inputRef.current) inputRef.current.value = "";
    if (!file || !target) return;
    const problem = validateReceiptFile(file);
    if (problem) {
      toast.error(problem);
      return;
    }
    upload(target.trip, target.cost, file)
      .then(() =>
        toast.success(
          isSubuser
            ? `Comprovante de ${target.cost.label} enviado para aprovação`
            : `Comprovante anexado em ${target.cost.label}`,
        ),
      )
      .catch((uploadError: unknown) => {
        console.error(uploadError);
        toast.error("Não foi possível anexar o comprovante");
      });
  };

  const handleRemove = (receipt: ReceiptRecord) => {
    remove(receipt)
      .then(() => toast.success("Comprovante removido"))
      .catch((removeError: unknown) => {
        console.error(removeError);
        toast.error("Não foi possível remover o comprovante");
      });
  };

  const periodCosts = trips.flatMap((trip) => tripCosts(trip).map((cost) => `${trip.id}:${cost.key}`));
  const covered = new Set(
    receipts
      .filter((receipt) => receipt.status === "aprovado")
      .map((receipt) => `${receipt.tripId}:${receipt.costKey}`),
  );
  const coveredCount = periodCosts.filter((key) => covered.has(key)).length;

  return (
    <Card className="animate-fade-up">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1">
            <CardTitle>Comprovantes dos custos</CardTitle>
            <CardDescription>{periodLabel || "Selecione um período"} · PDF, PNG ou JPG de até 10 MB</CardDescription>
          </div>
          {periodCosts.length > 0 ? (
            <Badge variant={coveredCount === periodCosts.length ? "money" : "secondary"}>
              {coveredCount} de {periodCosts.length} custos com comprovante
            </Badge>
          ) : null}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <input
          ref={inputRef}
          type="file"
          accept={RECEIPT_ACCEPT}
          className="hidden"
          aria-label="Arquivo do comprovante"
          onChange={(event) => handleFile(event.target.files?.[0])}
        />

        {error ? (
          <div className="flex flex-col items-start gap-2 rounded-lg border border-destructive/30 bg-destructive-soft px-3 py-2.5">
            <p className="flex items-center gap-2 text-[13px] font-semibold text-destructive">
              <AlertTriangle className="h-4 w-4" />
              {error}
            </p>
            <Button type="button" variant="outline" size="sm" onClick={() => void refresh()}>
              <RefreshCw />
              Tentar novamente
            </Button>
          </div>
        ) : null}

        {loading ? (
          <div className="space-y-2">
            {[0, 1].map((item) => (
              <div key={item} className="skeleton-bar h-20 animate-shimmer" />
            ))}
          </div>
        ) : trips.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border-strong px-4 py-6 text-center">
            <p className="text-[13px] leading-relaxed text-muted-foreground">
              Nenhuma viagem neste período para anexar comprovantes.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {trips.map((trip) => {
              const costs = tripCosts(trip);
              const tripReceipts = receipts.filter((receipt) => receipt.tripId === trip.id);
              const costKeys = new Set(costs.map((cost) => cost.key));
              const orphans = tripReceipts.filter((receipt) => !costKeys.has(receipt.costKey));

              return (
                <li key={trip.id} className="rounded-lg border border-border bg-card px-3 py-2.5">
                  <p className="flex items-center gap-1.5">
                    <span className="chip chip-muted shrink-0">{plateLabel(trip.vehiclePlate)}</span>
                    <span className="truncate text-[13px] font-semibold leading-snug text-foreground">
                      {trip.origin} → {trip.destination}
                    </span>
                  </p>
                  <p className="mt-0.5 text-[11.5px] leading-snug text-muted-foreground">
                    Carreg. {formatTripDate(trip.loadDate)}
                  </p>

                  {costs.length === 0 ? (
                    <p className="mt-2 text-[12px] text-muted-foreground">Esta viagem não tem custos lançados.</p>
                  ) : (
                    <ul className="mt-2 divide-y divide-border">
                      {costs.map((cost) => {
                        const items = tripReceipts.filter((receipt) => receipt.costKey === cost.key);
                        const busy = uploadingKey === `${trip.id}:${cost.key}`;
                        return (
                          <li key={cost.key} className="space-y-1.5 py-2">
                            <div className="flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <p className="truncate text-[12.5px] font-medium text-foreground">{cost.label}</p>
                                <p className="num text-[11.5px] text-muted-foreground">
                                  {formatBRL(cost.value)}
                                  {items.length === 0 ? " · sem comprovante" : ""}
                                </p>
                              </div>
                              {canUpload ? (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  disabled={uploadingKey !== null}
                                  aria-label={`Anexar comprovante de ${cost.label} da viagem ${trip.origin} - ${trip.destination}`}
                                  onClick={() => pickFile(trip, cost)}
                                >
                                  {busy ? <Loader2 className="animate-spin" /> : <Paperclip />}
                                  {busy ? "Enviando" : "Anexar"}
                                </Button>
                              ) : null}
                            </div>
                            {items.length > 0 ? (
                              <ul className="space-y-1">
                                {items.map((receipt) => (
                                  <ReceiptItem
                                    key={receipt.id}
                                    receipt={receipt}
                                    onRemove={removable(receipt) ? handleRemove : undefined}
                                  />
                                ))}
                              </ul>
                            ) : null}
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  {orphans.length > 0 ? (
                    <div className="mt-2 space-y-1">
                      <p className="label-caps">Custos alterados depois do envio</p>
                      <ul className="space-y-1">
                        {orphans.map((receipt) => (
                          <ReceiptItem
                            key={receipt.id}
                            receipt={receipt}
                            onRemove={removable(receipt) ? handleRemove : undefined}
                          />
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
};
