import { supabase } from "@/integrations/supabase/client";
import { getCategoryLabel } from "@/lib/driver/categories";
import { ensureSession, type TripRecord } from "@/lib/history/trips";

export const RECEIPTS_BUCKET = "metronlog-receipts";
export const MAX_RECEIPT_BYTES = 10 * 1024 * 1024;
export const RECEIPT_ACCEPT = "application/pdf,image/png,image/jpeg,.pdf,.png,.jpg,.jpeg";

const MIME_BY_EXTENSION: Record<string, string> = {
  pdf: "application/pdf",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
};

export type ReceiptStatus = "pendente" | "aprovado" | "recusado";

export type ReceiptRecord = {
  id: string;
  /** Comprovante enviado por motorista espera a aprovação do master. */
  status: ReceiptStatus;
  createdBy: string | null;
  reviewNote: string | null;
  tripId: string;
  costKey: string;
  costLabel: string;
  costValue: number;
  filePath: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
};

/** Um custo da viagem ao qual um comprovante pode ser ligado. */
export type TripCost = { key: string; label: string; value: number };

export const tripCosts = (trip: TripRecord): TripCost[] => {
  const fixed: TripCost[] = [
    { key: "diesel", label: "Diesel", value: trip.dieselCost },
    { key: "pedagio", label: "Pedágio", value: trip.tollCost },
    { key: "comissao", label: "Comissão", value: trip.commissionCost },
    {
      key: "depreciacao",
      label: "Desgaste / depreciação",
      value: trip.depreciationCost,
    },
  ];
  const expenses = trip.expenses.map((expense) => ({
    key: `despesa:${expense.id}`,
    label: expense.description.trim()
      ? `${getCategoryLabel(expense.category)} - ${expense.description.trim()}`
      : getCategoryLabel(expense.category),
    value: expense.value,
  }));
  return [...fixed.filter((cost) => cost.value > 0), ...expenses.filter((cost) => cost.value > 0)];
};

type ReceiptRow = {
  id: string;
  status?: string | null;
  created_by?: string | null;
  review_note?: string | null;
  trip_id: string;
  cost_key: string;
  cost_label: string;
  cost_value: number;
  file_path: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
};

const toReceipt = (row: ReceiptRow): ReceiptRecord => ({
  id: row.id,
  status: row.status === "pendente" || row.status === "recusado" ? row.status : "aprovado",
  createdBy: row.created_by ?? null,
  reviewNote: row.review_note ?? null,
  tripId: row.trip_id,
  costKey: row.cost_key,
  costLabel: row.cost_label,
  costValue: Number(row.cost_value) || 0,
  filePath: row.file_path,
  fileName: row.file_name,
  mimeType: row.mime_type,
  sizeBytes: Number(row.size_bytes) || 0,
  createdAt: row.created_at,
});

/** Tipo aceito do arquivo, ou null. Alguns celulares mandam o tipo vazio: usa a extensão. */
export const receiptMimeType = (file: File): string | null => {
  const allowed = Object.values(MIME_BY_EXTENSION);
  if (allowed.includes(file.type)) return file.type;
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  return file.type === "" ? (MIME_BY_EXTENSION[extension] ?? null) : null;
};

export const validateReceiptFile = (file: File): string | null => {
  if (!receiptMimeType(file)) return "Envie um arquivo PDF, PNG ou JPG.";
  if (file.size <= 0) return "O arquivo está vazio.";
  if (file.size > MAX_RECEIPT_BYTES) return "O arquivo passa de 10 MB.";
  return null;
};

export const formatFileSize = (bytes: number): string =>
  bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;

export const listReceipts = async (): Promise<ReceiptRecord[]> => {
  await ensureSession();
  const { data, error } = await supabase
    .from("metronlog_trip_receipts")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(1000);
  if (error) throw error;
  return ((data ?? []) as ReceiptRow[]).map(toReceipt);
};

export const uploadReceipt = async (trip: TripRecord, cost: TripCost, file: File): Promise<ReceiptRecord> => {
  const problem = validateReceiptFile(file);
  if (problem) throw new Error(problem);
  const mimeType = receiptMimeType(file) as string;

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!userData.user) throw new Error("Sessão expirada. Entre novamente.");

  const extension = Object.entries(MIME_BY_EXTENSION).find(([, mime]) => mime === mimeType)?.[0];
  // getRandomValues, e não randomUUID: este só existe em HTTPS ou localhost.
  const random = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  // O arquivo fica na pasta do dono da viagem. Motorista (subusuário) envia para a do master, pendente.
  const fromSubuser = trip.userId !== userData.user.id;
  const filePath = `${trip.userId}/${trip.id}/${random}.${extension}`;

  const { error: uploadError } = await supabase.storage
    .from(RECEIPTS_BUCKET)
    .upload(filePath, file, { contentType: mimeType, upsert: false });
  if (uploadError) throw uploadError;

  const { data, error } = await supabase
    .from("metronlog_trip_receipts")
    .insert({
      user_id: trip.userId,
      ...(fromSubuser ? { status: "pendente" } : {}),
      trip_id: trip.id,
      cost_key: cost.key,
      cost_label: cost.label,
      cost_value: cost.value,
      file_path: filePath,
      file_name: file.name.slice(0, 200),
      mime_type: mimeType,
      size_bytes: file.size,
    })
    .select("*")
    .single();

  if (error) {
    await supabase.storage.from(RECEIPTS_BUCKET).remove([filePath]);
    throw error;
  }
  return toReceipt(data as ReceiptRow);
};

/** Link temporário (5 min) para abrir o arquivo: o bucket é privado. */
export const receiptUrl = async (receipt: ReceiptRecord): Promise<string> => {
  const { data, error } = await supabase.storage.from(RECEIPTS_BUCKET).createSignedUrl(receipt.filePath, 300);
  if (error) throw error;
  return data.signedUrl;
};

/** Arquivo antes da linha: a regra do Storage do subusuário confere a linha do comprovante. */
export const deleteReceipt = async (receipt: ReceiptRecord): Promise<void> => {
  await ensureSession();
  await supabase.storage.from(RECEIPTS_BUCKET).remove([receipt.filePath]);
  const { error } = await supabase.from("metronlog_trip_receipts").delete().eq("id", receipt.id);
  if (error) throw error;
};

/** O master aprova ou recusa (com motivo) um comprovante enviado por motorista. */
export const reviewReceipt = async (
  id: string,
  status: "aprovado" | "recusado",
  note: string | null,
): Promise<ReceiptRecord> => {
  await ensureSession();
  const { data, error } = await supabase
    .from("metronlog_trip_receipts")
    .update({
      status,
      review_note: status === "recusado" ? note?.trim().slice(0, 300) || null : null,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw error;
  return toReceipt(data as ReceiptRow);
};

/** Apaga os arquivos de uma viagem antes de ela ser removida (o banco apaga as linhas). */
export const deleteTripReceiptFiles = async (tripId: string): Promise<void> => {
  const { data, error } = await supabase.from("metronlog_trip_receipts").select("file_path").eq("trip_id", tripId);
  if (error) throw error;
  const paths = (data ?? []).map((row) => row.file_path);
  if (paths.length > 0) {
    const { error: removeError } = await supabase.storage.from(RECEIPTS_BUCKET).remove(paths);
    if (removeError) throw removeError;
  }
};
