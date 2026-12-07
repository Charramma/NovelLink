import { memo } from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  Position,
  getBezierPath,
  type Edge,
  type EdgeProps,
} from '@xyflow/react';
import { clsx } from 'clsx';
import type { RelationDirection } from '../db/types';

export type RelationEdgeData = {
  label: string;
  direction: RelationDirection;
  color: string;
  dimmed: boolean;
};

export type RelationFlowEdge = Edge<RelationEdgeData, 'relation'>;

const NORMALS: Record<Position, { x: number; y: number }> = {
  [Position.Left]: { x: -1, y: 0 },
  [Position.Right]: { x: 1, y: 0 },
  [Position.Top]: { x: 0, y: -1 },
  [Position.Bottom]: { x: 0, y: 1 },
};

function arrowPoints(
  tip: { x: number; y: number },
  outward: { x: number; y: number },
  size = 10,
): string {
  const length = Math.hypot(outward.x, outward.y) || 1;
  const dx = -outward.x / length;
  const dy = -outward.y / length;
  const backX = tip.x - dx * size;
  const backY = tip.y - dy * size;
  const width = size * 0.5;
  const px = -dy;
  const py = dx;
  return [
    `${tip.x},${tip.y}`,
    `${backX + px * width},${backY + py * width}`,
    `${backX - px * width},${backY - py * width}`,
  ].join(' ');
}

export const RelationEdge = memo(function RelationEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  selected,
}: EdgeProps<RelationFlowEdge>) {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    curvature: 0.25,
  });

  const direction = data?.direction ?? 'forward';
  const color = data?.color ?? '#64748b';
  const dimmed = data?.dimmed ?? false;

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        style={{
          stroke: color,
          strokeWidth: selected ? 2.4 : 1.7,
          opacity: dimmed ? 0.18 : 1,
        }}
      />
      <polygon
        points={arrowPoints({ x: targetX, y: targetY }, NORMALS[targetPosition], 10)}
        fill={color}
        opacity={dimmed ? 0.18 : 1}
      />
      {direction === 'both' ? (
        <polygon
          points={arrowPoints({ x: sourceX, y: sourceY }, NORMALS[sourcePosition], 10)}
          fill={color}
          opacity={dimmed ? 0.18 : 1}
        />
      ) : null}
      {data?.label ? (
        <EdgeLabelRenderer>
          <div
            className={clsx(
              'pointer-events-none absolute rounded-full border bg-white px-2.5 py-1 text-[12px] leading-4 shadow-[0_1px_3px_rgba(15,23,42,0.1)] transition-opacity',
              selected
                ? 'border-[#c7c7cc] font-medium text-[#1d1d1f]'
                : 'border-[#e5e5ea] text-[#5f6368]',
              dimmed && 'opacity-25',
            )}
            style={{
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            }}
          >
            {data.label}
          </div>
        </EdgeLabelRenderer>
      ) : null}
    </>
  );
});
