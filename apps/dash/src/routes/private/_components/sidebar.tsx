import {
  Book,
  Bot,
  CableIcon,
  CircleGauge,
  DatabaseZap,
  FilePlay,
  Info,
  Package,
  Send,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import { slugToTitle } from "@/components/fsui/fscommon";

import type { MenuGroupData } from "@/components/fsui/fslayout";
import type { SchemaDefinition } from "fastschema";

const sidebarExcludeSchemaNames = ["user", "role", "permission", "file"];

export const getSidebarMenuGroups = (schemas: SchemaDefinition[]) => {
  const mainMenuGroups: MenuGroupData[] = [
    {
      group: "Management",
      items: [
        {
          title: "Dashboard",
          url: "/",
          icon: CircleGauge,
        },
        {
          title: "About",
          url: "/about",
          icon: Info,
        },
        {
          title: "Content",
          // url: "/content",
          icon: DatabaseZap,
          items:
            schemas
              .filter(
                (schema) =>
                  !schema.is_junction_schema &&
                  !sidebarExcludeSchemaNames.includes(schema.name),
              )
              .map((schema) => ({
                title: slugToTitle(schema.name),
                url: `/content/${schema.name}`,
                // actions: [
                //   {
                //     key: "view-project",
                //     element: (
                //       <Fragment>
                //         <Folder className="text-muted-foreground" />
                //         <span>View Project</span>
                //       </Fragment>
                //     ),
                //   },
                //   {
                //     key: "share-project",
                //     element: (
                //       <Fragment>
                //         <Share className="text-muted-foreground" />
                //         <span>Share Project</span>
                //       </Fragment>
                //     ),
                //   },
                //   {
                //     key: "delete-project",
                //     element: (
                //       <Fragment>
                //         <Trash2 className="text-muted-foreground" />
                //         <span>Delete Project</span>
                //       </Fragment>
                //     ),
                //   },
                // ],
              })) || [],
        },
        {
          title: "Files",
          url: "/files",
          icon: FilePlay,
        },
      ],
    },
    {
      group: "Tools",
      items: [
        {
          title: "AI Agent",
          url: "/agent",
          icon: Bot,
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
          title: "Diagram",
          url: "/schemas/diagram",
          icon: CableIcon,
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
      ],
    },
  ];

  const secondaryMenuGroups: MenuGroupData[] = [
    {
      group: "Support",
      items: [
        {
          title: "Documentation",
          url: "#",
          icon: Book,
        },
        {
          title: "Feedback",
          url: "#",
          icon: Send,
        },
      ],
    },
  ];

  return {
    main: mainMenuGroups,
    secondary: secondaryMenuGroups,
  };
};
