// Turkey Run — the world: scrolling farmyard, garden and kitchen, the farmer
// on the turkey's tail, obstacles, thrown knives, pickups and particles.
// Everything is simulated in world coordinates (x grows to the right); the
// turkey sits at a fixed screen x and the world scrolls past it.
import {
  VIEW, GROUND_Y, GOAL_M, PX_PER_M, TURKEY_X, GRAVITY, JUMP_V,
  BASE_SPEED, MAX_SPEED, SPEED_PER_100M, LIVES, STAGES, OBSTACLES,
  STAGE_TABLE, PICKUPS, KNIFE,
} from './config.js';
import { mulberry32, pickWeighted, range } from './rng.js';

export const EVENT_HIT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_OVER = 4;

export function stageIndex(meters) {
  let idx = 0;
  for (let i = 0; i < STAGES.length; i += 1) {
    if (meters >= STAGES[i].from) idx = i;
  }
  return idx;
}

const TURKEY_W = 56;
const TURKEY_H = 56;
const TURKEY_DUCK_H = 24;

export class World {
  constructor(seed) {
    this.seed = seed;
    this.reset();
  }

  reset() {
    this.rng = mulberry32(this.seed);
    this.worldX = 0;
    this.score = 0;
    this.lives = LIVES;
    this.speed = BASE_SPEED;
    this.slowUntil = 0;
    this.turkey = { y: GROUND_Y, vy: 0, grounded: true, duck: false, invuln: 0, stun: 0 };
    this.gap = 170; // farmer trails the turkey by this many px (visible on screen)
    this.obstacles = [];
    this.knives = [];
    this.pickups = [];
    this.particles = [];
    this.nextSpawnX = 1000;
    this.throwIn = 7;
    this.throwWarn = false;
    this.over = null;
    this.time = 0;
    this.dustIn = 0;
  }

  get meters() { return this.worldX / PX_PER_M; }
  get stage() { return stageIndex(this.meters); }

  spawnObstacle(x) {
    const table = STAGE_TABLE[this.stage];
    const kind = pickWeighted(this.rng, table.kinds, table.weights);
    const def = OBSTACLES[kind];
    this.obstacles.push({ kind, x, w: def.w, h: def.h, hit: false, splashed: false });
    // A snack above or just past the obstacle, worth the jump.
    const roll = this.rng();
    if (roll < 0.45) {
      const pk = this.rng() < 0.75 ? 'corn' : 'pie';
      this.pickups.push({ kind: pk, x: x + def.w / 2 - 15, y: GROUND_Y - 132, taken: false });
    } else if (roll < 0.6) {
      this.pickups.push({ kind: 'corn', x: x + def.w + 90, y: GROUND_Y - 46, taken: false });
    }
    if (this.stage === 2 && this.rng() < 0.12) {
      this.pickups.push({ kind: 'gravy', x: x + def.w + 160, y: GROUND_Y - 150, taken: false });
    }
  }

  throwKnife() {
    const farmerX = this.worldX - this.gap;
    this.knives.push({ x: farmerX + 50, y: KNIFE.y, vx: this.speed + KNIFE.speed, vy: -60 });
  }

  addParticles(x, y, n, color, spread = 60, up = 60) {
    for (let i = 0; i < n; i += 1) {
      this.particles.push({
        x: x + (this.rng() - 0.5) * 20, y: y + (this.rng() - 0.5) * 10,
        vx: -this.speed * 0.4 + (this.rng() - 0.5) * spread,
        vy: -this.rng() * up, life: 0.5 + this.rng() * 0.4, max: 0.9,
        color, size: 3 + this.rng() * 5,
      });
    }
  }

  // The nearest thing ahead the turkey must react to (for the autopilot).
  // A knife flies in from behind the turkey (the farmer throws it), so its
  // distance is negative until it reaches the bird: a knife counts as a
  // threat from the moment it is thrown until it has flown past.
  nearestThreat() {
    let best = null;
    for (const ob of this.obstacles) {
      if (ob.x + ob.w < this.worldX - 10) continue;
      const dist = ob.x - this.worldX;
      if (best === null || dist < best.dist) best = { kind: ob.kind, dist, jump: true, top: GROUND_Y - ob.h };
    }
    for (const k of this.knives) {
      const dist = k.x - this.worldX;
      if (dist < -200 || dist > 120) continue;
      if (best === null || dist < best.dist) best = { kind: 'knife', dist, jump: false, top: k.y };
    }
    return best;
  }

  nearestObstacle() {
    let best = null;
    for (const ob of this.obstacles) {
      if (ob.x + ob.w < this.worldX - 10) continue;
      const dist = ob.x - this.worldX;
      if (best === null || dist < best.dist) best = { kind: ob.kind, dist, jump: true, top: GROUND_Y - ob.h };
    }
    return best;
  }

  nearestKnife() {
    let best = null;
    for (const k of this.knives) {
      const dist = k.x - this.worldX;
      if (dist < -200 || dist > 120) continue;
      if (best === null || dist < best.dist) best = { kind: 'knife', dist, jump: false, top: k.y };
    }
    return best;
  }

  step(dt, input) {
    let events = 0;
    if (this.over) {
      this.updateParticles(dt);
      return EVENT_OVER;
    }
    this.time += dt;
    const t = this.turkey;

    // Speed grows with distance; a splash or a stumble slows the bird.
    let target = Math.min(MAX_SPEED, BASE_SPEED + SPEED_PER_100M * (this.meters / 100));
    if (this.time < this.slowUntil) target *= 0.55;
    if (t.stun > 0) target *= 0.45;
    this.speed = target;
    this.worldX += this.speed * dt;

    // The turkey.
    if (input.jump && t.grounded && t.stun <= 0) {
      t.vy = -JUMP_V;
      t.grounded = false;
      events |= 8; // jumped (render/sound cue; not a scored event)
    }
    t.duck = !!input.duck && t.grounded;
    t.vy += GRAVITY * dt;
    t.y += t.vy * dt;
    if (t.y >= GROUND_Y) {
      t.y = GROUND_Y;
      t.vy = 0;
      t.grounded = true;
    }
    if (t.invuln > 0) t.invuln -= dt;
    if (t.stun > 0) t.stun -= dt;

    // The farmer: he gains on every stumble, and slowly closes when the
    // turkey runs clean — the chase never lets up.
    if (t.stun <= 0 && this.time >= this.slowUntil) this.gap = Math.min(220, this.gap + 22 * dt);
    if (this.gap <= 0) {
      this.over = 'caught';
      return EVENT_OVER;
    }

    // Spawn the road ahead.
    while (this.nextSpawnX < this.worldX + VIEW.width + 500) {
      this.spawnObstacle(this.nextSpawnX);
      this.nextSpawnX += range(this.rng, 300, 520) + this.speed * 0.35;
    }

    // The farmer throws carving knives once the garden is behind us. He
    // telegraphs a throw: arm up half a second before the knife leaves his
    // hand, so the throw is fair to dodge.
    this.throwIn -= dt;
    this.throwWarn = this.throwIn < 0.5 && this.stage >= 1;
    if (this.throwIn <= 0) {
      if (this.stage === 2) {
        this.throwKnife();
        this.throwIn = range(this.rng, 6, 9);
      } else if (this.stage === 1) {
        this.throwKnife();
        this.throwIn = range(this.rng, 8, 12);
      } else {
        this.throwIn = 4;
      }
    }

    // Obstacles: collisions, splashes, and the farmer closing in.
    const th = t.duck ? TURKEY_DUCK_H : TURKEY_H;
    const tTop = t.y - th;
    for (const ob of this.obstacles) {
      if (ob.x + ob.w < this.worldX - 120) continue;
      if (ob.x > this.worldX + VIEW.width + 200) continue;
      const overlapX = ob.x < this.worldX + TURKEY_W && ob.x + ob.w > this.worldX;
      const overlapY = GROUND_Y - ob.h < t.y && GROUND_Y > tTop;
      if (!overlapX || !overlapY) continue;
      if (ob.kind === 'puddle') {
        if (!ob.splashed && t.grounded) {
          ob.splashed = true;
          this.slowUntil = this.time + 0.6;
          this.gap = Math.max(0, this.gap - 40);
          this.addParticles(this.worldX + 28, GROUND_Y, 12, '#7fb2d9', 120, 140);
        }
        continue;
      }
      if (t.invuln > 0 || ob.hit) continue;
      ob.hit = true;
      this.lives -= 1;
      t.invuln = 1.2;
      t.stun = 0.45;
      this.gap = Math.max(0, this.gap - 90);
      this.addParticles(this.worldX + 28, tTop + 20, 16, '#c0392b', 160, 160);
      events |= EVENT_HIT;
      if (this.lives <= 0) {
        this.over = 'caught';
        return events | EVENT_OVER;
      }
    }

    // Thrown knives fly at chest height: duck under them.
    for (const k of this.knives) {
      k.x += k.vx * dt;
      k.vy += 300 * dt;
      k.y += k.vy * dt;
      if (k.x < this.worldX - 200 || k.y > GROUND_Y) continue;
      const hitX = k.x + KNIFE.w > this.worldX && k.x < this.worldX + TURKEY_W;
      const hitY = k.y + KNIFE.h > tTop && k.y < t.y;
      if (hitX && hitY && t.invuln <= 0) {
        this.lives -= 1;
        t.invuln = 1.2;
        t.stun = 0.45;
        this.gap = Math.max(0, this.gap - 90);
        this.addParticles(this.worldX + 28, tTop + 20, 16, '#c0392b', 160, 160);
        events |= EVENT_HIT;
        k.y = GROUND_Y + 100; // spent
        if (this.lives <= 0) {
          this.over = 'caught';
          return events | EVENT_OVER;
        }
      }
    }

    // Pickups.
    for (const p of this.pickups) {
      if (p.taken) continue;
      const def = PICKUPS[p.kind];
      const hitX = p.x + def.w > this.worldX && p.x < this.worldX + TURKEY_W;
      const hitY = p.y + def.h > tTop && p.y < t.y;
      if (hitX && hitY) {
        p.taken = true;
        this.score += def.score;
        this.addParticles(p.x + 15, p.y + 10, 8, '#ffd94d', 80, 100);
        events |= EVENT_PICKUP;
      }
    }

    // Dust while running, steam off ovens.
    this.dustIn -= dt;
    if (t.grounded && this.dustIn <= 0) {
      this.dustIn = 0.08;
      this.particles.push({
        x: this.worldX + 8, y: GROUND_Y - 2, vx: -this.speed * 0.3,
        vy: -20 - this.rng() * 30, life: 0.4, max: 0.4, color: '#d8c49a', size: 4,
      });
    }
    for (const ob of this.obstacles) {
      if (ob.kind !== 'oven') continue;
      if (ob.x < this.worldX - 100 || ob.x > this.worldX + VIEW.width) continue;
      if (this.rng() < 0.12) {
        this.particles.push({
          x: ob.x + 20 + this.rng() * 50, y: GROUND_Y - ob.h,
          vx: -10, vy: -50 - this.rng() * 40, life: 0.9, max: 0.9,
          color: 'rgba(255,255,255,0.55)', size: 7,
        });
      }
    }
    this.updateParticles(dt);

    // The woods: 1000 m and the turkey is free.
    if (this.meters >= GOAL_M) {
      this.over = 'escaped';
      return events | EVENT_OVER;
    }

    // Prune what scrolled past.
    this.obstacles = this.obstacles.filter((o) => o.x + o.w > this.worldX - 200);
    this.knives = this.knives.filter((k) => k.x > this.worldX - 200 && k.y <= GROUND_Y);
    this.pickups = this.pickups.filter((p) => !p.taken && p.x > this.worldX - 200);
    return events;
  }

  updateParticles(dt) {
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy -= 12 * dt;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }
}
