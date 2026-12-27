import type { FsFile, FsThumbnailSize } from "fastschema";

/** The place of an image on the page, in CSS pixels. */
export interface ImageBox {
  width: number;
  height: number;
}

export type ImageFit = "cover" | "contain";

/** Most photos are not longer than one and a half times their short side. */
const LONGEST_PHOTO = 1.5;

const isLargeEnough = (
  size: FsThumbnailSize,
  { width, height, fit }: ImageBox & { fit: ImageFit },
): boolean => {
  if (size.fit === "cover") {
    // It has no edges of the image, which only a box of the same shape hides too.
    const ratio = ((size.width ?? 0) * height) / ((size.height ?? 0) * width);
    if (fit !== "cover" || !(ratio > 0.95 && ratio < 1.05)) return false;
    return (size.width ?? 0) >= width && (size.height ?? 0) >= height;
  }

  // The size is the limit for the long side, but the short side fills a box that crops.
  const factor = fit === "cover" ? LONGEST_PHOTO : 1;
  return (
    (size.width || Infinity) >= width * factor &&
    (size.height || Infinity) >= height * factor
  );
};

const area = ({ width, height }: FsThumbnailSize): number =>
  (width || height || 0) * (height || width || 0);

/**
 * Returns the URL of the smallest thumbnail that is sharp in a box, or nothing if
 * only the original is.
 */
export function pickThumbnail(
  thumbnails: FsFile["thumbnails"],
  sizes: Record<string, FsThumbnailSize> | undefined,
  box: ImageBox & { fit: ImageFit },
  pixelRatio = 1,
): string | undefined {
  const needed = {
    width: box.width * pixelRatio,
    height: box.height * pixelRatio,
    fit: box.fit,
  };
  const [smallest] = Object.entries(sizes ?? {})
    .filter(
      ([name, size]) => !!thumbnails?.[name] && isLargeEnough(size, needed),
    )
    .sort(([, a], [, b]) => area(a) - area(b));
  return smallest && thumbnails?.[smallest[0]];
}
