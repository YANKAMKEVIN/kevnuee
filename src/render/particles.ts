import type { Ctx } from './canvas';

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
  v: number;
  life: number;
  big: boolean;
}

/** Particules et nombres de dégâts : purement visuels, plafonnés pour le mobile. */
export class Particles {
  private parts: Part[] = [];
  private nums: Num[] = [];
  maxParts = 360;
  maxNums = 50;

  burst(x: number, y: number, n: number, color: string, speed = 90, size = 3, glow = false): void {
    for (let i = 0; i < n && this.parts.length < this.maxParts; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.4 + Math.random() * 0.8);
      this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 20, life: 0.5 + Math.random() * 0.4, max: 0.9, size: size * (0.6 + Math.random() * 0.8), color, glow });
    }
  }

  number(x: number, y: number, v: number): void {
    if (this.nums.length >= this.maxNums) this.nums.shift();
    this.nums.push({ x: x + (Math.random() - 0.5) * 10, y, v, life: 0.7, big: v >= 50 });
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
      n.y -= 40 * dt;
    }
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
    ctx.globalAlpha = 1;
    if (!showNumbers) return;
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    for (const n of this.nums) {
      ctx.globalAlpha = Math.min(1, n.life / 0.3);
      ctx.font = `${n.big ? 800 : 700} ${n.big ? 15 : 11}px Nunito, sans-serif`;
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(20,10,35,0.9)';
      ctx.strokeText(String(n.v), n.x, n.y);
      ctx.fillStyle = n.big ? '#ffd27a' : '#fff4dc';
      ctx.fillText(String(n.v), n.x, n.y);
    }
    ctx.globalAlpha = 1;
  }

  clear(): void {
    this.parts.length = 0;
    this.nums.length = 0;
  }

  get count(): number {
    return this.parts.length;
  }
}
