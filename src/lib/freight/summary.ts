import { BRAND } from "@/lib/brand";
import {
  ANTT_SOURCE,
  getLoadTypeLabel,
  getOperationShort,
  type AnttOperation,
  type LoadTypeKey,
} from "./antt-tables";
import { formatBRL, formatKm, formatPercent } from "./format";
import type { QuoteResult } from "./calculate";

type SummaryInput = {
  client: string;
  routeLabels: string[];
  loadType: LoadTypeKey;
  implement: string;
  packaging: string;
  axles: number;
  marginPct: number;
  taxPct: number;
  operation: AnttOperation;
  returnEmpty: boolean;
  deliveryCount: number;
};

export const buildSummaryText = (data: SummaryInput, result: QuoteResult): string => {
  const lines = [
    `COTAÇÃO DE FRETE · ${BRAND.name}`,
    `Emitida em ${new Date().toLocaleString("pt-BR")}`,
    "",
    `Cliente: ${data.client || "-"}`,
    `Rota: ${data.routeLabels.length ? data.routeLabels.join(" -> ") : "-"}`,
    `Distância rodoviária: ${formatKm(result.billingKm)}${
      data.returnEmpty ? " (retorno vazio, km dobrado)" : ""
    }`,
  ];

  if (data.deliveryCount > 0) {
    lines.push(
      `Entregas intermediárias: ${data.deliveryCount} (${data.deliveryCount + 1} paradas no total)`,
    );
  }

  lines.push(
    "",
    `Tipo de carga: ${getLoadTypeLabel(data.loadType)}`,
    `Implemento: ${data.implement}`,
    `Eixos: ${data.axles}`,
    `Embalagem: ${data.packaging || "-"}`,
    `Tabela ANTT: ${getOperationShort(data.operation)}`,
    "",
    "--- COMPOSIÇÃO ---",
    `Base ANTT (piso mínimo): ${formatBRL(result.anttBase)}`,
    `Pedágio (${
      result.toll.mode === "manual"
        ? "valor informado"
        : `${result.toll.plazas} praças estimadas`
    }): ${formatBRL(result.toll.value)}`,
    `Subtotal: ${formatBRL(result.subtotal)}`,
    `Margem (${formatPercent(data.marginPct)}): ${formatBRL(result.marginValue)}`,
    `Impostos (${formatPercent(data.taxPct)}): ${formatBRL(result.taxValue)}`,
  );

  if (result.deliverySurcharge > 0) {
    lines.push(
      `Acréscimo de entregas (${result.deliveryCount} x ${formatBRL(
        result.deliverySurcharge / result.deliveryCount,
      )}): ${formatBRL(result.deliverySurcharge)}`,
    );
  }

  lines.push(
    "",
    `FRETE FINAL AO CLIENTE: ${formatBRL(result.finalClient)}`,
    `FRETE DO MOTORISTA (ANTT + pedágio): ${formatBRL(result.driverValue)}`,
    "",
    `Retido na operação: ${formatBRL(result.companyValue)}`,
    "",
    `Fonte: ${ANTT_SOURCE.resolution} - ${ANTT_SOURCE.update}`,
    BRAND.name,
  );

  return lines.join("\n");
};
