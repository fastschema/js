import { isUserProvidedPrimaryOnCreate } from "fastschema";

import { FieldGroup } from "@/components/ui/field";

import { useSchemaDefinition } from "./context";
import { ContentField } from "./fields-v2";

import type { SchemaViewType } from "../fscommon";
import type {
  FieldDefinition,
  SchemaDefinition,
  ZoneFieldSettings,
} from "fastschema";
import type { ReactNode } from "react";

export interface ZoneRendererProps {
  zoneId?: string;
  zoneItems: ZoneFieldSettings[];
}

/**
 * ZoneRenderer - Renders all fields in a layout zone
 */
export const ZoneRenderer = ({ zoneId, zoneItems }: ZoneRendererProps) => {
  const schemaDefinition = useSchemaDefinition();
  const hiddenFields = schemaDefinition.settings?.form?.hidden_fields ?? [];
  const visibleItems = zoneItems.filter(
    (item) => !hiddenFields.includes(item.field),
  );

  if (visibleItems.length === 0) {
    return (
      <div className="bg-muted/50 flex min-h-[100px] items-center justify-center rounded-lg border border-dashed p-6">
        <p className="text-muted-foreground text-sm">No fields in this zone</p>
      </div>
    );
  }

  return (
    <div
      data-zone={zoneId}
      className="flex flex-col gap-4"
    >
      <FieldGroup>
        {visibleItems.map((item) => (
          <ContentField
            key={item.field}
            fieldName={item.field}
            renderer={item.renderer}
            rendererOptions={item.options}
          />
        ))}
      </FieldGroup>
    </div>
  );
};

export const getZoneItems = (
  schemaDef: SchemaDefinition,
  viewConfig: Record<string, ZoneFieldSettings[]>,
  zoneId: string,
  isEditing?: boolean,
): ZoneFieldSettings[] => {
  const primaryField = schemaDef.primary_field || "id";
  // Immutable fields are hidden, except a natural primary key on create which
  // the user must type in (e.g. a string country code).
  const includeField = (field?: FieldDefinition): boolean => {
    if (!field) return false;
    if (field.immutable !== true) return true;
    return isUserProvidedPrimaryOnCreate(field, primaryField, isEditing);
  };

  // If zone config exists, use it
  if (viewConfig[zoneId]) {
    return viewConfig[zoneId].filter((item) =>
      includeField(schemaDef.fields.find((f) => f.name === item.field)),
    );
  }

  // Auto-distribute: main zone gets all non-system fields
  if (zoneId === "main") {
    return schemaDef.fields.filter(includeField).map((f) => ({ field: f.name }));
  }

  return [];
};

export const createZones = (
  schemaDef: SchemaDefinition,
  viewConfig: Record<string, ZoneFieldSettings[]>,
  view: SchemaViewType<Record<string, string>>,
  isEditing?: boolean,
) => {
  {
    const result = {} as Record<string, ReactNode>;
    for (const zoneId in view.zones) {
      if (Object.prototype.hasOwnProperty.call(view.zones, zoneId)) {
        const zoneItems = getZoneItems(schemaDef, viewConfig, zoneId, isEditing);
        result[zoneId] = (
          <div
            key={zoneId}
            className="w-full rounded-lg border border-t-5 p-6"
          >
            <ZoneRenderer zoneItems={zoneItems} />
          </div>
        );
      }
    }

    return result;
  }
};
