import { isRelationManyValues } from "fastschema";
import {
  useContentList,
  useFastSchema,
  type RelationPickerRef,
} from "fastschema/react";
import { LoaderIcon, SettingsIcon, XIcon } from "lucide-react";
import { useCallback, useRef, useState } from "react";

import { Badge } from "@/components/ui/badge";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
} from "@/components/ui/input-group";
import { RelationPicker } from "@/components/fsui/fspage-content-list";

import { AlertError } from "../../fscommon";
import { useContentEditContext, useContentEditPKValue } from "../context";

import { buttonControlProps, SAVED_AT_ONCE } from "./control-props";
import { FieldWrapper } from "./field-wrapper";

import type { BaseFieldProps } from "../types";
import type { Entity, PKType, RelationFieldDefinition } from "fastschema";

export type FieldRelationProps = BaseFieldProps & {
  fieldDef: RelationFieldDefinition;
};

const fieldLabelClassNames =
  "group/field-label peer/field-label flex w-fit items-center gap-1 text-sm leading-snug font-medium select-none";
const inputGroupClassNames =
  "hover:border-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive h-auto items-start";
const attachedBadgeClassNames =
  "border-input flex w-full min-w-0 flex-1 flex-wrap gap-1 bg-transparent p-2 text-base md:text-sm dark:bg-transparent";

export const FieldRelation = ({ fieldDef, fieldApi }: FieldRelationProps) => {
  const { fastschema } = useFastSchema();
  const { schemaDef: schemaDefinition, updateRecord } = useContentEditContext();
  const pkValue = useContentEditPKValue();
  const isMany = isRelationManyValues(fieldDef.relation);
  const isEditMode = Boolean(pkValue);
  const isInvalid =
    fieldApi.state.meta.isTouched && !fieldApi.state.meta.isValid;
  const backRef = fastschema.getBackRefField(schemaDefinition.name, fieldDef);
  const description = isEditMode ? SAVED_AT_ONCE : undefined;
  const control = buttonControlProps({ fieldDef, fieldApi }, description);
  const { primaryCol, labelCol } = fastschema.relationInfo(fieldDef);
  const [selectedEntities, setSelectedEntities] = useState<Entity[]>([]);
  const [detaching, setDetaching] = useState<unknown[]>([]);
  const relationPickerRef = useRef<RelationPickerRef>(null);
  const query = useContentList({
    limit: 5,
    page: 1,
    schemaName: fieldDef.relation.schema,
    filter: { [backRef?.name as string]: { $eq: pkValue } },
    dummy: !isEditMode,
  });

  // Form value must carry only primary-key references. Full picker entities can
  // include nullable display columns (e.g. `desc: null`) that violate the
  // relation zod schema (record of string|number), so normalize before storing.
  const toRef = useCallback(
    (entity: Entity) => ({ [primaryCol]: entity[primaryCol] }) as Entity,
    [primaryCol],
  );

  const commitValue = useCallback(
    (entities: Entity[]) => {
      fieldApi.handleChange(
        isMany
          ? entities.map(toRef)
          : entities[0]
            ? toRef(entities[0])
            : undefined,
      );
    },
    [fieldApi, isMany, toRef],
  );

  const handleSelectionChange = useCallback(
    (entities: Entity[]) => {
      // Edit mode uses API, not form state
      if (isEditMode) return;
      setSelectedEntities(entities);
      commitValue(entities);
    },
    [isEditMode, commitValue],
  );

  const handleRemoveItem = useCallback(
    async (entity: Entity) => {
      if (isEditMode) {
        const key = entity[primaryCol];
        setDetaching((keys) => [...keys, key]);
        await relationPickerRef.current?.updateRelation("$clear", [entity]);
        setDetaching((keys) => keys.filter((k) => k !== key));
        return;
      }

      const newEntities = selectedEntities.filter(
        (e) => e[primaryCol] !== entity[primaryCol],
      );
      commitValue(newEntities);
      setSelectedEntities(newEntities);
    },
    [isEditMode, selectedEntities, commitValue, primaryCol],
  );

  if (!backRef) {
    return (
      <AlertError
        error={
          new Error(
            `No back-reference relation found for field "${fieldDef.name}"`,
          )
        }
      />
    );
  }

  const displayItems = isEditMode ? (query?.result?.items ?? []) : [];
  const totalConnected = isEditMode
    ? query?.result?.total || 0
    : selectedEntities.length;

  return (
    <FieldWrapper
      fieldDef={fieldDef}
      fieldApi={fieldApi}
      hideLabel
      description={description}
    >
      <div className={fieldLabelClassNames}>
        {fieldDef.label}
        {!fieldDef.optional && <span className="text-destructive">*</span>}
        {totalConnected > 0 && (
          <span className="text-muted-foreground text-xs font-normal">
            ({totalConnected} item
            {totalConnected === 1 ? "" : "s"})
          </span>
        )}
      </div>
      <InputGroup
        aria-invalid={isInvalid}
        className={inputGroupClassNames}
      >
        <div className={attachedBadgeClassNames}>
          {isEditMode
            ? displayItems.map((item) => {
                const label = item[labelCol] ?? item[primaryCol] ?? "";
                const isDetaching = detaching.includes(item[primaryCol]);
                const key =
                  item[primaryCol] ??
                  item[labelCol || ""] ??
                  Math.random().toString();

                return (
                  <Badge
                    key={String(key)}
                    variant="secondary"
                    className="max-w-full gap-1"
                  >
                    <span className="truncate">{String(label)}</span>
                    <button
                      type="button"
                      className="hover:bg-muted-foreground/20 -mr-1 shrink-0 rounded-full p-0.5"
                      onClick={() => handleRemoveItem(item)}
                      disabled={isDetaching}
                      aria-busy={isDetaching || undefined}
                      aria-label={`Detach ${label}`}
                    >
                      {isDetaching ? (
                        <LoaderIcon className="size-3 animate-spin" />
                      ) : (
                        <XIcon className="size-3" />
                      )}
                    </button>
                  </Badge>
                );
              })
            : selectedEntities.map((e) => {
                const label = e[labelCol];
                return (
                  <Badge
                    key={e[primaryCol] as PKType}
                    variant="secondary"
                    className="max-w-full gap-1"
                  >
                    <span className="truncate">{String(label)}</span>
                    <button
                      type="button"
                      className="hover:bg-muted-foreground/20 -mr-1 shrink-0 rounded-full p-0.5"
                      onClick={() => handleRemoveItem(e)}
                      aria-label={`Remove ${label}`}
                    >
                      <XIcon className="size-3" />
                    </button>
                  </Badge>
                );
              })}
        </div>
        <InputGroupAddon
          align="inline-end"
          className="pr-1.5"
        >
          {isEditMode && pkValue ? (
            // Edit mode: manage mode picker (uses API)
            <RelationPicker
              ref={relationPickerRef}
              schemaName={schemaDefinition.name}
              pkValue={pkValue}
              relationField={fieldDef}
              connectedRecords={displayItems}
              onSuccess={() => query.reFetch()}
              onClose={() => query.reFetch()}
              updateRecord={updateRecord}
              availableRecordsFilter={{ [backRef.name]: { $neq: pkValue } }}
              connectedRecordsFilter={{ [backRef.name]: { $eq: pkValue } }}
              trigger={
                <InputGroupButton
                  {...control}
                  aria-label={`Manage ${fieldDef.label}`}
                  title="Manage relations"
                  size="icon-xs"
                >
                  <SettingsIcon />
                </InputGroupButton>
              }
            />
          ) : (
            // Create mode: select mode picker (uses form state)
            <RelationPicker
              schemaName={fieldDef.relation.schema}
              relationField={fieldDef}
              value={selectedEntities}
              onSelectionChange={handleSelectionChange}
              multiple={isMany}
              trigger={
                <InputGroupButton
                  {...control}
                  aria-label={`Select ${fieldDef.label}`}
                  title="Select relations"
                  size="icon-xs"
                >
                  <SettingsIcon />
                </InputGroupButton>
              }
            />
          )}
        </InputGroupAddon>
      </InputGroup>
    </FieldWrapper>
  );
};
