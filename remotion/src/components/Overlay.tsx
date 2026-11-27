import React from 'react';
import {AbsoluteFill, interpolate, interpolateColors, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {T, cameraAt, project, ramp} from '../lib/timeline';
import {PARTS, RATIO} from '../scenes/gearboxParts';
import {partZ, toWorld} from '../scenes/motion';

export const FONT = "'JetBrains Mono', 'DejaVu Sans Mono', 'Menlo', monospace";

const ink = (solid: number) => interpolateColors(solid, [0, 1], ['#e8f4ff', '#1d2733']);
const ACCENT = '#ffb547';

/** Numbered balloons with leader lines, tracking each part in 3D. */
export const Callouts: React.FC = () => {
  const frame = useCurrentFrame();
  const {width: W, height: H} = useVideoConfig();
  const inn = ramp(frame, T.callouts[0], T.callouts[1] + 40);
  const out = ramp(frame, T.calloutsOut[0], T.calloutsOut[1]);
  if (inn <= 0 || out >= 1) return null;

  return (
    <AbsoluteFill>
      <svg width={W} height={H} style={{position: 'absolute'}}>
        {PARTS.map((p, i) => {
          const o = ramp(frame, T.callouts[0] + i * 5, T.callouts[0] + i * 5 + 15) * (1 - out);
          if (o <= 0) return null;
          // pick the outline point furthest toward the label's side
          const z = partZ(p.id, frame);
          let best = {x: p.side === 'R' ? -1e9 : 1e9, y: 0};
          for (let k = 0; k < 24; k++) {
            const a = (k / 24) * Math.PI * 2;
            const s = project(toWorld(p.rimR * Math.cos(a), p.rimR * Math.sin(a), z), frame, W, H);
            if (p.side === 'R' ? s.x > best.x : s.x < best.x) best = s;
          }
          const lx = p.side === 'R' ? W - 560 : 520;
          const ly = Math.max(best.y, p.side === 'L' ? 270 : 120);
          const elbow = p.side === 'R' ? lx - 40 : lx + 40;
          const len = o;
          const x2 = best.x + (elbow - best.x) * len;
          return (
            <g key={p.id} opacity={o}>
              <circle cx={best.x} cy={best.y} r={4} fill={ACCENT} />
              <polyline points={`${best.x},${best.y} ${x2},${ly} ${len > 0.99 ? lx : x2},${ly}`} fill="none" stroke={ACCENT} strokeWidth={2} />
              <circle cx={lx} cy={ly} r={22} fill="rgba(10,30,60,0.35)" stroke={ACCENT} strokeWidth={2} />
              <text x={lx} y={ly + 7} textAnchor="middle" fontFamily={FONT} fontSize={21} fontWeight={700} fill={ACCENT}>
                {p.no}
              </text>
              <text x={p.side === 'R' ? lx + 36 : lx - 36} y={ly - 3} textAnchor={p.side === 'R' ? 'start' : 'end'} fontFamily={FONT} fontSize={21} fill="#f2f7ff" fontWeight={600}>
                {p.name.toUpperCase()}
                {p.qty > 1 ? `  ×${p.qty}` : ''}
              </text>
              <text x={p.side === 'R' ? lx + 36 : lx - 36} y={ly + 21} textAnchor={p.side === 'R' ? 'start' : 'end'} fontFamily={FONT} fontSize={16} fill="rgba(220,235,255,0.7)">
                {p.spec}
              </text>
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

/** Ø dimension across the assembled housing, drawn like a drafting dimension. */
export const Dimension: React.FC = () => {
  const frame = useCurrentFrame();
  const {width: W, height: H} = useVideoConfig();
  const o = ramp(frame, 85, 110) * (1 - ramp(frame, T.explode[0] - 10, T.explode[0] + 5));
  if (o <= 0) return null;
  const {pos} = cameraAt(frame);
  const right = new THREE.Vector3(pos.z, 0, -pos.x).normalize().multiplyScalar(2.9);
  const top = new THREE.Vector3(0, 0.7, 0);
  const a = project(top.clone().add(right), frame, W, H);
  const b = project(top.clone().sub(right), frame, W, H);
  const [l, r] = a.x < b.x ? [a, b] : [b, a];
  const y = Math.min(l.y, r.y) - 150;
  const grow = ramp(frame, 90, 115);
  const mid = (l.x + r.x) / 2;
  const half = ((r.x - l.x) / 2) * grow;
  const col = '#e8f4ff';
  return (
    <svg width={W} height={H} style={{position: 'absolute', opacity: o}}>
      <line x1={l.x} y1={l.y - 10} x2={l.x} y2={y - 14} stroke={col} strokeWidth={1.5} />
      <line x1={r.x} y1={r.y - 10} x2={r.x} y2={y - 14} stroke={col} strokeWidth={1.5} />
      <line x1={mid - half} y1={y} x2={mid + half} y2={y} stroke={col} strokeWidth={1.5} />
      <polygon points={`${mid - half},${y} ${mid - half + 16},${y - 5} ${mid - half + 16},${y + 5}`} fill={col} />
      <polygon points={`${mid + half},${y} ${mid + half - 16},${y - 5} ${mid + half - 16},${y + 5}`} fill={col} />
      <rect x={mid - 70} y={y - 20} width={140} height={40} fill="#0e2d55" opacity={grow} />
      <text x={mid} y={y + 8} textAnchor="middle" fontFamily={FONT} fontSize={24} fill={col} opacity={grow}>
        Ø 58.0
      </text>
    </svg>
  );
};

const STEPS: {from: number; to: number; n: string; t: string; s: string}[] = [
  {from: 10, to: 160, n: '01', t: 'ASSEMBLY', s: `Planetary reducer · ${RATIO}:1`},
  {from: 170, to: 250, n: '02', t: 'EXPLODED VIEW', s: 'Axial disassembly sequence'},
  {from: 255, to: 400, n: '03', t: 'COMPONENTS', s: '9 part numbers · 18 pieces'},
  {from: 410, to: 520, n: '04', t: 'RENDERED', s: 'Material pass'},
  {from: 528, to: 655, n: '05', t: 'SECTION A–A', s: 'Ring fixed · sun in · carrier out'},
];

export const Caption: React.FC = () => {
  const frame = useCurrentFrame();
  const solid = ramp(frame, T.toSolid[0], T.toSolid[1]);
  const step = STEPS.find((s) => frame >= s.from - 5 && frame <= s.to + 10);
  if (!step) return null;
  const o = ramp(frame, step.from - 5, step.from + 10) * (1 - ramp(frame, step.to - 5, step.to + 10));
  const dy = (1 - o) * 14;
  const c = ink(solid);
  return (
    <div style={{position: 'absolute', left: 96, top: 92, fontFamily: FONT, color: c, opacity: o, transform: `translateY(${dy}px)`}}>
      <div style={{fontSize: 20, letterSpacing: 4, color: ACCENT}}>{step.n}</div>
      <div style={{fontSize: 46, fontWeight: 700, letterSpacing: 6, marginTop: 4}}>{step.t}</div>
      <div style={{fontSize: 22, opacity: 0.75, marginTop: 6, letterSpacing: 1}}>{step.s}</div>
    </div>
  );
};

/** Drafting title block, bottom-right. Replace the text with your client/project. */
export const TitleBlock: React.FC<{solid: number}> = ({solid}) => {
  const frame = useCurrentFrame();
  const o = ramp(frame, 20, 50);
  const c = ink(solid);
  const border = interpolateColors(solid, [0, 1], ['rgba(220,238,255,0.55)', 'rgba(30,40,50,0.35)']);
  const cell: React.CSSProperties = {borderLeft: `1px solid ${border}`, padding: '6px 12px'};
  const lab: React.CSSProperties = {fontSize: 11, opacity: 0.6, letterSpacing: 2};
  const end = ramp(frame, T.endTitle[0], T.endTitle[1]);
  return (
    <>
      <div style={{position: 'absolute', right: 46, bottom: 46, fontFamily: FONT, color: c, opacity: o, border: `1px solid ${border}`, display: 'flex', fontSize: 17}}>
        <div style={{...cell, borderLeft: 'none'}}>
          <div style={lab}>TITLE</div>PLANETARY REDUCER ASSY
        </div>
        <div style={cell}>
          <div style={lab}>RATIO</div>
          {RATIO}:1
        </div>
        <div style={cell}>
          <div style={lab}>DWG NO.</div>PR-0500-A
        </div>
        <div style={cell}>
          <div style={lab}>SCALE</div>1:2
        </div>
        <div style={cell}>
          <div style={lab}>SHEET</div>1 / 1
        </div>
      </div>
      {end > 0 && (
        <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 170, opacity: end}}>
          <div style={{fontFamily: FONT, color: '#1d2733', fontSize: 30, letterSpacing: 10, transform: `translateY(${interpolate(end, [0, 1], [12, 0])}px)`}}>
            18 PARTS · ONE ASSEMBLY
          </div>
        </AbsoluteFill>
      )}
    </>
  );
};
