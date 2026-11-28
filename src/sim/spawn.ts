import { rnd } from '../core/rng';
import { TAU } from '../core/math';
import { ENEMIES } from '../data/enemies';
import { stageDef } from '../data/stages';
import { hpScale } from './combat';
import { newEnemy } from './pool';
import type { Enemy, World } from './state';

export function spawnEnemyAt(w: World, type: number, x: number, y: number): Enemy {
  const def = ENEMIES[type];
  if (!def) throw new Error(`type d'ennemi invalide : ${type}`);
  const e = newEnemy(w);
  e.type = type;
  e.x = x;
  e.y = y;
  const st = stageDef(w.stage);
  const scale = def.boss ? st.hpMul * w.player.stats.curse : hpScale(w);
  e.maxHp = Math.round(def.hp * scale);
  e.hp = e.maxHp;
  e.speed = def.speed * (1 + Math.min(0.25, w.time / 3600));
  e.dmg = def.dmg * (1 + w.time / 1200);
  e.r = def.radius;
  e.xp = def.xp;
  e.knock = def.knock;
  e.elite = !!def.elite;
  e.boss = !!def.boss;
  e.t = rnd(w.rng) * 2;
  return e;
}

/** Point juste hors de l'écran, biaisé vers la direction du joueur. */
export function edgePoint(w: World): [number, number] {
  const p = w.player;
  const a = rnd(w.rng) * TAU;
  const bias = p.moving ? 0.35 : 0;
  const dx = Math.cos(a) * (1 - bias) + p.fx * bias;
  const dy = Math.sin(a) * (1 - bias) + p.fy * bias;
  const l = Math.hypot(dx, dy) || 1;
  const R = Math.hypot(w.view.hw, w.view.hh) + 40;
  return [p.x + (dx / l) * R, p.y + (dy / l) * R];
}

export function spawnAtEdge(w: World, type: number): Enemy {
  const [x, y] = edgePoint(w);
  return spawnEnemyAt(w, type, x, y);
}
