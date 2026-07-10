import { useEffect, useRef, useState } from "react";

/**
 * Tracks whether the page header should render in its condensed form.
 *
 * A zero-height sentinel is placed directly above the sticky header. The browser
 * reports the crossing once, so the header cannot oscillate the way a scroll
 * listener comparing against a pixel threshold would.
 */
export const useCondensedHeader = () => {
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [isCondensed, setIsCondensed] = useState(false);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => setIsCondensed(!entry.isIntersecting),
      { threshold: 0 },
    );
    observer.observe(sentinel);

    return () => observer.disconnect();
  }, []);

  return { sentinelRef, isCondensed };
};
