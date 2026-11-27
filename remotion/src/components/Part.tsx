import React, {useMemo} from 'react';
import * as THREE from 'three';

/**
 * One component of the assembly, drawn two ways at once:
 *  - line work (feature edges) for the blueprint / technical-drawing look
 *  - a shaded solid
 * `solid` cross-fades between them, `reveal` fades the part in.
 */
export type PartStyle = {reveal: number; solid: number; clip?: THREE.Plane[]; highlight?: number};

export const Part: React.FC<
  PartStyle & {
    geometry: THREE.BufferGeometry;
    color?: string;
    metal?: number;
    position?: [number, number, number];
    rotationZ?: number;
    edgeAngle?: number;
  }
> = ({geometry, color = '#b9c2cc', metal = 0.55, position = [0, 0, 0], rotationZ = 0, reveal, solid, clip = [], highlight = 0, edgeAngle = 25}) => {
  const edges = useMemo(() => new THREE.EdgesGeometry(geometry, edgeAngle), [geometry, edgeAngle]);
  if (reveal <= 0.001) return null;
  // blueprint line colour → dark ink as the solid comes in
  const line = new THREE.Color('#e8f4ff').lerp(new THREE.Color('#1d2733'), solid);
  const hl = new THREE.Color('#ffb547');
  return (
    <group position={position} rotation={[0, 0, rotationZ]}>
      <mesh geometry={geometry} renderOrder={1}>
        <meshStandardMaterial
          color={new THREE.Color(color).lerp(hl, highlight * 0.6)}
          metalness={metal}
          roughness={0.38}
          transparent
          opacity={reveal * (0.1 + 0.9 * solid)}
          depthWrite={solid > 0.5}
          side={clip.length ? THREE.FrontSide : THREE.DoubleSide}
          clippingPlanes={clip}
          clipIntersection
          polygonOffset
          polygonOffsetFactor={1}
          polygonOffsetUnits={1}
        />
      </mesh>
      {clip.length > 0 && (
        // back faces only show through the cut: paint them the drafting section colour
        <mesh geometry={geometry} renderOrder={0}>
          <meshBasicMaterial color="#b5473c" side={THREE.BackSide} clippingPlanes={clip} clipIntersection />
        </mesh>
      )}
      <lineSegments geometry={edges} renderOrder={2}>
        <lineBasicMaterial
          color={line.lerp(hl, highlight)}
          transparent
          opacity={reveal * (1 - 0.55 * solid)}
          clippingPlanes={clip}
          clipIntersection
          depthTest={solid > 0.5}
        />
      </lineSegments>
    </group>
  );
};
