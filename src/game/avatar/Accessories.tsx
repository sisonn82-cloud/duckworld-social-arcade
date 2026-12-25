import * as THREE from "three";

const HEAD_Y = 1.54;
const R = 0.245;

function Plastic({ color }: { color: string }) {
  return <meshStandardMaterial color={color} roughness={0.45} />;
}

const SPIKES: Array<[number, number, number]> = [
  [0, 0.2, 0.12],
  [0.14, 0.17, 0.04],
  [-0.14, 0.17, 0.04],
  [0.09, 0.19, -0.1],
  [-0.09, 0.19, -0.1],
  [0, 0.16, -0.19],
  [0.2, 0.1, -0.06],
  [-0.2, 0.1, -0.06],
];

export function Hair({ style, color }: { style: string; color: string }) {
  if (style === "afro") {
    return (
      <mesh position={[0, HEAD_Y + 0.1, -0.05]} castShadow>
        <sphereGeometry args={[0.37, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
        <meshStandardMaterial color={color} roughness={0.95} side={THREE.DoubleSide} />
      </mesh>
    );
  }
  if (style === "mohawk") {
    return (
      <mesh position={[0, HEAD_Y + 0.27, -0.02]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.2, 0.2, 0.09, 18, 1, false, 0, Math.PI]} />
        <Plastic color={color} />
      </mesh>
    );
  }
  return (
    <group position={[0, HEAD_Y + 0.07, 0]}>
      <mesh scale={[1, 0.85, 1]} castShadow>
        <sphereGeometry args={[R + 0.035, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
        <meshStandardMaterial color={color} roughness={0.45} side={THREE.DoubleSide} />
      </mesh>
      {style !== "spiky" ? (
        <mesh position={[0, -0.06, 0]} castShadow>
          <cylinderGeometry
            args={[R + 0.035, R + 0.035, 0.12, 20, 1, true, Math.PI * 0.42, Math.PI * 1.16]}
          />
          <meshStandardMaterial color={color} roughness={0.45} side={THREE.DoubleSide} />
        </mesh>
      ) : null}
      {style === "long" ? (
        <mesh position={[0, -0.26, 0]} castShadow>
          <cylinderGeometry
            args={[R + 0.035, R + 0.06, 0.4, 20, 1, true, Math.PI * 0.5, Math.PI]}
          />
          <meshStandardMaterial color={color} roughness={0.45} side={THREE.DoubleSide} />
        </mesh>
      ) : null}
      {style === "spiky"
        ? SPIKES.map(([x, y, z]) => (
            <mesh
              key={`${x}:${z}`}
              position={[x, y, z]}
              rotation={[z * 2.2, 0, -x * 2.6]}
              castShadow
            >
              <coneGeometry args={[0.075, 0.2, 8]} />
              <Plastic color={color} />
            </mesh>
          ))
        : null}
    </group>
  );
}

const CROWN_POINTS = [0, 1, 2, 3, 4, 5];

export function Hat({ style, color }: { style: string; color: string }) {
  if (style === "party") {
    return (
      <group position={[0, HEAD_Y + 0.48, 0]}>
        <mesh castShadow>
          <coneGeometry args={[0.17, 0.44, 18]} />
          <Plastic color={color} />
        </mesh>
        <mesh position={[0, 0.24, 0]}>
          <sphereGeometry args={[0.05, 10, 8]} />
          <Plastic color="#f6c21c" />
        </mesh>
      </group>
    );
  }
  if (style === "top") {
    return (
      <group position={[0, HEAD_Y + 0.27, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.37, 0.37, 0.035, 24]} />
          <Plastic color={color} />
        </mesh>
        <mesh position={[0, 0.19, 0]} castShadow>
          <cylinderGeometry args={[0.24, 0.23, 0.36, 24]} />
          <Plastic color={color} />
        </mesh>
        <mesh position={[0, 0.06, 0]}>
          <cylinderGeometry args={[0.236, 0.236, 0.07, 24]} />
          <Plastic color="#15c21a" />
        </mesh>
      </group>
    );
  }
  if (style === "crown") {
    return (
      <group position={[0, HEAD_Y + 0.33, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.24, 0.22, 0.13, 24, 1, true]} />
          <meshStandardMaterial color={color} roughness={0.25} metalness={0.7} side={THREE.DoubleSide} />
        </mesh>
        {CROWN_POINTS.map((i) => {
          const a = (i / CROWN_POINTS.length) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.sin(a) * 0.23, 0.11, Math.cos(a) * 0.23]} castShadow>
              <coneGeometry args={[0.055, 0.13, 4]} />
              <meshStandardMaterial color={color} roughness={0.25} metalness={0.7} />
            </mesh>
          );
        })}
      </group>
    );
  }
  const beanie = style === "beanie";
  return (
    <group position={[0, HEAD_Y + 0.1, 0]}>
      <mesh scale={[1, 0.9, 1]} castShadow>
        <sphereGeometry args={[R + 0.065, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
        <meshStandardMaterial color={color} roughness={beanie ? 0.9 : 0.45} side={THREE.DoubleSide} />
      </mesh>
      {beanie ? (
        <>
          <mesh position={[0, 0.02, 0]}>
            <cylinderGeometry args={[R + 0.08, R + 0.08, 0.08, 22]} />
            <meshStandardMaterial color="#ffffff" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.31, 0]} castShadow>
            <sphereGeometry args={[0.075, 10, 8]} />
            <meshStandardMaterial color="#ffffff" roughness={0.9} />
          </mesh>
        </>
      ) : (
        <mesh position={[0, 0.015, 0.27]} scale={[1, 1, 1.15]} castShadow>
          <cylinderGeometry args={[0.2, 0.2, 0.03, 20]} />
          <Plastic color={color} />
        </mesh>
      )}
    </group>
  );
}
