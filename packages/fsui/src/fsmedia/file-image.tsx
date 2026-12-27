import { isPrivateFileURL } from "fastschema";
import { useFastSchema } from "fastschema/react";
import { useState } from "react";

import type { FsFile } from "fastschema";
import type { ReactNode } from "react";

interface FileImageProps {
  file: FsFile;
  alt?: string;
  className?: string;
  /** Shown if the image cannot be loaded, only for a private file. */
  fallback?: ReactNode;
}

/** Shows an image. The link to a private one is replaced when it has expired. */
export function FileImage({
  file,
  alt = "",
  className,
  fallback = null,
}: FileImageProps) {
  const { fastschema } = useFastSchema();
  // `of` is the link that failed, so a new link in the file starts again.
  const [retry, setRetry] = useState<{ of?: string; url?: string }>({});
  const isRetry = retry.of !== undefined && retry.of === file.url;

  const handleError = async () => {
    if (!isPrivateFileURL(file.url) || file.id === undefined) return;
    if (isRetry) {
      setRetry({ of: file.url });
      return;
    }
    try {
      const url = await fastschema.file().getURL(file.id);
      // The same link can not load now either.
      setRetry({ of: file.url, url: url === file.url ? undefined : url });
    } catch {
      setRetry({ of: file.url });
    }
  };

  if (isRetry && !retry.url) return fallback;
  return (
    <img
      src={isRetry ? retry.url : file.url}
      alt={alt}
      className={className}
      onError={() => void handleError()}
    />
  );
}
