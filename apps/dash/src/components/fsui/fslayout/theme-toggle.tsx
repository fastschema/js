import { Check, Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

import {
  DropdownMenuGroup,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";

const THEMES = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const;

/**
 * Theme picker meant to be rendered inside a dropdown menu. Reads `theme`
 * rather than `resolvedTheme` so "System" stays selected instead of jumping to
 * whichever concrete theme the OS currently reports.
 */
export function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  return (
    <DropdownMenuGroup>
      {THEMES.map(({ value, label, icon: Icon }) => (
        <DropdownMenuItem
          key={value}
          className="cursor-pointer"
          onSelect={(event) => {
            // Keep the menu open so the user can compare themes in place.
            event.preventDefault();
            setTheme(value);
          }}
        >
          <Icon />
          {label}
          {theme === value && <Check className="ml-auto size-4" />}
        </DropdownMenuItem>
      ))}
    </DropdownMenuGroup>
  );
}
