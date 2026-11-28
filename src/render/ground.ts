import { makeRng, rnd } from '../core/rng';
import type { StageDef } from '../data/stages';
import { ellipse, glowDot, hexPath, makeCanvas, paintBlob, shade, type Ctx } from './canvas';

export const TILE = 512;

/** Motif de sol raccordable, peint procéduralement selon la terre. */
export function paintGround(stage: StageDef): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(TILE, TILE);
  const pal = stage.palette;
  const r = makeRng(stage.id.length * 7919 + stage.id.charCodeAt(0));
  ctx.fillStyle = pal.ground;
  ctx.fillRect(0, 0, TILE, TILE);
  // Taches de couleur raccordées (dessinées 9 fois pour boucler sur les bords).
  const wrap = (fn: (ox: number, oy: number) => void): void => {
    for (const ox of [-TILE, 0, TILE]) for (const oy of [-TILE, 0, TILE]) fn(ox, oy);
  };
  for (let i = 0; i < 26; i++) {
    const x = rnd(r) * TILE;
    const y = rnd(r) * TILE;
    const rad = 40 + rnd(r) * 110;
    const col = i % 3 === 0 ? pal.ground2 : i % 3 === 1 ? shade(pal.ground, -0.18) : shade(pal.ground2, 0.08);
    wrap((ox, oy) => {
      const g = ctx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);
    });
  }
  if (stage.id === 'serre') {
    ctx.strokeStyle = 'rgba(10,20,20,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= TILE; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, TILE); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(TILE, i); ctx.stroke();
    }
  }
  if (stage.id === 'coeur') {
    ctx.strokeStyle = 'rgba(255,200,90,0.16)';
    ctx.lineWidth = 3;
    const s = 32;
    for (let row = -1; row < TILE / (s * 1.5) + 1; row++) {
      for (let col = -1; col < TILE / (s * Math.sqrt(3)) + 1; col++) {
        const x = col * s * Math.sqrt(3) + (row % 2 ? (s * Math.sqrt(3)) / 2 : 0);
        hexPath(ctx, x, row * s * 1.5, s);
        ctx.stroke();
      }
    }
  }
  // Touffes d'herbe (ou roseaux, fêlures) peintes en petits groupes de brins.
  for (let i = 0; i < 150; i++) {
    const x = rnd(r) * TILE;
    const y = rnd(r) * TILE;
    const blades = 3 + Math.floor(rnd(r) * 4);
    const col = i % 3 === 0 ? shade(pal.accent2, 0.15) : i % 3 === 1 ? shade(pal.accent2, -0.25) : pal.accent2;
    ctx.strokeStyle = col;
    ctx.globalAlpha = 0.45 + rnd(r) * 0.35;
    ctx.lineCap = 'round';
    for (let b = 0; b < blades; b++) {
      const bx = (b - blades / 2) * 2.2;
      const len = 5 + rnd(r) * 8;
      const a = -Math.PI / 2 + (b - blades / 2) * 0.22 + (rnd(r) - 0.5) * 0.3;
      ctx.lineWidth = 1.2 + rnd(r);
      wrap((ox, oy) => {
        if (Math.abs(x + ox - TILE / 2) > TILE / 2 + 16 || Math.abs(y + oy - TILE / 2) > TILE / 2 + 16) return;
        ctx.beginPath();
        ctx.moveTo(x + ox + bx, y + oy);
        ctx.quadraticCurveTo(x + ox + bx + Math.cos(a) * len * 0.5, y + oy + Math.sin(a) * len * 0.5 - 1, x + ox + bx + Math.cos(a) * len, y + oy + Math.sin(a) * len);
        ctx.stroke();
      });
    }
  }
  ctx.globalAlpha = 1;
  // Petites touches lumineuses (fleurs, éclats de verre, gouttes de miel).
  for (let i = 0; i < 36; i++) {
    const x = 8 + rnd(r) * (TILE - 16);
    const y = 8 + rnd(r) * (TILE - 16);
    ctx.globalAlpha = 0.5 + rnd(r) * 0.5;
    ctx.fillStyle = i % 2 ? pal.accent : shade(pal.accent, 0.3);
    ellipse(ctx, x, y, 1.2 + rnd(r) * 1.4, 1 + rnd(r) * 1.1);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  return c;
}

export type DecorKind = 'hive' | 'stone' | 'flower' | 'mushroom' | 'stump' | 'lamp' | 'shard' | 'comb';

const KINDS: Record<string, DecorKind[]> = {
  prairie: ['hive', 'flower', 'flower', 'stone', 'flower'],
  marais: ['stump', 'mushroom', 'mushroom', 'lamp', 'stone'],
  serre: ['shard', 'flower', 'lamp', 'shard', 'mushroom'],
  coeur: ['comb', 'comb', 'lamp', 'stone', 'comb'],
};

export interface Decor {
  x: number;
  y: number;
  kind: DecorKind;
  s: number;
}

const CHUNK = 420;

/** Décor déterministe par tronçon de monde : rien à sauvegarder, toujours identique au même endroit. */
export function decorAround(stage: string, cx: number, cy: number, hw: number, hh: number): Decor[] {
  const out: Decor[] = [];
  const kinds = KINDS[stage] ?? KINDS.prairie ?? [];
  const x0 = Math.floor((cx - hw - 80) / CHUNK);
  const x1 = Math.floor((cx + hw + 80) / CHUNK);
  const y0 = Math.floor((cy - hh - 80) / CHUNK);
  const y1 = Math.floor((cy + hh + 120) / CHUNK);
  for (let gx = x0; gx <= x1; gx++) {
    for (let gy = y0; gy <= y1; gy++) {
      const r = makeRng((gx * 73856093) ^ (gy * 19349663) ^ stage.length);
      const n = 2 + Math.floor(rnd(r) * 3);
      for (let i = 0; i < n; i++) {
        out.push({ x: gx * CHUNK + rnd(r) * CHUNK, y: gy * CHUNK + rnd(r) * CHUNK, kind: kinds[Math.floor(rnd(r) * kinds.length)] ?? 'stone', s: 0.8 + rnd(r) * 0.6 });
      }
    }
  }
  return out;
}

export function drawDecor(ctx: Ctx, d: Decor, accent: string, t: number): void {
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.scale(d.s, d.s);
  ctx.fillStyle = 'rgba(10,6,20,0.3)';
  ellipse(ctx, 0, 8, 16, 5);
  ctx.fill();
  switch (d.kind) {
    case 'hive':
      paintBlob(ctx, 0, -6, 14, 16, '#c9853a');
      ctx.strokeStyle = 'rgba(80,40,10,0.7)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(0, -16 + i * 7, 13 - Math.abs(i - 1.5) * 2, 2, 0, 0, Math.PI); ctx.stroke(); }
      ctx.fillStyle = '#2a170a';
      ellipse(ctx, 0, 2, 3.5, 2.5);
      ctx.fill();
      break;
    case 'stone':
      paintBlob(ctx, 0, 0, 14, 9, '#6a6478');
      paintBlob(ctx, 8, 3, 6, 4, '#7d778c');
      break;
    case 'flower': {
      ctx.strokeStyle = '#4f7a3a';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, 8); ctx.quadraticCurveTo(3, -4, 0, -14); ctx.stroke();
      const sway = Math.sin(t * 1.5 + d.x) * 1.5;
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        paintBlob(ctx, Math.cos(a) * 6 + sway, -16 + Math.sin(a) * 6, 4.2, 2.6, accent, a, false);
      }
      glowDot(ctx, sway, -16, 5, '#fff1b8');
      break;
    }
    case 'mushroom':
      ctx.fillStyle = '#d9d0c0';
      ctx.fillRect(-3, -8, 6, 14);
      paintBlob(ctx, 0, -10, 14, 8, '#8f7fa6');
      glowDot(ctx, -5, -12, 4, '#e7c6ff');
      break;
    case 'stump':
      paintBlob(ctx, 0, -2, 14, 10, '#4a3a30');
      paintBlob(ctx, 0, -8, 12, 4, '#7a6450');
      break;
    case 'lamp': {
      ctx.fillStyle = '#2a2235';
      ctx.fillRect(-1.5, -30, 3, 36);
      const flick = 0.85 + Math.sin(t * 7 + d.y) * 0.15;
      glowDot(ctx, 0, -33, 18 * flick, '#ffcf5a');
      break;
    }
    case 'shard':
      ctx.fillStyle = 'rgba(170,240,230,0.55)';
      ctx.strokeStyle = 'rgba(220,255,250,0.8)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(-8, 6); ctx.lineTo(-2, -16); ctx.lineTo(6, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(4, 7); ctx.lineTo(10, -6); ctx.lineTo(13, 7); ctx.closePath(); ctx.fill(); ctx.stroke();
      break;
    case 'comb':
      for (let i = 0; i < 3; i++) {
        hexPath(ctx, (i - 1) * 11, i === 1 ? -9 : 0, 7);
        ctx.fillStyle = i === 1 ? '#ffcf5a' : '#d9962f';
        ctx.fill();
        ctx.strokeStyle = 'rgba(80,40,10,0.8)';
        ctx.stroke();
      }
      break;
  }
  ctx.restore();
}
