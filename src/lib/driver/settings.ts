import { supabase } from "@/integrations/supabase/client";

export type DriverSettings = {
  dieselPrice: number;
  kmPerLiter: number;
  axles: number;
  depreciationPerKm: number;
};

export const DRIVER_SETTINGS_DEFAULTS: DriverSettings = {
  dieselPrice: 6.2,
  kmPerLiter: 3.2,
  axles: 6,
  depreciationPerKm: 0.32,
};

export const loadDriverSettings = async (userId: string): Promise<DriverSettings | null> => {
  const { data, error } = await supabase
    .from("metronlog_driver_settings")
    .select("diesel_price, km_per_liter, axles, depreciation_per_km")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    console.error("driver settings load failed", error);
    return null;
  }

  if (!data) return null;

  return {
    dieselPrice: Number(data.diesel_price) || DRIVER_SETTINGS_DEFAULTS.dieselPrice,
    kmPerLiter: Number(data.km_per_liter) || DRIVER_SETTINGS_DEFAULTS.kmPerLiter,
    axles: Number(data.axles) || DRIVER_SETTINGS_DEFAULTS.axles,
    depreciationPerKm:
      Number(data.depreciation_per_km) || DRIVER_SETTINGS_DEFAULTS.depreciationPerKm,
  };
};

export const saveDriverSettings = async (
  userId: string,
  settings: DriverSettings,
): Promise<void> => {
  const { error } = await supabase.from("metronlog_driver_settings").upsert(
    {
      user_id: userId,
      diesel_price: settings.dieselPrice,
      km_per_liter: settings.kmPerLiter,
      axles: settings.axles,
      depreciation_per_km: settings.depreciationPerKm,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );

  if (error) throw error;
};
