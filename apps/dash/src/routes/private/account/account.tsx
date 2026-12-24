import { createLazyRoute, getRouteApi, Link } from "@tanstack/react-router";

import { useSetPageInfo } from "@/components/fsui/fslayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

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

  return (
    <Card className="max-w-2xl py-2">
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
  );
};

export const accountLazyRoute = createLazyRoute(accountRouteId)({
  component: AccountPage,
});
