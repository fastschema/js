import { Check, ChevronsUpDown } from "lucide-react";
import { Fragment, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/components/ui/utils";

import { fieldTypesInfo } from "../common";

import type { FieldType } from "fastschema";

export const FieldTypeSelector = ({
  id,
  currentValue,
  onChange,
}: {
  id?: string;
  currentValue: FieldType;
  onChange?: (value: FieldType) => void;
}) => {
  const [open, setOpen] = useState(false);
  const currentFieldType = fieldTypesInfo[currentValue as FieldType];
  return (
    <Popover
      modal
      open={open}
      onOpenChange={setOpen}
    >
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          className="w-full cursor-pointer justify-between"
          aria-expanded={open}
          id={id}
        >
          {currentFieldType ? (
            <span className="flex items-center">
              {currentFieldType.icon && (
                <currentFieldType.icon className="mr-2" />
              )}
              {currentFieldType?.label}
            </span>
          ) : (
            "Select field type..."
          )}
          <ChevronsUpDown className="opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-full p-0"
        align="start"
      >
        <Command>
          <CommandInput
            placeholder="Search field type..."
            className="h-9"
          />
          <CommandList>
            <CommandEmpty>No field type found.</CommandEmpty>
            <CommandGroup>
              {Object.entries(fieldTypesInfo).map(([fieldType, info]) => {
                const separator = ["relation", "bytes"].includes(fieldType) ? (
                  <CommandSeparator className="my-1" />
                ) : null;
                return (
                  <Fragment key={fieldType}>
                    <CommandItem
                      value={fieldType}
                      className="cursor-pointer"
                      onSelect={(value) => {
                        onChange?.(value as FieldType);
                        setOpen(false);
                      }}
                    >
                      {info.icon && <info.icon className="mr-2" />}
                      {info.label}
                      <Check
                        className={cn(
                          "ml-auto",
                          currentValue === fieldType
                            ? "opacity-100"
                            : "opacity-0",
                        )}
                      />
                    </CommandItem>
                    {separator}
                  </Fragment>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};
