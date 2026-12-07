import type { Character } from '../db/types';

const NODE_WIDTH = 208;
const NODE_HEIGHT = 96;

export function findFreePosition(
  characters: Character[],
  center: { x: number; y: number },
): { x: number; y: number } {
  const base = { x: center.x - NODE_WIDTH / 2, y: center.y - NODE_HEIGHT / 2 };
  let candidate = base;

  for (let step = 0; step < 60; step += 1) {
    const collides = characters.some(
      (character) =>
        Math.abs(character.x - candidate.x) < NODE_WIDTH * 0.9 &&
        Math.abs(character.y - candidate.y) < NODE_HEIGHT * 0.9,
    );
    if (!collides) return candidate;
    candidate = {
      x: base.x + (step + 1) * 32,
      y: base.y + (step + 1) * 40,
    };
  }

  return candidate;
}
