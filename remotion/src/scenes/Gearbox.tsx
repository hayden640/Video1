import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Part, PartStyle} from '../components/Part';
import {Backdrop} from '../components/Backdrop';
import {Callouts, Dimension, TitleBlock, Caption} from '../components/Overlay';
import {FOV, T, cameraAt, ramp} from '../lib/timeline';
import {PLANET_R, Z, boltPositions, geo, partById} from './gearboxParts';
import {partZ} from './motion';

/** Drives the R3F camera from the shared, frame-pure camera function. */
const CameraRig: React.FC = () => {
  const frame = useCurrentFrame();
  const {camera, gl} = useThree();
  gl.localClippingEnabled = true;
  const {pos, target} = cameraAt(frame);
  camera.position.copy(pos);
  camera.lookAt(target);
  (camera as THREE.PerspectiveCamera).fov = FOV;
  camera.updateProjectionMatrix();
  return null;
};

export const Gearbox: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  // ---- global style state
  const solid = ramp(frame, T.toSolid[0], T.toSolid[1]);
  const se = ramp(frame, T.section[0], T.section[1]);
  const highlightOn = ramp(frame, T.callouts[0], T.callouts[1]) * (1 - ramp(frame, T.calloutsOut[0], T.calloutsOut[1]));

  // section cut: two planes remove the quadrant facing the camera (classic CAD cutaway)
  const az = Math.atan2(cameraAt(T.section[1]).pos.x, cameraAt(T.section[1]).pos.z);
  const cut = interpolate(se, [0, 1], [3.4, 0]);
  const clip =
    se > 0
      ? [az - Math.PI / 4, az + Math.PI / 4].map((a) => new THREE.Plane(new THREE.Vector3(-Math.sin(a), 0, -Math.cos(a)), cut))
      : [];

  // ---- kinematics: ring fixed, sun input, carrier output
  const sunA = frame * 0.045;
  const carA = sunA / (1 + Z.ring / Z.sun);
  const planetA = carA - ((sunA - carA) * Z.sun) / Z.planet;

  const style = (id: string, idx: number): PartStyle => {
    const d0 = T.drawIn[0] + idx * 6;
    // during callouts, a highlight sweeps part-by-part
    const hlStart = T.callouts[0] + idx * 12;
    const hl = ramp(frame, hlStart, hlStart + 8) * (1 - ramp(frame, hlStart + 18, hlStart + 34));
    return {reveal: ramp(frame, d0, d0 + 30), solid, clip, highlight: hl * highlightOn};
  };
  const z = (id: string) => partZ(id, frame);
  const c = (id: string) => partById[id].color;

  return (
    <AbsoluteFill>
      <Backdrop solid={solid} />
      <ThreeCanvas width={width} height={height} camera={{fov: FOV, position: [0, 4, 10]}} gl={{antialias: true, alpha: true, preserveDrawingBuffer: true}}>
        <CameraRig />
        <ambientLight intensity={0.55} />
        <hemisphereLight args={['#eef4ff', '#3a3530', 0.9]} />
        <directionalLight position={[6, 10, 5]} intensity={2.2} />
        <directionalLight position={[-8, 3, -4]} intensity={0.7} color="#cfe0ff" />
        {/* assembly frame: local Z (axis) → world up */}
        <group rotation={[-Math.PI / 2, 0, 0]}>
          <Part geometry={geo.base} position={[0, 0, z('base')]} color={c('base')} {...style('base', 0)} />
          <Part geometry={geo.inBearing} position={[0, 0, z('inBearing')]} color={c('inBearing')} metal={0.8} {...style('inBearing', 1)} />
          <group position={[0, 0, z('sun')]} rotation={[0, 0, sunA]}>
            <Part geometry={geo.sun} color={c('sun')} metal={0.7} {...style('sun', 2)} />
            <Part geometry={geo.inShaft} position={[0, 0, -0.95]} color="#c2c8cf" metal={0.8} {...style('sun', 2)} />
          </group>
          <Part geometry={geo.ring} position={[0, 0, z('ring')]} color={c('ring')} {...style('ring', 3)} />
          {[0, 1, 2].map((i) => {
            const a = (i * Math.PI * 2) / 3 + carA;
            return (
              <Part key={i} geometry={geo.planet} position={[PLANET_R * Math.cos(a), PLANET_R * Math.sin(a), z('planet')]} rotationZ={planetA} color={c('planet')} metal={0.7} {...style('planet', 4)} />
            );
          })}
          <group position={[0, 0, z('carrier')]} rotation={[0, 0, carA]}>
            <Part geometry={geo.carrier} color={c('carrier')} {...style('carrier', 5)} />
            {[0, 1, 2].map((i) => {
              const a = (i * Math.PI * 2) / 3;
              return <Part key={i} geometry={geo.pin} position={[PLANET_R * Math.cos(a), PLANET_R * Math.sin(a), -0.32]} color="#c2c8cf" metal={0.8} {...style('carrier', 5)} />;
            })}
            <Part geometry={geo.outShaft} position={[0, 0, 0.72]} color="#c2c8cf" metal={0.8} {...style('carrier', 5)} />
          </group>
          <Part geometry={geo.outBearing} position={[0, 0, z('outBearing')]} color={c('outBearing')} metal={0.8} {...style('outBearing', 6)} />
          <Part geometry={geo.cover} position={[0, 0, z('cover')]} color={c('cover')} {...style('cover', 7)} />
          {boltPositions.map((b, i) => (
            <group key={i} position={[b.x, b.y, z('bolts')]}>
              <Part geometry={geo.bolt} color={c('bolts')} metal={0.6} edgeAngle={40} {...style('bolts', 8)} />
              <Part geometry={geo.boltHead} position={[0, 0, 0.7]} color={c('bolts')} metal={0.6} {...style('bolts', 8)} />
            </group>
          ))}
        </group>
      </ThreeCanvas>
      <Dimension />
      <Callouts />
      <Caption />
      <TitleBlock solid={solid} />
    </AbsoluteFill>
  );
};
