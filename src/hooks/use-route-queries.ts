import { useCallback, useEffect, useState } from "react";

import {
  createRouteQuery,
  deleteRouteQuery,
  listRouteQueries,
  type RouteQuery,
  type RouteQueryInput,
} from "@/lib/history/route-queries";

export type RouteQueries = ReturnType<typeof useRouteQueries>;

export const useRouteQueries = () => {
  const [queries, setQueries] = useState<RouteQuery[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setQueries(await listRouteQueries());
    } catch (loadError) {
      console.error(loadError);
      setError("Não foi possível carregar o histórico de consultas agora.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const save = useCallback(async (input: RouteQueryInput) => {
    setSaving(true);
    try {
      const created = await createRouteQuery(input);
      setQueries((current) => [created, ...current]);
    } finally {
      setSaving(false);
    }
  }, []);

  const remove = useCallback(async (id: string) => {
    await deleteRouteQuery(id);
    setQueries((current) => current.filter((query) => query.id !== id));
  }, []);

  return { queries, loading, saving, error, refresh, save, remove };
};
