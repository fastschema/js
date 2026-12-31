import {
  Archive,
  Book,
  CalendarClock,
  CircleGauge,
  DatabaseZap,
  FilePlay,
  KeyRound,
  Package,
  ScrollText,
  // Send, // used by the hidden "Feedback" item (see secondaryMenuGroups)
  ShieldCheck,
  UserRound,
  Webhook,
} from "lucide-react";

import { buildContentMenuItems } from "./content-menu-grouping";

import type { MenuGroupData } from "@/components/fsui/fslayout";
import type { SchemaDefinition } from "fastschema";

export const getSidebarMenuGroups = (
  schemas: SchemaDefinition[],
  {
    isRoot,
    hasWebhooks,
    hasJobs,
    hasBackups,
  }: {
    isRoot: boolean;
    hasWebhooks: boolean;
    hasJobs: boolean;
    hasBackups: boolean;
  },
) => {
  const mainMenuGroups: MenuGroupData[] = [
    {
      // Empty label: the primary nav is self-evident, so it renders unlabeled.
      group: "",
      items: [
        {
          title: "Dashboard",
          url: "/",
          icon: CircleGauge,
        },
        {
          title: "Content",
          // url: "/content",
          icon: DatabaseZap,
          // Schemas are grouped by leading-word prefix into collapsible
          // sections to keep the menu navigable at high schema counts.
          items: buildContentMenuItems(schemas),
        },
        {
          title: "Files",
          url: "/files",
          icon: FilePlay,
        },
      ],
    },
    {
      group: "Settings",
      items: [
        {
          title: "Schemas",
          url: "/schemas",
          icon: Package,
        },
        {
          title: "Users",
          url: "/users",
          icon: UserRound,
        },
        {
          title: "Roles & Permissions",
          url: "/roles",
          icon: ShieldCheck,
        },
        // The server lets only root users manage them.
        ...(isRoot
          ? [{ title: "API Keys", url: "/api-keys", icon: KeyRound }]
          : []),
        ...(hasWebhooks
          ? [{ title: "Webhooks", url: "/webhooks", icon: Webhook }]
          : []),
        ...(hasJobs
          ? [{ title: "Jobs", url: "/jobs", icon: CalendarClock }]
          : []),
        ...(hasBackups
          ? [{ title: "Backups", url: "/backups", icon: Archive }]
          : []),
        {
          title: "Activity",
          url: "/activity",
          icon: ScrollText,
        },
      ],
    },
  ];

  const secondaryMenuGroups: MenuGroupData[] = [
    {
      group: "Support",
      items: [
        {
          title: "Documentation",
          url: "https://fastschema.com",
          icon: Book,
        },
        // Feedback item hidden (kept for future use):
        // {
        //   title: "Feedback",
        //   url: "#",
        //   icon: Send,
        // },
      ],
    },
  ];

  return {
    main: mainMenuGroups,
    secondary: secondaryMenuGroups,
  };
};
