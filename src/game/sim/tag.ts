export const TAG_RADIUS = 1.5;
/** Seconds a new tagger must wait before tagging someone. */
export const TAG_COOLDOWN = 2.5;

/** Keeps the current tagger while they are in the room; otherwise the lowest id takes over. */
export function resolveTagger(current: string | null, playerIds: readonly string[]): string | null {
  if (current !== null && playerIds.includes(current)) return current;
  return playerIds.toSorted()[0] ?? null;
}

type Point = { x: number; y: number; z: number };

/** The closest player within reach of the tagger, or null. */
export function findTagTarget(
  tagger: Point,
  others: ReadonlyArray<{ id: string } & Point>,
  radius: number = TAG_RADIUS,
): string | null {
  let best: string | null = null;
  let bestDistance = radius;
  for (const other of others) {
    const distance = Math.hypot(other.x - tagger.x, other.y - tagger.y, other.z - tagger.z);
    if (distance <= bestDistance) {
      best = other.id;
      bestDistance = distance;
    }
  }
  return best;
}

/** Net sends per second for a room size, keeping players² × rate under the message budget. */
export function netRate(players: number): number {
  if (players <= 5) return 8;
  if (players === 6) return 6;
  return 4;
}
