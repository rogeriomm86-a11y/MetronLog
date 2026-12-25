import { ANTT_AXLE_COLUMNS, type AxleCount } from "./antt-tables";

export { ANTT_AXLE_COLUMNS };
export type { AxleCount };

export const IMPLEMENTS = [
  "Baú",
  "Baú frigorífico",
  "Sider",
  "Graneleiro",
  "Caçamba basculante",
  "Prancha",
  "Prateleira / cegonha",
  "Tanque",
  "Porta-container",
  "Bitrem",
  "Rodotrem",
  "Semirreboque graneleiro",
  "Munck",
  "Veículo simples (toco/VUC)",
] as const;

export const PACKAGINGS = [
  "Carga a granel",
  "Big bag",
  "Pallet PBR",
  "Caixas de papelão",
  "Sacos / sacaria",
  "Fardos",
  "Tambores / bombonas",
  "Bobinas",
  "Amarrados",
  "Container",
  "Amarração líquida (IBC)",
  "Volumes soltos",
] as const;

export const OPERATION_PRESETS = [
  { key: "A", label: "Composição veicular (padrão)" },
  { key: "B", label: "Somente unidade de tração" },
  { key: "C", label: "Alto desempenho - composição" },
  { key: "D", label: "Alto desempenho - unidade de tração" },
] as const;

export const DEFAULT_MARGIN_PCT = 12;
export const DEFAULT_TAX_PCT = 12;
/** Acréscimo somado ao frete final para cada entrega intermediária. */
export const DEFAULT_DELIVERY_SURCHARGE = 1000;

/** Estimativa de pedágio: 1 praça a cada N km, com tarifa por eixo. */
export const TOLL_DEFAULTS = {
  spacingKm: 60,
  ratePerAxle: 12.5,
};
