import { SearchParamError } from "@tanstack/react-router";
import { FsRequestError } from "fastschema";

export interface ErrorDescription {
  title: string;
  text: string;
  /** What the server or the browser said, if it adds something. */
  detail?: string;
}

const STATUS_TEXTS = new Set(["Forbidden", "Not Found", "Unauthorized"]);

/** Explains an error that kept a page from loading. */
export const describeError = (error: unknown): ErrorDescription => {
  const message = error instanceof Error ? error.message : String(error);
  const detail = STATUS_TEXTS.has(message) ? undefined : message;

  if (error instanceof FsRequestError) {
    if (error.status === 401) {
      return {
        title: "You are not signed in",
        text: "The session has ended. Sign in again to open this page.",
      };
    }
    if (error.status === 403) {
      return {
        title: "You do not have access",
        text: "Your roles do not allow this. An administrator can change that.",
        detail,
      };
    }
    if (error.status === 404) {
      return {
        title: "Record not found",
        text: "The record does not exist, or you cannot see it.",
      };
    }
  }

  // The router validates the search parameters of a page with a schema.
  if (error instanceof SearchParamError) {
    return {
      title: "This address is not complete",
      text: "The address of the page has no record, or a value that is not valid.",
    };
  }

  if (
    error instanceof TypeError &&
    /fetch|network|load failed/i.test(message)
  ) {
    return {
      title: "Cannot reach the server",
      text: "Check the connection and try again.",
    };
  }

  return {
    title: "Something went wrong",
    text: "The page could not be loaded.",
    detail,
  };
};
