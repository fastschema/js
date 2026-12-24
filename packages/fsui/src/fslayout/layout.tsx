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
  const match = /(?:^|;\s*)sidebar_state=([^;]+)/.exec(document.cookie);
  return match ? match[1] !== "false" : true;
};

const MAIN_ID = "main-content";

export const AppLayout = ({
  children,
  Sidebar,
  appName,
}: React.ComponentProps<"div"> & {
  /** Ends the title of the browser tab. */
  appName?: string;
  Sidebar: () => ReactNode;
}) => {
  const { sentinelRef, isCondensed } = useCondensedHeader();

  return (
    <SidebarProvider defaultOpen={readSidebarOpen()}>
      <a
        href={`#${MAIN_ID}`}
        className="bg-background text-foreground ring-ring sr-only rounded-md text-sm font-medium shadow-md outline-none focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:ring-2"
        onClick={(event) => {
          // Move the focus only: a hash in the address would be a navigation
          // for the router.
          event.preventDefault();
          document.getElementById(MAIN_ID)?.focus();
        }}
      >
        Skip to content
      </a>
      <Sidebar />
      <SidebarInset
        id={MAIN_ID}
        tabIndex={-1}
        className="bg-background contain-inline-size outline-none"
      >
        <ChromeBar appName={appName} />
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
