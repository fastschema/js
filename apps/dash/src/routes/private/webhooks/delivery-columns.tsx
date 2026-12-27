import { shortenUuid, Time } from "@/components/fsui/fscommon";
import { Button } from "@/components/ui/button";

import { DeliveryBadge } from "./webhook-badges";

import type { ColumnDef } from "@tanstack/react-table";
import type { WebhookDelivery } from "fastschema";

export const deliveryColumns = (
  names: Record<string, string>,
  onSelect: (id: string) => void,
): ColumnDef<WebhookDelivery>[] => [
  {
    accessorKey: "created_at",
    header: "Time",
    size: 190,
    cell: ({ row }) => (
      <span className="whitespace-nowrap">
        <Time
          value={row.original.created_at}
          format="datetime"
        />
      </span>
    ),
  },
  {
    accessorKey: "webhook_id",
    header: "Webhook",
    size: 160,
    cell: ({ row: { original } }) => (
      <span className="block truncate">
        {names[original.webhook_id] ?? shortenUuid(original.webhook_id)}
      </span>
    ),
  },
  {
    accessorKey: "event",
    header: "Event",
    size: 200,
    cell: ({ row: { original } }) => (
      <div className="min-w-0">
        <div className="truncate">{original.event}</div>
        {original.schema && (
          <div
            className="text-muted-foreground truncate font-mono text-xs"
            title={original.record_id}
          >
            {original.schema} {shortenUuid(original.record_id)}
          </div>
        )}
      </div>
    ),
  },
  {
    accessorKey: "status",
    header: "State",
    size: 90,
    cell: ({ row }) => <DeliveryBadge status={row.original.status} />,
  },
  {
    accessorKey: "attempts",
    header: "Attempts",
    size: 80,
  },
  {
    accessorKey: "response_status",
    header: "Answer",
    size: 200,
    cell: ({ row: { original } }) => (
      <span
        className="block truncate"
        title={original.error || undefined}
      >
        {original.error || original.response_status || "-"}
      </span>
    ),
  },
  {
    id: "details",
    header: "",
    size: 90,
    enableHiding: false,
    cell: ({ row }) => (
      <Button
        size="sm"
        variant="ghost"
        onClick={() => onSelect(row.original.id)}
      >
        Details
      </Button>
    ),
  },
];
