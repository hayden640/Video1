export type LookId = 'ash' | 'green' | 'night';

/** One art direction = lighting + palette + atmosphere. Same geometry, different world. */
export type Look = {
  name: string;
  bg: [string, string];
  fog: string;
  fogDensity: number;
  sun: {color: string; intensity: number; pos: [number, number, number]};
  hemi: [string, string, number];
  ambient: number;
  lantern: number; // hero lantern strength
  fire: number; // burning barrel
  ground: {dirt: string; asphalt: string; stain: string};
  concrete: string[];
  rust: string;
  foliage: boolean;
  particles: {color: string; count: number; size: number};
  exposure: number;
  // close-up studio
  studioBg: [string, string];
  cutFace: string;
  water: string;
  key: string;
  rim: string;
};

export const LOOKS: Record<LookId, Look> = {
  ash: {
    name: 'Ashfall',
    bg: ['#d49a6a', '#5b3a29'],
    fog: '#b88a64',
    fogDensity: 0.022,
    sun: {color: '#ffb47a', intensity: 3.2, pos: [-18, 14, 10]},
    hemi: ['#d9a77c', '#2a201b', 0.7],
    ambient: 0.15,
    lantern: 6,
    fire: 25,
    ground: {dirt: '#6e5a48', asphalt: '#3b3632', stain: '#2a221d'},
    concrete: ['#8c7f72', '#7a6f66', '#9a8c7c', '#6c625a'],
    rust: '#7a3f22',
    foliage: false,
    particles: {color: '#e8d6c4', count: 900, size: 0.07},
    exposure: 1.0,
    studioBg: ['#3a2a20', '#0f0b09'],
    cutFace: '#d2662e',
    water: '#4fa3c8',
    key: '#ffd2a8',
    rim: '#ff8a4a',
  },
  green: {
    name: 'Reclaimed',
    bg: ['#e7ecd9', '#8ea486'],
    fog: '#cdd8c2',
    fogDensity: 0.016,
    sun: {color: '#fff1d2', intensity: 3.6, pos: [14, 22, 8]},
    hemi: ['#cfe3ff', '#3d4a2c', 1.1],
    ambient: 0.2,
    lantern: 0,
    fire: 0,
    ground: {dirt: '#5d6440', asphalt: '#55534c', stain: '#3c4a2a'},
    concrete: ['#b3aa9c', '#a39b8f', '#c2b9aa', '#958d82'],
    rust: '#8a4a2a',
    foliage: true,
    particles: {color: '#fffbe0', count: 250, size: 0.05},
    exposure: 1.05,
    studioBg: ['#eef0e6', '#b9c2b0'],
    cutFace: '#e0b04a',
    water: '#3b9fd6',
    key: '#ffffff',
    rim: '#bfe0ff',
  },
  night: {
    name: 'Lantern Night',
    bg: ['#1b2944', '#05070c'],
    fog: '#121c33',
    fogDensity: 0.022,
    sun: {color: '#8fa8ff', intensity: 1.8, pos: [12, 20, -10]},
    hemi: ['#34477a', '#0a0b12', 0.9],
    ambient: 0.05,
    lantern: 40,
    fire: 90,
    ground: {dirt: '#4a4440', asphalt: '#2c2b2a', stain: '#1a1715'},
    concrete: ['#7d7a78', '#6a6866', '#8a8682', '#5f5c5a'],
    rust: '#6a3a24',
    foliage: false,
    particles: {color: '#ffcf7a', count: 160, size: 0.08},
    exposure: 1.35,
    studioBg: ['#16203a', '#04060b'],
    cutFace: '#e88a3a',
    water: '#58c4ff',
    key: '#ffc58a',
    rim: '#6f9bff',
  },
};
