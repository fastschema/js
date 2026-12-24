import { FsRequestError } from "fastschema";
import { Fragment } from "react";

import { MessagePage } from "@/components/message-page";
import { Button } from "@/components/ui/button";
import { DASH_BASE_PATH } from "@/lib/dash-path";

import type { FastSchema } from "fastschema";

/** The dashboard could not start: no answer of the server, or no access. */
export const StartError = ({ fastschema }: { fastschema: FastSchema }) => {
  const { error, authUser } = fastschema.state();
  const noAccess =
    !!authUser && error instanceof FsRequestError && error.status === 403;

  const logout = async () => {
    await fastschema.logout();
    window.location.assign(`${DASH_BASE_PATH}/login`);
  };

  return (
    <main>
      <MessagePage
        heading="h1"
        title={
          noAccess
            ? "Your account has no access to the dashboard"
            : "Cannot load the dashboard"
        }
        text={
          noAccess
            ? `You are signed in as ${authUser.username || authUser.email}, but your roles do not include the dashboard. An administrator can give a role the permission api.config.`
            : "The server did not answer as expected. You are still signed in."
        }
        detail={noAccess ? undefined : error?.message}
        actions={
          <Fragment>
            <Button
              size="sm"
              onClick={() => window.location.reload()}
            >
              Try again
            </Button>
            {noAccess && (
              <Button
                size="sm"
                variant="outline"
                onClick={logout}
              >
                Log out
              </Button>
            )}
          </Fragment>
        }
      />
    </main>
  );
};
