
import { useFastSchema } from "fastschema/react";
import {
  BadgeCheck,
  ChevronsUpDown,
  LifeBuoy,
  LogOut,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { getGlobalNavigateFunction } from "@/components/fsui/fscommon";

import { ThemeToggle } from "./theme-toggle";

export function NavUser() {
  const { isMobile } = useSidebar();
  const { fastschema } = useFastSchema();
  const { authUser } = fastschema.state();
  const navigate = getGlobalNavigateFunction();

  const name =
    authUser?.first_name && authUser?.last_name
      ? `${authUser.first_name} ${authUser.last_name}`
      : authUser?.username || authUser?.email || "User";
  const shortName = name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground cursor-pointer"
            >
              <Avatar className="h-8 w-8 rounded-lg">
                <AvatarImage
                  // src={authUser.avatar}
                  alt={name}
                />
                <AvatarFallback className="rounded-lg">
                  {shortName}
                </AvatarFallback>
              </Avatar>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">{name}</span>
                <span className="truncate text-xs">{authUser?.email}</span>
              </div>
              <ChevronsUpDown className="ml-auto size-4" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuLabel className="p-0 font-normal">
              <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                <Avatar className="h-8 w-8 rounded-lg">
                  <AvatarImage
                    // src={authUser?.avatar}
                    alt={name}
                  />
                  <AvatarFallback className="rounded-lg">
                    {shortName}
                  </AvatarFallback>
                </Avatar>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">{name}</span>
                  <span className="truncate text-xs">{authUser?.email}</span>
                </div>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem
                className="cursor-pointer"
                onClick={() => {
                  // Open the signed-in user's own record in the existing
                  // user-edit screen; skip when the id is unavailable.
                  if (authUser?.id !== undefined) {
                    navigate(`/users/edit?id=${authUser.id}`);
                  }
                }}
              >
                <BadgeCheck />
                Account
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <ThemeToggle />
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem
                asChild
                className="cursor-pointer"
              >
                <a
                  href="https://fastschema.com/docs"
                  target="_blank"
                  rel="noreferrer"
                >
                  <LifeBuoy />
                  Help
                </a>
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="cursor-pointer"
              onClick={async () => {
                await fastschema.auth().logout();
                navigate("/login");
              }}
            >
              <LogOut />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
      {/* The mobile sidebar is an overlay, so its own toggle would sit on top of
          the thing it closes. The header keeps that trigger instead. */}
      <SidebarMenuItem className="hidden md:flex md:justify-center">
        <SidebarTrigger className="cursor-pointer" />
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
