import type { User } from "./auth";
import type { FsThumbnailSize } from "./file";
import type { Resource } from "./resource";
import type { SchemaDefinition } from "./schema";

export interface AppConfig {
  version: string;
  resources: Resource[];
  schemas: SchemaDefinition[];
  /** True for a root user if webhooks are on. */
  webhooks?: boolean;
  /** True for a root user if backups are on. */
  backups?: boolean;
  /** True for a root user if a plugin has a job. */
  plugin_jobs?: boolean;
  /** The sizes of `thumbnails` in the records of images, if the server has them. */
  thumbnails?: Record<string, FsThumbnailSize>;
  /** True for a root user if AI clients can connect to the server. */
  mcp?: boolean;
}

// White-label branding served publicly so guests see the deployment's brand
// on login/setup. Logo/favicon may be a URL, data-URI, or inline SVG string.
export interface Brand {
  name: string;
  description: string;
  logo: string;
  favicon: string;
}

export interface AppState {
  initialized?: boolean;
  authUser?: User;
  appConfig?: AppConfig;
  brand?: Brand;
  error?: Error;
}

export interface Entity {
  [key: string]: unknown;
  id?: string | number;
  created_at?: string | null;
  updated_at?: string | null;
  deleted_at?: string | null;
}
