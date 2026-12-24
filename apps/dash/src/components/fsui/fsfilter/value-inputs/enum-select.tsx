import { Check, ChevronsUpDown } from "lucide-react";
import * as React from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

import type { FieldEnum } from "fastschema";

export interface EnumSelectProps {
  value?: string | string[];
  onChange?: (value: string | string[]) => void;
  options: FieldEnum[];
  multiple?: boolean;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export function EnumSelect({
  value,
  onChange,
  options,
  multiple = false,
  placeholder = "Select option...",
  disabled = false,
  className,
}: EnumSelectProps) {
  const [open, setOpen] = React.useState(false);

  const selectedValues = React.useMemo(() => {
    if (!value) return [];
    return Array.isArray(value) ? value : [value];
  }, [value]);

  const handleSelect = (optionValue: string) => {
    if (multiple) {
      const newValues = selectedValues.includes(optionValue)
        ? selectedValues.filter((v) => v !== optionValue)
        : [...selectedValues, optionValue];
      onChange?.(newValues);
    } else {
      onChange?.(optionValue);
      setOpen(false);
    }
  };

  const getLabel = (val: string) => {
    const option = options.find((o) => o.value === val);
    return option?.label ?? val;
  };

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
    >
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-label="Value"
          aria-expanded={open}
          disabled={disabled}
          className={cn(
            "h-8 w-full justify-between font-normal",
            selectedValues.length === 0 && "text-muted-foreground",
            className,
          )}
        >
          {selectedValues.length > 0 ? (
            multiple ? (
              <div className="flex flex-wrap gap-1">
                {selectedValues.length <= 2 ? (
                  selectedValues.map((v) => (
                    <Badge
                      key={v}
                      variant="secondary"
                      className="rounded-sm"
                    >
                      {getLabel(v)}
                    </Badge>
                  ))
                ) : (
                  <Badge
                    variant="secondary"
                    className="rounded-sm"
                  >
                    {selectedValues.length} selected
                  </Badge>
                )}
              </div>
            ) : (
              getLabel(selectedValues[0])
            )
          ) : (
            placeholder
          )}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[200px] p-0"
        align="start"
      >
        <Command>
          <CommandInput placeholder="Search..." />
          <CommandList>
            <CommandEmpty>No options found.</CommandEmpty>
            <CommandGroup>
              {options.map((option) => (
                <CommandItem
                  key={option.value}
                  value={option.value}
                  onSelect={() => handleSelect(option.value)}
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      selectedValues.includes(option.value)
                        ? "opacity-100"
                        : "opacity-0",
                    )}
                  />
                  {option.label}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
