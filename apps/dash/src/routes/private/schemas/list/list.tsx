import { createLazyRoute, Link } from "@tanstack/react-router";
import { useFastSchema } from "fastschema/react";
import { CirclePlus } from "lucide-react";

import { PageHeaderMeta, useSetPageInfo } from "@/components/fsui/fslayout";
import { FsTable } from "@/components/fsui/fstable/fstable";
import { Button } from "@/components/ui/button";

import { useSchemaColumns } from "../_components/columns";
import { schemaCreateRoute } from "../create";

export const SchemasPage = () => {
  const columns = useSchemaColumns();
  const { fastschema } = useFastSchema();
  const { appConfig } = fastschema.state();
  const schemaCount = appConfig?.schemas.length ?? 0;
  useSetPageInfo({
    title: "Schemas Settings",
    metaItems: (
      <PageHeaderMeta>
        <span>
          {schemaCount} {schemaCount === 1 ? "schema" : "schemas"}
        </span>
      </PageHeaderMeta>
    ),
    breadcrumbs: [{ title: "Schemas", href: "/schemas" }],
    actions: (
      <Button
        size="sm"
        variant="outline"
        className="cursor-pointer border-dashed"
        asChild
      >
        <Link to={schemaCreateRoute.to}>
          <CirclePlus className="h-4 w-4" />
          Create Schema
        </Link>
      </Button>
    ),
  });

  return (
    <FsTable
      columns={columns}
      data={(appConfig?.schemas ?? []).filter((s) => !s.is_junction_schema)}
    />
  );
};

export const schemasListLazyRoute = createLazyRoute("/privateRoute/schemas/")({
  component: SchemasPage,
});
