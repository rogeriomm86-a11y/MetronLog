/**
 * Coeficientes de pisos mínimos do transporte rodoviário de cargas.
 * Base legal: Lei 13.703/2018 e Resolução ANTT nº 5.867/2020 (Anexo II),
 * com os coeficientes atualizados pela Portaria SUROC nº 22, de 28/09/2026.
 *
 * Piso = (CCD x km) + CC, onde CCD = custo de deslocamento (R$/km) e
 * CC = custo de carga e descarga (R$ por operação).
 */

export const ANTT_AXLE_COLUMNS = [2, 3, 4, 5, 6, 7, 9] as const;

export type AxleCount = (typeof ANTT_AXLE_COLUMNS)[number];

export type AnttOperation = "A" | "B" | "C" | "D";

export type AnttCoefficient = { ccd: number; cc: number };

export type AnttRow = (AnttCoefficient | null)[];

export const ANTT_SOURCE = {
  law: "Lei nº 13.703/2018",
  resolution: "Resolução ANTT nº 5.867/2020 (Anexo II)",
  update: "Portaria SUROC nº 22, de 28/09/2026",
  validFrom: "30/09/2026",
};

export type LoadTypeKey =
  | "granel_solido"
  | "granel_liquido"
  | "frigorificada"
  | "conteinerizada"
  | "carga_geral"
  | "neogranel"
  | "perigosa_solido"
  | "perigosa_liquido"
  | "perigosa_frigorificada"
  | "perigosa_conteinerizada"
  | "perigosa_geral"
  | "granel_pressurizada";

export type LoadType = { key: LoadTypeKey; label: string; group: string };

export const LOAD_TYPES: LoadType[] = [
  { key: "carga_geral", label: "Carga geral", group: "Convencional" },
  { key: "granel_solido", label: "Granel sólido", group: "Convencional" },
  { key: "granel_liquido", label: "Granel líquido", group: "Convencional" },
  { key: "frigorificada", label: "Frigorificada ou aquecida", group: "Convencional" },
  { key: "conteinerizada", label: "Conteinerizada", group: "Convencional" },
  { key: "neogranel", label: "Neogranel", group: "Convencional" },
  { key: "granel_pressurizada", label: "Granel pressurizada", group: "Convencional" },
  { key: "perigosa_geral", label: "Perigosa (carga geral)", group: "Carga perigosa" },
  { key: "perigosa_solido", label: "Perigosa (granel sólido)", group: "Carga perigosa" },
  { key: "perigosa_liquido", label: "Perigosa (granel líquido)", group: "Carga perigosa" },
  { key: "perigosa_frigorificada", label: "Perigosa (frigorificada ou aquecida)", group: "Carga perigosa" },
  { key: "perigosa_conteinerizada", label: "Perigosa (conteinerizada)", group: "Carga perigosa" },
];

export type OperationInfo = {
  key: AnttOperation;
  label: string;
  short: string;
  description: string;
};

export const ANTT_OPERATIONS: OperationInfo[] = [
  {
    key: "A",
    label: "Tabela A - Carga lotação (composição veicular)",
    short: "Tabela A",
    description: "Contratação do conjunto: veículo + reboques, ou caminhão simples.",
  },
  {
    key: "B",
    label: "Tabela B - Carga lotação (só unidade de tração)",
    short: "Tabela B",
    description: "Contratação apenas do veículo automotor, sem reboques.",
  },
  {
    key: "C",
    label: "Tabela C - Alto desempenho (composição veicular)",
    short: "Tabela C",
    description: "Operação de transporte de alto desempenho com o conjunto completo.",
  },
  {
    key: "D",
    label: "Tabela D - Alto desempenho (só unidade de tração)",
    short: "Tabela D",
    description: "Operação de alto desempenho contratando só a unidade de tração.",
  },
];

const coef = (ccd: number, cc: number): AnttCoefficient => ({ ccd, cc });
const n = null;

/* Tabela A - Carga lotação (composição veicular) */
const TABLE_A: Record<LoadTypeKey, AnttRow> = {
  granel_solido: [
    coef(4.1056, 460.59), coef(5.2555, 552.24), coef(5.9476, 597.0), coef(6.8548, 664.83),
    coef(7.5641, 680.01), coef(8.2316, 820.34), coef(9.4318, 908.91),
  ],
  granel_liquido: [
    coef(4.1796, 471.98), coef(5.3511, 569.57), coef(6.1019, 621.52), coef(7.0226, 693.08),
    coef(7.7372, 709.72), coef(8.37, 840.5), coef(9.5909, 934.76),
  ],
  frigorificada: [
    coef(4.8234, 520.07), coef(6.1659, 623.27), coef(7.0345, 686.63), coef(8.0623, 757.98),
    coef(8.8911, 772.35), coef(9.8134, 982.76), coef(11.1479, 1067.06),
  ],
  conteinerizada: [
    n, coef(5.2282, 544.75), coef(5.8755, 577.15), coef(6.791, 647.29),
    coef(7.4986, 662.01), coef(8.2292, 819.69), coef(9.3486, 886.05),
  ],
  carga_geral: [
    coef(4.0738, 451.84), coef(5.2177, 541.86), coef(5.918, 588.86), coef(6.8284, 657.56),
    coef(7.5347, 671.93), coef(8.2727, 831.66), coef(9.4114, 903.32),
  ],
  neogranel: [
    coef(3.6743, 451.84), coef(5.2162, 541.44), coef(5.9453, 596.35), coef(6.8284, 657.56),
    coef(7.5347, 671.93), coef(8.2727, 831.66), coef(9.4114, 903.32),
  ],
  perigosa_solido: [
    coef(4.8756, 608.79), coef(6.0354, 703.16), coef(6.7644, 753.03), coef(7.6715, 820.86),
    coef(8.3808, 836.04), coef(9.0666, 981.39), coef(10.2747, 1072.15),
  ],
  perigosa_liquido: [
    coef(4.9621, 632.58), coef(6.1436, 732.9), coef(6.8986, 789.96), coef(7.8193, 861.51),
    coef(8.5339, 878.16), coef(9.1849, 1013.95), coef(10.4138, 1110.41),
  ],
  perigosa_frigorificada: [
    coef(5.4315, 630.88), coef(6.7869, 737.63), coef(7.6718, 807.63), coef(8.6996, 878.98),
    coef(9.5284, 893.35), coef(10.4745, 1110.28), coef(11.8192, 1197.43),
  ],
  perigosa_conteinerizada: [
    n, coef(5.6126, 645.45), coef(6.2966, 682.95), coef(7.2121, 753.1),
    coef(7.9198, 767.81), coef(8.6686, 930.51), coef(9.796, 999.06),
  ],
  perigosa_geral: [
    coef(4.4482, 549.81), coef(5.6021, 642.55), coef(6.3392, 694.66), coef(7.2495, 763.36),
    coef(7.9558, 777.73), coef(8.7121, 942.48), coef(9.8588, 1016.33),
  ],
  granel_pressurizada: [
    n, n, n, coef(7.1929, 757.81), coef(7.9452, 784.82), n, coef(9.9531, 1052.26),
  ],
};

/* Tabela B - Carga lotação (apenas unidade de tração) */
const TABLE_B: Record<LoadTypeKey, AnttRow> = {
  granel_solido: [n, n, coef(5.3538, 533.4), coef(6.09, 594.62), coef(6.7863, 608.99), coef(7.2181, 720.31), coef(8.0379, 773.22)],
  granel_liquido: [n, n, coef(5.4189, 533.4), coef(6.1551, 594.62), coef(6.8514, 608.99), coef(7.2832, 720.31), coef(8.103, 773.22)],
  frigorificada: [n, n, coef(6.2988, 584.04), coef(7.1428, 645.26), coef(7.9617, 659.62), coef(8.4117, 775.96), coef(9.3892, 831.06)],
  conteinerizada: [n, n, coef(5.3538, 533.4), coef(6.09, 594.62), coef(6.7863, 608.99), coef(7.2181, 720.31), coef(8.0379, 773.22)],
  carga_geral: [n, n, coef(5.3538, 533.4), coef(6.09, 594.62), coef(6.7863, 608.99), coef(7.2181, 720.31), coef(8.0379, 773.22)],
  neogranel: [n, n, coef(5.3538, 533.4), coef(6.09, 594.62), coef(6.7863, 608.99), coef(7.2181, 720.31), coef(8.0379, 773.22)],
  perigosa_solido: [n, n, coef(6.1705, 689.44), coef(6.9067, 750.65), coef(7.603, 765.02), coef(8.053, 881.36), coef(8.8808, 936.46)],
  perigosa_liquido: [n, n, coef(6.2156, 701.84), coef(6.9518, 763.06), coef(7.6481, 777.43), coef(8.0981, 893.76), coef(8.9259, 948.87)],
  perigosa_frigorificada: [n, n, coef(6.9361, 705.04), coef(7.7801, 766.25), coef(8.599, 780.62), coef(9.0727, 903.48), coef(10.0606, 961.43)],
  perigosa_conteinerizada: [n, n, coef(5.7749, 639.21), coef(6.5111, 700.42), coef(7.2074, 714.79), coef(7.6574, 831.13), coef(8.4853, 886.23)],
  perigosa_geral: [n, n, coef(5.7749, 639.21), coef(6.5111, 700.42), coef(7.2074, 714.79), coef(7.6574, 831.13), coef(8.4853, 886.23)],
  granel_pressurizada: [n, n, n, coef(6.09, 594.62), coef(6.7863, 608.99), n, coef(8.0379, 773.22)],
};

/* Tabela C - Alto desempenho (composição veicular) */
const TABLE_C: Record<LoadTypeKey, AnttRow> = {
  granel_solido: [coef(3.4876, 174.38), coef(4.4476, 198.05), coef(5.0799, 215.03), coef(5.829, 229.64), coef(6.5029, 232.91), coef(6.8871, 270.36), coef(7.8999, 292.59)],
  granel_liquido: [coef(3.535, 176.84), coef(4.5028, 201.78), coef(5.1771, 220.31), coef(5.931, 235.73), coef(6.6068, 239.32), coef(6.9785, 274.7), coef(7.9988, 298.16)],
  frigorificada: [coef(4.1786, 205.65), coef(5.3115, 232.97), coef(6.0901, 256.16), coef(6.9516, 271.54), coef(7.747, 274.63), coef(8.2358, 329.34), coef(9.3985, 351.6)],
  conteinerizada: [n, coef(4.4378, 196.43), coef(5.054, 210.75), coef(5.8061, 225.87), coef(6.4794, 229.04), coef(6.8862, 270.22), coef(7.8701, 287.67)],
  carga_geral: [coef(3.4762, 172.5), coef(4.4341, 195.81), coef(5.0693, 213.27), coef(5.8195, 228.08), coef(6.4924, 231.17), coef(6.9018, 272.8), coef(7.8926, 291.39)],
  neogranel: [coef(3.0767, 172.5), coef(4.4335, 195.72), coef(5.0791, 214.89), coef(5.8195, 228.08), coef(6.4924, 231.17), coef(6.9018, 272.8), coef(7.8926, 291.39)],
  perigosa_solido: [coef(4.0241, 224.77), coef(4.9948, 250.19), coef(5.6653, 270.47), coef(6.4144, 285.09), coef(7.0883, 288.36), coef(7.4921, 329.05), coef(8.5135, 352.7)],
  perigosa_liquido: [coef(4.0551, 229.89), coef(5.0336, 256.6), coef(5.7135, 278.43), coef(6.4674, 293.85), coef(7.1433, 297.43), coef(7.5346, 336.06), coef(8.5635, 360.94)],
  perigosa_frigorificada: [coef(4.6738, 253.51), coef(5.8205, 283.12), coef(6.6174, 310.6), coef(7.4789, 325.98), coef(8.2743, 329.07), coef(8.7886, 388), coef(9.9625, 412.1)],
  perigosa_conteinerizada: [n, coef(4.7065, 237.75), coef(5.3608, 255.37), coef(6.1129, 270.49), coef(6.7862, 273.66), coef(7.2127, 318.08), coef(8.2051, 336.95)],
  perigosa_geral: [coef(3.7341, 212.06), coef(4.7027, 237.13), coef(5.3761, 257.89), coef(6.1263, 272.7), coef(6.7992, 275.79), coef(7.2283, 320.66), coef(8.2277, 340.67)],
  granel_pressurizada: [n, n, n, coef(5.9504, 249.68), coef(6.6398, 255.5), n, coef(8.0871, 323.48)],
};

/* Tabela D - Alto desempenho (apenas unidade de tração) */
const TABLE_D: Record<LoadTypeKey, AnttRow> = {
  granel_solido: [n, n, coef(4.6343, 201.32), coef(5.2278, 214.52), coef(5.8907, 217.61), coef(6.1067, 248.8), coef(6.8223, 263.35)],
  granel_liquido: [n, n, coef(4.6994, 201.32), coef(5.2929, 214.52), coef(5.9558, 217.61), coef(6.1718, 248.8), coef(6.8874, 263.35)],
  frigorificada: [n, n, coef(5.5936, 234.06), coef(6.2949, 247.25), coef(7.0803, 250.34), coef(7.316, 284.78), coef(8.1899, 300.75)],
  conteinerizada: [n, n, coef(4.6343, 201.32), coef(5.2278, 214.52), coef(5.8907, 217.61), coef(6.1067, 248.8), coef(6.8223, 263.35)],
  carga_geral: [n, n, coef(4.6343, 201.32), coef(5.2278, 214.52), coef(5.8907, 217.61), coef(6.1067, 248.8), coef(6.8223, 263.35)],
  neogranel: [n, n, coef(4.6343, 201.32), coef(5.2278, 214.52), coef(5.8907, 217.61), coef(6.1067, 248.8), coef(6.8223, 263.35)],
  perigosa_solido: [n, n, coef(5.2197, 256.77), coef(5.8131, 269.96), coef(6.476, 273.05), coef(6.7117, 307.49), coef(7.4359, 323.46)],
  perigosa_liquido: [n, n, coef(5.2359, 259.44), coef(5.8293, 272.63), coef(6.4922, 275.73), coef(6.7279, 310.16), coef(7.4521, 326.13)],
  perigosa_frigorificada: [n, n, coef(6.1208, 288.5), coef(6.8222, 301.69), coef(7.6076, 304.78), coef(7.8688, 343.44), coef(8.7539, 361.25)],
  perigosa_conteinerizada: [n, n, coef(4.9411, 245.95), coef(5.5346, 259.14), coef(6.1975, 262.23), coef(6.4332, 296.67), coef(7.1574, 312.64)],
  perigosa_geral: [n, n, coef(4.9411, 245.95), coef(5.5346, 259.14), coef(6.1975, 262.23), coef(6.4332, 296.67), coef(7.1574, 312.64)],
  granel_pressurizada: [n, n, n, coef(5.2278, 214.52), coef(5.8907, 217.61), n, coef(6.8223, 263.35)],
};

const TABLES: Record<AnttOperation, Record<LoadTypeKey, AnttRow>> = {
  A: TABLE_A,
  B: TABLE_B,
  C: TABLE_C,
  D: TABLE_D,
};

export const getCoefficient = (
  operation: AnttOperation,
  loadType: LoadTypeKey,
  axles: number,
): AnttCoefficient | null => {
  const columnIndex = ANTT_AXLE_COLUMNS.indexOf(axles as AxleCount);
  if (columnIndex < 0) return null;
  return TABLES[operation]?.[loadType]?.[columnIndex] ?? null;
};

export const getLoadTypeLabel = (key: LoadTypeKey): string =>
  LOAD_TYPES.find((item) => item.key === key)?.label ?? key;

export const getOperationShort = (key: AnttOperation): string =>
  ANTT_OPERATIONS.find((item) => item.key === key)?.short ?? key;
