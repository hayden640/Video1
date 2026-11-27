import React from 'react';
import {Composition} from 'remotion';
import {Gearbox} from './scenes/Gearbox';
import {ModelShowcase} from './scenes/ModelShowcase';
import {T} from './lib/timeline';
import {World} from './style/World';
import {Mech} from './style/Mech';
import {HeroPortrait, HeroTurnaround} from './style/HeroSheet';

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Gearbox" component={Gearbox} durationInFrames={T.duration} fps={T.fps} width={1920} height={1080} />
    {/* Vertical cut for Reels/Shorts */}
    <Composition id="GearboxVertical" component={Gearbox} durationInFrames={T.duration} fps={T.fps} width={1080} height={1920} />
    {/* Drop a .glb into public/models and point `src` at it */}
    <Composition id="ModelShowcase" component={ModelShowcase} durationInFrames={300} fps={30} width={1920} height={1080} defaultProps={{src: 'models/part.glb', explode: 1.5}} />
    <Composition id="StyleWorld" component={World} durationInFrames={1} fps={30} width={1920} height={1080} defaultProps={{look: 'ash' as const}} />
    <Composition id="StyleMech" component={Mech} durationInFrames={1} fps={30} width={1920} height={1080} defaultProps={{look: 'ash' as const}} />
    <Composition id="HeroTurnaround" component={HeroTurnaround} durationInFrames={1} fps={30} width={1920} height={1080} defaultProps={{silhouette: false}} />
    <Composition id="HeroPortrait" component={HeroPortrait} durationInFrames={1} fps={30} width={1080} height={1080} />
    <Composition id="WorldWalk" component={World} durationInFrames={240} fps={30} width={1920} height={1080} defaultProps={{look: 'night' as const, walk: true}} />
  </>
);
