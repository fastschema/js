import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";

import { ButtonTooltip } from "./button-tooltip";

const show = (props: Partial<Parameters<typeof ButtonTooltip>[0]>) =>
  render(
    <TooltipProvider>
      <ButtonTooltip
        tooltip="Delete field"
        {...props}
      />
    </TooltipProvider>,
  );

test("names an icon button after its tooltip", () => {
  show({ children: <svg /> });
  expect(screen.getByRole("button", { name: "Delete field" })).toBeTruthy();
});

test("keeps the text or label that the button already has", () => {
  show({ children: ["Save ", <b key="b">now</b>] });
  show({ children: <svg />, "aria-label": "Own label" });
  expect(screen.getByRole("button", { name: "Save now" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Own label" })).toBeTruthy();
});

test("adds one tab stop, not two", () => {
  const { container, unmount } = show({ children: <svg /> });
  expect(container.querySelectorAll('[tabindex="0"]')).toHaveLength(0);
  unmount();
  // A disabled button cannot take the focus, so its wrapper shows the reason.
  const disabled = show({ children: <svg />, disabled: true });
  expect(disabled.container.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
});
