import { createLazyRoute, Link } from "@tanstack/react-router";
import { CirclePlus, List } from "lucide-react";
import { Fragment } from "react";

import { useSetPageInfo } from "@/components/fsui/fslayout";
import { SchemasDiagramPage } from "@/components/fsui/fspage-schema-diagram";
import { Button } from "@/components/ui/button";

const createEditLink = (schemaName: string) =>
  `/schemas/edit?schema=${encodeURIComponent(schemaName)}`;

export const DiagramPage = () => {
  useSetPageInfo({
    title: "Diagram",
    subtitle: "The schemas and their relations. Open a schema to change it.",
    breadcrumbs: [
      { title: "Schemas", href: "/schemas" },
      { title: "Diagram", href: "/schemas/diagram" },
    ],
    actions: (
      <Fragment>
        <Button
          size="sm"
          variant="outline"
          asChild
        >
          <Link to="/schemas">
            <List />
            List
          </Link>
        </Button>
        <Button
          size="sm"
          asChild
        >
          <Link to="/schemas/new">
            <CirclePlus />
            Create Schema
          </Link>
        </Button>
      </Fragment>
    ),
  });

  return <SchemasDiagramPage createEditLink={createEditLink} />;
};

export const schemasDiagramLazyRoute = createLazyRoute(
  "/privateRoute/schemas/diagram",
)({
  component: DiagramPage,
});
