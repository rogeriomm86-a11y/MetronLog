/** Placa brasileira: 7 caracteres, no padrão antigo (ABC1234) ou Mercosul (ABC1D23). */
export const PLATE_LENGTH = 7;

export const normalizePlate = (value: string): string =>
  value
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, PLATE_LENGTH);

/** Aceita ABC1234 (padrão antigo) e ABC1D23 (Mercosul). */
export const isValidPlate = (value: string): boolean => /^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(value);

export const plateHint =
  "Informe a placa com 7 caracteres, no padrão ABC1D23 (Mercosul) ou ABC1234.";

export const plateLabel = (plate: string | null | undefined): string =>
  plate && plate.trim() ? plate.trim().toUpperCase() : "Sem placa";

export const sortPlates = (plates: string[]): string[] =>
  [...new Set(plates)].sort((a, b) => a.localeCompare(b, "pt-BR"));

export const LAST_PLATE_KEY = "metronlog-last-plate";

export const readLastPlate = (): string => {
  try {
    const stored = window.localStorage.getItem(LAST_PLATE_KEY);
    return stored ? normalizePlate(stored) : "";
  } catch {
    return "";
  }
};

export const rememberPlate = (plate: string): void => {
  try {
    window.localStorage.setItem(LAST_PLATE_KEY, normalizePlate(plate));
  } catch {
    /* preferência de conveniência apenas */
  }
};
