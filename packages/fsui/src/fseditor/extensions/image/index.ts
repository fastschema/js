import { ReactNodeViewRenderer } from "@tiptap/react";

import { Image as MinimalTiptapImage } from "../../minimal-tiptap/extensions/image/image";

import { ImageViewBlock } from "./components/image-view-block";

export const Image = MinimalTiptapImage.extend<
  (typeof MinimalTiptapImage)["options"]
>({
  atom: true,

  addNodeView() {
    return ReactNodeViewRenderer(ImageViewBlock, {
      className: "block-node",
    });
  },
});
