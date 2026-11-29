// Lantern Clash — every tuning number, colour and fighter definition in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 636 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seconds on the round clock; the higher health wins when it hits zero. */
export const ROUND_TIME = 60;

/** Rounds a fighter must win to take the match. */
export const ROUNDS_TO_WIN = 2;

/** How much meter a special move costs, and how much a hit or a hurt builds. */
export const METER = { max: 100, specialCost: 50, onHit: 9, onHurt: 7, onBlock: 3 };

/** Frames are counted in 1/60 s steps. */
export const HITSTOP_LIGHT = 4;
export const HITSTOP_HEAVY = 7;
export const HITSTOP_SPECIAL = 9;

/** One move: its reach, damage, frame timings and the shove it gives. */
function move({ range, damage, startup, active, recovery, hitstun, blockstun, knockback, chip, height = 58 }) {
  return { range, damage, startup, active, recovery, hitstun, blockstun, knockback, chip, height };
}

/**
 * The two fighters. Kestrel is a swift wind-hawk courier who fights light and fast;
 * Bram is a heavy stone-badger blacksmith whose swings are slow and huge. Their
 * moves, colours and silhouettes are all original to this game.
 */
export const FIGHTERS = {
  kestrel: {
    id: 'kestrel',
    name: 'KESTREL',
    title: 'the Gale Courier',
    width: 64,
    height: 132,
    walkSpeed: 345,
    jumpSpeed: 820,
    colour: '#2dd4bf',
    dark: '#0f766e',
    accent: '#fbbf24',
    light: '#99f6e4',
    moves: {
      light: move({ range: 78, damage: 5, startup: 5, active: 4, recovery: 9, hitstun: 11, blockstun: 7, knockback: 90, chip: 1 }),
      heavy: move({ range: 102, damage: 9, startup: 11, active: 5, recovery: 17, hitstun: 17, blockstun: 11, knockback: 210, chip: 2 }),
      special: move({ range: 0, damage: 12, startup: 14, active: 3, recovery: 22, hitstun: 20, blockstun: 14, knockback: 260, chip: 3 }),
    },
    special: { kind: 'gale', speed: 640, y: -84, width: 46, height: 34 },
  },
  bram: {
    id: 'bram',
    name: 'BRAM',
    title: 'the Stone Smith',
    width: 84,
    height: 138,
    walkSpeed: 245,
    jumpSpeed: 720,
    colour: '#f97316',
    dark: '#7c2d12',
    accent: '#fde68a',
    light: '#fdba74',
    moves: {
      light: move({ range: 82, damage: 7, startup: 7, active: 4, recovery: 11, hitstun: 12, blockstun: 8, knockback: 120, chip: 1 }),
      heavy: move({ range: 116, damage: 14, startup: 16, active: 6, recovery: 24, hitstun: 22, blockstun: 14, knockback: 320, chip: 3 }),
      special: move({ range: 0, damage: 16, startup: 18, active: 3, recovery: 26, hitstun: 24, blockstun: 16, knockback: 380, chip: 4 }),
    },
    special: { kind: 'quake', speed: 430, y: -26, width: 54, height: 40 },
  },
};

export const PALETTE = {
  skyTop: '#1a1033',
  skyMid: '#3b1d4e',
  skyLow: '#7c2d4e',
  moon: '#fde68a',
  roofFar: '#241a3a',
  roofNear: '#1c1230',
  stall: '#5b2a2a',
  stallRoof: '#b45309',
  ground: '#2b1d33',
  groundLine: '#4a2c4d',
  lanternRed: '#ef4444',
  lanternGold: '#f59e0b',
  lanternGlow: 'rgba(245, 158, 11, 0.35)',
  panel: 'rgba(12, 8, 24, 0.78)',
  panelEdge: '#fbbf24',
  text: '#fef3c7',
  muted: '#c4b5fd',
  healthFull: '#4ade80',
  healthMid: '#facc15',
  healthLow: '#ef4444',
  healthGhost: '#fca5a5',
  meter: '#38bdf8',
  meterFull: '#fde047',
  ko: '#ef4444',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Easing curves the renderer uses for banners, health drain and hit pops. */
export function easeOutBack(t) {
  const c = 1.70158;
  const u = t - 1;
  return 1 + (c + 1) * u * u * u + c * u * u;
}
export function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}
export function easeOutElastic(t) {
  if (t === 0 || t === 1) return t;
  const c = (2 * Math.PI) / 3;
  return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c) + 1;
}
