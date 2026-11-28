import { TAU, angleDiff } from '../core/math';
import { weaponDef } from '../data/weapons';
import { damageEnemy } from './combat';
import type { Grid } from './grid';
import { effective } from './params';
import type { Enemy, Fx, Proj, World } from './state';
import { nearest } from './target';

const MAX_ENEMY_R = 64;

function onKillHeal(w: World, slot: number, killed: boolean): void {
  const id = w.player.weapons[slot]?.id;
  const pl = w.player;
  if (id === 'pollen_aube' && killed) pl.hp = Math.min(pl.stats.maxHp, pl.hp + 0.4);
  if (id === 'lierre_ronce') pl.hp = Math.min(pl.stats.maxHp, pl.hp + (killed ? 1 : 0.15));
}

/** Coup d'une arme de zone : respecte le délai par emplacement. */
function zoneHit(w: World, e: Enemy, slot: number, dmg: number, knock: number, every: number, fromX: number, fromY: number, slow = 0): void {
  if ((e.hitCd[slot] as number) > 0) return;
  e.hitCd[slot] = every;
  const a = Math.atan2(e.y - fromY, e.x - fromX);
  if (slow > 0) { e.slow = Math.max(e.slow, slow); e.slowT = 0.6; }
  onKillHeal(w, slot, damageEnemy(w, e, dmg, slot, Math.cos(a), Math.sin(a), knock));
}

function moveProj(w: World, pr: Proj, dt: number): void {
  const pl = w.player;
  const pattern = weaponDef(pl.weapons[pr.slot]?.id ?? 'dard').pattern;
  if (pattern === 'homing') {
    let t = pr.target >= 0 ? w.enemies.find((e) => e.id === pr.target && e.alive) : undefined;
    if (!t) {
      t = nearest(w, pr.x, pr.y, 1, 600, pr.hits)[0];
      pr.target = t ? t.id : -1;
    }
    if (t) {
      const want = Math.atan2(t.y - pr.y, t.x - pr.x);
      const cur = Math.atan2(pr.vy, pr.vx);
      const turn = Math.max(-6 * dt, Math.min(6 * dt, angleDiff(cur, want)));
      const sp = Math.hypot(pr.vx, pr.vy);
      pr.vx = Math.cos(cur + turn) * sp;
      pr.vy = Math.sin(cur + turn) * sp;
    }
  } else if (pattern === 'boomerang') {
    pr.phase += dt;
    const half = pr.maxLife * 0.45;
    if (pr.phase > half) {
      const a = Math.atan2(pl.y - pr.y, pl.x - pr.x);
      const sp = Math.hypot(pr.vx, pr.vy) + 900 * dt;
      pr.vx = Math.cos(a) * sp;
      pr.vy = Math.sin(a) * sp;
      if ((pl.x - pr.x) ** 2 + (pl.y - pr.y) ** 2 < 400) pr.alive = false;
    } else {
      pr.vx *= 1 - 1.6 * dt;
      pr.vy *= 1 - 1.6 * dt;
    }
    pr.angle += 14 * dt;
  }
  pr.x += pr.vx * dt;
  pr.y += pr.vy * dt;
  pr.life -= dt;
  if (pr.life <= 0) pr.alive = false;
}

function projCollide(w: World, grid: Grid, pr: Proj): void {
  const pl = w.player;
  const ow = pl.weapons[pr.slot];
  if (!ow) { pr.alive = false; return; }
  const pattern = weaponDef(ow.id).pattern;
  grid.query(pr.x, pr.y, pr.r + MAX_ENEMY_R, (i) => {
    if (!pr.alive) return;
    const e = w.enemies[i];
    if (!e || !e.alive) return;
    const rr = e.r + pr.r;
    if ((e.x - pr.x) ** 2 + (e.y - pr.y) ** 2 > rr * rr) return;
    const sp = Math.hypot(pr.vx, pr.vy) || 1;
    if (pattern === 'boomerang') {
      zoneHit(w, e, pr.slot, pr.dmg, pr.knock, 0.35, pr.x - pr.vx / sp, pr.y - pr.vy / sp);
      return;
    }
    if (pr.hits.includes(e.id)) return;
    pr.hits.push(e.id);
    onKillHeal(w, pr.slot, damageEnemy(w, e, pr.dmg, pr.slot, pr.vx / sp, pr.vy / sp, pr.knock));
    pr.pierce--;
    if (pattern === 'bounce' && pr.pierce > 0) {
      const next = nearest(w, pr.x, pr.y, 1, 320, pr.hits)[0];
      if (next) {
        const a = Math.atan2(next.y - pr.y, next.x - pr.x);
        pr.vx = Math.cos(a) * sp;
        pr.vy = Math.sin(a) * sp;
      }
      pr.life = Math.max(pr.life, 0.6);
    }
    if (pr.pierce <= 0) pr.alive = false;
  });
}

function inArc(f: Fx, e: Enemy, halfAngle: number): boolean {
  const dx = e.x - f.x;
  const dy = e.y - f.y;
  const d = Math.hypot(dx, dy);
  if (d > f.r + e.r) return false;
  if (d < 24) return true;
  return Math.abs(angleDiff(f.angle, Math.atan2(dy, dx))) < halfAngle + e.r / Math.max(d, 1);
}

function inWhip(f: Fx, e: Enemy): boolean {
  const dir = Math.cos(f.angle) >= 0 ? 1 : -1;
  const rx = (e.x - f.x) * dir;
  const ry = Math.abs(e.y - f.y);
  return rx > -20 - e.r && rx < f.r + e.r && ry < f.r * 0.22 + e.r;
}

function updateFx(w: World, grid: Grid, f: Fx, dt: number): void {
  f.t += dt;
  if (f.t >= f.life) { f.alive = false; return; }
  if (f.t < 0) return;
  const pl = w.player;
  const ow = pl.weapons[f.slot];
  if (!ow) { f.alive = false; return; }
  if (f.kind === 'sweep' || f.kind === 'whip') {
    f.x = pl.x;
    f.y = pl.y;
    if (f.done) return;
    f.done = true;
    grid.query(f.x, f.y, f.r + MAX_ENEMY_R, (i) => {
      const e = w.enemies[i];
      if (!e || !e.alive) return;
      if (f.kind === 'sweep' ? inArc(f, e, 1.25) : inWhip(f, e)) {
        e.hitCd[f.slot] = 0;
        zoneHit(w, e, f.slot, f.dmg, f.knock, 0.05, f.x, f.y);
      }
    });
  } else if (f.kind === 'strike') {
    if (f.done || f.t < 0.3) return;
    f.done = true;
    grid.query(f.x, f.y, f.r + MAX_ENEMY_R, (i) => {
      const e = w.enemies[i];
      if (e && e.alive && (e.x - f.x) ** 2 + (e.y - f.y) ** 2 < (f.r + e.r) ** 2) {
        e.hitCd[f.slot] = 0;
        zoneHit(w, e, f.slot, f.dmg, f.knock, 0.05, f.x, f.y);
      }
    });
  } else if (f.kind === 'puddle') {
    const every = effective(pl, ow).hitEvery;
    grid.query(f.x, f.y, f.r + MAX_ENEMY_R, (i) => {
      const e = w.enemies[i];
      if (e && e.alive && (e.x - f.x) ** 2 + (e.y - f.y) ** 2 < (f.r + e.r * 0.5) ** 2) zoneHit(w, e, f.slot, f.dmg, 0, every, f.x, f.y, 0.25);
    });
  } else if (f.kind === 'ring') {
    f.x = pl.x;
    f.y = pl.y;
    const cur = f.r * Math.min(1, f.t / f.life) ** 0.7;
    grid.query(f.x, f.y, cur + MAX_ENEMY_R, (i) => {
      const e = w.enemies[i];
      if (!e || !e.alive) return;
      const d = Math.hypot(e.x - f.x, e.y - f.y);
      if (Math.abs(d - cur) < 20 + e.r) zoneHit(w, e, f.slot, f.dmg, f.knock, f.life, f.x, f.y);
    });
    if (ow.id === 'cloche_tocsin') for (const g of w.pickups) if (g.kind === 'xp' && Math.hypot(g.x - f.x, g.y - f.y) < cur) g.pulled = true;
  }
}

/** Armes attachées au joueur : orbites, rayons, aura. */
function persistent(w: World, grid: Grid): void {
  const pl = w.player;
  for (let slot = 0; slot < pl.weapons.length; slot++) {
    const ow = pl.weapons[slot];
    if (!ow) continue;
    const pattern = weaponDef(ow.id).pattern;
    if (pattern !== 'orbit' && pattern !== 'beam' && pattern !== 'aura') continue;
    const p = effective(pl, ow);
    if (pattern === 'aura') {
      const r = auraRadius(p.area);
      grid.query(pl.x, pl.y, r + MAX_ENEMY_R, (i) => {
        const e = w.enemies[i];
        if (e && e.alive && (e.x - pl.x) ** 2 + (e.y - pl.y) ** 2 < (r + e.r) ** 2) zoneHit(w, e, slot, p.dmg, p.knockback, p.hitEvery, pl.x, pl.y, p.slow);
      });
      continue;
    }
    if (ow.active <= 0) continue;
    if (pattern === 'orbit') {
      const R = orbitRadius(p.area);
      const br = 11 * Math.sqrt(p.area);
      for (let k = 0; k < p.amount; k++) {
        const [ox, oy] = beeOffset(ow.angle, k, p.amount, R);
        const bx = pl.x + ox;
        const by = pl.y + oy;
        grid.query(bx, by, br + MAX_ENEMY_R, (i) => {
          const e = w.enemies[i];
          if (e && e.alive && (e.x - bx) ** 2 + (e.y - by) ** 2 < (br + e.r) ** 2) zoneHit(w, e, slot, p.dmg, p.knockback, p.hitEvery, pl.x, pl.y);
        });
      }
    } else {
      const L = beamLength(p.area);
      for (let k = 0; k < p.amount; k++) {
        const a = ow.angle + (k * TAU) / p.amount;
        const cx = Math.cos(a);
        const cy = Math.sin(a);
        grid.query(pl.x + cx * L * 0.5, pl.y + cy * L * 0.5, L * 0.5 + MAX_ENEMY_R, (i) => {
          const e = w.enemies[i];
          if (!e || !e.alive) return;
          const rx = e.x - pl.x;
          const ry = e.y - pl.y;
          const along = rx * cx + ry * cy;
          const perp = Math.abs(-rx * cy + ry * cx);
          if (along > 0 && along < L + e.r && perp < 12 + e.r) zoneHit(w, e, slot, p.dmg, p.knockback, p.hitEvery, pl.x, pl.y);
        });
      }
    }
  }
}

export const auraRadius = (area: number): number => 62 * area;
/** Position d'une abeille : elle tourne en ondulant entre le héros et le bord de l'orbite. */
export function beeOffset(angle: number, k: number, n: number, R: number): [number, number] {
  const a = angle + (k * TAU) / n;
  const r = R * (0.62 + 0.38 * Math.sin(angle * 1.7 + k * 2.1));
  return [Math.cos(a) * r, Math.sin(a) * r];
}

export const orbitRadius = (area: number): number => 70 * area;
export const beamLength = (area: number): number => 200 * area;

export function updateHits(w: World, grid: Grid, dt: number): void {
  for (const pr of w.projs) {
    if (!pr.alive) continue;
    moveProj(w, pr, dt);
    if (pr.alive) projCollide(w, grid, pr);
  }
  for (const f of w.fx) if (f.alive) updateFx(w, grid, f, dt);
  persistent(w, grid);
}
