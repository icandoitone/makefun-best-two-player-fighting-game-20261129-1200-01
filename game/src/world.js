// The fight itself: two fighters, their states, hitboxes, projectiles, rounds and
// the clock. Everything here is pure simulation at a fixed 1/60 s step — the
// renderer only paints what this module holds, so a staged screenshot replays the
// same steps and gets the same frame every time.
import { FIELD, FIGHTERS, HITSTOP_HEAVY, HITSTOP_LIGHT, HITSTOP_SPECIAL, METER, ROUNDS_TO_WIN, ROUND_TIME, STEP } from './config.js';

export const EVENT_HIT = 1;
export const EVENT_BLOCK = 2;
export const EVENT_KO = 4;
export const EVENT_ROUND = 8;
export const EVENT_SPECIAL = 16;
export const EVENT_JUMP = 32;
export const EVENT_LAND = 64;

const GRAVITY = 2400;
const PUSH = 2.2;

function makeFighter(def, x) {
  return {
    def,
    x,
    y: FIELD.groundY,
    vx: 0,
    vy: 0,
    facing: 1,
    health: 100,
    meter: 0,
    roundsWon: 0,
    state: 'idle',
    stateTime: 0,
    attack: null,
    attackHit: false,
    grounded: true,
    squash: 0,
    flash: 0,
  };
}

export function createWorld(random) {
  const state = {
    phase: 'title',
    round: 1,
    timer: ROUND_TIME,
    timerFrames: 0,
    fighters: [makeFighter(FIGHTERS.kestrel, 430), makeFighter(FIGHTERS.bram, 850)],
    projectiles: [],
    particles: [],
    embers: [],
    shake: 0,
    hitstop: 0,
    banner: null,
    bannerTime: 0,
    winner: -1,
    loser: -1,
    time: 0,
  };
  let emberClock = 0;

  function reset() {
    state.phase = 'title';
    state.round = 1;
    state.timer = ROUND_TIME;
    state.timerFrames = 0;
    state.fighters = [makeFighter(FIGHTERS.kestrel, 430), makeFighter(FIGHTERS.bram, 850)];
    state.projectiles = [];
    state.particles = [];
    state.embers = [];
    state.shake = 0;
    state.hitstop = 0;
    state.banner = null;
    state.bannerTime = 0;
    state.winner = -1;
    state.loser = -1;
    state.time = 0;
  }

  function faceEachOther() {
    const [a, b] = state.fighters;
    a.facing = a.x < b.x ? 1 : -1;
    b.facing = b.x < a.x ? 1 : -1;
  }

  function startRound() {
    const [a, b] = state.fighters;
    a.x = 430;
    b.x = 850;
    a.y = b.y = FIELD.groundY;
    a.vx = b.vx = 0;
    a.vy = b.vy = 0;
    a.health = 100;
    b.health = 100;
    a.state = 'idle';
    b.state = 'idle';
    a.stateTime = 0;
    b.stateTime = 0;
    a.attack = null;
    b.attack = null;
    state.projectiles = [];
    state.timer = ROUND_TIME;
    state.timerFrames = 0;
    state.phase = 'intro';
    state.banner = `ROUND ${state.round}`;
    state.bannerTime = 0;
    state.winner = -1;
    state.loser = -1;
    faceEachOther();
  }

  function startMatch() {
    state.round = 1;
    state.fighters[0].roundsWon = 0;
    state.fighters[1].roundsWon = 0;
    startRound();
  }

  function sparks(x, y, colour, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = random.range(0, Math.PI * 2);
      const v = random.range(speed * 0.4, speed);
      state.particles.push({
        kind: 'spark', x, y,
        vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - 60,
        life: 0, maxLife: random.range(0.18, 0.4), colour, size: random.range(2, 5),
      });
    }
  }

  function dust(x, y, count) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        kind: 'dust', x: x + random.range(-14, 14), y: y - random.range(0, 6),
        vx: random.range(-50, 50), vy: random.range(-70, -10),
        life: 0, maxLife: random.range(0.25, 0.5), colour: '#a78bfa', size: random.range(3, 7),
      });
    }
  }

  function spawnEmber() {
    state.embers.push({
      x: random.range(0, FIELD.width), y: FIELD.groundY + 10,
      vy: random.range(-26, -12), vx: random.range(-8, 8),
      life: 0, maxLife: random.range(6, 11), size: random.range(1.5, 3.5),
      hue: random.pick(['#fbbf24', '#f97316', '#fca5a5']),
    });
  }

  function bodyBox(f) {
    return { x: f.x - f.def.width / 2, y: f.y - f.def.height, w: f.def.width, h: f.def.height };
  }

  function attackBox(f) {
    const move = f.def.moves[f.attack];
    const reach = move.range + f.def.width / 2;
    const x = f.facing === 1 ? f.x : f.x - reach;
    return { x, y: f.y - move.height - 18, w: reach, h: move.height };
  }

  function overlaps(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function gainMeter(f, amount) {
    f.meter = Math.min(METER.max, f.meter + amount);
  }

  /** Apply a landed blow. Returns true when it connected. */
  function applyHit(attacker, defender, move, isSpecial) {
    const blocking = defender.state === 'block' && defender.facing === -attacker.facing;
    const hitX = defender.x - attacker.facing * (defender.def.width / 2);
    const hitY = defender.y - defender.def.height * 0.6;
    if (blocking && !isSpecial) {
      defender.health = Math.max(1, defender.health - move.chip);
      defender.state = 'block';
      defender.stateTime = 0;
      defender.vx = attacker.facing * move.knockback * 0.25;
      gainMeter(defender, METER.onBlock);
      gainMeter(attacker, METER.onBlock);
      sparks(hitX, hitY, '#93c5fd', 6, 220);
      state.shake = Math.max(state.shake, 3);
      return EVENT_BLOCK;
    }
    defender.health = Math.max(0, defender.health - move.damage);
    defender.state = 'hit';
    defender.stateTime = 0;
    defender.vx = attacker.facing * move.knockback;
    defender.vy = -60;
    defender.flash = 6;
    gainMeter(defender, METER.onHurt);
    gainMeter(attacker, METER.onHit);
    sparks(hitX, hitY, attacker.def.accent, isSpecial ? 18 : 12, isSpecial ? 480 : 360);
    state.shake = Math.max(state.shake, isSpecial ? 10 : 6);
    state.hitstop = isSpecial ? HITSTOP_SPECIAL : move.damage >= 9 ? HITSTOP_HEAVY : HITSTOP_LIGHT;
    if (defender.health <= 0) return EVENT_HIT | EVENT_KO;
    return EVENT_HIT;
  }

  function launchSpecial(f) {
    const spec = f.def.special;
    state.projectiles.push({
      kind: spec.kind,
      owner: f,
      x: f.x + f.facing * (f.def.width / 2 + spec.width / 2 + 4),
      y: f.y + spec.y,
      vx: f.facing * spec.speed,
      w: spec.width,
      h: spec.height,
      damage: f.def.moves.special.damage,
      life: 0,
    });
    return EVENT_SPECIAL;
  }

  function stepFighter(f, foe, input, dt) {
    f.stateTime += 1;
    if (f.flash > 0) f.flash -= 1;
    if (f.squash > 0) f.squash -= 1;

    if (f.state === 'ko' || f.state === 'win') {
      f.vx *= 0.86;
      f.x += f.vx * dt;
      return 0;
    }
    if (f.state === 'hit') {
      f.vx *= 0.88;
      f.x += f.vx * dt;
      if (f.stateTime >= f.lastHitstun) {
        f.state = 'idle';
        f.stateTime = 0;
      }
      return 0;
    }
    if (f.state === 'block') {
      f.vx *= 0.8;
      f.x += f.vx * dt;
      if (f.stateTime >= (f.lastBlockstun || 8)) {
        f.state = 'idle';
        f.stateTime = 0;
      }
      return 0;
    }
    if (f.state === 'attack') {
      const move = f.def.moves[f.attack];
      const total = move.startup + move.active + move.recovery;
      if (f.stateTime >= total) {
        f.state = 'idle';
        f.stateTime = 0;
        f.attack = null;
      }
      return 0;
    }

    // Idle / walk / jump: read the player's input.
    const dir = input.direction;
    if (f.grounded) faceEachOther();
    if (input.block && f.grounded) {
      f.state = 'block';
      f.stateTime = 0;
      f.vx = 0;
      return 0;
    }
    if (input.jump && f.grounded) {
      f.vy = -f.def.jumpSpeed;
      f.grounded = false;
      f.state = 'jump';
      f.stateTime = 0;
      dust(f.x, f.y, 5);
      return EVENT_JUMP;
    }
    if (input.light || input.heavy || input.special) {
      let kind = 'light';
      if (input.heavy) kind = 'heavy';
      if (input.special) kind = 'special';
      if (kind === 'special' && f.meter < METER.specialCost) kind = 'light';
      f.attack = kind;
      f.attackHit = false;
      f.state = 'attack';
      f.stateTime = 0;
      f.vx = 0;
      if (kind === 'special') {
        f.meter -= METER.specialCost;
        return launchSpecial(f);
      }
      return 0;
    }
    if (dir !== 0 && f.grounded) {
      f.state = 'walk';
      f.vx = dir * f.def.walkSpeed;
    } else {
      f.state = f.grounded ? 'idle' : 'jump';
      f.vx = f.grounded ? 0 : f.vx;
    }
    return 0;
  }

  function resolveAttacks() {
    let events = 0;
    const [a, b] = state.fighters;
    for (const [attacker, defender] of [[a, b], [b, a]]) {
      if (attacker.state !== 'attack' || attacker.attack === null || attacker.attackHit) continue;
      const move = attacker.def.moves[attacker.attack];
      const inActive = attacker.stateTime > move.startup && attacker.stateTime <= move.startup + move.active;
      if (!inActive) continue;
      if (attacker.attack === 'special') continue; // the projectile carries the hit
      if (overlaps(attackBox(attacker), bodyBox(defender))) {
        attacker.attackHit = true;
        defender.lastHitstun = move.hitstun;
        defender.lastBlockstun = move.blockstun;
        events |= applyHit(attacker, defender, move, false);
      }
    }
    return events;
  }

  function stepProjectiles(dt) {
    let events = 0;
    for (const p of state.projectiles) {
      p.x += p.vx * dt;
      p.life += 1;
      const foe = p.owner === state.fighters[0] ? state.fighters[1] : state.fighters[0];
      if (foe.state !== 'ko' && overlaps({ x: p.x - p.w / 2, y: p.y - p.h / 2, w: p.w, h: p.h }, bodyBox(foe))) {
        p.life = 9999;
        foe.lastHitstun = p.owner.def.moves.special.hitstun;
        foe.lastBlockstun = p.owner.def.moves.special.blockstun;
        events |= applyHit(p.owner, foe, p.owner.def.moves.special, true);
        sparks(p.x, p.y, p.owner.def.accent, 14, 420);
      }
      if (p.kind === 'quake' && Math.floor(p.life) % 4 === 0) dust(p.x, FIELD.groundY, 1);
    }
    state.projectiles = state.projectiles.filter((p) => p.life < 120 && p.x > -80 && p.x < FIELD.width + 80);
    return events;
  }

  function stepPhysics(f, dt) {
    if (!f.grounded) {
      f.vy += GRAVITY * dt;
      f.y += f.vy * dt;
      if (f.y >= FIELD.groundY) {
        f.y = FIELD.groundY;
        f.vy = 0;
        f.grounded = true;
        f.squash = 5;
        if (f.state === 'jump') {
          f.state = 'idle';
          f.stateTime = 0;
          dust(f.x, f.y, 6);
          return EVENT_LAND;
        }
      }
    }
    if (f.grounded && f.state !== 'attack') f.x += f.vx * dt;
    else if (!f.grounded) f.x += f.vx * dt * 0.6;
    const half = f.def.width / 2;
    f.x = Math.max(half + 8, Math.min(FIELD.width - half - 8, f.x));
    return 0;
  }

  function separateFighters() {
    const [a, b] = state.fighters;
    const minGap = (a.def.width + b.def.width) / 2 + 4;
    const gap = b.x - a.x;
    if (Math.abs(gap) < minGap && a.y > FIELD.groundY - a.def.height && b.y > FIELD.groundY - b.def.height) {
      const push = (minGap - Math.abs(gap)) / 2;
      const dir = gap >= 0 ? 1 : -1;
      a.x -= dir * push * PUSH * 0.5;
      b.x += dir * push * PUSH * 0.5;
    }
  }

  function stepParticles(dt) {
    for (const p of state.particles) {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'spark') p.vy += 900 * dt;
    }
    state.particles = state.particles.filter((p) => p.life < p.maxLife);
    emberClock += dt;
    if (emberClock > 0.35) {
      emberClock = 0;
      if (state.embers.length < 26) spawnEmber();
    }
    for (const e of state.embers) {
      e.life += dt;
      e.x += e.vx * dt + Math.sin(state.time * 1.3 + e.y * 0.02) * 8 * dt;
      e.y += e.vy * dt;
    }
    state.embers = state.embers.filter((e) => e.life < e.maxLife && e.y > -20);
    if (state.shake > 0) state.shake = Math.max(0, state.shake - 0.6);
  }

  function endRound(winnerIndex, reason) {
    const loserIndex = 1 - winnerIndex;
    state.winner = winnerIndex;
    state.loser = loserIndex;
    state.phase = 'roundEnd';
    state.banner = reason === 'time' ? 'TIME UP!' : 'K.O.!';
    state.bannerTime = 0;
    const winner = state.fighters[winnerIndex];
    const loser = state.fighters[loserIndex];
    winner.roundsWon += 1;
    winner.state = 'win';
    winner.stateTime = 0;
    winner.vx = 0;
    loser.state = 'ko';
    loser.stateTime = 0;
    loser.vx = 0;
    state.projectiles = [];
    return EVENT_KO;
  }

  function step(inputs, dt) {
    state.time += dt;
    if (state.banner) state.bannerTime += dt;
    stepParticles(dt);

    if (state.phase === 'title' || state.phase === 'matchEnd') {
      // Idle drift behind the screens: fighters breathe, embers rise.
      return 0;
    }
    if (state.phase === 'intro') {
      if (state.bannerTime > 0.9 && state.banner === `ROUND ${state.round}`) {
        state.banner = 'FIGHT!';
        state.bannerTime = 0;
      } else if (state.banner === 'FIGHT!' && state.bannerTime > 0.55) {
        state.banner = null;
        state.phase = 'fight';
        return EVENT_ROUND;
      }
      return 0;
    }
    if (state.phase === 'roundEnd') {
      state.fighters[0].stateTime += 1;
      state.fighters[1].stateTime += 1;
      if (state.bannerTime > 2.4) {
        if (state.fighters[state.winner].roundsWon >= ROUNDS_TO_WIN) {
          state.phase = 'matchEnd';
          state.banner = `${state.fighters[state.winner].def.name} WINS!`;
          state.bannerTime = 0;
          return EVENT_ROUND;
        }
        state.round += 1;
        startRound();
        return EVENT_ROUND;
      }
      return 0;
    }

    // Fight phase.
    if (state.hitstop > 0) {
      state.hitstop -= 1;
      return 0;
    }
    state.timerFrames += 1;
    state.timer = Math.max(0, ROUND_TIME - Math.floor(state.timerFrames / 60));

    let events = 0;
    const [a, b] = state.fighters;
    events |= stepFighter(a, b, inputs[0], dt);
    events |= stepFighter(b, a, inputs[1], dt);
    events |= resolveAttacks();
    events |= stepProjectiles(dt);
    events |= stepPhysics(a, dt);
    events |= stepPhysics(b, dt);
    separateFighters();

    if (a.health <= 0 || b.health <= 0) {
      events |= endRound(a.health <= 0 ? 1 : 0, 'ko');
    } else if (state.timer <= 0) {
      if (a.health === b.health) {
        // A drawn round replays: restore health and start again.
        a.health = 100;
        b.health = 100;
        state.round += 1;
        startRound();
        events |= EVENT_ROUND;
      } else {
        events |= endRound(a.health > b.health ? 0 : 1, 'time');
      }
    }
    return events;
  }

  return {
    state,
    reset,
    startMatch,
    startRound,
    step,
    faceEachOther,
  };
}
