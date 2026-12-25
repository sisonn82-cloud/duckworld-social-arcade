import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";

import figureModel from "@/assets/models/duck-figure.glb.asset.json";
import { Hair, Hat } from "@/game/avatar/Accessories";
import { getFigureParts, HIP_Y, SHOULDER_Y } from "@/game/avatar/figure-geometry";
import { faceTexture, shirtTexture } from "@/game/avatar/textures";
import type { AvatarConfig, Catalog } from "@/lib/avatar";

/** Mutable walk state the game writes every frame; the figure only reads it. */
export type Motion = { moving: number; air: boolean };

type Props = {
  avatar: AvatarConfig;
  catalog: Catalog;
  motion?: RefObject<Motion>;
};

function Part({ geometry, color }: { geometry: THREE.BufferGeometry; color: string }) {
  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial color={color} roughness={0.32} />
    </mesh>
  );
}

export function AvatarFigure({ avatar, catalog, motion: motionRef }: Props) {
  const { scene } = useGLTF(figureModel.url);
  const parts = useMemo(() => getFigureParts(scene), [scene]);
  const legL = useRef<THREE.Group>(null);
  const legR = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const phase = useRef(0);

  useFrame((_, rawDelta) => {
    const motion = motionRef?.current;
    if (!motion) return;
    const delta = Math.min(rawDelta, 0.05);
    phase.current += delta * 11 * motion.moving;
    const swing = Math.sin(phase.current) * 0.75 * Math.min(motion.moving, 1);
    const lift = motion.air ? -2.5 : 0;
    const k = 1 - Math.exp(-14 * delta);
    const set = (group: THREE.Group | null, target: number) => {
      if (group) group.rotation.x += (target - group.rotation.x) * k;
    };
    set(legL.current, motion.air ? 0.25 : swing);
    set(legR.current, motion.air ? -0.25 : -swing);
    set(armL.current, motion.air ? lift : -swing);
    set(armR.current, motion.air ? lift : swing);
  });

  const item = (id: string | null) => (id ? catalog.get(id) : undefined);
  const hair = item(avatar.slots.hair);
  const hat = item(avatar.slots.hat);
  const face = item(avatar.slots.face);
  const shirt = item(avatar.slots.shirt);
  const pants = item(avatar.slots.pants);

  const shirtColor = shirt ? (avatar.tints.shirt ?? shirt.color) : null;
  const pantsColor = pants ? (avatar.tints.pants ?? pants.color) : null;
  const torso = shirtColor ?? avatar.body.torso;
  const arms = shirtColor ?? avatar.body.arms;
  const legs = pantsColor ?? avatar.body.legs;
  const skin = avatar.body.head;
  const print = shirt ? shirtTexture(shirt.style) : null;
  const sideStripe = pants?.style === "stripe";

  return (
    <group>
      <Part geometry={parts.head} color={skin} />
      <Part geometry={parts.torso} color={torso} />
      <Part geometry={parts.hips} color={legs} />
      <group ref={legL} position={[0, HIP_Y, 0]}>
        <Part geometry={parts.legL} color={legs} />
        {sideStripe ? (
          <mesh position={[-0.321, -0.3, 0]}>
            <boxGeometry args={[0.012, 0.56, 0.08]} />
            <meshStandardMaterial color="#ffffff" />
          </mesh>
        ) : null}
      </group>
      <group ref={legR} position={[0, HIP_Y, 0]}>
        <Part geometry={parts.legR} color={legs} />
        {sideStripe ? (
          <mesh position={[0.321, -0.3, 0]}>
            <boxGeometry args={[0.012, 0.56, 0.08]} />
            <meshStandardMaterial color="#ffffff" />
          </mesh>
        ) : null}
      </group>
      <group ref={armL} position={[0, SHOULDER_Y, 0]}>
        <Part geometry={parts.armL} color={arms} />
        <Part geometry={parts.handL} color={skin} />
      </group>
      <group ref={armR} position={[0, SHOULDER_Y, 0]}>
        <Part geometry={parts.armR} color={arms} />
        <Part geometry={parts.handR} color={skin} />
      </group>

      {face ? (
        <mesh position={[0, 1.555, 0]}>
          <cylinderGeometry args={[0.243, 0.243, 0.3, 24, 1, true, -0.8, 1.6]} />
          <meshBasicMaterial
            map={faceTexture(face.style)}
            transparent
            polygonOffset
            polygonOffsetFactor={-2}
            polygonOffsetUnits={-2}
            toneMapped={false}
          />
        </mesh>
      ) : null}
      {print ? (
        <mesh position={[0, 1.03, 0.186]}>
          <planeGeometry args={[0.4, 0.4]} />
          <meshStandardMaterial
            map={print}
            transparent
            roughness={0.5}
            polygonOffset
            polygonOffsetFactor={-2}
            polygonOffsetUnits={-2}
          />
        </mesh>
      ) : null}
      {hair ? <Hair style={hair.style} color={avatar.tints.hair ?? hair.color} /> : null}
      {hat ? <Hat style={hat.style} color={avatar.tints.hat ?? hat.color} /> : null}
    </group>
  );
}

useGLTF.preload(figureModel.url);
