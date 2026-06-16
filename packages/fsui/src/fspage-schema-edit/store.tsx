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
