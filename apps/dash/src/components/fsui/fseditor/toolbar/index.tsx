import { Separator } from "@/components/ui/separator";

import SectionFour from "../minimal-tiptap/components/section/four";
import SectionOne from "../minimal-tiptap/components/section/one";
import SectionThree from "../minimal-tiptap/components/section/three";

import { FormatSection } from "./format-section";
import { ImageToolbar } from "./image-toolbar";
import { InsertSection } from "./insert-section";

import type { Editor } from "@tiptap/react";

export const Toolbar = ({ editor }: { editor: Editor }) => (
  <div className="border-border flex h-12 shrink-0 overflow-x-auto border-b p-2">
    <div className="flex w-max items-center gap-px">
      <SectionOne
        editor={editor}
        activeLevels={[1, 2, 3, 4, 5, 6]}
      />

      <Separator
        orientation="vertical"
        className="mx-2"
      />

      <FormatSection
        editor={editor}
        activeActions={[
          "bold",
          "italic",
          "underline",
          "strikethrough",
          "code",
          "clearFormatting",
        ]}
      />

      <Separator
        orientation="vertical"
        className="mx-2"
      />

      <SectionThree editor={editor} />

      <Separator
        orientation="vertical"
        className="mx-2"
      />

      <SectionFour
        editor={editor}
        activeActions={["orderedList", "bulletList"]}
        mainActionCount={0}
      />

      <Separator
        orientation="vertical"
        className="mx-2"
      />

      <InsertSection
        editor={editor}
        activeActions={["codeBlock", "blockquote", "horizontalRule"]}
        mainActionCount={0}
      />

      <ImageToolbar editor={editor} />
    </div>
  </div>
);
