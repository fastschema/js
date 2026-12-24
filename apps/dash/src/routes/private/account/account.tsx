import {
  createLazyRoute,
  getRouteApi,
  Link,
  useNavigate,
} from "@tanstack/react-router";
import { useFastSchema } from "fastschema/react";
import { toast } from "sonner";

import { useSetPageInfo } from "@/components/fsui/fslayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { ChangePasswordForm } from "./change-password-form";

import type { ReactNode } from "react";

const accountRouteId = "/privateRoute/account" as const;

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex flex-col gap-1 py-3 sm:flex-row sm:gap-4">
    <dt className="text-muted-foreground w-32 shrink-0 text-sm">{label}</dt>
    <dd className="min-w-0 text-sm font-medium break-words">{children}</dd>
  </div>
);

export const AccountPage = () => {
  const { user } = getRouteApi(accountRouteId).useLoaderData();
  const { fastschema } = useFastSchema();
  const navigate = useNavigate();
  const roles = user.roles ?? [];
  const isRoot = roles.some((role) => role.root);
  const fullName = [user.first_name, user.last_name].filter(Boolean).join(" ");

  useSetPageInfo({
    title: "Account",
    breadcrumbs: [{ title: "Account" }],
    actions: isRoot && (
      <Button
        size="sm"
        asChild
      >
        <Link
          to="/users/edit"
          search={{ id: user.id }}
        >
          Edit
        </Link>
      </Button>
    ),
  });

  // The server has ended all sessions of the user, also this one.
  const onPasswordChanged = async () => {
    await fastschema.logout();
    toast.success("Password changed. Sign in with the new password.");
    await navigate({ to: "/login" });
  };

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <Card className="py-2">
        <CardContent>
          <dl className="divide-y">
            <Row label="Username">{user.username || "Not set"}</Row>
            {fullName && <Row label="Name">{fullName}</Row>}
            <Row label="Email">{user.email || "Not set"}</Row>
            <Row label="Roles">
              {roles.length > 0 ? (
                <span className="flex flex-wrap gap-1">
                  {roles.map((role) => (
                    <Badge
                      key={role.id}
                      variant="secondary"
                    >
                      {role.name}
                    </Badge>
                  ))}
                </span>
              ) : (
                "No roles"
              )}
            </Row>
          </dl>
          {!isRoot && (
            <p className="text-muted-foreground pb-3 text-sm">
              An administrator can change these details.
            </p>
          )}
        </CardContent>
      </Card>
      {user.provider === "local" && (
        <Card>
          <CardHeader>
            <CardTitle>Change password</CardTitle>
            <CardDescription>
              This signs you out on all devices. Sign in again with the new
              password.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ChangePasswordForm
              username={user.username}
              onChanged={onPasswordChanged}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export const accountLazyRoute = createLazyRoute(accountRouteId)({
  component: AccountPage,
});
