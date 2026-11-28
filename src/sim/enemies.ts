import { rnd } from '../core/rng';
import { TAU } from '../core/math';
import { ENEMIES, ENEMY_INDEX } from '../data/enemies';
import type { Grid } from './grid';
import { newShot } from './pool';
import { spawnEnemyAt, edgePoint } from './spawn';
import type { Enemy, World } from './state';

const PLAYER_R = 12;

function fireShot(w: World, x: number, y: number, angle: number, speed: number, dmg: number, r = 7): void {
  const s = newShot(w);
  s.x = x;
  s.y = y;
  s.vx = Math.cos(angle) * speed;
  s.vy = Math.sin(angle) * speed;
  s.r = r;
  s.dmg = dmg;
  s.life = 5;
}

function bossPattern(w: World, e: Enemy, dt: number, toP: number): void {
  const id = ENEMIES[e.type]?.id;
  e.t += dt;
  if (id === 'reine') {
    if (e.t > 4) {
      e.t = 0;
      e.phase++;
      const n = 14;
      for (let i = 0; i < n; i++) fireShot(w, e.x, e.y, (i / n) * TAU + e.phase * 0.2, 150, e.dmg * 0.6, 8);
      const gnat = ENEMY_INDEX.get('moucheron') ?? 0;
      for (let i = 0; i < 6; i++) spawnEnemyAt(w, gnat, e.x + Math.cos(i) * 60, e.y + Math.sin(i) * 60);
    }
  } else if (id === 'bourdon') {
    // Charge : immobilisation, puis ruée dans la direction du joueur.
    if (e.phase === 0 && e.t > 4.5) {
      e.phase = 1;
      e.t = 0;
      e.dx = Math.cos(toP);
      e.dy = Math.sin(toP);
      w.events.push({ k: 'warn', text: 'Le Bourdon charge !' });
    } else if (e.phase === 1 && e.t > 0.9) {
      e.phase = 2;
      e.t = 0;
    } else if (e.phase === 2 && e.t > 1.1) {
      e.phase = 0;
      e.t = 0;
      for (let i = 0; i < 10; i++) fireShot(w, e.x, e.y, (i / 10) * TAU, 130, e.dmg * 0.5, 9);
    }
  } else if (id === 'mere') {
    if (e.t > 0.22) {
      e.t = 0;
      e.phase++;
      const a = e.phase * 0.37;
      for (let k = 0; k < 3; k++) fireShot(w, e.x, e.y, a + (k * TAU) / 3, 120, e.dmg * 0.45, 8);
      if (e.phase % 30 === 0) {
        const shade = ENEMY_INDEX.get('ombre') ?? 0;
        for (let i = 0; i < 8; i++) {
          const [x, y] = edgePoint(w);
          spawnEnemyAt(w, shade, x, y);
        }
      }
    }
  }
}

function moveEnemy(w: World, e: Enemy, dt: number): void {
  const p = w.player;
  const def = ENEMIES[e.type];
  if (!def) return;
  const dx = p.x - e.x;
  const dy = p.y - e.y;
  const d = Math.hypot(dx, dy) || 1;
  const toP = Math.atan2(dy, dx);
  const speed = e.speed * (e.slowT > 0 ? 1 - e.slow : 1);
  let vx = (dx / d) * speed;
  let vy = (dy / d) * speed;
  switch (def.behavior) {
    case 'dash':
      e.t += dt;
      if (e.phase === 0 && d < 230 && e.t > 1.5) {
        e.phase = 1;
        e.t = 0;
        e.dx = dx / d;
        e.dy = dy / d;
      }
      if (e.phase === 1) {
        vx = vy = 0;
        if (e.t > 0.55) { e.phase = 2; e.t = 0; }
      } else if (e.phase === 2) {
        vx = e.dx * speed * 3.4;
        vy = e.dy * speed * 3.4;
        if (e.t > 0.45) { e.phase = 0; e.t = 0; }
      }
      break;
    case 'spit':
      e.t += dt;
      if (d < 240) { vx = -vx * 0.6; vy = -vy * 0.6; }
      else if (d < 300) { vx *= 0.15; vy *= 0.15; }
      if (e.t > 2.8 && d < 420) {
        e.t = 0;
        fireShot(w, e.x, e.y, toP, 170, e.dmg);
      }
      break;
    case 'swoop':
      vx = e.dx * speed;
      vy = e.dy * speed;
      e.t += dt;
      if (e.t > 14) e.alive = false;
      break;
    case 'boss':
      bossPattern(w, e, dt, toP);
      if (def.id === 'bourdon' && e.phase === 1) { vx = vy = 0; }
      else if (def.id === 'bourdon' && e.phase === 2) { vx = e.dx * speed * 5; vy = e.dy * speed * 5; }
      break;
    default:
      break;
  }
  if (e.slowT > 0) e.slowT -= dt;
  e.x += (vx + e.kx) * dt;
  e.y += (vy + e.ky) * dt;
  const decay = Math.exp(-10 * dt);
  e.kx *= decay;
  e.ky *= decay;
  if (e.flash > 0) e.flash -= dt;
  for (let i = 0; i < e.hitCd.length; i++) if ((e.hitCd[i] as number) > 0) e.hitCd[i] = (e.hitCd[i] as number) - dt;
}

/** Repousse les ennemis qui se chevauchent (quelques voisins seulement pour rester léger). */
function separate(w: World, grid: Grid): void {
  const list = w.enemies;
  for (let i = 0; i < list.length; i++) {
    const a = list[i] as Enemy;
    if (!a.alive || a.boss) continue;
    let checked = 0;
    grid.query(a.x, a.y, a.r * 2, (j) => {
      if (j === i || checked > 6) return;
      const b = list[j] as Enemy;
      if (!b.alive) return;
      checked++;
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const min = (a.r + b.r) * 0.8;
      const d2 = dx * dx + dy * dy;
      if (d2 < min * min && d2 > 0.0001) {
        const d = Math.sqrt(d2);
        const push = ((min - d) / d) * (b.boss ? 1 : 0.5);
        a.x += dx * push * 0.5;
        a.y += dy * push * 0.5;
      }
    });
  }
}

export function updateEnemies(w: World, grid: Grid, dt: number): void {
  const p = w.player;
  const far = Math.hypot(w.view.hw, w.view.hh) * 1.7;
  let contact = 0;
  for (const e of w.enemies) {
    if (!e.alive) continue;
    moveEnemy(w, e, dt);
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const d2 = dx * dx + dy * dy;
    // Ennemi semé trop loin : il réapparaît devant le joueur (sauf boss et nuées de passage).
    if (d2 > far * far && !e.boss && ENEMIES[e.type]?.behavior !== 'swoop') {
      const [x, y] = edgePoint(w);
      e.x = x;
      e.y = y;
      continue;
    }
    const rr = e.r + PLAYER_R;
    if (d2 < rr * rr) contact = Math.max(contact, e.dmg);
  }
  separate(w, grid);
  for (const s of w.shots) {
    if (!s.alive) continue;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.life -= dt;
    if (s.life <= 0) { s.alive = false; continue; }
    const rr = s.r + PLAYER_R - 2;
    if ((p.x - s.x) ** 2 + (p.y - s.y) ** 2 < rr * rr) {
      contact = Math.max(contact, s.dmg);
      s.alive = false;
    }
  }
  if (contact > 0) hurtPlayer(w, contact);
}

export function hurtPlayer(w: World, raw: number): void {
  const p = w.player;
  if (p.invuln > 0 || w.phase !== 'play') return;
  const dmg = Math.max(1, raw - p.stats.armor);
  p.hp -= dmg;
  p.invuln = 0.5;
  p.lastHurt = w.time;
  w.events.push({ k: 'hurt', dmg });
  if (p.hp <= 0) {
    if (p.revives > 0) {
      p.revives--;
      p.hp = p.stats.maxHp * 0.5;
      p.invuln = 3;
      w.events.push({ k: 'revive' });
      for (const e of w.enemies) if (e.alive && !e.boss) {
        const a = Math.atan2(e.y - p.y, e.x - p.x);
        e.kx += Math.cos(a) * 600;
        e.ky += Math.sin(a) * 600;
      }
    } else {
      p.hp = 0;
      w.phase = 'dead';
    }
  }
}

/** Petit utilitaire pour les tests : un angle aléatoire. */
export function randomAngle(w: World): number {
  return rnd(w.rng) * TAU;
}
