import type { User } from "./auth";
import type { Resource } from "./resource";
import type { SchemaDefinition } from "./schema";

export interface AppConfig {
  version: string;
  resources: Resource[];
  schemas: SchemaDefinition[];
}

export interface AppState {
  initialized?: boolean;
  authUser?: User;
  appConfig?: AppConfig;
  error?: Error;
}

export interface Entity {
  [key: string]: unknown;
  id?: string | number;
  created_at?: string | null;
  updated_at?: string | null;
  deleted_at?: string | null;
}
