import { FsRequestError, type FastSchema } from "fastschema";

/** The login worked, but the account may not read the configuration. */
export class NoDashboardAccessError extends Error {
  constructor() {
    super("Your account has no access to the dashboard");
    this.name = "NoDashboardAccessError";
  }
}

/** Loads what the dashboard needs after a login. */
export const loadDashboard = async (
  fastschema: Pick<FastSchema, "sync">,
): Promise<void> => {
  try {
    await fastschema.sync();
  } catch (error) {
    throw error instanceof FsRequestError && error.status === 403
      ? new NoDashboardAccessError()
      : error;
  }
};
