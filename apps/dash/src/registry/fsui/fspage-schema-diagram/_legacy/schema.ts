export type RelationType = "o2o" | "o2m" | "m2o" | "m2m";

export interface SchemaRelation {
  type: RelationType;
  schema: string;
  owner?: boolean;
  field: string;
}

export interface SchemaField {
  name: string;
  label: string;
  type: string;
  optional?: boolean;
  relation?: SchemaRelation;
}

export interface Schema {
  name: string;
  namespace: string;
  label_field: string;
  fields: SchemaField[];
}

export interface SchemaFile {
  filename: string;
  schema: Schema;
}

export interface ValidationError {
  file: string;
  field?: string;
  message: string;
}

export interface GenerationResult {
  success: boolean;
  schemas?: SchemaFile[];
  errors?: ValidationError[];
  message?: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: Date;
  type?: "text" | "error" | "success" | "action";
  actions?: ChatAction[];
}

export interface ChatAction {
  id: string;
  label: string;
  variant: "primary" | "secondary" | "ghost";
  action: string;
}
