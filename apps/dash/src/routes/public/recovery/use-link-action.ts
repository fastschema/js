import { FsRequestError } from "fastschema";
import { useState } from "react";

/**
 * The state of a page that a link of a mail leads to. `stateOfError` returns
 * the state for a link that does not work. Other errors are shown as text.
 */
export const useLinkAction = <State extends string>(
  initial: State,
  stateOfError: (message: string) => State | undefined,
) => {
  const [state, setState] = useState(initial);
  const [error, setError] = useState<string>();
  const [isPending, setIsPending] = useState(false);

  const run = async (request: () => Promise<unknown>, done: State) => {
    setError(undefined);
    setIsPending(true);
    try {
      await request();
      setState(done);
    } catch (error_) {
      const { message } = error_ as Error;
      const next =
        error_ instanceof FsRequestError && error_.status === 400
          ? stateOfError(message)
          : undefined;
      if (next) setState(next);
      else setError(message);
    } finally {
      setIsPending(false);
    }
  };

  return { state, error, isPending, run };
};
