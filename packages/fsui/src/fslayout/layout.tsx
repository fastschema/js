import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

import { PageHeader } from "./header";

import type { ReactNode } from "react";
import type React from "react";

export const AppLayout = ({
  children,
  Sidebar,
}: React.ComponentProps<"div"> & {
  Sidebar: () => ReactNode;
}) => {
  return (
    <SidebarProvider>
      {/* <AppSidebar
          currentUrl={currentUrl}
          menus={menus}
        /> */}
      <Sidebar />
      <SidebarInset
        // className="overflow-hidden"
        className="contain-inline-size"
      >
        <PageHeader />
        <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
          <div className="min-h-[100vh] flex-1 md:min-h-min">{children}</div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
};
