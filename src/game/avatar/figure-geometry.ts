import * as THREE from "three";

export type PartName =
  | "head"
  | "torso"
  | "hips"
  | "armL"
  | "armR"
  | "handL"
  | "handR"
  | "legL"
  | "legR";

export type FigureParts = Record<PartName, THREE.BufferGeometry>;

const NODE_TO_PART: Record<string, PartName> = {
  head_0: "head",
  torso_0: "torso",
  pants_0: "hips",
  arm_left_0: "armL",
  arm_right_0: "armR",
  hand_left_0: "handL",
  hand_right_0: "handR",
  leg_left_0: "legL",
  leg_right_0: "legR",
};

/** Feet at y=0 and the body centred on the vertical axis; the model faces +Z. */
const OFFSET_Y = 0.919;
const OFFSET_Z = 0.149;
export const HIP_Y = 0.6;
export const SHOULDER_Y = 1.22;
export const FIGURE_HEIGHT = 1.84;

const PIVOT_Y: Record<PartName, number> = {
  head: 0,
  torso: 0,
  hips: 0,
  armL: SHOULDER_Y,
  armR: SHOULDER_Y,
  handL: SHOULDER_Y,
  handR: SHOULDER_Y,
  legL: HIP_Y,
  legR: HIP_Y,
};

function flipWinding(geometry: THREE.BufferGeometry) {
  const index = geometry.getIndex();
  if (!index) return;
  for (let i = 0; i + 2 < index.count; i += 3) {
    const b = index.getX(i + 1);
    index.setX(i + 1, index.getX(i + 2));
    index.setX(i + 2, b);
  }
  index.needsUpdate = true;
}

const cache = new WeakMap<THREE.Object3D, FigureParts>();

/**
 * Bakes each body part of the uploaded figure into its own geometry, in one shared space, so
 * parts can be coloured and swung on their own. The cached glTF scene is never changed.
 */
export function getFigureParts(scene: THREE.Object3D): FigureParts {
  const cached = cache.get(scene);
  if (cached) return cached;
  scene.updateMatrixWorld(true);
  const found = new Map<PartName, THREE.BufferGeometry>();
  scene.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    const part = NODE_TO_PART[object.name];
    if (!part) return;
    const source: unknown = object.geometry;
    if (!(source instanceof THREE.BufferGeometry)) return;
    const geometry = source.clone();
    geometry.applyMatrix4(object.matrixWorld);
    if (object.matrixWorld.determinant() < 0) flipWinding(geometry);
    geometry.translate(0, OFFSET_Y - PIVOT_Y[part], OFFSET_Z);
    geometry.deleteAttribute("uv");
    found.set(part, geometry);
  });
  const fallback = new THREE.BoxGeometry(0.2, 0.2, 0.2);
  const get = (name: PartName) => found.get(name) ?? fallback;
  const parts: FigureParts = {
    head: get("head"),
    torso: get("torso"),
    hips: get("hips"),
    armL: get("armL"),
    armR: get("armR"),
    handL: get("handL"),
    handR: get("handR"),
    legL: get("legL"),
    legR: get("legR"),
  };
  cache.set(scene, parts);
  return parts;
}
