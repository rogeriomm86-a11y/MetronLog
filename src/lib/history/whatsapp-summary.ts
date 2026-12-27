import { getCategoryLabel, type ExpenseCategoryKey } from "@/lib/driver/categories";
import { formatBRL, formatKm, formatPercent } from "@/lib/freight/format";
import { formatTripDate, type PeriodSummary } from "./periods";
import { plateLabel } from "./plate";
import type { TripRecord } from "./trips";

export type SummaryMessageMode = "resumo" | "detalhado";

type SummaryMessageInput = {
  mode: SummaryMessageMode;
  summary: PeriodSummary;
  /** Viagens do período já filtradas pelo veículo selecionado. */
  trips: TripRecord[];
  /** Placa filtrada; null = todos os veículos. */
  plate: string | null;
  /** Nome do motorista filtrado ("Sem motorista" para as viagens sem); null = todos. */
  driver?: string | null;
};

const byLoadDate = (a: TripRecord, b: TripRecord): number => a.loadDate.localeCompare(b.loadDate);

const categoryLines = (trips: TripRecord[]): string[] => {
  const totals = new Map<ExpenseCategoryKey, number>();
  for (const trip of trips) {
    for (const expense of trip.expenses) {
      if (!expense.value) continue;
      totals.set(expense.category, (totals.get(expense.category) ?? 0) + expense.value);
    }
  }
  return [...totals.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([key, total]) => `• ${getCategoryLabel(key)}: ${formatBRL(total)}`);
};

/** Texto do resumo do período no formato do WhatsApp (*negrito*). */
export const buildHistoryMessage = ({ mode, summary, trips, plate, driver = null }: SummaryMessageInput): string => {
  const lines = [
    "*MetronLog - Resumo do período*",
    `Período: ${summary.period.label}`,
    `Veículo: ${plate === null ? "Todos" : plateLabel(plate)}`,
    `Motorista: ${driver ?? "Todos"}`,
    "",
    `Viagens: ${summary.trips}`,
    `KM rodados: ${formatKm(summary.km)}`,
    `Receita: ${formatBRL(summary.revenue)}`,
    `Custos: ${formatBRL(summary.cost)}`,
    `*Sobra: ${formatBRL(summary.profit)}* (${formatBRL(summary.profitPerKm)}/km)`,
    `Margem: ${formatPercent(summary.marginPct)}`,
  ];

  const categories = categoryLines(trips);
  if (categories.length > 0) {
    lines.push("", "*Despesas extras*", ...categories);
  }

  if (mode === "detalhado" && trips.length > 0) {
    lines.push("", "*Viagens*");
    [...trips].sort(byLoadDate).forEach((trip, index) => {
      const platePart = plate === null && trip.vehiclePlate ? ` · ${plateLabel(trip.vehiclePlate)}` : "";
      const driverPart = driver === null && trip.driverName ? ` · ${trip.driverName}` : "";
      lines.push(
        `${index + 1}. ${formatTripDate(trip.loadDate)}${platePart}${driverPart}`,
        `   ${trip.origin} → ${trip.destination} (${formatKm(trip.distanceKm)})`,
        `   Frete ${formatBRL(trip.freightValue)} · Custos ${formatBRL(trip.totalCost)} · Sobra ${formatBRL(trip.netProfit)}`,
      );
    });
  }

  return lines.join("\n");
};
