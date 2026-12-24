import { Check, ChevronsUpDown, Pencil } from "lucide-react";
import { Fragment, useMemo, useState } from "react";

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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

import type { FieldOption } from "fastschema";

export interface FieldSelectProps {
  value?: string;
  onChange?: (value: string, fieldOption: FieldOption) => void;
  options: FieldOption[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  allowCustomField?: boolean;
}

export function FieldSelect({
  value,
  onChange,
  options,
  placeholder = "Select field...",
  disabled = false,
  className,
  allowCustomField = true,
}: FieldSelectProps) {
  const [open, setOpen] = useState(false);
  const [customFieldDialogOpen, setCustomFieldDialogOpen] = useState(false);
  const [customFieldPath, setCustomFieldPath] = useState("");

  const selectedOption = useMemo(
    () => options.find((o) => o.value === value),
    [options, value],
  );

  // Check if current value is a custom field (not in options)
  const isCustomField = value && !selectedOption;

  // Group options by depth
  const groupedOptions = useMemo(() => {
    const direct = options.filter((o) => o.depth === 0 && !o.isCustomField);
    const relation = options.filter((o) => o.depth > 0 && !o.isCustomField);
    const custom = options.filter((o) => o.isCustomField);
    return { direct, relation, custom };
  }, [options]);

  const handleSelect = (optionValue: string) => {
    const option = options.find((o) => o.value === optionValue);
    if (option) {
      onChange?.(optionValue, option);
    }
    setOpen(false);
  };

  const handleCustomFieldSubmit = () => {
    if (customFieldPath.trim()) {
      // Create a custom field option
      const customOption: FieldOption = {
        value: customFieldPath.trim(),
        label: customFieldPath.trim(),
        type: "string", // Default to string for custom fields
        fieldDef: {
          name: customFieldPath.trim(),
          label: customFieldPath.trim(),
          type: "string",
        },
        isRelationField: customFieldPath.includes("."),
        isCustomField: true,
        depth: customFieldPath.split(".").length - 1,
      };
      onChange?.(customFieldPath.trim(), customOption);
      setCustomFieldDialogOpen(false);
      setCustomFieldPath("");
      setOpen(false);
    }
  };

  const displayLabel =
    selectedOption?.label || (isCustomField ? value : placeholder);

  return (
    <Fragment>
      <Popover
        open={open}
        onOpenChange={setOpen}
        modal
      >
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-label="Field"
            aria-expanded={open}
            disabled={disabled}
            className={cn(
              "h-8 w-[120px] justify-between font-normal",
              !value && "text-muted-foreground",
              isCustomField && "italic",
              className,
            )}
          >
            <span className="truncate">{displayLabel}</span>
            <ChevronsUpDown className="ml-1 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="w-[280px] p-0"
          align="start"
        >
          <Command>
            <CommandInput placeholder="Search fields..." />
            <CommandList>
              <CommandEmpty>No fields found.</CommandEmpty>
              {groupedOptions.direct.length > 0 && (
                <CommandGroup heading="Fields">
                  {groupedOptions.direct.map((option) => (
                    <CommandItem
                      key={option.value}
                      value={option.value}
                      onSelect={handleSelect}
                    >
                      <Check
                        className={cn(
                          "mr-2 h-4 w-4",
                          value === option.value ? "opacity-100" : "opacity-0",
                        )}
                      />
                      <span className="flex-1 truncate">{option.label}</span>
                      <span className="text-muted-foreground ml-2 text-xs">
                        {option.fieldDef.type}
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
              {groupedOptions.relation.length > 0 && (
                <CommandGroup heading="Relation Fields">
                  {groupedOptions.relation.map((option) => (
                    <CommandItem
                      key={option.value}
                      value={option.value}
                      onSelect={handleSelect}
                    >
                      <Check
                        className={cn(
                          "mr-2 h-4 w-4",
                          value === option.value ? "opacity-100" : "opacity-0",
                        )}
                      />
                      <span className="flex-1 truncate">{option.label}</span>
                      <span className="text-muted-foreground ml-2 text-xs">
                        {option.fieldDef.type}
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
              {allowCustomField && (
                <Fragment>
                  <CommandSeparator />
                  <CommandGroup heading="Advanced">
                    <CommandItem
                      onSelect={() => {
                        setCustomFieldPath(value || "");
                        setCustomFieldDialogOpen(true);
                      }}
                    >
                      <Pencil className="mr-2 h-4 w-4" />
                      <span>Custom field path...</span>
                    </CommandItem>
                  </CommandGroup>
                </Fragment>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      <Dialog
        open={customFieldDialogOpen}
        onOpenChange={setCustomFieldDialogOpen}
      >
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Custom Field Path</DialogTitle>
            <DialogDescription>
              Enter a custom field path for filtering. Use dot notation for
              nested fields (e.g., <code>categories.posts.slug</code>).
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="fieldPath">Field Path</Label>
              <Input
                id="fieldPath"
                placeholder="e.g., categories.posts.slug"
                value={customFieldPath}
                onChange={(e) => setCustomFieldPath(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleCustomFieldSubmit();
                  }
                }}
              />
              <p className="text-muted-foreground text-xs">
                Examples: <code>name</code>, <code>author.email</code>,{" "}
                <code>categories.posts.title</code>
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setCustomFieldDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleCustomFieldSubmit}
              disabled={!customFieldPath.trim()}
            >
              Apply
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Fragment>
  );
}
