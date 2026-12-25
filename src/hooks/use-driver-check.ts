import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useAuth } from "@/components/auth/auth-provider";

import {
  calculateDriver,
  type DriverExpense,
  type DriverResult,
  type DriverTollMode,
} from "@/lib/driver/calculate";
import { fetchRouteOptions, type Place, type RouteOptions } from "@/lib/freight/geo";
import { loadDriverSettings, saveDriverSettings } from "@/lib/driver/settings";
import { TOLL_DEFAULTS } from "@/lib/freight/options";

export type DriverDistanceMode = "auto" | "manual";
export type DriverDistanceSource = "osrm" | "estimado" | null;
export type DriverDistanceOption = "menor" | "medio" | "maior";

export const DRIVER_DEFAULTS = {
  dieselPrice: 6.2,
  kmPerLiter: 3.2,
  commissionPct: 10,
  depreciationPerKm: 0.32,
  axles: 6,
};

export type DriverCheck = {
  origin: Place | null;
  destination: Place | null;
  setOrigin: (place: Place | null) => void;
  setDestination: (place: Place | null) => void;
  distanceKm: number | null;
  distanceMode: DriverDistanceMode;
  distanceLoading: boolean;
  distanceSource: DriverDistanceSource;
  distanceError: string | null;
  routeOptions: RouteOptions | null;
  distanceOption: DriverDistanceOption;
  setDistanceOption: (option: DriverDistanceOption) => void;
  setDistanceKm: (value: number | null) => void;
  useAutoDistance: () => void;
  recalculateRoute: () => void;
  axles: number;
  setAxles: (value: number) => void;
  freightValue: number | null;
  setFreightValue: (value: number | null) => void;
  dieselPrice: number;
  setDieselPrice: (value: number) => void;
  kmPerLiter: number;
  setKmPerLiter: (value: number) => void;
  commissionPct: number;
  setCommissionPct: (value: number) => void;
  depreciationPerKm: number;
  setDepreciationPerKm: (value: number) => void;
  /** Trecho vazio percorrido para buscar a carga. */
  emptyKm: number;
  setEmptyKm: (value: number) => void;
  emptyToll: number;
  setEmptyToll: (value: number) => void;
  returnKm: number;
  setReturnKm: (value: number) => void;
  returnToll: number;
  setReturnToll: (value: number) => void;
  tollMode: DriverTollMode;
  tollManual: number | null;
  tollValue: number;
  tollRate: number;
  setTollManual: (value: number | null) => void;
  useAutoToll: () => void;
  expenses: DriverExpense[];
  addExpense: () => void;
  updateExpense: (id: string, patch: Partial<Omit<DriverExpense, "id">>) => void;
  removeExpense: (id: string) => void;
  result: DriverResult;
  reset: () => void;
};

let expenseSequence = 0;
const createExpense = (): DriverExpense => {
  expenseSequence += 1;
  return {
    id: `despesa-${Date.now()}-${expenseSequence}`,
    description: "",
    category: "caminhao",
    value: 0,
  };
};

export const useDriverCheck = (): DriverCheck => {
  const { session } = useAuth();
  const userId = session?.user?.id ?? null;
  const hydratedRef = useRef(false);

  const [origin, setOrigin] = useState<Place | null>(null);
  const [destination, setDestination] = useState<Place | null>(null);

  const [distanceKm, setDistanceKmState] = useState<number | null>(null);
  const [distanceMode, setDistanceMode] = useState<DriverDistanceMode>("auto");
  const [distanceLoading, setDistanceLoading] = useState(false);
  const [distanceSource, setDistanceSource] = useState<DriverDistanceSource>(null);
  const [distanceError, setDistanceError] = useState<string | null>(null);
  const [routeNonce, setRouteNonce] = useState(0);

  const [axles, setAxles] = useState(DRIVER_DEFAULTS.axles);
  const [freightValue, setFreightValue] = useState<number | null>(null);
  const [dieselPrice, setDieselPrice] = useState(DRIVER_DEFAULTS.dieselPrice);
  const [kmPerLiter, setKmPerLiter] = useState(DRIVER_DEFAULTS.kmPerLiter);
  const [commissionPct, setCommissionPct] = useState(DRIVER_DEFAULTS.commissionPct);
  const [depreciationPerKm, setDepreciationPerKm] = useState(DRIVER_DEFAULTS.depreciationPerKm);

  const [tollMode, setTollMode] = useState<DriverTollMode>("auto");
  const [tollManual, setTollManual] = useState<number | null>(null);

  const [routeOptions, setRouteOptions] = useState<RouteOptions | null>(null);
  const [distanceOption, setDistanceOptionState] = useState<DriverDistanceOption>("medio");
  const [emptyKm, setEmptyKmState] = useState(0);
  const [emptyToll, setEmptyTollState] = useState(0);
  const [returnKm, setReturnKmState] = useState(0);
  const [returnToll, setReturnTollState] = useState(0);

  const [expenses, setExpenses] = useState<DriverExpense[]>([]);

  /* Rota de duas pontas, mesma lógica da cotação. */
  const routePlaces = useMemo<Place[]>(
    () => [origin, destination].filter((place): place is Place => place !== null),
    [origin, destination],
  );

  useEffect(() => {
    if (routePlaces.length < 2) {
      setRouteOptions(null);
      setDistanceSource(null);
      setDistanceError(null);
      setDistanceLoading(false);
      return;
    }

    const controller = new AbortController();
    let active = true;
    setDistanceLoading(true);
    setDistanceError(null);

    fetchRouteOptions(routePlaces, controller.signal)
      .then((route) => {
        if (!active) return;
        setRouteOptions(route.options);
        setDistanceSource(route.source);
      })
      .catch((error: unknown) => {
        if (!active || (error as Error)?.name === "AbortError") return;
        setDistanceError("Não foi possível calcular a rota. Informe o KM manualmente.");
      })
      .finally(() => {
        if (active) setDistanceLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [routePlaces, routeNonce]);

  useEffect(() => {
    if (distanceMode !== "auto" || !routeOptions) return;
    setDistanceKmState(routeOptions[distanceOption]);
  }, [routeOptions, distanceOption, distanceMode]);

  const setOriginPlace = useCallback((place: Place | null) => {
    setOrigin(place);
    setDistanceMode("auto");
    setTollMode("auto");
    setTollManual(null);
  }, []);

  const setDestinationPlace = useCallback((place: Place | null) => {
    setDestination(place);
    setDistanceMode("auto");
    setTollMode("auto");
    setTollManual(null);
  }, []);

  const setDistanceKm = useCallback((value: number | null) => {
    setDistanceKmState(value);
    setDistanceMode("manual");
    setTollMode("auto");
    setTollManual(null);
  }, []);

  const setDistanceOption = useCallback((option: DriverDistanceOption) => {
    setDistanceOptionState(option);
    setDistanceMode("auto");
    setTollMode("auto");
    setTollManual(null);
  }, []);

  const useAutoDistance = useCallback(() => {
    setDistanceMode("auto");
  }, []);

  const setEmptyKm = useCallback((value: number) => {
    setEmptyKmState(Math.max(Number.isFinite(value) ? value : 0, 0));
  }, []);

  const setEmptyToll = useCallback((value: number) => {
    setEmptyTollState(Math.max(Number.isFinite(value) ? value : 0, 0));
  }, []);

  const setReturnKm = useCallback((value: number) => {
    setReturnKmState(Math.max(Number.isFinite(value) ? value : 0, 0));
  }, []);

  const setReturnToll = useCallback((value: number) => {
    setReturnTollState(Math.max(Number.isFinite(value) ? value : 0, 0));
  }, []);

  /* Configurações do caminhão salvas na conta. */
  useEffect(() => {
    if (!userId) return;
    let active = true;

    void (async () => {
      const settings = await loadDriverSettings(userId);
      if (!active) return;
      if (settings) {
        setDieselPrice(settings.dieselPrice);
        setKmPerLiter(settings.kmPerLiter);
        setAxles(settings.axles);
        setDepreciationPerKm(settings.depreciationPerKm);
      }
      hydratedRef.current = true;
    })();

    return () => {
      active = false;
    };
  }, [userId]);

  useEffect(() => {
    if (!userId || !hydratedRef.current) return;

    const timer = window.setTimeout(() => {
      void saveDriverSettings(userId, { dieselPrice, kmPerLiter, axles, depreciationPerKm }).catch(
        (error) => console.error("driver settings save failed", error),
      );
    }, 900);

    return () => window.clearTimeout(timer);
  }, [userId, dieselPrice, kmPerLiter, axles, depreciationPerKm]);

  const recalculateRoute = useCallback(() => {
    setDistanceMode("auto");
    setRouteNonce((value) => value + 1);
  }, []);

  const useAutoToll = useCallback(() => {
    setTollMode("auto");
    setTollManual(null);
  }, []);

  const setToll = useCallback((value: number | null) => {
    setTollMode("manual");
    setTollManual(value);
  }, []);

  const addExpense = useCallback(() => {
    setExpenses((current) => [...current, createExpense()]);
  }, []);

  const updateExpense = useCallback(
    (id: string, patch: Partial<Omit<DriverExpense, "id">>) => {
      setExpenses((current) =>
        current.map((expense) => (expense.id === id ? { ...expense, ...patch } : expense)),
      );
    },
    [],
  );

  const removeExpense = useCallback((id: string) => {
    setExpenses((current) => current.filter((expense) => expense.id !== id));
  }, []);

  const result = useMemo<DriverResult>(
    () =>
      calculateDriver({
        distanceKm,
        freightValue,
        dieselPrice,
        kmPerLiter,
        commissionPct,
        depreciationPerKm,
        tollMode,
        tollManual,
        tollSpacingKm: TOLL_DEFAULTS.spacingKm,
        tollRatePerAxle: TOLL_DEFAULTS.ratePerAxle,
        axles,
        emptyKm,
        emptyToll,
        returnKm,
        returnToll,
        expenses,
      }),
    [
      distanceKm,
      freightValue,
      dieselPrice,
      kmPerLiter,
      commissionPct,
      depreciationPerKm,
      tollMode,
      tollManual,
      axles,
      emptyKm,
      emptyToll,
      returnKm,
      returnToll,
      expenses,
    ],
  );

  const tollValue = tollMode === "manual" && tollManual !== null ? tollManual : result.tollAuto;

  const reset = useCallback(() => {
    setOrigin(null);
    setDestination(null);
    setDistanceKmState(null);
    setDistanceMode("auto");
    setDistanceSource(null);
    setDistanceError(null);
    setFreightValue(null);
    setDieselPrice(DRIVER_DEFAULTS.dieselPrice);
    setKmPerLiter(DRIVER_DEFAULTS.kmPerLiter);
    setCommissionPct(DRIVER_DEFAULTS.commissionPct);
    setDepreciationPerKm(DRIVER_DEFAULTS.depreciationPerKm);
    setTollMode("auto");
    setTollManual(null);
    setEmptyKmState(0);
    setEmptyTollState(0);
    setReturnKmState(0);
    setReturnTollState(0);
    setExpenses([]);
  }, []);

  return {
    origin,
    destination,
    setOrigin: setOriginPlace,
    setDestination: setDestinationPlace,
    distanceKm,
    distanceMode,
    distanceLoading,
    distanceSource,
    distanceError,
    routeOptions,
    distanceOption,
    setDistanceOption,
    setDistanceKm,
    useAutoDistance,
    recalculateRoute,
    axles,
    setAxles,
    freightValue,
    setFreightValue,
    dieselPrice,
    setDieselPrice,
    kmPerLiter,
    setKmPerLiter,
    commissionPct,
    setCommissionPct,
    depreciationPerKm,
    setDepreciationPerKm,
    emptyKm,
    setEmptyKm,
    emptyToll,
    setEmptyToll,
    returnKm,
    setReturnKm,
    returnToll,
    setReturnToll,
    tollMode,
    tollManual,
    tollValue,
    tollRate: TOLL_DEFAULTS.ratePerAxle,
    setTollManual: setToll,
    useAutoToll,
    expenses,
    addExpense,
    updateExpense,
    removeExpense,
    result,
    reset,
  };
};
