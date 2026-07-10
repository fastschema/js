import { ChevronRight, MoreHorizontal, type LucideIcon } from "lucide-react";
import { Fragment } from "react";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenuAction,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar";
import { getGlobalLinkComponent } from "@/components/fsui/fscommon";

import type { ReactNode } from "react";

export interface MenuGroupData {
  group: string;
  items: MenuItemData[];
}

export interface MenuItemData {
  title: string;
  url?: string;
  icon?: LucideIcon;
  isActive?: boolean;
  items?: MenuItemData[];
  actions?: {
    key: string;
    element: ReactNode;
    onClick?: () => void;
  }[];
}

export const isActiveSidebarMenuItem = (
  item: MenuItemData,
  currentPath: string,
): boolean => {
  if (
    item.url !== undefined &&
    (item.url === currentPath ||
      (item.url !== "/" && currentPath.startsWith(item.url)))
  ) {
    return true;
  }

  if (item.items) {
    for (const subItem of item.items) {
      if (isActiveSidebarMenuItem(subItem, currentPath)) {
        return true;
      }
    }
  }

  return false;
};

/**
 * The same tree, rendered inside a dropdown. A collapsed sidebar hides its
 * submenus, so an icon with children would otherwise be a dead click; this is
 * what the icon opens instead.
 */
export const MenuFlyoutItems = ({ items }: { items: MenuItemData[] }) => {
  const Link = getGlobalLinkComponent();

  return (
    <Fragment>
      {items.map((item) =>
        item.items?.length ? (
          <DropdownMenuSub key={item.title}>
            <DropdownMenuSubTrigger className="cursor-pointer">
              {item.title}
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <MenuFlyoutItems items={item.items} />
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        ) : (
          <DropdownMenuItem
            key={item.url ?? item.title}
            asChild
            className="cursor-pointer"
          >
            <Link
              href={item.url}
              title={item.title}
            >
              {item.title}
            </Link>
          </DropdownMenuItem>
        ),
      )}
    </Fragment>
  );
};

// Recursive component to render nested menu items
export const NestedMenuItem = ({
  item,
  currentPath,
  isMobile,
}: {
  item: MenuItemData;
  currentPath: string;
  isMobile?: boolean;
}) => {
  const Link = getGlobalLinkComponent();
  const isActive = isActiveSidebarMenuItem(item, currentPath);
  const actionsElement =
    (item?.actions?.length ?? 0) > 0 ? (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <SidebarMenuAction
            showOnHover
            className="cursor-pointer"
          >
            <MoreHorizontal />
            <span className="sr-only">More</span>
          </SidebarMenuAction>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          className="w-48"
          side={isMobile ? "bottom" : "right"}
          align={isMobile ? "end" : "start"}
        >
          {item?.actions?.map((action) => (
            <DropdownMenuItem
              key={action.key}
              onClick={action.onClick}
              className="cursor-pointer"
            >
              {action.element}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    ) : null;

  if (!item.items || item.items.length === 0) {
    return (
      <SidebarMenuSubItem>
        <SidebarMenuSubButton
          asChild
          isActive={isActive}
        >
          <Link href={item.url}>
            <span>{item.title}</span>
          </Link>
        </SidebarMenuSubButton>
        {actionsElement}
      </SidebarMenuSubItem>
    );
  }

  return (
    <SidebarMenuSubItem>
      <Collapsible defaultOpen={isActive}>
        <CollapsibleTrigger asChild>
          <SidebarMenuSubButton
            asChild
            isActive={isActive}
          >
            <Link href={item.url}>
              <span>{item.title}</span>
              <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
            </Link>
          </SidebarMenuSubButton>
        </CollapsibleTrigger>
        {/* Action menu is a sibling of the trigger: CollapsibleTrigger
            with `asChild` (Radix Slot) accepts only a single child. */}
        {actionsElement}
        <CollapsibleContent>
          <SidebarMenuSub>
            {item.items.map((subItem) => (
              <NestedMenuItem
                key={subItem.title}
                item={subItem}
                currentPath={currentPath}
              />
            ))}
          </SidebarMenuSub>
        </CollapsibleContent>
      </Collapsible>
    </SidebarMenuSubItem>
  );
};
