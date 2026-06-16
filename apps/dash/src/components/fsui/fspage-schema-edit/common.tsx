import { useDroppable } from "@dnd-kit/core";
import {
  Bandage,
  Binary,
  Braces,
  Cable,
  CircleAlert,
  CircleCheck,
  Clock,
  DecimalsArrowRight,
  Eye,
  EyeOff,
  FileImage,
  FileJson,
  FileType,
  GripVertical,
  Pencil,
  ToggleRight,
  Trash2,
  WholeWord,
  type LucideProps,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { titleCase } from "@/components/fsui/fscommon";

import type { FieldDefinition } from "fastschema";

export const fieldTypesInfo: Record<
  FieldDefinition["type"],
  {
    label: string;
    icon: React.ForwardRefExoticComponent<
      Omit<LucideProps, "ref"> & React.RefAttributes<SVGSVGElement>
    >;
  }
> = {
  string: {
    label: "Short text",
    icon: WholeWord,
  },
  text: {
    label: "Long text",
    icon: FileType,
  },
  bool: {
    label: "Boolean",
    icon: ToggleRight,
  },
  int: {
    label: "Int",
    icon: Binary,
  },
  float32: {
    label: "Float",
    icon: DecimalsArrowRight,
  },
  file: {
    label: "File",
    icon: FileImage,
  },
  relation: {
    label: "Relation",
    icon: Cable,
  },
  enum: {
    label: "Enum",
    icon: CircleCheck,
  },
  // select: {
  //   label: "Select",
  //   icon: SquareCheck,
  // },
  time: {
    label: "Time",
    icon: Clock,
  },
  json: {
    label: "JSON",
    icon: FileJson,
  },
  uuid: {
    label: "UUID",
    icon: Bandage,
  },
  bytes: {
    label: "Bytes",
    icon: Braces,
  },

  int8: {
    label: "Int8",
    icon: Binary,
  },
  int16: {
    label: "Int16",
    icon: Binary,
  },
  int32: {
    label: "Int32",
    icon: Binary,
  },
  int64: {
    label: "Int64",
    icon: Binary,
  },
  uint: {
    label: "UInt",
    icon: Binary,
  },
  uint8: {
    label: "UInt8",
    icon: Binary,
  },
  uint16: {
    label: "UInt16",
    icon: Binary,
  },
  uint32: {
    label: "UInt32",
    icon: Binary,
  },
  uint64: {
    label: "UInt64",
    icon: Binary,
  },
  float64: {
    label: "Float64",
    icon: DecimalsArrowRight,
  },
} as const;

export const Droppable = ({
  id,
  children,
}: {
  id: string;
  children: React.ReactNode;
}) => {
  const { setNodeRef } = useDroppable({
    id,
  });

  return (
    <div
      ref={setNodeRef}
      id={id}
    >
      {children}
    </div>
  );
};

export const FieldPlaceholder = ({
  id,
  isError,
  field,
  opacity,
}: {
  id: string;
  isError?: boolean;
  field?: FieldDefinition;
  opacity?: number;
}) => {
  const Icon = field ? fieldTypesInfo[field.type]?.icon : () => null;
  return (
    <Item
      variant="outline"
      size="sm"
      className={"border-0 bg-white p-2"}
      style={{
        boxShadow:
          "0 0 #0000, 0 0 #0000, 0px 2px 4px 0px rgba(0, 0, 0, 0.14), 0px 0px 2px 0px rgba(0, 0, 0, 0.12)",
        opacity: opacity ?? 1,
      }}
    >
      <ItemMedia className="pl-1">
        {isError ? (
          <CircleAlert className="size-5" />
        ) : (
          <Icon className="size-5" />
        )}
      </ItemMedia>
      <ItemContent>
        <ItemTitle>{field?.label ?? titleCase(id)}</ItemTitle>
      </ItemContent>
      <ItemActions className="gap-0 select-none">
        <Button
          size="icon"
          type="button"
          variant="ghost"
          className="cursor-pointer"
          disabled={field?.is_system_field}
        >
          <Trash2 className="size-4" />
        </Button>
        <Button
          size="icon"
          type="button"
          variant="ghost"
          className="cursor-pointer"
          disabled={field?.immutable}
        >
          {field?.immutable ? (
            <EyeOff className="size-4" />
          ) : (
            <Eye className="size-4" />
          )}
        </Button>
        <Button
          size="icon"
          type="button"
          variant="ghost"
          className="cursor-pointer"
        >
          <Pencil className="size-4" />
        </Button>
        <Button
          size="icon"
          type="button"
          variant="ghost"
          className="cursor-move"
        >
          <GripVertical className="size-4" />
        </Button>
      </ItemActions>
    </Item>
  );
};
