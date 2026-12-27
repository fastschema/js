import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";

import { Input } from "@/components/ui/input";

import { controlProps } from "./control-props";
import { FieldWrapper } from "./field-wrapper";
import { textValue } from "./text-value";

import type { BaseFieldProps } from "../types";

export type FieldPasswordProps = BaseFieldProps;

/**
 * FieldPassword - Password input field with show/hide toggle
 */
export const FieldPassword = ({ fieldDef, fieldApi }: FieldPasswordProps) => {
  const [showPassword, setShowPassword] = useState(false);
  const value = (fieldApi.state.value as string) ?? "";

  return (
    <FieldWrapper
      fieldDef={fieldDef}
      fieldApi={fieldApi}
    >
      <div className="relative">
        <Input
          type={showPassword ? "text" : "password"}
          {...controlProps({ fieldDef, fieldApi })}
          name={fieldDef.name}
          value={value}
          onBlur={fieldApi.handleBlur}
          onChange={(e) =>
            fieldApi.handleChange(textValue(fieldDef, e.target.value))
          }
          placeholder="••••••••"
          className="pr-10"
        />
        <button
          type="button"
          aria-label={showPassword ? "Hide password" : "Show password"}
          onClick={() => setShowPassword(!showPassword)}
          className="text-muted-foreground hover:text-foreground absolute top-2.5 right-3"
        >
          {showPassword ? (
            <EyeOff className="size-4" />
          ) : (
            <Eye className="size-4" />
          )}
        </button>
      </div>
    </FieldWrapper>
  );
};
