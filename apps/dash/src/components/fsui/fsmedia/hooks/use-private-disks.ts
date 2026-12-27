import { useFastSchema } from "fastschema/react";
import { useEffect, useState } from "react";

import type { FsFileDisks } from "fastschema";

const NO_PRIVATE_DISKS: FsFileDisks = {
  private: [],
  default_private: false,
  default_allowed: true,
};

/** Reports whether the user can upload files that everybody can open. */
export const canUploadPublic = (disks: FsFileDisks) =>
  disks.default_allowed && !disks.default_private;

/**
 * The disks that the user can upload to. There is only the default disk for a
 * user who may not upload files, and for a server without private disks.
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
