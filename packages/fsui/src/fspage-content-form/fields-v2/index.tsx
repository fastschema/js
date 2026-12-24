import { useContentEditForm, useFieldDefinition } from "../context";

import { FieldBool } from "./field-bool";
import { FieldColorPicker } from "./field-color-picker";
import { FieldEditor } from "./field-editor";
import { FieldEnum } from "./field-enum";
import { FieldFile } from "./field-file";
import { FieldInput } from "./field-input";
import { FieldJson } from "./field-json";
import { FieldNumber } from "./field-number";
import { FieldPassword } from "./field-password";
import { FieldRelation } from "./field-relation";
import { FieldTextarea } from "./field-textarea";
import { FieldTime } from "./field-time";
import { initializeFieldRenderers } from "./init";
import { fieldRegistry } from "./registry";

import type { FieldApiOnChangeType } from "../../fsform/fsform";
import type {
  ControlledFieldProps,
  FieldProps,
  RendererOptions,
} from "../types";
import type { FieldDefinition, RelationFieldDefinition } from "fastschema";

// Registered where the renderers are used, so an app does not have to load all
// of them at its start. Calling it again is harmless.
initializeFieldRenderers();

export interface ContentFieldProps {
  fieldName: string;
  renderer?: string;
  rendererOptions?: RendererOptions;
}

/**
 * Create a minimal mock fieldApi for controlled mode
 * This allows FieldRenderer to work with both fieldApi and controlled props
 */
function createControlledFieldApi(props: ControlledFieldProps) {
  const noop = () => undefined;
  return {
    state: {
      value: props.value,
      meta: {
        isTouched: false,
        isValid: true,
        errors: [],
      },
    },
    handleChange: props.onChange,
    handleBlur: props.onBlur ?? noop,
  } as unknown as FieldApiOnChangeType;
}

/**
 * Check if props are in controlled mode
 */
function isControlledProps(props: FieldProps): props is ControlledFieldProps {
  return "value" in props && "onChange" in props && !("fieldApi" in props);
}

export const FieldRenderer = (props: FieldProps) => {
  const { fieldDef, renderer, rendererOptions } = props;
  const fieldApi = isControlledProps(props)
    ? createControlledFieldApi(props)
    : props.fieldApi;

  const CustomRenderer = fieldRegistry.getRenderer(fieldDef, renderer);
  if (CustomRenderer) {
    return (
      <CustomRenderer
        fieldDef={fieldDef}
        fieldApi={fieldApi}
        renderer={renderer}
        rendererOptions={rendererOptions}
      />
    );
  }

  switch (fieldDef.type) {
    case "string":
    case "text":
    case "uuid":
    case "bytes": {
      // Determine which string variant to use based on renderer
      if (renderer === "color_picker") {
        return (
          <FieldColorPicker
            fieldDef={fieldDef}
            fieldApi={fieldApi}
            renderer={renderer}
            rendererOptions={rendererOptions}
          />
        );
      }
      if (renderer === "editor") {
        return (
          <FieldEditor
            fieldDef={fieldDef}
            fieldApi={fieldApi}
            renderer={renderer}
            rendererOptions={rendererOptions}
          />
        );
      }
      if (renderer === "textarea" || fieldDef.type === "text") {
        return (
          <FieldTextarea
            fieldDef={fieldDef}
            fieldApi={fieldApi}
            renderer={renderer}
            rendererOptions={rendererOptions}
          />
        );
      }
      if (renderer === "password") {
        return (
          <FieldPassword
            fieldDef={fieldDef}
            fieldApi={fieldApi}
            renderer={renderer}
            rendererOptions={rendererOptions}
          />
        );
      }
      // Default to input
      return (
        <FieldInput
          fieldDef={fieldDef}
          fieldApi={fieldApi}
          renderer={renderer}
          rendererOptions={rendererOptions}
        />
      );
    }

    case "int":
    case "int8":
    case "int16":
    case "int32":
    case "int64":
    case "uint":
    case "uint8":
    case "uint16":
    case "uint32":
    case "uint64":
    case "float32":
    case "float64": {
      return (
        <FieldNumber
          fieldDef={fieldDef}
          fieldApi={fieldApi}
          renderer={renderer}
          rendererOptions={rendererOptions}
        />
      );
    }

    case "bool": {
      return (
        <FieldBool
          fieldDef={fieldDef}
          fieldApi={fieldApi}
          renderer={renderer}
          rendererOptions={rendererOptions}
        />
      );
    }

    case "enum": {
      return (
        <FieldEnum
          fieldDef={fieldDef}
          fieldApi={fieldApi}
          renderer={renderer}
          rendererOptions={rendererOptions}
        />
      );
    }

    case "time": {
      return (
        <FieldTime
          fieldDef={fieldDef}
          fieldApi={fieldApi}
          renderer={renderer}
          rendererOptions={rendererOptions}
        />
      );
    }

    case "json": {
      return (
        <FieldJson
          fieldDef={fieldDef}
          fieldApi={fieldApi}
          renderer={renderer}
          rendererOptions={rendererOptions}
        />
      );
    }

    case "file": {
      return (
        <FieldFile
          fieldDef={fieldDef}
          fieldApi={fieldApi}
          renderer={renderer}
          rendererOptions={rendererOptions}
        />
      );
    }

    case "relation": {
      return (
        <FieldRelation
          fieldDef={fieldDef as RelationFieldDefinition}
          fieldApi={fieldApi}
          renderer={renderer}
          rendererOptions={rendererOptions}
        />
      );
    }

    default: {
      return (
        <FieldInput
          fieldDef={{ ...fieldDef, type: "string" } as FieldDefinition}
          fieldApi={fieldApi}
          renderer={renderer}
          rendererOptions={rendererOptions}
        />
      );
    }
  }
};

export const ContentField = ({
  fieldName,
  renderer,
  rendererOptions,
}: ContentFieldProps) => {
  const form = useContentEditForm();
  const fieldDef = useFieldDefinition(fieldName);

  if (!fieldDef) {
    return null;
  }

  return (
    <form.Field
      name={fieldName}
      children={(fieldApi) => (
        <FieldRenderer
          fieldDef={fieldDef}
          fieldApi={fieldApi}
          renderer={renderer}
          rendererOptions={rendererOptions}
        />
      )}
    />
  );
};

export { FieldBool } from "./field-bool";
export { FieldColorPicker } from "./field-color-picker";
export { FieldEditor } from "./field-editor";
export { FieldEnum } from "./field-enum";
export { FieldFile } from "./field-file";
export { FieldInput } from "./field-input";
export { FieldJson } from "./field-json";
export { FieldNumber } from "./field-number";
export { FieldPassword } from "./field-password";
export { FieldRelation } from "./field-relation";
export { FieldString } from "./field-string";
export { FieldTextarea } from "./field-textarea";
export { FieldTime } from "./field-time";
export { FieldWrapper } from "./field-wrapper";
export * from "./registry";
export { initializeFieldRenderers } from "./init";
