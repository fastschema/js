import { Badge } from "@/components/ui/badge";

import type { Webhook, WebhookDeliveryStatus } from "fastschema";

const DELIVERY_VARIANTS = {
  pending: "secondary",
  success: "success",
  failed: "destructive",
} as const satisfies Record<WebhookDeliveryStatus, string>;

export const DeliveryBadge = ({
  status,
}: {
  status: WebhookDeliveryStatus;
}) => <Badge variant={DELIVERY_VARIANTS[status]}>{status}</Badge>;

export const WebhookBadge = ({
  webhook: { active, failures },
}: {
  webhook: Webhook;
}) => {
  if (!active) return <Badge variant="outline">off</Badge>;
  if (failures > 0) return <Badge variant="destructive">failing</Badge>;
  return <Badge variant="success">active</Badge>;
};
