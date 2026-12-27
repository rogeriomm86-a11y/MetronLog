import { supabase } from "@/integrations/supabase/client";
import { ensureSession } from "@/lib/history/trips";

export const DRIVER_PHOTOS_BUCKET = "metronlog-driver-photos";
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const PHOTO_ACCEPT = "image/png,image/jpeg,image/webp";
const PHOTO_TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

export const CNH_CATEGORIES = ["A", "B", "C", "D", "E", "AB", "AC", "AD", "AE"] as const;

export const BR_STATES = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA",
  "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO",
] as const;

export type FleetDriver = {
  id: string;
  fullName: string;
  cpf: string | null;
  rg: string | null;
  cnhNumber: string | null;
  cnhCategory: string | null;
  cnhExpiresAt: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  zipCode: string | null;
  notes: string | null;
  photoPath: string | null;
  active: boolean;
  createdAt: string;
};

/** Campos do formulário. Strings vazias viram null ao salvar. */
export type DriverInput = Omit<FleetDriver, "id" | "photoPath" | "createdAt">;

export const emptyDriverInput = (): DriverInput => ({
  fullName: "",
  cpf: null,
  rg: null,
  cnhNumber: null,
  cnhCategory: null,
  cnhExpiresAt: null,
  phone: null,
  email: null,
  address: null,
  city: null,
  state: null,
  zipCode: null,
  notes: null,
  active: true,
});

export const onlyDigits = (value: string): string => value.replace(/\D/g, "");

/** CPF com dígitos verificadores corretos (11 dígitos, sem todos iguais). */
export const isValidCpf = (value: string): boolean => {
  const cpf = onlyDigits(value);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  const digit = (length: number) => {
    let sum = 0;
    for (let index = 0; index < length; index += 1) sum += Number(cpf[index]) * (length + 1 - index);
    const rest = (sum * 10) % 11;
    return rest === 10 ? 0 : rest;
  };
  return digit(9) === Number(cpf[9]) && digit(10) === Number(cpf[10]);
};

export const formatCpf = (value: string | null): string => {
  const cpf = onlyDigits(value ?? "").slice(0, 11);
  return cpf
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1-$2");
};

/** CPF com o meio escondido, para listas: ***.456.789-** */
export const maskCpf = (value: string | null): string => {
  const cpf = onlyDigits(value ?? "");
  return cpf.length === 11 ? `***.${cpf.slice(3, 6)}.${cpf.slice(6, 9)}-**` : "";
};

export const formatPhone = (value: string | null): string => {
  const digits = onlyDigits(value ?? "").replace(/^55(?=\d{10,11}$)/, "").slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
};

export const formatZip = (value: string | null): string => {
  const digits = onlyDigits(value ?? "").slice(0, 8);
  return digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits;
};

/** Dias até a CNH vencer (negativo = vencida), ou null sem data. */
export const cnhDaysLeft = (expiresAt: string | null, today = new Date()): number | null => {
  if (!expiresAt) return null;
  const [year, month, day] = expiresAt.split("-").map(Number);
  const expiry = new Date(year, month - 1, day);
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((expiry.getTime() - start.getTime()) / 86_400_000);
};

/** Mensagem de erro do formulário, ou null se estiver tudo certo. */
export const validateDriver = (input: DriverInput): string | null => {
  if (input.fullName.trim().length < 2) return "Informe o nome do motorista.";
  if (input.cpf && !isValidCpf(input.cpf)) return "CPF inválido. Confira os números.";
  if (input.cnhNumber && onlyDigits(input.cnhNumber).length !== 11) return "A CNH tem 11 números.";
  if (input.phone && ![10, 11].includes(onlyDigits(input.phone).length)) return "Telefone com DDD: 10 ou 11 números.";
  if (input.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) return "E-mail inválido.";
  if (input.zipCode && onlyDigits(input.zipCode).length !== 8) return "O CEP tem 8 números.";
  return null;
};

type DriverRow = {
  id: string;
  full_name: string;
  cpf: string | null;
  rg: string | null;
  cnh_number: string | null;
  cnh_category: string | null;
  cnh_expires_at: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  zip_code: string | null;
  notes: string | null;
  photo_path: string | null;
  active: boolean;
  created_at: string;
};

const toDriver = (row: DriverRow): FleetDriver => ({
  id: row.id,
  fullName: row.full_name,
  cpf: row.cpf,
  rg: row.rg,
  cnhNumber: row.cnh_number,
  cnhCategory: row.cnh_category,
  cnhExpiresAt: row.cnh_expires_at,
  phone: row.phone,
  email: row.email,
  address: row.address,
  city: row.city,
  state: row.state,
  zipCode: row.zip_code,
  notes: row.notes,
  photoPath: row.photo_path,
  active: row.active,
  createdAt: row.created_at,
});

const text = (value: string | null, max: number): string | null => {
  const trimmed = (value ?? "").trim();
  return trimmed ? trimmed.slice(0, max) : null;
};

const digits = (value: string | null): string | null => {
  const only = onlyDigits(value ?? "");
  return only ? only : null;
};

const toPayload = (input: DriverInput) => ({
  full_name: input.fullName.trim().slice(0, 120),
  cpf: digits(input.cpf),
  rg: text(input.rg, 20),
  cnh_number: digits(input.cnhNumber),
  cnh_category: input.cnhCategory || null,
  cnh_expires_at: input.cnhExpiresAt || null,
  phone: digits(input.phone),
  email: text(input.email, 160)?.toLowerCase() ?? null,
  address: text(input.address, 240),
  city: text(input.city, 120),
  state: input.state || null,
  zip_code: digits(input.zipCode),
  notes: text(input.notes, 1000),
  active: input.active,
  updated_at: new Date().toISOString(),
});

export const listDrivers = async (): Promise<FleetDriver[]> => {
  await ensureSession();
  const { data, error } = await supabase
    .from("metronlog_fleet_drivers")
    .select("*")
    .order("full_name", { ascending: true })
    .limit(500);
  if (error) throw error;
  return ((data ?? []) as DriverRow[]).map(toDriver);
};

export const createDriver = async (input: DriverInput): Promise<FleetDriver> => {
  await ensureSession();
  const { data, error } = await supabase
    .from("metronlog_fleet_drivers")
    .insert(toPayload(input))
    .select("*")
    .single();
  if (error) throw error;
  return toDriver(data as DriverRow);
};

export const updateDriver = async (id: string, input: DriverInput): Promise<FleetDriver> => {
  await ensureSession();
  const { data, error } = await supabase
    .from("metronlog_fleet_drivers")
    .update(toPayload(input))
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw error;
  return toDriver(data as DriverRow);
};

export const deleteDriver = async (driver: FleetDriver): Promise<void> => {
  await ensureSession();
  const { error } = await supabase.from("metronlog_fleet_drivers").delete().eq("id", driver.id);
  if (error) throw error;
  if (driver.photoPath) await supabase.storage.from(DRIVER_PHOTOS_BUCKET).remove([driver.photoPath]);
};

export const validatePhoto = (file: File): string | null => {
  if (!PHOTO_TYPES[file.type]) return "A foto deve ser PNG, JPG ou WEBP.";
  if (file.size > MAX_PHOTO_BYTES) return "A foto passa de 5 MB.";
  return null;
};

/** Envia a foto nova, grava no motorista e apaga a anterior. */
export const uploadDriverPhoto = async (driver: FleetDriver, file: File): Promise<FleetDriver> => {
  const problem = validatePhoto(file);
  if (problem) throw new Error(problem);
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!userData.user) throw new Error("Sessão expirada. Entre novamente.");

  // getRandomValues, e não randomUUID: este só existe em HTTPS ou localhost.
  const random = Array.from(crypto.getRandomValues(new Uint8Array(12)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  const path = `${userData.user.id}/${driver.id}/${random}.${PHOTO_TYPES[file.type]}`;

  const { error: uploadError } = await supabase.storage
    .from(DRIVER_PHOTOS_BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });
  if (uploadError) throw uploadError;

  const { data, error } = await supabase
    .from("metronlog_fleet_drivers")
    .update({ photo_path: path, updated_at: new Date().toISOString() })
    .eq("id", driver.id)
    .select("*")
    .single();
  if (error) {
    await supabase.storage.from(DRIVER_PHOTOS_BUCKET).remove([path]);
    throw error;
  }
  if (driver.photoPath) await supabase.storage.from(DRIVER_PHOTOS_BUCKET).remove([driver.photoPath]);
  return toDriver(data as DriverRow);
};

/** Links temporários (1 h) das fotos: o bucket é privado. */
export const driverPhotoUrls = async (drivers: FleetDriver[]): Promise<Record<string, string>> => {
  const paths = drivers.map((driver) => driver.photoPath).filter((path): path is string => Boolean(path));
  if (paths.length === 0) return {};
  const { data, error } = await supabase.storage.from(DRIVER_PHOTOS_BUCKET).createSignedUrls(paths, 3600);
  if (error) throw error;
  const byPath = new Map((data ?? []).map((item) => [item.path, item.signedUrl]));
  const urls: Record<string, string> = {};
  for (const driver of drivers) {
    const url = driver.photoPath ? byPath.get(driver.photoPath) : undefined;
    if (url) urls[driver.id] = url;
  }
  return urls;
};
