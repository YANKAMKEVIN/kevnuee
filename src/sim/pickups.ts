import { stageDef } from '../data/stages';
import { damageEnemy } from './combat';
import { xpForLevel } from './stats';
import type { World } from './state';

export const MAX_GEMS = 320;

export function gainXp(w: World, amount: number): void {
  const p = w.player;
  p.xp += amount * p.stats.growth;
  while (p.xp >= p.xpNext) {
    p.xp -= p.xpNext;
    p.level++;
    p.xpNext = xpForLevel(p.level);
    w.pendingLevels++;
  }
}

export function updatePickups(w: World, dt: number): void {
  const p = w.player;
  const mag = p.stats.magnet;
  let gems = 0;
  for (const g of w.pickups) {
    if (!g.alive) continue;
    if (g.kind === 'xp') gems++;
    const dx = p.x - g.x;
    const dy = p.y - g.y;
    const d2 = dx * dx + dy * dy;
    if (!g.pulled && d2 < mag * mag) g.pulled = true;
    if (g.pulled) {
      const d = Math.sqrt(d2) || 1;
      const sp = 520 + Math.max(0, 300 - d) * 2;
      g.x += (dx / d) * sp * dt;
      g.y += (dy / d) * sp * dt;
    }
    if (d2 < 22 * 22) {
      g.alive = false;
      collect(w, g.kind, g.value);
    }
  }
  if (gems > MAX_GEMS) mergeGems(w);
}

/** Fusionne les gemmes lointaines dans une seule pour garder un nombre d'objets raisonnable. */
function mergeGems(w: World): void {
  const p = w.player;
  let sink: (typeof w.pickups)[number] | undefined;
  let count = 0;
  for (const g of w.pickups) {
    if (!g.alive || g.kind !== 'xp' || g.pulled) continue;
    const far = Math.abs(g.x - p.x) > w.view.hw * 0.8 || Math.abs(g.y - p.y) > w.view.hh * 0.8;
    if (!far) continue;
    if (!sink) { sink = g; continue; }
    sink.value += g.value;
    g.alive = false;
    if (++count > 120) break;
  }
}

function collect(w: World, kind: string, value: number): void {
  const p = w.player;
  switch (kind) {
    case 'xp':
      gainXp(w, value);
      break;
    case 'gold':
      w.gold += value * p.stats.greed * stageDef(w.stage).goldMul;
      break;
    case 'food':
      p.hp = Math.min(p.stats.maxHp, p.hp + value);
      break;
    case 'magnet':
      for (const g of w.pickups) if (g.kind === 'xp') g.pulled = true;
      break;
    case 'bomb':
      for (const e of w.enemies) {
        if (e.alive && Math.abs(e.x - p.x) < w.view.hw && Math.abs(e.y - p.y) < w.view.hh) {
          damageEnemy(w, e, e.boss ? 300 : 9999, 0, 0, 0, 0);
        }
      }
      break;
    case 'chest':
      w.pendingChests += Math.max(1, value);
      break;
  }
  w.events.push({ k: 'pickup', kind: kind as 'xp', value });
}
