import { useCallback, useEffect, useRef, useState } from "react";

import { isRelationManyValues } from "../helpers";

import { useFastSchema } from "./use-fastschema";

import type { Entity, Filter, PKType, RelationFieldDefinition } from "../types";
import type { ReactNode } from "react";

export interface RelationPickerListRef {
  refresh: () => void;
}

export interface RelationPickerBaseProps {
  schemaName: string;
  relationField: RelationFieldDefinition;
  pkValue?: PKType;
  availableRecordsFilter?: Filter;
  connectedRecordsFilter?: Filter;
  trigger?: ReactNode;
  className?: string;
  disabled?: boolean;
  multiple?: boolean;
  value?: Entity[];
  onClose?: () => void;
  onSelectionChange?: (value: Entity[]) => void;
  onSuccess?: (action: "attach" | "detach", items: Entity[]) => void;
  onError?: (action: "attach" | "detach", error: Error) => void;
  /**
   * Sends the change of the record, instead of `schema.update()`. So the request
   * can have a `baseVersion`, or wait for another one.
   */
  updateRecord?: (data: Entity) => Promise<unknown>;
}
export interface RelationPickerManageProps extends RelationPickerBaseProps {
  pkValue: PKType;
  availableRecordsFilter: Filter;
  connectedRecordsFilter: Filter;
}

export interface RelationPickerSelectProps extends RelationPickerBaseProps {
  value: Entity[];
  onSelectionChange: (value: Entity[]) => void;
}

export type RelationPickerProps =
  | RelationPickerManageProps
  | RelationPickerSelectProps;

export interface RelationPickerRef {
  updateRelation: (
    operation: "$add" | "$clear",
    items: Entity[],
  ) => Promise<void>;
}

export const useRelationContentPicker = ({
  schemaName,
  relationField,
  pkValue,
  value,
  onSelectionChange,
  onClose,
  onSuccess,
  onError,
  updateRecord,
}: RelationPickerProps) => {
  const { fastschema } = useFastSchema();
  const schema = fastschema.schema(schemaName);
  const isSelectMode = pkValue === undefined && onSelectionChange !== undefined;
  const relationSchema = fastschema.schema(relationField.relation.schema);
  const pkCol = relationSchema?.definition().primary_field ?? "id";
  const isMany = isRelationManyValues(relationField.relation);

  // Manage mode state
  const [pendingOperation, setPendingOperation] = useState<
    "$add" | "$clear" | null
  >(null);
  const [open, setOpen] = useState<boolean>(false);
  const [attachableItems, setAttachableItems] = useState<Entity[]>([]);
  const [detachableItems, setDetachableItems] = useState<Entity[]>([]);
  const availableRecordsRef = useRef<RelationPickerListRef>(null);
  const connectedRecordsRef = useRef<RelationPickerListRef>(null);

  // Select mode state
  const [selectedEntities, setSelectedEntities] = useState(value ?? []);

  // Sync internal state with external value when dialog opens (select mode)
  useEffect(() => {
    if (open && value) setSelectedEntities(value);
  }, [open, value]);

  const refresh = useCallback(() => {
    setAttachableItems([]);
    setDetachableItems([]);
    availableRecordsRef.current?.refresh();
    connectedRecordsRef.current?.refresh();
  }, []);

  const updateRelation = useCallback(
    async (operation: "$add" | "$clear", items: Entity[]) => {
      if (isSelectMode || !relationField?.name || items.length === 0) {
        return;
      }

      const action = operation === "$add" ? "attach" : "detach";
      setPendingOperation(operation);
      try {
        const data = {
          [relationField.name]: {
            [operation]: items
              .map((entity) =>
                entity[pkCol] ? { [pkCol]: entity[pkCol] } : null,
              )
              .filter(Boolean),
          },
        };
        await (updateRecord
          ? updateRecord(data)
          : schema?.update(pkValue as PKType, data));

        refresh();
        onSuccess?.(action, items);
        // toast.success(`Successfully ${action}ed ${items.length} item(s)`);
      } catch (error) {
        onError?.(action, error as Error);
        // toast.error(`Failed to ${action} items: ${(error as Error).message}`);
      } finally {
        setPendingOperation(null);
      }
    },
    [
      isSelectMode,
      pkCol,
      relationField.name,
      schema,
      pkValue,
      refresh,
      onError,
      onSuccess,
      updateRecord,
    ],
  );

  const handleOpenChange = useCallback(
    (val: boolean) => {
      setOpen(val);
      if (!val) {
        setAttachableItems([]);
        setDetachableItems([]);
        onClose?.();
      }
    },
    [onClose],
  );

  // Select mode: handle selection change
  const handleSelectionChange = useCallback(
    (items: Entity[]) => isSelectMode && setSelectedEntities(items),
    [isSelectMode],
  );

  // Select mode: confirm selection
  const handleConfirm = useCallback(() => {
    onSelectionChange?.(selectedEntities);
    setOpen(false);
  }, [onSelectionChange, selectedEntities]);

  // Select mode: clear selection
  const handleClear = useCallback(() => {
    setSelectedEntities([]);
    availableRecordsRef.current?.refresh();
  }, []);

  return {
    handleSelectionChange,
    handleConfirm,
    handleClear,
    updateRelation,
    handleOpenChange,
    isSelectMode,
    isMany,
    isMutating: pendingOperation !== null,
    pendingOperation,
    open,
    attachableItems,
    detachableItems,
    schema,
    relationSchema,
    availableRecordsRef,
    connectedRecordsRef,
    selectedEntities,
    setDetachableItems,
    setAttachableItems,
  };
};
