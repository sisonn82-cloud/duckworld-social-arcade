import { Environment, Lightformer, OrbitControls, ContactShadows } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Suspense } from "react";

import { AvatarFigure } from "@/game/avatar/AvatarFigure";
import type { AvatarConfig, Catalog } from "@/lib/avatar";

type Props = { avatar: AvatarConfig; catalog: Catalog; autoRotate?: boolean };

/** Turntable preview of an avatar, for the site pages (not the games). */
export default function AvatarViewer({ avatar, catalog, autoRotate = false }: Props) {
  const reduced =
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return (
    <Canvas shadows dpr={[1, 2]} camera={{ fov: 32, position: [1.6, 1.5, 4.6], near: 0.1, far: 50 }}>
      <Environment resolution={64}>
        <Lightformer intensity={2.2} position={[0, 6, 2]} scale={[10, 10, 1]} rotation-x={Math.PI / 2} />
        <Lightformer intensity={1.2} color="#d6ffd9" position={[-5, 2, 1]} rotation-y={Math.PI / 2} scale={[8, 4, 1]} />
        <Lightformer intensity={1.4} color="#fff6d6" position={[5, 2, 2]} rotation-y={-Math.PI / 2} scale={[8, 4, 1]} />
        <Lightformer intensity={0.6} position={[0, 1, 6]} scale={[10, 4, 1]} />
      </Environment>
      <directionalLight position={[3, 6, 4]} intensity={1.6} castShadow shadow-mapSize={[1024, 1024]} shadow-normalBias={0.04} />
      <Suspense fallback={null}>
        <AvatarFigure avatar={avatar} catalog={catalog} />
      </Suspense>
      <ContactShadows position={[0, 0.001, 0]} opacity={0.45} scale={5} blur={2.4} far={3} />
      <OrbitControls
        target={[0, 1.0, 0]}
        enablePan={false}
        enableZoom={false}
        minPolarAngle={Math.PI / 3}
        maxPolarAngle={Math.PI / 1.9}
        autoRotate={autoRotate && !reduced}
        autoRotateSpeed={2.2}
      />
    </Canvas>
  );
}
