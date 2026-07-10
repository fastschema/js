export const titleCase = (str: string) => {
  const splitStr = str.toLowerCase().split(" ");

  for (let i = 0; i < splitStr.length; i++) {
    splitStr[i] =
      splitStr[i].charAt(0).toUpperCase() + splitStr[i].substring(1);
  }

  return splitStr.join(" ");
};

export const slugToTitle = (str: string) => {
  return titleCase(str.replace(/[-_]/g, " "));
};

// Middle-truncate keeps the recognizable head and the distinguishing tail.
// A trailing ellipsis would hide the unique part of time-ordered UUIDv7, whose
// leading characters encode a shared timestamp.
export const shortenUuid = (value: string): string =>
  value.length > 12 ? `${value.slice(0, 5)}..${value.slice(-5)}` : value;

/**
 * Inserts an item into an array before the target index, or appends if not found.
 */
export const insertBefore = <T>(
  array: T[],
  item: T,
  findTarget: (item: T) => boolean,
): T[] => {
  const targetIndex = array.findIndex(findTarget);
  const result = [...array];

  if (targetIndex === -1) {
    result.push(item);
  } else {
    result.splice(targetIndex, 0, item);
  }

  return result;
};

/**
 * Maps object entries while preserving order.
 */
export const mapEntries = <K extends string, V, R>(
  obj: Record<K, V>,
  fn: (key: K, value: V) => [string, R],
): Record<string, R> =>
  Object.fromEntries(Object.entries(obj).map(([k, v]) => fn(k as K, v as V)));
