import React, {useMemo} from 'react';
import * as THREE from 'three';
import {RoundedBox} from '@react-three/drei';

/**
 * The Scavenger (working name). Faces +Z, feet at y = 0, ~1.85 tall.
 * `walk` is the gait phase in radians (0 = standing still when stride = 0).
 * `flat` renders every surface black for silhouette tests.
 */
const Flat = React.createContext(false);

export const PALETTE = {
  coat: '#4b4232', // waxed canvas
  coatDark: '#38311f',
  pants: '#3a3830',
  leather: '#2b2018',
  scarf: '#8c3a22', // signature accent: rust-red scarf
  skin: '#9a7258',
  pack: '#5b4a2e',
  bedroll: '#66654e',
  metal: '#7c7f78',
  brass: '#b88a3e',
  glow: '#ffb45a',
};

const Mat: React.FC<{c: string; r?: number; m?: number; side?: THREE.Side; emissive?: string; ei?: number}> = ({c, r = 0.85, m = 0, side, emissive, ei = 0}) => {
  const flat = React.useContext(Flat);
  if (flat) return <meshBasicMaterial color="#0b0d12" side={side} />;
  return <meshStandardMaterial color={c} roughness={r} metalness={m} side={side} emissive={emissive} emissiveIntensity={ei} />;
};

const coatGeo = () => {
  const pts = [
    [0.12, 1.55],
    [0.22, 1.48],
    [0.235, 1.36],
    [0.215, 1.12],
    [0.2, 1.0],
    [0.235, 0.82],
    [0.28, 0.6],
    [0.3, 0.52],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const g = new THREE.LatheGeometry(pts, 40);
  g.scale(1, 1, 0.72);
  return g;
};

const Limb: React.FC<{len: number; r: number; color: string}> = ({len, r, color}) => (
  <mesh position={[0, -len / 2, 0]} castShadow>
    <capsuleGeometry args={[r, len - 2 * r, 6, 12]} />
    <Mat c={color} />
  </mesh>
);

const Leg: React.FC<{side: 1 | -1; swing: number; bend: number}> = ({side, swing, bend}) => (
  <group position={[0.11 * side, 0.95, 0]} rotation={[swing, 0, 0]}>
    <Limb len={0.44} r={0.075} color={PALETTE.pants} />
    {/* knee pad */}
    <mesh position={[0, -0.42, 0.06]} castShadow>
      <sphereGeometry args={[0.07, 12, 8]} />
      <Mat c={PALETTE.leather} />
    </mesh>
    <group position={[0, -0.43, 0]} rotation={[bend, 0, 0]}>
      <Limb len={0.42} r={0.065} color={PALETTE.pants} />
      <RoundedBox args={[0.14, 0.13, 0.28]} radius={0.04} position={[0, -0.4, 0.05]} castShadow>
        <Mat c={PALETTE.leather} r={0.6} />
      </RoundedBox>
    </group>
  </group>
);

const Arm: React.FC<{side: 1 | -1; swing: number; spread?: number; bend: number; children?: React.ReactNode}> = ({side, swing, spread = 0.12, bend, children}) => (
  <group position={[0.25 * side, 1.44, 0]} rotation={[swing, 0, spread * side]}>
    <mesh castShadow>
      <sphereGeometry args={[0.085, 12, 10]} />
      <Mat c={PALETTE.coat} />
    </mesh>
    <Limb len={0.3} r={0.062} color={PALETTE.coat} />
    <group position={[0, -0.29, 0]} rotation={[bend, 0, 0]}>
      <Limb len={0.27} r={0.056} color={PALETTE.coat} />
      <mesh position={[0, -0.29, 0]} castShadow>
        <sphereGeometry args={[0.062, 12, 10]} />
        <Mat c={PALETTE.leather} r={0.6} />
      </mesh>
      <group position={[0, -0.3, 0]}>{children}</group>
    </group>
  </group>
);

const Lantern: React.FC<{on: boolean; intensity: number; swing: number}> = ({on, intensity, swing}) => {
  const flat = React.useContext(Flat);
  return (
    <group rotation={[swing, 0, 0]}>
      <mesh position={[0, -0.03, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.05, 0.008, 6, 20, Math.PI]} />
        <Mat c={PALETTE.metal} m={0.8} r={0.4} />
      </mesh>
      <group position={[0, -0.16, 0]}>
        <mesh position={[0, 0.07, 0]} castShadow>
          <coneGeometry args={[0.07, 0.06, 12]} />
          <Mat c={PALETTE.brass} m={0.8} r={0.35} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.05, 0.05, 0.11, 16]} />
          {flat ? <meshBasicMaterial color="#0b0d12" /> : <meshStandardMaterial color="#ffe1a8" emissive={PALETTE.glow} emissiveIntensity={on ? 4 : 0.2} transparent opacity={0.92} />}
        </mesh>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[0.055 * Math.cos((i * Math.PI) / 2), 0, 0.055 * Math.sin((i * Math.PI) / 2)]}>
            <cylinderGeometry args={[0.006, 0.006, 0.12, 5]} />
            <Mat c={PALETTE.brass} m={0.8} r={0.35} />
          </mesh>
        ))}
        <mesh position={[0, -0.065, 0]} castShadow>
          <cylinderGeometry args={[0.068, 0.068, 0.025, 16]} />
          <Mat c={PALETTE.brass} m={0.8} r={0.35} />
        </mesh>
        {on && !flat && <pointLight color={PALETTE.glow} intensity={intensity} distance={16} decay={1.6} castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.002} />}
      </group>
    </group>
  );
};

export const Hero: React.FC<{walk?: number; stride?: number; lantern?: number; flat?: boolean; lanternRaise?: number}> = ({walk = 0, stride = 0, lantern = 30, flat = false, lanternRaise = 0}) => {
  const coat = useMemo(coatGeo, []);
  const s = Math.sin(walk) * stride;
  const bob = Math.abs(Math.cos(walk)) * 0.035 * stride;
  const kneeL = Math.max(0, Math.sin(walk + 1.2)) * 0.9 * stride + 0.05;
  const kneeR = Math.max(0, Math.sin(walk + 1.2 + Math.PI)) * 0.9 * stride + 0.05;
  return (
    <Flat.Provider value={flat}>
      <group position={[0, bob, 0]}>
        <Leg side={-1} swing={s * 0.55} bend={kneeL} />
        <Leg side={1} swing={-s * 0.55} bend={kneeR} />

        {/* duster coat + belt + pouches */}
        <mesh geometry={coat} castShadow receiveShadow>
          <Mat c={PALETTE.coat} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 1.0, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.72, 1]} castShadow>
          <torusGeometry args={[0.205, 0.022, 8, 32]} />
          <Mat c={PALETTE.leather} r={0.6} />
        </mesh>
        {[-1, 1].map((x) => (
          <RoundedBox key={x} args={[0.1, 0.11, 0.06]} radius={0.02} position={[0.13 * x, 0.94, 0.15]} castShadow>
            <Mat c={PALETTE.leather} r={0.7} />
          </RoundedBox>
        ))}
        {/* pack straps on chest */}
        {[-1, 1].map((x) => (
          <mesh key={`st${x}`} position={[0.11 * x, 1.32, 0.165]} rotation={[0.08, 0, 0]}>
            <boxGeometry args={[0.045, 0.34, 0.015]} />
            <Mat c={PALETTE.leather} r={0.7} />
          </mesh>
        ))}

        {/* head: scarf, face, goggles, hood */}
        <mesh position={[0, 1.57, 0]} castShadow>
          <torusGeometry args={[0.1, 0.055, 10, 24]} />
          <Mat c={PALETTE.scarf} />
        </mesh>
        <mesh position={[0, 1.7, 0]} castShadow>
          <sphereGeometry args={[0.112, 20, 16]} />
          <Mat c={PALETTE.skin} r={0.7} />
        </mesh>
        <mesh position={[0, 1.655, 0.015]} castShadow>
          <cylinderGeometry args={[0.112, 0.105, 0.085, 20]} />
          <Mat c={PALETTE.scarf} />
        </mesh>
        {[-1, 1].map((x) => (
          <mesh key={`e${x}`} position={[0.04 * x, 1.716, 0.103]}>
            <sphereGeometry args={[0.013, 10, 8]} />
            <Mat c="#111" r={0.3} />
          </mesh>
        ))}
        <mesh position={[0, 1.765, 0]} rotation={[Math.PI / 2 - 0.15, 0, 0]}>
          <torusGeometry args={[0.114, 0.012, 6, 28]} />
          <Mat c={PALETTE.leather} />
        </mesh>
        {[-1, 1].map((x) => (
          <mesh key={`g${x}`} position={[0.045 * x, 1.775, 0.1]} rotation={[Math.PI / 2 - 0.3, 0, 0]}>
            <cylinderGeometry args={[0.034, 0.034, 0.035, 16]} />
            <Mat c="#3b4a4e" m={0.6} r={0.25} />
          </mesh>
        ))}
        <mesh position={[0, 1.7, -0.015]} castShadow>
          <sphereGeometry args={[0.16, 24, 16, Math.PI * 0.82, Math.PI * 1.36, 0, Math.PI * 0.7]} />
          <Mat c={PALETTE.coatDark} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 1.55, -0.03]} rotation={[Math.PI / 2 + 0.25, 0, 0]} castShadow>
          <torusGeometry args={[0.15, 0.05, 8, 24]} />
          <Mat c={PALETTE.coatDark} />
        </mesh>

        {/* backpack, bedroll, canteen, rope */}
        <RoundedBox args={[0.38, 0.5, 0.21]} radius={0.05} position={[0, 1.22, -0.27]} castShadow>
          <Mat c={PALETTE.pack} />
        </RoundedBox>
        <RoundedBox args={[0.3, 0.16, 0.07]} radius={0.025} position={[0, 1.08, -0.39]} castShadow>
          <Mat c={PALETTE.leather} />
        </RoundedBox>
        <mesh position={[0, 1.55, -0.27]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.085, 0.085, 0.48, 16]} />
          <Mat c={PALETTE.bedroll} />
        </mesh>
        {[-0.14, 0.14].map((x) => (
          <mesh key={`br${x}`} position={[x, 1.55, -0.27]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.088, 0.012, 6, 20]} />
            <Mat c={PALETTE.leather} />
          </mesh>
        ))}
        <mesh position={[0.235, 1.1, -0.27]} castShadow>
          <cylinderGeometry args={[0.055, 0.055, 0.2, 14]} />
          <Mat c="#55603f" m={0.5} r={0.5} />
        </mesh>
        <mesh position={[-0.235, 1.15, -0.27]} rotation={[0, Math.PI / 2, 0]} castShadow>
          <torusGeometry args={[0.08, 0.025, 8, 20]} />
          <Mat c="#8a7a55" />
        </mesh>

        {/* left arm: walking staff · right arm: lantern */}
        <Arm side={-1} swing={-s * 0.45 - 0.15} bend={-0.5} spread={0.16}>
          <mesh position={[0, 0.05, 0.02]} rotation={[0.5, 0, 0]} castShadow>
            <cylinderGeometry args={[0.022, 0.026, 1.75, 8]} />
            <Mat c="#4a3826" />
          </mesh>
        </Arm>
        <Arm side={1} swing={-0.55 - lanternRaise + s * 0.15} bend={-0.6 - lanternRaise * 0.8} spread={0.1}>
          <Lantern on={lantern > 0} intensity={lantern} swing={1.15 + lanternRaise * 1.8 - s * 0.15 - s * 0.3} />
        </Arm>
      </group>
    </Flat.Provider>
  );
};
