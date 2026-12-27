import {
  Book,
  CircleGauge,
  DatabaseZap,
  FilePlay,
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
  hasWebhooks: boolean,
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
        ...(hasWebhooks
          ? [{ title: "Webhooks", url: "/webhooks", icon: Webhook }]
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
