import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import type { DriverExpense } from "@/lib/driver/calculate";
import type { ExpenseCategoryKey } from "@/lib/driver/categories";
import { round2 } from "@/lib/freight/format";

/** Viagens lançadas por um subusuário esperam a aprovação do master. */
export type TripStatus = "pendente" | "aprovada" | "recusada";

export type TripRecord = {
  id: string;
  /** Dono da viagem (o master, mesmo quando o motorista lançou). */
  userId: string;
  status: TripStatus;
  /** Quem lançou: o próprio master ou o subusuário. */
  createdBy: string | null;
  /** Motivo da recusa, que o motorista vê. */
  reviewNote: string | null;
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
  user_id: string;
  status?: string | null;
  created_by?: string | null;
  review_note?: string | null;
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

const toStatus = (value: string | null | undefined): TripStatus =>
  value === "pendente" || value === "recusada" ? value : "aprovada";

const toTrip = (row: TripRow): TripRecord => ({
  id: row.id,
  userId: row.user_id,
  status: toStatus(row.status),
  createdBy: row.created_by ?? null,
  reviewNote: row.review_note ?? null,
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

/** ownerId: só as viagens deste dono (o subusuário lê as do master, não as da própria conta). */
export const listTrips = async (ownerId?: string): Promise<TripRecord[]> => {
  await ensureSession();
  let query = supabase.from("metronlog_driver_trips").select(TRIP_SELECT);
  if (ownerId) query = query.eq("user_id", ownerId);
  const { data, error } = await query
    .order("load_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(500);

  if (error) throw error;
  return ((data ?? []) as TripRow[]).map(toTrip);
};

/** Como o subusuário lança: na frota do master, pendente de aprovação. */
export type SubmitAs = { ownerId: string };

export const createTrip = async (input: TripInput, submitAs?: SubmitAs): Promise<TripRecord> => {
  await ensureSession();
  const payload = submitAs ? { ...toPayload(input), user_id: submitAs.ownerId, status: "pendente" } : toPayload(input);
  const { data, error } = await supabase.from("metronlog_driver_trips").insert(payload).select(TRIP_SELECT).single();

  if (error) throw error;
  return toTrip(data as TripRow);
};

/** resubmit: o subusuário corrigiu e reenvia (volta para pendente e limpa o motivo). */
export const updateTrip = async (id: string, input: TripInput, resubmit = false): Promise<TripRecord> => {
  await ensureSession();
  const payload = resubmit
    ? {
        ...toPayload(input),
        status: "pendente",
        review_note: null,
        reviewed_at: null,
      }
    : toPayload(input);
  const { data, error } = await supabase
    .from("metronlog_driver_trips")
    .update(payload)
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

/** O master aprova ou recusa (com motivo) uma viagem lançada por motorista. */
export const reviewTrip = async (
  id: string,
  status: "aprovada" | "recusada",
  note: string | null,
): Promise<TripRecord> => {
  await ensureSession();
  const { data, error } = await supabase
    .from("metronlog_driver_trips")
    .update({
      status,
      review_note: status === "recusada" ? note?.trim().slice(0, 300) || null : null,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select(TRIP_SELECT)
    .single();

  if (error) throw error;
  return toTrip(data as TripRow);
};
