import { EditorContent, EditorContext } from "@tiptap/react";

import { cn } from "@/lib/utils";

import { useEditor } from "./hooks/use-editor";
import { LinkBubbleMenu } from "./minimal-tiptap/components/bubble-menu/link-bubble-menu";
import { MeasuredContainer } from "./minimal-tiptap/components/measured-container";
import { useTiptapEditor } from "./minimal-tiptap/hooks/use-tiptap-editor";
import { Toolbar } from "./toolbar";
import { CodeBlockBubbleMenu } from "./toolbar/code-block-bubble-menu";

import type { UseMinimalTiptapEditorProps } from "./minimal-tiptap/hooks/use-minimal-tiptap";
import type { Editor as TiptapEditor } from "@tiptap/react";

export interface EditorProps {
  onChange?: (value: string) => void;
  value?: string;
  className?: string;
  editorContentClassName?: string;
  // Real upload handler for inline images; when omitted the editor falls back
  // to an in-memory placeholder, so production callers should provide it.
  uploader?: (file: File) => Promise<string>;
  /** Attributes of the element that holds the text, such as its label. */
  contentProps?: UseMinimalTiptapEditorProps["contentProps"];
}

export const EditorContainer = ({
  editor: providedEditor,
  className,
  editorContentClassName,
}: EditorProps & { editor: TiptapEditor }) => {
  const { editor } = useTiptapEditor(providedEditor);

  if (!editor) {
    return null;
  }

  return (
    <MeasuredContainer
      as="div"
      name="editor"
      className={cn(
        "border-input min-data-[orientation=vertical]:h-72 flex h-auto w-full flex-col rounded-md border shadow-xs",
        "focus-within:border-ring focus-within:ring-ring/50 focus-within:ring-[3px]",
        className,
      )}
    >
      <Toolbar editor={editor} />
      <EditorContent
        editor={editor}
        className={cn("minimal-tiptap-editor p-6", editorContentClassName)}
      />
      <LinkBubbleMenu editor={editor} />
      <CodeBlockBubbleMenu editor={editor} />
    </MeasuredContainer>
  );
};

export const Editor = ({
  value,
  onChange,
  className,
  editorContentClassName,
  uploader,
  contentProps,
}: EditorProps) => {
  const editor = useEditor({
    value,
    uploader,
    contentProps,
    onUpdate: (v) => {
      onChange?.(v as string);
    },
  });

  if (!editor) {
    return null;
  }

  return (
    <EditorContext.Provider value={{ editor }}>
      <EditorContainer
        editor={editor}
        className={className}
        editorContentClassName={editorContentClassName}
      />
    </EditorContext.Provider>
  );
};
