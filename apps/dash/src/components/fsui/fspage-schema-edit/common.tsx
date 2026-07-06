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
  FileImage,
  FileJson,
  FileType,
  GripVertical,
  ToggleRight,
  WholeWord,
  type LucideProps,
} from "lucide-react";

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
  const Icon = field ? fieldTypesInfo[field.type]?.icon : undefined;
  return (
    <Item
      variant="outline"
      size="sm"
      className="bg-card gap-3 border p-2 shadow-md ring-1 ring-black/5"
      style={{ opacity: opacity ?? 1 }}
    >
      <ItemMedia>
        <span className="bg-muted text-foreground grid size-7 shrink-0 place-items-center rounded-md">
          {isError ? (
            <CircleAlert className="size-3.5" />
          ) : Icon ? (
            <Icon className="size-3.5" />
          ) : null}
        </span>
      </ItemMedia>
      <ItemContent>
        <ItemTitle>{field?.label || titleCase(id)}</ItemTitle>
      </ItemContent>
      <ItemActions className="gap-0 select-none">
        <span className="text-muted-foreground/50 cursor-grabbing px-1">
          <GripVertical className="size-4" />
        </span>
      </ItemActions>
    </Item>
  );
};
