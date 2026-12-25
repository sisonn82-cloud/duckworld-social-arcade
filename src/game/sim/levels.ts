import type { Box, BoxKind } from "@/game/sim/physics";

export type GameKind = "hangout" | "obby" | "tag";

export type Tree = { x: number; z: number; scale: number };

export type Level = {
  boxes: Box[];
  trees: Tree[];
  spawn: { x: number; y: number; z: number };
  killY: number;
  ground: { base: string; stud: string };
  fog: string;
};

export type GameDef = {
  id: string;
  name: string;
  tagline: string;
  description: string;
  kind: GameKind;
  howTo: string;
};

export const MAX_PLAYERS = 8;

export const GAMES: readonly GameDef[] = [
  {
    id: "praca",
    name: "Praça Duck",
    tagline: "Passeie e converse",
    description: "Uma praça de blocos para encontrar os amigos, pular nos trampolins e mostrar o avatar.",
    kind: "hangout",
    howTo: "Explore a praça, suba na torre e pule nos blocos amarelos.",
  },
  {
    id: "parkour",
    name: "Parkour nas Nuvens",
    tagline: "Corra até o topo",
    description: "Pule de bloco em bloco sem cair. Quem chega mais rápido à bandeira verde?",
    kind: "obby",
    howTo: "Chegue ao bloco verde no topo. Blocos azuis salvam seu progresso. R recomeça.",
  },
  {
    id: "pega",
    name: "Pega-Pega",
    tagline: "Fuja do pegador",
    description: "Um jogador é o pegador. Encostou, passou a vez! Use os blocos da arena para escapar.",
    kind: "tag",
    howTo: "O pegador tem a seta vermelha. Encoste em alguém para passar a vez.",
  },
];

export function findGame(id: string): GameDef | undefined {
  return GAMES.find((game) => game.id === id);
}

function box(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: string,
  kind: BoxKind = "solid",
): Box {
  return { x, y, z, w, h, d, color, kind };
}

const BRICKS = ["#d6332a", "#2f7de1", "#f6c21c", "#f2701b", "#8e44ff", "#19b6c9", "#ffffff"];

function brick(i: number): string {
  return BRICKS[i % BRICKS.length] ?? "#ffffff";
}

function walls(size: number, height: number, color: string): Box[] {
  const half = size / 2;
  return [
    box(0, height / 2, -half, size + 1, height, 1, color),
    box(0, height / 2, half, size + 1, height, 1, color),
    box(-half, height / 2, 0, 1, height, size + 1, color),
    box(half, height / 2, 0, 1, height, size + 1, color),
  ];
}

function plaza(): Level {
  const boxes: Box[] = [box(0, -0.5, 0, 90, 1, 90, "#2fae3a", "floor"), ...walls(90, 1.4, "#e9e4d6")];
  // Fountain in the middle.
  boxes.push(box(0, 0.3, -4, 9, 0.6, 1, "#c9ccd1"), box(0, 0.3, 4, 9, 0.6, 1, "#c9ccd1"));
  boxes.push(box(-4, 0.3, 0, 1, 0.6, 7, "#c9ccd1"), box(4, 0.3, 0, 1, 0.6, 7, "#c9ccd1"));
  boxes.push(box(0, 0.05, 0, 7, 0.1, 7, "#3aa7f2"), box(0, 1.2, 0, 1.4, 2.4, 1.4, "#c9ccd1"));
  // Stair tower.
  for (let i = 0; i < 10; i += 1) {
    boxes.push(box(18 + i * 1.2, 0.2 + i * 0.4, -14, 1.2, 0.4 + i * 0.8, 4, brick(i)));
  }
  boxes.push(box(33, 2, -14, 8, 4, 8, "#d6332a"), box(33, 4.6, -14, 3, 1.2, 3, "#f6c21c", "bounce"));
  // Trampolines and loose bricks.
  boxes.push(box(-16, 0.2, 12, 3, 0.4, 3, "#f6c21c", "bounce"), box(-22, 0.2, 18, 3, 0.4, 3, "#f6c21c", "bounce"));
  for (let i = 0; i < 14; i += 1) {
    const angle = i * 2.399;
    const radius = 14 + ((i * 7) % 20);
    const h = 1 + (i % 3);
    boxes.push(box(Math.cos(angle) * radius, h / 2, Math.sin(angle) * radius, 2, h, 2, brick(i + 2)));
  }
  // Floating path.
  for (let i = 0; i < 7; i += 1) {
    boxes.push(box(-20 - i * 3.4, 1.2 + i * 0.7, -18 + (i % 2) * 2, 2.2, 0.5, 2.2, brick(i + 4)));
  }
  const trees: Tree[] = [];
  for (let i = 0; i < 26; i += 1) {
    const angle = i * 2.399 + 0.6;
    const radius = 24 + ((i * 11) % 18);
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    trees.push({ x, z, scale: 0.9 + (i % 4) * 0.18 });
    boxes.push(box(x, 1, z, 0.9, 2, 0.9, "#7a4a21"));
  }
  return {
    boxes,
    trees,
    spawn: { x: 0, y: 0.1, z: 12 },
    killY: -20,
    ground: { base: "#2fae3a", stud: "#39c046" },
    fog: "#cfe3f2",
  };
}

function parkour(): Level {
  const boxes: Box[] = [box(0, -0.5, 0, 10, 1, 10, "#2fae3a", "floor")];
  let x = 0;
  let y = 0;
  let z = -8.5;
  for (let i = 0; i < 26; i += 1) {
    const checkpoint = i > 0 && i % 6 === 0;
    const bounce = i === 9 || i === 20;
    const size = checkpoint ? 4 : bounce ? 2.4 : 2.6 - (i % 3) * 0.3;
    const kind: BoxKind = checkpoint ? "checkpoint" : bounce ? "bounce" : "solid";
    const color = checkpoint ? "#2f7de1" : bounce ? "#f6c21c" : brick(i);
    boxes.push(box(x, y, z, size, 0.6, size, color, kind));
    const turn = Math.sin(i * 0.9) * 2.6;
    x += turn;
    z -= 4.3 - Math.abs(turn) * 0.35;
    y += bounce ? 3.2 : 0.75;
  }
  boxes.push(box(x, y, z - 1, 7, 0.8, 7, "#15c21a", "finish"));
  return {
    boxes,
    trees: [],
    spawn: { x: 0, y: 0.1, z: 2 },
    killY: -14,
    ground: { base: "#2fae3a", stud: "#39c046" },
    fog: "#d7e8f7",
  };
}

function arena(): Level {
  const boxes: Box[] = [box(0, -0.5, 0, 46, 1, 46, "#e0b13a", "floor"), ...walls(46, 3, "#2f7de1")];
  for (let ix = -2; ix <= 2; ix += 1) {
    for (let iz = -2; iz <= 2; iz += 1) {
      if (ix === 0 && iz === 0) continue;
      const i = (ix + 2) * 5 + iz + 2;
      const h = 1 + (i % 3) * 0.9;
      const w = i % 2 === 0 ? 3 : 1.6;
      const d = i % 2 === 0 ? 1.6 : 3;
      boxes.push(box(ix * 8, h / 2, iz * 8, w, h, d, brick(i)));
    }
  }
  boxes.push(box(0, 0.2, 0, 3, 0.4, 3, "#f6c21c", "bounce"));
  return {
    boxes,
    trees: [],
    spawn: { x: 0, y: 0.1, z: 14 },
    killY: -20,
    ground: { base: "#e0b13a", stud: "#ecc04a" },
    fog: "#f1e6cf",
  };
}

export function buildLevel(kind: GameKind): Level {
  if (kind === "obby") return parkour();
  if (kind === "tag") return arena();
  return plaza();
}

/** Spreads players around the spawn point so they do not stack. */
export function spawnPoint(level: Level, playerId: string): { x: number; y: number; z: number } {
  let hash = 0;
  for (const char of playerId) hash = (hash * 31 + char.charCodeAt(0)) % 360;
  const angle = (hash / 360) * Math.PI * 2;
  return {
    x: level.spawn.x + Math.cos(angle) * 1.8,
    y: level.spawn.y,
    z: level.spawn.z + Math.sin(angle) * 1.8,
  };
}
