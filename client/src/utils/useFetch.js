import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';

/**
 * GET isteği için küçük bir hook. path null ise istek atılmaz.
 * Dönen değer: { data, error, loading, reload }
 */
export function useFetch(path) {
  const [state, setState] = useState({ data: null, error: null, loading: Boolean(path) });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!path) {
      setState({ data: null, error: null, loading: false });
      return undefined;
    }
    const controller = new AbortController();
    setState((s) => ({ ...s, loading: true, error: null }));
    api(path, { signal: controller.signal })
      .then((res) => setState({ data: res, error: null, loading: false }))
      .catch((err) => {
        if (err.name !== 'AbortError') setState({ data: null, error: err, loading: false });
      });
    return () => controller.abort();
  }, [path, tick]);

  const reload = useCallback(() => setTick((n) => n + 1), []);
  return { ...state, reload };
}
