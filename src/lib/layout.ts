import dagre from '@dagrejs/dagre';
import type { Character, Relation } from '../db/types';

const DEFAULT_WIDTH = 208;
const DEFAULT_HEIGHT = 104;

export type LayoutDirection = 'LR' | 'TB';

export function computeLayout(
  characters: Character[],
  relations: Relation[],
  direction: LayoutDirection,
  sizes: Map<string, { width?: number; height?: number }>,
): Record<string, { x: number; y: number }> {
  const graph = new dagre.graphlib.Graph();
  graph.setGraph({
    rankdir: direction,
    nodesep: 52,
    ranksep: 84,
    marginx: 24,
    marginy: 24,
  });
  graph.setDefaultEdgeLabel(() => ({}));

  characters.forEach((character) => {
    const size = sizes.get(character.id);
    graph.setNode(character.id, {
      width: size?.width ?? DEFAULT_WIDTH,
      height: size?.height ?? DEFAULT_HEIGHT,
    });
  });

  relations.forEach((relation) => {
    if (graph.hasNode(relation.sourceId) && graph.hasNode(relation.targetId)) {
      graph.setEdge(relation.sourceId, relation.targetId);
    }
  });

  dagre.layout(graph);

  const positions: Record<string, { x: number; y: number }> = {};
  characters.forEach((character) => {
    const node = graph.node(character.id) as
      | { x: number; y: number; width: number; height: number }
      | undefined;
    if (!node) return;
    positions[character.id] = {
      x: Math.round(node.x - node.width / 2),
      y: Math.round(node.y - node.height / 2),
    };
  });
  return positions;
}
