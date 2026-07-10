import { createLazyRoute, Link } from "@tanstack/react-router";
import {
  CircleCheckIcon,
  CircleDashedIcon,
  CirclePlusIcon,
  MoreHorizontalIcon,
  ShieldCheckIcon,
} from "lucide-react";

import { PopConfirm } from "@/components/fsui/fscommon/pop-confirm";
import { useSetPageInfo } from "@/components/fsui/fslayout";
import {
  ContentList as FsContentListPage,
  ContentListMetaLine,
} from "@/components/fsui/fspage-content-list";
import { UuidCell } from "@/components/fsui/fspage-content-list/uuid-cell";
import { FsTableColumnHeader } from "@/components/fsui/fstable/column-header";
import { TimestampCell } from "@/components/fsui/fstable/timestamp-cell";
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
import {
  useFilterSearchParam,
  usePaginationSearchParams,
} from "@/hooks/use-list-search-params";

import type { ColumnDef } from "@tanstack/react-table";
import type { Role } from "fastschema";

const rolesListRouteId = "/privateRoute/roles/" as const;

export const RolesListPage = () => {
  const [pagination, setPagination] = usePaginationSearchParams();
  const [filter, setFilter] = useFilterSearchParam();

  const createButton = (
    <Button
      size="sm"
      asChild
    >
      <Link to="/roles/create">
        <CirclePlusIcon />
        Create
      </Link>
    </Button>
  );

  useSetPageInfo({
    title: "Roles & Permissions",
    metaItems: <ContentListMetaLine schemaName="role" />,
    breadcrumbs: [{ title: "Roles", href: "/roles" }],
    actions: createButton,
  });

  return (
    <FsContentListPage<Role>
      key="role"
      schemaName="role"
      filter={filter ?? undefined}
      initialPagination={pagination}
      createButton={createButton}
      enableDelete={false}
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
            size: 140,
            header: ({ column }) => <FsTableColumnHeader column={column} />,
            cell: ({ row, getValue }) => (
              <UuidCell
                value={getValue<string>()}
                href={`/roles/edit?id=${row.original.id}`}
              />
            ),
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
                  className="text-primary inline-block max-w-full min-w-0 overflow-hidden font-medium text-ellipsis whitespace-nowrap hover:underline"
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
            accessorKey: "created_at",
            size: 120,
            header: ({ column }) => <FsTableColumnHeader column={column} />,
            cell: ({ getValue }) => <TimestampCell value={getValue<string>()} />,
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
