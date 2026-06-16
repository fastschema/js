import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { getGlobalLinkComponent } from "@/components/fsui/fscommon";

import type { MenuGroupData } from "./menu";
import type * as React from "react";

export function NavSecondary({
  menuGroups,
  ...props
}: {
  menuGroups?: MenuGroupData[];
} & React.ComponentPropsWithoutRef<typeof SidebarGroup>) {
  const Link = getGlobalLinkComponent();
  return menuGroups?.map?.((group) => (
    <SidebarGroup
      {...props}
      key={group.group}
    >
      <SidebarGroupContent>
        <SidebarMenu>
          {group.items.map((item) => (
            <SidebarMenuItem key={item.title}>
              <SidebarMenuButton
                asChild
                size="sm"
              >
                <Link
                  href={item.url}
                  title={item.title}
                >
                  {item.icon && <item.icon />}
                  <span>{item.title}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  ));
}
