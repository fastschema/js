import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

import { ChromeBar } from "./header";
import { PageHeader } from "./page-header";
import { useCondensedHeader } from "./use-condensed-header";

import type { ReactNode } from "react";
import type React from "react";

export const AppLayout = ({
  children,
  Sidebar,
}: React.ComponentProps<"div"> & {
  Sidebar: () => ReactNode;
}) => {
  const { sentinelRef, isCondensed } = useCondensedHeader();

  return (
    <SidebarProvider>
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
