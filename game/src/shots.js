// The screenshot scenes behind ?shot=title|fight|ko. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a small
// autopilot that walks toward its foe, strikes in range and blocks sometimes, so
// the frame is what a real game looks like and the same seed always gives the
// same frame. No state is faked: health, meter, sparks and the KO all come from
// the world stepping.
import { STEP } from './config.js';
import { EVENT_KO } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const SAMPLE = 1 / 30;

/**
 * A simple fighting autopilot: close the distance, strike when in reach, jump
 * over a projectile sometimes, and hold block now and then. `skill` 0..1 tunes
 * how often it picks the best option instead of a random one.
 */
function autopilot(self, foe, random, skill) {
  const input = { direction: 0, block: false, jump: false, light: false, heavy: false, special: false };
  if (self.state === 'attack' || self.state === 'hit' || self.state === 'ko' || self.state === 'block') {
    return input;
  }
  const gap = foe.x - self.x;
  const dist = Math.abs(gap);
  const toward = gap > 0 ? 1 : -1;
  const r = random.next();
  if (r < 0.05) {
    input.block = true;
    return input;
  }
  // Close in until the jab can reach: the walk band and the strike band must
  // overlap, or the fighters stall a step out of range forever.
  if (dist > 118) {
    input.direction = toward;
    if (r < 0.1) input.jump = true;
    return input;
  }
  if (self.meter >= 50 && dist < 300 && r < 0.35) {
    input.special = true;
    return input;
  }
  if (dist < 135) {
    if (r < 0.55 * skill + 0.2) input.light = true;
    else if (r < 0.85) input.heavy = true;
    else input.direction = -toward;
  }
  return input;
}

/** Step the world forward `seconds` of fight, both fighters on autopilot. */
function spar(world, seconds, random) {
  let events = 0;
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const [a, b] = world.state.fighters;
    const ia = autopilot(a, b, random, 0.8);
    const ib = autopilot(b, a, random, 0.7);
    events = world.step([ia, ib], STEP);
    if (events & EVENT_KO) break;
  }
  return events;
}

/**
 * Set `world` to the named scene (title, fight or ko; any other name is title)
 * and return the screen to draw over it.
 */
export function stageShot(name, world, random) {
  world.reset();
  if (name !== 'fight' && name !== 'ko') {
    for (let i = 0; i < 120; i += 1) world.step([{ direction: 0, block: false, jump: false, light: false, heavy: false, special: false }, { direction: 0, block: false, jump: false, light: false, heavy: false, special: false }], STEP);
    return { screen: SCREEN_TITLE };
  }
  world.startMatch();
  // Let the intro banner play out, then spar.
  for (let i = 0; i < 100; i += 1) {
    world.step([{ direction: 0, block: false, jump: false, light: false, heavy: false, special: false }, { direction: 0, block: false, jump: false, light: false, heavy: false, special: false }], STEP);
  }
  if (name === 'fight') {
    spar(world, 9, random);
    return { screen: SCREEN_PLAY };
  }
  // The KO scene spars until a round ends (or a generous cap), then lets the
  // banner and the fallen fighter settle for a beat.
  let events = 0;
  for (let round = 0; round < 4 && !(events & EVENT_KO); round += 1) {
    events = spar(world, 45, random);
  }
  for (let i = 0; i < 40; i += 1) {
    world.step([{ direction: 0, block: false, jump: false, light: false, heavy: false, special: false }, { direction: 0, block: false, jump: false, light: false, heavy: false, special: false }], STEP);
  }
  return { screen: world.state.phase === 'matchEnd' || world.state.phase === 'roundEnd' ? SCREEN_OVER : SCREEN_PLAY };
}
