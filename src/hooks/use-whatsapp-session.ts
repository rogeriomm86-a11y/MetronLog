import { useCallback, useEffect, useRef, useState } from "react";

import {
  getProfile,
  getQrCode,
  getSessionState,
  type WahaProfile,
  type WahaSessionState,
} from "@/lib/whatsapp/waha-api";

/** Enquanto conecta, o QR do WhatsApp muda a cada ~20 s: consulta mais rápido. */
const FAST_POLL_MS = 3_000;
const SLOW_POLL_MS = 15_000;

/** Acompanha a sessão do WhatsApp (WAHA): status, QR code e perfil conectado. */
export const useWhatsappSession = () => {
  const [state, setState] = useState<WahaSessionState | null>(null);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [profile, setProfile] = useState<WahaProfile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const profileLoaded = useRef(false);

  const refresh = useCallback(async () => {
    try {
      const next = await getSessionState();
      setState(next);
      setError(null);

      if (next.status === "SCAN_QR_CODE") {
        setQrCode(await getQrCode().catch(() => null));
      } else {
        setQrCode(null);
      }

      if (next.status === "WORKING") {
        if (!profileLoaded.current) {
          profileLoaded.current = true;
          setProfile(await getProfile().catch(() => null));
        }
      } else {
        profileLoaded.current = false;
        setProfile(null);
      }
    } catch (refreshError) {
      setError(refreshError instanceof Error ? refreshError.message : "Erro ao consultar o WhatsApp.");
    }
  }, []);

  const status = state?.status;
  useEffect(() => {
    void refresh();
    const connecting = status === "STARTING" || status === "SCAN_QR_CODE";
    const interval = window.setInterval(() => void refresh(), connecting ? FAST_POLL_MS : SLOW_POLL_MS);
    return () => window.clearInterval(interval);
  }, [refresh, status]);

  return { state, qrCode, profile, error, refresh };
};
