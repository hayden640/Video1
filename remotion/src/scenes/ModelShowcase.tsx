import React, {useMemo} from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Backdrop} from '../components/Backdrop';
import {explodeVector, useCadModel} from '../components/Model';
import {ramp} from '../lib/timeline';

/**
 * Generic template for a real CAD file: orbit → explode every body outward → blueprint→solid.
 * Usage: put your file at public/models/part.glb, then `npx remotion studio`.
 */
const Rig: React.FC<{dist: number}> = ({dist}) => {
  const f = useCurrentFrame();
  const {camera} = useThree();
  const a = -0.6 + f * 0.004;
  camera.position.set(dist * Math.sin(a), dist * 0.45, dist * Math.cos(a));
  camera.lookAt(0, 0, 0);
  return null;
};

const Body: React.FC<{obj: THREE.Object3D; t: number; solid: number; explode: number}> = ({obj, t, solid, explode}) => {
  const dir = useMemo(() => explodeVector(obj), [obj]);
  const clone = useMemo(() => {
    const c = obj.clone(true);
    c.traverse((m) => {
      if ((m as THREE.Mesh).isMesh) {
        const mesh = m as THREE.Mesh;
        mesh.material = new THREE.MeshStandardMaterial({color: '#b9c2cc', metalness: 0.5, roughness: 0.4, transparent: true, polygonOffset: true, polygonOffsetFactor: 1});
        const edges = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 25), new THREE.LineBasicMaterial({color: '#e8f4ff', transparent: true}));
        edges.name = '__edges';
        mesh.add(edges);
      }
    });
    return c;
  }, [obj]);
  clone.traverse((m) => {
    const mat = (m as THREE.Mesh).material as THREE.Material & {opacity: number; color?: THREE.Color};
    if (!mat) return;
    if (m.name === '__edges') {
      mat.opacity = 1 - 0.55 * solid;
      mat.color!.set('#e8f4ff').lerp(new THREE.Color('#1d2733'), solid);
    } else mat.opacity = 0.1 + 0.9 * solid;
  });
  const off = dir.clone().multiplyScalar(t * explode);
  return <primitive object={clone} position={[obj.position.x + off.x, obj.position.y + off.y, obj.position.z + off.z]} />;
};

export const ModelShowcase: React.FC<{src: string; explode: number}> = ({src, explode}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const parts = useCadModel(src);
  const t = ramp(frame, 60, 140) * (1 - ramp(frame, 230, 280));
  const solid = ramp(frame, 150, 210);
  const size = useMemo(() => {
    if (!parts) return 1;
    const box = new THREE.Box3();
    parts.forEach((p) => box.expandByObject(p));
    return box.getSize(new THREE.Vector3()).length();
  }, [parts]);
  return (
    <AbsoluteFill>
      <Backdrop solid={solid} />
      <ThreeCanvas width={width} height={height} camera={{fov: 32}}>
        <Rig dist={interpolate(t, [0, 1], [size * 1.8, size * 2.6])} />
        <ambientLight intensity={0.6} />
        <hemisphereLight args={['#eef4ff', '#3a3530', 0.9]} />
        <directionalLight position={[6, 10, 5]} intensity={2.2} />
        {parts?.map((p, i) => <Body key={i} obj={p} t={t} solid={solid} explode={explode * size * 0.25} />)}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
