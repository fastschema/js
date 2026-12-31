import {
  type RelationPickerProps,
  type RelationPickerRef,
  useRelationContentPicker,
} from "fastschema/react";
import {
  LoaderIcon,
  PinIcon,
  PinOffIcon,
  SquareDashedMousePointerIcon,
} from "lucide-react";
import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { FsDialog } from "@/components/fsui/fscommon/dialog";

import { AlertError } from "../fscommon";

import { RelationPickerList } from "./relation-picker-list";
import { undoOf } from "./relation-undo";

import type { Entity } from "fastschema";

export const RelationPicker = forwardRef<
  RelationPickerRef,
  RelationPickerProps & {
    /** The records that are connected now, to go back to them with Undo. */
    connectedRecords?: Entity[];
  }
>(({ connectedRecords = [], ...props }, ref) => {
  const update = useRef<RelationPickerRef["updateRelation"]>(null);
  const {
    open,
    schema,
    relationSchema,
    isSelectMode,
    isMany,
    isMutating,
    pendingOperation,
    attachableItems,
    detachableItems,
    availableRecordsRef,
    connectedRecordsRef,
    selectedEntities,
    updateRelation,
    handleOpenChange,
    handleSelectionChange,
    handleConfirm,
    handleClear,
    setDetachableItems,
    setAttachableItems,
  } = useRelationContentPicker({
    ...props,
    onSuccess: (action, items) => {
      const undo = undoOf(
        action,
        items,
        props.relationField.relation,
        connectedRecords,
      );
      toast.success(
        `${items.length} ${items.length === 1 ? "record" : "records"} ${action}ed`,
        undo && {
          action: {
            label: "Undo",
            onClick: () => void update.current?.(undo.operation, undo.items),
          },
        },
      );
      props.onSuccess?.(action, items);
    },
    onError: (action, error) => {
      toast.error(`Failed to ${action} items: ${error.message}`);
      props.onError?.(action, error);
    },
  });

  // The toast outlives the render it was made in.
  useEffect(() => {
    update.current = updateRelation;
  }, [updateRelation]);

  // Expose updateRelation to parent via ref
  useImperativeHandle(
    ref,
    () => ({
      updateRelation,
    }),
    [updateRelation],
  );

  if (!schema || !relationSchema) {
    return (
      <AlertError
        error={new Error(`Schema "${props.schemaName}" not found.`)}
      />
    );
  }

  // Default trigger for select mode
  const defaultTrigger = (
    <Button
      variant="outline"
      size="sm"
      className="gap-2"
      disabled={props.disabled}
    >
      <SquareDashedMousePointerIcon />
      Select {props.relationField.relation.schema}
    </Button>
  );

  return (
    <div className={cn("max-w-full space-y-4", props.className)}>
      <FsDialog
        open={open}
        onOpenChange={handleOpenChange}
        hideFooter
        trigger={props.trigger || defaultTrigger}
        title={`${isSelectMode ? "Select" : "Manage"} ${
          props.relationField.label || props.relationField.name
        }`}
      >
        {isSelectMode ? (
          // Select mode: single panel with selection
          <div className="flex h-full flex-col gap-3 text-sm">
            <RelationPickerList
              ref={availableRecordsRef}
              schemaName={props.relationField.relation.schema}
              label={<div className="font-medium">Records</div>}
              initialFilter={props.availableRecordsFilter}
              initialSelection={props.value}
              onSelectionChange={handleSelectionChange}
              multiSelection={isMany}
              actions={
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleClear}
                    disabled={selectedEntities.length === 0}
                  >
                    Clear
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleConfirm}
                  >
                    Confirm ({selectedEntities.length})
                  </Button>
                </div>
              }
            />
          </div>
        ) : (
          // Manage mode: two-panel UI with attach/detach. Side by side there is
          // not enough room on a phone, so the panels stack until md.
          <div className="flex h-full flex-col text-sm md:flex-row">
            <div className="h-full w-full min-w-0 md:w-1/2">
              <RelationPickerList
                ref={connectedRecordsRef}
                schemaName={props.relationField.relation.schema}
                label={<div className="font-medium">Connected</div>}
                initialFilter={props.connectedRecordsFilter}
                multiSelection={isMany}
                onSelectionChange={setDetachableItems}
                actions={
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-2"
                    onClick={() => updateRelation("$clear", detachableItems)}
                    disabled={detachableItems.length === 0 || isMutating}
                    aria-busy={pendingOperation === "$clear" || undefined}
                  >
                    {pendingOperation === "$clear" ? (
                      <LoaderIcon className="animate-spin" />
                    ) : (
                      <PinOffIcon />
                    )}
                    Detach
                  </Button>
                }
              />
            </div>
            <div className="h-full w-full min-w-0 border-t md:w-1/2 md:border-t-0 md:border-l">
              <RelationPickerList
                ref={availableRecordsRef}
                schemaName={props.relationField.relation.schema}
                label={<div className="font-medium">Available</div>}
                initialFilter={props.availableRecordsFilter}
                multiSelection={isMany}
                onSelectionChange={setAttachableItems}
                actions={
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-2"
                    onClick={() => updateRelation("$add", attachableItems)}
                    disabled={attachableItems.length === 0 || isMutating}
                    aria-busy={pendingOperation === "$add" || undefined}
                  >
                    {pendingOperation === "$add" ? (
                      <LoaderIcon className="animate-spin" />
                    ) : (
                      <PinIcon />
                    )}
                    Attach
                  </Button>
                }
              />
            </div>
          </div>
        )}
      </FsDialog>
    </div>
  );
});

RelationPicker.displayName = "RelationPicker";
