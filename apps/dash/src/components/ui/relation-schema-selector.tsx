import { Check, ChevronsUpDown } from "lucide-react";
import { useState } from "react";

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
import { cn } from "@/components/ui/utils";

import { useSchemasList } from "../../context";

export const RelationSchemaSelector = ({
  id,
  currentValue,
  onChange,
}: {
  id?: string;
  currentValue?: string;
  onChange?: (value: string) => void;
}) => {
  const [open, setOpen] = useState(false);
  const schemas = useSchemasList();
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
          {currentValue ? (
            <span className="flex items-center">{currentValue}</span>
          ) : (
            "Select relation schema"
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
            placeholder="Search schema..."
            className="h-9"
          />
          <CommandList>
            <CommandEmpty>No schema found.</CommandEmpty>
            <CommandGroup>
              {schemas
                .filter((s) => !s.is_junction_schema)
                .map((schema) => {
                  return (
                    <CommandItem
                      key={schema.name}
                      value={schema.name}
                      className="cursor-pointer"
                      onSelect={(value) => {
                        onChange?.(value);
                        setOpen(false);
                      }}
                    >
                      {schema.name}
                      <Check
                        className={cn(
                          "ml-auto",
                          currentValue === schema.name
                            ? "opacity-100"
                            : "opacity-0",
                        )}
                      />
                    </CommandItem>
                  );
                })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};
