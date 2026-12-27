export type ApiKeyStatus = "active" | "expired" | "revoked";

/** A role of an API key. A role that became a root role gives the key nothing. */
export interface ApiKeyRole {
  id: string;
  name: string;
  root: boolean;
}

export interface ApiKey {
  id: string;
  name: string;
  /** The public part of the key, between the two underscores. */
  key_id: string;
  status: ApiKeyStatus;
  role_ids: string[];
  /** Roles that were deleted are only in role_ids. */
  roles: ApiKeyRole[];
  created_by: string;
  /** Null if the account does not exist anymore. */
  creator: { id: string; username: string } | null;
  created_at: string;
  expires_at: string;
  revoked_at: string | null;
  /** Written every few minutes at most. */
  last_used_at: string | null;
  last_used_ip: string;
}

/** The answer to the creation of a key, and the only one with the key itself. */
export interface ApiKeyCreated extends ApiKey {
  key: string;
}

export interface ApiKeyList {
  total: number;
  per_page: number;
  current_page: number;
  last_page: number;
  /** The most days that a new key can be valid. */
  max_lifetime: number;
  items: ApiKey[];
}

export interface ApiKeyCreateData {
  name: string;
  /** Root roles are refused. */
  role_ids: string[];
  /** 90 days from now by default. */
  expires_at?: string | Date;
}
