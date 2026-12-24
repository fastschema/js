import { Link, useRouter } from "@tanstack/react-router";
import { Fragment } from "react";

import { useSetPageInfo } from "@/components/fsui/fslayout";
import { MessagePage } from "@/components/message-page";
import { Button } from "@/components/ui/button";
import { describeError } from "@/lib/describe-error";

import type { ErrorComponentProps } from "@tanstack/react-router";

const WayBack = () => {
  const router = useRouter();
  return (
    <Fragment>
      <Button
        size="sm"
        variant="outline"
        onClick={() => router.history.back()}
      >
        Back
      </Button>
      <Button
        size="sm"
        variant="outline"
        asChild
      >
        <Link to="/">Dashboard</Link>
      </Button>
    </Fragment>
  );
};

/** Replaces a page that could not be loaded, inside its layout. */
export const RouteError = ({ error }: ErrorComponentProps) => {
  const router = useRouter();
  const description = describeError(error);
  // The header would otherwise keep the title and buttons of the last page.
  useSetPageInfo({ title: description.title, breadcrumbs: [] });

  return (
    <MessagePage
      {...description}
      actions={
        <Fragment>
          <Button
            size="sm"
            onClick={() => router.invalidate()}
          >
            Try again
          </Button>
          <WayBack />
        </Fragment>
      }
    />
  );
};

export const RouteNotFound = () => {
  useSetPageInfo({ title: "Page not found", breadcrumbs: [] });
  return (
    <MessagePage
      title="Page not found"
      text="There is no page at this address."
      actions={<WayBack />}
    />
  );
};
