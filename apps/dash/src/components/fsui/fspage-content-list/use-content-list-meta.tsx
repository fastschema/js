import { useEffect } from "react";
import { create } from "zustand";

import { PageHeaderMeta } from "@/components/fsui/fslayout/page-header-meta";
import { Skeleton } from "@/components/ui/skeleton";

type ContentListMetaState = {
  schemaName?: string;
  total?: number;
  setTotal: (schemaName: string, total: number) => void;
};

/**
 * The record count, published by the list and read by the page header's meta
 * line.
 *
 * It deliberately does not travel through the page-info store. The meta line
 * belongs to the header while the count is produced by a child of the page, and
 * React runs the unmounting page's cleanup after the arriving route has already
 * written its page info. Routing from one schema's list to another therefore
 * raced: the incoming placeholder was wiped by the outgoing list, the meta line
 * disappeared for a frame, and the title jumped as it re-centred.
 */
const useContentListMetaStore = create<ContentListMetaState>((set) => ({
  setTotal: (schemaName, total) => set({ schemaName, total }),
}));

/**
 * Meta line for a content list. Renders a placeholder the height of the text it
 * stands in for until the count for *this* schema arrives, so the title never
 * moves.
 */
export const ContentListMetaLine = ({ schemaName }: { schemaName: string }) => {
  const total = useContentListMetaStore((state) =>
    // A count left behind by the previous schema must not be read as this one's.
    state.schemaName === schemaName ? state.total : undefined,
  );

  return (
    <PageHeaderMeta>
      {total === undefined ? (
        // `h-4` is the line box of the `text-xs` this replaces; a shorter bar
        // would let the title settle by a couple of pixels once the count lands.
        <Skeleton className="h-4 w-20" />
      ) : (
        <span>
          {total} {total === 1 ? "record" : "records"}
        </span>
      )}
    </PageHeaderMeta>
  );
};

export const useContentListMeta = (schemaName: string, total?: number) => {
  const setTotal = useContentListMetaStore((state) => state.setTotal);

  useEffect(() => {
    if (total !== undefined) {
      setTotal(schemaName, total);
    }
  }, [schemaName, total, setTotal]);
};
