import { describe, expect, it } from "vitest";

import { buildLevel, GAMES, MAX_PLAYERS } from "@/game/sim/levels";
import { JUMP, GRAVITY, stepBody, type Body, type Box } from "@/game/sim/physics";
import { findTagTarget, netRate, resolveTagger } from "@/game/sim/tag";

const floor: Box = { x: 0, y: -0.5, z: 0, w: 20, h: 1, d: 20, color: "#fff", kind: "floor" };
const wall: Box = { x: 3, y: 1.5, z: 0, w: 1, h: 3, d: 6, color: "#fff", kind: "solid" };

function run(body: Body, seconds: number, moveX: number, jump: boolean, boxes: Box[]) {
  for (let t = 0; t < seconds; t += 1 / 60) stepBody(body, moveX, 0, jump, boxes, 1 / 60);
}

describe("player physics", () => {
  it("lands on the floor and stays there", () => {
    const body: Body = { x: 0, y: 5, z: 0, vy: 0, grounded: false };
    run(body, 3, 0, false, [floor]);
    expect(body.y).toBeCloseTo(0, 5);
    expect(body.grounded).toBe(true);
  });

  it("cannot walk through a wall", () => {
    const body: Body = { x: 0, y: 0, z: 0, vy: 0, grounded: true };
    run(body, 3, 1, false, [floor, wall]);
    expect(body.x).toBeLessThan(2.5);
  });

  it("jumps to the expected height", () => {
    const body: Body = { x: 0, y: 0, z: 0, vy: 0, grounded: true };
    let peak = 0;
    stepBody(body, 0, 0, true, [floor], 1 / 60);
    for (let i = 0; i < 120; i += 1) {
      stepBody(body, 0, 0, false, [floor], 1 / 60);
      peak = Math.max(peak, body.y);
    }
    expect(peak).toBeGreaterThan((JUMP * JUMP) / (2 * GRAVITY) - 0.2);
    expect(body.grounded).toBe(true);
  });
});

describe("pega-pega rules", () => {
  it("keeps the tagger while they are in the room", () => {
    expect(resolveTagger("b", ["a", "b", "c"])).toBe("b");
  });
  it("passes the role to the lowest id when the tagger leaves", () => {
    expect(resolveTagger("z", ["c", "a", "b"])).toBe("a");
    expect(resolveTagger(null, [])).toBeNull();
  });
  it("tags only players within reach, closest first", () => {
    const me = { x: 0, y: 0, z: 0 };
    const others = [
      { id: "far", x: 5, y: 0, z: 0 },
      { id: "near", x: 1, y: 0, z: 0 },
      { id: "nearer", x: 0.5, y: 0, z: 0 },
    ];
    expect(findTagTarget(me, others)).toBe("nearer");
    expect(findTagTarget(me, [{ id: "far", x: 5, y: 0, z: 0 }])).toBeNull();
  });
});

describe("rooms", () => {
  it("stays inside the message budget for every room size", () => {
    for (let players = 1; players <= MAX_PLAYERS; players += 1) {
      expect(players * players * netRate(players)).toBeLessThanOrEqual(256);
    }
  });
  it("offers several games, each with a floor to spawn on", () => {
    expect(GAMES.length).toBeGreaterThanOrEqual(3);
    for (const game of GAMES) {
      const level = buildLevel(game.kind);
      const body: Body = { ...level.spawn, vy: 0, grounded: false };
      for (let i = 0; i < 120; i += 1) stepBody(body, 0, 0, false, level.boxes, 1 / 60);
      expect(body.grounded).toBe(true);
    }
  });
});
