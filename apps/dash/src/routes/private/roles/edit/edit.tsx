import {
  createLazyRoute,
  getRouteApi,
  useNavigate,
  useRouter,
} from "@tanstack/react-router";
import { getErrorMessage } from "fastschema";
import { useFastSchema } from "fastschema/react";
import { toast } from "sonner";

import { AlertError } from "@/components/fsui/fscommon";
import { useSetPageInfo } from "@/components/fsui/fslayout";
import { RoleEditPage } from "@/components/fsui/fspage-roles/page-edit-role";

import type { FsResponseError, Role, RoleCreateValues } from "fastschema";

const rolesEditRouteId = "/privateRoute/roles/edit" as const;

export const RolesEditPage = () => {
  const { fastschema } = useFastSchema();
  const navigate = useNavigate();
  const router = useRouter();
  const editRoleRoute = getRouteApi(rolesEditRouteId);
  const { role, error } = editRoleRoute.useLoaderData();

  useSetPageInfo({
    title: "Roles & Permissions",
    breadcrumbs: [
      { title: "Roles", href: "/roles" },
      { title: role?.name || "Edit Role" },
    ],
  });

  const onSubmit = async (data: RoleCreateValues) => {
    if (!role) {
      toast.error("Role not found");
      return;
    }

    try {
      await fastschema.request().put<Role>(`/role/${role.id}`, { data });
      toast.success("Role updated successfully");
      await router.invalidate();
      navigate({ to: "/roles" });
    } catch (error_) {
      toast.error(
        `Failed to update role: ${getErrorMessage(error_ as FsResponseError)}`,
      );
      throw error_;
    }
  };

  if (error || !role) {
    return <AlertError error={error || new Error("Role not found")} />;
  }

  return (
    <RoleEditPage
      initialData={role}
      onSubmit={onSubmit}
    />
  );
};

export const rolesEditLazyRoute = createLazyRoute(rolesEditRouteId)({
  component: RolesEditPage,
});
