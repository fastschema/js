import { useEffect, useRef, useState } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { loginUrl } from "@/lib/dash-path";

let notify: (() => void) | undefined;

/**
 * Signals that the session can no longer be refreshed. Wired to the SDK's
 * `onAuthExpired`, which fires outside of React, hence the module-level hook.
 */
export const notifySessionExpired = () => notify?.();

/**
 * Asks the user to sign in again rather than redirecting on the spot: a forced
 * navigation would throw away whatever they were editing when the session died.
 */
export function SessionExpiredDialog() {
  const [open, setOpen] = useState(false);
  const signIn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    notify = () => setOpen(true);
    return () => {
      notify = undefined;
    };
  }, []);

  return (
    <AlertDialog open={open}>
      <AlertDialogContent
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          signIn.current?.focus();
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>Session expired</AlertDialogTitle>
          <AlertDialogDescription>
            Your session has expired and could not be renewed. Sign in again to
            continue on this page. Unsaved changes are lost then, so stay here
            first if you want to copy them.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => setOpen(false)}>
            Stay on this page
          </AlertDialogCancel>
          <AlertDialogAction
            ref={signIn}
            onClick={() => {
              window.location.assign(loginUrl(window.location));
            }}
          >
            Sign in again
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
