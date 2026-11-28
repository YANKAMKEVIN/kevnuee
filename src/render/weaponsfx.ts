import { TAU } from '../core/math';
import { weaponDef } from '../data/weapons';
import { auraRadius, beamLength, beeOffset, orbitRadius } from '../sim/hits';
import { effective } from '../sim/params';
import type { Fx, Proj, World } from '../sim/state';
import { ellipse, glowDot, type Ctx } from './canvas';

function bee(ctx: Ctx, x: number, y: number, s: number, a: number, t: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a + Math.PI / 2);
  glowDot(ctx, 0, 0, s * 2.4, 'rgba(255,210,120,0.8)');
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  const flap = Math.sin(t * 50) * 0.4 + 0.8;
  ellipse(ctx, -s * 0.6, -s * 0.3, s * 0.6 * flap, s * 0.35, -0.5);
  ctx.fill();
  ellipse(ctx, s * 0.6, -s * 0.3, s * 0.6 * flap, s * 0.35, 0.5);
  ctx.fill();
  ctx.fillStyle = '#ffcf3a';
  ellipse(ctx, 0, 0, s * 0.5, s * 0.8);
  ctx.fill();
  ctx.fillStyle = '#2a1a10';
  ctx.fillRect(-s * 0.5, -s * 0.1, s, s * 0.22);
  ctx.fillRect(-s * 0.45, s * 0.35, s * 0.9, s * 0.2);
  ctx.restore();
}

export function drawPersistent(ctx: Ctx, w: World, t: number): void {
  const pl = w.player;
  pl.weapons.forEach((ow) => {
    const def = weaponDef(ow.id);
    const p = effective(pl, ow);
    if (def.pattern === 'aura') {
      const r = auraRadius(p.area);
      const g = ctx.createRadialGradient(pl.x, pl.y, r * 0.2, pl.x, pl.y, r);
      g.addColorStop(0, 'rgba(240,240,140,0.02)');
      g.addColorStop(0.75, 'rgba(240,240,140,0.13)');
      g.addColorStop(1, 'rgba(240,240,140,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(pl.x, pl.y, r, 0, TAU);
      ctx.fill();
      ctx.fillStyle = def.color;
      for (let i = 0; i < 14; i++) {
        const a = t * 0.7 + i * 2.4;
        const d = r * (0.3 + ((i * 37) % 70) / 100);
        ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 3 + i);
        ctx.beginPath();
        ctx.arc(pl.x + Math.cos(a) * d, pl.y + Math.sin(a) * d, 1.8, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (def.pattern === 'orbit' && ow.active > 0) {
      const R = orbitRadius(p.area);
      const s = 7 * Math.sqrt(p.area);
      for (let k = 0; k < p.amount; k++) {
        const [ox, oy] = beeOffset(ow.angle, k, p.amount, R);
        bee(ctx, pl.x + ox, pl.y + oy, s * (ow.evolved ? 1.3 : 1), Math.atan2(oy, ox) + Math.PI / 2, t + k);
      }
    } else if (def.pattern === 'beam' && ow.active > 0) {
      const L = beamLength(p.area);
      ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < p.amount; k++) {
        const a = ow.angle + (k * TAU) / p.amount;
        const ex = pl.x + Math.cos(a) * L;
        const ey = pl.y + Math.sin(a) * L;
        const g = ctx.createLinearGradient(pl.x, pl.y, ex, ey);
        g.addColorStop(0, 'rgba(255,240,180,0.9)');
        g.addColorStop(1, 'rgba(255,200,90,0)');
        ctx.strokeStyle = g;
        ctx.lineCap = 'round';
        ctx.lineWidth = 22;
        ctx.globalAlpha = 0.35;
        ctx.beginPath();
        ctx.moveTo(pl.x, pl.y);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.lineWidth = 6;
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
    }
  });
}

export function drawProj(ctx: Ctx, w: World, pr: Proj): void {
  const ow = w.player.weapons[pr.slot];
  if (!ow) return;
  const def = weaponDef(ow.id);
  const a = Math.atan2(pr.vy, pr.vx);
  ctx.save();
  ctx.translate(pr.x, pr.y);
  switch (def.pattern) {
    case 'bolt': {
      ctx.rotate(a);
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(-pr.r * 5, 0, pr.r, 0);
      g.addColorStop(0, 'rgba(255,170,60,0)');
      g.addColorStop(1, def.color);
      ctx.fillStyle = g;
      ellipse(ctx, -pr.r * 2, 0, pr.r * 3.2, pr.r * 0.7);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath();
      ctx.moveTo(pr.r * 1.6, 0);
      ctx.lineTo(-pr.r, -pr.r * 0.6);
      ctx.lineTo(-pr.r, pr.r * 0.6);
      ctx.fill();
      break;
    }
    case 'homing':
      ctx.globalCompositeOperation = 'lighter';
      glowDot(ctx, 0, 0, pr.r * 2.2, def.color);
      break;
    case 'bounce':
      ctx.rotate(pr.life * 10);
      glowDot(ctx, 0, 0, pr.r * 2, 'rgba(160,255,120,0.6)');
      ctx.fillStyle = '#6b8f2a';
      ellipse(ctx, 0, 0, pr.r * 0.9, pr.r * 0.6);
      ctx.fill();
      ctx.fillStyle = '#d4ff9a';
      ellipse(ctx, -pr.r * 0.2, -pr.r * 0.15, pr.r * 0.3, pr.r * 0.2);
      ctx.fill();
      break;
    case 'boomerang':
      ctx.rotate(pr.angle);
      glowDot(ctx, 0, 0, pr.r * 1.6, 'rgba(255,190,118,0.35)');
      ctx.fillStyle = def.color;
      ctx.strokeStyle = 'rgba(80,40,10,0.8)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, pr.r, -2.2, 2.2);
      ctx.arc(pr.r * 0.45, 0, pr.r * 0.75, 2, -2, true);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    default:
      break;
  }
  ctx.restore();
}

export function drawFx(ctx: Ctx, w: World, f: Fx): void {
  if (f.t < 0) return;
  const ow = w.player.weapons[f.slot];
  const color = ow ? weaponDef(ow.id).color : '#ffd27a';
  const k = f.t / f.life;
  ctx.save();
  switch (f.kind) {
    case 'sweep': {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = color;
      ctx.lineCap = 'round';
      const start = f.angle - 1.25 + k * 0.4;
      ctx.lineWidth = f.r * 0.32;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r * 0.72, start, start + 2.5 * Math.min(1, k * 3));
      ctx.stroke();
      ctx.strokeStyle = '#fff6d8';
      ctx.lineWidth = f.r * 0.08;
      ctx.stroke();
      break;
    }
    case 'whip': {
      const dir = Math.cos(f.angle) >= 0 ? 1 : -1;
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = color;
      ctx.lineCap = 'round';
      ctx.lineWidth = f.r * 0.16 * (1 - k * 0.5);
      ctx.beginPath();
      ctx.moveTo(f.x, f.y);
      ctx.quadraticCurveTo(f.x + dir * f.r * 0.5, f.y - f.r * 0.25, f.x + dir * f.r * Math.min(1, k * 4), f.y);
      ctx.stroke();
      ctx.fillStyle = '#d7f0a8';
      for (let i = 1; i < 5; i++) {
        ellipse(ctx, f.x + dir * f.r * 0.22 * i, f.y - 8 + Math.sin(i) * 4, 4, 2, i);
        ctx.fill();
      }
      break;
    }
    case 'ring': {
      const r = f.r * Math.min(1, k) ** 0.7;
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = color;
      ctx.lineWidth = 10 * (1 - k) + 2;
      ctx.beginPath();
      ctx.arc(f.x, f.y, r, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,246,216,0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(f.x, f.y, r * 0.85, 0, TAU);
      ctx.stroke();
      break;
    }
    case 'strike': {
      if (f.t < 0.3) {
        const fall = 1 - f.t / 0.3;
        ctx.globalCompositeOperation = 'lighter';
        glowDot(ctx, f.x, f.y - fall * 220, 12, color);
        ctx.globalAlpha = 0.4;
        ctx.strokeStyle = color;
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, TAU);
        ctx.stroke();
      } else {
        const kk = (f.t - 0.3) / (f.life - 0.3);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 1 - kk;
        glowDot(ctx, f.x, f.y, f.r * (0.8 + kk * 0.6), color);
      }
      break;
    }
    case 'puddle': {
      const fade = Math.min(1, (f.life - f.t) / 0.4, f.t / 0.15);
      ctx.globalAlpha = 0.75 * fade;
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
      g.addColorStop(0, '#ffe08a');
      g.addColorStop(0.5, color);
      g.addColorStop(1, 'rgba(255,90,40,0)');
      ctx.fillStyle = g;
      ellipse(ctx, f.x, f.y, f.r, f.r * 0.7);
      ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4; i++) {
        const fl = Math.sin(f.t * 9 + i * 2) * 0.5 + 0.5;
        glowDot(ctx, f.x + Math.cos(i * 1.6) * f.r * 0.4, f.y + Math.sin(i * 1.6) * f.r * 0.25 - fl * 6, 6 + fl * 4, '#ffb347');
      }
      break;
    }
    default:
      break;
  }
  ctx.restore();
}
