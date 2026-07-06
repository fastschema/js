import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { schemaContentViews } from "@/components/fsui/fscommon";

import { useSchemaEditForm } from "../context";

/**
 * Form View contextual control (lives on the tab bar's right side): a "Layout"
 * label plus the five segmented layout icons. The active layout is filled.
 */
export const SchemaFormLayoutControl = () => {
  const form = useSchemaEditForm();
  return (
    <div className="flex items-center gap-2">
      <span className="text-muted-foreground text-sm">Layout</span>
      <form.Field
        name="settings.form.active_view"
        children={(field) => (
          <ButtonGroup>
            {schemaContentViews.map((layout) => {
              const active = field.state.value === layout.id;
              return (
                <Tooltip key={layout.id}>
                  <TooltipTrigger asChild>
                    <Button
                      size="icon"
                      type="button"
                      variant={active ? "default" : "outline"}
                      className={cn("cursor-pointer", active && "border-primary")}
                      onClick={() => field.handleChange(layout.id)}
                      aria-label={layout.name}
                      aria-pressed={active}
                    >
                      {layout.icon}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{layout.name}</p>
                  </TooltipContent>
                </Tooltip>
              );
            })}
          </ButtonGroup>
        )}
      />
    </div>
  );
};
