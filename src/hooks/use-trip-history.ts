import { useCallback, useEffect, useMemo, useState } from "react";

import { useAuth } from "@/components/auth/auth-provider";
import {
  buildCustomPeriod,
  groupTripsByPeriod,
  summarizePeriod,
  tripsInRange,
  todayIsoDate,
  tripsForPeriod,
  type Period,
  type PeriodSummary,
} from "@/lib/history/periods";
import { sortPlates } from "@/lib/history/plate";
import {
  createTrip,
  deleteTrip,
  listTrips,
  reviewTrip as reviewTripRecord,
  updateTrip,
  type TripInput,
  type TripRecord,
} from "@/lib/history/trips";
import { deleteTripReceiptFiles } from "@/lib/history/receipts";

const CLOSING_DAY_KEY = "metronlog-closing-day";
export const DEFAULT_CLOSING_DAY = 25;

const readClosingDay = (): number => {
  try {
    const stored = window.localStorage.getItem(CLOSING_DAY_KEY);
    const parsed = stored ? Number(stored) : Number.NaN;
    return Number.isFinite(parsed) && parsed >= 1 && parsed <= 31 ? parsed : DEFAULT_CLOSING_DAY;
  } catch {
    return DEFAULT_CLOSING_DAY;
  }
};

/** Período escolhido à mão. end null = até hoje. Datas ISO (yyyy-MM-dd). */
export type CustomRange = { start: string; end: string | null };

export type HistoryTotals = {
  trips: number;
  km: number;
  revenue: number;
  cost: number;
  profit: number;
  marginPct: number;
};

export type TripHistory = {
  /** Só as aprovadas: são elas que entram em resumo, períodos, PDF e WhatsApp. */
  trips: TripRecord[];
  /** Lançadas por motorista e ainda não aprovadas (pendentes e recusadas). */
  reviewQueue: TripRecord[];
  /** O master aprova (opcionalmente corrigindo antes) ou recusa com motivo. */
  reviewTrip: (id: string, status: "aprovada" | "recusada", note?: string | null) => Promise<void>;
  /** Subusuário: o motorista dele, fixo em toda viagem que lançar. */
  fixedDriverId: string | null;
  loading: boolean;
  saving: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  saveTrip: (trip: TripInput) => Promise<void>;
  editTrip: (id: string, trip: TripInput) => Promise<void>;
  duplicateTrip: (id: string) => Promise<void>;
  removeTrip: (id: string) => Promise<void>;
  closingDay: number;
  setClosingDay: (day: number) => void;
  periods: PeriodSummary[];
  currentPeriod: Period;
  selectedPeriodKey: string;
  selectPeriod: (key: string) => void;
  customRange: CustomRange | null;
  setCustomRange: (range: CustomRange | null) => void;
  selectedPeriod: PeriodSummary | null;
  selectedTrips: TripRecord[];
  /** Viagens do período sem filtro de placa ou motorista (PDF e WhatsApp filtram por conta própria). */
  allPeriodTrips: TripRecord[];
  plates: string[];
  selectedPlate: string | null;
  selectPlate: (plate: string | null) => void;
  /** Motoristas que aparecem nas viagens ("" = viagens sem motorista). */
  driverOptions: { id: string; name: string }[];
  selectedDriver: string | null;
  selectDriver: (driverId: string | null) => void;
  totals: HistoryTotals;
};

const buildTotals = (records: TripRecord[]): HistoryTotals => {
  const revenue = records.reduce((total, trip) => total + trip.freightValue, 0);
  const cost = records.reduce((total, trip) => total + trip.totalCost, 0);
  const profit = records.reduce((total, trip) => total + trip.netProfit, 0);
  const km = records.reduce((total, trip) => total + trip.distanceKm, 0);

  return {
    trips: records.length,
    km,
    revenue,
    cost,
    profit,
    marginPct: revenue > 0 ? (profit / revenue) * 100 : 0,
  };
};

export const useTripHistory = (): TripHistory => {
  const { profile, isSubuser } = useAuth();
  const ownerId = isSubuser ? (profile?.masterId ?? null) : null;
  const fixedDriverId = isSubuser ? (profile?.fleetDriverId ?? null) : null;
  const [records, setTrips] = useState<TripRecord[]>([]);
  const trips = useMemo(() => records.filter((trip) => trip.status === "aprovada"), [records]);
  const reviewQueue = useMemo(() => records.filter((trip) => trip.status !== "aprovada"), [records]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [closingDay, setClosingDayState] = useState(readClosingDay);
  const [selectedPeriodKey, setSelectedPeriodKey] = useState("");
  const [selectedPlate, setSelectedPlate] = useState<string | null>(null);
  const [customRange, setCustomRange] = useState<CustomRange | null>(null);
  const [selectedDriver, setSelectedDriver] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setTrips(await listTrips(ownerId ?? undefined));
    } catch (loadError) {
      console.error(loadError);
      setError("Não foi possível carregar o histórico agora.");
    } finally {
      setLoading(false);
    }
  }, [ownerId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  /* O subusuário lança na frota do master, pendente e sempre como o motorista dele. */
  const submit = useCallback(
    (trip: TripInput) => (ownerId ? createTrip({ ...trip, driverId: fixedDriverId }, { ownerId }) : createTrip(trip)),
    [ownerId, fixedDriverId],
  );

  const saveTrip = useCallback(
    async (trip: TripInput) => {
      setSaving(true);
      try {
        const created = await submit(trip);
        setTrips((current) => [created, ...current]);
        setSelectedPeriodKey("");
      } finally {
        setSaving(false);
      }
    },
    [submit],
  );

  const editTrip = useCallback(
    async (id: string, trip: TripInput) => {
      setSaving(true);
      try {
        const updated = ownerId
          ? await updateTrip(id, { ...trip, driverId: fixedDriverId }, true)
          : await updateTrip(id, trip);
        setTrips((current) => current.map((item) => (item.id === id ? updated : item)));
        setSelectedPeriodKey("");
      } finally {
        setSaving(false);
      }
    },
    [ownerId, fixedDriverId],
  );

  const reviewTrip = useCallback(async (id: string, status: "aprovada" | "recusada", note: string | null = null) => {
    const reviewed = await reviewTripRecord(id, status, note);
    setTrips((current) => current.map((item) => (item.id === id ? reviewed : item)));
  }, []);

  const removeTrip = useCallback(async (id: string) => {
    // Os arquivos ficam no Storage: apaga antes, senão sobram sem dono depois da viagem.
    await deleteTripReceiptFiles(id).catch((filesError: unknown) => console.error(filesError));
    await deleteTrip(id);
    setTrips((current) => current.filter((trip) => trip.id !== id));
  }, []);

  /* Duplica a viagem com a data de hoje, para repetir rotas já feitas. */
  const duplicateTrip = useCallback(
    async (id: string) => {
      const original = records.find((trip) => trip.id === id);
      if (!original) return;

      setSaving(true);
      try {
        const created = await submit({
          loadDate: todayIsoDate(),
          unloadDate: null,
          vehiclePlate: original.vehiclePlate,
          driverId: original.driverId,
          origin: original.origin,
          destination: original.destination,
          distanceKm: original.distanceKm,
          freightValue: original.freightValue,
          dieselCost: original.dieselCost,
          tollCost: original.tollCost,
          depreciationCost: original.depreciationCost,
          commissionCost: original.commissionCost,
          additionalCost: original.additionalCost,
          axles: original.axles,
          expenses: original.expenses,
        });
        setTrips((current) => [created, ...current]);
        setSelectedPeriodKey("");
      } finally {
        setSaving(false);
      }
    },
    [records, submit],
  );

  const setClosingDay = useCallback((day: number) => {
    const next = Math.min(Math.max(Math.round(day), 1), 31);
    setClosingDayState(next);
    setSelectedPeriodKey("");
    try {
      window.localStorage.setItem(CLOSING_DAY_KEY, String(next));
    } catch {
      /* preferência apenas visual: segue em memória */
    }
  }, []);

  const plates = useMemo(() => {
    const values = trips.map((trip) => (trip.vehiclePlate ?? "").toUpperCase());
    const hasUnplated = values.some((value) => value === "");
    return [...(hasUnplated ? [""] : []), ...sortPlates(values.filter(Boolean))];
  }, [trips]);

  useEffect(() => {
    if (selectedPlate !== null && !plates.includes(selectedPlate)) setSelectedPlate(null);
  }, [plates, selectedPlate]);

  const driverOptions = useMemo(() => {
    const names = new Map<string, string>();
    for (const trip of trips) names.set(trip.driverId ?? "", trip.driverName ?? "Sem motorista");
    return [...names.entries()]
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => (a.id === "" ? 1 : b.id === "" ? -1 : a.name.localeCompare(b.name, "pt-BR")));
  }, [trips]);

  useEffect(() => {
    if (selectedDriver !== null && !driverOptions.some((option) => option.id === selectedDriver)) {
      setSelectedDriver(null);
    }
  }, [driverOptions, selectedDriver]);

  const visibleTrips = useMemo(
    () =>
      trips.filter(
        (trip) =>
          (selectedPlate === null || (trip.vehiclePlate ?? "").toUpperCase() === selectedPlate) &&
          (selectedDriver === null || (trip.driverId ?? "") === selectedDriver),
      ),
    [trips, selectedPlate, selectedDriver],
  );

  const { periods, currentPeriod } = useMemo(
    () => groupTripsByPeriod(visibleTrips, closingDay),
    [visibleTrips, closingDay],
  );

  const activeKey = useMemo(() => {
    if (selectedPeriodKey) return selectedPeriodKey;
    const currentSummary = periods.find((item) => item.period.key === currentPeriod.key);
    if (currentSummary && currentSummary.trips > 0) return currentPeriod.key;
    return periods.find((item) => item.trips > 0)?.period.key ?? currentPeriod.key;
  }, [selectedPeriodKey, periods, currentPeriod.key]);

  const customPeriod = useMemo(
    () => (customRange ? buildCustomPeriod(customRange.start, customRange.end) : null),
    [customRange],
  );

  const selectedPeriod = useMemo(
    () =>
      customPeriod
        ? summarizePeriod(customPeriod, tripsInRange(visibleTrips, customRange!.start, customRange!.end))
        : (periods.find((item) => item.period.key === activeKey) ??
          periods.find((item) => item.period.key === currentPeriod.key) ??
          null),
    [customPeriod, customRange, visibleTrips, periods, activeKey, currentPeriod.key],
  );

  const selectedTrips = useMemo(
    () =>
      customRange
        ? tripsInRange(visibleTrips, customRange.start, customRange.end)
        : selectedPeriod
          ? tripsForPeriod(visibleTrips, selectedPeriod.period, closingDay)
          : [],
    [customRange, visibleTrips, selectedPeriod, closingDay],
  );

  const allPeriodTrips = useMemo(
    () =>
      customRange
        ? tripsInRange(trips, customRange.start, customRange.end)
        : selectedPeriod
          ? tripsForPeriod(trips, selectedPeriod.period, closingDay)
          : [],
    [customRange, trips, selectedPeriod, closingDay],
  );

  /* Escolher um período de fechamento (na comparação) sai do período personalizado. */
  const selectClosingPeriod = useCallback((key: string) => {
    setCustomRange(null);
    setSelectedPeriodKey(key);
  }, []);

  const totals = useMemo(() => buildTotals(visibleTrips), [visibleTrips]);

  const selectPlate = useCallback((plate: string | null) => {
    setSelectedPlate(plate);
    setSelectedPeriodKey("");
  }, []);

  const selectDriver = useCallback((driverId: string | null) => {
    setSelectedDriver(driverId);
    setSelectedPeriodKey("");
  }, []);

  return {
    trips,
    reviewQueue,
    reviewTrip,
    fixedDriverId,
    loading,
    saving,
    error,
    refresh,
    saveTrip,
    editTrip,
    duplicateTrip,
    removeTrip,
    closingDay,
    setClosingDay,
    periods,
    currentPeriod,
    selectedPeriodKey: selectedPeriod?.period.key ?? activeKey,
    selectPeriod: selectClosingPeriod,
    customRange,
    setCustomRange,
    selectedPeriod,
    selectedTrips,
    allPeriodTrips,
    plates,
    selectedPlate,
    selectPlate,
    driverOptions,
    selectedDriver,
    selectDriver,
    totals,
  };
};
