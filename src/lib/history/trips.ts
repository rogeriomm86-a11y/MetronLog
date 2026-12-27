import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import type { DriverExpense } from "@/lib/driver/calculate";
import type { ExpenseCategoryKey } from "@/lib/driver/categories";
import { round2 } from "@/lib/freight/format";

export type TripRecord = {
  id: string;
  loadDate: string;
  unloadDate: string | null;
  vehiclePlate: string | null;
  driverId: string | null;
  origin: string;
  destination: string;
  distanceKm: number;
  freightValue: number;
  dieselCost: number;
  tollCost: number;
  depreciationCost: number;
  commissionCost: number;
  additionalCost: number;
  totalCost: number;
  netProfit: number;
  marginPct: number;
  axles: number;
  expenses: DriverExpense[];
  /** Nome do motorista cadastrado (vem junto da viagem). */
  driverName: string | null;
  createdAt: string;
};

/** Dados editáveis de uma viagem. Os totais são sempre recalculados. */
export type TripInput = {
  loadDate: string;
  unloadDate: string | null;
  vehiclePlate: string | null;
  driverId: string | null;
  origin: string;
  destination: string;
  distanceKm: number;
  freightValue: number;
  dieselCost: number;
  tollCost: number;
  depreciationCost: number;
  commissionCost: number;
  additionalCost: number;
  axles: number;
  expenses: DriverExpense[];
};

type TripCostInput = Pick<
  TripInput,
  "freightValue" | "dieselCost" | "tollCost" | "depreciationCost" | "commissionCost" | "additionalCost"
>;

export const computeTripTotals = (input: TripCostInput) => {
  const freight = Number.isFinite(input.freightValue) ? input.freightValue : 0;
  const totalCost = round2(
    Math.max(input.dieselCost || 0, 0) +
      Math.max(input.tollCost || 0, 0) +
      Math.max(input.depreciationCost || 0, 0) +
      Math.max(input.commissionCost || 0, 0) +
      Math.max(input.additionalCost || 0, 0),
  );
  const netProfit = round2(freight - totalCost);
  const marginPct = freight > 0 ? (netProfit / freight) * 100 : 0;
  return { totalCost, netProfit, marginPct };
};

type TripRow = {
  id: string;
  load_date: string;
  unload_date: string | null;
  vehicle_plate: string | null;
  driver_id: string | null;
  driver?: { full_name: string } | null;
  origin: string;
  destination: string;
  distance_km: number;
  freight_value: number;
  diesel_cost: number;
  toll_cost: number;
  depreciation_cost: number;
  commission_cost: number;
  additional_cost: number;
  total_cost: number;
  net_profit: number;
  margin_pct: number;
  axles: number;
  expenses: Json;
  created_at: string;
};

const allowedCategories = new Set<string>([
  "caminhao",
  "manutencao",
  "borracharia",
  "lavagem",
  "mercado",
  "caixinha",
  "chapa",
  "pedagio_extra",
  "combustivel_extra",
  "multas",
  "seguro",
  "outros",
]);

export const toExpenses = (value: Json): DriverExpense[] => {
  if (!Array.isArray(value)) return [];
  const expenses: DriverExpense[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const record = item as Record<string, Json | undefined>;
    const category = typeof record.category === "string" ? record.category : "outros";
    const rawValue = record.value;
    expenses.push({
      id: typeof record.id === "string" ? record.id : `expense-${expenses.length}`,
      description: typeof record.description === "string" ? record.description : "",
      category: (allowedCategories.has(category) ? category : "outros") as ExpenseCategoryKey,
      value: typeof rawValue === "number" ? rawValue : Number(rawValue) || 0,
    });
  }
  return expenses;
};

const toTrip = (row: TripRow): TripRecord => ({
  id: row.id,
  loadDate: row.load_date,
  unloadDate: row.unload_date,
  vehiclePlate: row.vehicle_plate,
  driverId: row.driver_id ?? null,
  driverName: row.driver?.full_name ?? null,
  origin: row.origin,
  destination: row.destination,
  distanceKm: Number(row.distance_km) || 0,
  freightValue: Number(row.freight_value) || 0,
  dieselCost: Number(row.diesel_cost) || 0,
  tollCost: Number(row.toll_cost) || 0,
  depreciationCost: Number(row.depreciation_cost) || 0,
  commissionCost: Number(row.commission_cost) || 0,
  additionalCost: Number(row.additional_cost) || 0,
  totalCost: Number(row.total_cost) || 0,
  netProfit: Number(row.net_profit) || 0,
  marginPct: Number(row.margin_pct) || 0,
  axles: Number(row.axles) || 0,
  expenses: toExpenses(row.expenses),
  createdAt: row.created_at,
});

const toPayload = (input: TripInput) => {
  const totals = computeTripTotals(input);
  return {
    load_date: input.loadDate,
    unload_date: input.unloadDate || null,
    vehicle_plate: input.vehiclePlate ? input.vehiclePlate.toUpperCase() : null,
    driver_id: input.driverId || null,
    origin: input.origin,
    destination: input.destination,
    distance_km: input.distanceKm,
    freight_value: input.freightValue,
    diesel_cost: input.dieselCost,
    toll_cost: input.tollCost,
    depreciation_cost: input.depreciationCost,
    commission_cost: input.commissionCost,
    additional_cost: input.additionalCost,
    total_cost: totals.totalCost,
    net_profit: totals.netProfit,
    margin_pct: totals.marginPct,
    axles: input.axles,
    expenses: input.expenses as unknown as Json,
  };
};

const TRIP_SELECT = "*, driver:metronlog_fleet_drivers(full_name)";

/** O histórico exige uma sessão ativa: as viagens pertencem ao usuário logado. */
export const ensureSession = async (): Promise<void> => {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  if (!data.session) throw new Error("Sessão expirada. Entre novamente.");
};

export const listTrips = async (): Promise<TripRecord[]> => {
  await ensureSession();
  const { data, error } = await supabase
    .from("metronlog_driver_trips")
    .select(TRIP_SELECT)
    .order("load_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(500);

  if (error) throw error;
  return ((data ?? []) as TripRow[]).map(toTrip);
};

export const createTrip = async (input: TripInput): Promise<TripRecord> => {
  await ensureSession();
  const { data, error } = await supabase
    .from("metronlog_driver_trips")
    .insert(toPayload(input))
    .select(TRIP_SELECT)
    .single();

  if (error) throw error;
  return toTrip(data as TripRow);
};

export const updateTrip = async (id: string, input: TripInput): Promise<TripRecord> => {
  await ensureSession();
  const { data, error } = await supabase
    .from("metronlog_driver_trips")
    .update(toPayload(input))
    .eq("id", id)
    .select(TRIP_SELECT)
    .single();

  if (error) throw error;
  return toTrip(data as TripRow);
};

export const deleteTrip = async (id: string): Promise<void> => {
  await ensureSession();
  const { error } = await supabase.from("metronlog_driver_trips").delete().eq("id", id);
  if (error) throw error;
};
