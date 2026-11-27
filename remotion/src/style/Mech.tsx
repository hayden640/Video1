import React, {useMemo} from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {RoomEnvironment} from 'three-stdlib';
import {LOOKS, Look, LookId} from './looks';

/**
 * Close-up "how it works" shot: hydraulic ram pump, cut in half along its centre plane.
 * Everything is clipped at z = 0 so the camera (in front) sees inside.
 */
const CUT = [new THREE.Plane(new THREE.Vector3(0, 0, -1), 0)];
const STEEL = {color: '#aab1b8', metalness: 0.85, roughness: 0.32};
const BRASS = {color: '#c9a047', metalness: 0.9, roughness: 0.3};

const Ctx = React.createContext<Look | null>(null);

/** Straight hollow pipe between two points in the XY plane, sliced open. */
const Pipe: React.FC<{a: [number, number]; b: [number, number]; r: number; wall: number; mat?: typeof STEEL; water?: boolean}> = ({a, b, r, wall, mat = STEEL, water}) => {
  const L = React.useContext(Ctx)!;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  const rot = Math.atan2(dy, dx) - Math.PI / 2;
  const rm = r - wall / 2;
  return (
    <group position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0]} rotation={[0, 0, rot]}>
      <mesh castShadow>
        <cylinderGeometry args={[r, r, len, 48, 1, true]} />
        <meshStandardMaterial {...mat} clippingPlanes={CUT} side={THREE.FrontSide} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[r - wall, r - wall, len, 48, 1, true]} />
        <meshStandardMaterial color="#8a9096" metalness={0.5} roughness={0.5} clippingPlanes={CUT} side={THREE.BackSide} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * rm, 0, 0]}>
          <boxGeometry args={[wall, len, 0.002]} />
          <meshBasicMaterial color={L.cutFace} />
        </mesh>
      ))}
      {water && (
        <mesh position={[0, 0, -0.01]}>
          <boxGeometry args={[(r - wall) * 2, len, 0.004]} />
          <meshStandardMaterial color={L.water} transparent opacity={0.72} roughness={0.1} emissive={L.water} emissiveIntensity={0.45} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
};

/** Solid part: shaded outside, flat section colour where the cut opens it. */
const Solid: React.FC<{geometry: THREE.BufferGeometry; mat: object; position?: [number, number, number]; rotation?: [number, number, number]}> = ({geometry, mat, position, rotation}) => {
  const L = React.useContext(Ctx)!;
  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={geometry} castShadow>
        <meshStandardMaterial {...mat} clippingPlanes={CUT} />
      </mesh>
      <mesh geometry={geometry}>
        <meshBasicMaterial color={L.cutFace} side={THREE.BackSide} clippingPlanes={CUT} />
      </mesh>
    </group>
  );
};

const Arrow: React.FC<{p: [number, number]; dir: number; s?: number}> = ({p, dir, s = 1}) => {
  const L = React.useContext(Ctx)!;
  return (
    <mesh position={[p[0], p[1], -0.05]} rotation={[0, 0, dir - Math.PI / 2]} scale={s}>
      <coneGeometry args={[0.1, 0.28, 3]} />
      <meshBasicMaterial color="#ffffff" transparent opacity={0.9} />
      <mesh position={[0, -0.25, 0]}>
        <boxGeometry args={[0.05, 0.3, 0.01]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.9} />
      </mesh>
      {void L}
    </mesh>
  );
};

const Rig: React.FC<{L: Look}> = ({L}) => {
  const {camera, gl, scene} = useThree();
  gl.localClippingEnabled = true;
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = THREE.PCFSoftShadowMap;
  if (!scene.environment) {
    const pm = new THREE.PMREMGenerator(gl);
    scene.environment = pm.fromScene(new (RoomEnvironment as unknown as new () => THREE.Scene)(), 0.04).texture;
  }
  (scene as THREE.Scene & {environmentIntensity: number}).environmentIntensity = L.name === 'Lantern Night' ? 0.55 : L.name === 'Ashfall' ? 1.0 : 1.2;
  camera.position.set(3.2, 3.6, 11.5);
  camera.lookAt(-0.3, 1.5, 0);
  return null;
};

export const Mech: React.FC<{look: LookId}> = ({look}) => {
  const L = LOOKS[look];
  const {width, height} = useVideoConfig();
  const g = useMemo(
    () => ({
      flange: new THREE.CylinderGeometry(0.55, 0.55, 0.12, 48),
      clack: new THREE.CylinderGeometry(0.22, 0.22, 0.06, 32),
      seat: new THREE.CylinderGeometry(0.3, 0.3, 0.08, 32, 1, false),
      stem: new THREE.CylinderGeometry(0.035, 0.035, 0.9, 12),
      nut: new THREE.CylinderGeometry(0.12, 0.12, 0.1, 6),
      flap: new THREE.CylinderGeometry(0.42, 0.42, 0.05, 40),
      dome: new THREE.SphereGeometry(0.75, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2),
      block: new THREE.BoxGeometry(3.4, 0.5, 1.6),
      gauge: new THREE.CylinderGeometry(0.2, 0.2, 0.08, 32),
      spring: new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(Array.from({length: 80}, (_, i) => new THREE.Vector3(0.1 * Math.cos(i * 0.6), i * 0.006, 0.1 * Math.sin(i * 0.6)))),
        200,
        0.015,
        6,
      ),
    }),
    [],
  );
  const drops = useMemo(() => {
    let s = 9;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    return Array.from({length: 26}, () => ({x: 1.6 + (r() - 0.5) * 0.9, y: 1.25 + r() * 1.3, z: -0.1 - r() * 0.6, s: 0.03 + r() * 0.05}));
  }, []);

  return (
    <AbsoluteFill style={{background: `radial-gradient(ellipse at 45% 40%, ${L.studioBg[0]}, ${L.studioBg[1]})`}}>
      <Ctx.Provider value={L}>
        <ThreeCanvas width={width} height={height} camera={{fov: 34}} shadows gl={{antialias: true, alpha: true, preserveDrawingBuffer: true}}>
          <Rig L={L} />
          <ambientLight intensity={0.1} />
          <directionalLight color={L.key} intensity={look === 'night' ? 1.2 : 2.6} position={[4, 8, 6]} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} />
          <directionalLight color={L.rim} intensity={look === 'green' ? 1 : 2.5} position={[-6, 4, -6]} />
          {look === 'night' && <pointLight color="#ffae4d" intensity={60} distance={14} decay={1.5} position={[-3, 1.2, 3]} castShadow />}
          {look === 'ash' && <pointLight color="#ff9a5a" intensity={14} distance={12} position={[-4, 0.5, 3]} />}

          {/* shadow catcher */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.72, 0]} receiveShadow>
            <planeGeometry args={[40, 40]} />
            <shadowMaterial opacity={look === 'green' ? 0.25 : 0.5} />
          </mesh>
          <mesh position={[0.6, -0.47, -0.2]} castShadow receiveShadow>
            <boxGeometry args={[3.4, 0.5, 1.4]} />
            <meshStandardMaterial color={look === 'green' ? '#a9a49a' : '#57514b'} roughness={1} />
          </mesh>

          {/* 1. drive pipe (from the stream, falling) */}
          <Pipe a={[-7.5, 2.3]} b={[-0.75, 0]} r={0.3} wall={0.06} water />
          <Solid geometry={g.flange} mat={STEEL} position={[-0.75, 0, 0]} rotation={[0, 0, Math.PI / 2]} />
          {/* 2. pump body */}
          <Pipe a={[-0.75, 0]} b={[2.3, 0]} r={0.4} wall={0.08} water />
          <Solid geometry={g.flange} mat={STEEL} position={[2.3, 0, 0]} rotation={[0, 0, Math.PI / 2]} />

          {/* 3. waste valve (clack) — slams shut, building the water-hammer pulse */}
          <Pipe a={[1.6, 0.38]} b={[1.6, 1.05]} r={0.3} wall={0.06} />
          <Solid geometry={g.seat} mat={BRASS} position={[1.6, 1.05, 0]} />
          <Solid geometry={g.clack} mat={BRASS} position={[1.6, 0.86, 0]} />
          <Solid geometry={g.stem} mat={STEEL} position={[1.6, 1.3, 0]} />
          <mesh geometry={g.spring} position={[1.6, 1.12, 0]} castShadow>
            <meshStandardMaterial {...STEEL} clippingPlanes={CUT} />
          </mesh>
          <Solid geometry={g.nut} mat={STEEL} position={[1.6, 1.72, 0]} />
          {drops.map((d, i) => (
            <mesh key={i} position={[d.x, d.y, d.z]}>
              <sphereGeometry args={[d.s, 10, 8]} />
              <meshStandardMaterial color={L.water} transparent opacity={0.8} roughness={0.05} emissive={L.water} emissiveIntensity={0.3} />
            </mesh>
          ))}

          {/* 4. check valve flap + 5. pressure chamber */}
          <Solid geometry={g.flap} mat={{color: '#1d1d1d', roughness: 0.8, metalness: 0}} position={[0.2, 0.5, 0]} rotation={[0, 0, 0.18]} />
          <Pipe a={[0.2, 0.4]} b={[0.2, 4.1]} r={0.75} wall={0.07} />
          <mesh geometry={g.dome} position={[0.2, 4.1, 0]} castShadow>
            <meshStandardMaterial {...STEEL} side={THREE.DoubleSide} clippingPlanes={CUT} />
          </mesh>
          <mesh position={[0.2, 1.55, -0.01]}>
            <boxGeometry args={[1.36, 2.3, 0.004]} />
            <meshStandardMaterial color={L.water} transparent opacity={0.75} roughness={0.05} emissive={L.water} emissiveIntensity={0.45} depthWrite={false} />
          </mesh>
          <Solid geometry={g.gauge} mat={STEEL} position={[0.2, 4.0, -0.2]} rotation={[Math.PI / 2, 0, 0]} />

          {/* 6. delivery pipe (uphill, to the tank) */}
          <Pipe a={[0.95, 1.1]} b={[4.6, 1.1]} r={0.16} wall={0.04} water />
          <Pipe a={[4.6, 0.95]} b={[4.6, 3.6]} r={0.16} wall={0.04} water />

          {/* flow arrows */}
          <Arrow p={[-5.2, 1.52]} dir={-0.33} />
          <Arrow p={[-3, 0.77]} dir={-0.33} />
          <Arrow p={[0.6, 0]} dir={0} />
          <Arrow p={[1.6, 0.55]} dir={Math.PI / 2} s={0.8} />
          <Arrow p={[0.2, 1.0]} dir={Math.PI / 2} />
          <Arrow p={[2.6, 1.1]} dir={0} s={0.7} />
          <Arrow p={[4.6, 2.3]} dir={Math.PI / 2} s={0.7} />
        </ThreeCanvas>
      </Ctx.Provider>
    </AbsoluteFill>
  );
};
