import { isPrivateFile } from "fastschema";
import { useFastSchema } from "fastschema/react";
import { useLayoutEffect, useRef, useState } from "react";

import { pickThumbnail } from "./thumbnails";

import type { ImageBox, ImageFit } from "./thumbnails";
import type { FsFile } from "fastschema";
import type { ReactNode } from "react";

interface FileImageProps {
  file: FsFile;
  alt?: string;
  className?: string;
  /** Shown if the image cannot be loaded, only for a private file. */
  fallback?: ReactNode;
  /** The most that the image can fill. Otherwise it is the parent element. */
  box?: ImageBox;
  /** Has to be the same as the class for `object-fit`. */
  fit?: ImageFit;
}

/**
 * Shows an image, with a thumbnail if there is one that is large enough. The link to a
 * private one is replaced when it has expired.
 */
export function FileImage({
  file,
  alt = "",
  className,
  fallback = null,
  box,
  fit = "cover",
}: FileImageProps) {
  const { fastschema } = useFastSchema();
  const image = useRef<HTMLImageElement>(null);
  const [parent, setParent] = useState<ImageBox>();
  const [broken, setBroken] = useState<string>();
  // `of` is the link that failed, so a new link in the file starts again.
  const [retry, setRetry] = useState<{ of?: string; url?: string }>({});
  const isRetry = retry.of !== undefined && retry.of === file.url;

  const sizes = file.thumbnails
    ? fastschema.state().appConfig?.thumbnails
    : undefined;
  const place = box ?? parent;
  const isMeasuring = !!sizes && !place;
  useLayoutEffect(() => {
    const element = image.current?.parentElement;
    if (!isMeasuring || !element) return;
    setParent({ width: element.clientWidth, height: element.clientHeight });
  }, [isMeasuring]);

  const picked =
    place &&
    pickThumbnail(
      file.thumbnails,
      sizes,
      { ...place, fit },
      window.devicePixelRatio,
    );
  const thumbnail = picked === broken || isRetry ? undefined : picked;

  const handleError = async () => {
    if (thumbnail) {
      setBroken(thumbnail);
      return;
    }
    if (!isPrivateFile(file) || file.id === undefined) return;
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
  const original = isRetry ? retry.url : file.url;
  return (
    <img
      ref={image}
      // The original must not load while the place is not known yet.
      src={isMeasuring ? undefined : (thumbnail ?? original)}
      alt={alt}
      className={className}
      onError={() => void handleError()}
    />
  );
}
