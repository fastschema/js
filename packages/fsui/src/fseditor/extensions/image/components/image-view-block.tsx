import { NodeViewWrapper, type NodeViewProps } from "@tiptap/react";
import { useEffect, useRef, useState, type FC } from "react";

import { ImageViewBlock as MinimalTiptapImageViewBlock } from "../../../minimal-tiptap/extensions/image/components/image-view-block";

import { ImageEditActions } from "./image-edit-actions";

export const ImageViewBlock: FC<NodeViewProps> = (props) => {
  const { editor, node, getPos } = props;
  const containerRef = useRef<HTMLDivElement>(null);
  const [key, setKey] = useState(node.attrs.src);

  // Sync local state when node attributes change externally (e.g., via edit dialog)
  useEffect(() => {
    setKey(node.attrs.src);
  }, [node.attrs.src]);

  return (
    <NodeViewWrapper
      ref={containerRef}
      data-drag-handle
      className="relative text-center leading-none"
    >
      <div className="group/node-image-wrapper relative mx-auto rounded-md object-contain">
        <MinimalTiptapImageViewBlock
          {...props}
          key={key}
        />
        {editor.isEditable && (
          <ImageEditActions
            editor={editor}
            node={node}
            getPos={getPos}
          />
        )}
      </div>
    </NodeViewWrapper>
  );
};
