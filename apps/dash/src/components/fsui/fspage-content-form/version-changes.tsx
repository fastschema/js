import { Fragment } from "react";

import type { SchemaDefinition } from "fastschema";
import type { ReactNode } from "react";

export interface VersionChange {
  old: unknown;
  new: unknown;
}

/** The label of a field. A relation can have the name of its column. */
export const versionFieldLabel = (
  schemaDef: SchemaDefinition,
  name: string,
): string => {
  const field = schemaDef.fields.find(
    (f) => f.name === name || f.relation?.source_column === name,
  );
  return field?.label || name;
};

const renderValue = (value: unknown): string => {
  if (value === null || value === undefined || value === "") return "(empty)";
  if (typeof value === "string") return value;
  return JSON.stringify(value);
};

const ChangedValue = ({ sign, value }: { sign: string; value: unknown }) => (
  <div
    className={
      sign === "+"
        ? "text-green-600 dark:text-green-400"
        : "text-red-600 dark:text-red-400"
    }
  >
    <span className="sr-only">{sign === "+" ? "New: " : "Old: "}</span>
    <span
      aria-hidden
      className="text-muted-foreground mr-1 select-none"
    >
      {sign}
    </span>
    {renderValue(value)}
  </div>
);

export interface VersionChangesProps {
  schemaDef: SchemaDefinition;
  changes: Record<string, VersionChange>;
  /** The names in their order. */
  changed: string[];
  /** For example a checkbox before the label. */
  renderLabel?: (name: string, label: string) => ReactNode;
  emptyText?: string;
  /** Something else has changed too, but versions do not have the values. */
  notStored?: boolean;
  notStoredFields?: string[];
}

const NotStored = ({
  schemaDef,
  fields = [],
}: {
  schemaDef: SchemaDefinition;
  fields?: string[];
}) => (
  <p className="text-muted-foreground mt-2 text-sm">
    {fields.length > 0
      ? `Versions do not store these fields: ${fields.map((name) => versionFieldLabel(schemaDef, name)).join(", ")}. They have changed too.`
      : "Fields that versions do not store have changed too."}
  </p>
);

/** The old and the new value of every changed field. */
export const VersionChanges = ({
  schemaDef,
  changes,
  changed,
  renderLabel,
  emptyText = "No field is different.",
  notStored,
  notStoredFields,
}: VersionChangesProps) => (
  <Fragment>
    {changed.length === 0 && !notStored && (
      <p className="text-muted-foreground text-sm">{emptyText}</p>
    )}
    {changed.length > 0 && (
      <ul
        aria-label="Changes"
        className="space-y-2"
      >
        {changed.map((name) => {
          const label = versionFieldLabel(schemaDef, name);
          return (
            <li
              key={name}
              className="rounded-md border p-2 text-sm"
            >
              <div className="text-muted-foreground mb-1 text-xs">
                {renderLabel ? renderLabel(name, label) : label}
              </div>
              <div className="grid grid-cols-2 gap-2 wrap-anywhere whitespace-pre-wrap">
                <ChangedValue
                  sign="-"
                  value={changes[name]?.old}
                />
                <ChangedValue
                  sign="+"
                  value={changes[name]?.new}
                />
              </div>
            </li>
          );
        })}
      </ul>
    )}
    {notStored && (
      <NotStored
        schemaDef={schemaDef}
        fields={notStoredFields}
      />
    )}
  </Fragment>
);
