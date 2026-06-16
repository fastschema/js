import type { FieldApiOnChangeType } from "../fsform/fsform";
import type { FieldDefinition } from "fastschema";
import type * as z from "zod";

export type RendererOptions = Record<string, unknown>;

export interface BaseFieldProps<
  FormDataSchema extends z.ZodObject = z.ZodObject,
> {
  fieldDef: FieldDefinition;
  fieldApi: FieldApiOnChangeType<FormDataSchema>;
  className?: string;
  /** Renderer name from zone settings */
  renderer?: string;
  /** Renderer options from zone settings */
  rendererOptions?: RendererOptions;
}

export interface ControlledFieldProps {
  fieldDef: FieldDefinition;
  value: unknown;
  onChange: (value: unknown) => void;
  onBlur?: () => void;
  /** Renderer name from zone settings */
  renderer?: string;
  /** Renderer options from zone settings */
  rendererOptions?: RendererOptions;
}

export type FieldProps<FormDataSchema extends z.ZodObject = z.ZodObject> =
  | BaseFieldProps<FormDataSchema>
  | ControlledFieldProps;
