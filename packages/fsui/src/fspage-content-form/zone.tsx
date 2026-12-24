import { isUserProvidedPrimaryOnCreate } from "fastschema";

import { FieldGroup } from "@/components/ui/field";
import { cn } from "@/lib/utils";

import { useSchemaDefinition } from "./context";
import { ContentField } from "./fields-v2";

import { ViewFullWidth, ViewTwoColumn } from "../fscommon";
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

/**
 * An empty zone would take its column from the fields, so without one the form
 * uses a layout with fewer columns.
 */
export const fitView = (
  view: SchemaViewType<Record<string, string>>,
  zones: Record<string, ReactNode>,
) => {
  const nodes = Object.values(zones);
  if (nodes.length === Object.keys(view.zones).length) return { view, zones };
  if (nodes.length === 2) {
    return {
      view: ViewTwoColumn as SchemaViewType,
      zones: { left: nodes[0], right: nodes[1] },
    };
  }
  return { view: ViewFullWidth as SchemaViewType, zones: { main: nodes[0] ?? <ZoneRenderer zoneItems={[]} /> } };
};

export const createZones = (
  schemaDef: SchemaDefinition,
  viewConfig: Record<string, ZoneFieldSettings[]>,
  view: SchemaViewType<Record<string, string>>,
  isEditing?: boolean,
) => {
  {
    const result = {} as Record<string, ReactNode>;
    let index = 0;
    for (const zoneId in view.zones) {
      if (Object.prototype.hasOwnProperty.call(view.zones, zoneId)) {
        const hidden = schemaDef.settings?.form?.hidden_fields ?? [];
        const zoneItems = getZoneItems(
          schemaDef,
          viewConfig,
          zoneId,
          isEditing,
        ).filter((item) => !hidden.includes(item.field));
        if (zoneItems.length === 0) continue;
        // Zones are plain regions of the page, not cards. Every zone after the
        // first is separated by a rule: vertical once the columns sit side by
        // side, horizontal once they stack. `h-full` makes the grid row's height
        // reach the divider, so it runs the length of the tallest column.
        const divider =
          index > 0
            ? "border-t pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6"
            : "";
        result[zoneId] = (
          <div
            key={zoneId}
            className={cn("h-full w-full", divider)}
          >
            <ZoneRenderer zoneItems={zoneItems} />
          </div>
        );
        index++;
      }
    }

    return result;
  }
};
