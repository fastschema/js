import { z } from "zod";

// Schema Info Form Schema
export const schemaInfoFormSchema = z.object({
  name: z
    .string()
    .min(1, "Schema name is required")
    .regex(/^[a-z_][a-z0-9_]*$/i, "Must be a valid identifier"),
  namespace: z
    .string()
    .min(1, "Namespace is required")
    .regex(/^[a-z_][a-z0-9_]*$/i, "Must be a valid identifier"),
  labelField: z.string().min(1, "Label field is required"),
});

export type SchemaInfoFormData = z.infer<typeof schemaInfoFormSchema>;

// Field Editor Form Schema - relation is required (not optional) to match default values
export const fieldEditorFormSchema = z.object({
  name: z
    .string()
    .min(1, "Field name is required")
    .regex(/^[a-z_][a-z0-9_]*$/i, "Must be a valid identifier"),
  label: z.string().min(1, "Label is required"),
  type: z.string().min(1, "Type is required"),
  optional: z.boolean(),
  relation: z.object({
    type: z.enum(["o2o", "o2m", "m2o", "m2m"]),
    schema: z.string(),
    field: z.string(),
    owner: z.boolean(),
  }),
});

export type FieldEditorFormData = z.infer<typeof fieldEditorFormSchema>;

// Deploy Modal Schemas - all fields required to match default values
export const smtpSchema = z.object({
  host: z.string(),
  port: z.string(),
  username: z.string(),
  password: z.string(),
  from: z.string(),
});

export const s3Schema = z.object({
  endpoint: z.string(),
  accessKey: z.string(),
  secretKey: z.string(),
  bucket: z.string(),
  region: z.string(),
});

export const oauthProviderSchema = z.object({
  clientId: z.string(),
  clientSecret: z.string(),
});

export const facebookOauthSchema = z.object({
  appId: z.string(),
  appSecret: z.string(),
});

export const adminSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Invalid email format"),
  username: z
    .string()
    .min(1, "Username is required")
    .regex(/^[a-z0-9_]+$/i, "Only letters, numbers, and underscores"),
  password: z.string().min(8, "Minimum 8 characters required"),
});

export const deploymentConfigSchema = z.object({
  subdomain: z
    .string()
    .min(3, "Minimum 3 characters required")
    .regex(
      /^[a-z0-9-]+$/,
      "Only lowercase letters, numbers, and hyphens allowed",
    ),
  dbType: z.enum(["mysql", "sqlite", "postgres"]),
  smtp: smtpSchema,
  s3: s3Schema,
  oauth: z.object({
    google: oauthProviderSchema,
    facebook: facebookOauthSchema,
    github: oauthProviderSchema,
  }),
  admin: adminSchema,
});

export type SmtpFormData = z.infer<typeof smtpSchema>;
export type S3FormData = z.infer<typeof s3Schema>;
export type AdminFormData = z.infer<typeof adminSchema>;
export type DeploymentConfigData = z.infer<typeof deploymentConfigSchema>;
