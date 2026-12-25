import { useCallback, useEffect, useMemo, useState } from "react";

import { ANTT_AXLE_COLUMNS, ANTT_OPERATIONS, LOAD_TYPES, getLoadTypeLabel } from "@/lib/freight/antt-tables";
import type { AnttOperation, AxleCount, LoadTypeKey } from "@/lib/freight/antt-tables";
import {
  DEFAULT_DELIVERY_SURCHARGE,
  DEFAULT_MARGIN_PCT,
  DEFAULT_TAX_PCT,
  IMPLEMENTS,
  PACKAGINGS,
  TOLL_DEFAULTS,
} from "@/lib/freight/options";
import { calculateQuote, type QuoteResult, type TollMode } from "@/lib/freight/calculate";
import { buildSummaryText } from "@/lib/freight/summary";
import { buildClientMessage } from "@/lib/freight/client-message";
import { fetchRouteOptions, type Place, type RouteOptions } from "@/lib/freight/geo";

export type DistanceMode = "auto" | "manual";
export type DistanceSource = "osrm" | "estimado" | null;
export type DistanceOption = "menor" | "medio" | "maior";

export type FreightQuote = {
  client: string;
  setClient: (value: string) => void;
  /** WhatsApp do cliente (formatado: (19) 99999-9999). */
  clientPhone: string;
  setClientPhone: (value: string) => void;
  origin: Place | null;
  destination: Place | null;
  setOrigin: (place: Place | null) => void;
  setDestination: (place: Place | null) => void;
  /* Frete fracionado */
  fractional: boolean;
  setFractional: (value: boolean) => void;
  deliveries: (Place | null)[];
  setDelivery: (index: number, place: Place | null) => void;
  addDelivery: () => void;
  removeDelivery: (index: number) => void;
  deliveryCount: number;
  surchargePerDelivery: number;
  setSurchargePerDelivery: (value: number) => void;
  routeLabels: string[];
  /* Distância */
  distanceKm: number | null;
  distanceMode: DistanceMode;
  distanceLoading: boolean;
  distanceSource: DistanceSource;
  distanceError: string | null;
  routeOptions: RouteOptions | null;
  distanceOption: DistanceOption;
  setDistanceOption: (option: DistanceOption) => void;
  setDistanceKm: (value: number | null) => void;
  useAutoDistance: () => void;
  recalculateRoute: () => void;
  /* Carga e parâmetros */
  operation: AnttOperation;
  setOperation: (value: AnttOperation) => void;
  loadType: LoadTypeKey;
  setLoadType: (value: LoadTypeKey) => void;
  axles: number;
  setAxles: (value: number) => void;
  implement: string;
  setImplement: (value: string) => void;
  packaging: string;
  setPackaging: (value: string) => void;
  returnEmpty: boolean;
  setReturnEmpty: (value: boolean) => void;
  marginPct: number;
  setMarginPct: (value: number) => void;
  taxPct: number;
  setTaxPct: (value: number) => void;
  tollMode: TollMode;
  setTollMode: (value: TollMode) => void;
  tollManual: number | null;
  setTollManual: (value: number | null) => void;
  tollSpacing: number;
  setTollSpacing: (value: number) => void;
  tollRate: number;
  setTollRate: (value: number) => void;
  /* Resultados */
  result: QuoteResult;
  summaryText: string;
  clientMessage: string;
  reset: () => void;
};

export const useFreightQuote = (): FreightQuote => {
  const [client, setClient] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [origin, setOrigin] = useState<Place | null>(null);
  const [destination, setDestination] = useState<Place | null>(null);

  const [fractional, setFractionalState] = useState(false);
  const [deliveries, setDeliveries] = useState<(Place | null)[]>([]);
  const [surchargePerDelivery, setSurchargePerDelivery] = useState(DEFAULT_DELIVERY_SURCHARGE);

  const [distanceKm, setDistanceKmState] = useState<number | null>(null);
  const [distanceMode, setDistanceMode] = useState<DistanceMode>("auto");
  const [distanceLoading, setDistanceLoading] = useState(false);
  const [distanceSource, setDistanceSource] = useState<DistanceSource>(null);
  const [distanceError, setDistanceError] = useState<string | null>(null);
  const [routeOptions, setRouteOptions] = useState<RouteOptions | null>(null);
  const [distanceOption, setDistanceOptionState] = useState<DistanceOption>("medio");
  const [routeNonce, setRouteNonce] = useState(0);

  const [operation, setOperation] = useState<AnttOperation>("A");
  const [loadType, setLoadType] = useState<LoadTypeKey>("carga_geral");
  const [axles, setAxles] = useState<number>(6);
  const [implement, setImplement] = useState<string>(IMPLEMENTS[0]);
  const [packaging, setPackaging] = useState<string>("");
  const [returnEmpty, setReturnEmpty] = useState(false);

  const [marginPct, setMarginPct] = useState(DEFAULT_MARGIN_PCT);
  const [taxPct, setTaxPct] = useState(DEFAULT_TAX_PCT);

  const [tollMode, setTollMode] = useState<TollMode>("auto");
  const [tollManual, setTollManual] = useState<number | null>(null);
  const [tollSpacing, setTollSpacing] = useState(TOLL_DEFAULTS.spacingKm);
  const [tollRate, setTollRate] = useState(TOLL_DEFAULTS.ratePerAxle);

  /* Paradas preenchidas, na ordem da rota: origem -> entregas -> destino final. */
  const routePlaces = useMemo<Place[]>(() => {
    const stops = fractional
      ? deliveries.filter((place): place is Place => place !== null)
      : [];
    return [origin, ...stops, destination].filter((place): place is Place => place !== null);
  }, [origin, destination, deliveries, fractional]);

  const deliveryCount = fractional
    ? deliveries.filter((place) => place !== null).length
    : 0;

  const routeLabels = useMemo(() => routePlaces.map((place) => place.label), [routePlaces]);

  /* Distância rodoviária automática sempre que a rota estiver definida. */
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
        setDistanceError("Não foi possível calcular a rota agora. Informe o KM manualmente.");
      })
      .finally(() => {
        if (active) setDistanceLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [routePlaces, routeNonce]);

  /* Aplica a opção escolhida (menor, média ou maior) sobre a distância. */
  useEffect(() => {
    if (distanceMode !== "auto" || !routeOptions) return;
    setDistanceKmState(routeOptions[distanceOption]);
  }, [routeOptions, distanceOption, distanceMode]);

  const setOriginPlace = useCallback((place: Place | null) => {
    setOrigin(place);
    setDistanceMode("auto");
    setTollManual(null);
  }, []);

  const setDestinationPlace = useCallback((place: Place | null) => {
    setDestination(place);
    setDistanceMode("auto");
    setTollManual(null);
  }, []);

  const setDelivery = useCallback((index: number, place: Place | null) => {
    setDeliveries((current) => current.map((item, itemIndex) => (itemIndex === index ? place : item)));
    setDistanceMode("auto");
    setTollManual(null);
  }, []);

  const addDelivery = useCallback(() => {
    setDeliveries((current) => [...current, null]);
  }, []);

  const removeDelivery = useCallback((index: number) => {
    setDeliveries((current) => current.filter((_, itemIndex) => itemIndex !== index));
    setDistanceMode("auto");
    setTollManual(null);
  }, []);

  const setFractional = useCallback((value: boolean) => {
    setFractionalState(value);
    if (value) {
      setDeliveries((current) => (current.length > 0 ? current : [null]));
    }
  }, []);

  const setDistanceKm = useCallback((value: number | null) => {
    setDistanceKmState(value);
    setDistanceMode("manual");
    setTollManual(null);
  }, []);

  const setDistanceOption = useCallback((option: DistanceOption) => {
    setDistanceOptionState(option);
    setDistanceMode("auto");
    setTollManual(null);
  }, []);

  /* Ao trocar o tipo de carga, sugere a embalagem coerente. */
  const handleLoadTypeChange = useCallback((value: LoadTypeKey) => {
    setLoadType(value);
    if (value === "granel_solido" || value === "granel_liquido" || value === "granel_pressurizada") {
      setPackaging("Carga a granel");
    } else if (value === "conteinerizada" || value === "perigosa_conteinerizada") {
      setPackaging("Container");
    }
  }, []);

  const useAutoDistance = useCallback(() => {
    setDistanceMode("auto");
  }, []);

  const recalculateRoute = useCallback(() => {
    setDistanceMode("auto");
    setRouteNonce((value) => value + 1);
  }, []);

  const result = useMemo<QuoteResult>(
    () =>
      calculateQuote({
        distanceKm,
        returnEmpty,
        operation,
        loadType,
        axles,
        marginPct: Number.isFinite(marginPct) ? marginPct : 0,
        taxPct: Number.isFinite(taxPct) ? taxPct : 0,
        tollMode,
        tollManual,
        toll: { spacingKm: tollSpacing, ratePerAxle: tollRate },
        deliveryCount,
        surchargePerDelivery,
      }),
    [
      distanceKm,
      returnEmpty,
      operation,
      loadType,
      axles,
      marginPct,
      taxPct,
      tollMode,
      tollManual,
      tollSpacing,
      tollRate,
      deliveryCount,
      surchargePerDelivery,
    ],
  );

  const summaryText = useMemo(
    () =>
      buildSummaryText(
        {
          client,
          routeLabels,
          loadType,
          implement,
          packaging,
          axles,
          marginPct,
          taxPct,
          operation,
          returnEmpty,
          deliveryCount,
        },
        result,
      ),
    [
      client,
      routeLabels,
      loadType,
      implement,
      packaging,
      axles,
      marginPct,
      taxPct,
      operation,
      returnEmpty,
      deliveryCount,
      result,
    ],
  );

  const clientMessage = useMemo(
    () =>
      buildClientMessage({
        client,
        routeLabels,
        axles,
        implement,
        deliveryCount,
        finalClient: result.finalClient,
      }),
    [client, routeLabels, axles, implement, deliveryCount, result.finalClient],
  );

  const reset = useCallback(() => {
    setClient("");
    setClientPhone("");
    setOrigin(null);
    setDestination(null);
    setFractionalState(false);
    setDeliveries([]);
    setDistanceKmState(null);
    setDistanceSource(null);
    setDistanceError(null);
    setDistanceMode("auto");
    setTollManual(null);
    setTollMode("auto");
    setReturnEmpty(false);
  }, []);

  return {
    client,
    setClient,
    clientPhone,
    setClientPhone,
    origin,
    destination,
    setOrigin: setOriginPlace,
    setDestination: setDestinationPlace,
    fractional,
    setFractional,
    deliveries,
    setDelivery,
    addDelivery,
    removeDelivery,
    deliveryCount,
    surchargePerDelivery,
    setSurchargePerDelivery,
    routeLabels,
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
    operation,
    setOperation,
    loadType,
    setLoadType: handleLoadTypeChange,
    axles,
    setAxles,
    implement,
    setImplement,
    packaging,
    setPackaging,
    returnEmpty,
    setReturnEmpty,
    marginPct,
    setMarginPct,
    taxPct,
    setTaxPct,
    tollMode,
    setTollMode,
    tollManual,
    setTollManual,
    tollSpacing,
    setTollSpacing,
    tollRate,
    setTollRate,
    result,
    summaryText,
    clientMessage,
    reset,
  };
};

export { ANTT_AXLE_COLUMNS, ANTT_OPERATIONS, LOAD_TYPES, getLoadTypeLabel };
export type { AxleCount };
