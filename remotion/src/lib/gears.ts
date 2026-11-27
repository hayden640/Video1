import * as THREE from 'three';

/**
 * Procedural gear geometry. Simple trapezoidal tooth profile — reads well on
 * screen. For real parts, load your CAD export instead (see components/Model.tsx).
 */
type GearOpts = {
  teeth: number;
  module: number; // pitch diameter / teeth
  thickness: number;
  bore?: number; // centre hole radius
  phase?: number; // rotate the tooth pattern (radians)
  holes?: {x: number; y: number; r: number}[];
};

const toothPoints = (
  teeth: number,
  rTip: number,
  rRoot: number,
  phase: number,
): THREE.Vector2[] => {
  const pts: THREE.Vector2[] = [];
  const p = (Math.PI * 2) / teeth;
  const at = (r: number, a: number) => new THREE.Vector2(r * Math.cos(a), r * Math.sin(a));
  for (let k = 0; k < teeth; k++) {
    const a = phase + k * p;
    pts.push(at(rRoot, a - 0.5 * p), at(rRoot, a - 0.3 * p), at(rTip, a - 0.15 * p), at(rTip, a), at(rTip, a + 0.15 * p), at(rRoot, a + 0.3 * p));
  }
  return pts;
};

const circlePath = (r: number, x = 0, y = 0, seg = 48) => {
  const path = new THREE.Path();
  path.absarc(x, y, r, 0, Math.PI * 2, true);
  return path;
};

const extrude = (shape: THREE.Shape, depth: number) => {
  const g = new THREE.ExtrudeGeometry(shape, {depth, bevelEnabled: false, curveSegments: 48});
  g.translate(0, 0, -depth / 2);
  g.computeVertexNormals();
  return g;
};

export const spurGear = ({teeth, module, thickness, bore = 0, phase = 0, holes = []}: GearOpts) => {
  const rp = (teeth * module) / 2;
  const shape = new THREE.Shape(toothPoints(teeth, rp + module, rp - 1.25 * module, phase));
  if (bore > 0) shape.holes.push(circlePath(bore));
  holes.forEach((h) => shape.holes.push(circlePath(h.r, h.x, h.y)));
  return extrude(shape, thickness);
};

/** Internal (ring) gear: teeth point inward, smooth outer rim. */
export const ringGear = ({teeth, module, thickness, outer, bolts = 0, boltR = 0.06}: GearOpts & {outer: number; bolts?: number; boltR?: number}) => {
  const rp = (teeth * module) / 2;
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outer, 0, Math.PI * 2, false);
  // tip of an internal tooth sits INSIDE the pitch circle
  const inner = toothPoints(teeth, rp - module, rp + 1.25 * module, 0).reverse();
  shape.holes.push(new THREE.Path(inner));
  const boltCircle = (outer + rp + module * 1.25) / 2;
  for (let i = 0; i < bolts; i++) {
    const a = (i / bolts) * Math.PI * 2 + Math.PI / bolts;
    shape.holes.push(circlePath(boltR, boltCircle * Math.cos(a), boltCircle * Math.sin(a)));
  }
  return extrude(shape, thickness);
};

/** Flat plate with optional hole pattern. */
export const plate = (r: number, thickness: number, holes: {x: number; y: number; r: number}[] = [], bore = 0) => {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, r, 0, Math.PI * 2, false);
  if (bore) shape.holes.push(circlePath(bore));
  holes.forEach((h) => shape.holes.push(circlePath(h.r, h.x, h.y)));
  return extrude(shape, thickness);
};

/** Cylinder along Z (the assembly axis). */
export const shaft = (r: number, length: number, seg = 40) => {
  const g = new THREE.CylinderGeometry(r, r, length, seg, 1);
  g.rotateX(Math.PI / 2);
  return g;
};

/** Ball bearing: outer race + inner race, balls added separately. */
export const bearingRace = (rIn: number, rOut: number, width: number) => plate(rOut, width, [], rIn);

export const boltCircle = (n: number, radius: number, r: number, offset = 0) =>
  Array.from({length: n}, (_, i) => {
    const a = (i / n) * Math.PI * 2 + offset;
    return {x: radius * Math.cos(a), y: radius * Math.sin(a), r};
  });
