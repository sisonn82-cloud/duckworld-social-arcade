export type BoxKind = "solid" | "floor" | "checkpoint" | "finish" | "bounce";

/** An axis-aligned block; x, y, z is its centre. */
export type Box = {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  color: string;
  kind: BoxKind;
};

export type Body = { x: number; y: number; z: number; vy: number; grounded: boolean };

export const PLAYER_HALF_WIDTH = 0.32;
export const PLAYER_HEIGHT = 1.8;
export const SPEED = 7;
export const JUMP = 9.5;
export const GRAVITY = 26;
export const BOUNCE = 17;
export const STEP_UP = 0.4;

function overlaps(b: Body, box: Box): boolean {
  return (
    Math.abs(b.x - box.x) < PLAYER_HALF_WIDTH + box.w / 2 &&
    Math.abs(b.z - box.z) < PLAYER_HALF_WIDTH + box.d / 2 &&
    b.y < box.y + box.h / 2 &&
    b.y + PLAYER_HEIGHT > box.y - box.h / 2
  );
}

/**
 * Advances one player by dt seconds. moveX/moveZ is the wanted direction (length at most 1).
 * Returns the block the player landed on this step, if any.
 */
export function stepBody(
  b: Body,
  moveX: number,
  moveZ: number,
  jump: boolean,
  boxes: readonly Box[],
  dt: number,
): Box | null {
  if (jump && b.grounded) {
    b.vy = JUMP;
    b.grounded = false;
  }

  const dx = moveX * SPEED * dt;
  if (dx !== 0) {
    b.x += dx;
    for (const box of boxes) {
      if (!overlaps(b, box)) continue;
      const rise = box.y + box.h / 2 - b.y;
      if (rise <= STEP_UP && b.vy <= 0) b.y += rise;
      else b.x = box.x + (dx > 0 ? -1 : 1) * (box.w / 2 + PLAYER_HALF_WIDTH);
    }
  }
  const dz = moveZ * SPEED * dt;
  if (dz !== 0) {
    b.z += dz;
    for (const box of boxes) {
      if (!overlaps(b, box)) continue;
      const rise = box.y + box.h / 2 - b.y;
      if (rise <= STEP_UP && b.vy <= 0) b.y += rise;
      else b.z = box.z + (dz > 0 ? -1 : 1) * (box.d / 2 + PLAYER_HALF_WIDTH);
    }
  }

  b.vy -= GRAVITY * dt;
  b.y += b.vy * dt;
  b.grounded = false;
  let landed: Box | null = null;
  for (const box of boxes) {
    if (!overlaps(b, box)) continue;
    if (b.vy <= 0) {
      b.y = box.y + box.h / 2;
      landed = box;
      if (box.kind === "bounce") {
        b.vy = BOUNCE;
      } else {
        b.vy = 0;
        b.grounded = true;
      }
    } else {
      b.y = box.y - box.h / 2 - PLAYER_HEIGHT;
      b.vy = 0;
    }
  }
  return landed;
}
