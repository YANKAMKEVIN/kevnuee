import { passiveDef } from '../data/passives';
import { weaponDef } from '../data/weapons';
import { ellipse, glowDot, hexPath, makeCanvas, paintBlob, shade, type Ctx } from '../render/canvas';

const cache = new Map<string, string>();

function glyph(ctx: Ctx, id: string, c: string): void {
  ctx.fillStyle = c;
  ctx.strokeStyle = c;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const base = id.split('_')[0] ?? id;
  switch (base) {
    case 'dard': ctx.beginPath(); ctx.moveTo(18, -18); ctx.lineTo(-10, 6); ctx.lineTo(-6, 10); ctx.closePath(); ctx.fill(); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-6, 6); ctx.lineTo(-18, 18); ctx.stroke(); break;
    case 'essaim': for (let i = 0; i < 3; i++) { const a = i * 2.1; paintBlob(ctx, Math.cos(a) * 11, Math.sin(a) * 11, 6, 4.5, '#ffcf3a', a); } glowDot(ctx, 0, 0, 7, c); break;
    case 'pollen': for (let i = 0; i < 9; i++) { ellipse(ctx, Math.cos(i * 2.4) * (i * 2), Math.sin(i * 2.4) * (i * 2), 3.2, 3.2); ctx.fill(); } break;
    case 'cire': ctx.beginPath(); ctx.moveTo(0, -18); ctx.quadraticCurveTo(16, 4, 0, 16); ctx.quadraticCurveTo(-16, 4, 0, -18); ctx.fill(); glowDot(ctx, -3, 4, 8, '#fff3b0'); break;
    case 'marteau': ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-14, 16); ctx.lineTo(6, -4); ctx.stroke(); paintBlob(ctx, 8, -8, 12, 7, c, -0.78); break;
    case 'grelon': for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-10 + i * 10, -16 + i * 4); ctx.lineTo(-4 + i * 10, -2 + i * 4); ctx.lineTo(-16 + i * 10, 2 + i * 4); ctx.closePath(); ctx.fill(); } break;
    case 'fronde': ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 18); ctx.lineTo(0, 2); ctx.lineTo(-10, -14); ctx.moveTo(0, 2); ctx.lineTo(10, -14); ctx.stroke(); paintBlob(ctx, 0, -10, 5, 4, '#9be26b'); break;
    case 'lierre': ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-18, 10); ctx.bezierCurveTo(-6, -16, 6, 16, 18, -10); ctx.stroke(); for (let i = 0; i < 3; i++) paintBlob(ctx, -10 + i * 10, (i % 2 ? 6 : -4), 4, 2.5, c, i); break;
    case 'spores': for (let i = 0; i < 4; i++) glowDot(ctx, Math.cos(i * 1.6) * 10, Math.sin(i * 1.6) * 10, 8, c); break;
    case 'cloche': paintBlob(ctx, 0, -2, 12, 13, c); ctx.fillRect(-15, 9, 30, 4); ellipse(ctx, 0, 15, 3, 3); ctx.fill(); break;
    case 'rayon': glowDot(ctx, 0, 0, 12, c); ctx.lineWidth = 3; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 11, Math.sin(a) * 11); ctx.lineTo(Math.cos(a) * 19, Math.sin(a) * 19); ctx.stroke(); } break;
    case 'faucille': ctx.beginPath(); ctx.arc(0, 0, 16, -2.4, 1.2); ctx.arc(6, -2, 12, 1.1, -2.3, true); ctx.closePath(); ctx.fill(); break;
    case 'gelee': paintBlob(ctx, 0, 4, 12, 12, c); ctx.fillStyle = '#7a4b1c'; ctx.fillRect(-10, -10, 20, 5); break;
    case 'rayonnement': ctx.lineWidth = 3; for (let r = 6; r <= 18; r += 6) { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); } break;
    case 'ailes': paintBlob(ctx, -8, 0, 10, 15, c, -0.4); paintBlob(ctx, 8, 0, 10, 15, c, 0.4); break;
    case 'nectar': ctx.beginPath(); ctx.moveTo(0, 16); ctx.bezierCurveTo(-22, 0, -10, -18, 0, -6); ctx.bezierCurveTo(10, -18, 22, 0, 0, 16); ctx.fill(); break;
    case 'sablier': ctx.beginPath(); ctx.moveTo(-12, -16); ctx.lineTo(12, -16); ctx.lineTo(-12, 16); ctx.lineTo(12, 16); ctx.closePath(); ctx.fill(); break;
    case 'aimant': ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(0, -2, 11, Math.PI, 0); ctx.lineTo(11, 14); ctx.moveTo(-11, -2); ctx.lineTo(-11, 14); ctx.stroke(); break;
    case 'trefle': for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.78; paintBlob(ctx, Math.cos(a) * 8, Math.sin(a) * 8, 7, 7, c); } break;
    case 'bourdon': ctx.lineWidth = 3; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(-6, 0, 8 + i * 6, -0.8, 0.8); ctx.stroke(); } break;
    case 'tambour': for (let i = 0; i < 3; i++) { hexPath(ctx, (i - 1) * 11, i === 1 ? -9 : 3, 7); ctx.fill(); } break;
    case 'rosee': ctx.beginPath(); ctx.moveTo(0, -16); ctx.quadraticCurveTo(14, 6, 0, 14); ctx.quadraticCurveTo(-14, 6, 0, -16); ctx.fill(); break;
    case 'couronne': ctx.beginPath(); ctx.moveTo(-16, 12); ctx.lineTo(-16, -8); ctx.lineTo(-8, 2); ctx.lineTo(0, -14); ctx.lineTo(8, 2); ctx.lineTo(16, -8); ctx.lineTo(16, 12); ctx.closePath(); ctx.fill(); break;
    default: glowDot(ctx, 0, 0, 14, c);
  }
}

/** Icône hexagonale d'une arme ou d'un passif, rendue une fois en image. */
export function iconUrl(kind: 'weapon' | 'passive', id: string, size = 64): string {
  const key = `${kind}:${id}:${size}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const [c, ctx] = makeCanvas(size, size);
  const k = size / 64;
  ctx.scale(k, k);
  ctx.translate(32, 32);
  const color = kind === 'weapon' ? weaponDef(id).color : passiveDef(id).color;
  const evolved = kind === 'weapon' && !!weaponDef(id).evolved;
  hexPath(ctx, 0, 0, 30);
  const g = ctx.createRadialGradient(-8, -10, 2, 0, 0, 34);
  g.addColorStop(0, kind === 'weapon' ? '#4a2f63' : '#2f3f4f');
  g.addColorStop(1, '#170d26');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = evolved ? 3.5 : 2.5;
  ctx.strokeStyle = evolved ? '#fff0a8' : shade(color, -0.1);
  ctx.stroke();
  if (evolved) glowDot(ctx, 0, 0, 26, 'rgba(255,230,140,0.35)');
  if (id === 'cire_dure') {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -16); ctx.lineTo(14, -9); ctx.lineTo(12, 8); ctx.lineTo(0, 17); ctx.lineTo(-12, 8); ctx.lineTo(-14, -9);
    ctx.closePath();
    ctx.fill();
  } else glyph(ctx, id, color);
  const url = c.toDataURL('image/png');
  cache.set(key, url);
  return url;
}
