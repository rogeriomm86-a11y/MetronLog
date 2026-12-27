import { useEffect, useState } from "react";
import { CalendarDays, Loader2, Save } from "lucide-react";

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
import { NumberField } from "@/components/shared/number-field";
import { cn } from "@/lib/utils";
import { formatBRL } from "@/lib/freight/format";
import { DriverSelect } from "@/components/fleet/driver-select";
import type { FleetDriver } from "@/lib/fleet/drivers";
import { todayIsoDate } from "@/lib/history/periods";
import { isValidPlate, normalizePlate, plateHint, readLastPlate } from "@/lib/history/plate";
import { computeTripTotals, type TripInput, type TripRecord } from "@/lib/history/trips";

type EditTripDialogProps = {
  /** "new" abre o formulário vazio para incluir uma viagem realizada. */
  trip: TripRecord | "new" | null;
  drivers: FleetDriver[];
  saving: boolean;
  onOpenChange: (open: boolean) => void;
  /** id null = viagem nova. */
  onSave: (id: string | null, input: TripInput) => Promise<void>;
  /** Motorista fixo (subusuário): esconde a escolha do motorista. */
  hideDriver?: boolean;
  /** Textos para outros usos, como corrigir antes de aprovar. */
  title?: string;
  saveLabel?: string;
};

const blankTrip = (): TripInput => ({
  loadDate: todayIsoDate(),
  unloadDate: null,
  vehiclePlate: readLastPlate() || null,
  driverId: null,
  origin: "",
  destination: "",
  distanceKm: 0,
  freightValue: 0,
  dieselCost: 0,
  tollCost: 0,
  depreciationCost: 0,
  commissionCost: 0,
  additionalCost: 0,
  axles: 6,
  expenses: [],
});

export const EditTripDialog = ({
  trip,
  drivers,
  saving,
  onOpenChange,
  onSave,
  hideDriver = false,
  title,
  saveLabel,
}: EditTripDialogProps) => {
  const isNew = trip === "new";
  const [form, setForm] = useState<TripInput | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!trip) {
      setForm(null);
      return;
    }
    if (trip === "new") {
      setForm(blankTrip());
      setError(null);
      return;
    }
    setForm({
      loadDate: trip.loadDate,
      unloadDate: trip.unloadDate,
      vehiclePlate: trip.vehiclePlate,
      driverId: trip.driverId,
      origin: trip.origin,
      destination: trip.destination,
      distanceKm: trip.distanceKm,
      freightValue: trip.freightValue,
      dieselCost: trip.dieselCost,
      tollCost: trip.tollCost,
      depreciationCost: trip.depreciationCost,
      commissionCost: trip.commissionCost,
      additionalCost: trip.additionalCost,
      axles: trip.axles,
      expenses: trip.expenses,
    });
    setError(null);
  }, [trip]);

  const patch = (values: Partial<TripInput>) => {
    setForm((current) => (current ? { ...current, ...values } : current));
  };

  const totals = form ? computeTripTotals(form) : null;
  const hasItemizedExpenses = (form?.expenses.length ?? 0) > 0;

  const handleSave = async () => {
    if (!trip || !form) return;
    if (!form.loadDate) {
      setError("Informe a data de carregamento.");
      return;
    }
    if (form.unloadDate && form.unloadDate < form.loadDate) {
      setError("A descarga não pode ser antes do carregamento.");
      return;
    }
    if (form.vehiclePlate && !isValidPlate(form.vehiclePlate)) {
      setError(plateHint);
      return;
    }
    if (!form.origin.trim() || !form.destination.trim()) {
      setError("Informe a origem e o destino.");
      return;
    }
    setError(null);
    try {
      await onSave(isNew ? null : trip.id, form);
      onOpenChange(false);
    } catch (saveError) {
      console.error(saveError);
      setError(isNew ? "Não foi possível incluir a viagem." : "Não foi possível salvar as alterações.");
    }
  };

  return (
    <Dialog open={Boolean(trip)} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] max-w-xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title ?? (isNew ? "Incluir viagem realizada" : "Editar viagem")}</DialogTitle>
          <DialogDescription>
            {isNew
              ? "Informe datas, rota, frete recebido e gastos. Custos, sobra e margem são calculados."
              : "Ajuste datas, rota e valores. Custos, sobra e margem são recalculados."}
          </DialogDescription>
        </DialogHeader>

        {form ? (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="edit-load-date" className="mb-1.5">
                  Data de carregamento
                </Label>
                <div className="relative">
                  <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="edit-load-date"
                    type="date"
                    value={form.loadDate}
                    className="pl-9"
                    onChange={(event) => patch({ loadDate: event.target.value })}
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="edit-unload-date" className="mb-1.5">
                  Data de descarga
                </Label>
                <div className="relative">
                  <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="edit-unload-date"
                    type="date"
                    value={form.unloadDate ?? ""}
                    min={form.loadDate || undefined}
                    className="pl-9"
                    onChange={(event) => patch({ unloadDate: event.target.value || null })}
                  />
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="edit-plate" className="mb-1.5">
                  Placa do veículo
                </Label>
                <Input
                  id="edit-plate"
                  value={form.vehiclePlate ?? ""}
                  placeholder="ABC1D23"
                  maxLength={7}
                  autoCapitalize="characters"
                  autoCorrect="off"
                  spellCheck={false}
                  className="num uppercase tracking-[0.18em]"
                  onChange={(event) =>
                    patch({
                      vehiclePlate: normalizePlate(event.target.value) || null,
                    })
                  }
                />
                <p className="mt-1.5 text-[11.5px] leading-snug text-muted-foreground">{plateHint}</p>
              </div>
              {hideDriver ? null : (
                <DriverSelect
                  id="edit-driver"
                  drivers={drivers}
                  value={form.driverId}
                  onChange={(driverId) => patch({ driverId })}
                />
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="edit-origin" className="mb-1.5">
                  Origem
                </Label>
                <Input
                  id="edit-origin"
                  value={form.origin}
                  onChange={(event) => patch({ origin: event.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="edit-destination" className="mb-1.5">
                  Destino
                </Label>
                <Input
                  id="edit-destination"
                  value={form.destination}
                  onChange={(event) => patch({ destination: event.target.value })}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <NumberField
                label="Distância"
                value={form.distanceKm}
                fractionDigits={0}
                suffix="km"
                onChange={(value) => patch({ distanceKm: value ?? 0 })}
              />
              <NumberField
                label="Frete recebido"
                value={form.freightValue}
                prefix="R$"
                onChange={(value) => patch({ freightValue: value ?? 0 })}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <NumberField
                label="Diesel"
                value={form.dieselCost}
                prefix="R$"
                onChange={(value) => patch({ dieselCost: value ?? 0 })}
              />
              <NumberField
                label="Pedágio"
                value={form.tollCost}
                prefix="R$"
                onChange={(value) => patch({ tollCost: value ?? 0 })}
              />
              <NumberField
                label="Depreciação"
                value={form.depreciationCost}
                prefix="R$"
                onChange={(value) => patch({ depreciationCost: value ?? 0 })}
              />
              <NumberField
                label="Comissão"
                value={form.commissionCost}
                prefix="R$"
                onChange={(value) => patch({ commissionCost: value ?? 0 })}
              />
            </div>

            {hasItemizedExpenses ? (
              <div className="rounded-lg border border-border bg-muted/40 px-3.5 py-2.5">
                <p className="label-caps">Despesas adicionais</p>
                <p className="num text-[13.5px] font-semibold text-foreground">{formatBRL(form.additionalCost)}</p>
                <p className="mt-0.5 text-[11.5px] leading-snug text-muted-foreground">
                  {form.expenses.length} lançamento(s) detalhado(s) preservado(s) do momento da análise.
                </p>
              </div>
            ) : (
              <NumberField
                label="Despesas adicionais"
                value={form.additionalCost}
                prefix="R$"
                onChange={(value) => patch({ additionalCost: value ?? 0 })}
              />
            )}

            {totals ? (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-dashed border-border px-3.5 py-2.5">
                <span className="text-[12.5px] text-muted-foreground">Custos {formatBRL(totals.totalCost)}</span>
                <span
                  className={cn(
                    "num text-[13px] font-semibold",
                    totals.netProfit < 0 ? "text-destructive" : "text-money-strong",
                  )}
                >
                  Sobra {formatBRL(totals.netProfit)}
                </span>
              </div>
            ) : null}

            {error ? <p className="text-[12px] font-medium text-destructive">{error}</p> : null}
          </div>
        ) : null}

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancelar
          </Button>
          <Button type="button" onClick={handleSave} disabled={saving}>
            {saving ? <Loader2 className="animate-spin" /> : <Save />}
            {saveLabel ?? (isNew ? "Incluir viagem" : "Salvar alterações")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
