import { supabase } from "@/integrations/supabase/client";

export type DeviceResponse = {
  ok?: boolean;
  active?: boolean;
  limit?: number;
  evicted?: number;
  error?: string;
};

const callDevices = async (body: Record<string, unknown>): Promise<DeviceResponse> => {
  const { data, error } = await supabase.functions.invoke("metronlog-devices", { body });

  if (error) {
    console.error("device api error", error);
    throw new Error("Não foi possível validar o dispositivo.");
  }

  return (data ?? {}) as DeviceResponse;
};

export const registerDevice = (deviceId: string): Promise<DeviceResponse> =>
  callDevices({ action: "register", deviceId });

export const heartbeatDevice = (deviceId: string): Promise<DeviceResponse> =>
  callDevices({ action: "heartbeat", deviceId });

export const unregisterDevice = (deviceId: string): Promise<DeviceResponse> =>
  callDevices({ action: "unregister", deviceId });
