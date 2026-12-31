import { isPrivateFile } from "fastschema";
import { useFastSchema } from "fastschema/react";
import { useLayoutEffect, useRef, useState } from "react";

import { pickThumbnail } from "./thumbnails";

import type { ImageBox, ImageFit } from "./thumbnails";
import type { FsFile, PKType } from "fastschema";
import type { ReactNode } from "react";

/** Whether the time of a link to a private file is over. */
const hasExpired = (url: string): boolean => {
  const expires = /[?&]expires=(\d+)/.exec(url)?.[1];
  return expires !== undefined && Number(expires) * 1000 <= Date.now();
};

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
 * Shows an image, with a thumbnail if there is one that is large enough. The links to a
 * private one are replaced when they have expired.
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
  const [retry, setRetry] = useState<
    { of?: string } & Pick<FsFile, "url" | "thumbnails">
  >({});
  const isRetry = retry.of !== undefined && retry.of === file.url;
  const thumbnails = isRetry ? retry.thumbnails : file.thumbnails;

  const sizes = file.thumbnails
    ? fastschema.state().appConfig?.thumbnails
    : undefined;
  const place = box ?? parent;
  const isMeasuring = !!sizes && !place;
  const usesParent = !!sizes && !box;
  useLayoutEffect(() => {
    const element = image.current?.parentElement;
    if (!usesParent || !element) return;
    const measure = () => {
      const { clientWidth, clientHeight } = element;
      // It is hidden, so nothing has to load yet.
      if (!clientWidth || !clientHeight) return;
      // A smaller place can use the image that is there already.
      setParent((old) =>
        old && old.width >= clientWidth && old.height >= clientHeight
          ? old
          : {
              width: Math.max(old?.width ?? 0, clientWidth),
              height: Math.max(old?.height ?? 0, clientHeight),
            },
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [usesParent]);

  const picked =
    place &&
    pickThumbnail(
      thumbnails,
      sizes,
      { ...place, fit },
      window.devicePixelRatio,
    );
  const thumbnail = picked === broken ? undefined : picked;

  const original = isRetry ? retry.url : file.url;
  const loadLinks = async (
    id: PKType,
  ): Promise<Pick<FsFile, "url" | "thumbnails">> =>
    file.thumbnails
      ? fastschema.file().getLinks(id)
      : { url: await fastschema.file().getURL(id) };

  const handleError = async () => {
    // The original has the same expiry, so it would fail too.
    if (thumbnail && !(isPrivateFile(file) && hasExpired(thumbnail))) {
      setBroken(thumbnail);
      return;
    }
    if (!isPrivateFile(file) || file.id === undefined) return;
    // Only a list that is open for long needs new links more than once.
    if (isRetry && !(file.thumbnails && hasExpired(retry.url ?? ""))) {
      setRetry({ of: file.url });
      return;
    }

    const links = await loadLinks(file.id).catch(() => undefined);
    // The same links can not load now either.
    if (links?.url && links.url !== original) {
      setRetry({ of: file.url, ...links });
    } else if (thumbnail) {
      setBroken(thumbnail);
    } else {
      setRetry({ of: file.url });
    }
  };

  if (isRetry && !retry.url) return fallback;
  return (
    <img
      ref={image}
      // The original must not load while the place is not known or hidden.
      src={isMeasuring ? undefined : (thumbnail ?? original)}
      alt={alt}
      className={className}
      onError={() => void handleError()}
    />
  );
}
