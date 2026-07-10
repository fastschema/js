import {
  createLazyRoute,
  getRouteApi,
  useRouter,
} from "@tanstack/react-router";
import { getErrorMessage } from "fastschema";
import { useFastSchema } from "fastschema/react";
import { useMemo } from "react";
import { toast } from "sonner";

import { AlertError } from "@/components/fsui/fscommon";
import { PageHeaderMeta, useSetPageInfo } from "@/components/fsui/fslayout";
import {
  ContentFormActions,
  markFormSaved,
} from "@/components/fsui/fspage-content-form";
import { UserEditPage } from "@/components/fsui/fspage-users/page-edit-user";

import type { Entity, FsResponseError, User } from "fastschema";

const usersEditRouteId = "/privateRoute/users/edit" as const;

export const UsersEditPage = () => {
  const { fastschema } = useFastSchema();
  const router = useRouter();
  const editUserRoute = getRouteApi(usersEditRouteId);
  const { user, userSchema, error } = editUserRoute.useLoaderData();

  useSetPageInfo(
    useMemo(
      () => ({
        title: "Edit User",
        breadcrumbs: [
          { title: "Users", href: "/users" },
          { title: user?.username || user?.email || "Edit User" },
        ],
        metaItems: (
          <PageHeaderMeta
            id={user?.id}
            createdAt={user?.created_at as string | undefined}
            updatedAt={user?.updated_at as string | undefined}
          />
        ),
        actions: <ContentFormActions isEditing />,
        saveState: "saved" as const,
      }),
      [user?.id, user?.username, user?.email, user?.created_at, user?.updated_at],
    ),
  );

  const onSubmit = async (data: Entity) => {
    if (!user) {
      toast.error("User not found");
      return;
    }

    try {
      await fastschema
        .request()
        .put<User>(`/content/user/${user.id}`, { data });
      markFormSaved();
      toast.success("User updated successfully");
      await router.invalidate();
    } catch (error_) {
      toast.error(
        `Failed to update user: ${getErrorMessage(error_ as FsResponseError)}`,
      );
      throw error_;
    }
  };

  if (error || !user) {
    return <AlertError error={error || new Error("User not found")} />;
  }

  return (
    <UserEditPage
      schemaDef={userSchema.definition()}
      initialData={user}
      onSubmit={onSubmit}
    />
  );
};

export const usersEditLazyRoute = createLazyRoute(usersEditRouteId)({
  component: UsersEditPage,
});
