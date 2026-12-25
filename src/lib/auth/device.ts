const DEVICE_KEY = "metronlog-device-id";

/** Identificador estável deste navegador/dispositivo. */
export const getDeviceId = (): string => {
  try {
    const stored = window.localStorage.getItem(DEVICE_KEY);
    if (stored && stored.length >= 8) return stored;
    const generated = `dev-${crypto.randomUUID()}`;
    window.localStorage.setItem(DEVICE_KEY, generated);
    return generated;
  } catch {
    return `dev-${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
  }
};
