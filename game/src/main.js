// Turkey Run — the game loop. ?seed=N fixes the farm layout.
// ?shot=title|play|kitchen|caught (with &seed=N) stages that scene instead
// of running the loop, paints it twice and sets window.__shotReady for a
// screenshot. Otherwise the game runs on requestAnimationFrame.
import { VIEW, STEP } from './config.js';
import { World, EVENT_HIT, EVENT_PICKUP, EVENT_OVER } from './world.js';
import { render, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './render.js';
import { createInput } from './input.js';
import { sfx } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shot = params.get('shot');

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const world = new World(seed);
let screen = SCREEN_TITLE;
let best = 0;
try {
  best = Number(window.localStorage.getItem('turkey-run-best') || '0') || 0;
} catch {
  best = 0;
}
let paused = false;
let acc = 0;
let last = performance.now();

function announce(text) {
  if (status) status.textContent = text;
}

function startRun() {
  world.reset();
  screen = SCREEN_PLAY;
  paused = false;
  announce('Running! Jump the fences, duck the knives.');
}

function endRun() {
  if (world.score > best) {
    best = world.score;
    try {
      window.localStorage.setItem('turkey-run-best', String(best));
    } catch {
      // A private window is fine; the best score is garnish.
    }
  }
  screen = SCREEN_OVER;
  if (world.over === 'escaped') {
    sfx.escaped();
    announce(`Escaped! Score ${world.score}.`);
  } else {
    sfx.caught();
    announce(`Caught! Score ${world.score}. Press R to run again.`);
  }
}

const input = createInput(canvas, (action) => {
  if (action === 'jump') {
    if (screen === SCREEN_TITLE) startRun();
    else if (screen === SCREEN_OVER) startRun();
  } else if (action === 'enter') {
    if (screen !== SCREEN_PLAY) startRun();
  } else if (action === 'restart') {
    if (screen !== SCREEN_TITLE) startRun();
  } else if (action === 'pause') {
    if (screen === SCREEN_PLAY) {
      paused = !paused;
      announce(paused ? 'Paused.' : 'Running!');
    }
  } else if (action === 'mute') {
    const m = sfx.toggleMute();
    announce(m ? 'Muted.' : 'Sound on.');
  }
});

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (screen !== SCREEN_PLAY || paused) {
    render(ctx, world, screen, best);
    return;
  }
  acc += dt;
  while (acc >= STEP) {
    acc -= STEP;
    const jump = input.takeJump();
    const events = world.step(STEP, { jump, duck: input.keys.duck });
    if (events & 8) sfx.jump();
    if (events & EVENT_PICKUP) sfx.pickup();
    if (events & EVENT_HIT) sfx.hit();
    if (events & EVENT_OVER) {
      endRun();
      break;
    }
  }
  render(ctx, world, screen, best);
}

if (shot) {
  // Screenshot mode: stage the scene synchronously, paint it, and signal.
  const staged = stageShot(shot, world);
  screen = staged.screen;
  best = staged.best;
  render(ctx, world, screen, best);
  render(ctx, world, screen, best);
  window.__shotReady = true;
} else {
  render(ctx, world, screen, best);
  requestAnimationFrame(frame);
}
