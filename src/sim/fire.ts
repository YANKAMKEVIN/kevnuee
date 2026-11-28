import { rnd } from '../core/rng';
import { TAU } from '../core/math';
import { weaponDef } from '../data/weapons';
import type { WeaponParams } from '../data/types';
import { effective } from './params';
import { newFx, newProj } from './pool';
import type { FxKind, OwnedWeapon, World } from './state';
import { nearest, visible } from './target';

function proj(w: World, slot: number, x: number, y: number, angle: number, p: WeaponParams, r: number): void {
  const pr = newProj(w);
  pr.slot = slot;
  pr.x = x;
  pr.y = y;
  pr.vx = Math.cos(angle) * p.speed;
  pr.vy = Math.sin(angle) * p.speed;
  pr.angle = angle;
  pr.dmg = p.dmg;
  pr.r = r;
  pr.pierce = p.pierce;
  pr.life = p.duration;
  pr.maxLife = p.duration;
  pr.knock = p.knockback;
}

function fx(w: World, slot: number, kind: FxKind, x: number, y: number, r: number, angle: number, life: number, p: WeaponParams, t0 = 0): void {
  const f = newFx(w);
  f.slot = slot;
  f.kind = kind;
  f.x = x;
  f.y = y;
  f.r = r;
  f.angle = angle;
  f.life = life;
  f.t = t0;
  f.dmg = p.dmg;
  f.knock = p.knockback;
}

/** Déclenche une arme dont la recharge est terminée. Renvoie vrai si elle a tiré. */
function trigger(w: World, slot: number, ow: OwnedWeapon, p: WeaponParams): boolean {
  const pl = w.player;
  const def = weaponDef(ow.id);
  const facing = Math.atan2(pl.fy, pl.fx);
  const near = nearest(w, pl.x, pl.y, 1, 260)[0];
  const aim = near ? Math.atan2(near.y - pl.y, near.x - pl.x) : facing;
  switch (def.pattern) {
    case 'bolt': {
      const targets = nearest(w, pl.x, pl.y, p.amount, 700);
      if (targets.length === 0) return false;
      for (let i = 0; i < p.amount; i++) {
        const t = targets[i % targets.length];
        if (!t) continue;
        const spread = targets.length < p.amount ? (i - (p.amount - 1) / 2) * 0.12 : 0;
        proj(w, slot, pl.x, pl.y, Math.atan2(t.y - pl.y, t.x - pl.x) + spread, p, 6 * Math.sqrt(p.area));
      }
      return true;
    }
    case 'homing': {
      const targets = nearest(w, pl.x, pl.y, p.amount, 800);
      for (let i = 0; i < p.amount; i++) {
        const a = (i / p.amount) * TAU + rnd(w.rng) * 0.5;
        proj(w, slot, pl.x, pl.y, a, p, 7 * Math.sqrt(p.area));
        const pr = w.projs[w.projs.length - 1];
        if (pr) pr.target = targets[i % Math.max(1, targets.length)]?.id ?? -1;
      }
      return true;
    }
    case 'bounce': {
      const targets = nearest(w, pl.x, pl.y, p.amount, 600);
      for (let i = 0; i < p.amount; i++) {
        const t = targets[i % Math.max(1, targets.length)];
        const a = t ? Math.atan2(t.y - pl.y, t.x - pl.x) : facing + (i - (p.amount - 1) / 2) * 0.3;
        proj(w, slot, pl.x, pl.y, a, p, 7 * Math.sqrt(p.area));
      }
      return true;
    }
    case 'boomerang': {
      const targets = nearest(w, pl.x, pl.y, p.amount, 500);
      for (let i = 0; i < p.amount; i++) {
        const t = targets[i % Math.max(1, targets.length)];
        const a = (t ? Math.atan2(t.y - pl.y, t.x - pl.x) : facing) + (targets.length < p.amount ? (i * TAU) / p.amount : 0);
        proj(w, slot, pl.x, pl.y, a, p, 14 * p.area);
      }
      return true;
    }
    case 'orbit':
    case 'beam':
      ow.active = p.duration;
      return true;
    case 'aura':
      return false;
    case 'puddle': {
      const vis = visible(w);
      for (let i = 0; i < p.amount; i++) {
        let x = pl.x + (rnd(w.rng) - 0.5) * 300;
        let y = pl.y + (rnd(w.rng) - 0.5) * 300;
        if (vis.length) {
          const e = vis[Math.floor(rnd(w.rng) * vis.length)];
          if (e) { x = e.x; y = e.y; }
        }
        fx(w, slot, 'puddle', x, y, 42 * p.area, 0, p.duration, p);
      }
      return true;
    }
    case 'rain': {
      const vis = visible(w);
      if (vis.length === 0) return false;
      for (let i = 0; i < p.amount; i++) {
        const e = vis[Math.floor(rnd(w.rng) * vis.length)];
        if (e) fx(w, slot, 'strike', e.x, e.y, 38 * p.area, 0, 0.5, p, -i * 0.08);
      }
      return true;
    }
    case 'sweep':
      for (let i = 0; i < p.amount; i++) fx(w, slot, 'sweep', pl.x, pl.y, 86 * p.area, aim + i * Math.PI, p.duration, p, -i * 0.12);
      return true;
    case 'whip': {
      const side = (near ? near.x - pl.x : pl.fx) >= 0 ? 0 : Math.PI;
      for (let i = 0; i < p.amount; i++) fx(w, slot, 'whip', pl.x, pl.y, 150 * p.area, side + i * Math.PI, p.duration, p, -i * 0.1);
      return true;
    }
    case 'ring':
      for (let i = 0; i < p.amount; i++) fx(w, slot, 'ring', pl.x, pl.y, 170 * p.area, 0, p.duration, p, -i * 0.3);
      return true;
  }
}

/** Avance les recharges et déclenche les armes prêtes. */
export function fireWeapons(w: World, dt: number): void {
  const pl = w.player;
  for (let slot = 0; slot < pl.weapons.length; slot++) {
    const ow = pl.weapons[slot];
    if (!ow) continue;
    const p = effective(pl, ow);
    if (ow.active > 0) {
      ow.active -= dt;
      ow.angle += p.speed * dt;
      if (ow.active <= 0) ow.cd = p.cooldown;
      continue;
    }
    ow.cd -= dt;
    if (ow.cd <= 0) {
      if (trigger(w, slot, ow, p)) {
        if (ow.active <= 0) ow.cd = p.cooldown;
        w.events.push({ k: 'fire', slot });
      } else {
        ow.cd = 0.2;
      }
    }
  }
}
