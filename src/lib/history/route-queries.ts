import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import type { DriverExpense } from "@/lib/driver/calculate";
import { computeTripTotals, ensureSession, toExpenses } from "@/lib/history/trips";

/** Uma consulta de rota salva no "Vale a pena?" (não é viagem realizada). */
export type RouteQuery = {
  id: string;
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
  note: string | null;
  createdAt: string;
};

export type RouteQueryInput = Omit<RouteQuery, "id" | "totalCost" | "netProfit" | "marginPct" | "createdAt">;

type RouteQueryRow = {
  id: string;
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
  note: string | null;
  created_at: string;
};

const toQuery = (row: RouteQueryRow): RouteQuery => ({
  id: row.id,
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
  note: row.note,
  createdAt: row.created_at,
});

export const listRouteQueries = async (): Promise<RouteQuery[]> => {
  await ensureSession();
  const { data, error } = await supabase
    .from("metronlog_route_queries")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(300);
  if (error) throw error;
  return ((data ?? []) as RouteQueryRow[]).map(toQuery);
};

export const createRouteQuery = async (input: RouteQueryInput): Promise<RouteQuery> => {
  await ensureSession();
  const totals = computeTripTotals(input);
  const { data, error } = await supabase
    .from("metronlog_route_queries")
    .insert({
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
      note: input.note?.trim().slice(0, 200) || null,
    })
    .select("*")
    .single();
  if (error) throw error;
  return toQuery(data as RouteQueryRow);
};

export const deleteRouteQuery = async (id: string): Promise<void> => {
  await ensureSession();
  const { error } = await supabase.from("metronlog_route_queries").delete().eq("id", id);
  if (error) throw error;
};
