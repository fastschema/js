import type { IRequest } from "./request";
import type {
  Webhook,
  WebhookCreateData,
  WebhookDelivery,
  WebhookDeliveryList,
  WebhookDeliveryParams,
  WebhookList,
  WebhookWithSecret,
} from "./types";

const pathOf = (id: string) => `/webhook/${encodeURIComponent(id)}`;
const deliveryPath = (id: string) =>
  `/webhook/delivery/${encodeURIComponent(id)}`;

/**
 * Manages the webhooks. The server allows this to signed in root users only, and
 * only if webhooks are on.
 */
export class Webhooks {
  constructor(private request: IRequest) {}

  /** Lists all webhooks with the newest first. */
  async list(): Promise<WebhookList> {
    return this.request.get<WebhookList>("/webhook");
  }

  /** Creates a webhook. Its secret is in this answer only. */
  async create(data: WebhookCreateData): Promise<WebhookWithSecret> {
    return this.request.post<WebhookWithSecret>("/webhook", { data });
  }

  /** Changes the given fields. */
  async update(id: string, data: Partial<WebhookCreateData>): Promise<Webhook> {
    return this.request.put<Webhook>(pathOf(id), { data });
  }

  /** Deletes a webhook with its deliveries. */
  async delete(id: string): Promise<Webhook> {
    return this.request.delete<Webhook>(pathOf(id));
  }

  /**
   * Replaces the secret. The new one is in this answer only. Messages are signed
   * with both secrets for 24 hours.
   */
  async rotate(id: string): Promise<WebhookWithSecret> {
    return this.request.post<WebhookWithSecret>(`${pathOf(id)}/rotate`);
  }

  /** Sends a test message and waits for the result. */
  async test(id: string): Promise<WebhookDelivery> {
    return this.request.post<WebhookDelivery>(`${pathOf(id)}/test`);
  }

  /** Lists the deliveries with the newest first. */
  async deliveries(
    params: WebhookDeliveryParams = {},
  ): Promise<WebhookDeliveryList> {
    const query = new URLSearchParams();
    for (const [name, value] of Object.entries(params)) {
      if (value !== undefined) query.set(name, String(value));
    }
    const search = query.toString();
    return this.request.get<WebhookDeliveryList>(
      search ? `/webhook/delivery?${search}` : "/webhook/delivery",
    );
  }

  /** Returns a delivery with the message and the answer. */
  async delivery(id: string): Promise<WebhookDelivery> {
    return this.request.get<WebhookDelivery>(deliveryPath(id));
  }

  /** Sends a message again, with the same ID and content. */
  async resend(id: string): Promise<WebhookDelivery> {
    return this.request.post<WebhookDelivery>(`${deliveryPath(id)}/resend`);
  }
}
