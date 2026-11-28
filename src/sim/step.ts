import { clamp, norm } from '../core/math';
import { RUN_LENGTH } from '../data/stages';
import { direct } from './director';
import { updateEnemies } from './enemies';
import { fireWeapons } from './fire';
import { Grid } from './grid';
import { updateHits } from './hits';
import { makeOffer, rollChest } from './levelup';
import { updatePickups } from './pickups';
import { compact } from './pool';
import type { World } from './state';

export const DT = 1 / 60;
export const PLAYER_SPEED = 150;

const grid = new Grid(64);

export interface Input {
  x: number;
  y: number;
}

function movePlayer(w: World, input: Input, dt: number): void {
  const p = w.player;
  const l = Math.hypot(input.x, input.y);
  const mag = clamp(l, 0, 1);
  if (mag > 0.08) {
    const [nx, ny] = norm(input.x, input.y);
    p.fx = nx;
    p.fy = ny;
    p.moving = true;
    const sp = PLAYER_SPEED * p.stats.speed * mag;
    p.x += nx * sp * dt;
    p.y += ny * sp * dt;
  } else {
    p.moving = false;
  }
  if (p.invuln > 0) p.invuln -= dt;
  if (p.stats.regen > 0) p.hp = Math.min(p.stats.maxHp, p.hp + p.stats.regen * dt);
}

/** Une étape fixe de simulation (1/60 s). Pure vis-à-vis du monde : aucun accès au DOM. */
export function step(w: World, input: Input): void {
  if (w.phase !== 'play') return;
  const dt = DT;
  w.tick++;
  w.time += dt;
  movePlayer(w, input, dt);
  direct(w, dt);
  grid.rebuild(w.enemies);
  fireWeapons(w, dt);
  updateHits(w, grid, dt);
  updateEnemies(w, grid, dt);
  updatePickups(w, dt);
  if (w.time > 300 && w.time - w.player.lastHurt >= 60) w.noHitMinute = true;
  compact(w);
  if (w.phase !== 'play') return;
  if (w.pendingChests > 0) {
    const value = Math.min(3, w.pendingChests);
    w.pendingChests -= value;
    w.chest = rollChest(w, value);
    w.phase = 'chest';
    w.events.push({ k: 'chest' });
  } else if (w.pendingLevels > 0) {
    w.offer = makeOffer(w);
    w.phase = 'levelup';
    w.events.push({ k: 'levelup' });
  }
}

/** Temps restant avant la Mère-Nuée. */
export function timeLeft(w: World): number {
  return Math.max(0, RUN_LENGTH - w.time);
}
