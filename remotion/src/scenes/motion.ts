import {interpolate} from 'remotion';
import * as THREE from 'three';
import {T, ramp} from '../lib/timeline';
import {PARTS, partById} from './gearboxParts';

/** Overall spread of the exploded view. */
export const EXPLODE_SCALE = 0.8;

/** Height of each part this frame (assembled ↔ exploded, staggered). */
export const partZ = (id: string, frame: number) => {
  const p = partById[id];
  const i = PARTS.indexOf(p);
  const stagger = Math.abs(p.zx) * 4;
  const out = ramp(frame, T.explode[0] + stagger, T.explode[1] + stagger * 0.3);
  const back = ramp(frame, T.collapse[0] + (8 - i) * 2, T.collapse[1]);
  return interpolate(out * (1 - back), [0, 1], [p.z, p.zx * EXPLODE_SCALE]);
};

/** Assembly-local (Z up) → world (Y up). Matches the group rotation in Gearbox.tsx. */
export const toWorld = (x: number, y: number, z: number) => new THREE.Vector3(x, z, -y);
