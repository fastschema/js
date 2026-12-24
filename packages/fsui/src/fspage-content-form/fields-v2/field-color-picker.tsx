import { lazy, Suspense, useEffect, useState } from "react";

import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";

import { controlProps } from "./control-props";
import { FieldWrapper } from "./field-wrapper";

import type { BaseFieldProps } from "../types";

const ChromePicker = lazy(() =>
  import("react-color").then((module) => ({ default: module.ChromePicker })),
);

export type FieldColorPickerProps = BaseFieldProps;

/**
 * Convert decimal alpha to hex
 */
function decimalToHex(alpha: number): string {
  const aHex = Math.round(255 * alpha).toString(16);
  if (alpha === 0) {
    return "00";
  }
  return aHex.length < 2 ? `0${aHex}` : aHex;
}

/**
 * FieldColorPicker - Color picker field with popover
 */
export const FieldColorPicker = ({
  fieldDef,
  fieldApi,
}: FieldColorPickerProps) => {
  const value = (fieldApi.state.value as string) ?? "#FFFFFF";
  const [selectedColor, setSelectedColor] = useState<string>(value);

  useEffect(() => {
    if (selectedColor !== value) {
      fieldApi.handleChange(selectedColor);
    }
  }, [selectedColor, fieldApi, value]);

  return (
    <FieldWrapper
      fieldDef={fieldDef}
      fieldApi={fieldApi}
    >
      <div className="flex items-center gap-2">
        <Input
          {...controlProps({ fieldDef, fieldApi })}
          value={selectedColor}
          onChange={(e) => setSelectedColor(e.target.value)}
          onBlur={fieldApi.handleBlur}
        />
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={`Pick a color for ${fieldDef.label}`}
              className="h-9 w-9 shrink-0 cursor-pointer rounded border-2"
              style={{ backgroundColor: selectedColor }}
            />
          </PopoverTrigger>
          <PopoverContent className="w-[230px] p-0">
            <Suspense fallback={<Skeleton className="h-[241px] w-full" />}>
              <ChromePicker
                className="color-picker-chrome"
                color={selectedColor}
                onChange={(color) => {
                  const hexCode = `${color.hex}${decimalToHex(color.rgb.a ?? 1)}`;
                  setSelectedColor(hexCode);
                }}
              />
            </Suspense>
          </PopoverContent>
        </Popover>
      </div>
    </FieldWrapper>
  );
};
