import * as THREE from 'three';
import {bearingRace, boltCircle, plate, ringGear, shaft, spurGear} from '../lib/gears';

/**
 * The assembly definition: geometry + assembled/exploded positions + callout text.
 * Coordinates are in the assembly's local frame (Z = main axis, up on screen).
 * To animate a different product, replace this file (or load a GLB per part).
 */
export const Z = {sun: 12, planet: 18, ring: 48};
export const M = 0.1;
export const PLANET_R = ((Z.sun + Z.planet) * M) / 2; // 1.5
export const RATIO = 1 + Z.ring / Z.sun; // 5:1, ring fixed, sun in, carrier out

const boltR = (2.9 + (Z.ring * M) / 2 + M * 1.25) / 2;

export const geo = {
  base: plate(2.9, 0.25, boltCircle(8, boltR, 0.06, Math.PI / 8), 0.4),
  inBearing: bearingRace(0.2, 0.4, 0.22),
  sun: spurGear({teeth: Z.sun, module: M, thickness: 0.42, bore: 0}),
  inShaft: shaft(0.2, 1.6),
  ring: ringGear({teeth: Z.ring, module: M, thickness: 0.5, outer: 2.9, bolts: 8}),
  planet: spurGear({teeth: Z.planet, module: M, thickness: 0.4, bore: 0.12, phase: -Math.PI / Z.planet}),
  carrier: plate(2.0, 0.15, [], 0),
  pin: shaft(0.12, 0.62),
  outShaft: shaft(0.25, 1.3),
  cover: plate(2.9, 0.2, boltCircle(8, boltR, 0.06, Math.PI / 8), 0.45),
  outBearing: bearingRace(0.25, 0.44, 0.2),
  bolt: shaft(0.055, 1.3, 16),
  boltHead: (() => {
    const g = new THREE.CylinderGeometry(0.11, 0.11, 0.1, 6);
    g.rotateX(Math.PI / 2);
    return g;
  })(),
};

export const boltPositions = boltCircle(8, boltR, 0, Math.PI / 8);

export type PartDef = {
  id: string;
  no: number;
  name: string;
  spec: string;
  qty: number;
  z: number; // assembled height
  zx: number; // exploded height
  rimR: number; // for placing the callout anchor on the outline
  side: 'L' | 'R';
  color: string;
};

export const PARTS: PartDef[] = [
  {id: 'base', no: 1, name: 'Base Housing', spec: 'Al 6061-T6', qty: 1, z: -0.6, zx: -3.0, rimR: 2.9, side: 'L', color: '#9aa6b2'},
  {id: 'inBearing', no: 2, name: 'Input Bearing', spec: '6000-2RS', qty: 1, z: -0.6, zx: -2.15, rimR: 0.4, side: 'R', color: '#c9ced4'},
  {id: 'sun', no: 3, name: 'Sun Gear + Input Shaft', spec: `Z=${Z.sun}  m=1`, qty: 1, z: 0, zx: -1.15, rimR: 0.7, side: 'L', color: '#d7a75b'},
  {id: 'ring', no: 4, name: 'Ring Gear', spec: `Z=${Z.ring}  m=1`, qty: 1, z: 0, zx: 0, rimR: 2.9, side: 'R', color: '#8f9aa6'},
  {id: 'planet', no: 5, name: 'Planet Gear', spec: `Z=${Z.planet}  m=1`, qty: 3, z: 0, zx: 1.05, rimR: 2.4, side: 'L', color: '#d7a75b'},
  {id: 'carrier', no: 6, name: 'Planet Carrier', spec: 'Output, 5:1', qty: 1, z: 0.36, zx: 2.0, rimR: 2.0, side: 'R', color: '#b4bec8'},
  {id: 'outBearing', no: 7, name: 'Output Bearing', spec: '6001-2RS', qty: 1, z: 0.6, zx: 2.75, rimR: 0.44, side: 'L', color: '#c9ced4'},
  {id: 'cover', no: 8, name: 'Cover Plate', spec: 'Al 6061-T6', qty: 1, z: 0.6, zx: 3.35, rimR: 2.9, side: 'R', color: '#9aa6b2'},
  {id: 'bolts', no: 9, name: 'Socket Head Cap Screw', spec: 'M6 × 40', qty: 8, z: 0.05, zx: 4.35, rimR: 2.71, side: 'L', color: '#5d6671'},
];

export const partById = Object.fromEntries(PARTS.map((p) => [p.id, p])) as Record<string, PartDef>;
