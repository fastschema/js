import { useCallback, useEffect, useState } from "react";

/** Loads data again for each other `load` function, and on `reload`. */
export const useLoad = <T>(load: () => Promise<T>) => {
  const [data, setData] = useState<T>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error>();
  const [nonce, setNonce] = useState(0);

  const reload = useCallback(() => setNonce((n) => n + 1), []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(undefined);
    load()
      .then((result) => {
        if (active) setData(result);
      })
      .catch((error_: unknown) => {
        if (!active) return;
        setError(error_ instanceof Error ? error_ : new Error(String(error_)));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [load, nonce]);

  return { data, loading, error, reload };
};
