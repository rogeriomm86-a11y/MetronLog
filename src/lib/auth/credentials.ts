export const LOGIN_MIN_LENGTH = 5;
export const LOGIN_MAX_LENGTH = 9;
export const PASSWORD_MIN_LENGTH = 6;
export const PASSWORD_MAX_LENGTH = 10;

export const AUTH_EMAIL_DOMAIN = "metronlog.app";

const PARTICLES = new Set(["de", "da", "do", "das", "dos", "e", "ltda", "me", "eireli", "sa"]);

export const toAuthEmail = (login: string): string =>
  `${login.trim().toLowerCase()}@${AUTH_EMAIL_DOMAIN}`;

export const sanitizeLogin = (value: string): string =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

export const isValidLogin = (value: string): boolean =>
  new RegExp(`^[a-z][a-z0-9]{${LOGIN_MIN_LENGTH - 1},${LOGIN_MAX_LENGTH - 1}}$`).test(value);

export const isValidPassword = (value: string): boolean =>
  value.length >= PASSWORD_MIN_LENGTH && value.length <= PASSWORD_MAX_LENGTH && !/\s/.test(value);

export const loginHint = `De ${LOGIN_MIN_LENGTH} a ${LOGIN_MAX_LENGTH} caracteres, sem espaços (letras e números).`;
export const passwordHint = `De ${PASSWORD_MIN_LENGTH} a ${PASSWORD_MAX_LENGTH} caracteres, sem espaços.`;

/**
 * Sugere um login entre 5 e 9 caracteres a partir do nome da pessoa ou da
 * empresa: primeiro nome + último nome (ou primeira palavra longa).
 */
export const suggestLogin = (fullName: string): string => {
  const words = fullName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 0 && !PARTICLES.has(word));

  if (words.length === 0) return "";

  const first = words[0];
  const last = words.length > 1 ? words[words.length - 1] : "";

  let base = `${first}${last}`;
  if (base.length > LOGIN_MAX_LENGTH) {
    base = `${first.slice(0, 5)}${last.slice(0, LOGIN_MAX_LENGTH - 5)}`;
  }
  if (base.length < LOGIN_MIN_LENGTH) {
    base = base.padEnd(LOGIN_MIN_LENGTH, "1");
  }
  if (!/^[a-z]/.test(base)) {
    base = `m${base}`.slice(0, LOGIN_MAX_LENGTH);
  }

  return base.slice(0, LOGIN_MAX_LENGTH);
};
