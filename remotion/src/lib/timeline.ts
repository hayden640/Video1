import {Easing, interpolate} from 'remotion';
import * as THREE from 'three';

/** Smooth 0→1 ramp between two frames. */
export const ramp = (frame: number, from: number, to: number, ease = Easing.inOut(Easing.cubic)) =>
  interpolate(frame, [from, to], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});

/** Phases of the gearbox film, in frames @30fps. Edit these to re-time everything. */
export const T = {
  fps: 30,
  duration: 660,
  drawIn: [0, 75] as const, // parts appear as line work
  explode: [165, 255] as const,
  callouts: [255, 300] as const,
  calloutsOut: [405, 425] as const,
  toSolid: [405, 465] as const,
  collapse: [465, 525] as const,
  section: [525, 585] as const,
  endTitle: [610, 640] as const,
};

/** Camera pose as a pure function of frame — shared by the 3D scene and the 2D overlay. */
export const FOV = 32;
export const cameraAt = (frame: number) => {
  const ex = ramp(frame, T.explode[0], T.explode[1]);
  const co = ramp(frame, T.collapse[0], T.collapse[1]);
  const se = ramp(frame, T.section[0], T.section[1]);
  const spread = ex * (1 - co);
  const az = -0.55 + frame * 0.0022 + se * 0.35; // slow continuous orbit
  const el = interpolate(spread, [0, 1], [0.62, 0.32]) - se * 0.14;
  const dist = interpolate(spread, [0, 1], [12.5, 17]) + (1 - ramp(frame, 0, 120)) * 1.5 - se * 0.6;
  const target = new THREE.Vector3(0, interpolate(spread, [0, 1], [0.1, 0.7]), 0);
  const pos = new THREE.Vector3(
    target.x + dist * Math.cos(el) * Math.sin(az),
    target.y + dist * Math.sin(el),
    target.z + dist * Math.cos(el) * Math.cos(az),
  );
  return {pos, target};
};

export const makeCamera = (frame: number, aspect: number) => {
  const {pos, target} = cameraAt(frame);
  const cam = new THREE.PerspectiveCamera(FOV, aspect, 0.1, 100);
  cam.position.copy(pos);
  cam.lookAt(target);
  cam.updateMatrixWorld();
  cam.updateProjectionMatrix();
  return cam;
};

/** Project a world point to pixel coords for HTML/SVG callouts. */
export const project = (p: THREE.Vector3, frame: number, w: number, h: number) => {
  const v = p.clone().project(makeCamera(frame, w / h));
  return {x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h};
};
