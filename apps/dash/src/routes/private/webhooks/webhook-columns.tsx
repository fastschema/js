import { Link } from "@tanstack/react-router";
import { MoreHorizontalIcon } from "lucide-react";

import { Time } from "@/components/fsui/fscommon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { WebhookBadge } from "./webhook-badges";
import { ALL_SCHEMAS, WEBHOOK_EVENTS } from "./webhook-utils";

import type { ColumnDef } from "@tanstack/react-table";
import type { Webhook } from "fastschema";

export interface WebhookActions {
  onEdit: (webhook: Webhook) => void;
  onTest: (webhook: Webhook) => void;
  onToggle: (webhook: Webhook) => void;
  onRotate: (webhook: Webhook) => void;
  onDelete: (webhook: Webhook) => void;
}

const StateCell = ({ webhook }: { webhook: Webhook }) => (
  <div className="min-w-0 space-y-1">
    <WebhookBadge webhook={webhook} />
    {webhook.disabled_reason ? (
      <p className="text-muted-foreground text-xs whitespace-normal">
        {webhook.disabled_reason}
      </p>
    ) : (
      webhook.failures > 0 && (
        <p className="text-muted-foreground text-xs whitespace-normal">
          No success since{" "}
          <Time
            value={webhook.failing_since}
            format="datetime"
          />
        </p>
      )
    )}
  </div>
);

export const webhookColumns = (
  actions: WebhookActions,
): ColumnDef<Webhook>[] => [
  {
    accessorKey: "name",
    header: "Name",
    size: 280,
    enableHiding: false,
    cell: ({ row }) => (
      <div className="min-w-0">
        <div
          className="truncate font-medium"
          title={row.original.name}
        >
          {row.original.name}
        </div>
        <div
          className="text-muted-foreground truncate font-mono text-xs"
          title={row.original.url}
        >
          {row.original.url}
        </div>
      </div>
    ),
  },
  {
    accessorKey: "active",
    header: "State",
    size: 200,
    cell: ({ row }) => <StateCell webhook={row.original} />,
  },
  {
    accessorKey: "schemas",
    header: "Schemas",
    size: 180,
    cell: ({ row }) => (
      <div className="flex min-w-0 flex-wrap gap-1">
        {row.original.schemas.map((name) => (
          <Badge
            key={name}
            variant="secondary"
            className={name === ALL_SCHEMAS ? undefined : "font-mono"}
          >
            {name === ALL_SCHEMAS ? "All schemas" : name}
          </Badge>
        ))}
      </div>
    ),
  },
  {
    accessorKey: "events",
    header: "Events",
    size: 170,
    cell: ({ row }) => (
      <span className="text-sm whitespace-normal">
        {WEBHOOK_EVENTS.filter(({ value }) =>
          row.original.events.includes(value),
        )
          .map(({ label }) => label)
          .join(", ")}
      </span>
    ),
  },
  {
    id: "actions",
    header: "",
    size: 60,
    enableHiding: false,
    cell: ({ row: { original: webhook } }) => (
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Open menu of ${webhook.name}`}
          >
            <MoreHorizontalIcon />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => actions.onEdit(webhook)}>
            Edit
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link
              to="/webhooks/deliveries"
              search={{ webhook: webhook.id }}
            >
              Show deliveries
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => actions.onTest(webhook)}>
            Send a test
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => actions.onToggle(webhook)}>
            {webhook.active ? "Turn off" : "Turn on"}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => actions.onRotate(webhook)}>
            Rotate the secret
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => actions.onDelete(webhook)}
          >
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    ),
  },
];
