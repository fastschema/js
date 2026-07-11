import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

import { ChromeBar } from "./header";
import { PageHeader } from "./page-header";
import { useCondensedHeader } from "./use-condensed-header";

import type { ReactNode } from "react";
import type React from "react";

// The sidebar persists its open state to the `sidebar_state` cookie; read it back
// so the sidebar restores that state on load instead of always opening expanded.
// An embedder can also pre-collapse it by setting the cookie before mount. Absent
// cookie keeps the expanded default.
const readSidebarOpen = (): boolean => {
  if (typeof document === "undefined") return true;
  const match = document.cookie.match(/(?:^|;\s*)sidebar_state=([^;]+)/);
  return match ? match[1] !== "false" : true;
};

export const AppLayout = ({
  children,
  Sidebar,
}: React.ComponentProps<"div"> & {
  Sidebar: () => ReactNode;
}) => {
  const { sentinelRef, isCondensed } = useCondensedHeader();

  return (
    <SidebarProvider defaultOpen={readSidebarOpen()}>
      <Sidebar />
      <SidebarInset className="bg-background contain-inline-size">
        <ChromeBar />
        {/* Crossing point for the header condense observer. */}
        <div
          ref={sentinelRef}
          aria-hidden="true"
          className="h-px shrink-0"
        />
        <PageHeader isCondensed={isCondensed} />
        {/* `SidebarInset` already renders the page's <main>, so this stays a
            plain container: the content column, capped and centred. */}
        <div className="bg-background flex flex-1 flex-col px-6 py-6">
          <div className="mx-auto flex w-full max-w-(--page-max) flex-1 flex-col">
            {children}
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
};
