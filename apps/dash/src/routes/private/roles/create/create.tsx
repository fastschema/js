import {
  createLazyRoute,
  useNavigate,
  useRouter,
} from "@tanstack/react-router";
import { getErrorMessage } from "fastschema";
import { useFastSchema } from "fastschema/react";
import { toast } from "sonner";

import { useSetPageInfo } from "@/components/fsui/fslayout";
import { RoleEditPage } from "@/components/fsui/fspage-roles/page-edit-role";

import type { FsResponseError, Role, RoleCreateValues } from "fastschema";

const rolesCreateRouteId = "/privateRoute/roles/create" as const;

export const RolesCreatePage = () => {
  const { fastschema } = useFastSchema();
  const navigate = useNavigate();
  const router = useRouter();

  useSetPageInfo({
    title: "Roles & Permissions",
    breadcrumbs: [{ title: "Roles", href: "/roles" }, { title: "Create Role" }],
  });

  const onSubmit = async (data: RoleCreateValues) => {
    try {
      const createdRole = await fastschema
        .request()
        .post<Role>("/role", { data });
      toast.success("Role created successfully");
      await router.invalidate();
      navigate({ to: "/roles/edit", search: { id: createdRole.id } });
    } catch (error_) {
      toast.error(
        `Failed to create role: ${getErrorMessage(error_ as FsResponseError)}`,
      );
      throw error_;
    }
  };

  return <RoleEditPage onSubmit={onSubmit} />;
};

export const rolesCreateLazyRoute = createLazyRoute(rolesCreateRouteId)({
  component: RolesCreatePage,
});
