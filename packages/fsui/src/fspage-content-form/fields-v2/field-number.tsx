import { isUnsafeNumber } from "fastschema";
import { useState } from "react";

import { Input } from "@/components/ui/input";

import { controlProps } from "./control-props";
import { FieldWrapper } from "./field-wrapper";

import type { BaseFieldProps } from "../types";
import type { FieldType } from "fastschema";

export type FieldNumberProps = BaseFieldProps;

const LOCKED_NOTE =
  "Read-only: this number is too large to be shown exactly. Saving the record does not change it.";

/**
 * Get constraints based on numeric type
 */
function getNumberConstraints(type: FieldType): {
  min?: number;
  max?: number;
  step: number | "any";
} {
  switch (type) {
    case "int8": {
      return { min: -128, max: 127, step: 1 };
    }
    case "int16": {
      return { min: -32768, max: 32767, step: 1 };
    }
    case "int32": {
      return { min: -2147483648, max: 2147483647, step: 1 };
    }
    case "uint8": {
      return { min: 0, max: 255, step: 1 };
    }
    case "uint16": {
      return { min: 0, max: 65535, step: 1 };
    }
    case "uint32": {
      return { min: 0, max: 4294967295, step: 1 };
    }
    case "uint":
    case "uint64": {
      return { min: 0, step: 1 };
    }
    case "int":
    case "int64": {
      return { step: 1 };
    }
    case "float32":
    case "float64": {
      return { step: "any" };
    }
    default: {
      return { step: 1 };
    }
  }
}

/**
 * FieldNumber - Numeric field with type-specific constraints
 */
export const FieldNumber = ({ fieldDef, fieldApi }: FieldNumberProps) => {
  const value = fieldApi.state.value as number | null | undefined;
  const constraints = getNumberConstraints(fieldDef.type);
  const isFloat = fieldDef.type === "float32" || fieldDef.type === "float64";
  const [isLocked] = useState(() => !isFloat && isUnsafeNumber(value));

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (val === "") {
      // Not undefined: TanStack Form replaces that with the loaded value.
      fieldApi.handleChange(null);
      return;
    }

    const numVal = isFloat ? Number.parseFloat(val) : Number.parseInt(val, 10);

    if (!Number.isNaN(numVal)) {
      fieldApi.handleChange(numVal);
    }
  };

  if (isLocked) {
    return (
      <FieldWrapper
        fieldDef={fieldDef}
        fieldApi={fieldApi}
        description={LOCKED_NOTE}
      >
        <Input
          {...controlProps({ fieldDef, fieldApi }, LOCKED_NOTE)}
          name={fieldDef.name}
          type="text"
          value={`about ${value}`}
          readOnly
        />
      </FieldWrapper>
    );
  }

  return (
    <FieldWrapper
      fieldDef={fieldDef}
      fieldApi={fieldApi}
    >
      <Input
        {...controlProps({ fieldDef, fieldApi })}
        name={fieldDef.name}
        type="number"
        value={value ?? ""}
        onBlur={fieldApi.handleBlur}
        onChange={handleChange}
        placeholder={`Enter ${fieldDef.label.toLowerCase()}...`}
        min={constraints.min}
        max={constraints.max}
        step={constraints.step}
      />
    </FieldWrapper>
  );
};
