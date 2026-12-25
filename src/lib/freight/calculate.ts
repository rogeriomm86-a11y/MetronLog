import { getCoefficient, type AnttCoefficient, type AnttOperation, type LoadTypeKey } from "./antt-tables";
import { round2 } from "./format";

export type TollMode = "auto" | "manual";

export type TollSettings = {
  /** Uma praça de pedágio a cada N km percorridos. */
  spacingKm: number;
  /** Tarifa média por eixo, por praça. */
  ratePerAxle: number;
};

export type QuoteInput = {
  distanceKm: number | null;
  returnEmpty: boolean;
  operation: AnttOperation;
  loadType: LoadTypeKey;
  axles: number;
  marginPct: number;
  taxPct: number;
  tollMode: TollMode;
  tollManual: number | null;
  toll: TollSettings;
  /** Entregas intermediárias do frete fracionado. */
  deliveryCount: number;
  surchargePerDelivery: number;
};

export type TollBreakdown = {
  value: number;
  auto: number;
  plazas: number;
  mode: TollMode;
};

export type QuoteResult = {
  ready: boolean;
  /** Distância considerada no coeficiente de deslocamento. */
  billingKm: number;
  coefficient: AnttCoefficient | null;
  unavailable: boolean;
  anttBase: number;
  toll: TollBreakdown;
  subtotal: number;
  marginValue: number;
  taxValue: number;
  /** Acréscimo fixo por entrega intermediária (frete fracionado). */
  deliverySurcharge: number;
  deliveryCount: number;
  /** Frete final cobrado do cliente: ANTT + pedágio + margem + imposto + acréscimos. */
  finalClient: number;
  /** Repasse ao motorista: apenas ANTT + pedágio. */
  driverValue: number;
  driverSharePct: number;
  /** Margem + impostos + acréscimos retidos na operação. */
  companyValue: number;
  companySharePct: number;
  finalPerKm: number;
  driverPerKm: number;
};

const EMPTY_RESULT: QuoteResult = {
  ready: false,
  billingKm: 0,
  coefficient: null,
  unavailable: false,
  anttBase: 0,
  toll: { value: 0, auto: 0, plazas: 0, mode: "auto" },
  subtotal: 0,
  marginValue: 0,
  taxValue: 0,
  deliverySurcharge: 0,
  deliveryCount: 0,
  finalClient: 0,
  driverValue: 0,
  driverSharePct: 0,
  companyValue: 0,
  companySharePct: 0,
  finalPerKm: 0,
  driverPerKm: 0,
};

/**
 * Regra do frete:
 *   base ANTT ........ (CCD x km) + CC  -> piso mínimo obrigatório
 *   subtotal ......... base ANTT + pedágio
 *   margem ........... subtotal x margem%
 *   imposto .......... (subtotal + margem) x imposto%
 *   acréscimos ....... entregas x valor por entrega (frete fracionado)
 *   frete cliente .... subtotal + margem + imposto + acréscimos
 *   frete motorista .. base ANTT + pedágio
 */
export const calculateQuote = (input: QuoteInput): QuoteResult => {
  const distance = input.distanceKm ?? 0;
  if (!distance || distance <= 0) {
    return { ...EMPTY_RESULT, billingKm: 0 };
  }

  const coefficient = getCoefficient(input.operation, input.loadType, input.axles);
  const effectiveKm = input.returnEmpty ? distance * 2 : distance;

  const anttBase = coefficient ? round2(coefficient.ccd * effectiveKm + coefficient.cc) : 0;

  const plazas = Math.max(1, Math.round(distance / Math.max(input.toll.spacingKm, 1)));
  const autoToll = round2(plazas * input.axles * input.toll.ratePerAxle);
  const tollValue =
    input.tollMode === "manual" && input.tollManual !== null ? round2(input.tollManual) : autoToll;

  const subtotal = round2(anttBase + tollValue);
  const marginValue = round2(subtotal * (input.marginPct / 100));
  const taxValue = round2((subtotal + marginValue) * (input.taxPct / 100));
  const deliveryCount = Math.max(0, input.deliveryCount ?? 0);
  const deliverySurcharge = round2(deliveryCount * (input.surchargePerDelivery ?? 0));
  const finalClient = round2(subtotal + marginValue + taxValue + deliverySurcharge);
  const driverValue = round2(anttBase + tollValue);
  const companyValue = round2(marginValue + taxValue + deliverySurcharge);

  return {
    ready: true,
    billingKm: distance,
    coefficient,
    unavailable: coefficient === null,
    anttBase,
    toll: { value: tollValue, auto: autoToll, plazas, mode: input.tollMode },
    subtotal,
    marginValue,
    taxValue,
    deliverySurcharge,
    deliveryCount,
    finalClient,
    driverValue,
    driverSharePct: finalClient > 0 ? (driverValue / finalClient) * 100 : 0,
    companyValue,
    companySharePct: finalClient > 0 ? (companyValue / finalClient) * 100 : 0,
    finalPerKm: distance > 0 ? finalClient / distance : 0,
    driverPerKm: distance > 0 ? driverValue / distance : 0,
  };
};
