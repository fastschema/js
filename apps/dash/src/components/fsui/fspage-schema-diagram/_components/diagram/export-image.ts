import { getRectOfNodes, getTransformForBounds } from "reactflow";

import type { Node } from "reactflow";

const PADDING = 40;
// Browsers refuse larger pictures or draw them empty.
const MAX_SIDE = 8000;
// By default every element gets a copy of all properties, 16 MB for ten
// schemas. These are the ones the diagram uses, with the variables for the
// colors of the lines and labels.
const STYLE_PROPERTIES = `
  --relation-line --relation-line-hover --background --foreground
  --muted-foreground
  display visibility opacity overflow position inset top right bottom left
  z-index box-sizing width height min-width min-height max-width max-height
  margin padding border-top border-right border-bottom border-left border-radius border-collapse box-shadow
  background-color color transform transform-origin
  flex-direction flex-grow flex-shrink flex-basis flex-wrap
  align-items align-self justify-content gap
  font-family font-size font-weight font-style line-height letter-spacing
  text-align text-transform text-overflow white-space
  fill fill-opacity stroke stroke-width stroke-opacity stroke-dasharray
  stroke-linecap stroke-linejoin text-anchor dominant-baseline
`
  .trim()
  .split(/\s+/);

/** Draws the complete diagram, not only the part on the screen. */
export const exportDiagram = async (
  container: HTMLElement,
  nodes: Node[],
  format: "png" | "svg",
): Promise<string> => {
  const viewport = container.querySelector<HTMLElement>(
    ".react-flow__viewport",
  );
  if (!viewport) throw new Error("The diagram is not ready");

  // Only needed here, so the page does not load it.
  const { toPng, toSvg } = await import("html-to-image");
  const bounds = getRectOfNodes(nodes);
  const width = bounds.width + 2 * PADDING;
  const height = bounds.height + 2 * PADDING;
  const [x, y, zoom] = getTransformForBounds(bounds, width, height, 1, 1, 0);
  const options = {
    // A canvas does not know the variables of the theme.
    backgroundColor: getComputedStyle(document.body).backgroundColor,
    includeStyleProperties: STYLE_PROPERTIES,
    width,
    height,
    style: {
      width: `${width}px`,
      height: `${height}px`,
      transform: `translate(${x}px, ${y}px) scale(${zoom})`,
    },
  };
  return format === "png"
    ? toPng(viewport, {
        ...options,
        pixelRatio: Math.min(2, MAX_SIDE / Math.max(width, height)),
      })
    : toSvg(viewport, options);
};
