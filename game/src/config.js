// CrashForge configuration: world size, physics constants, colours and tools.
// The page is a fixed 1280x800 stage: a 48px toolbar and a 32px subbar on top, and a
// 1280x720 canvas below them.

export const WORLD = {
  width: 1280,
  height: 720,
  groundY: 664,
  gapLeft: 520,
  gapRight: 760,
  skyLineY: 440,
  flagX: 1150,
};

export const PHYSICS = {
  gravity: 1500,
  damping: 0.999,
  substeps: 2,
  iterations: 12,
  maxSpeed: 900,
};

export const COLORS = {
  background: '#171b22',
  grid: 'rgba(255,255,255,0.045)',
  ground: '#2c3440',
  groundEdge: '#4a5568',
  hazard: '#f2c14e',
  beam: '#d9a066',
  beamEdge: '#8a5a2b',
  box: '#7fa3c7',
  boxEdge: '#3d5a76',
  ball: '#e2574c',
  ballEdge: '#8f2f28',
  wheelTire: '#23272e',
  wheelHub: '#f2c14e',
  rope: '#c9b458',
  thruster: '#ff9f43',
  bolt: '#e8e8e8',
  pin: '#e8e8e8',
  stressLow: '#7dd87d',
  stressMid: '#f2c14e',
  stressHigh: '#f28c28',
  stressMax: '#e5484d',
  text: '#e8ecf1',
  muted: '#9aa5b1',
};

// Toolbar tools, in display order. `key` selects the tool; `drag` tools draw a ghost while dragging.
export const TOOLS = [
  { id: 'beam', name: 'Beam', key: 'b', drag: true },
  { id: 'box', name: 'Box', key: 'x', drag: true },
  { id: 'ball', name: 'Ball', key: 'o', drag: false },
  { id: 'wheel', name: 'Wheel', key: 'w', drag: false },
  { id: 'rope', name: 'Rope', key: 'r', drag: true },
  { id: 'thruster', name: 'Thruster', key: 't', drag: false },
  { id: 'bolt', name: 'Bolt', key: 'a', drag: false },
  { id: 'pin', name: 'Pin', key: 'p', drag: false },
  { id: 'grab', name: 'Grab', key: 'g', drag: true },
  { id: 'erase', name: 'Erase', key: 'e', drag: false },
];

export const PART_SCORE = 10;
export const CHALLENGE_SCORE = 100;
