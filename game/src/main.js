// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between four screens: title, play, paused
// and match over. Mouse clicks start the match and rematch; Enter does the same.
//
// ?seed=N fixes the random pattern. ?shot=title|fight|ko (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot. window.__game exposes the live state
// for automated play-testing.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BLOCK, EVENT_HIT, EVENT_JUMP, EVENT_KO, EVENT_LAND, EVENT_ROUND, EVENT_SPECIAL } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, SCHEMES, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const world = createWorld(random);
const renderer = createRenderer(canvas);
const audio = createAudio();

window.__game = {
  world,
  get screen() {
    return screen;
  },
  get seed() {
    return seed;
  },
};

let screen = SCREEN_TITLE;

function runShot(name) {
  const scene = stageShot(name, world, random);
  screen = scene.screen;
  let painted = 0;
  function paint() {
    renderer.draw(world.state, screen, world.state.time);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startMatch() {
    audio.unlock();
    audio.startMusic();
    world.startMatch();
    screen = SCREEN_PLAY;
    announce('Round 1. Kestrel versus Bram. Fight!');
  }

  function endMatch() {
    const winner = world.state.fighters[world.state.winner];
    screen = SCREEN_OVER;
    audio.roundWin();
    announce(`${winner.def.name} wins the match.`);
  }

  function readPlayerInput(index, pressed) {
    return {
      direction: input.direction(index),
      block: input.blocking(index),
      jump: pressed.includes(SCHEMES[index].jump),
      light: pressed.includes(SCHEMES[index].light),
      heavy: pressed.includes(SCHEMES[index].heavy),
      special: pressed.includes(SCHEMES[index].special),
    };
  }

  function playSounds(events) {
    if (events & EVENT_HIT) audio.light();
    if (events & EVENT_BLOCK) audio.block();
    if (events & EVENT_SPECIAL) audio.special();
    if (events & EVENT_JUMP) audio.jump();
    if (events & EVENT_LAND) audio.land();
    if (events & EVENT_KO) audio.ko();
    if (events & EVENT_ROUND) audio.bell();
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE) startMatch();
      else if (screen === SCREEN_OVER) startMatch();
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
    if (actions & ACTION_RESTART && (screen === SCREEN_OVER || screen === SCREEN_PAUSED)) startMatch();
    const click = input.takeClick();
    if (click) {
      audio.unlock();
      if (screen === SCREEN_TITLE) startMatch();
      else if (screen === SCREEN_OVER && click.y > 360 && click.y < 440) startMatch();
    }
  }

  function step() {
    const pressed = input.takePressed();
    const inputs = [readPlayerInput(0, pressed), readPlayerInput(1, pressed)];
    const events = world.step(inputs, STEP);
    playSounds(events);
    if (events & EVENT_HIT) {
      const [a, b] = world.state.fighters;
      announce(`Hit. Kestrel ${a.health}, Bram ${b.health}.`);
    }
    if (world.state.phase === 'matchEnd' && screen !== SCREEN_OVER) endMatch();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE) {
      // The title drifts: embers rise and lanterns sway behind the fighters.
      world.step([{ direction: 0, block: false, jump: false, light: false, heavy: false, special: false }, { direction: 0, block: false, jump: false, light: false, heavy: false, special: false }], STEP);
    } else if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, world.state.time);
  }

  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
