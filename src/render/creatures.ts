import type { Shape } from '../data/enemies';
import { ellipse, glowDot, paintBlob, shade, type Ctx } from './canvas';

/** Dessine une créature de la Nuée centrée en (0, 0), de rayon r. `f` = image d'animation (0 ou 1). */
export function drawCreature(ctx: Ctx, shape: Shape, r: number, color: string, f: number): void {
  const wing = f ? 0.55 : 1;
  const eye = (x: number, y: number, s: number): void => glowDot(ctx, x, y, s, '#c77dff');
  const wings = (w: number, h: number, y: number, tint = 'rgba(200,180,255,0.35)'): void => {
    ctx.fillStyle = tint;
    ctx.strokeStyle = 'rgba(20,10,35,0.7)';
    ctx.lineWidth = 1.2;
    for (const s of [-1, 1]) {
      ellipse(ctx, s * w * 0.6, y, w * 0.6, h * wing, s * 0.5);
      ctx.fill();
      ctx.stroke();
    }
  };
  switch (shape) {
    case 'gnat':
      wings(r * 1.1, r * 0.7, -r * 0.4);
      paintBlob(ctx, 0, 0, r * 0.7, r * 0.6, color);
      eye(-r * 0.25, -r * 0.1, r * 0.28);
      eye(r * 0.25, -r * 0.1, r * 0.28);
      break;
    case 'fane': {
      // Fleur noire vidée : pétales flétris autour d'un cœur sombre, tige en guise de jambes.
      ctx.strokeStyle = shade(color, -0.4);
      ctx.lineWidth = r * 0.16;
      ctx.beginPath();
      ctx.moveTo(-r * 0.3, r * 0.4);
      ctx.lineTo(-r * 0.4, r * (0.95 + (f ? 0.05 : -0.05)));
      ctx.moveTo(r * 0.3, r * 0.4);
      ctx.lineTo(r * 0.4, r * (0.95 - (f ? 0.05 : -0.05)));
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + (f ? 0.1 : 0);
        paintBlob(ctx, Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.5 - r * 0.1, r * 0.38, r * 0.24, shade(color, 0.12), a, true);
      }
      paintBlob(ctx, 0, -r * 0.1, r * 0.5, r * 0.48, shade(color, -0.25));
      eye(-r * 0.18, -r * 0.15, r * 0.2);
      eye(r * 0.18, -r * 0.15, r * 0.2);
      break;
    }
    case 'woodlouse':
      for (let i = 0; i < 5; i++) {
        const y = (i - 2) * r * 0.32;
        paintBlob(ctx, 0, y, r * (0.95 - Math.abs(i - 2) * 0.13), r * 0.3, shade(color, i % 2 ? 0.05 : -0.05));
      }
      ctx.strokeStyle = 'rgba(14,8,26,0.8)';
      ctx.lineWidth = 1.6;
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(s * r * 0.8, (i - 1.5) * r * 0.35);
        ctx.lineTo(s * r * (1.15 + (f ? 0.08 : 0)), (i - 1.5) * r * 0.4 + r * 0.1);
        ctx.stroke();
      }
      eye(-r * 0.3, -r * 0.7, r * 0.14);
      eye(r * 0.3, -r * 0.7, r * 0.14);
      break;
    case 'wasp':
      wings(r * 1.2, r * 0.6, -r * 0.35, 'rgba(255,220,180,0.3)');
      paintBlob(ctx, 0, r * 0.45, r * 0.45, r * 0.65, color);
      ctx.fillStyle = 'rgba(230,140,60,0.75)';
      for (let i = 0; i < 3; i++) ctx.fillRect(-r * 0.38, r * (0.2 + i * 0.28), r * 0.76, r * 0.1);
      paintBlob(ctx, 0, -r * 0.35, r * 0.38, r * 0.34, shade(color, -0.1));
      eye(-r * 0.15, -r * 0.4, r * 0.17);
      eye(r * 0.15, -r * 0.4, r * 0.17);
      break;
    case 'sac':
      paintBlob(ctx, 0, 0, r * (f ? 0.95 : 0.88), r * (f ? 0.85 : 0.92), color);
      ctx.fillStyle = 'rgba(190,255,190,0.35)';
      for (let i = 0; i < 5; i++) {
        ellipse(ctx, Math.cos(i * 1.7) * r * 0.45, Math.sin(i * 2.3) * r * 0.4, r * 0.14, r * 0.14);
        ctx.fill();
      }
      eye(0, -r * 0.2, r * 0.26);
      break;
    case 'spinner':
      ctx.strokeStyle = 'rgba(14,8,26,0.9)';
      ctx.lineWidth = r * 0.12;
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
        const a = -0.9 + i * 0.6;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(s * r * 0.9, r * (a - 0.4), s * r * (1.25 + (f && i % 2 ? 0.12 : 0)), r * (a + 0.3));
        ctx.stroke();
      }
      paintBlob(ctx, 0, r * 0.25, r * 0.6, r * 0.55, color);
      paintBlob(ctx, 0, -r * 0.35, r * 0.38, r * 0.32, shade(color, -0.15));
      for (let i = 0; i < 4; i++) eye((i - 1.5) * r * 0.16, -r * 0.42, r * 0.1);
      break;
    case 'moth':
      ctx.save();
      ctx.scale(1, wing);
      for (const s of [-1, 1]) {
        paintBlob(ctx, s * r * 0.7, -r * 0.15, r * 0.75, r * 0.55, shade(color, 0.1), s * 0.3);
        glowDot(ctx, s * r * 0.75, -r * 0.2, r * 0.22, '#e0b0ff');
      }
      ctx.restore();
      paintBlob(ctx, 0, 0, r * 0.25, r * 0.6, shade(color, -0.3));
      break;
    case 'beetle':
      paintBlob(ctx, 0, r * 0.1, r * 0.95, r * 0.9, color);
      ctx.strokeStyle = 'rgba(255,190,90,0.6)';
      ctx.lineWidth = r * 0.06;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.6);
      ctx.lineTo(0, r * 0.95);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,200,100,0.25)';
      ellipse(ctx, -r * 0.4, -r * 0.1, r * 0.25, r * 0.4, 0.3);
      ctx.fill();
      paintBlob(ctx, 0, -r * 0.75, r * 0.45, r * 0.3, shade(color, -0.2));
      ctx.strokeStyle = 'rgba(14,8,26,0.9)';
      ctx.lineWidth = r * 0.1;
      ctx.beginPath();
      ctx.moveTo(-r * 0.2, -r * 0.95);
      ctx.lineTo(-r * 0.35, -r * (1.25 + (f ? 0.05 : 0)));
      ctx.moveTo(r * 0.2, -r * 0.95);
      ctx.lineTo(r * 0.35, -r * (1.25 + (f ? 0 : 0.05)));
      ctx.stroke();
      eye(-r * 0.2, -r * 0.8, r * 0.13);
      eye(r * 0.2, -r * 0.8, r * 0.13);
      break;
    case 'larva':
      for (let i = 3; i >= 0; i--) {
        const off = Math.sin(i * 1.2 + (f ? 0.6 : 0)) * r * 0.12;
        paintBlob(ctx, off, (i - 1) * r * 0.42, r * (0.8 - i * 0.1), r * 0.42, shade(color, i * 0.06));
      }
      eye(-r * 0.25, -r * 0.6, r * 0.18);
      eye(r * 0.25, -r * 0.6, r * 0.18);
      break;
    case 'shade': {
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.2);
      g.addColorStop(0, 'rgba(40,20,70,0.95)');
      g.addColorStop(0.7, 'rgba(20,10,40,0.85)');
      g.addColorStop(1, 'rgba(20,10,40,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.1);
      ctx.quadraticCurveTo(r * 1.1, -r * 0.2, r * 0.6, r * 1.1);
      ctx.lineTo(r * (f ? 0.2 : 0.3), r * 0.7);
      ctx.lineTo(0, r * 1.15);
      ctx.lineTo(-r * (f ? 0.3 : 0.2), r * 0.7);
      ctx.lineTo(-r * 0.6, r * 1.1);
      ctx.quadraticCurveTo(-r * 1.1, -r * 0.2, 0, -r * 1.1);
      ctx.fill();
      eye(-r * 0.25, -r * 0.3, r * 0.22);
      eye(r * 0.25, -r * 0.3, r * 0.22);
      break;
    }
    default:
      drawBoss(ctx, shape, r, color, f);
  }
}

function drawBoss(ctx: Ctx, shape: Shape, r: number, color: string, f: number): void {
  const wing = f ? 0.8 : 1;
  if (shape === 'queen') {
    ctx.save();
    ctx.scale(1, wing);
    for (const s of [-1, 1]) {
      paintBlob(ctx, s * r * 0.75, -r * 0.25, r * 0.85, r * 0.6, shade(color, 0.05), s * 0.4);
      paintBlob(ctx, s * r * 0.55, r * 0.35, r * 0.5, r * 0.38, shade(color, -0.1), -s * 0.3);
      glowDot(ctx, s * r * 0.85, -r * 0.3, r * 0.25, '#ff9de2');
    }
    ctx.restore();
    paintBlob(ctx, 0, 0, r * 0.3, r * 0.75, shade(color, -0.35));
    ctx.fillStyle = '#ffcf5a';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo((i - 2) * r * 0.1 - r * 0.05, -r * 0.7);
      ctx.lineTo((i - 2) * r * 0.1, -r * (0.95 + (i % 2) * 0.1));
      ctx.lineTo((i - 2) * r * 0.1 + r * 0.05, -r * 0.7);
      ctx.fill();
    }
    glowDot(ctx, -r * 0.1, -r * 0.5, r * 0.12, '#c77dff');
    glowDot(ctx, r * 0.1, -r * 0.5, r * 0.12, '#c77dff');
  } else if (shape === 'bramble') {
    paintBlob(ctx, 0, r * 0.1, r * 0.95, r * 0.85, color);
    ctx.strokeStyle = '#120a1c';
    ctx.lineWidth = r * 0.05;
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.65 + r * 0.1);
      ctx.lineTo(Math.cos(a) * r * 1.15, Math.sin(a) * r * 1.05 + r * 0.1);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(199,125,255,0.8)';
    ctx.lineWidth = r * 0.04;
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, -r * 0.1);
    ctx.lineTo(-r * 0.1, r * 0.3);
    ctx.lineTo(r * 0.3, 0);
    ctx.lineTo(r * 0.55, r * 0.4);
    ctx.stroke();
    paintBlob(ctx, 0, -r * 0.7, r * 0.45, r * 0.32, shade(color, -0.2));
    glowDot(ctx, -r * 0.2, -r * 0.75, r * 0.13, '#c77dff');
    glowDot(ctx, r * 0.2, -r * 0.75, r * 0.13, '#c77dff');
  } else {
    // La Mère-Nuée : silhouette voilée faite d'essaim, cœur de miel fêlé.
    const g = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 1.2);
    g.addColorStop(0, 'rgba(50,25,80,0.98)');
    g.addColorStop(1, 'rgba(10,5,20,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.1);
    ctx.quadraticCurveTo(r * 0.6, -r * 0.9, r * 0.45, -r * 0.2);
    ctx.quadraticCurveTo(r * (1.2 + (f ? 0.1 : 0)), r * 0.8, r * 0.9, r * 1.15);
    ctx.lineTo(-r * 0.9, r * 1.15);
    ctx.quadraticCurveTo(-r * (1.2 + (f ? 0 : 0.1)), r * 0.8, -r * 0.45, -r * 0.2);
    ctx.quadraticCurveTo(-r * 0.6, -r * 0.9, 0, -r * 1.1);
    ctx.fill();
    ctx.fillStyle = 'rgba(15,8,28,0.9)';
    for (let i = 0; i < 40; i++) {
      const a = i * 2.4;
      const d = (i % 7) / 7;
      ellipse(ctx, Math.cos(a) * r * (0.4 + d * 0.7), Math.sin(a) * r * 0.9 * d + r * 0.2, r * 0.05, r * 0.03, a);
      ctx.fill();
    }
    glowDot(ctx, 0, r * 0.05, r * 0.32, '#ffcf5a');
    glowDot(ctx, -r * 0.13, -r * 0.7, r * 0.1, '#c77dff');
    glowDot(ctx, r * 0.13, -r * 0.7, r * 0.1, '#c77dff');
  }
}
