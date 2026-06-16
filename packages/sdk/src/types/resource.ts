import type { FieldType } from "./schema";

export interface ResourceArg {
  type: Omit<FieldType, "relation" | "file">;
  required?: boolean;
  description?: string;
  example?: unknown;
}

export interface ResourceMeta {
  prefix?: string;
  public?: boolean;
  args: Record<string, ResourceArg>;
  get?: string;
  head?: string;
  post?: string;
  put?: string;
  delete?: string;
  connect?: string;
  options?: string;
  trace?: string;
  patch?: string;
  ws?: string;
}

export interface Resource {
  id: string;
  name: string;
  group?: boolean;
  meta?: ResourceMeta;
  resources?: Resource[];
}
