import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { expect, test } from "vitest";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { ConfirmDialog } from "./confirm-dialog";
import { DeleteConfirmDialog } from "./delete-confirm-dialog";
import { FsDialog } from "./dialog";
import { PopConfirm } from "./pop-confirm";

// Radix measures popovers with it and jsdom does not have it.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

const focusOn = async (element: HTMLElement) =>
  waitFor(() => expect(document.activeElement).toBe(element));

test("FsDialog gives the focus back to its trigger", async () => {
  render(
    <FsDialog
      title="Pick a file"
      trigger={<button>Select file</button>}
    />,
  );
  const trigger = screen.getByRole("button", { name: "Select file" });
  trigger.focus();
  fireEvent.click(trigger);
  const dialog = await screen.findByRole("dialog");
  fireEvent.keyDown(dialog, { key: "Escape" });
  await focusOn(trigger);
});

const DeleteExample = ({ removeOpener = false }) => {
  const [open, setOpen] = useState(false);
  const [removed, setRemoved] = useState(false);
  return (
    <main tabIndex={-1}>
      {!removed && <button onClick={() => setOpen(true)}>Remove row</button>}
      <DeleteConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Delete row?"
        description="The row will be removed."
        onConfirm={() => {
          setRemoved(removeOpener);
          setOpen(false);
        }}
      />
    </main>
  );
};

test("a dialog without a trigger gives the focus back to its opener", async () => {
  render(<DeleteExample />);
  const opener = screen.getByRole("button", { name: "Remove row" });
  opener.focus();
  fireEvent.click(opener);
  fireEvent.click(await screen.findByRole("button", { name: "Cancel" }));
  await focusOn(opener);
});

test("the focus goes to the page when the opener is gone", async () => {
  render(<DeleteExample removeOpener />);
  const opener = screen.getByRole("button", { name: "Remove row" });
  opener.focus();
  fireEvent.click(opener);
  fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
  await focusOn(screen.getByRole("main"));
});

const MenuExample = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger>Row actions</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem onSelect={() => setOpen(true)}>
            Delete record
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <DeleteConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Delete row?"
        description="The row will be removed."
        onConfirm={() => setOpen(false)}
      />
    </>
  );
};

test("a dialog opened from a menu gives the focus back to the menu button", async () => {
  render(<MenuExample />);
  const menuButton = screen.getByRole("button", { name: "Row actions" });
  menuButton.focus();
  fireEvent.keyDown(menuButton, { key: "Enter" });
  const item = await screen.findByRole("menuitem");
  item.focus();
  fireEvent.click(item);
  fireEvent.click(await screen.findByRole("button", { name: "Cancel" }));
  await focusOn(menuButton);
});

test("ConfirmDialog gives the focus back to its opener", async () => {
  const Example = () => {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button onClick={() => setOpen(true)}>Leave</button>
        <ConfirmDialog
          open={open}
          onOpenChange={setOpen}
          title="Leave?"
          description="Your changes are lost."
          confirmLabel="Discard changes"
          cancelLabel="Keep editing"
          onConfirm={() => setOpen(false)}
        />
      </>
    );
  };
  render(<Example />);
  const opener = screen.getByRole("button", { name: "Leave" });
  opener.focus();
  fireEvent.click(opener);
  const cancel = await screen.findByRole("button", { name: "Keep editing" });
  await focusOn(cancel);
  fireEvent.click(cancel);
  await focusOn(opener);
});

test("PopConfirm moves the focus to its safe answer and back", async () => {
  render(
    <PopConfirm
      title="Delete field?"
      confirmLabel="Delete field"
      cancelLabel="Keep it"
    >
      <button>Delete</button>
    </PopConfirm>,
  );
  const trigger = screen.getByRole("button", { name: "Delete" });
  trigger.focus();
  fireEvent.click(trigger);
  await screen.findByRole("dialog", { name: "Delete field?" });
  await focusOn(screen.getByRole("button", { name: "Keep it" }));
  fireEvent.click(screen.getByRole("button", { name: "Keep it" }));
  await focusOn(trigger);
});
