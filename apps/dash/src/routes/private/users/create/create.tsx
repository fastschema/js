import {
  createLazyRoute,
  useNavigate,
  useRouter,
} from "@tanstack/react-router";
import { getErrorMessage } from "fastschema";
import { useFastSchema } from "fastschema/react";
import { toast } from "sonner";

import { AlertError } from "@/components/fsui/fscommon";
import { useSetPageInfo } from "@/components/fsui/fslayout";
import { UserEditPage } from "@/components/fsui/fspage-users/page-edit-user";

import type { Entity, FsResponseError, User } from "fastschema";

const usersCreateRouteId = "/privateRoute/users/create" as const;

export const UsersCreatePage = () => {
  const { fastschema } = useFastSchema();
  const navigate = useNavigate();
  const router = useRouter();
  const userSchema = fastschema.schema("user", { strict: true });

  useSetPageInfo({
    title: "Users",
    breadcrumbs: [{ title: "Users", href: "/users" }, { title: "Create User" }],
  });

  const onSubmit = async (data: Entity) => {
    try {
      const createdUser = await fastschema
        .request()
        .post<User>("/content/user", { data });
      toast.success("User created successfully");
      await router.invalidate();
      navigate({ to: "/users/edit", search: { id: createdUser.id } });
    } catch (error_) {
      toast.error(
        `Failed to create user: ${getErrorMessage(error_ as FsResponseError)}`,
      );
      throw error_;
    }
  };

  if (!userSchema) {
    return <AlertError error={new Error("User schema not found")} />;
  }

  return (
    <UserEditPage
      schemaDef={userSchema.definition()}
      onSubmit={onSubmit}
    />
  );
};

export const usersCreateLazyRoute = createLazyRoute(usersCreateRouteId)({
  component: UsersCreatePage,
});
