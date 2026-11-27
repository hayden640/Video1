import React from 'react';
import {AbsoluteFill, interpolateColors} from 'remotion';

/** Blueprint paper → studio grey, driven by `solid` (0..1). */
export const Backdrop: React.FC<{solid: number}> = ({solid}) => {
  const top = interpolateColors(solid, [0, 1], ['#103462', '#eef0f2']);
  const bottom = interpolateColors(solid, [0, 1], ['#0a2142', '#c4cad1']);
  const grid = interpolateColors(solid, [0, 1], ['rgba(150,200,255,0.10)', 'rgba(40,60,80,0.06)']);
  const major = interpolateColors(solid, [0, 1], ['rgba(150,200,255,0.20)', 'rgba(40,60,80,0.10)']);
  const frame = interpolateColors(solid, [0, 1], ['rgba(220,238,255,0.55)', 'rgba(30,40,50,0.35)']);
  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(${major} 1px, transparent 1px) 0 0/120px 120px,
          linear-gradient(90deg, ${major} 1px, transparent 1px) 0 0/120px 120px,
          linear-gradient(${grid} 1px, transparent 1px) 0 0/24px 24px,
          linear-gradient(90deg, ${grid} 1px, transparent 1px) 0 0/24px 24px,
          radial-gradient(ellipse at 50% 40%, ${top}, ${bottom})`,
      }}
    >
      <div style={{position: 'absolute', inset: 36, border: `2px solid ${frame}`}} />
      <div style={{position: 'absolute', inset: 46, border: `1px solid ${frame}`}} />
    </AbsoluteFill>
  );
};
