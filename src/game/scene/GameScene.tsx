import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { Suspense, useEffect, useRef, type RefObject } from "react";
import * as THREE from "three";

import { AvatarFigure, type Motion } from "@/game/avatar/AvatarFigure";
import type { NetStore, RosterEntry } from "@/game/net/types";
import { LevelMeshes } from "@/game/scene/LevelMeshes";
import { spawnPoint, type GameDef, type Level } from "@/game/sim/levels";
import { stepBody, type Body, type Box } from "@/game/sim/physics";
import { findTagTarget, netRate, resolveTagger, TAG_COOLDOWN } from "@/game/sim/tag";
import type { AvatarConfig, Catalog } from "@/lib/avatar";

export type GameInput = {
  keys: Set<string>;
  cam: { yaw: number; pitch: number; dist: number };
  restart: boolean;
};

export type SceneHooks = {
  onReady: () => void;
  onTagger: (id: string | null) => void;
  onFinish: (seconds: number) => void;
  onCheckpoint: () => void;
};

type Props = {
  game: GameDef;
  level: Level;
  me: { id: string; name: string; avatar: AvatarConfig };
  catalog: Catalog;
  roster: RosterEntry[];
  netRef: RefObject<NetStore>;
  channelRef: RefObject<RealtimeChannel | null>;
  inputRef: RefObject<GameInput>;
  timerRef: RefObject<HTMLSpanElement | null>;
  hooks: SceneHooks;
};

type Remote = { group: THREE.Group; motion: RefObject<Motion>; marker: THREE.Object3D | null };
type Registry = RefObject<Map<string, Remote>>;

type Sim = {
  body: Body;
  yaw: number;
  respawn: { x: number; y: number; z: number };
  lastCheckpoint: Box | null;
  startedAt: number;
  finished: boolean;
  sendAcc: number;
  sent: { x: number; y: number; z: number; ry: number; at: number };
  readyFrames: number;
  ready: boolean;
  timerAcc: number;
  shownTagger: string | null;
};

const SUN_OFFSET = new THREE.Vector3(28, 46, 18);
function createSim(level: Level, playerId: string): Sim {
  const spawn = spawnPoint(level, playerId);
  return {
    body: { ...spawn, vy: 0, grounded: false },
    yaw: Math.PI,
    respawn: spawn,
    lastCheckpoint: null,
    startedAt: -1,
    finished: false,
    sendAcc: 0,
    sent: { x: 0, y: 0, z: 0, ry: 0, at: -10 },
    readyFrames: 0,
    ready: false,
    timerAcc: 0,
    shownTagger: null,
  };
}

const camTarget = new THREE.Vector3();
const camWanted = new THREE.Vector3();
const remoteTarget = new THREE.Vector3();

function NameTag({ name }: { name: string }) {
  return (
    <Html position={[0, 2.5, 0]} center distanceFactor={14} zIndexRange={[5, 0]}>
      <div className="pointer-events-none rounded-full bg-ink/80 px-3 py-1 font-display text-sm font-bold whitespace-nowrap text-ink-foreground">
        {name}
      </div>
    </Html>
  );
}

function TagMarker({ markerRef }: { markerRef: RefObject<THREE.Mesh | null> }) {
  return (
    <mesh ref={markerRef} position={[0, 3.2, 0]} rotation={[Math.PI, 0, 0]} visible={false}>
      <coneGeometry args={[0.3, 0.6, 12]} />
      <meshStandardMaterial color="#e11d2e" emissive="#e11d2e" emissiveIntensity={0.6} />
    </mesh>
  );
}

function RemotePlayer({
  entry,
  catalog,
  registry,
}: {
  entry: RosterEntry;
  catalog: Catalog;
  registry: Registry;
}) {
  const group = useRef<THREE.Group>(null);
  const marker = useRef<THREE.Mesh>(null);
  const motion = useRef<Motion>({ moving: 0, air: false });
  useEffect(() => {
    const map = registry.current;
    if (!group.current) return;
    map.set(entry.id, { group: group.current, motion, marker: marker.current });
    return () => {
      map.delete(entry.id);
    };
  }, [entry.id, registry]);
  return (
    <group ref={group} visible={false}>
      <Suspense fallback={null}>
        <AvatarFigure avatar={entry.avatar} catalog={catalog} motion={motion} />
      </Suspense>
      <NameTag name={entry.name} />
      <TagMarker markerRef={marker} />
    </group>
  );
}

export function GameScene(props: Props) {
  const { game, level, me, catalog, roster, netRef, channelRef, inputRef, timerRef, hooks } = props;
  const player = useRef<THREE.Group>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const myMarker = useRef<THREE.Mesh>(null);
  const motionRef = useRef<Motion>({ moving: 0, air: false });
  const registry = useRef(new Map<string, Remote>());
  const simRef = useRef<Sim | null>(null);
  const others = roster.filter((entry) => entry.id !== me.id);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const now = state.clock.elapsedTime;
    const sim = (simRef.current ??= createSim(level, me.id));
    const net = netRef.current;
    const input = inputRef.current;
    const motion = motionRef.current;
    const { body } = sim;
    const { keys, cam } = input;

    // 1. Input, relative to where the camera looks.
    const fwd = (keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0) - (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0);
    const strafe = (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0) - (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0);
    let mx = -Math.sin(cam.yaw) * fwd + Math.cos(cam.yaw) * strafe;
    let mz = -Math.cos(cam.yaw) * fwd - Math.sin(cam.yaw) * strafe;
    const length = Math.hypot(mx, mz);
    if (length > 1) {
      mx /= length;
      mz /= length;
    }

    // 2. Simulation.
    if (input.restart) {
      input.restart = false;
      const spawn = spawnPoint(level, me.id);
      sim.respawn = spawn;
      sim.lastCheckpoint = null;
      sim.finished = false;
      sim.startedAt = -1;
      Object.assign(body, spawn, { vy: 0, grounded: false });
    }
    const landed = stepBody(body, mx, mz, keys.has("Space"), level.boxes, dt);
    if (body.y < level.killY) Object.assign(body, sim.respawn, { vy: 0, grounded: false });
    if (game.kind === "obby") {
      if (sim.startedAt < 0 && length > 0) sim.startedAt = now;
      if (landed?.kind === "checkpoint" && landed !== sim.lastCheckpoint) {
        sim.lastCheckpoint = landed;
        sim.respawn = { x: landed.x, y: landed.y + landed.h / 2 + 0.1, z: landed.z };
        hooks.onCheckpoint();
      }
      if (landed?.kind === "finish" && !sim.finished && sim.startedAt >= 0) {
        sim.finished = true;
        hooks.onFinish(now - sim.startedAt);
      }
      sim.timerAcc += dt;
      if (sim.timerAcc > 0.1 && timerRef.current && !sim.finished) {
        sim.timerAcc = 0;
        const seconds = sim.startedAt < 0 ? 0 : now - sim.startedAt;
        timerRef.current.textContent = `${seconds.toFixed(1)} s`;
      }
    }

    // 3. Draw the local player.
    if (length > 0.05) {
      const wanted = Math.atan2(mx, mz);
      const diff = Math.atan2(Math.sin(wanted - sim.yaw), Math.cos(wanted - sim.yaw));
      sim.yaw += diff * (1 - Math.exp(-14 * dt));
    }
    motion.moving = Math.min(length, 1);
    motion.air = !body.grounded && Math.abs(body.vy) > 1.5;
    const mesh = player.current;
    if (mesh) {
      mesh.position.set(body.x, body.y, body.z);
      mesh.rotation.y = sim.yaw;
    }

    // 4. Camera and sun follow the player.
    camTarget.set(body.x, body.y + 1.5, body.z);
    const flat = Math.cos(cam.pitch) * cam.dist;
    camWanted.set(
      body.x + Math.sin(cam.yaw) * flat,
      body.y + 1.5 + Math.sin(cam.pitch) * cam.dist,
      body.z + Math.cos(cam.yaw) * flat,
    );
    state.camera.position.lerp(camWanted, 1 - Math.exp(-12 * dt));
    state.camera.lookAt(camTarget);
    const light = sun.current;
    if (light) {
      light.position.copy(camTarget).add(SUN_OFFSET);
      light.target.position.copy(camTarget);
      light.target.updateMatrixWorld();
    }

    // 5. Other players glide toward their latest packet.
    const t = 1 - Math.exp(-12 * dt);
    for (const [id, remote] of registry.current) {
      const s = net.states.get(id);
      if (!s) continue;
      remote.group.visible = true;
      remoteTarget.set(s.x, s.y, s.z);
      if (remote.group.position.distanceTo(remoteTarget) > 6) remote.group.position.copy(remoteTarget);
      else remote.group.position.lerp(remoteTarget, t);
      const dy = s.ry - remote.group.rotation.y;
      remote.group.rotation.y += Math.atan2(Math.sin(dy), Math.cos(dy)) * t;
      remote.motion.current.moving = s.mv;
      remote.motion.current.air = s.air;
      if (remote.marker) remote.marker.visible = net.tagger.id === id;
    }

    // 6. Pega-pega: the tagger's own browser decides the tag.
    if (game.kind === "tag") {
      const ids = [me.id, ...net.roster.keys()];
      const tagger = resolveTagger(net.tagger.id, ids);
      if (tagger !== net.tagger.id) net.tagger = { id: tagger, at: net.tagger.at };
      if (tagger === me.id && Date.now() - net.tagger.at > TAG_COOLDOWN * 1000) {
        const candidates = [...registry.current].flatMap(([id, remote]) => {
          const { x, y, z } = remote.group.position;
          return remote.group.visible ? [{ id, x, y, z }] : [];
        });
        const target = findTagTarget(body, candidates);
        if (target) {
          const at = Date.now();
          net.tagger = { id: target, at };
          void channelRef.current?.send({
            type: "broadcast",
            event: "tag",
            payload: { from: me.id, target, at },
          });
        }
      }
      if (myMarker.current) myMarker.current.visible = net.tagger.id === me.id;
      if (sim.shownTagger !== net.tagger.id) {
        sim.shownTagger = net.tagger.id;
        hooks.onTagger(net.tagger.id);
      }
    }

    // 7. Send our own state: a few times a second, on change, with a keepalive.
    sim.sendAcc += dt;
    const channel = channelRef.current;
    if (sim.sendAcc >= 1 / netRate(net.roster.size + 1) && channel && !document.hidden) {
      sim.sendAcc = 0;
      const x = Math.round(body.x * 100) / 100;
      const y = Math.round(body.y * 100) / 100;
      const z = Math.round(body.z * 100) / 100;
      const ry = Math.round(sim.yaw * 100) / 100;
      const l = sim.sent;
      const moved = Math.abs(x - l.x) + Math.abs(y - l.y) + Math.abs(z - l.z) + Math.abs(ry - l.ry) > 0.01;
      if (moved || now - l.at > 1) {
        sim.sent = { x, y, z, ry, at: now };
        void channel.send({
          type: "broadcast",
          event: "state",
          payload: { id: me.id, x, y, z, ry, mv: motion.moving, air: motion.air, it: net.tagger.id, itAt: net.tagger.at },
        });
      }
    }

    // 8. Ready once the sky is in and a frame has drawn with it.
    if (!sim.ready && state.scene.environment) {
      sim.readyFrames += 1;
      if (sim.readyFrames > 2) {
        sim.ready = true;
        hooks.onReady();
      }
    }
  });

  return (
    <>
      <directionalLight
        ref={sun}
        intensity={3}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-normalBias={0.05}
        shadow-camera-left={-45}
        shadow-camera-right={45}
        shadow-camera-top={45}
        shadow-camera-bottom={-45}
        shadow-camera-far={160}
      />
      <LevelMeshes level={level} />
      <group ref={player}>
        <Suspense fallback={null}>
          <AvatarFigure avatar={me.avatar} catalog={catalog} motion={motionRef} />
        </Suspense>
        <NameTag name={me.name} />
        <TagMarker markerRef={myMarker} />
      </group>
      {others.map((entry) => (
        <RemotePlayer key={entry.id} entry={entry} catalog={catalog} registry={registry} />
      ))}
    </>
  );
}
