import { useCallback, useEffect, useState } from "react";

import {
  createDriver,
  deleteDriver,
  driverPhotoUrls,
  listDrivers,
  updateDriver,
  uploadDriverPhoto,
  type DriverInput,
  type FleetDriver,
} from "@/lib/fleet/drivers";

export type FleetDrivers = ReturnType<typeof useFleetDrivers>;

export const useFleetDrivers = () => {
  const [drivers, setDrivers] = useState<FleetDriver[]>([]);
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPhotos = useCallback(async (records: FleetDriver[]) => {
    try {
      const urls = await driverPhotoUrls(records);
      setPhotoUrls((current) => ({ ...current, ...urls }));
    } catch (photoError) {
      console.error(photoError);
    }
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const records = await listDrivers();
      setDrivers(records);
      void loadPhotos(records);
    } catch (loadError) {
      console.error(loadError);
      setError("Não foi possível carregar os motoristas agora.");
    } finally {
      setLoading(false);
    }
  }, [loadPhotos]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const sortByName = (records: FleetDriver[]) =>
    [...records].sort((a, b) => a.fullName.localeCompare(b.fullName, "pt-BR"));

  /** Cria ou atualiza; com foto, envia depois de ter o id. Devolve o motorista salvo. */
  const save = useCallback(
    async (input: DriverInput, existing: FleetDriver | null, photo: File | null) => {
      let saved = existing ? await updateDriver(existing.id, input) : await createDriver(input);
      if (photo) {
        saved = await uploadDriverPhoto(saved, photo);
        void loadPhotos([saved]);
      }
      setDrivers((current) => sortByName([saved, ...current.filter((item) => item.id !== saved.id)]));
      return saved;
    },
    [loadPhotos],
  );

  const remove = useCallback(async (driver: FleetDriver) => {
    await deleteDriver(driver);
    setDrivers((current) => current.filter((item) => item.id !== driver.id));
  }, []);

  return { drivers, photoUrls, loading, error, refresh, save, remove };
};
