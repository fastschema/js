import { Pencil } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";

import type { FieldDefinition, SchemaDefinition } from "fastschema";

type ListViewFieldSettings =
  SchemaDefinition["settings"]["list"]["views"][string][number];

export const ListFieldSettings = ({
  field,
  settings,
  onSettingsChange,
}: {
  field: FieldDefinition;
  settings?: ListViewFieldSettings;
  onSettingsChange?: (settings: Omit<ListViewFieldSettings, "field">) => void;
}) => {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          size="icon"
          type="button"
          variant="ghost"
          className="cursor-pointer"
        >
          <Pencil className="size-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-64"
        align="end"
      >
        <div className="grid gap-4">
          <div className="space-y-2">
            <h4 className="leading-none font-medium">
              Display Settings: {field.name}
            </h4>
            <p className="text-muted-foreground text-sm">
              Configure how field &quot;{field.name}&quot; displays in the list.
            </p>
          </div>
          <div className="grid gap-3">
            <div className="flex items-center justify-between">
              <Label htmlFor={`sortable-${field.name}`}>Sortable</Label>
              <Switch
                id={`sortable-${field.name}`}
                className="cursor-pointer"
                checked={settings?.sortable ?? false}
                onCheckedChange={(checked) =>
                  onSettingsChange?.({ sortable: checked })
                }
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor={`filterable-${field.name}`}>Filterable</Label>
              <Switch
                id={`filterable-${field.name}`}
                className="cursor-pointer"
                checked={settings?.filterable ?? false}
                onCheckedChange={(checked) =>
                  onSettingsChange?.({ filterable: checked })
                }
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor={`max-width-${field.name}`}>Max Width</Label>
              <Input
                id={`max-width-${field.name}`}
                type="number"
                placeholder="Auto"
                className="w-24"
                value={settings?.max_width ?? ""}
                onChange={(e) =>
                  onSettingsChange?.({
                    max_width: e.target.value
                      ? Number(e.target.value)
                      : undefined,
                  })
                }
              />
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
};
