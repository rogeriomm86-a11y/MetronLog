import { round2 } from "@/lib/freight/format";
import type { ExpenseCategoryKey } from "./categories";

export type DriverTollMode = "auto" | "manual";

export type DriverExpense = {
  id: string;
  description: string;
  category: ExpenseCategoryKey;
  value: number;
};

export type DriverInput = {
  distanceKm: number | null;
  freightValue: number | null;
  dieselPrice: number;
  kmPerLiter: number;
  commissionPct: number;
  depreciationPerKm: number;
  tollMode: DriverTollMode;
  tollManual: number | null;
  tollSpacingKm: number;
  tollRatePerAxle: number;
  axles: number;
  /** Quilômetros rodados vazios para buscar a carga. */
  emptyKm: number;
  /** Pedágio gasto no trecho vazio. */
  emptyToll: number;
  /** Quilômetros rodados na volta sem carga. */
  returnKm: number;
  /** Pedágio gasto na volta sem carga. */
  returnToll: number;
  expenses: DriverExpense[];
};

export type DriverCategoryTotal = {
  key: ExpenseCategoryKey;
  total: number;
  sharePct: number;
};

export type DriverVerdict = "bom" | "atencao" | "ruim" | "prejuizo";

export type DriverResult = {
  ready: boolean;
  /** Distância carregada (rota origem x destino). */
  km: number;
  /** Distância total rodada, incluindo o trecho vazio. */
  totalKm: number;
  loadedKm: number;
  emptyKm: number;
  emptyToll: number;
  returnKm: number;
  returnToll: number;
  freight: number;
  liters: number;
  dieselCost: number;
  tollAuto: number;
  tollPlazas: number;
  tollCost: number;
  depreciationCost: number;
  commissionCost: number;
  additionalCost: number;
  totalCost: number;
  netProfit: number;
  marginPct: number;
  revenuePerKm: number;
  costPerKm: number;
  profitPerKm: number;
  /** Frete que apenas cobre os custos. */
  breakEvenFreight: number;
  /** Frete necessário para a margem alvo de 20%. */
  targetFreight: number;
  categoryTotals: DriverCategoryTotal[];
  verdict: DriverVerdict;
};

export const TARGET_MARGIN_PCT = 20;
export const LOW_MARGIN_PCT = 8;

const EMPTY: DriverResult = {
  ready: false,
  km: 0,
  totalKm: 0,
  loadedKm: 0,
  emptyKm: 0,
  emptyToll: 0,
  returnKm: 0,
  returnToll: 0,
  freight: 0,
  liters: 0,
  dieselCost: 0,
  tollAuto: 0,
  tollPlazas: 0,
  tollCost: 0,
  depreciationCost: 0,
  commissionCost: 0,
  additionalCost: 0,
  totalCost: 0,
  netProfit: 0,
  marginPct: 0,
  revenuePerKm: 0,
  costPerKm: 0,
  profitPerKm: 0,
  breakEvenFreight: 0,
  targetFreight: 0,
  categoryTotals: [],
  verdict: "ruim",
};

/**
 * Análise do motorista:
 *   diesel ....... (km / consumo) x preço do litro
 *   pedágio ...... praças estimadas x eixos x tarifa (ou valor informado)
 *   depreciação .. km x R$/km
 *   comissão ..... frete recebido x %
 *   despesas ..... lançamentos adicionais por categoria
 *   sobra ........ frete recebido - todos os custos
 */
export const calculateDriver = (input: DriverInput): DriverResult => {
  const km = input.distanceKm && input.distanceKm > 0 ? input.distanceKm : 0;
  const freight = input.freightValue && input.freightValue > 0 ? input.freightValue : 0;

  if (km <= 0) {
    return { ...EMPTY, freight, km };
  }

  const emptyKm = Math.max(Number.isFinite(input.emptyKm) ? input.emptyKm : 0, 0);
  const emptyToll = Math.max(Number.isFinite(input.emptyToll) ? input.emptyToll : 0, 0);
  const returnKm = Math.max(Number.isFinite(input.returnKm) ? input.returnKm : 0, 0);
  const returnToll = Math.max(Number.isFinite(input.returnToll) ? input.returnToll : 0, 0);
  const totalKm = km + emptyKm + returnKm;

  const kmPerLiter = input.kmPerLiter > 0 ? input.kmPerLiter : 0;
  const liters = kmPerLiter > 0 ? totalKm / kmPerLiter : 0;
  const dieselCost = round2(liters * Math.max(input.dieselPrice, 0));

  const tollPlazas = Math.max(1, Math.round(km / Math.max(input.tollSpacingKm, 1)));
  const tollAuto = round2(tollPlazas * input.axles * Math.max(input.tollRatePerAxle, 0));
  const loadedToll =
    input.tollMode === "manual" && input.tollManual !== null
      ? round2(Math.max(input.tollManual, 0))
      : tollAuto;
  const tollCost = round2(loadedToll + emptyToll + returnToll);

  const depreciationCost = round2(totalKm * Math.max(input.depreciationPerKm, 0));
  const commissionCost = round2(freight * (Math.max(input.commissionPct, 0) / 100));

  const additionalCost = round2(
    input.expenses.reduce(
      (total, expense) => total + (Number.isFinite(expense.value) ? Math.max(expense.value, 0) : 0),
      0,
    ),
  );

  const totalCost = round2(
    dieselCost + tollCost + depreciationCost + commissionCost + additionalCost,
  );
  const netProfit = round2(freight - totalCost);
  const marginPct = freight > 0 ? (netProfit / freight) * 100 : 0;

  const byCategory = new Map<ExpenseCategoryKey, number>();
  for (const expense of input.expenses) {
    if (!Number.isFinite(expense.value) || expense.value <= 0) continue;
    byCategory.set(expense.category, (byCategory.get(expense.category) ?? 0) + expense.value);
  }
  const categoryTotals: DriverCategoryTotal[] = [...byCategory.entries()]
    .map(([key, total]) => ({
      key,
      total: round2(total),
      sharePct: additionalCost > 0 ? (total / additionalCost) * 100 : 0,
    }))
    .sort((a, b) => b.total - a.total);

  const verdict: DriverVerdict =
    freight <= 0
      ? "ruim"
      : netProfit < 0
        ? "prejuizo"
        : marginPct >= TARGET_MARGIN_PCT
          ? "bom"
          : marginPct >= LOW_MARGIN_PCT
            ? "atencao"
            : "ruim";

  return {
    ready: km > 0 && freight > 0,
    km,
    totalKm,
    loadedKm: km,
    emptyKm,
    emptyToll,
    returnKm,
    returnToll,
    freight,
    liters: round2(liters),
    dieselCost,
    tollAuto,
    tollPlazas,
    tollCost,
    depreciationCost,
    commissionCost,
    additionalCost,
    totalCost,
    netProfit,
    marginPct,
    revenuePerKm: totalKm > 0 ? freight / totalKm : 0,
    costPerKm: totalKm > 0 ? totalCost / totalKm : 0,
    profitPerKm: totalKm > 0 ? netProfit / totalKm : 0,
    breakEvenFreight: totalCost,
    targetFreight: round2(totalCost / (1 - TARGET_MARGIN_PCT / 100)),
    categoryTotals,
    verdict,
  };
};
