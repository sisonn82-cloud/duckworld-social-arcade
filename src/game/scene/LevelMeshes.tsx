import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";

import { groundTexture } from "@/game/avatar/textures";
import type { Level } from "@/game/sim/levels";
import type { Box } from "@/game/sim/physics";

const dummy = new THREE.Object3D();
const tint = new THREE.Color();

function Floor({ box, level }: { box: Box; level: Level }) {
  const texture = useMemo(() => {
    const t = groundTexture(level.ground.base, level.ground.stud).clone();
    t.repeat.set(box.w / 4, box.d / 4);
    t.needsUpdate = true;
    return t;
  }, [box.w, box.d, level.ground.base, level.ground.stud]);
  return (
    <mesh position={[box.x, box.y, box.z]} receiveShadow>
      <boxGeometry args={[box.w, box.h, box.d]} />
      <meshStandardMaterial map={texture} roughness={0.55} />
    </mesh>
  );
}

function Blocks({ boxes }: { boxes: Box[] }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    boxes.forEach((box, i) => {
      dummy.position.set(box.x, box.y, box.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(box.w, box.h, box.d);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      tint.set(box.color).offsetHSL(0, 0, ((i * 37) % 9) / 200 - 0.02);
      mesh.setColorAt(i, tint);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [boxes]);
  if (boxes.length === 0) return null;
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, boxes.length]} castShadow receiveShadow>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial roughness={0.35} />
    </instancedMesh>
  );
}

function Trees({ level }: { level: Level }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const count = level.trees.length * 2;
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    level.trees.forEach((tree, i) => {
      for (let layer = 0; layer < 2; layer += 1) {
        const s = tree.scale * (layer === 0 ? 1 : 0.72);
        dummy.position.set(tree.x, 2.6 * tree.scale + layer * 1.5 * tree.scale, tree.z);
        dummy.rotation.set(0, i * 0.7, 0);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        mesh.setMatrixAt(i * 2 + layer, dummy.matrix);
        tint.set(i % 3 === 0 ? "#1f8f3a" : "#27a644").offsetHSL(0, 0, layer * 0.04);
        mesh.setColorAt(i * 2 + layer, tint);
      }
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [level]);
  if (count === 0) return null;
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} castShadow receiveShadow>
      <coneGeometry args={[1.9, 2.6, 8]} />
      <meshStandardMaterial roughness={0.7} flatShading />
    </instancedMesh>
  );
}

const STUD_COLORS = ["#ffffff", "#f6c21c", "#e0218a", "#2f7de1", "#f2701b"];

/** Small loose studs around the floor, so the ground near the camera is never empty. */
function Studs({ floor }: { floor: Box }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const count = Math.min(420, Math.round((floor.w * floor.d) / 18));
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    for (let i = 0; i < count; i += 1) {
      const u = ((i * 0.61803) % 1) - 0.5;
      const v = ((i * 0.41421 + (i % 7) * 0.09) % 1) - 0.5;
      dummy.position.set(floor.x + u * (floor.w - 3), floor.y + floor.h / 2 + 0.05, floor.z + v * (floor.d - 3));
      dummy.rotation.set(0, i, 0);
      const s = 0.7 + (i % 4) * 0.2;
      dummy.scale.set(s, 1, s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, tint.set(STUD_COLORS[i % STUD_COLORS.length] ?? "#ffffff"));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [floor, count]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} receiveShadow>
      <cylinderGeometry args={[0.16, 0.16, 0.1, 10]} />
      <meshStandardMaterial roughness={0.3} />
    </instancedMesh>
  );
}

/** A slowly turning duckdol coin: the scene always has something in motion. */
function Beacon({ x, y, z, color }: { x: number; y: number; z: number; color: string }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const group = ref.current;
    if (!group) return;
    group.rotation.y = clock.elapsedTime * 1.4;
    group.position.y = y + Math.sin(clock.elapsedTime * 2) * 0.25;
  });
  return (
    <group ref={ref} position={[x, y, z]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.9, 0.9, 0.22, 28]} />
        <meshStandardMaterial color={color} roughness={0.25} metalness={0.6} />
      </mesh>
    </group>
  );
}

export function LevelMeshes({ level }: { level: Level }) {
  const floors = useMemo(() => level.boxes.filter((b) => b.kind === "floor"), [level]);
  const blocks = useMemo(() => level.boxes.filter((b) => b.kind !== "floor"), [level]);
  const finish = level.boxes.find((b) => b.kind === "finish");
  const mainFloor = floors[0];
  return (
    <group>
      {floors.map((box) => (
        <Floor key={`${box.x}:${box.z}`} box={box} level={level} />
      ))}
      <Blocks boxes={blocks} />
      <Trees level={level} />
      {mainFloor && mainFloor.w > 20 ? <Studs floor={mainFloor} /> : null}
      {finish ? (
        <Beacon x={finish.x} y={finish.y + 3} z={finish.z} color="#15c21a" />
      ) : (
        <Beacon x={0} y={4.4} z={0} color="#f6c21c" />
      )}
    </group>
  );
}
