import { useCallback, useEffect, useState } from "react";

import { getSessionState } from "@/lib/whatsapp/waha-api";

const POLL_MS = 30_000;

/**
 * Indica se o número da empresa está conectado na WAHA (pronto para enviar).
 * `null` enquanto não sabe; `false` se desconectado ou se o servidor não responde.
 */
export const useWhatsappConnected = (enabled: boolean) => {
  const [connected, setConnected] = useState<boolean | null>(null);

  const check = useCallback(async () => {
    try {
      const state = await getSessionState();
      setConnected(state.status === "WORKING");
    } catch {
      setConnected(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    void check();
    const interval = window.setInterval(() => void check(), POLL_MS);
    const onFocus = () => void check();
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, [enabled, check]);

  return enabled ? connected : false;
};
