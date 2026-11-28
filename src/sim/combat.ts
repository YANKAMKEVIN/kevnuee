import { rnd } from '../core/rng';
import { ENEMIES, ENEMY_INDEX } from '../data/enemies';
import { stageDef } from '../data/stages';
import { newPickup } from './pool';
import { spawnEnemyAt } from './spawn';
import type { Enemy, PickupKind, World } from './state';

export function dropPickup(w: World, kind: PickupKind, x: number, y: number, value: number): void {
  const p = newPickup(w);
  p.kind = kind;
  p.x = x;
  p.y = y;
  p.value = value;
}

/** Inflige des dégâts à un ennemi ; renvoie vrai s'il meurt. */
export function damageEnemy(w: World, e: Enemy, dmg: number, slot: number, dirX: number, dirY: number, knock: number): boolean {
  if (!e.alive) return false;
  const amount = Math.max(1, Math.round(dmg));
  e.hp -= amount;
  e.flash = 0.12;
  if (knock > 0 && e.knock > 0) {
    const k = 140 * knock * e.knock;
    e.kx += dirX * k;
    e.ky += dirY * k;
  }
  const weapon = w.player.weapons[slot];
  if (weapon) weapon.damage += Math.min(amount, Math.max(0, e.hp + amount));
  if (w.events.length < 400) w.events.push({ k: 'hit', x: e.x, y: e.y - e.r, dmg: amount, crit: amount >= 100 });
  if (e.hp <= 0) {
    killEnemy(w, e);
    if (weapon) weapon.kills++;
    return true;
  }
  return false;
}

export function killEnemy(w: World, e: Enemy): void {
  e.alive = false;
  w.kills++;
  const def = ENEMIES[e.type];
  if (!def) return;
  w.events.push({ k: 'kill', x: e.x, y: e.y, type: e.type });
  const luck = w.player.stats.luck;
  if (def.boss) {
    w.bossesKilled.push(def.id);
    w.bossAlive = '';
    w.events.push({ k: 'bossDown', id: def.id });
    if (def.id === 'mere') {
      w.phase = 'victory';
      return;
    }
    dropPickup(w, 'chest', e.x, e.y, 3);
    for (let i = 0; i < 12; i++) dropPickup(w, 'gold', e.x + (rnd(w.rng) - 0.5) * 120, e.y + (rnd(w.rng) - 0.5) * 120, 10);
    return;
  }
  if (def.elite) {
    dropPickup(w, 'chest', e.x, e.y, 1);
    return;
  }
  dropPickup(w, 'xp', e.x, e.y, e.xp);
  const r = rnd(w.rng);
  if (r < 0.012 * luck) dropPickup(w, 'gold', e.x, e.y, 1 + Math.floor(rnd(w.rng) * 4));
  else if (r < 0.012 * luck + 0.0035 * luck) dropPickup(w, 'food', e.x, e.y, 30);
  else if (r < 0.012 * luck + 0.0045 * luck) dropPickup(w, 'magnet', e.x, e.y, 0);
  else if (r < 0.012 * luck + 0.0055 * luck) dropPickup(w, 'bomb', e.x, e.y, 0);
  if (def.behavior === 'split') {
    const gnat = ENEMY_INDEX.get('moucheron') ?? 0;
    for (let i = 0; i < 2; i++) spawnEnemyAt(w, gnat, e.x + (i ? 10 : -10), e.y + (rnd(w.rng) - 0.5) * 10);
  }
}

/** Multiplicateur de PV des ennemis : terre, malédiction et minute écoulée. */
export function hpScale(w: World): number {
  const st = stageDef(w.stage);
  const minute = w.time / 60;
  return st.hpMul * w.player.stats.curse * (1 + minute * 0.13 + Math.max(0, minute - 7) * 0.24);
}
