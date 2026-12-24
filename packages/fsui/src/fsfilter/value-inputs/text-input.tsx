import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface TextInputProps {
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export function TextInput({
  value = "",
  onChange,
  placeholder = "Enter value...",
  disabled = false,
  className,
}: TextInputProps) {
  return (
    <Input
      type="text"
      aria-label="Value"
      value={value}
      onChange={(e) => onChange?.(e.target.value)}
      placeholder={placeholder}
      disabled={disabled}
      className={cn("h-8", className)}
    />
  );
}
