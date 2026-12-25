import { Environment } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Bloom, EffectComposer, N8AO, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { Suspense } from "react";

import sky from "@/assets/duck-sky.hdr.asset.json";
import { GameScene } from "@/game/scene/GameScene";

type Props = React.ComponentProps<typeof GameScene>;

/** The one canvas of a game. Keep fast-changing React state out of this component. */
export function GameCanvas(props: Props) {
  return (
    <Canvas shadows dpr={[1, 1.5]} camera={{ fov: 55, near: 0.5, far: 260, position: [0, 6, 22] }}>
      <Suspense fallback={null}>
        <Environment files={sky.url} background environmentIntensity={0.45} />
      </Suspense>
      <fog attach="fog" args={[props.level.fog, 45, 260]} />
      <GameScene {...props} />
      <EffectComposer>
        <N8AO aoRadius={2} intensity={2} halfRes />
        <Bloom mipmapBlur luminanceThreshold={1} intensity={0.35} />
        <Vignette darkness={0.35} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>
    </Canvas>
  );
}
