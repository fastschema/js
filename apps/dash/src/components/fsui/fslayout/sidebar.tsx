
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  FastSchemaLogoIcon,
  getGlobalLinkComponent,
} from "@/components/fsui/fscommon";

import { NavMain } from "./nav-main";
import { NavSecondary } from "./nav-secondary";
import { NavUser } from "./nav-user";

import type { MenuGroupData } from "./menu";
import type * as React from "react";

export const AppSidebar = ({
  currentUrl,
  logo,
  menus,
  headerSlot,
  sidebarProps,
}: {
  currentUrl: string;
  menus: {
    main?: MenuGroupData[];
    secondary?: MenuGroupData[];
  };
  logo?: {
    icon?: React.ReactNode;
    title?: string;
    description?: string;
  };
  // Optional content rendered under the logo (e.g. a search trigger).
  headerSlot?: React.ReactNode;
  sidebarProps?: React.ComponentProps<typeof Sidebar>;
}) => {
  const { isMobile } = useSidebar();
  const Link = getGlobalLinkComponent();
  const logoElm = (
    <Link href="/">
      <div className="text-sidebar-primary-foreground flex aspect-square size-9 items-center justify-center rounded-lg">
        {logo?.icon ?? <FastSchemaLogoIcon />}
      </div>
      <div className="grid flex-1 text-left text-sm leading-tight">
        <span className="truncate font-medium">
          {logo?.title ?? "FastSchema"}
        </span>
        <span className="truncate text-xs">
          {logo?.description ?? "Backend As A Service"}
        </span>
      </div>
    </Link>
  );
  return (
    <Sidebar
      variant="inset"
      className="select-none"
      {...sidebarProps}
    >
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              asChild
            >
              {logoElm}
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        {headerSlot}
      </SidebarHeader>
      <SidebarContent>
        <NavMain
          currentUrl={currentUrl}
          isMobile={isMobile}
          menuGroups={menus.main || []}
        />
        <NavSecondary
          className="mt-auto"
          menuGroups={menus.secondary || []}
        />
      </SidebarContent>
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  );
};
