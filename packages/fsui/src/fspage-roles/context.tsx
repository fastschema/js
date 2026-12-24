import { useForm, useStore } from "@tanstack/react-form";
import { roleCreateSchema } from "fastschema";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type ReactNode,
} from "react";

import type { UseFormReturnOnChangeType } from "../fsform/fsform";
import type { Role, RoleCreateValues } from "fastschema";
import { CONTENT_FORM_ID } from "../fspage-content-form/use-content-form-handle";
import { usePublishFormActions } from "../fspage-content-form/use-publish-form-actions";
import {
  getPermissionRuleError,
  toPermissionPayload,
  toPermissionState,
  type PermissionState,
} from "./permission-value";

type RoleFormValues = Omit<RoleCreateValues, "permissions"> & {
  permissions: PermissionState[];
};

const validateRoleForm = ({ value }: { value: RoleFormValues }) => {
  const { permissions, ...role } = value;
  const fields: Record<string, { message: string }[]> = {};
  const result = roleCreateSchema.omit({ permissions: true }).safeParse(role);
  for (const issue of result.error?.issues ?? []) {
    (fields[issue.path.join(".")] ??= []).push({ message: issue.message });
  }
  if (permissions.some((p) => getPermissionRuleError(p))) {
    fields.permissions = [{ message: "A permission has no valid rule" }];
  }
  return Object.keys(fields).length > 0 ? { fields } : undefined;
};

// Context type
export interface RoleEditContextType {
  form: UseFormReturnOnChangeType;
  initialData?: Role;
  permissions: PermissionState[];
  isEditing: boolean;
  addPermission: (resource: string) => void;
  removePermission: (resource: string) => void;
  updatePermission: (permission: PermissionState) => void;
}

export const RoleEditContext = createContext<RoleEditContextType | null>(null);

export const useRoleEditContext = () => {
  const context = useContext(RoleEditContext);
  if (!context) {
    throw new Error(
      "useRoleEditContext must be used within RoleEditContext.Provider",
    );
  }
  return context;
};

export const useRoleEditForm = () => {
  return useRoleEditContext().form;
};

export interface RoleEditProviderProps {
  initialData?: Role;
  onSubmit: (data: RoleCreateValues) => Promise<void> | void;
  children: ReactNode;
}

export const RoleEditProvider = ({
  initialData,
  onSubmit,
  children,
}: RoleEditProviderProps) => {
  const isEditing = Boolean(initialData?.id);

  const defaultValues = useMemo<RoleFormValues>(
    () => ({
      name: initialData?.name ?? "",
      description: initialData?.description ?? "",
      root: initialData?.root ?? false,
      rule: initialData?.rule ?? "",
      system: initialData?.system,
      users: undefined,
      permissions: initialData?.permissions?.map(toPermissionState) ?? [],
    }),
    [initialData],
  );

  const form = useForm({
    defaultValues,
    validators: { onChange: validateRoleForm },
    onSubmit: async ({ value }) => {
      const payload: RoleCreateValues = {
        ...value,
        permissions: value.permissions.map(toPermissionPayload),
      };
      await onSubmit(payload);
    },
  });

  const permissions = useStore(form.store, (state) => state.values.permissions);

  const addPermission = useCallback(
    (resource: string) => {
      form.setFieldValue("permissions", (prev) =>
        prev.some((p) => p.resource === resource)
          ? prev
          : [...prev, toPermissionState({ resource, value: "allow" })],
      );
    },
    [form],
  );

  const removePermission = useCallback(
    (resource: string) => {
      form.setFieldValue("permissions", (prev) =>
        prev.filter((p) => p.resource !== resource),
      );
    },
    [form],
  );

  const updatePermission = useCallback(
    (permission: PermissionState) => {
      form.setFieldValue("permissions", (prev) =>
        prev.map((p) => (p.resource === permission.resource ? permission : p)),
      );
    },
    [form],
  );

  usePublishFormActions(
    form as unknown as UseFormReturnOnChangeType,
    isEditing,
  );

  const contextValue = useMemo<RoleEditContextType>(
    () => ({
      form: form as unknown as UseFormReturnOnChangeType,
      initialData,
      permissions,
      isEditing,
      addPermission,
      removePermission,
      updatePermission,
    }),
    [
      form,
      initialData,
      permissions,
      isEditing,
      addPermission,
      removePermission,
      updatePermission,
    ],
  );

  return (
    <RoleEditContext.Provider value={contextValue}>
      <form
        id={CONTENT_FORM_ID}
        onSubmit={(e) => {
          e.preventDefault();
          // The page that handles the submit has already shown the error.
          form.handleSubmit().catch(() => undefined);
        }}
      >
        {/* Mounted so that a change of the list runs the form validator. */}
        <form.Field
          name="permissions"
          children={() => null}
        />
        {children}
      </form>
    </RoleEditContext.Provider>
  );
};
