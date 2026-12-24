import {
  useEditor as useTiptapEditor,
  type Content,
  type Editor as TiptapEditor,
} from "@tiptap/react";
import { dequal } from "dequal";
import { useCallback, useRef } from "react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";

import { Image } from "../extensions/image";
import {
  createExtensions,
  type UseMinimalTiptapEditorProps,
} from "../minimal-tiptap/hooks/use-minimal-tiptap";
import { useThrottle } from "../minimal-tiptap/hooks/use-throttle";
import { getOutput, randomId } from "../minimal-tiptap/utils";
import { toEditorContent } from "../plain-text";

export const useEditor = ({
  value,
  output = "html",
  placeholder = "",
  editorClassName,
  throttleDelay = 0,
  onUpdate,
  onBlur,
  uploader,
  contentProps,
  ...props
}: UseMinimalTiptapEditorProps) => {
  const throttledSetValue = useThrottle(
    (v: Content) => onUpdate?.(v),
    throttleDelay,
  );

  // The editor normalizes what it loads, so its output differs from the stored
  // value before anybody typed. Remember both: an update that leads back to the
  // loaded document reports the stored value, not the normalized one.
  const loaded = useRef<{ value?: Content; output?: object | string }>({});

  const handleUpdate = useCallback(
    (editor: TiptapEditor) => {
      const current = getOutput(editor, output);
      throttledSetValue(
        dequal(current, loaded.current.output)
          ? (loaded.current.value ?? "")
          : current,
      );
    },
    [output, throttledSetValue],
  );

  const handleCreate = useCallback(
    (editor: TiptapEditor) => {
      if (value && editor.isEmpty) {
        editor.commands.setContent(
          typeof value === "string" ? toEditorContent(value) : value,
          { emitUpdate: false },
        );
      }
      loaded.current = { value, output: getOutput(editor, output) };
    },
    [value, output],
  );

  const handleBlur = useCallback(
    (editor: TiptapEditor) => onBlur?.(getOutput(editor, output)),
    [output, onBlur],
  );

  const extensions = createExtensions({ placeholder, uploader }).map((ext) => {
    if (ext.name === "image") {
      return Image.configure({
        // Re-configuring the image extension drops the uploadFn that
        // createExtensions set, so pass the real uploader through explicitly;
        // when undefined the extension falls back to an in-memory data URL.
        uploadFn: uploader,
        allowedMimeTypes: ["image/*"],
        maxFileSize: 5 * 1024 * 1024,
        allowBase64: true,
        onToggle(editor, files, pos) {
          editor.commands.insertContentAt(
            pos,
            files.map((image) => {
              const blobUrl = URL.createObjectURL(image);
              const id = randomId();

              return {
                type: "image",
                attrs: {
                  id,
                  src: blobUrl,
                  alt: image.name,
                  title: image.name,
                  fileName: image.name,
                },
              };
            }),
          );
        },
        onImageRemoved(_data) {
          // Image removed - intentionally empty, can be extended for cleanup
        },
        onValidationError(errors) {
          for (const error of errors) {
            toast.error("Image validation error", {
              position: "bottom-right",
              description: error.reason,
            });
          }
        },
        onActionSuccess({ action }) {
          const mapping = {
            copyImage: "Copy Image",
            copyLink: "Copy Link",
            download: "Download",
          };
          toast.success(mapping[action], {
            position: "bottom-right",
            description: "Image action success",
          });
        },
        onActionError(error, { action }) {
          const mapping = {
            copyImage: "Copy Image",
            copyLink: "Copy Link",
            download: "Download",
          };
          toast.error(`Failed to ${mapping[action]}`, {
            position: "bottom-right",
            description: error.message,
          });
        },
      });
    }

    return ext;
  });

  const contentAttributes: Record<string, string> = {};
  for (const [name, attribute] of Object.entries(contentProps ?? {})) {
    if (attribute !== undefined) contentAttributes[name] = String(attribute);
  }

  const editor = useTiptapEditor({
    immediatelyRender: false,
    extensions,
    editorProps: {
      attributes: {
        autocomplete: "off",
        autocorrect: "off",
        autocapitalize: "off",
        role: "textbox",
        "aria-multiline": "true",
        ...contentAttributes,
        class: cn("focus:outline-hidden", editorClassName),
      },
    },
    onUpdate: ({ editor: _editor }) => handleUpdate(_editor),
    onCreate: ({ editor: _editor }) => handleCreate(_editor),
    onBlur: ({ editor: _editor }) => handleBlur(_editor),
    ...props,
  });

  return editor;
};
