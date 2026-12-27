import { useEffect, useState } from "react";
import { Check, FileText, ListTree, Printer, Truck } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { plateLabel } from "@/lib/history/plate";
import type { PrintMode } from "@/lib/history/print";

type PrintHistoryDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  periodLabel: string;
  plates: string[];
  /** Motoristas das viagens ("" = sem motorista). */
  drivers: { id: string; name: string }[];
  /** Filtro de motorista da tela, usado ao abrir. */
  defaultDriver: string | null;
  /** driverId null = todos os motoristas. */
  onPrint: (plates: string[], mode: PrintMode, driverId: string | null) => void;
};

const ALL_DRIVERS = "todos";
/** O Select não aceita valor vazio: "Sem motorista" (id "") usa esta chave. */
const NO_DRIVER = "sem-motorista";

const FORMATS: {
  mode: PrintMode;
  title: string;
  description: string;
  icon: typeof FileText;
}[] = [
  {
    mode: "resumo",
    title: "Resumo",
    description: "Totais do relatório, resumo por veículo e comparativo de períodos.",
    icon: FileText,
  },
  {
    mode: "detalhado",
    title: "Detalhado",
    description: "Inclui cada viagem, a composição dos custos e as despesas extras por veículo.",
    icon: ListTree,
  },
];

export const PrintHistoryDialog = ({
  open,
  onOpenChange,
  periodLabel,
  plates,
  drivers,
  defaultDriver,
  onPrint,
}: PrintHistoryDialogProps) => {
  const [mode, setMode] = useState<PrintMode>("detalhado");
  const [selected, setSelected] = useState<string[]>([]);
  const [driver, setDriver] = useState<string>(ALL_DRIVERS);

  useEffect(() => {
    if (!open) return;
    setSelected([]);
    setDriver(defaultDriver === null ? ALL_DRIVERS : defaultDriver === "" ? NO_DRIVER : defaultDriver);
  }, [open, defaultDriver]);

  const driverId = driver === ALL_DRIVERS ? null : driver === NO_DRIVER ? "" : driver;

  const togglePlate = (plate: string) => {
    setSelected((current) =>
      current.includes(plate) ? current.filter((item) => item !== plate) : [...current, plate],
    );
  };

  const allSelected = selected.length === 0;
  const scopeLabel = allSelected
    ? "Todos os veículos"
    : selected.length === 1
      ? plateLabel(selected[0])
      : `${selected.length} veículos`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Gerar PDF do controle</DialogTitle>
          <DialogDescription>
            {periodLabel}. Na janela de impressão, escolha "Salvar como PDF" para baixar o arquivo.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <p className="label-caps mb-2">Veículos</p>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                aria-pressed={allSelected}
                onClick={() => setSelected([])}
                className={cn(
                  "chip gap-1 transition-colors duration-150 ease-out",
                  allSelected
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-secondary-foreground hover:bg-primary-soft hover:text-primary-soft-foreground",
                )}
              >
                {allSelected ? <Check className="h-3 w-3" /> : null}
                Todos os veículos
              </button>

              {plates.map((plate) => {
                const active = selected.includes(plate);
                return (
                  <button
                    key={plate || "sem-placa"}
                    type="button"
                    aria-pressed={active}
                    onClick={() => togglePlate(plate)}
                    className={cn(
                      "chip gap-1 transition-colors duration-150 ease-out",
                      active
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-secondary-foreground hover:bg-primary-soft hover:text-primary-soft-foreground",
                    )}
                  >
                    {active ? <Check className="h-3 w-3" /> : <Truck className="h-3 w-3" />}
                    {plateLabel(plate)}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-[11.5px] leading-snug text-muted-foreground">
              Marque um veículo para imprimir individual, mais de um para o conjunto, ou deixe “Todos os veículos” para
              o relatório geral.
            </p>
          </div>

          {drivers.length > 0 ? (
            <div>
              <Label htmlFor="print-driver" className="mb-1.5">
                Motorista
              </Label>
              <Select value={driver} onValueChange={setDriver}>
                <SelectTrigger id="print-driver">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-[260px]">
                  <SelectItem value={ALL_DRIVERS}>Todos os motoristas</SelectItem>
                  {drivers.map((option) => (
                    <SelectItem key={option.id || NO_DRIVER} value={option.id || NO_DRIVER}>
                      {option.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}

          <div>
            <p className="label-caps mb-2">Formato</p>
            <div className="space-y-2">
              {FORMATS.map((format) => {
                const active = format.mode === mode;
                const Icon = format.icon;
                return (
                  <button
                    key={format.mode}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setMode(format.mode)}
                    className={cn(
                      "flex w-full items-start gap-3 rounded-lg border px-3.5 py-3 text-left transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:shadow-focus",
                      active
                        ? "border-primary/45 bg-primary-soft/60"
                        : "border-border bg-card hover:border-border-strong hover:bg-muted/40",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md",
                        active ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground",
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[13px] font-semibold text-foreground">{format.title}</span>
                      <span className="mt-0.5 block text-[12px] leading-snug text-muted-foreground">
                        {format.description}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <p className="rounded-lg border border-dashed border-border bg-muted/40 px-3 pt-2.5 pb-2.5 text-[11.5px] leading-snug text-muted-foreground">
            Escopo: <span className="font-semibold text-foreground">{scopeLabel}</span>. O relatório abre a janela de
            impressão para imprimir ou salvar em PDF.
          </p>
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button type="button" onClick={() => onPrint(selected, mode, driverId)}>
            <Printer />
            Gerar PDF
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
