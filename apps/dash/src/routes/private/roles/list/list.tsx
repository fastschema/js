import { createLazyRoute, Link } from "@tanstack/react-router";
import { formatDate } from "date-fns";
import {
  CircleCheckIcon,
  CircleDashedIcon,
  CirclePlusIcon,
  MoreHorizontalIcon,
  ShieldCheckIcon,
} from "lucide-react";
import {
  parseAsInteger,
  parseAsJson,
  useQueryState,
  useQueryStates,
} from "nuqs";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PopConfirm } from "@/components/fsui/fscommon/pop-confirm";
import { useSetPageInfo } from "@/components/fsui/fslayout";
import { ContentList as FsContentListPage } from "@/components/fsui/fspage-content-list";
import { FsTableColumnHeader } from "@/components/fsui/fstable/column-header";

import type { ColumnDef } from "@tanstack/react-table";
import type { Filter, Role } from "fastschema";

const paginationParsers = {
  page: parseAsInteger.withDefault(1),
  limit: parseAsInteger.withDefault(10),
};
const paginationUrlKeys = {
  page: "page",
  limit: "limit",
};

export function usePaginationSearchParams() {
  return useQueryStates(paginationParsers, {
    urlKeys: paginationUrlKeys,
    history: "push",
  });
}

export function useFilterSearchParam() {
  return useQueryState(
    "filter",
    parseAsJson<Filter>((value) => value as Filter).withDefault(
      undefined as unknown as Filter,
    ),
  );
}

const rolesListRouteId = "/privateRoute/roles/" as const;

export const RolesListPage = () => {
  const [pagination, setPagination] = usePaginationSearchParams();
  const [filter, setFilter] = useFilterSearchParam();

  useSetPageInfo({
    title: "Roles & Permissions",
    breadcrumbs: [{ title: "Roles", href: "/roles" }],
  });

  return (
    <FsContentListPage<Role>
      key="role"
      schemaName="role"
      filter={filter ?? undefined}
      initialPagination={pagination}
      createButton={
        <Button
          size="sm"
          variant="outline"
          asChild
        >
          <Link to="/roles/create">
            <CirclePlusIcon />
            Create
          </Link>
        </Button>
      }
      createEditLink={(id) => `/roles/edit?id=${id}`}
      onFilterChange={(newFilter) => {
        setFilter(newFilter ?? null);
        setPagination({ page: 1, limit: pagination.limit });
      }}
      onPaginationChange={(page, limit) => {
        setPagination({ page, limit });
      }}
      createColumns={() => {
        const columns: ColumnDef<Role>[] = [
          {
            id: "select",
            size: 50,
            enableSorting: false,
            enableHiding: false,
            enableResizing: false,
            header: ({ table }) => (
              <div className="px-2">
                <Checkbox
                  checked={
                    table.getIsAllPageRowsSelected() ||
                    (table.getIsSomePageRowsSelected() && "indeterminate")
                  }
                  onCheckedChange={(value) =>
                    table.toggleAllPageRowsSelected(!!value)
                  }
                  aria-label="Select all"
                  className="translate-y-[2px] cursor-pointer"
                />
              </div>
            ),
            cell: ({ row }) => {
              return (
                <div className="px-2">
                  <Checkbox
                    checked={row.getIsSelected()}
                    onCheckedChange={(value) => row.toggleSelected(!!value)}
                    aria-label="Select row"
                    className="translate-y-[2px] cursor-pointer"
                  />
                </div>
              );
            },
          },
          {
            enableSorting: true,
            enableHiding: false,
            enableResizing: true,
            accessorKey: "id",
            size: 80,
            header: ({ column }) => <FsTableColumnHeader column={column} />,
            cell: ({ row, getValue }) => {
              const id = row.original.id;
              const editLink = `/roles/edit?id=${id}`;
              return (
                <Link
                  className="text-primary inline-block max-w-full overflow-hidden font-medium text-ellipsis whitespace-nowrap hover:underline"
                  to={editLink}
                  search={{ id }}
                  title={`Edit ${row.original.name}`}
                >
                  {getValue<string>()}
                </Link>
              );
            },
          },
          {
            enableSorting: true,
            enableHiding: false,
            enableResizing: true,
            accessorKey: "name",
            size: 200,
            header: ({ column }) => <FsTableColumnHeader column={column} />,
            cell: ({ row, getValue }) => {
              const id = row.original.id;
              const editLink = `/roles/edit`;
              return (
                <Link
                  className="text-primary inline-block max-w-full overflow-hidden font-medium text-ellipsis whitespace-nowrap hover:underline"
                  to={editLink}
                  search={{ id }}
                  title={`Edit ${row.original.name}`}
                >
                  {getValue<string>()}
                </Link>
              );
            },
          },
          {
            enableSorting: false,
            enableHiding: false,
            enableResizing: true,
            accessorKey: "root",
            size: 65,
            header: ({ column }) => <FsTableColumnHeader column={column} />,
            cell: ({ getValue }) => {
              return (
                <div>
                  {getValue<boolean>() ? (
                    <ShieldCheckIcon className="size-4" />
                  ) : (
                    <CircleDashedIcon className="size-4" />
                  )}
                </div>
              );
            },
          },
          {
            enableSorting: false,
            enableHiding: false,
            enableResizing: true,
            accessorKey: "system",
            size: 80,
            header: ({ column }) => <FsTableColumnHeader column={column} />,
            cell: ({ getValue }) => {
              return (
                <div>
                  {getValue<boolean>() ? (
                    <CircleCheckIcon className="size-4" />
                  ) : (
                    <CircleDashedIcon className="size-4" />
                  )}
                </div>
              );
            },
          },
          {
            enableResizing: false,
            enableSorting: false,
            accessorKey: "permissions",
            size: 110,
            header: ({ column }) => <FsTableColumnHeader column={column} />,
            cell: ({ getValue }) => {
              return <Badge>{getValue<object[]>().length}</Badge>;
            },
          },
          {
            enableResizing: false,
            enableSorting: false,
            accessorKey: "users",
            size: 60,
            header: ({ column }) => <FsTableColumnHeader column={column} />,
            cell: ({ getValue }) => {
              return <Badge>{getValue<object[]>().length}</Badge>;
            },
          },
          {
            enableSorting: true,
            enableHiding: false,
            enableResizing: true,
            accessorKey: "description",
            size: 250,
            header: ({ column }) => <FsTableColumnHeader column={column} />,
            cell: ({ getValue }) => {
              return getValue<string>();
            },
          },
          {
            enableSorting: true,
            enableHiding: false,
            enableResizing: true,
            accessorKey: "created_at",
            size: 130,
            header: ({ column }) => <FsTableColumnHeader column={column} />,
            cell: ({ getValue }) => {
              return (
                <div className="text-sm">
                  {formatDate(new Date(getValue<string>()), "PP pp")}
                </div>
              );
            },
          },
          {
            enableSorting: false,
            enableHiding: false,
            enableResizing: false,
            accessorKey: "actions",
            size: 100,
            header: ({ column }) => <FsTableColumnHeader column={column} />,
            cell: ({ row }) => {
              return (
                <DropdownMenu modal={false}>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      aria-label="Open menu"
                      size="icon-sm"
                    >
                      <MoreHorizontalIcon />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    className="w-40"
                    align="end"
                  >
                    <DropdownMenuGroup>
                      <DropdownMenuItem
                        asChild
                        className="cursor-pointer"
                      >
                        <Link
                          to="/roles/edit"
                          search={{ id: row.original.id }}
                        >
                          Edit
                        </Link>
                      </DropdownMenuItem>
                      <PopConfirm modal>
                        <DropdownMenuItem
                          className="cursor-pointer"
                          disabled={row.original.system}
                          onSelect={(e) => e.preventDefault()}
                        >
                          Delete
                        </DropdownMenuItem>
                      </PopConfirm>
                    </DropdownMenuGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              );
            },
          },
        ];

        return columns;
      }}
    />
  );
};

export const rolesListLazyRoute = createLazyRoute(rolesListRouteId)({
  component: RolesListPage,
});
