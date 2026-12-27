import { useCallback, useEffect, useState } from "react";

import {
  deleteReceipt,
  listReceipts,
  uploadReceipt,
  type ReceiptRecord,
  type TripCost,
} from "@/lib/history/receipts";
import type { TripRecord } from "@/lib/history/trips";

export const useTripReceipts = () => {
  const [receipts, setReceipts] = useState<ReceiptRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setReceipts(await listReceipts());
    } catch (loadError) {
      console.error(loadError);
      setError("Não foi possível carregar os comprovantes agora.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const upload = useCallback(async (trip: TripRecord, cost: TripCost, file: File) => {
    setUploadingKey(`${trip.id}:${cost.key}`);
    try {
      const created = await uploadReceipt(trip, cost, file);
      setReceipts((current) => [created, ...current]);
    } finally {
      setUploadingKey(null);
    }
  }, []);

  const remove = useCallback(async (receipt: ReceiptRecord) => {
    await deleteReceipt(receipt);
    setReceipts((current) => current.filter((item) => item.id !== receipt.id));
  }, []);

  return { receipts, loading, error, uploadingKey, refresh, upload, remove };
};
