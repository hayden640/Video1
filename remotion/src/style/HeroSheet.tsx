import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {RoomEnvironment} from 'three-stdlib';
import {Hero} from './Hero';

const Env: React.FC<{intensity: number}> = ({intensity}) => {
  const {gl, scene} = useThree();
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = THREE.PCFSoftShadowMap;
  if (!scene.environment) {
    const pm = new THREE.PMREMGenerator(gl);
    scene.environment = pm.fromScene(new (RoomEnvironment as unknown as new () => THREE.Scene)(), 0.04).texture;
  }
  (scene as THREE.Scene & {environmentIntensity: number}).environmentIntensity = intensity;
  return null;
};

const Ortho: React.FC<{zoom: number; y: number}> = ({zoom, y}) => {
  const {camera} = useThree();
  camera.position.set(0, y, 20);
  camera.lookAt(0, y, 0);
  (camera as THREE.OrthographicCamera).zoom = zoom;
  camera.updateProjectionMatrix();
  return null;
};

const Persp: React.FC<{pos: [number, number, number]; at: [number, number, number]; fov: number}> = ({pos, at, fov}) => {
  const {camera} = useThree();
  camera.position.set(...pos);
  camera.lookAt(...at);
  (camera as THREE.PerspectiveCamera).fov = fov;
  camera.updateProjectionMatrix();
  return null;
};

const Night: React.FC<{lantern?: boolean}> = () => (
  <>
    <ambientLight intensity={0.08} />
    <hemisphereLight args={['#3a4d80', '#06070b', 0.7]} />
    <directionalLight color="#9db2ff" intensity={2.4} position={[-6, 9, 6]} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={5} shadow-camera-bottom={-5} />
    <directionalLight color="#6f8fff" intensity={1.8} position={[5, 4, -8]} />
  </>
);

/** Turnaround: front · 3/4 · side · back, orthographic like a real model sheet. */
export const HeroTurnaround: React.FC<{silhouette: boolean}> = ({silhouette}) => {
  const {width, height} = useVideoConfig();
  const views = [0, -Math.PI / 4, -Math.PI / 2, Math.PI];
  return (
    <AbsoluteFill style={{background: silhouette ? '#d9dde6' : 'radial-gradient(ellipse at 50% 45%, #1e2c4a, #05070c)'}}>
      <ThreeCanvas width={width} height={height} orthographic camera={{zoom: 380, position: [0, 1, 20], near: 0.1, far: 100}} shadows gl={{antialias: true, alpha: true, preserveDrawingBuffer: true}}>
        <Env intensity={0.12} />
        <Ortho zoom={400} y={1.02} />
        <Night />
        {!silhouette && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[30, 30]} />
            <shadowMaterial opacity={0.55} />
          </mesh>
        )}
        {views.map((r, i) => (
          <group key={i} position={[-1.8 + i * 1.2, 0, 0]} rotation={[0, r, 0]}>
            <Hero lantern={silhouette ? 0 : 1.6} flat={silhouette} />
          </group>
        ))}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/** Hero close-up: lantern raised, face lit warm, moon rim. */
export const HeroPortrait: React.FC = () => {
  const {width, height} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 40% 40%, #1b2944, #04060b)'}}>
      <ThreeCanvas width={width} height={height} camera={{fov: 30}} shadows gl={{antialias: true, alpha: true, preserveDrawingBuffer: true}}>
        <Env intensity={0.1} />
        <Persp pos={[1.35, 1.75, 2.6]} at={[0.05, 1.45, 0]} fov={30} />
        <Night />
        <group rotation={[0, 0.25, 0]}>
          <Hero lantern={2.2} lanternRaise={0.35} />
        </group>
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
