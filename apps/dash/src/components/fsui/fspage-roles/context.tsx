import { useForm } from "@tanstack/react-form";
import { roleCreateSchema } from "fastschema";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import type { UseFormReturnOnChangeType } from "../fsform/fsform";
import type { Role, RoleCreateValues } from "fastschema";
import { CONTENT_FORM_ID } from "../fspage-content-form/use-content-form-handle";
import { usePublishFormActions } from "../fspage-content-form/use-publish-form-actions";

// Permission with local state for UI
export interface PermissionState {
  resource: string;
  value: string;
  modifier?: string | null;
  isExpanded?: boolean;
}

// Context type
export interface RoleEditContextType {
  form: UseFormReturnOnChangeType;
  initialData?: Role;
  permissions: PermissionState[];
  isEditing: boolean;
  setPermissions: React.Dispatch<React.SetStateAction<PermissionState[]>>;
  addPermission: (resource: string) => void;
  removePermission: (resource: string) => void;
  updatePermissionModifier: (resource: string, modifier: string | null) => void;
  togglePermissionExpanded: (resource: string) => void;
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

  const [permissions, setPermissions] = useState<PermissionState[]>(() => {
    if (!initialData?.permissions) return [];
    return initialData.permissions.map((p) => ({
      resource: p.resource,
      value: p.value,
      modifier: p.modifier,
      isExpanded: false,
    }));
  });

  const zodSchema = useMemo(() => roleCreateSchema, []);

  const defaultValues = useMemo<RoleCreateValues>(
    () => ({
      name: initialData?.name ?? "",
      description: initialData?.description ?? "",
      root: initialData?.root ?? false,
      rule: initialData?.rule ?? "",
      system: initialData?.system,
      users: undefined,
      permissions: permissions.map((p) => ({
        resource: p.resource,
        value: p.value,
        modifier: p.modifier,
      })),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [initialData],
  );

  const form = useForm({
    defaultValues,
    validators: { onChange: zodSchema },
    onSubmit: async ({ value }) => {
      const payload: RoleCreateValues = {
        ...value,
        permissions: permissions.map((p) => ({
          resource: p.resource,
          value: p.value,
          modifier: p.modifier,
        })),
      };
      await onSubmit(payload);
    },
  });

  const addPermission = useCallback((resource: string) => {
    setPermissions((prev) => {
      if (prev.some((p) => p.resource === resource)) return prev;
      return [
        ...prev,
        { resource, value: "allow", modifier: null, isExpanded: false },
      ];
    });
  }, []);

  const removePermission = useCallback((resource: string) => {
    setPermissions((prev) => prev.filter((p) => p.resource !== resource));
  }, []);

  const updatePermissionModifier = useCallback(
    (resource: string, modifier: string | null) => {
      setPermissions((prev) =>
        prev.map((p) => (p.resource === resource ? { ...p, modifier } : p)),
      );
    },
    [],
  );

  const togglePermissionExpanded = useCallback((resource: string) => {
    setPermissions((prev) =>
      prev.map((p) =>
        p.resource === resource ? { ...p, isExpanded: !p.isExpanded } : p,
      ),
    );
  }, []);

  usePublishFormActions(form as unknown as UseFormReturnOnChangeType, isEditing);

  const contextValue = useMemo<RoleEditContextType>(
    () => ({
      form: form as unknown as UseFormReturnOnChangeType,
      initialData,
      permissions,
      isEditing,
      setPermissions,
      addPermission,
      removePermission,
      updatePermissionModifier,
      togglePermissionExpanded,
    }),
    [
      form,
      initialData,
      permissions,
      isEditing,
      addPermission,
      removePermission,
      updatePermissionModifier,
      togglePermissionExpanded,
    ],
  );

  return (
    <RoleEditContext.Provider value={contextValue}>
      <form
        id={CONTENT_FORM_ID}
        onSubmit={(e) => {
          e.preventDefault();
          form.handleSubmit();
        }}
      >
        {children}
      </form>
    </RoleEditContext.Provider>
  );
};
