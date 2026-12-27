import type { IRequest } from "./request";
import type {
  ApiKey,
  ApiKeyCreateData,
  ApiKeyCreated,
  ApiKeyList,
} from "./types";

/** Manages the API keys. The server allows this to signed in root users only. */
export class ApiKeys {
  constructor(private request: IRequest) {}

  /** Lists the keys with the newest first. */
  async list(params: { page?: number; limit?: number } = {}) {
    const query = new URLSearchParams();
    for (const [name, value] of Object.entries(params)) {
      if (value !== undefined) query.set(name, String(value));
    }
    const search = query.toString();
    return this.request.get<ApiKeyList>(
      search ? `/api-key?${search}` : "/api-key",
    );
  }

  /** Creates a key. The server shows it in this answer only. */
  async create(data: ApiKeyCreateData): Promise<ApiKeyCreated> {
    return this.request.post<ApiKeyCreated>("/api-key", { data });
  }

  /** Ends a key. It stays in the list and cannot be used again. */
  async revoke(id: string): Promise<ApiKey> {
    return this.request.delete<ApiKey>(`/api-key/${encodeURIComponent(id)}`);
  }
}
