import {
  getRouteApi,
  useRouter,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useMemo } from "react";

import {
  AlertError,
  getGlobalLinkComponent,
  slugToTitle,
} from "@/components/fsui/fscommon";
import { useSetPageInfo } from "@/components/fsui/fslayout";
import { Button } from "@/components/ui/button";

const contentEditRouteId = "/privateRoute/content/$schemaName/edit" as const;

export const ContentEditError = ({ error }: ErrorComponentProps) => {
  const { schemaName } = getRouteApi(contentEditRouteId).useParams();
  const router = useRouter();
  const Link = getGlobalLinkComponent();
  const schemaLabel = slugToTitle(schemaName);
  const isMissing = (error as Error & { status?: number }).status === 404;

  useSetPageInfo(
    useMemo(
      () => ({
        title: `Edit ${schemaLabel}`,
        breadcrumbs: [{ title: schemaLabel, href: "/content/" + schemaName }],
      }),
      [schemaLabel, schemaName],
    ),
  );

  return (
    <div className="space-y-4">
      <AlertError
        title={
          isMissing
            ? "This record does not exist"
            : "The record could not be loaded"
        }
        error={
          isMissing ? new Error("It may have been deleted.") : (error as Error)
        }
      />
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={() => void router.invalidate()}
        >
          Try again
        </Button>
        <Button
          size="sm"
          variant="outline"
          asChild
        >
          <Link href={`/content/${schemaName}`}>Back to {schemaLabel}</Link>
        </Button>
      </div>
    </div>
  );
};
