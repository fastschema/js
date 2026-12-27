import * as z from "zod";

import { fileSchema } from "./file";

export const loginDataSchema = z.object({
  login: z.string().min(1, "Login is required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export type LoginData = z.infer<typeof loginDataSchema>;

export const setupDataSchema = z.object({
  token: z.string().min(1, "Token is required"),
  username: z.string().min(1, "Username is required"),
  email: z.email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export type SetupData = z.infer<typeof setupDataSchema>;

export const userRegisterDataSchema = z
  .object({
    username: z.string().optional(),
    email: z.email("Invalid email address"),
    password: z.string().min(6, "Password must be at least 6 characters"),
    password_confirmation: z
      .string()
      .min(6, "Confirm password must be at least 6 characters"),
  })
  .refine((data) => data.password === data.password_confirmation, {
    message: "Passwords do not match",
  });

export type UserRegisterData = z.infer<typeof userRegisterDataSchema>;

export const resetPasswordDataSchema = z
  .object({
    // The token of the link, or the session of a verified one-time password.
    token: z.string().optional(),
    session_id: z.string().optional(),
    password: z.string().min(6, "Password must be at least 6 characters"),
    password_confirmation: z.string(),
  })
  .refine((data) => !!data.token || !!data.session_id, {
    message: "Token is required",
    path: ["token"],
  })
  .refine((data) => data.password === data.password_confirmation, {
    message: "Passwords do not match",
    path: ["password_confirmation"],
  });

export type ResetPasswordData = z.infer<typeof resetPasswordDataSchema>;

/**
 * The answer to a request for a new password. It is the same for unknown
 * addresses. The session is only there if the server sends one-time passwords.
 */
export interface PasswordRecovery {
  activation: string;
  session_id?: string;
  /** Seconds until the one-time password expires. */
  expires_in?: number;
  verified?: boolean;
}

/** The one-time password of a recovery mail. */
export interface PasswordRecoveryCode {
  session_id: string;
  otp: string;
}

export const changePasswordDataSchema = z
  .object({
    current_password: z.string().min(1, "Current password is required"),
    new_password: z.string().min(6, "Password must be at least 6 characters"),
    confirm_password: z.string(),
  })
  .refine((data) => data.new_password === data.confirm_password, {
    message: "Passwords do not match",
    path: ["confirm_password"],
  });

export type ChangePasswordData = z.infer<typeof changePasswordDataSchema>;

export const changeEmailDataSchema = z.object({
  new_email: z.string().regex(z.regexes.email, "Enter a valid email address"),
  current_password: z.string().min(1, "Current password is required"),
});

export type ChangeEmailData = z.infer<typeof changeEmailDataSchema>;

export const userActivationStatusSchema = z.object({
  activation: z.enum(["auto", "manual", "email", "activated", "sent"]),
});

export type UserActivationStatus = z.infer<typeof userActivationStatusSchema>;

export const roleSchema = z.object({
  id: z.union([z.number(), z.string()]),
  name: z.string(),
  description: z.string().optional().nullable(),
  root: z.boolean().optional(),
  system: z.boolean().optional(),
  rule: z.string().optional().nullable(),
  get users() {
    // eslint-disable-next-line @typescript-eslint/no-use-before-define
    return z.array(userSchema).optional().readonly();
  },
  get permissions() {
    // eslint-disable-next-line @typescript-eslint/no-use-before-define
    return z.array(permissionSchema).optional().readonly();
  },

  created_at: z.string().nullable(),
  updated_at: z.string().nullable(),
  deleted_at: z.string().nullable(),
});

export const roleCreateSchema = roleSchema
  .omit({ id: true, created_at: true, updated_at: true, deleted_at: true })
  .extend({
    users: z
      .array(
        z.object({
          id: z.union([z.number(), z.string()]),
        }),
      )
      .optional(),
    permissions: z
      .array(
        z.object({
          resource: z.string(),
          value: z.string(),
          modifier: z.string().nullable().optional(),
        }),
      )
      .optional(),
  });

export const roleUpdateSchema = roleSchema.extend({
  users: z
    .object({
      $add: z
        .array(
          z.object({
            id: z.union([z.number(), z.string()]),
          }),
        )
        .optional(),
      $clear: z
        .array(
          z.object({
            id: z.union([z.number(), z.string()]),
          }),
        )
        .optional(),
    })
    .optional(),
  permissions: z
    .array(
      z.object({
        resource: z.string(),
        value: z.string(),
        modifier: z.string().nullable().optional(),
      }),
    )
    .optional(),
});

export const userSchema = z
  .object({
    id: z.union([z.number(), z.string()]),
    username: z.string().optional(),
    email: z.email({
      error: ({ input }) =>
        input ? "Invalid email address" : "Enter an email address",
    }),
    first_name: z.string().optional().nullable(),
    last_name: z.string().optional().nullable(),
    bio: z.string().optional().nullable(),
    password: z
      .string()
      .refine(
        (val) => val === "" || val.length >= 6,
        "Password must be at least 6 characters",
      )
      .optional()
      .nullable(),
    active: z.boolean().optional().default(true),
    provider: z.string().optional().nullable(),
    provider_id: z.string().optional().nullable(),
    provider_username: z.string().optional().nullable(),
    /** The issuer that provider_id belongs to, for OpenID Connect. */
    provider_issuer: z.string().optional().nullable(),
    provider_profile_image: z.string().optional().nullable(),

    avatar_id: z.union([z.number(), z.string()]).optional().nullable(),
    get avatar() {
      return fileSchema.optional().nullable().readonly();
    },

    get roles() {
      return z.array(roleSchema).optional().readonly();
    },
    get files() {
      return z.array(fileSchema).optional().readonly();
    },

    created_at: z.string().optional().nullable(),
    updated_at: z.string().optional().nullable(),
    deleted_at: z.string().optional().nullable(),
  })
  .loose();

export const userFormSchema = userSchema
  .omit({
    id: true,
    avatar: true,
    avatar_id: true,
    created_at: true,
    updated_at: true,
    deleted_at: true,
  })
  .extend({
    username: z
      .string()
      .refine((name) => name.trim() !== "", "Enter a username")
      .optional(),
    password_confirmation: z.string().optional().nullable(),
    avatar: z
      .object({
        id: z.union([z.number(), z.string()]),
      })
      .optional()
      .nullable(),
    roles: z
      .array(
        z.object({
          id: z.union([z.number(), z.string()]),
        }),
      )
      .optional(),
  })
  .loose()
  .refine(
    (data) => (data.password ?? "") === (data.password_confirmation ?? ""),
    {
      message: "Passwords do not match",
      path: ["password_confirmation"],
    },
  );

export const permissionSchema = z.object({
  id: z.union([z.number(), z.string()]),
  role_id: z.union([z.number(), z.string()]),
  resource: z.string(),
  value: z.string(),
  modifier: z.string().nullable(),
  get role() {
    return roleSchema.readonly();
  },

  created_at: z.string(),
  updated_at: z.string(),
  deleted_at: z.string().nullable(),
});

export type User = z.infer<typeof userSchema>;
export type UserFormValues = z.infer<typeof userFormSchema>;
export type Permission = z.infer<typeof permissionSchema>;
export type Role = z.infer<typeof roleSchema>;
export type RoleCreateValues = z.infer<typeof roleCreateSchema>;
export type RoleUpdateValues = z.infer<typeof roleUpdateSchema>;

export const USER_MUTABLE_FIELDS = [
  "username",
  "email",
  "password",
  "first_name",
  "last_name",
  "bio",
  "avatar",
  "active",
  "provider",
  "provider_id",
  "provider_username",
  "provider_issuer",
  "provider_profile_image",
  "roles",
  "files",
] as const;

// System fields that are hardcoded in the form
export const SYSTEM_USER_FIELDS = [
  "id",
  ...USER_MUTABLE_FIELDS,
  "created_at",
  "updated_at",
  "deleted_at",
  // Set by the server when all sessions of the user end.
  "tokens_valid_after",
] as const;
