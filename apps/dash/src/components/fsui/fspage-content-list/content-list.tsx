import {
  useContentList,
  useFastSchema,
  type RelationPickerProps,
} from "fastschema/react";
import { CirclePlusIcon } from "lucide-react";
import { Fragment } from "react/jsx-runtime";

import { Button } from "@/components/ui/button";
import {
  AlertError,
  getGlobalLinkComponent,
  Loading,
  titleCase,
} from "@/components/fsui/fscommon";
import { FsFilter } from "@/components/fsui/fsfilter";
import { FsTable } from "@/components/fsui/fstable/fstable";

import { useContentListColumns } from "./hooks/use-content-list-columns";
import { schemaError } from "./utils";

import type { ColumnDef } from "@tanstack/react-table";
import type { Entity, PKType, Schema } from "fastschema";
import type { ReactNode } from "react";

export type ContentListProps<T extends Entity> = Omit<
  RelationPickerProps,
  "relationField"
> & {
  filter?: Parameters<typeof useContentList>[0]["filter"];
  initialPagination: {
    page: number;
    limit: number;
  };
  createButton?: ReactNode;
  createEditLink?: (id: string | number) => string;
  onFilterChange?: (
    filter: Parameters<typeof useContentList>[0]["filter"],
  ) => void;
  onPaginationChange?: (page: number, limit: number) => void;
  createColumns?: (schema?: Schema) => ColumnDef<T>[];
};

export const ContentList = <T extends Entity>({
  schemaName,
  filter,
  initialPagination,
  createButton,
  createEditLink,
  onFilterChange,
  onPaginationChange,
  createColumns,
}: ContentListProps<T>) => {
  const Link = getGlobalLinkComponent();
  const { fastschema } = useFastSchema();
  const columns = useContentListColumns<T>({
    schemaName,
    createEditLink,
    createColumns,
  });
  const schema = fastschema.schema(schemaName, { strict: true });
  const label = titleCase(schemaName);

  const { result, isLoading, isFetching, error } = useContentList<T>({
    ...initialPagination,
    schemaName,
    filter,
  });

  if (error || !schema) {
    return <AlertError error={schemaError(schemaName, error)} />;
  }

  if (isLoading) {
    return <Loading />;
  }

  return (
    <Fragment>
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-col gap-1 px-1">
          <h2 className="text-xl font-semibold tracking-tight">{label} List</h2>
          <p className="text-muted-foreground">
            Manage your {label} entries here.
          </p>
        </div>
      </div>
      <div className="mt-5 px-1">
        <FsTable
          columns={columns}
          data={result?.items ?? []}
          className={isFetching ? "pointer-events-none opacity-50" : ""}
          pagination={{
            itemsPerPage: result?.per_page ?? 10,
            currentPage: result?.current_page || 1,
            totalItems: result?.total || 0,
            totalPages: result?.last_page || 1,
            onChange: onPaginationChange,
          }}
          getRowId={(originalRow) => {
            const pkColumn = schema?.definition().primary_field ?? "id";
            return originalRow[pkColumn] as PKType;
          }}
          actions={{
            left: (
              <div className="flex items-center justify-center gap-2">
                <FsFilter
                  schema={schema?.definition()}
                  value={filter}
                  onChange={onFilterChange}
                  storageKey={`content_${schemaName}`}
                  persist="localStorage"
                />
                {createButton || (
                  <Button
                    size="sm"
                    variant="outline"
                    asChild
                  >
                    <Link href={`/content/${schemaName}/create`}>
                      <CirclePlusIcon />
                      Create
                    </Link>
                  </Button>
                )}
              </div>
            ),
          }}
        />
      </div>
    </Fragment>
  );
};
