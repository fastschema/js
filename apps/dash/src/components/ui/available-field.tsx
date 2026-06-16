import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/components/ui/utils";

import { fieldTypesInfo } from "../../common";

import type { FieldDefinition } from "fastschema";

export const SchemaListAvailableField = ({
  field,
  onShow,
}: {
  field: FieldDefinition;
  onShow?: () => void;
}) => {
  const Icon = fieldTypesInfo[field.type]?.icon;
  return (
    <div>
      <Item
        variant="outline"
        size="sm"
        className={cn("border-0 bg-white p-2")}
        style={{
          boxShadow:
            "0 0 #0000, 0 0 #0000, 0px 2px 4px 0px rgba(0, 0, 0, 0.14), 0px 0px 2px 0px rgba(0, 0, 0, 0.12)",
        }}
      >
        <ItemMedia className="pl-1">
          <Tooltip>
            <TooltipTrigger>
              <Icon className="size-5" />
            </TooltipTrigger>
            <TooltipContent>
              <p>{field.type}</p>
            </TooltipContent>
          </Tooltip>
        </ItemMedia>
        <ItemContent>
          <ItemTitle>{field.label}</ItemTitle>
        </ItemContent>
        <ItemActions className="gap-0 select-none">
          <Button
            size="icon"
            type="button"
            variant="ghost"
            className="cursor-pointer"
            onClick={onShow}
          >
            <Plus className="size-4" />
          </Button>
        </ItemActions>
      </Item>
    </div>
  );
};
