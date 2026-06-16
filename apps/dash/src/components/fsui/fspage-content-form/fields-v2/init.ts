/**
 * Field renderer initialization
 * Registers default field renderers with labels and settings
 */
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
import { fieldRegistry, type FieldRendererComponent } from "./registry";

import type { FieldDefinition } from "fastschema";

const boolInlineLabelSetting: FieldDefinition = {
  name: "inline_label",
  type: "enum",
  label: "Label Position",
  optional: true,
  enums: [
    { value: "none", label: "None" },
    { value: "left", label: "Left" },
    { value: "right", label: "Right" },
    { value: "boxed", label: "Boxed" },
  ],
};

const textareaSetting: FieldDefinition = {
  name: "rows",
  type: "int",
  label: "Rows",
  optional: true,
};

const timeFormatSetting: FieldDefinition = {
  name: "format",
  type: "enum",
  label: "Format",
  optional: true,
  enums: [
    { value: "datetime", label: "Date & Time" },
    { value: "date_only", label: "Date Only" },
    { value: "time_only", label: "Time Only" },
  ],
};

const fileTypeSetting: FieldDefinition = {
  name: "type",
  type: "enum",
  label: "File Type Filter",
  optional: true,
  enums: [
    { value: "all", label: "All Files" },
    { value: "image", label: "Images Only" },
    { value: "video", label: "Videos Only" },
    { value: "audio", label: "Audio Only" },
    { value: "document", label: "Documents Only" },
  ],
};

export function initializeFieldRenderers(): void {
  fieldRegistry.register("string", "input", FieldInput, {
    label: "Text Input",
    priority: 10,
  });
  fieldRegistry.register("string", "textarea", FieldTextarea, {
    label: "Text Area",
    priority: 5,
    settingsFields: [textareaSetting],
  });
  fieldRegistry.register("string", "color_picker", FieldColorPicker, {
    label: "Color Picker",
    priority: 5,
  });
  fieldRegistry.register("string", "editor", FieldEditor, {
    label: "Rich Text Editor",
    priority: 5,
  });
  fieldRegistry.register("string", "password", FieldPassword, {
    label: "Password",
    priority: 5,
  });

  fieldRegistry.register("text", "editor", FieldEditor, {
    label: "Rich Text Editor",
    priority: 10,
  });
  fieldRegistry.register("text", "textarea", FieldTextarea, {
    label: "Text Area",
    priority: 5,
    settingsFields: [textareaSetting],
  });
  fieldRegistry.register("text", "input", FieldInput, {
    label: "Text Input",
    priority: 5,
  });

  fieldRegistry.register("uuid", "input", FieldInput, {
    label: "UUID Input",
    priority: 10,
  });
  fieldRegistry.register("bytes", "input", FieldInput, {
    label: "Bytes Input",
    priority: 10,
  });

  const numberTypes = [
    "int",
    "int8",
    "int16",
    "int32",
    "int64",
    "uint",
    "uint8",
    "uint16",
    "uint32",
    "uint64",
    "float32",
    "float64",
  ] as const;

  for (const numType of numberTypes) {
    fieldRegistry.register(numType, "number", FieldNumber, {
      label: "Number Input",
      priority: 10,
    });
  }

  fieldRegistry.register("bool", "switch", FieldBool, {
    label: "Switch Toggle",
    priority: 10,
    settingsFields: [boolInlineLabelSetting],
  });

  fieldRegistry.register("enum", "select", FieldEnum, {
    label: "Dropdown Select",
    priority: 10,
  });

  fieldRegistry.register("time", "datetime", FieldTime, {
    label: "Date/Time Picker",
    priority: 10,
    settingsFields: [timeFormatSetting],
  });

  fieldRegistry.register("json", "code", FieldJson, {
    label: "JSON Editor",
    priority: 10,
  });

  fieldRegistry.register("file", "file_picker", FieldFile, {
    label: "File Picker",
    priority: 10,
    settingsFields: [fileTypeSetting],
  });

  fieldRegistry.register(
    "relation",
    "relation_picker",
    FieldRelation as FieldRendererComponent,
    {
      label: "Relation Picker",
      priority: 10,
    },
  );
}
