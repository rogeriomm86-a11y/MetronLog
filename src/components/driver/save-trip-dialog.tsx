import { useEffect, useState } from "react";
import { BookmarkPlus, CalendarDays, Loader2, Route } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DriverSelect } from "@/components/fleet/driver-select";
import type { FleetDriver } from "@/lib/fleet/drivers";
import { cn } from "@/lib/utils";
import { formatBRL, formatKm } from "@/lib/freight/format";
import { isValidPlate, normalizePlate, plateHint, readLastPlate, rememberPlate } from "@/lib/history/plate";

export type TripDates = {
  loadDate: string;
  unloadDate: string | null;
  plate: string;
  driverId: string | null;
};

type SaveTripDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultDate: string;
  saving: boolean;
  summary: { route: string; km: number; freight: number; profit: number };
  drivers: FleetDriver[];
  onSave: (data: TripDates) => Promise<void>;
  /** Motorista fixo (subusuário): esconde a escolha do motorista. */
  hideDriver?: boolean;
};

export const SaveTripDialog = ({
  open,
  onOpenChange,
  defaultDate,
  saving,
  summary,
  drivers,
  onSave,
  hideDriver = false,
}: SaveTripDialogProps) => {
  const [driverId, setDriverId] = useState<string | null>(null);
  const [loadDate, setLoadDate] = useState(defaultDate);
  const [unloadDate, setUnloadDate] = useState("");
  const [plate, setPlate] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setLoadDate(defaultDate);
    setUnloadDate("");
    setPlate(readLastPlate());
    setDriverId(null);
    setError(null);
  }, [open, defaultDate]);

  const handleSave = async () => {
    if (!loadDate) {
      setError("Informe a data de carregamento.");
      return;
    }
    if (unloadDate && unloadDate < loadDate) {
      setError("A descarga não pode ser antes do carregamento.");
      return;
    }
    if (!isValidPlate(plate)) {
      setError(plateHint);
      return;
    }

    setError(null);
    try {
      await onSave({
        loadDate,
        unloadDate: unloadDate || null,
        plate,
        driverId,
      });
      rememberPlate(plate);
      onOpenChange(false);
    } catch (saveError) {
      console.error(saveError);
      setError("Não foi possível salvar a viagem. Tente novamente.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Incluir no controle de frota</DialogTitle>
          <DialogDescription>
            A viagem entra como realizada no Controle de frota. A placa e o motorista servem para filtrar; o período de
            fechamento segue a data de carregamento.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-lg border border-border bg-muted/40 p-3.5">
            <p className="flex items-start gap-1.5 text-[13px] font-semibold leading-snug text-foreground">
              <Route className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <span className="truncate">{summary.route}</span>
            </p>
            <dl className="mt-2.5 grid grid-cols-3 gap-2">
              <div>
                <dt className="label-caps text-[10px]">KM</dt>
                <dd className="num text-[13px] font-semibold text-foreground">{formatKm(summary.km)}</dd>
              </div>
              <div>
                <dt className="label-caps text-[10px]">Frete</dt>
                <dd className="num text-[13px] font-semibold text-foreground">{formatBRL(summary.freight)}</dd>
              </div>
              <div>
                <dt className="label-caps text-[10px]">Sobra</dt>
                <dd
                  className={cn(
                    "num text-[13px] font-semibold",
                    summary.profit < 0 ? "text-destructive" : "text-money-strong",
                  )}
                >
                  {formatBRL(summary.profit)}
                </dd>
              </div>
            </dl>
          </div>

          <div>
            <Label htmlFor="trip-plate" className="mb-1.5">
              Placa do veículo
            </Label>
            <Input
              id="trip-plate"
              value={plate}
              placeholder="ABC1D23"
              maxLength={7}
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              className="num uppercase tracking-[0.18em]"
              onChange={(event) => setPlate(normalizePlate(event.target.value))}
            />
            <p className="mt-1.5 text-[12px] leading-snug text-muted-foreground">{plateHint}</p>
          </div>

          {hideDriver ? null : (
            <DriverSelect id="trip-driver" drivers={drivers} value={driverId} onChange={setDriverId} />
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="load-date" className="mb-1.5">
                Data de carregamento
              </Label>
              <div className="relative">
                <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="load-date"
                  type="date"
                  value={loadDate}
                  className="pl-9"
                  onChange={(event) => setLoadDate(event.target.value)}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="unload-date" className="mb-1.5">
                Data de descarga
              </Label>
              <div className="relative">
                <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="unload-date"
                  type="date"
                  value={unloadDate}
                  min={loadDate || undefined}
                  className="pl-9"
                  onChange={(event) => setUnloadDate(event.target.value)}
                />
              </div>
            </div>
          </div>

          <p className="text-[12px] leading-snug text-muted-foreground">
            A descarga é opcional: deixe em branco se a viagem ainda não terminou.
          </p>

          {error ? <p className="text-[12px] font-medium text-destructive">{error}</p> : null}
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancelar
          </Button>
          <Button type="button" onClick={handleSave} disabled={saving}>
            {saving ? <Loader2 className="animate-spin" /> : <BookmarkPlus />}
            Incluir viagem
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
