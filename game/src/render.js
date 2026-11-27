// Turkey Run — all canvas drawing: the scrolling farmyard, garden and
// kitchen, the turkey, the farmer on its tail, obstacles, pickups, the HUD
// and the title / end screens. Every shape is drawn; no image files.
import { VIEW, GROUND_Y, GOAL_M, PX_PER_M, TURKEY_X, STAGES } from './config.js';

const TURKEY_W = 56;
const TURKEY_H = 56;
const TURKEY_DUCK_H = 24;

function stageOf(world) {
  return STAGES[world.stage];
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, world) {
  const st = stageOf(world);
  const g = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  g.addColorStop(0, st.sky[0]);
  g.addColorStop(1, st.sky[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, GROUND_Y);
  // Sun, clear of the HUD boxes.
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(1150, 130, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,217,77,0.35)';
  ctx.beginPath();
  ctx.arc(1150, 130, 58, 0, Math.PI * 2);
  ctx.fill();
  // Clouds drift slowly with the world.
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 5; i += 1) {
    const cx = ((i * 397 - world.worldX * 0.12) % 1500 + 1500) % 1500 - 110;
    const cy = 60 + (i % 3) * 55;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 6, 44, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGround(ctx, world) {
  const st = stageOf(world);
  // Rolling hills, two parallax layers.
  ctx.fillStyle = st.hill;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= VIEW.width; x += 40) {
    const wx = world.worldX * 0.3 + x;
    ctx.lineTo(x, GROUND_Y - 46 - Math.sin(wx * 0.004) * 26);
  }
  ctx.lineTo(VIEW.width, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  // Ground and grass.
  ctx.fillStyle = st.ground;
  ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  ctx.fillStyle = st.grass;
  ctx.fillRect(0, GROUND_Y, VIEW.width, 14);
  // Fence posts scrolling past.
  ctx.fillStyle = '#8a5a2b';
  const start = Math.floor((world.worldX - TURKEY_X) / 190) * 190;
  for (let wx = start; wx < world.worldX + VIEW.width + 200; wx += 190) {
    const sx = TURKEY_X + (wx - world.worldX);
    ctx.fillRect(sx, GROUND_Y - 52, 10, 52);
    ctx.fillRect(sx - 4, GROUND_Y - 58, 18, 8);
  }
  // Stage signposts.
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  for (let i = 1; i < STAGES.length; i += 1) {
    const wx = STAGES[i].from * PX_PER_M;
    const sx = TURKEY_X + (wx - world.worldX);
    if (sx < -40 || sx > VIEW.width + 40) continue;
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(sx - 4, GROUND_Y - 110, 8, 110);
    ctx.fillStyle = '#f5e6c8';
    roundRect(ctx, sx - 70, GROUND_Y - 148, 140, 40, 6);
    ctx.fill();
    ctx.fillStyle = '#4a2f16';
    ctx.fillText(STAGES[i].name.toUpperCase(), sx, GROUND_Y - 121);
  }
}

function drawTurkey(ctx, world) {
  const t = world.turkey;
  if (t.invuln > 0 && Math.floor(world.time * 12) % 2 === 0) return; // blink
  const sx = TURKEY_X;
  const feetY = t.y;
  const duck = t.duck;
  const h = duck ? TURKEY_DUCK_H : TURKEY_H;
  const runPhase = world.time * 14;
  const legSwing = t.grounded && !duck ? Math.sin(runPhase) * 10 : 0;

  ctx.save();
  ctx.translate(sx + TURKEY_W / 2, feetY);
  if (duck) ctx.scale(1.3, 0.43);
  // Tail feathers.
  ctx.fillStyle = '#8a5a2b';
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.rotate(i * 0.35);
    ctx.beginPath();
    ctx.ellipse(-26, -h + 6, 9, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Legs.
  ctx.strokeStyle = '#e8912d';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -8);
  ctx.lineTo(-6 + legSwing, 0);
  ctx.moveTo(6, -8);
  ctx.lineTo(6 - legSwing, 0);
  ctx.stroke();
  // Body.
  ctx.fillStyle = '#7a4a21';
  ctx.beginPath();
  ctx.ellipse(0, -h / 2 - 4, 30, h / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing.
  ctx.fillStyle = '#5d3717';
  ctx.beginPath();
  ctx.ellipse(-4, -h / 2, 16, 11, -0.3, 0, Math.PI * 2);
  ctx.fill();
  // Head.
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.arc(20, -h + 2, 13, 0, Math.PI * 2);
  ctx.fill();
  // Beak + wattle.
  ctx.fillStyle = '#f39c12';
  ctx.beginPath();
  ctx.moveTo(30, -h + 2);
  ctx.lineTo(44, -h + 5);
  ctx.lineTo(30, -h + 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d63031';
  ctx.beginPath();
  ctx.arc(28, -h + 12, 5, 0, Math.PI * 2);
  ctx.fill();
  // Eye.
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(23, -h - 1, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(24, -h - 1, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFarmer(ctx, world) {
  const gap = world.gap;
  const sx = TURKEY_X - gap;
  if (sx < -120) return;
  const runPhase = world.time * 14 + 1;
  const bob = Math.abs(Math.sin(runPhase)) * 6;
  const feetY = GROUND_Y - bob;
  ctx.save();
  ctx.translate(sx, feetY);
  // Legs (overalls).
  ctx.strokeStyle = '#2c4a7c';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -34);
  ctx.lineTo(-6 + Math.sin(runPhase) * 12, 0);
  ctx.moveTo(6, -34);
  ctx.lineTo(6 - Math.sin(runPhase) * 12, 0);
  ctx.stroke();
  // Body: red shirt + blue overalls.
  ctx.fillStyle = '#c0392b';
  roundRect(ctx, -18, -78, 36, 46, 8);
  ctx.fill();
  ctx.fillStyle = '#2c4a7c';
  ctx.fillRect(-16, -52, 32, 20);
  // Arms pumping.
  ctx.strokeStyle = '#c0392b';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-16, -70);
  ctx.lineTo(-30, -58 + Math.sin(runPhase) * 8);
  ctx.moveTo(16, -70);
  ctx.lineTo(30, -58 - Math.sin(runPhase) * 8);
  ctx.stroke();
  // Head + straw hat.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(0, -88, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.ellipse(0, -96, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-12, -112, 24, 18);
  ctx.restore();
  // Telegraph: the farmer raises his arm just before he throws.
  if (world.throwWarn) {
    ctx.fillStyle = '#c0392b';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', sx + 40, feetY - 130);
  }
  // "He's close" warning.
  if (gap < 120 && !world.over) {
    ctx.fillStyle = '#c0392b';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText("HE'S RIGHT BEHIND YOU!", VIEW.width / 2, 120);
  }
}

function drawObstacle(ctx, world, ob) {
  const sx = TURKEY_X + (ob.x - world.worldX);
  const base = GROUND_Y;
  ctx.save();
  if (ob.kind === 'fence') {
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(sx, base - 72, 8, 72);
    ctx.fillRect(sx + 18, base - 72, 8, 72);
    ctx.fillRect(sx - 4, base - 66, 34, 8);
    ctx.fillRect(sx - 4, base - 38, 34, 8);
  } else if (ob.kind === 'haybale') {
    ctx.fillStyle = '#e3b505';
    roundRect(ctx, sx, base - 64, 72, 64, 10);
    ctx.fill();
    ctx.strokeStyle = '#b8912a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sx + 36, base - 32, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(sx + 36, base - 32, 12, 0, Math.PI * 2);
    ctx.stroke();
  } else if (ob.kind === 'puddle') {
    ctx.fillStyle = '#5aa9e6';
    ctx.beginPath();
    ctx.ellipse(sx + 60, base - 6, 60, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath();
    ctx.ellipse(sx + 40, base - 8, 22, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (ob.kind === 'scarecrow') {
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(sx + 21, base);
    ctx.lineTo(sx + 21, base - 98);
    ctx.moveTo(sx - 12, base - 78);
    ctx.lineTo(sx + 54, base - 78);
    ctx.stroke();
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.ellipse(sx + 21, base - 78, 30, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(sx + 9, base - 96, 24, 18);
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath();
    ctx.arc(sx + 21, base - 104, 10, 0, Math.PI * 2);
    ctx.fill();
  } else if (ob.kind === 'piecart') {
    ctx.fillStyle = '#7d5a38';
    ctx.fillRect(sx, base - 40, 84, 10);
    ctx.fillStyle = '#5d3717';
    ctx.beginPath();
    ctx.arc(sx + 18, base - 8, 12, 0, Math.PI * 2);
    ctx.arc(sx + 66, base - 8, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c97b2d';
    ctx.beginPath();
    ctx.arc(sx + 42, base - 52, 20, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#f5e6c8';
    ctx.fillRect(sx + 22, base - 52, 40, 6);
  } else if (ob.kind === 'oven') {
    // A hot oven, door glowing: jump it, don't hug it.
    ctx.fillStyle = '#3d3d3d';
    roundRect(ctx, sx, base - 112, 96, 112, 8);
    ctx.fill();
    ctx.fillStyle = '#ff7b2f';
    roundRect(ctx, sx + 12, base - 92, 72, 62, 6);
    ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(sx + 30, base - 62, 6, 0, Math.PI * 2);
    ctx.arc(sx + 66, base - 62, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#222';
    ctx.fillRect(sx + 12, base - 24, 72, 8);
    ctx.fillStyle = 'rgba(255,123,47,0.25)';
    ctx.beginPath();
    ctx.ellipse(sx + 48, base - 60, 60, 46, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPickup(ctx, world, p) {
  const sx = TURKEY_X + (p.x - world.worldX);
  const bob = Math.sin(world.time * 5 + p.x * 0.01) * 4;
  ctx.save();
  if (p.kind === 'corn') {
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.ellipse(sx + 15, p.y + 15 + bob, 9, 15, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4f8f3e';
    ctx.beginPath();
    ctx.moveTo(sx + 6, p.y + 26 + bob);
    ctx.lineTo(sx + 15, p.y + 34 + bob);
    ctx.lineTo(sx + 24, p.y + 26 + bob);
    ctx.closePath();
    ctx.fill();
  } else if (p.kind === 'pie') {
    ctx.fillStyle = '#c97b2d';
    ctx.beginPath();
    ctx.arc(sx + 17, p.y + 13 + bob, 15, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(sx + 2, p.y + 13 + bob, 30, 5);
  } else {
    ctx.fillStyle = '#f5f5f5';
    ctx.beginPath();
    ctx.ellipse(sx + 18, p.y + 18 + bob, 18, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b98a4e';
    ctx.beginPath();
    ctx.arc(sx + 30, p.y + 8 + bob, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawKnife(ctx, world, k) {
  const sx = TURKEY_X + (k.x - world.worldX);
  const angle = Math.atan2(k.vy, k.vx) * 0.6;
  ctx.save();
  ctx.translate(sx + 23, k.y + 6);
  ctx.rotate(angle);
  ctx.fillStyle = '#c0c8d0';
  ctx.beginPath();
  ctx.moveTo(-23, -4);
  ctx.lineTo(8, -6);
  ctx.lineTo(23, 0);
  ctx.lineTo(8, 6);
  ctx.lineTo(-23, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(-23, -5, 12, 10);
  ctx.restore();
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    const sx = TURKEY_X + (p.x - world.worldX);
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(sx, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function heart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -3, -6, -11, 0, -6);
  ctx.bezierCurveTo(6, -11, 9, -3, 0, 5);
  ctx.closePath();
  ctx.fillStyle = filled ? '#e74c3c' : 'rgba(0,0,0,0.25)';
  ctx.fill();
  ctx.restore();
}

function drawHUD(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, 12, 12, 660, 54, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`SCORE ${world.score}`, 28, 46);
  ctx.font = '20px sans-serif';
  ctx.fillText(`${Math.floor(world.meters)} m / ${GOAL_M} m`, 220, 46);
  // Distance bar: the turkey runs toward the woods.
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  roundRect(ctx, 400, 26, 130, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  roundRect(ctx, 400, 26, 130 * Math.min(1, world.meters / GOAL_M), 12, 6);
  ctx.fill();
  ctx.font = '18px sans-serif';
  ctx.fillText('🌲', 538, 42);
  // Lives.
  for (let i = 0; i < 3; i += 1) heart(ctx, 592 + i * 30, 40, 22, i < world.lives);
  // Stage + hint, right side: name on top, hint below, never overlapping.
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, VIEW.width - 320, 12, 308, 54, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(STAGES[world.stage].name.toUpperCase(), VIEW.width - 28, 34);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(world.over === null ? 'SPACE jump · ↓ duck' : '', VIEW.width - 28, 56);
  ctx.restore();
}

function drawTitle(ctx, world, best) {
  ctx.save();
  ctx.fillStyle = 'rgba(20,16,8,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 96px sans-serif';
  ctx.fillText('TURKEY RUN', VIEW.width / 2, 210);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('— Thanksgiving Escape —', VIEW.width / 2, 262);
  ctx.font = '22px sans-serif';
  ctx.fillStyle = '#ffe9c4';
  ctx.fillText('The farmer is coming. Run 1000 m to the woods — jump the fences,', VIEW.width / 2, 330);
  ctx.fillText('duck the carving knives, grab the corn. Three lives. No second dinner.', VIEW.width / 2, 362);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('SPACE / CLICK to jump  ·  ↓ to duck  ·  P pause  ·  M mute', VIEW.width / 2, 430);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('Press SPACE or click to run', VIEW.width / 2, 500);
  if (best > 0) {
    ctx.fillStyle = '#fff';
    ctx.font = '20px sans-serif';
    ctx.fillText(`Best score: ${best}`, VIEW.width / 2, 548);
  }
  ctx.restore();
}

function drawOver(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(20,16,8,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  if (world.over === 'escaped') {
    ctx.fillStyle = '#7be382';
    ctx.font = 'bold 84px sans-serif';
    ctx.fillText('ESCAPED!', VIEW.width / 2, 250);
    ctx.fillStyle = '#fff';
    ctx.font = '28px sans-serif';
    ctx.fillText('The turkey made the woods. Thanksgiving is cancelled — for this bird.', VIEW.width / 2, 310);
  } else {
    ctx.fillStyle = '#ff6b5e';
    ctx.font = 'bold 84px sans-serif';
    ctx.fillText('CAUGHT!', VIEW.width / 2, 250);
    ctx.fillStyle = '#fff';
    ctx.font = '28px sans-serif';
    ctx.fillText('The farmer has his bird. The oven was already warm.', VIEW.width / 2, 310);
  }
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`Score ${world.score}  ·  ${Math.floor(world.meters)} m`, VIEW.width / 2, 380);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('Press R or click to run again', VIEW.width / 2, 450);
  ctx.restore();
}

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export function render(ctx, world, screen, best) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawSky(ctx, world);
  drawGround(ctx, world);
  for (const ob of world.obstacles) {
    const sx = TURKEY_X + (ob.x - world.worldX);
    if (sx < -140 || sx > VIEW.width + 140) continue;
    drawObstacle(ctx, world, ob);
  }
  for (const p of world.pickups) {
    if (p.taken) continue;
    const sx = TURKEY_X + (p.x - world.worldX);
    if (sx < -60 || sx > VIEW.width + 60) continue;
    drawPickup(ctx, world, p);
  }
  for (const k of world.knives) {
    const sx = TURKEY_X + (k.x - world.worldX);
    if (sx < -80 || sx > VIEW.width + 80) continue;
    drawKnife(ctx, world, k);
  }
  drawParticles(ctx, world);
  drawFarmer(ctx, world);
  drawTurkey(ctx, world);
  if (screen === SCREEN_PLAY || screen === SCREEN_OVER) drawHUD(ctx, world);
  if (screen === SCREEN_TITLE) drawTitle(ctx, world, best);
  if (screen === SCREEN_OVER) drawOver(ctx, world);
}
