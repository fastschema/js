import { BaseEdge } from "reactflow";

import type { EdgeProps } from "reactflow";

const WIDTH = 70;

/**
 * The line of a relation from a schema to itself. It leaves and enters on the
 * right side, so that it does not run across the fields.
 */
export const SelfRelationEdge = ({
  sourceX,
  sourceY,
  targetX,
  targetY,
  ...props
}: EdgeProps) => {
  // Without a distance between the ends, the loop needs a height of its own.
  const loop = Math.abs(targetY - sourceY) < 10 ? 24 : 0;
  const x = Math.max(sourceX, targetX) + WIDTH;
  return (
    <BaseEdge
      path={`M ${sourceX},${sourceY} C ${x},${sourceY - loop} ${x},${targetY + loop} ${targetX},${targetY}`}
      labelX={x - WIDTH / 4}
      labelY={(sourceY + targetY) / 2}
      label={props.label}
      labelStyle={props.labelStyle}
      labelShowBg={props.labelShowBg}
      labelBgStyle={props.labelBgStyle}
      labelBgPadding={props.labelBgPadding}
      labelBgBorderRadius={props.labelBgBorderRadius}
      style={props.style}
      markerStart={props.markerStart}
      markerEnd={props.markerEnd}
      interactionWidth={props.interactionWidth}
    />
  );
};
