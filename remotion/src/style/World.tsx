import React, {useMemo} from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {Hero as HeroModel} from './Hero';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {RoundedBox} from '@react-three/drei';
import * as THREE from 'three';
import {LOOKS, Look, LookId} from './looks';

/* ---------- helpers ---------- */
const rng = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const canvasTex = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeat = 1) => {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  draw(cv.getContext('2d')!);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

const groundTexture = (L: Look) =>
  canvasTex(2048, 2048, (c) => {
    const r = rng(7);
    c.fillStyle = L.ground.dirt;
    c.fillRect(0, 0, 2048, 2048);
    for (let i = 0; i < 2500; i++) {
      c.fillStyle = `rgba(${r() > 0.5 ? '255,240,220' : '0,0,0'},${r() * 0.07})`;
      const s = 8 + r() * 90;
      c.beginPath();
      c.ellipse(r() * 2048, r() * 2048, s, s * (0.4 + r()), r() * 3, 0, 7);
      c.fill();
    }
    // road band
    c.fillStyle = L.ground.asphalt;
    c.fillRect(0, 760, 2048, 520);
    for (let i = 0; i < 1800; i++) {
      c.fillStyle = `rgba(0,0,0,${r() * 0.15})`;
      c.fillRect(r() * 2048, 760 + r() * 520, 2 + r() * 30, 2 + r() * 10);
    }
    // faded lane marks
    c.fillStyle = 'rgba(220,200,140,0.35)';
    for (let x = 0; x < 2048; x += 180) c.fillRect(x, 1012, 100, 12);
    // cracks
    c.strokeStyle = 'rgba(0,0,0,0.45)';
    for (let i = 0; i < 70; i++) {
      c.lineWidth = 1 + r() * 3;
      let x = r() * 2048;
      let y = 760 + r() * 520;
      c.beginPath();
      c.moveTo(x, y);
      for (let k = 0; k < 8; k++) {
        x += (r() - 0.5) * 70;
        y += (r() - 0.5) * 50;
        c.lineTo(x, y);
      }
      c.stroke();
    }
    // stains / dirt washing over road edges
    for (let i = 0; i < 160; i++) {
      c.fillStyle = L.ground.stain + '55';
      c.beginPath();
      c.ellipse(r() * 2048, (r() > 0.5 ? 760 : 1280) + (r() - 0.5) * 120, 30 + r() * 140, 10 + r() * 40, 0, 0, 7);
      c.fill();
    }
  });

const facadeTexture = (base: string, seed: number) =>
  canvasTex(512, 1024, (c) => {
    const r = rng(seed);
    c.fillStyle = base;
    c.fillRect(0, 0, 512, 1024);
    for (let i = 0; i < 300; i++) {
      c.fillStyle = `rgba(0,0,0,${r() * 0.08})`;
      c.fillRect(r() * 512, r() * 1024, 4 + r() * 60, 10 + r() * 120);
    }
    // floor lines + windows
    for (let y = 40; y < 1024; y += 128) {
      c.fillStyle = 'rgba(0,0,0,0.12)';
      c.fillRect(0, y + 110, 512, 6);
      for (let x = 30; x < 512; x += 120) {
        const broken = r() > 0.6;
        c.fillStyle = broken ? '#0b0a09' : `rgba(30,35,40,${0.75 + r() * 0.2})`;
        c.fillRect(x, y + 20, 70, 76);
        c.fillStyle = 'rgba(255,255,255,0.08)';
        c.fillRect(x, y + 96, 70, 5);
      }
    }
    // streaks
    for (let i = 0; i < 40; i++) {
      const g = c.createLinearGradient(0, 0, 0, 1024);
      g.addColorStop(0, 'rgba(0,0,0,0.25)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.fillRect(r() * 512, 0, 3 + r() * 8, 300 + r() * 700);
    }
  });

/* ---------- props ---------- */
const Building: React.FC<{x: number; z: number; w: number; d: number; h: number; seed: number; L: Look; tex: THREE.Texture[]}> = ({x, z, w, d, h, seed, L, tex}) => {
  const r = rng(seed);
  const t = tex[Math.floor(r() * tex.length)];
  const cols = Math.max(2, Math.round(w / 1.6));
  const chunks: JSX.Element[] = [];
  // jagged broken top: columns of random height
  for (let i = 0; i < cols; i++) {
    const cw = w / cols;
    const ch = h * (0.55 + r() * 0.45) - (r() > 0.75 ? h * 0.3 : 0);
    const mt = t.clone();
    mt.needsUpdate = true;
    mt.repeat.set(cw / 4, ch / 8);
    mt.offset.set(i * 0.37, 0);
    chunks.push(
      <mesh key={i} position={[x - w / 2 + cw * (i + 0.5), ch / 2, z]} castShadow receiveShadow>
        <boxGeometry args={[cw, ch, d * (0.85 + r() * 0.15)]} />
        {[0, 1, 2, 3, 4, 5].map((f) =>
          f === 2 || f === 3 ? (
            <meshStandardMaterial key={f} attach={`material-${f}`} color={L.concrete[0]} roughness={1} />
          ) : (
            <meshStandardMaterial key={f} attach={`material-${f}`} map={mt} roughness={0.95} />
          ),
        )}
      </mesh>,
    );
    // broken floor slabs jutting out
    for (let fl = 1; fl * 2.7 < ch; fl++)
      if (r() > 0.45)
        chunks.push(
          <mesh key={`sl${i}${fl}`} position={[x - w / 2 + cw * (i + 0.5) + (r() - 0.5) * 0.3, fl * 2.7, z + d / 2 + 0.15]} rotation={[0, 0, (r() - 0.5) * 0.25]} castShadow receiveShadow>
            <boxGeometry args={[cw * (0.6 + r() * 0.5), 0.18, 0.7]} />
            <meshStandardMaterial color={L.concrete[1]} roughness={1} />
          </mesh>,
        );
    // rebar
    if (r() > 0.4)
      for (let k = 0; k < 3; k++)
        chunks.push(
          <mesh key={`rb${i}${k}`} position={[x - w / 2 + cw * (i + r()), ch + 0.4, z + (r() - 0.5) * d * 0.8]} rotation={[(r() - 0.5) * 0.6, 0, (r() - 0.5) * 0.6]}>
            <cylinderGeometry args={[0.03, 0.03, 0.9, 5]} />
            <meshStandardMaterial color={L.rust} roughness={0.8} />
          </mesh>,
        );
  }
  // rubble at base
  for (let i = 0; i < 14; i++) {
    const s = 0.15 + r() * 0.55;
    chunks.push(
      <mesh key={`rub${i}`} position={[x + (r() - 0.5) * (w + 2), s * 0.4, z + d / 2 + r() * 2]} rotation={[r() * 3, r() * 3, r() * 3]} castShadow receiveShadow>
        <dodecahedronGeometry args={[s, 0]} />
        <meshStandardMaterial color={L.concrete[Math.floor(r() * L.concrete.length)]} roughness={1} flatShading />
      </mesh>,
    );
  }
  // ivy / moss
  if (L.foliage)
    for (let i = 0; i < 10; i++) {
      const s = 0.6 + r() * 1.4;
      chunks.push(
        <mesh key={`ivy${i}`} position={[x + (r() - 0.5) * w, r() * h * 0.6, z + d / 2 + 0.05]} scale={[s, s * (1 + r()), 0.35]}>
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color={r() > 0.5 ? '#4f6b2e' : '#5f7d36'} roughness={0.9} flatShading />
        </mesh>,
      );
    }
  return <group>{chunks}</group>;
};

const Car: React.FC<{x: number; z: number; rot: number; L: Look; seed: number; tilt?: number}> = ({x, z, rot, L, seed, tilt = 0}) => {
  const r = rng(seed);
  const paint = ['#5a6670', '#6e5040', '#4a5240', '#7a7466'][Math.floor(r() * 4)];
  const body = new THREE.Color(paint).lerp(new THREE.Color(L.rust), 0.45);
  return (
    <group position={[x, 0, z]} rotation={[0, rot, tilt]}>
      <RoundedBox args={[4.2, 0.75, 1.85]} radius={0.22} smoothness={4} position={[0, 0.62, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={body} roughness={0.7} metalness={0.3} />
      </RoundedBox>
      <RoundedBox args={[2.2, 0.7, 1.65]} radius={0.25} smoothness={4} position={[-0.2, 1.25, 0]} castShadow>
        <meshStandardMaterial color={body} roughness={0.7} metalness={0.3} />
      </RoundedBox>
      <mesh position={[-0.2, 1.3, 0]}>
        <boxGeometry args={[1.9, 0.38, 1.69]} />
        <meshStandardMaterial color="#0d0f12" roughness={0.3} metalness={0.5} />
      </mesh>
      {[
        [1.35, 0.92],
        [-1.35, 0.92],
        [1.35, -0.92],
        [-1.35, -0.92],
      ].map(([wx, wz], i) =>
        i === 3 && r() > 0.3 ? null : (
          <mesh key={i} position={[wx, 0.35, wz]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.38, 0.38, 0.28, 16]} />
            <meshStandardMaterial color="#141414" roughness={0.9} />
          </mesh>
        ),
      )}
    </group>
  );
};

const Tree: React.FC<{x: number; z: number; seed: number; L: Look}> = ({x, z, seed, L}) => {
  const r = rng(seed);
  const h = 3 + r() * 2.5;
  const bark = L.foliage ? '#4a3a2a' : '#2e2925';
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, h / 2, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.22, h, 7]} />
        <meshStandardMaterial color={bark} roughness={1} />
      </mesh>
      {Array.from({length: 5}, (_, i) => (
        <mesh key={i} position={[0, h * (0.5 + i * 0.1), 0]} rotation={[r() * 1.2 - 0.6, r() * 6, 0.6 + r() * 0.6]} castShadow>
          <cylinderGeometry args={[0.02, 0.07, 1.6, 5]} />
          <meshStandardMaterial color={bark} roughness={1} />
        </mesh>
      ))}
      {L.foliage &&
        Array.from({length: 6}, (_, i) => (
          <mesh key={`f${i}`} position={[(r() - 0.5) * 2.2, h + (r() - 0.3) * 1.4, (r() - 0.5) * 2.2]} scale={0.9 + r() * 0.8} castShadow>
            <icosahedronGeometry args={[1, 1]} />
            <meshStandardMaterial color={['#4d6a2c', '#5e7f34', '#3f5a26'][i % 3]} roughness={0.9} flatShading />
          </mesh>
        ))}
    </group>
  );
};

const Pole: React.FC<{x: number; z: number; lean: number}> = ({x, z, lean}) => (
  <group position={[x, 0, z]} rotation={[0, 0, lean]}>
    <mesh position={[0, 3.2, 0]} castShadow>
      <cylinderGeometry args={[0.1, 0.13, 6.4, 8]} />
      <meshStandardMaterial color="#3b3027" roughness={1} />
    </mesh>
    <mesh position={[0, 6, 0]} castShadow>
      <boxGeometry args={[1.8, 0.12, 0.12]} />
      <meshStandardMaterial color="#3b3027" roughness={1} />
    </mesh>
  </group>
);

const Wire: React.FC<{a: THREE.Vector3; b: THREE.Vector3; sag: number}> = ({a, b, sag}) => {
  const geo = useMemo(() => {
    const mid = a.clone().add(b).multiplyScalar(0.5);
    mid.y -= sag;
    return new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 30, 0.015, 4);
  }, [a, b, sag]);
  return (
    <mesh geometry={geo}>
      <meshBasicMaterial color="#111" />
    </mesh>
  );
};

/** The hero: hooded scavenger with pack, bedroll and lantern. */
const Hero: React.FC<{L: Look}> = ({L}) => {
  const coat = '#4a4236';
  return (
    <group position={[0.6, 0, 0.8]} rotation={[0, 0.9, 0]}>
      {[-0.13, 0.13].map((x, i) => (
        <mesh key={i} position={[x, 0.45, i ? 0.1 : -0.1]} rotation={[i ? 0.25 : -0.25, 0, 0]} castShadow>
          <boxGeometry args={[0.18, 0.9, 0.2]} />
          <meshStandardMaterial color="#2c2a26" roughness={1} />
        </mesh>
      ))}
      <mesh position={[0, 1.15, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.36, 0.95, 10]} />
        <meshStandardMaterial color={coat} roughness={1} />
      </mesh>
      <mesh position={[0, 1.78, 0]} castShadow>
        <sphereGeometry args={[0.17, 16, 12]} />
        <meshStandardMaterial color="#8a6a52" roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.83, -0.03]} castShadow>
        <sphereGeometry args={[0.215, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
        <meshStandardMaterial color="#3a352c" roughness={1} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 1.25, -0.32]} castShadow>
        <boxGeometry args={[0.46, 0.6, 0.26]} />
        <meshStandardMaterial color="#5a4a30" roughness={1} />
      </mesh>
      <mesh position={[0, 1.62, -0.32]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.1, 0.1, 0.6, 10]} />
        <meshStandardMaterial color="#6b5a3a" roughness={1} />
      </mesh>
      {/* arm + lantern */}
      <mesh position={[0.34, 1.12, 0.12]} rotation={[-0.5, 0, 0.15]} castShadow>
        <boxGeometry args={[0.13, 0.62, 0.13]} />
        <meshStandardMaterial color={coat} roughness={1} />
      </mesh>
      <group position={[0.4, 0.78, 0.32]}>
        <mesh>
          <boxGeometry args={[0.13, 0.2, 0.13]} />
          <meshStandardMaterial color="#ffcf80" emissive="#ffae4d" emissiveIntensity={L.lantern > 0 ? 3 : 0.2} />
        </mesh>
        {L.lantern > 0 && <pointLight color="#ffae4d" intensity={L.lantern} distance={14} decay={1.6} castShadow shadow-mapSize={[1024, 1024]} />}
      </group>
      {/* staff */}
      <mesh position={[-0.35, 0.95, 0.15]} rotation={[0.1, 0, -0.08]} castShadow>
        <cylinderGeometry args={[0.03, 0.035, 1.9, 6]} />
        <meshStandardMaterial color="#4a3826" roughness={1} />
      </mesh>
    </group>
  );
};

const Particles: React.FC<{L: Look}> = ({L}) => {
  const geo = useMemo(() => {
    const r = rng(3);
    const p = new Float32Array(L.particles.count * 3);
    for (let i = 0; i < L.particles.count; i++) {
      p[i * 3] = (r() - 0.5) * 40;
      p[i * 3 + 1] = r() * 12;
      p[i * 3 + 2] = (r() - 0.5) * 40;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    return g;
  }, [L]);
  return (
    <points geometry={geo}>
      <pointsMaterial color={L.particles.color} size={L.particles.size} transparent opacity={0.8} depthWrite={false} />
    </points>
  );
};

const Rig: React.FC<{L: Look; follow?: THREE.Vector3; t?: number}> = ({L, follow, t = 0}) => {
  const {camera, gl, scene} = useThree();
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  gl.toneMappingExposure = L.exposure;
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = THREE.PCFSoftShadowMap;
  scene.fog = new THREE.FogExp2(L.fog, L.fogDensity);
  if (follow) {
    const off = new THREE.Vector3(7.2 - t * 1.2, 8.2 - t * 0.8, 9.0);
    camera.position.copy(follow).add(off);
    camera.lookAt(follow.x - 0.6, 0.7, follow.z - 0.6);
  } else {
    camera.position.set(15.5, 17.5, 15.5);
    camera.lookAt(-0.5, 0.6, -0.5);
  }
  return null;
};

export const World: React.FC<{look: LookId; walk?: boolean}> = ({look, walk = false}) => {
  const L = LOOKS[look];
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  // walking path: lower-right toward the creek waypoint
  const A = new THREE.Vector3(8, 0, 2.5);
  const B = new THREE.Vector3(-0.5, 0, -4.8);
  const t = interpolate(frame, [0, durationInFrames - 1], [0, 1], {easing: Easing.inOut(Easing.sin)});
  const heroPos = A.clone().lerp(B, t);
  const dist = A.distanceTo(B) * t;
  const gait = (dist / 1.4) * Math.PI * 2;
  const speed = interpolate(frame, [0, 12, durationInFrames - 15, durationInFrames - 1], [0, 1, 1, 0.2], {extrapolateRight: 'clamp'});
  const heroRot = Math.atan2(B.x - A.x, B.z - A.z);
  const flicker = 0.8 + 0.2 * Math.sin(frame * 0.9) * Math.sin(frame * 0.37 + 1);
  const {width, height} = useVideoConfig();
  const ground = useMemo(() => groundTexture(L), [L]);
  const facades = useMemo(() => L.concrete.map((c, i) => facadeTexture(c, 11 + i)), [L]);
  const r = rng(42);
  const trees = Array.from({length: 9}, (_, i) => ({x: (r() - 0.5) * 34, z: (r() > 0.5 ? 1 : -1) * (6 + r() * 10), seed: 100 + i}));
  const poles = [-14, -4, 6, 16].map((x, i) => ({x, z: -4.2, lean: [0.05, -0.12, 0.02, 0.25][i]}));
  return (
    <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 35%, ${L.bg[0]}, ${L.bg[1]})`}}>
      <ThreeCanvas width={width} height={height} camera={{fov: 28}} shadows gl={{antialias: true, alpha: true, preserveDrawingBuffer: true}}>
        <Rig L={L} follow={walk ? heroPos : undefined} t={t} />
        <ambientLight intensity={L.ambient} />
        <hemisphereLight args={L.hemi} />
        <directionalLight
          color={L.sun.color}
          intensity={L.sun.intensity}
          position={L.sun.pos}
          castShadow
          shadow-mapSize={walk ? [2048, 2048] : [4096, 4096]}
          shadow-camera-left={-25}
          shadow-camera-right={25}
          shadow-camera-top={25}
          shadow-camera-bottom={-25}
          shadow-bias={-0.0004}
        />
        {/* ground: road runs along X */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[60, 60]} />
          <meshStandardMaterial map={ground} roughness={1} />
        </mesh>
        {/* creek with quest waypoint, top-left */}
        <mesh rotation={[-Math.PI / 2, 0, 0.5]} position={[-9, 0.02, -9]}>
          <planeGeometry args={[30, 2.6]} />
          <meshStandardMaterial color={look === 'night' ? '#1c3a55' : '#3d6a7c'} roughness={0.15} metalness={0.4} />
        </mesh>
        <group position={[-7, 0, -7.6]}>
          <mesh position={[0, 4, 0]}>
            <cylinderGeometry args={[0.35, 0.35, 8, 20, 1, true]} />
            <meshBasicMaterial color="#7fd6ff" transparent opacity={0.22} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
            <ringGeometry args={[0.8, 1.0, 40]} />
            <meshBasicMaterial color="#9fe2ff" transparent opacity={0.8} />
          </mesh>
          <pointLight color="#7fd6ff" intensity={look === 'night' ? 12 : 3} distance={6} />
        </group>
        {/* buildings: back row and front row */}
        <Building x={-11} z={-9.5} w={7} d={4} h={8} seed={1} L={L} tex={facades} />
        <Building x={-2} z={-10} w={6} d={5} h={10} seed={2} L={L} tex={facades} />
        <Building x={7} z={-9} w={8} d={4} h={6.5} seed={3} L={L} tex={facades} />
        <Building x={16} z={-10} w={6} d={5} h={9} seed={4} L={L} tex={facades} />
        {!walk && <Building x={-14} z={8.5} w={6} d={4} h={4} seed={5} L={L} tex={facades} />}
        {!walk && <Building x={12} z={9} w={7} d={4} h={4.5} seed={6} L={L} tex={facades} />}
        {/* wrecks */}
        <Car x={-3.6} z={-1.4} rot={0.25} L={L} seed={1} />
        <Car x={4.8} z={1.6} rot={-0.6} L={L} seed={2} tilt={0.08} />
        <Car x={11} z={-1} rot={2.9} L={L} seed={3} />
        <Car x={-12} z={1.4} rot={1.2} L={L} seed={4} tilt={-0.2} />
        {/* poles + wires */}
        {poles.map((p, i) => (
          <Pole key={i} {...p} />
        ))}
        {poles.slice(0, -1).map((p, i) => (
          <Wire key={i} a={new THREE.Vector3(p.x - 6 * Math.sin(p.lean), 6, -4.2)} b={new THREE.Vector3(poles[i + 1].x - 6 * Math.sin(poles[i + 1].lean), 6, -4.2)} sag={i === 2 ? 4.5 : 1} />
        ))}
        {trees.map((t, i) => (
          <Tree key={i} {...t} L={L} />
        ))}
        {/* grass tufts */}
        {L.foliage &&
          Array.from({length: 70}, (_, i) => {
            const rr = rng(500 + i);
            const x = (rr() - 0.5) * 40;
            const z = (rr() - 0.5) * 40;
            return (
              <mesh key={i} position={[x, 0.05, z]} rotation={[0, rr() * 6, 0]} scale={[0.3 + rr() * 0.5, 0.12, 0.25 + rr() * 0.4]} receiveShadow>
                <icosahedronGeometry args={[1, 1]} />
                <meshStandardMaterial color={rr() > 0.5 ? '#46602a' : '#55702f'} roughness={1} flatShading />
              </mesh>
            );
          })}
        {/* burning barrel */}
        <group position={[-1.6, 0, 3.2]}>
          <mesh position={[0, 0.5, 0]} castShadow>
            <cylinderGeometry args={[0.32, 0.32, 1, 14]} />
            <meshStandardMaterial color={L.rust} roughness={0.8} metalness={0.4} />
          </mesh>
          {L.fire > 0 && (
            <>
              <mesh position={[0, 1.15, 0]}>
                <coneGeometry args={[0.26, 0.6, 8]} />
                <meshBasicMaterial color="#ffb347" />
              </mesh>
              <pointLight position={[0, 1.6, 0]} color="#ff8a2a" intensity={L.fire * (walk ? flicker : 1)} distance={12} decay={1.6} />
            </>
          )}
        </group>
        {walk ? (
          <group position={heroPos} rotation={[0, heroRot, 0]}>
            <HeroModel walk={gait} stride={speed} lantern={L.lantern * 0.75} />
          </group>
        ) : (
          <Hero L={L} />
        )}
        <group position={[0, walk ? (frame * 0.012) % 3 : 0, 0]} rotation={[0, frame * 0.002, 0]}>
          <Particles L={L} />
        </group>
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
