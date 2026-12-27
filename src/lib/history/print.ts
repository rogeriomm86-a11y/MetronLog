import { formatBRL, formatDecimal, formatKm, formatPercent } from "@/lib/freight/format";
import { formatTripDate, type PeriodSummary } from "./periods";
import { plateLabel, sortPlates } from "./plate";
import { getCategoryLabel } from "@/lib/driver/categories";
import type { TripRecord } from "./trips";

export type PrintMode = "resumo" | "detalhado";

type TotalsLike = {
  trips: number;
  revenue: number;
  cost: number;
  profit: number;
  marginPct: number;
};

export type PrintPayload = {
  mode: PrintMode;
  periodLabel: string;
  closingDay: number;
  periods: PeriodSummary[];
  /** Todas as viagens do período selecionado. */
  trips: TripRecord[];
  /** Placas selecionadas; vazio significa todos os veículos. */
  plates: string[];
  allTime: TotalsLike;
  /** Motorista filtrado, se houver ("Sem motorista" para as viagens sem). */
  driverLabel?: string | null;
};

type RecordsSummary = {
  trips: number;
  km: number;
  revenue: number;
  cost: number;
  profit: number;
  marginPct: number;
};

const escapeHtml = (value: string): string =>
  value.replace(/[&<>"']/g, (char) => {
    switch (char) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      default:
        return "&#39;";
    }
  });

const summarize = (records: TripRecord[]): RecordsSummary => {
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

const byLoadDate = (a: TripRecord, b: TripRecord): number => a.loadDate.localeCompare(b.loadDate);

const PRINT_CSS = `
  @page { size: A4 portrait; margin: 13mm 11mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    font-size: 11px;
    line-height: 1.45;
    color: #10191d;
    background: #ffffff;
  }
  header { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; border-bottom: 2px solid #1e4f6b; padding-bottom: 8px; }
  .brand-lockup { display: flex; align-items: center; gap: 10px; }
  .brand { font-size: 17px; font-weight: 700; letter-spacing: -0.3px; color: #1e4f6b; }
  .brand em { font-style: normal; color: #a8630a; }
  .doc-title { font-size: 12px; font-weight: 600; color: #10191d; margin-top: 2px; }
  .meta { font-size: 9px; color: #5a6a72; text-align: right; line-height: 1.6; }
  .meta strong { color: #10191d; }
  h2 { font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.7px; color: #1e4f6b; margin: 16px 0 6px; padding-bottom: 3px; border-bottom: 1px solid #d8e0e4; }
  .kpis { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
  .kpi { border: 1px solid #d8e0e4; border-radius: 5px; padding: 6px 8px; }
  .kpi span { display: block; font-size: 8px; text-transform: uppercase; letter-spacing: 0.5px; color: #5a6a72; }
  .kpi strong { display: block; font-size: 12px; margin-top: 2px; }
  table { width: 100%; border-collapse: collapse; font-size: 9px; }
  th, td { border: 1px solid #d8e0e4; padding: 4px 5px; vertical-align: top; }
  th { background: #eef3f5; font-size: 7.8px; text-transform: uppercase; letter-spacing: 0.4px; color: #33474f; text-align: left; }
  .num { text-align: right; white-space: nowrap; }
  tfoot td { background: #f7f9fa; font-weight: 700; }
  tr { break-inside: avoid; }
  .muted { color: #5a6a72; }
  .vehicle-block { margin-top: 14px; }
  .vehicle-block + .vehicle-block { break-before: page; }
  .vehicle-title {
    display: flex;
    justify-content: space-between;
    gap: 10px;
    font-size: 11px;
    font-weight: 700;
    color: #1e4f6b;
    background: #eef3f5;
    border-left: 3px solid #1e4f6b;
    border-radius: 3px;
    padding: 5px 8px;
    margin: 0 0 6px;
  }
  .vehicle-title span { font-weight: 600; color: #33474f; font-size: 9.5px; }
  .subtitle { font-size: 9px; text-transform: uppercase; letter-spacing: 0.5px; color: #5a6a72; margin: 10px 0 4px; }
  .total { margin-top: 14px; border: 1px solid #1e4f6b; border-radius: 5px; padding: 8px 10px; display: flex; justify-content: space-between; gap: 12px; font-size: 10px; }
  .total strong { font-size: 13px; color: #1e4f6b; }
  footer { margin-top: 14px; border-top: 1px solid #d8e0e4; padding-top: 6px; font-size: 8px; color: #5a6a72; }
  .empty { font-size: 9.5px; color: #5a6a72; padding: 6px 0; }
`;

const MARK_SVG = `<svg viewBox="0 0 400 400" width="36" height="36" aria-hidden="true" style="display:block;flex:0 0 auto">
  <defs><linearGradient id="ml-route" x1="76" y1="300" x2="318" y2="102" gradientUnits="userSpaceOnUse"><stop stop-color="#20C4D2"/><stop offset="1" stop-color="#F5A623"/></linearGradient></defs>
  <g stroke="url(#ml-route)" stroke-width="22" stroke-linecap="round" stroke-linejoin="round">
    <path d="M76 300V132c0-14 17-21 27-10l97 101 96-101c11-11 28-4 28 10v168"/>
    <path d="M76 300h88c24 0 36-16 36-39v-38"/>
  </g>
  <circle cx="200" cy="223" r="13" fill="#F5A623"/><circle cx="76" cy="300" r="12" fill="#20C4D2"/>
</svg>`;

const kpi = (label: string, value: string): string =>
  `<div class="kpi"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>`;

const vehicleLabel = (plate: string): string =>
  plate === "SEM PLACA" ? "Sem placa" : `Veículo ${plate}`;

const tripsTable = (trips: TripRecord[]): string => {
  const rows = trips
    .map(
      (trip) => `<tr>
        <td>${escapeHtml(formatTripDate(trip.loadDate))}</td>
        <td>${trip.unloadDate ? escapeHtml(formatTripDate(trip.unloadDate)) : '<span class="muted">-</span>'}</td>
        <td>${escapeHtml(trip.origin)} &rarr; ${escapeHtml(trip.destination)}${trip.driverName ? `<br /><span class="muted">Motorista: ${escapeHtml(trip.driverName)}</span>` : ""}</td>
        <td class="num">${escapeHtml(formatKm(trip.distanceKm))}</td>
        <td class="num">${escapeHtml(formatBRL(trip.freightValue))}</td>
        <td class="num">${escapeHtml(formatBRL(trip.totalCost))}</td>
        <td class="num">${escapeHtml(formatBRL(trip.netProfit))}</td>
        <td class="num">${escapeHtml(formatPercent(trip.marginPct))}</td>
      </tr>`,
    )
    .join("");

  const totals = summarize(trips);

  return `<table>
    <thead>
      <tr>
        <th>Carregamento</th>
        <th>Descarga</th>
        <th>Rota</th>
        <th class="num">KM</th>
        <th class="num">Frete</th>
        <th class="num">Custos</th>
        <th class="num">Sobra</th>
        <th class="num">Margem</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
    <tfoot>
      <tr>
        <td colspan="3">Total</td>
        <td class="num">${escapeHtml(formatKm(totals.km))}</td>
        <td class="num">${escapeHtml(formatBRL(totals.revenue))}</td>
        <td class="num">${escapeHtml(formatBRL(totals.cost))}</td>
        <td class="num">${escapeHtml(formatBRL(totals.profit))}</td>
        <td class="num">${escapeHtml(formatPercent(totals.marginPct))}</td>
      </tr>
    </tfoot>
  </table>`;
};

const costsTable = (trips: TripRecord[]): string => {
  const rows = trips
    .map(
      (trip) => `<tr>
        <td>${escapeHtml(formatTripDate(trip.loadDate))}</td>
        <td class="num">${escapeHtml(formatBRL(trip.dieselCost))}</td>
        <td class="num">${escapeHtml(formatBRL(trip.tollCost))}</td>
        <td class="num">${escapeHtml(formatBRL(trip.depreciationCost))}</td>
        <td class="num">${escapeHtml(formatBRL(trip.commissionCost))}</td>
        <td class="num">${escapeHtml(formatBRL(trip.additionalCost))}</td>
        <td class="num">${escapeHtml(formatBRL(trip.totalCost))}</td>
      </tr>`,
    )
    .join("");

  const totals = trips.reduce(
    (acc, trip) => ({
      diesel: acc.diesel + trip.dieselCost,
      toll: acc.toll + trip.tollCost,
      depreciation: acc.depreciation + trip.depreciationCost,
      commission: acc.commission + trip.commissionCost,
      additional: acc.additional + trip.additionalCost,
      total: acc.total + trip.totalCost,
    }),
    { diesel: 0, toll: 0, depreciation: 0, commission: 0, additional: 0, total: 0 },
  );

  return `<table>
    <thead>
      <tr>
        <th>Carregamento</th>
        <th class="num">Diesel</th>
        <th class="num">Ped&aacute;gio</th>
        <th class="num">Deprecia&ccedil;&atilde;o</th>
        <th class="num">Comiss&atilde;o</th>
        <th class="num">Extras</th>
        <th class="num">Total</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
    <tfoot>
      <tr>
        <td>Total</td>
        <td class="num">${escapeHtml(formatBRL(totals.diesel))}</td>
        <td class="num">${escapeHtml(formatBRL(totals.toll))}</td>
        <td class="num">${escapeHtml(formatBRL(totals.depreciation))}</td>
        <td class="num">${escapeHtml(formatBRL(totals.commission))}</td>
        <td class="num">${escapeHtml(formatBRL(totals.additional))}</td>
        <td class="num">${escapeHtml(formatBRL(totals.total))}</td>
      </tr>
    </tfoot>
  </table>`;
};

const extrasTable = (trips: TripRecord[]): string | null => {
  const rows: string[] = [];
  for (const trip of trips) {
    for (const expense of trip.expenses) {
      if (!expense.value) continue;
      rows.push(`<tr>
        <td>${escapeHtml(formatTripDate(trip.loadDate))}</td>
        <td>${escapeHtml(trip.origin)} &rarr; ${escapeHtml(trip.destination)}</td>
        <td>${escapeHtml(getCategoryLabel(expense.category))}</td>
        <td>${escapeHtml(expense.description || "-")}</td>
        <td class="num">${escapeHtml(formatBRL(expense.value))}</td>
      </tr>`);
    }
  }

  if (rows.length === 0) return null;

  const total = trips.reduce((acc, trip) => acc + trip.additionalCost, 0);

  return `<table>
    <thead>
      <tr>
        <th>Carregamento</th>
        <th>Rota</th>
        <th>Categoria</th>
        <th>Descri&ccedil;&atilde;o</th>
        <th class="num">Valor</th>
      </tr>
    </thead>
    <tbody>${rows.join("")}</tbody>
    <tfoot>
      <tr>
        <td colspan="4">Total de despesas extras</td>
        <td class="num">${escapeHtml(formatBRL(total))}</td>
      </tr>
    </tfoot>
  </table>`;
};

const vehiclesSummaryTable = (
  groups: { plate: string; summary: RecordsSummary }[],
  totals: RecordsSummary,
): string => {
  const rows = groups
    .map(
      (group) => `<tr>
        <td>${escapeHtml(vehicleLabel(group.plate))}</td>
        <td class="num">${group.summary.trips}</td>
        <td class="num">${escapeHtml(formatKm(group.summary.km))}</td>
        <td class="num">${escapeHtml(formatBRL(group.summary.revenue))}</td>
        <td class="num">${escapeHtml(formatBRL(group.summary.cost))}</td>
        <td class="num">${escapeHtml(formatBRL(group.summary.profit))}</td>
        <td class="num">${escapeHtml(formatPercent(group.summary.marginPct))}</td>
      </tr>`,
    )
    .join("");

  return `<table>
    <thead>
      <tr>
        <th>Ve&iacute;culo</th>
        <th class="num">Viagens</th>
        <th class="num">KM</th>
        <th class="num">Receita</th>
        <th class="num">Custos</th>
        <th class="num">Sobra</th>
        <th class="num">Margem</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
    <tfoot>
      <tr>
        <td>Total do relat&oacute;rio</td>
        <td class="num">${totals.trips}</td>
        <td class="num">${escapeHtml(formatKm(totals.km))}</td>
        <td class="num">${escapeHtml(formatBRL(totals.revenue))}</td>
        <td class="num">${escapeHtml(formatBRL(totals.cost))}</td>
        <td class="num">${escapeHtml(formatBRL(totals.profit))}</td>
        <td class="num">${escapeHtml(formatPercent(totals.marginPct))}</td>
      </tr>
    </tfoot>
  </table>`;
};

const comparisonTable = (periods: PeriodSummary[]): string => {
  const rows = periods
    .map(
      (item) => `<tr>
        <td>${escapeHtml(item.period.label)}</td>
        <td class="num">${item.trips}</td>
        <td class="num">${escapeHtml(formatKm(item.km))}</td>
        <td class="num">${escapeHtml(formatBRL(item.revenue))}</td>
        <td class="num">${escapeHtml(formatBRL(item.cost))}</td>
        <td class="num">${escapeHtml(formatBRL(item.profit))}</td>
        <td class="num">${escapeHtml(formatPercent(item.marginPct))}</td>
      </tr>`,
    )
    .join("");

  return `<table>
    <thead>
      <tr>
        <th>Per&iacute;odo</th>
        <th class="num">Viagens</th>
        <th class="num">KM</th>
        <th class="num">Receita</th>
        <th class="num">Custos</th>
        <th class="num">Sobra</th>
        <th class="num">Margem</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>`;
};

export const buildHistoryPrintHtml = (payload: PrintPayload): string => {
  const { mode, periods, trips, plates, allTime, closingDay, periodLabel, driverLabel } = payload;
  const detailed = mode === "detalhado";
  const issuedAt = new Date().toLocaleString("pt-BR");

  const selected = new Set(plates.map((plate) => plate.toUpperCase()));
  const scopedTrips =
    selected.size === 0
      ? trips
      : trips.filter((trip) => selected.has((trip.vehiclePlate ?? "").toUpperCase()));

  const grouped = new Map<string, TripRecord[]>();
  for (const trip of scopedTrips) {
    const key = (trip.vehiclePlate ?? "").toUpperCase() || "SEM PLACA";
    grouped.set(key, [...(grouped.get(key) ?? []), trip]);
  }

  const groups = sortPlates([...grouped.keys()]).map((plate) => {
    const records = (grouped.get(plate) ?? []).sort(byLoadDate);
    return { plate, records, summary: summarize(records) };
  });

  const totals = summarize(scopedTrips);

  const scopeLabel =
    selected.size === 0
      ? "Todos os veículos"
      : selected.size === 1
        ? vehicleLabel(plateLabel([...selected][0]))
        : `${selected.size} veículos selecionados`;

  const vehicleSections = groups
    .map((group) => {
      const extras = extrasTable(group.records);
      return `<div class="vehicle-block">
        <div class="vehicle-title">
          ${escapeHtml(vehicleLabel(group.plate))}
          <span>${group.summary.trips} viagem(ns) &middot; ${escapeHtml(formatKm(group.summary.km))} &middot; sobra ${escapeHtml(formatBRL(group.summary.profit))}</span>
        </div>
        ${tripsTable(group.records)}
        <p class="subtitle">Composi&ccedil;&atilde;o dos custos</p>
        ${costsTable(group.records)}
        ${extras ? `<p class="subtitle">Despesas extras</p>${extras}` : ""}
      </div>`;
    })
    .join("");

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>MetronLog - Controle de frota</title>
  <style>${PRINT_CSS}</style>
</head>
<body>
  <header>
    <div class="brand-lockup">
      ${MARK_SVG}
      <div>
        <div class="brand">Metron<em>Log</em></div>
        <div class="doc-title">Controle de frota - ${detailed ? "detalhado" : "resumo"}</div>
      </div>
    </div>
    <div class="meta">
      Per&iacute;odo: <strong>${escapeHtml(periodLabel)}</strong><br />
      Ve&iacute;culos: <strong>${escapeHtml(scopeLabel)}</strong><br />
      ${driverLabel ? `Motorista: <strong>${escapeHtml(driverLabel)}</strong><br />` : ""}
      Fechamento no dia ${closingDay} &middot; emitido em ${escapeHtml(issuedAt)}
    </div>
  </header>

  <h2>Resumo do relat&oacute;rio</h2>
  <div class="kpis">
    ${kpi("Viagens", String(totals.trips))}
    ${kpi("KM rodados", formatKm(totals.km))}
    ${kpi("Receita", formatBRL(totals.revenue))}
    ${kpi("Custos", formatBRL(totals.cost))}
    ${kpi("Sobra", formatBRL(totals.profit))}
    ${kpi("Margem", formatPercent(totals.marginPct))}
  </div>

  ${
    groups.length === 0
      ? '<p class="empty">Nenhuma viagem encontrada para o per&iacute;odo e os ve&iacute;culos selecionados.</p>'
      : groups.length > 1
        ? `<h2>Resumo por ve&iacute;culo</h2>
  ${vehiclesSummaryTable(groups, totals)}`
        : ""
  }

  ${
    detailed && groups.length > 0
      ? `<h2>Detalhado por ve&iacute;culo</h2>
  ${vehicleSections}`
      : ""
  }

  <h2>Comparativo de per&iacute;odos</h2>
  ${comparisonTable(periods)}

  <div class="total">
    <span>Total geral (todas as viagens): ${allTime.trips} viagem(ns) &middot; receita ${escapeHtml(formatBRL(allTime.revenue))} &middot; custos ${escapeHtml(formatBRL(allTime.cost))}</span>
    <span>Sobra acumulada <strong>${escapeHtml(formatBRL(allTime.profit))}</strong> &middot; margem ${escapeHtml(formatPercent(allTime.marginPct))}</span>
  </div>

  <footer>
    MetronLog &middot; Relat&oacute;rio por ve&iacute;culo &middot; ${escapeHtml(scopeLabel)} &middot; ${escapeHtml(formatDecimal(totals.trips > 0 ? totals.profit / Math.max(totals.trips, 1) : 0, 2))} de sobra por viagem
  </footer>
</body>
</html>`;
};

/** Abre a impressão em um documento isolado, sem interferir no layout do app. */
export const printHistory = (payload: PrintPayload): void => {
  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;";
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument;
  const win = iframe.contentWindow;
  if (!doc || !win) {
    iframe.remove();
    return;
  }

  doc.open();
  doc.write(buildHistoryPrintHtml(payload));
  doc.close();

  const trigger = () => {
    try {
      win.focus();
      win.print();
    } catch (error) {
      console.error(error);
    } finally {
      window.setTimeout(() => iframe.remove(), 2000);
    }
  };

  window.setTimeout(trigger, 250);
};
