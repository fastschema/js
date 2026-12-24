import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { controlProps } from "./control-props";
import { FieldWrapper } from "./field-wrapper";

import type { BaseFieldProps } from "../types";

export type FieldEnumProps = BaseFieldProps;

// Radix Select has no item for an empty value, so this one stands for null.
const NONE_VALUE = "__none__";

/**
 * FieldEnum - Enum field using Select component
 */
export const FieldEnum = ({ fieldDef, fieldApi }: FieldEnumProps) => {
  const value = (fieldApi.state.value as string) ?? "";
  const enums = fieldDef.enums ?? [];

  return (
    <FieldWrapper
      fieldDef={fieldDef}
      fieldApi={fieldApi}
    >
      <Select
        value={value}
        onValueChange={(val) =>
          fieldApi.handleChange(val === NONE_VALUE ? null : val)
        }
        name={fieldDef.name}
      >
        <SelectTrigger
          {...controlProps({ fieldDef, fieldApi })}
          className="w-full"
        >
          <SelectValue
            placeholder={`Select ${fieldDef.label.toLowerCase()}...`}
          />
        </SelectTrigger>
        <SelectContent>
          {fieldDef.optional && (
            <SelectItem
              value={NONE_VALUE}
              className="text-muted-foreground"
            >
              None
            </SelectItem>
          )}
          {enums.map((enumItem) => (
            <SelectItem
              key={enumItem.value}
              value={enumItem.value}
            >
              {enumItem.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </FieldWrapper>
  );
};
