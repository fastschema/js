import { FieldGroup } from "@/components/ui/field";

import { useSchemaDefinition } from "./context";
import { ContentField } from "./fields-v2";

import type { SchemaViewType } from "../fscommon";
import type { SchemaDefinition, ZoneFieldSettings } from "fastschema";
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
): ZoneFieldSettings[] => {
  // If zone config exists, use it
  if (viewConfig[zoneId]) {
    return viewConfig[zoneId].filter((item) => {
      const field = schemaDef.fields.find((f) => f.name === item.field);
      return field?.immutable !== true;
    });
  }

  // Auto-distribute: main zone gets all non-system fields
  if (zoneId === "main") {
    return schemaDef.fields
      .filter((f) => !f.immutable)
      .map((f) => ({ field: f.name }));
  }

  return [];
};

export const createZones = (
  schemaDef: SchemaDefinition,
  viewConfig: Record<string, ZoneFieldSettings[]>,
  view: SchemaViewType<Record<string, string>>,
) => {
  {
    const result = {} as Record<string, ReactNode>;
    for (const zoneId in view.zones) {
      if (Object.prototype.hasOwnProperty.call(view.zones, zoneId)) {
        const zoneItems = getZoneItems(schemaDef, viewConfig, zoneId);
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
