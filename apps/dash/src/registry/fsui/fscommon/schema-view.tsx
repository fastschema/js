import {
  Columns2,
  Columns3,
  PanelLeft,
  PanelRight,
  Square,
} from "lucide-react";

import type { ComponentProps, ReactNode } from "react";

export type SchemaViewType<
  TZones extends Record<string, string> = Record<string, string>,
> = {
  id: string;
  name: string;
  icon: ReactNode;
  zones: TZones;
  render: (
    props: ComponentProps<"div"> & {
      zones: Record<keyof TZones, ReactNode>;
    },
  ) => ReactNode;
};

export type ViewType = SchemaViewType<Record<string, string>>;

export const defineLayout = <TZones extends Record<string, string>>(
  layout: SchemaViewType<TZones>,
): SchemaViewType<TZones> => {
  return layout;
};

export const getDefaultZone = <
  TView extends SchemaViewType<Record<string, string>>,
>(
  view: TView,
): keyof TView["zones"] => {
  if ("main" in view.zones) {
    return "main" as keyof TView["zones"];
  }
  return Object.keys(view.zones)[0] as keyof TView["zones"];
};

export const ViewRightSidebar = defineLayout({
  id: "view-right-sidebar",
  name: "View Right Sidebar",
  icon: <PanelRight />,
  zones: {
    main: "Main Section",
    "right-sidebar": "Right Sidebar Section",
  },
  render: ({ zones, ...props }) => (
    <div
      {...props}
      className="grid gap-3 lg:grid-cols-3 lg:gap-4"
    >
      <div className="lg:col-span-2">{zones["main"]}</div>
      <div className="lg:col-span-1">{zones["right-sidebar"]}</div>
    </div>
  ),
});

export const ViewLeftSidebar = defineLayout({
  id: "view-left-sidebar",
  name: "View Left Sidebar",
  icon: <PanelLeft />,
  zones: {
    "left-sidebar": "Left Sidebar Section",
    main: "Main Section",
  },
  render: ({ zones, ...props }) => (
    <div
      {...props}
      className="grid gap-3 lg:grid-cols-3 lg:gap-4"
    >
      <div className="lg:col-span-1">{zones["left-sidebar"]}</div>
      <div className="lg:col-span-2">{zones["main"]}</div>
    </div>
  ),
});

export const ViewFullWidth = defineLayout({
  id: "layout-full-width",
  name: "Layout Full Width",
  icon: <Square />,
  zones: {
    main: "Main Section",
  },
  render: ({ zones, ...props }) => (
    <div
      {...props}
      className="w-full"
    >
      {zones["main"]}
    </div>
  ),
});

export const ViewTwoColumn = defineLayout({
  id: "layout-two-column",
  name: "Layout Two Column",
  icon: <Columns2 />,
  zones: {
    left: "Left Section",
    right: "Right Section",
  },
  render: ({ zones, ...props }) => (
    <div
      {...props}
      className="grid gap-3 lg:grid-cols-2 lg:gap-4"
    >
      <div>{zones["left"]}</div>
      <div>{zones["right"]}</div>
    </div>
  ),
});

export const ViewThreeColumn = defineLayout({
  id: "layout-three-column",
  name: "Layout Three Column",
  icon: <Columns3 />,
  zones: {
    left: "Left Section",
    center: "Center Section",
    right: "Right Section",
  },
  render: ({ zones, ...props }) => (
    <div
      {...props}
      className="grid gap-3 lg:grid-cols-3 lg:gap-4"
    >
      <div>{zones["left"]}</div>
      <div>{zones["center"]}</div>
      <div>{zones["right"]}</div>
    </div>
  ),
});

export const schemaContentViews = [
  ViewRightSidebar,
  ViewLeftSidebar,
  ViewFullWidth,
  ViewTwoColumn,
  ViewThreeColumn,
] as const;
