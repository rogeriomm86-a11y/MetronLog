import { addDays, addMonths, endOfMonth, format, getDaysInMonth, startOfDay, startOfMonth } from "date-fns";
import { ptBR } from "date-fns/locale";

import type { TripRecord } from "./trips";

export type Period = {
  key: string;
  start: Date;
  end: Date;
  /** Ex.: 26/09/2026 – 25/10/2026 */
  label: string;
  /** Ex.: out/26 */
  shortLabel: string;
  /** Ex.: 26/09 – 25/10 */
  range: string;
};

export type PeriodSummary = {
  period: Period;
  trips: number;
  km: number;
  revenue: number;
  cost: number;
  profit: number;
  marginPct: number;
  profitPerKm: number;
};

export const parseTripDate = (value: string): Date => {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
};

const closingDateOf = (reference: Date, closingDay: number): Date => {
  const daysInMonth = getDaysInMonth(reference);
  const day = Math.min(Math.max(closingDay, 1), daysInMonth);
  return new Date(reference.getFullYear(), reference.getMonth(), day);
};

const buildPeriod = (start: Date, end: Date): Period => {
  const startDay = startOfDay(start);
  const endDay = startOfDay(end);
  return {
    key: format(startDay, "yyyy-MM-dd"),
    start: startDay,
    end: endDay,
    label: `${format(startDay, "dd/MM/yyyy")} – ${format(endDay, "dd/MM/yyyy")}`,
    shortLabel: format(endDay, "MMM/yy", { locale: ptBR }).replace(".", ""),
    range: `${format(startDay, "dd/MM")} – ${format(endDay, "dd/MM")}`,
  };
};

/**
 * Período de fechamento: com dia de fechamento D, o período vai do dia D+1 do
 * mês anterior até o dia D do mês atual. D = 1 usa o mês cheio.
 */
export const getPeriodForDate = (date: Date, closingDay: number): Period => {
  if (closingDay <= 1) {
    return buildPeriod(startOfMonth(date), endOfMonth(date));
  }

  const closingThisMonth = closingDateOf(date, closingDay);

  if (date <= closingThisMonth) {
    const previousClosing = closingDateOf(addMonths(date, -1), closingDay);
    return buildPeriod(addDays(previousClosing, 1), closingThisMonth);
  }

  const nextClosing = closingDateOf(addMonths(date, 1), closingDay);
  return buildPeriod(addDays(closingThisMonth, 1), nextClosing);
};

export const summarizePeriod = (period: Period, records: TripRecord[]): PeriodSummary => {
  const revenue = records.reduce((total, trip) => total + trip.freightValue, 0);
  const cost = records.reduce((total, trip) => total + trip.totalCost, 0);
  const profit = records.reduce((total, trip) => total + trip.netProfit, 0);
  const km = records.reduce((total, trip) => total + trip.distanceKm, 0);

  return {
    period,
    trips: records.length,
    km,
    revenue,
    cost,
    profit,
    marginPct: revenue > 0 ? (profit / revenue) * 100 : 0,
    profitPerKm: km > 0 ? profit / km : 0,
  };
};

export type PeriodBundle = {
  periods: PeriodSummary[];
  currentPeriod: Period;
};

export const groupTripsByPeriod = (
  records: TripRecord[],
  closingDay: number,
  limit = 8,
): PeriodBundle => {
  const currentPeriod = getPeriodForDate(new Date(), closingDay);
  const buckets = new Map<string, { period: Period; records: TripRecord[] }>();

  for (const record of records) {
    const period = getPeriodForDate(parseTripDate(record.loadDate), closingDay);
    const bucket = buckets.get(period.key) ?? { period, records: [] };
    bucket.records.push(record);
    buckets.set(period.key, bucket);
  }

  if (!buckets.has(currentPeriod.key)) {
    buckets.set(currentPeriod.key, { period: currentPeriod, records: [] });
  }

  const periods = [...buckets.values()]
    .sort((a, b) => b.period.start.getTime() - a.period.start.getTime())
    .map((bucket) => summarizePeriod(bucket.period, bucket.records))
    .slice(0, limit);

  return { periods, currentPeriod };
};

export const tripsForPeriod = (
  records: TripRecord[],
  period: Period,
  closingDay: number,
): TripRecord[] =>
  records
    .filter(
      (record) => getPeriodForDate(parseTripDate(record.loadDate), closingDay).key === period.key,
    )
    .sort((a, b) => b.loadDate.localeCompare(a.loadDate));

export const formatTripDate = (value: string): string => format(parseTripDate(value), "dd/MM/yyyy");

export const tripCountLabel = (count: number): string =>
  `${count} ${count === 1 ? "viagem" : "viagens"}`;

export const todayIsoDate = (): string => {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};

const CUSTOM_PREFIX = "custom:";

export const isCustomPeriod = (period: Period): boolean => period.key.startsWith(CUSTOM_PREFIX);

/**
 * Período escolhido à mão (datas ISO, inclusivas). Sem data de fim, vai até hoje
 * e o rótulo diz "hoje", para o resumo acompanhar o dia corrente.
 */
export const buildCustomPeriod = (startIso: string, endIso: string | null): Period => {
  const end = endIso ?? todayIsoDate();
  const base = buildPeriod(parseTripDate(startIso), parseTripDate(end));
  return {
    ...base,
    key: `${CUSTOM_PREFIX}${startIso}:${endIso ?? "hoje"}`,
    label: endIso ? base.label : `${format(base.start, "dd/MM/yyyy")} – hoje (${format(base.end, "dd/MM/yyyy")})`,
    range: endIso ? base.range : `${format(base.start, "dd/MM")} – hoje`,
  };
};

export const tripsInRange = (records: TripRecord[], startIso: string, endIso: string | null): TripRecord[] => {
  const end = endIso ?? todayIsoDate();
  return records
    .filter((record) => record.loadDate >= startIso && record.loadDate <= end)
    .sort((a, b) => b.loadDate.localeCompare(a.loadDate));
};
