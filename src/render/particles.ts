import type { Ctx } from './canvas';
import { numberPop, numberStyle } from './juice';

interface Part {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
  glow: boolean;
}

interface Num {
  x: number;
  y: number;
  vx: number;
  vy: number;
  v: number;
  life: number;
  crit: boolean;
}

interface Ring {
  x: number;
  y: number;
  r: number;
  life: number;
  max: number;
  color: string;
}

/** Particules et nombres de dégâts : purement visuels, plafonnés pour le mobile. */
export class Particles {
  private parts: Part[] = [];
  private nums: Num[] = [];
  private rings: Ring[] = [];
  maxParts = 360;
  maxNums = 50;

  burst(x: number, y: number, n: number, color: string, speed = 90, size = 3, glow = false): void {
    for (let i = 0; i < n && this.parts.length < this.maxParts; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.4 + Math.random() * 0.8);
      this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 20, life: 0.5 + Math.random() * 0.4, max: 0.9, size: size * (0.6 + Math.random() * 0.8), color, glow });
    }
  }

  /** Nombre de dégâts qui jaillit en arc (vers la gauche ou la droite) puis retombe. */
  number(x: number, y: number, v: number, crit = false): void {
    if (this.nums.length >= this.maxNums) this.nums.shift();
    const side = Math.random() < 0.5 ? -1 : 1;
    this.nums.push({ x: x + side * 4, y: y - 6, vx: side * (14 + Math.random() * 18), vy: -70 - Math.random() * 25, v, life: 0.75, crit });
  }

  /** Anneau qui s'élargit et s'efface (éclat d'un ennemi abattu). */
  ring(x: number, y: number, r: number, color: string, life = 0.3): void {
    if (this.rings.length >= 40) this.rings.shift();
    this.rings.push({ x, y, r, life, max: life, color });
  }

  update(dt: number): void {
    for (const p of this.parts) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 1 - 3 * dt;
      p.vy = p.vy * (1 - 3 * dt) + 60 * dt;
    }
    this.parts = this.parts.filter((p) => p.life > 0);
    for (const n of this.nums) {
      n.life -= dt;
      n.x += n.vx * dt;
      n.y += n.vy * dt;
      n.vy += 160 * dt;
      n.vx *= 1 - 2 * dt;
    }
    for (const r of this.rings) r.life -= dt;
    this.rings = this.rings.filter((r) => r.life > 0);
    this.nums = this.nums.filter((n) => n.life > 0);
  }

  draw(ctx: Ctx, showNumbers: boolean): void {
    for (const p of this.parts) {
      ctx.globalAlpha = Math.min(1, p.life / 0.4);
      ctx.fillStyle = p.color;
      if (p.glow) ctx.globalCompositeOperation = 'lighter';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
    for (const r of this.rings) {
      const k = 1 - r.life / r.max;
      ctx.globalAlpha = (1 - k) * 0.9;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 3 * (1 - k) + 0.5;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r * (0.35 + 0.65 * (1 - (1 - k) ** 2)), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (!showNumbers) return;
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    for (const n of this.nums) {
      const st = numberStyle(n.v, n.crit);
      const pop = numberPop(0.75 - n.life);
      ctx.globalAlpha = Math.min(1, n.life / 0.25);
      ctx.font = `${st.weight} ${Math.round(st.size * pop * 10) / 10}px Nunito, sans-serif`;
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(20,10,35,0.92)';
      ctx.strokeText(st.text, n.x, n.y);
      ctx.fillStyle = st.color;
      ctx.fillText(st.text, n.x, n.y);
    }
    ctx.globalAlpha = 1;
  }

  clear(): void {
    this.parts.length = 0;
    this.nums.length = 0;
    this.rings.length = 0;
  }

  get count(): number {
    return this.parts.length;
  }
}
