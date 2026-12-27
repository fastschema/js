import { useFastSchema } from "fastschema/react";
import { useEffect, useState } from "react";

import type { FsFileDisks } from "fastschema";

const NO_PRIVATE_DISKS: FsFileDisks = { private: [], default_private: false };

/**
 * The private disks that the user can upload to. There are none for a user who
 * may not upload files, and for a server that does not know private disks.
 */
export function usePrivateDisks(): FsFileDisks {
  const { fastschema } = useFastSchema();
  const [disks, setDisks] = useState(NO_PRIVATE_DISKS);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const result = await fastschema.file().disks();
        if (!cancelled) setDisks(result);
      } catch {
        // Uploads to the default disk still work.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [fastschema]);

  return disks;
}
