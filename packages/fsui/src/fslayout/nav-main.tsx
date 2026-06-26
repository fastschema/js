
import { ChevronRight } from "lucide-react";
import { Fragment, useEffect, useState } from "react";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
} from "@/components/ui/sidebar";
import { getGlobalLinkComponent } from "@/components/fsui/fscommon";

import {
  isActiveSidebarMenuItem,
  NestedMenuItem,
  type MenuGroupData,
  type MenuItemData,
} from "./menu";

const CollapsibleMenuGroup = ({
  item,
  currentUrl,
  isMobile,
}: {
  item: MenuItemData;
  currentUrl: string;
  isMobile?: boolean;
}) => {
  const Link = getGlobalLinkComponent();
  const isActive = isActiveSidebarMenuItem(item, currentUrl);
  const [open, setOpen] = useState(isActive);
  useEffect(() => {
    setOpen(isActive);
  }, [isActive]);

  return (
    <Collapsible
      key={item.url || item.title}
      asChild
      defaultOpen={isActive}
      open={open}
      onOpenChange={setOpen}
    >
      <SidebarMenuItem>
        {item.url === undefined ? (
          <CollapsibleTrigger asChild>
            <SidebarMenuButton
              tooltip={item.title}
              isActive={isActive}
              className="cursor-pointer"
            >
              {item.icon && <item.icon />}
              <span>{item.title}</span>
            </SidebarMenuButton>
          </CollapsibleTrigger>
        ) : (
          <SidebarMenuButton
            asChild
            tooltip={item.title}
            isActive={isActive}
          >
            <Link
              href={item.url}
              title={item.title}
            >
              {item.icon && <item.icon />}
              <span>{item.title}</span>
            </Link>
          </SidebarMenuButton>
        )}
        {item.items?.length ? (
          <Fragment>
            <CollapsibleTrigger asChild>
              <SidebarMenuAction className="cursor-pointer data-[state=open]:rotate-90">
                <ChevronRight />
                <span className="sr-only">Toggle</span>
              </SidebarMenuAction>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarMenuSub>
                {item.items.map((subItem) => (
                  <NestedMenuItem
                    key={subItem.title}
                    item={subItem}
                    currentPath={currentUrl}
                    isMobile={isMobile}
                  />
                ))}
              </SidebarMenuSub>
            </CollapsibleContent>
          </Fragment>
        ) : null}
      </SidebarMenuItem>
    </Collapsible>
  );
};

export const NavMain = ({
  currentUrl,
  menuGroups,
  isMobile,
}: {
  currentUrl: string;
  menuGroups: MenuGroupData[];
  isMobile?: boolean;
}) => {
  return (
    <Fragment>
      {menuGroups?.map((menuGroup) => (
        <SidebarGroup key={menuGroup.group}>
          {menuGroup.group ? (
            <SidebarGroupLabel>{menuGroup.group}</SidebarGroupLabel>
          ) : null}
          <SidebarMenu>
            {menuGroup.items.map((item) => {
              return (
                <CollapsibleMenuGroup
                  key={item.url || item.title}
                  item={item}
                  currentUrl={currentUrl}
                  isMobile={isMobile}
                />
              );
            })}
          </SidebarMenu>
        </SidebarGroup>
      ))}
    </Fragment>
  );
};
