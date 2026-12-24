import { useEffect } from "react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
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
  const { isMobile, setOpenMobile } = useSidebar();
  // On a phone the sidebar covers the page that was just opened.
  useEffect(() => {
    setOpenMobile(false);
  }, [currentUrl, setOpenMobile]);

  const Link = getGlobalLinkComponent();
  const logoElm = (
    <Link href="/">
      {/* The logo paints its wordmark with currentColor, so this must be the
          sidebar text colour. The primary-foreground token is near-white in
          both themes and would hide the mark on a light sidebar.
          size-8 is the width the menu button leaves once collapsed to icons;
          anything larger is clipped on the right. */}
      <div className="text-sidebar-foreground flex aspect-square size-8 shrink-0 items-center justify-center rounded-lg">
        {logo?.icon ?? <FastSchemaLogoIcon className="size-full" />}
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
      collapsible="icon"
      className="select-none"
      {...sidebarProps}
    >
      {/* Everything on a page belongs to a landmark. `contents` keeps the flex
          layout of the sidebar. */}
      <aside
        aria-label="Sidebar"
        className="contents"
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
          <nav
            aria-label="Main"
            className="flex flex-1 flex-col"
          >
            <NavMain
              currentUrl={currentUrl}
              isMobile={isMobile}
              menuGroups={menus.main || []}
            />
            <NavSecondary
              className="mt-auto"
              menuGroups={menus.secondary || []}
            />
          </nav>
        </SidebarContent>
        <SidebarFooter>
          <NavUser />
        </SidebarFooter>
      </aside>
      <SidebarRail />
    </Sidebar>
  );
};
