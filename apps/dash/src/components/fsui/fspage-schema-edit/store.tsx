import { Store } from "@tanstack/react-store";

import type { FieldDefinition, ZoneFieldSettings } from "fastschema";

export interface EditingFieldState {
  field: FieldDefinition;
  zoneId?: string;
  zoneFieldSettings?: Partial<ZoneFieldSettings>;
}

export const editingFieldStore = new Store<EditingFieldState | undefined>(
  undefined,
);

/**
 * Transient per-edit-session flag: true when the current `label_field` was set
 * automatically (not chosen by the user). Lets auto-pick keep refining the label
 * while it remains auto, but never override a manual choice. Not part of the
 * submitted schema. Initialised false on load so existing schemas are respected.
 */
export const labelAutoPickedStore = new Store<boolean>(false);

/**
 * Holds the name of a field that was just appended from the palette so its row
 * can auto-open the inline name/label editor. Cleared once that row consumes it.
 */
export const newFieldStore = new Store<string | undefined>(undefined);
