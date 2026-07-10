import { useEffect, useState } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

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

  useEffect(() => {
    notify = () => setOpen(true);
    return () => {
      notify = undefined;
    };
  }, []);

  return (
    <AlertDialog open={open}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Session expired</AlertDialogTitle>
          <AlertDialogDescription>
            Your session has expired and could not be renewed. Sign in again to
            continue. Unsaved changes stay on this page until you leave it.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogAction
            onClick={() => {
              window.location.assign("/dash/login");
            }}
          >
            Sign in again
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
