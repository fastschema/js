import { Link } from "@tanstack/react-router";
import { MoreHorizontalIcon } from "lucide-react";

import { Time } from "@/components/fsui/fscommon";
import { TimestampCell } from "@/components/fsui/fstable/timestamp-cell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import type { ColumnDef } from "@tanstack/react-table";
import type { ApiKey, ApiKeyStatus } from "fastschema";

const STATUS_VARIANTS = {
  active: "success",
  expired: "secondary",
  revoked: "outline",
} as const satisfies Record<ApiKeyStatus, string>;

const RoleBadges = ({ apiKey: { roles, role_ids } }: { apiKey: ApiKey }) => {
  const deleted = role_ids.length - roles.length;
  return (
    <div className="flex min-w-0 flex-wrap gap-1">
      {roles.map((role) =>
        role.root ? (
          <Badge
            key={role.id}
            variant="outline"
            className="text-muted-foreground line-through"
            title="This is a root role now, so the key does not have it"
          >
            {role.name}
          </Badge>
        ) : (
          <Badge
            key={role.id}
            variant="secondary"
          >
            {role.name}
          </Badge>
        ),
      )}
      {deleted > 0 && (
        <span className="text-muted-foreground text-xs">{deleted} deleted</span>
      )}
    </div>
  );
};

export const apiKeyColumns = (
  onRevoke: (key: ApiKey) => void,
): ColumnDef<ApiKey>[] => [
  {
    accessorKey: "name",
    header: "Name",
    size: 220,
    enableHiding: false,
    cell: ({ row }) => (
      <div className="min-w-0">
        <div
          className="truncate font-medium"
          title={row.original.name}
        >
          {row.original.name}
        </div>
        <div className="text-muted-foreground truncate font-mono text-xs">
          fsk_{row.original.key_id}_...
        </div>
      </div>
    ),
  },
  {
    accessorKey: "status",
    header: "State",
    size: 90,
    cell: ({ row }) => (
      <Badge variant={STATUS_VARIANTS[row.original.status]}>
        {row.original.status}
      </Badge>
    ),
  },
  {
    accessorKey: "roles",
    header: "Roles",
    size: 190,
    cell: ({ row }) => <RoleBadges apiKey={row.original} />,
  },
  {
    accessorKey: "creator",
    header: "Creator",
    size: 120,
    cell: ({ row }) => (
      <span className="truncate">
        {row.original.creator?.username ?? (
          <span className="text-muted-foreground">deleted user</span>
        )}
      </span>
    ),
  },
  {
    accessorKey: "created_at",
    header: "Created",
    size: 110,
    cell: ({ row }) => <TimestampCell value={row.original.created_at} />,
  },
  {
    accessorKey: "last_used_at",
    header: "Last used",
    size: 150,
    cell: ({ row }) => (
      <div className="text-muted-foreground min-w-0 text-xs">
        <Time
          value={row.original.last_used_at}
          format="relative"
          fallback="never"
        />
        {row.original.last_used_ip && (
          <div className="truncate font-mono">{row.original.last_used_ip}</div>
        )}
      </div>
    ),
  },
  {
    accessorKey: "expires_at",
    header: "Expires",
    size: 110,
    cell: ({ row }) => <TimestampCell value={row.original.expires_at} />,
  },
  {
    id: "actions",
    header: "",
    size: 60,
    enableHiding: false,
    cell: ({ row }) => (
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Open menu of ${row.original.name}`}
          >
            <MoreHorizontalIcon />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem asChild>
            <Link
              to="/activity"
              search={{ actor_type: "api_key", actor: row.original.id }}
            >
              Show activity
            </Link>
          </DropdownMenuItem>
          {row.original.status !== "revoked" && (
            <DropdownMenuItem
              variant="destructive"
              onSelect={() => onRevoke(row.original)}
            >
              Revoke
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    ),
  },
];
