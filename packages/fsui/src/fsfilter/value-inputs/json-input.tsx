import { useEffect, useState } from "react";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

import type { FilterValue } from "fastschema";

export interface JsonInputProps {
  value?: FilterValue;
  onChange?: (value: FilterValue) => void;
  disabled?: boolean;
  className?: string;
  placeholder?: string;
  multiline?: boolean;
}

/**
 * JSON input for custom field values.
 * Accepts raw JSON strings and parses them to the appropriate type.
 * Examples:
 * - "hello" -> string
 * - 123 -> number
 * - true -> boolean
 * - ["a", "b"] -> array
 * - null -> null
 */
export function JsonInput({
  value,
  onChange,
  disabled = false,
  className,
  placeholder = 'e.g., "text", 123, ["a","b"], true',
  multiline = false,
}: JsonInputProps) {
  // Store the raw string value for editing
  const [rawValue, setRawValue] = useState<string>(() => {
    if (value === undefined || value === null) return "";
    if (typeof value === "string") return `"${value}"`;
    return JSON.stringify(value);
  });
  const [error, setError] = useState<string | null>(null);

  // Sync raw value when external value changes
  useEffect(() => {
    if (value === undefined || value === null) {
      setRawValue("");
    } else if (typeof value === "string") {
      setRawValue(`"${value}"`);
    } else {
      setRawValue(JSON.stringify(value));
    }
  }, [value]);

  const handleChange = (newRawValue: string) => {
    setRawValue(newRawValue);

    if (!newRawValue.trim()) {
      setError(null);
      onChange?.(undefined);
      return;
    }

    try {
      // Try to parse as JSON
      const parsed = JSON.parse(newRawValue);
      setError(null);
      onChange?.(parsed as FilterValue);
    } catch {
      // If not valid JSON, treat as plain string (without quotes)
      // This allows users to type simple strings without quotes
      setError('Invalid JSON. Use quotes for strings: "text"');
      // Still pass the raw value as a string for usability
      onChange?.(newRawValue);
    }
  };

  const inputClassName = cn(
    "h-8 font-mono text-sm",
    error && "border-orange-500 focus-visible:ring-orange-500",
    className,
  );

  const InputComponent = multiline ? Textarea : Input;

  return (
    <TooltipProvider>
      <Tooltip open={error ? undefined : false}>
        <TooltipTrigger asChild>
          <div className="relative flex-1">
            <InputComponent
              aria-label="Value"
              aria-invalid={error !== null}
              value={rawValue}
              onChange={(e) => handleChange(e.target.value)}
              placeholder={placeholder}
              disabled={disabled}
              className={inputClassName}
            />
          </div>
        </TooltipTrigger>
        <TooltipContent
          side="bottom"
          className="text-xs"
        >
          <p>{error}</p>
          <p className="text-muted-foreground mt-1">
            Tip: Use &quot;text&quot; for strings, [1,2,3] for arrays
          </p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
