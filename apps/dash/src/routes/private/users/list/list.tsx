import { createLazyRoute, Link } from "@tanstack/react-router";
import { formatDate } from "date-fns";
import {
  CircleCheckIcon,
  CircleDashedIcon,
  CirclePlusIcon,
  MoreHorizontalIcon,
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
import type { Filter, User } from "fastschema";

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

const usersListRouteId = "/privateRoute/users/" as const;

export const UsersListPage = () => {
  const [pagination, setPagination] = usePaginationSearchParams();
  const [filter, setFilter] = useFilterSearchParam();

  useSetPageInfo({
    title: "Users",
    breadcrumbs: [{ title: "Users", href: "/users" }],
  });

  return (
    <FsContentListPage<User>
      key="user"
      schemaName="user"
      filter={filter ?? undefined}
      initialPagination={pagination}
      createButton={
        <Button
          size="sm"
          variant="outline"
          asChild
        >
          <Link to="/users/create">
            <CirclePlusIcon />
            Create
          </Link>
        </Button>
      }
      createEditLink={(id) => `/users/edit?id=${id}`}
      onFilterChange={(newFilter) => {
        setFilter(newFilter ?? null);
        setPagination({ page: 1, limit: pagination.limit });
      }}
      onPaginationChange={(page, limit) => {
        setPagination({ page, limit });
      }}
      createColumns={() => {
        const columns: ColumnDef<User>[] = [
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
            size: 150,
            header: ({ column }) => <FsTableColumnHeader column={column} />,
            cell: ({ row, getValue }) => {
              const id = row.original.id;
              return (
                <Link
                  className="text-primary inline-block max-w-full overflow-hidden font-medium text-ellipsis whitespace-nowrap hover:underline"
                  to="/users/edit"
                  search={{ id }}
                  title={`Edit ${row.original.username || row.original.email}`}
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
            accessorKey: "username",
            size: 220,
            header: ({ column }) => <FsTableColumnHeader column={column} />,
            cell: ({ row, getValue }) => {
              const id = row.original.id;
              return (
                <Link
                  className="text-primary inline-block max-w-full overflow-hidden font-medium text-ellipsis whitespace-nowrap hover:underline"
                  to="/users/edit"
                  search={{ id }}
                  title={`Edit ${row.original.username || row.original.email}`}
                >
                  {getValue<string>() || "-"}
                </Link>
              );
            },
          },
          {
            enableSorting: true,
            enableHiding: false,
            enableResizing: true,
            accessorKey: "email",
            size: 220,
            header: ({ column }) => <FsTableColumnHeader column={column} />,
            cell: ({ getValue }) => {
              return getValue<string>();
            },
          },
          {
            enableSorting: false,
            enableHiding: false,
            enableResizing: true,
            accessorKey: "active",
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
            accessorKey: "roles",
            size: 80,
            header: ({ column }) => <FsTableColumnHeader column={column} />,
            cell: ({ getValue }) => {
              const roles = getValue<object[]>();
              return <Badge>{roles?.length ?? 0}</Badge>;
            },
          },
          {
            enableSorting: true,
            enableHiding: false,
            enableResizing: true,
            accessorKey: "created_at",
            size: 200,
            header: ({ column }) => <FsTableColumnHeader column={column} />,
            cell: ({ getValue }) => {
              const value = getValue<string>();
              if (!value) return "-";
              return (
                <div className="text-sm">
                  {formatDate(new Date(value), "PP pp")}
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
                          to="/users/edit"
                          search={{ id: row.original.id }}
                        >
                          Edit
                        </Link>
                      </DropdownMenuItem>
                      <PopConfirm modal>
                        <DropdownMenuItem
                          className="cursor-pointer"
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

export const usersListLazyRoute = createLazyRoute(usersListRouteId)({
  component: UsersListPage,
});
