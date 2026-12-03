import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, get } from './api';

export function useApi<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(!!path);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    if (!path) return;
    const current = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const result = await get<T>(path);
      if (current === requestId.current) setData(result);
    } catch (err) {
      if (current === requestId.current) {
        setError(err instanceof ApiError ? err.message : 'Could not load this data.');
      }
    } finally {
      if (current === requestId.current) setLoading(false);
    }
  }, [path]);

  useEffect(() => {
    void load();
  }, [load]);

  return { data, error, loading, reload: load, setData };
}
