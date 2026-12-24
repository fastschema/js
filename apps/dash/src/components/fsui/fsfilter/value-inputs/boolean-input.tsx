import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export interface BooleanInputProps {
  value?: boolean | string;
  onChange?: (value: boolean) => void;
  disabled?: boolean;
  className?: string;
  labels?: { true: string; false: string };
}

export interface NullInputProps {
  value?: boolean | string;
  onChange?: (value: boolean) => void;
  disabled?: boolean;
  className?: string;
}

export function BooleanInput({
  value,
  onChange,
  disabled = false,
  className,
  labels = { true: "Yes", false: "No" },
}: BooleanInputProps) {
  const stringValue =
    value === true || value === "true"
      ? "true"
      : value === false || value === "false"
        ? "false"
        : undefined;

  return (
    <Select
      value={stringValue}
      onValueChange={(v) => onChange?.(v === "true")}
      disabled={disabled}
    >
      <SelectTrigger
        aria-label="Value"
        className={cn("h-8 w-full", className)}
      >
        <SelectValue placeholder="Select..." />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="true">{labels.true}</SelectItem>
        <SelectItem value="false">{labels.false}</SelectItem>
      </SelectContent>
    </Select>
  );
}

export function NullInput({
  value,
  onChange,
  disabled = false,
  className,
}: NullInputProps) {
  const stringValue = value === true || value === "true" ? "true" : "false";

  return (
    <Select
      value={stringValue}
      onValueChange={(v) => onChange?.(v === "true")}
      disabled={disabled}
    >
      <SelectTrigger
        aria-label="Value"
        className={cn("h-8 w-full", className)}
      >
        <SelectValue placeholder="Select..." />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="true">Is empty</SelectItem>
        <SelectItem value="false">Is not empty</SelectItem>
      </SelectContent>
    </Select>
  );
}
