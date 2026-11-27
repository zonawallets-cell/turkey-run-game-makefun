// Screenshot scenes behind ?shot=title|play|kitchen|caught. Each one plays the
// real rules forward from a fresh world for a fixed stretch, steered by a
// simple autopilot, so the frame is what a short game really looks like and
// the same seed always gives the same frame.
import { STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

// Look at the nearest threat and decide: jump it, duck under it, or run on.
// The jump's arc stays above an obstacle's top for about a second, so the
// bird jumps when the obstacle's front is 25-180 px ahead of its beak: any
// later and it lands on the obstacle, any earlier and it lands short of it.
// A jump also lifts the bird's feet above a thrown knife, so when an
// obstacle and a knife arrive together, the jump covers both — but only if
// the knife arrives while the bird is high (0.3-0.7 s into the jump) rather
// than as it takes off or lands. A knife 250-450 px out arrives exactly in
// that landing window, so then the bird ducks and jumps after it passes.
function autopilot(world, horizon) {
  const t = world.turkey;
  const ob = world.nearestObstacle();
  const knife = world.nearestKnife();
  if (ob) {
    const gap = ob.dist - 56;
    const knifeLanding = knife && knife.dist >= 250 && knife.dist <= 450;
    if (gap >= 25 && gap <= 180 && t.grounded && !knifeLanding) {
      return { jump: true, duck: false };
    }
    if (gap >= 25 && gap <= 60 && t.grounded) return { jump: true, duck: false };
  }
  if (knife && knife.dist < 320 && t.grounded) return { jump: false, duck: true };
  return { jump: false, duck: false };
}

// Step the world forward with the autopilot until `stop` says enough, or the
// run ends. `horizon` is unused here (the pilot reads the world directly);
// it stays as a knob for a weaker pilot.
function simulate(world, seconds, horizon, stop) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const input = autopilot(world, horizon);
    const events = world.step(STEP, input);
    if (events & 4) break; // EVENT_OVER
    if (stop && stop(world)) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show. Any unknown name stages the title.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    simulate(world, 24, 0.7);
    return { screen: SCREEN_PLAY, best: world.score };
  }
  if (name === 'kitchen') {
    simulate(world, 600, 0.7, (w) => w.meters >= 700);
    return { screen: SCREEN_PLAY, best: world.score };
  }
  if (name === 'caught') {
    // A hurried pilot: it jumps late and never ducks, so the farmer catches it.
    const weak = { jump: false, duck: false };
    const steps = Math.floor(600 / STEP);
    for (let i = 0; i < steps; i += 1) {
      const threat = world.nearestThreat();
      const input = threat && threat.jump && threat.dist < 60 && world.turkey.grounded
        ? { jump: true, duck: false } : weak;
      const events = world.step(STEP, input);
      if (events & 4) break;
    }
    return { screen: SCREEN_OVER, best: world.score };
  }
  simulate(world, 4, 0.7);
  return { screen: SCREEN_TITLE, best: 0 };
}
