export type WebhookEvent =
  | "content.create"
  | "content.update"
  | "content.delete";

export interface Webhook {
  id: string;
  name: string;
  url: string;
  /** The names of the schemas, or "*" for all. */
  schemas: string[];
  events: WebhookEvent[];
  active: boolean;
  /** Why the server turned the webhook off, else empty. */
  disabled_reason: string;
  /** The number of failed attempts since the last success. */
  failures: number;
  failing_since: string | null;
  created_by: string | null;
  created_at: string | null;
  updated_at: string | null;
  /** Until then, messages are also signed with the secret before the last rotation. */
  previous_secret_until: string | null;
}

/** The answer to a creation or a rotation, the only ones with the secret. */
export interface WebhookWithSecret extends Webhook {
  secret: string;
}

export interface WebhookList {
  items: Webhook[];
}

export interface WebhookCreateData {
  name: string;
  url: string;
  /** The names of the schemas, or "*" for all. */
  schemas: string[];
  events: WebhookEvent[];
  /** True by default. */
  active?: boolean;
}

export type WebhookDeliveryStatus = "pending" | "success" | "failed";

export interface WebhookDelivery {
  /** Also the ID of the message, in the header webhook-id. */
  id: string;
  webhook_id: string;
  /** One of the events, or "webhook.test". */
  event: string;
  schema: string;
  record_id: string;
  status: WebhookDeliveryStatus;
  attempts: number;
  created_at: string;
  /** Only a pending delivery has one. */
  next_attempt_at: string | null;
  last_attempt_at: string | null;
  finished_at: string | null;
  /** The status of the last answer, or 0 if there was none. */
  response_status: number;
  duration_ms: number;
  error: string;
  /** The body of the request, only in the answer for a single delivery. */
  payload?: string;
  /** The start of the last answer, only in the answer for a single delivery. */
  response_body?: string;
}

export interface WebhookDeliveryList {
  total: number;
  per_page: number;
  current_page: number;
  last_page: number;
  items: WebhookDelivery[];
}

export interface WebhookDeliveryParams {
  /** The ID of a webhook. */
  webhook?: string;
  status?: WebhookDeliveryStatus;
  page?: number;
  /** 100 at most. */
  limit?: number;
}
