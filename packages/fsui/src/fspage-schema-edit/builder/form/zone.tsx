import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useStore } from "@tanstack/react-form";
import { Fragment } from "react/jsx-runtime";

import { cn } from "@/lib/utils";

import { Droppable, FieldPlaceholder } from "../../common";
import { useSchemaEditForm } from "../../context";

import { SchemaFormFieldHandle } from "./field-handle";

import type { SchemaViewType } from "@/components/fsui/fscommon";
import type { ZoneFieldSettings } from "fastschema";

const hiddenFieldsKey = "settings.form.hidden_fields" as const;

export const SchemaEditZone = <
  TView extends SchemaViewType<Record<string, string>>,
>({
  zoneId,
  view,
}: {
  zoneId: string;
  view: TView;
}) => {
  const form = useSchemaEditForm();
  const isSidebar = zoneId.includes("sidebar");

  const { items, fields, hiddenFields } = useStore(form.store, (state) => ({
    items: (state.values?.settings?.form?.views?.[view.id]?.[zoneId] ||
      []) as ZoneFieldSettings[],
    fields: state.values.fields,
    hiddenFields: state.values?.settings?.form?.hidden_fields || [],
  }));

  const sortableIds = items.map((item) => item.field);

  const setFieldHidden = (fieldName: string, hidden: boolean) => {
    const currentHidden = form.getFieldValue(hiddenFieldsKey) || [];
    const newHiddenFields = hidden
      ? Array.from(new Set([...currentHidden, fieldName]))
      : currentHidden.filter((f: string) => f !== fieldName);
    form.setFieldValue(hiddenFieldsKey, newHiddenFields);
  };

  return (
    <Droppable
      key={zoneId}
      id={`zone-${zoneId}`}
    >
      <SortableContext
        id={`zone-${zoneId}`}
        items={sortableIds}
        strategy={verticalListSortingStrategy}
      >
        <div
          className={cn(
            "rounded-lg border p-4",
            isSidebar ? "bg-muted/30 border-dashed" : "bg-muted/40",
          )}
        >
          <h2 className="mb-3 px-1 text-sm font-semibold">
            {view.zones[zoneId]}
          </h2>
          <div className="flex min-h-[80px] flex-col gap-2">
            {items.length === 0 && (
              <div className="text-muted-foreground flex min-h-[80px] items-center justify-center rounded-md border border-dashed text-sm">
                Drop fields here
              </div>
            )}
            {items.map((item) => {
              const fieldName = item.field;
              const fieldIndex = fields?.findIndex((f) => f.name === fieldName);
              const field = fields[fieldIndex];
              if (!field) {
                return (
                  <FieldPlaceholder
                    key={fieldName}
                    id={fieldName}
                    isError
                  />
                );
              }

              return (
                <Fragment key={fieldName}>
                  <form.Field
                    name={`fields[${fieldIndex}]`}
                    children={() => null}
                  />
                  <SchemaFormFieldHandle
                    field={field}
                    zoneFieldSettings={item}
                    hiddenFields={hiddenFields}
                    setFieldHidden={setFieldHidden}
                  />
                </Fragment>
              );
            })}
          </div>
        </div>
      </SortableContext>
    </Droppable>
  );
};
