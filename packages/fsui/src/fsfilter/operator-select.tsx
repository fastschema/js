import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

import type { ExtendedFilterOperator, OperatorOption } from "fastschema";

export interface OperatorSelectProps {
  value?: ExtendedFilterOperator;
  onChange?: (value: ExtendedFilterOperator, option: OperatorOption) => void;
  options: OperatorOption[];
  disabled?: boolean;
  className?: string;
}

export function OperatorSelect({
  value,
  onChange,
  options,
  disabled = false,
  className,
}: OperatorSelectProps) {
  const handleChange = (newValue: string) => {
    const option = options.find((o) => o.value === newValue);
    if (option) {
      onChange?.(option.value, option);
    }
  };

  return (
    <Select
      value={value}
      onValueChange={handleChange}
      disabled={disabled}
    >
      <SelectTrigger
        aria-label="Operator"
        className={cn("h-8 w-[120px]", className)}
        size="sm"
      >
        <SelectValue placeholder="Select operator..." />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem
            key={option.value}
            value={option.value}
          >
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
