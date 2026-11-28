import { weaponDef, BASE_WEAPONS } from '../data/weapons';
import type { Choice, World } from '../sim/state';
import type { Input } from '../sim/step';

/** Pilote automatique : fuit la densité d'ennemis, ramasse gemmes et coffres. Sert aux tests et à la démo. */
export function autopilot(w: World): Input {
  const p = w.player;
  let rx = 0;
  let ry = 0;
  for (const e of w.enemies) {
    if (!e.alive) continue;
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const d2 = dx * dx + dy * dy;
    const reach = e.boss ? 300 : 115;
    if (d2 > reach * reach) continue;
    const d = Math.sqrt(d2) || 1;
    const wgt = (e.boss ? 3 : 1) * (1 / Math.max(d - e.r, 8)) ** 2 * 4000;
    rx += (dx / d) * wgt;
    ry += (dy / d) * wgt;
  }
  for (const s of w.shots) {
    const dx = p.x - s.x;
    const dy = p.y - s.y;
    const d2 = dx * dx + dy * dy;
    if (d2 > 140 * 140) continue;
    const d = Math.sqrt(d2) || 1;
    // S'écarter perpendiculairement à la trajectoire du tir.
    const sl = Math.hypot(s.vx, s.vy) || 1;
    const px = -s.vy / sl;
    const py = s.vx / sl;
    const side = dx * px + dy * py >= 0 ? 1 : -1;
    const wgt = (1 / Math.max(d, 10)) ** 2 * 5000;
    rx += px * side * wgt;
    ry += py * side * wgt;
  }
  const danger = Math.hypot(rx, ry);
  // Attraction : coffres, soins si blessé, gemmes proches.
  let best = Infinity;
  let tx = 0;
  let ty = 0;
  for (const g of w.pickups) {
    if (!g.alive) continue;
    const d = Math.hypot(g.x - p.x, g.y - p.y);
    let score = d;
    if (g.kind === 'chest') score = d * 0.25;
    else if (g.kind === 'food') score = p.hp < p.stats.maxHp * 0.6 ? d * 0.3 : d * 3;
    else if (g.kind === 'magnet' || g.kind === 'bomb') score = d * 0.5;
    else if (g.kind === 'xp' && d > 380) continue;
    if (score < best) { best = score; tx = g.x - p.x; ty = g.y - p.y; }
  }
  let ix = rx;
  let iy = ry;
  if (best < Infinity) {
    const l = Math.hypot(tx, ty) || 1;
    const pull = danger > 3 ? 0.3 : 1.2;
    ix += (tx / l) * pull;
    iy += (ty / l) * pull;
  }
  // Sans menace ni objectif : tourner en rond pour attirer les ennemis dans les armes.
  if (Math.hypot(ix, iy) < 0.05) {
    const a = w.time * 0.6;
    ix = Math.cos(a);
    iy = Math.sin(a);
  }
  const l = Math.hypot(ix, iy) || 1;
  return { x: ix / l, y: iy / l };
}

/** Évalue une option de montée de niveau. */
export function scoreChoice(w: World, c: Choice): number {
  const p = w.player;
  if (c.kind === 'gold') return 1;
  if (c.kind === 'heal') return p.hp < p.stats.maxHp * 0.5 ? 5 : 0.5;
  if (c.kind === 'weapon') {
    const def = weaponDef(c.id);
    let s = c.level === 1 ? (p.weapons.length < 4 ? 9 : 5) : 7 + c.level * 0.3;
    if (def.evolution && p.passives.some((x) => x.id === def.evolution?.passive)) s += 2;
    return s;
  }
  let s = c.level === 1 ? 4 : 5;
  const partner = BASE_WEAPONS.some((b) => b.evolution?.passive === c.id && p.weapons.some((o) => o.id === b.id));
  if (partner) s += 3;
  if (c.id === 'nectar' || c.id === 'cire_dure' || c.id === 'sablier' || c.id === 'gelee') s += 1.5;
  return s;
}

export function bestChoice(w: World): number {
  let bi = 0;
  let bs = -Infinity;
  w.offer.forEach((c, i) => {
    const s = scoreChoice(w, c);
    if (s > bs) { bs = s; bi = i; }
  });
  return bi;
}
