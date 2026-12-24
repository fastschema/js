import { useState } from "react";

const activeElement = () => {
  if (typeof document === "undefined") return null;
  let element = document.activeElement;
  // A menu item is gone when the dialog closes, so go back to the menu button.
  for (;;) {
    const menuButton = element
      ?.closest('[role="menu"]')
      ?.getAttribute("aria-labelledby");
    if (!menuButton) break;
    element = document.getElementById(menuButton);
  }
  return element instanceof HTMLElement && element !== document.body
    ? element
    : null;
};

/**
 * Returns the `onCloseAutoFocus` handler that gives the focus back to the
 * element that opened a dialog. Radix does this only for its own trigger. When
 * the opener was removed meanwhile, the main region takes the focus, so that
 * the next Tab does not start at the top of the document.
 */
export const useReturnFocus = (open: boolean) => {
  const [wasOpen, setWasOpen] = useState(false);
  const [opener, setOpener] = useState<HTMLElement | null>(null);

  // Read it while rendering: an autoFocus inside the dialog runs before any
  // effect or open event.
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setOpener(activeElement());
  }

  return (event: Event) => {
    if (!opener) return;
    event.preventDefault();
    const target = opener.isConnected
      ? opener
      : document.querySelector<HTMLElement>("main");
    target?.focus();
  };
};
