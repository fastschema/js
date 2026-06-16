import { useStore } from "@tanstack/react-form";
import { Fragment, useCallback } from "react";

import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  FieldRenderer,
  fieldRegistry,
} from "@/components/fsui/fspage-content-form/fields-v2";

import { editingFieldStore } from "../store";

import type { UseFormReturnOnChangeType } from "@/components/fsui/fsform/fsform";
import type {
  FieldDefinition,
  FieldType,
  schemaDefinitionSchema,
  ZoneFieldSettings,
} from "fastschema";

// Simple form type that has the store property we need
interface FieldFormType {
  store: {
    state: {
      values: FieldDefinition;
    };
  };
}

/**
 * FieldRendererSettings - Configure renderer settings for a field
 *
 * This component saves renderer settings to the zone field settings at the
 * schema level, not to the field definition itself. This is because renderer
 * settings are now zone-level configuration.
 */
export const FieldRendererSettings = ({
  schemaForm,
  fieldForm,
}: {
  schemaForm: UseFormReturnOnChangeType<typeof schemaDefinitionSchema>;
  fieldForm: FieldFormType;
}) => {
  const editingField = useStore(editingFieldStore, (s) => s);

  // Get field type and name from field form state directly
  const fieldType = fieldForm.store.state.values.type;

  // Get active view from schemaForm
  const activeView = useStore(
    schemaForm.store,
    (s) => s.values.settings?.form?.active_view ?? "view-right-sidebar",
  );

  // Get all zones from active view
  const allZones = useStore(
    schemaForm.store,
    (s) =>
      (s.values.settings?.form?.views?.[activeView] ?? {}) as Record<
        string,
        ZoneFieldSettings[]
      >,
  );

  // Search all zones to find the saved zone item for this field
  const savedZoneItem = (() => {
    const fieldName = editingField?.field?.name;
    if (!fieldName) return undefined;
    for (const zId in allZones) {
      if (Object.prototype.hasOwnProperty.call(allZones, zId)) {
        const items = allZones[zId] || [];
        const found = items.find((item) => item.field === fieldName);
        if (found) return found;
      }
    }
    return undefined;
  })();

  // Use pending zone field settings from store if available, otherwise use saved
  const pendingSettings = editingField?.zoneFieldSettings;

  // Merge pending with saved, pending takes precedence
  // Use 'in' operator to check if renderer was explicitly set (even to undefined)
  const currentRenderer =
    pendingSettings && "renderer" in pendingSettings
      ? pendingSettings.renderer
      : savedZoneItem?.renderer;
  const currentOptions = {
    ...savedZoneItem?.options,
    ...pendingSettings?.options,
  };

  // Get available renderers from registry
  const availableRenderers = fieldRegistry.getRenderers(fieldType);

  // Default renderer is the first one (highest priority)
  const defaultRenderer = availableRenderers[0];
  const defaultClassName = defaultRenderer?.renderer;

  // If no renderer is selected, treat as if default is selected
  const effectiveSelectedClass = currentRenderer ?? defaultClassName;

  // Get the current entry based on effective selection
  const currentEntry = fieldRegistry.getEntry(
    fieldType as string,
    effectiveSelectedClass,
  );

  // Update zone field settings in the store (deferred until save)
  const updateZoneFieldSettings = useCallback(
    (updates: Partial<ZoneFieldSettings>) => {
      const currentState = editingFieldStore.state;
      if (!currentState) return;

      editingFieldStore.setState({
        ...currentState,
        zoneFieldSettings: {
          ...currentState.zoneFieldSettings,
          ...updates,
        },
      });
    },
    [],
  );

  // Handle renderer change
  const handleRendererChange = (value: string) => {
    const isDefault = value === defaultClassName;
    const isOnlyRenderer = availableRenderers.length <= 1;

    // If selecting default renderer or there's only one renderer, clear the value
    if (isDefault || isOnlyRenderer) {
      updateZoneFieldSettings({ renderer: undefined, options: undefined });
    } else {
      updateZoneFieldSettings({ renderer: value });
    }
  };

  // Handle settings change
  const handleSettingChange = (name: string, value: unknown) => {
    const newOptions = {
      ...currentOptions,
      [name]: value,
    };
    updateZoneFieldSettings({ options: newOptions });
  };

  return (
    <FieldSet>
      <FieldLegend>Renderer Settings</FieldLegend>
      <FieldDescription>
        Configure how this field is rendered in content forms.
      </FieldDescription>
      <FieldGroup>
        {/* Renderer class selector */}
        <Field>
          <FieldLabel>Renderer</FieldLabel>
          <Select
            value={effectiveSelectedClass ?? ""}
            onValueChange={handleRendererChange}
            disabled={availableRenderers.length <= 1}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select renderer..." />
            </SelectTrigger>
            <SelectContent>
              {availableRenderers.map((r) => (
                <SelectItem
                  key={r.renderer}
                  value={r.renderer ?? ""}
                >
                  {r.label ?? r.renderer}
                  {r.renderer === defaultClassName && " (default)"}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {availableRenderers.length <= 1 && (
            <p className="text-muted-foreground mt-1 text-xs">
              Only one renderer available for this field type.
            </p>
          )}
        </Field>

        {/* Dynamic settings fields from selected renderer */}
        {currentEntry?.settingsFields && (
          <Fragment>
            {currentEntry.settingsFields.map((settingDef) => (
              <FieldRenderer
                key={settingDef.name}
                fieldDef={settingDef}
                value={currentOptions[settingDef.name]}
                onChange={(val) => handleSettingChange(settingDef.name, val)}
              />
            ))}
          </Fragment>
        )}

        {availableRenderers.length === 0 && (
          <p className="text-muted-foreground text-sm">
            No custom renderers available for {fieldType as FieldType} fields.
          </p>
        )}
      </FieldGroup>
    </FieldSet>
  );
};
