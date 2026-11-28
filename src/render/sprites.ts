import { ENEMIES } from '../data/enemies';
import type { HeroDef } from '../data/heroes';
import type { PickupKind } from '../sim/state';
import { ellipse, glowDot, makeCanvas, mix, paintBlob, shade, type Ctx } from './canvas';
import { drawCreature } from './creatures';

export interface Sprite {
  c: HTMLCanvasElement;
  /** Décalage du centre dans le canvas. */
  ox: number;
  oy: number;
}

const PAD = 1.7;

function bake(size: number, scale: number, draw: (ctx: Ctx) => void): Sprite {
  const s = Math.ceil(size * PAD * 2 * scale);
  const [c, ctx] = makeCanvas(s, s);
  ctx.translate(s / 2, s / 2);
  ctx.scale(scale, scale);
  draw(ctx);
  return { c, ox: s / 2 / scale, oy: s / 2 / scale };
}

/** Atlas de sprites cuits une fois par terre (teinte) et par résolution. */
export class SpriteBank {
  private enemies: Sprite[][] = [];
  private hero: Sprite[] = [];
  private pick = new Map<string, Sprite>();
  readonly scale: number;

  constructor(scale: number, tint: string, hero: HeroDef) {
    this.scale = scale;
    ENEMIES.forEach((def, i) => {
      const color = mix(def.color, tint, 0.25);
      this.enemies[i] = [0, 1].map((f) => bake(def.radius, scale, (ctx) => drawCreature(ctx, def.shape, def.radius, color, f)));
    });
    this.hero = [0, 1, 2, 3].map((f) => bake(16, scale, (ctx) => drawHero(ctx, hero, f)));
  }

  enemy(type: number, frame: number): Sprite | undefined {
    return this.enemies[type]?.[frame & 1];
  }

  heroFrame(f: number): Sprite {
    return this.hero[f & 3] as Sprite;
  }

  pickup(kind: PickupKind, value: number): Sprite {
    const tier = kind === 'xp' ? (value >= 25 ? 3 : value >= 5 ? 2 : value >= 2 ? 1 : 0) : 0;
    const key = `${kind}${tier}`;
    let s = this.pick.get(key);
    if (!s) {
      s = bake(14, this.scale, (ctx) => drawPickup(ctx, kind, tier));
      this.pick.set(key, s);
    }
    return s;
  }
}

/** Petite apicultrice/apiculteur : chapeau à large bord, voile, manteau matelassé. */
export function drawHero(ctx: Ctx, h: HeroDef, f: number): void {
  const bob = [0, -1.2, 0, 1.2][f & 3] ?? 0;
  const step = [0, 1, 0, -1][f & 3] ?? 0;
  const { coat, hat, skin, trim } = h.colors;
  ctx.fillStyle = 'rgba(10,6,20,0.35)';
  ellipse(ctx, 0, 15, 11, 4);
  ctx.fill();
  // Jambes.
  ctx.fillStyle = shade(coat, -0.55);
  ctx.fillRect(-5 + step, 7 + bob, 4, 8);
  ctx.fillRect(1 - step, 7 + bob, 4, 8);
  // Manteau.
  paintBlob(ctx, 0, 2 + bob, 9, 9.5, coat);
  ctx.strokeStyle = trim;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, -5 + bob);
  ctx.lineTo(0, 10 + bob);
  ctx.stroke();
  ctx.fillStyle = trim;
  for (let i = 0; i < 3; i++) {
    ellipse(ctx, 2.2, -2 + i * 4 + bob, 0.9, 0.9);
    ctx.fill();
  }
  // Tête.
  paintBlob(ctx, 0, -9 + bob, 6, 6, skin, 0, true);
  ctx.fillStyle = '#2a1a2e';
  ellipse(ctx, -2.2, -9 + bob, 0.9, 1.2);
  ctx.fill();
  ellipse(ctx, 2.2, -9 + bob, 0.9, 1.2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,120,120,0.35)';
  ellipse(ctx, -3.6, -7.2 + bob, 1.3, 0.8);
  ctx.fill();
  ellipse(ctx, 3.6, -7.2 + bob, 1.3, 0.8);
  ctx.fill();
  // Chapeau à large bord et voile.
  ctx.fillStyle = 'rgba(255,250,235,0.22)';
  ctx.beginPath();
  ctx.moveTo(-10, -13 + bob);
  ctx.lineTo(-8, -3 + bob);
  ctx.lineTo(8, -3 + bob);
  ctx.lineTo(10, -13 + bob);
  ctx.fill();
  paintBlob(ctx, 0, -13.5 + bob, 13, 3.6, hat);
  paintBlob(ctx, 0, -16 + bob, 6.5, 4.5, shade(hat, 0.08));
  ctx.fillStyle = trim;
  ctx.fillRect(-6.4, -15 + bob, 12.8, 1.6);
}

function drawPickup(ctx: Ctx, kind: PickupKind, tier: number): void {
  switch (kind) {
    case 'xp': {
      // Goutte de miel : ambre, or, rose, puis cristal.
      const colors = ['#f2a93b', '#ffd27a', '#ff8fab', '#b8f2ff'];
      const c = colors[tier] ?? '#f2a93b';
      const s = 4 + tier * 1.6;
      glowDot(ctx, 0, 0, s * 2.2, c);
      ctx.beginPath();
      ctx.moveTo(0, -s * 1.4);
      ctx.quadraticCurveTo(s * 1.1, 0, 0, s);
      ctx.quadraticCurveTo(-s * 1.1, 0, 0, -s * 1.4);
      const g = ctx.createLinearGradient(-s, -s, s, s);
      g.addColorStop(0, shade(c, 0.5));
      g.addColorStop(1, shade(c, -0.25));
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = 'rgba(60,30,10,0.7)';
      ctx.lineWidth = 1;
      ctx.stroke();
      break;
    }
    case 'gold':
      glowDot(ctx, 0, 0, 12, '#ffd27a');
      paintBlob(ctx, 0, 0, 6, 6, '#e8b23a');
      ctx.strokeStyle = '#fff1b8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.lineTo(Math.cos(a) * 3.2, Math.sin(a) * 3.2);
      }
      ctx.closePath();
      ctx.stroke();
      break;
    case 'food':
      paintBlob(ctx, 0, 2, 7, 7, '#c9853a');
      paintBlob(ctx, 0, -5, 6, 2.5, '#ffd27a');
      ctx.fillStyle = '#7a4b1c';
      ctx.fillRect(-5, -2, 10, 2);
      break;
    case 'magnet':
      glowDot(ctx, 0, 0, 14, '#ff8a5c');
      ctx.strokeStyle = '#e04f3a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, -1, 5.5, Math.PI, 0);
      ctx.lineTo(5.5, 6);
      ctx.moveTo(-5.5, -1);
      ctx.lineTo(-5.5, 6);
      ctx.stroke();
      ctx.strokeStyle = '#eee';
      ctx.beginPath();
      ctx.moveTo(-5.5, 4);
      ctx.lineTo(-5.5, 7);
      ctx.moveTo(5.5, 4);
      ctx.lineTo(5.5, 7);
      ctx.stroke();
      break;
    case 'bomb':
      glowDot(ctx, 0, 0, 16, '#fff3b0');
      paintBlob(ctx, 0, 1, 7, 7, '#b5651d');
      ctx.fillStyle = '#ffe08a';
      ellipse(ctx, 0, -7, 2, 3);
      ctx.fill();
      break;
    case 'chest':
      glowDot(ctx, 0, 0, 22, '#ffd27a');
      paintBlob(ctx, 0, 3, 11, 8, '#8a5a2b');
      paintBlob(ctx, 0, -5, 11, 5, '#a8713a');
      ctx.fillStyle = '#ffd27a';
      ctx.fillRect(-2, -3, 4, 6);
      ctx.strokeStyle = '#ffcf5a';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(-10, -6, 20, 15);
      break;
  }
}
