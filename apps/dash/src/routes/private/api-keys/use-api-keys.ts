import { useFastSchema } from "fastschema/react";
import { useCallback, useEffect, useState } from "react";

import type { ApiKeyList } from "fastschema";

export const useApiKeys = (page: number, limit: number) => {
  const { fastschema } = useFastSchema();
  const [data, setData] = useState<ApiKeyList>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error>();
  const [nonce, setNonce] = useState(0);

  const reload = useCallback(() => setNonce((n) => n + 1), []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(undefined);
    fastschema
      .apiKeys()
      .list({ page, limit })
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
  }, [fastschema, page, limit, nonce]);

  return { data, loading, error, reload };
};
