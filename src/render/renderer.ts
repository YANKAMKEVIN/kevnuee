import { ENEMIES } from '../data/enemies';
import { heroDef } from '../data/heroes';
import { stageDef, type StageDef } from '../data/stages';
import type { SimEvent, World } from '../sim/state';
import { glowDot, type Ctx } from './canvas';
import { decorAround, drawDecor, paintGround, TILE } from './ground';
import { Particles } from './particles';
import { SpriteBank, type Sprite } from './sprites';
import { drawFx, drawPersistent, drawProj } from './weaponsfx';

/** Plus petite dimension visible, en unités du monde. */
export const VIEW_MIN = 480;

/**
 * La caméra du rendu cadre plus serré que la zone simulée (`w.view`) : le héros et la horde se lisent
 * mieux sur téléphone, sans rien changer aux règles (apparitions, visée, aimant restent calculés sur
 * la zone simulée, un peu plus large que l'écran).
 */
export const CAMERA_CLOSER = 1.25;
/** Le héros est dessiné plus grand que son corps simulé : il reste net au milieu de la horde. */
export const HERO_DRAW = 1.3;

export interface RenderOptions {
  shake: boolean;
  damageNumbers: boolean;
  quality: 'auto' | 'haute' | 'economie';
}

export class Renderer {
  readonly canvas: HTMLCanvasElement;
  private ctx: Ctx;
  private stage: StageDef;
  private bank: SpriteBank;
  private ground: CanvasPattern | null;
  private groundCanvas: HTMLCanvasElement;
  readonly particles = new Particles();
  private shakeT = 0;
  private hurtT = 0;
  private flashT = 0;
  private zoom = 1;
  private dpr = 1;
  private cssW = 1;
  private cssH = 1;
  /** Réduction automatique de la résolution si les images ralentissent. */
  private resScale = 1;
  private slowFrames = 0;
  opts: RenderOptions = { shake: true, damageNumbers: true, quality: 'auto' };

  constructor(canvas: HTMLCanvasElement, w: World) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Canvas 2D indisponible');
    this.ctx = ctx;
    this.stage = stageDef(w.stage);
    this.groundCanvas = paintGround(this.stage);
    this.ground = ctx.createPattern(this.groundCanvas, 'repeat');
    this.bank = new SpriteBank(2, this.stage.palette.enemyTint, heroDef(w.hero));
  }

  /** Ajuste la taille du canvas ; renvoie les demi-dimensions visibles du monde. */
  resize(w: World): void {
    const rect = this.canvas.getBoundingClientRect();
    this.cssW = Math.max(1, rect.width);
    this.cssH = Math.max(1, rect.height);
    const maxDpr = this.opts.quality === 'economie' ? 1 : this.opts.quality === 'haute' ? 2.5 : 2;
    this.dpr = Math.min(window.devicePixelRatio || 1, maxDpr) * this.resScale;
    this.canvas.width = Math.round(this.cssW * this.dpr);
    this.canvas.height = Math.round(this.cssH * this.dpr);
    this.zoom = Math.min(this.cssW, this.cssH) / VIEW_MIN;
    w.view.hw = this.cssW / this.zoom / 2;
    w.view.hh = this.cssH / this.zoom / 2;
    this.ground = this.ctx.createPattern(this.groundCanvas, 'repeat');
  }

  /** Surveille le temps d'image et baisse la résolution si besoin (qualité auto). */
  frameTime(ms: number, w: World): void {
    if (this.opts.quality !== 'auto') return;
    if (ms > 24) this.slowFrames++;
    else this.slowFrames = Math.max(0, this.slowFrames - 1);
    if (this.slowFrames > 90 && this.resScale > 0.6) {
      this.resScale -= 0.15;
      this.slowFrames = 0;
      this.resize(w);
    }
  }

  consume(events: SimEvent[]): void {
    for (const ev of events) {
      switch (ev.k) {
        case 'hit':
          if (this.opts.damageNumbers) this.particles.number(ev.x, ev.y, ev.dmg);
          break;
        case 'kill': {
          const def = ENEMIES[ev.type];
          const n = def?.boss ? 60 : def?.elite ? 24 : 5;
          this.particles.burst(ev.x, ev.y, n, def?.boss ? '#ffcf5a' : '#8a6bb0', def?.boss ? 220 : 80, def?.boss ? 5 : 2.5);
          if (def?.boss) { this.shakeT = 0.6; this.flashT = 0.4; }
          break;
        }
        case 'hurt':
          this.hurtT = 0.35;
          this.shakeT = Math.max(this.shakeT, 0.15);
          break;
        case 'evolve':
        case 'levelup':
          this.flashT = 0.25;
          break;
        case 'boss':
          this.shakeT = 0.5;
          break;
        default:
          break;
      }
    }
  }

  render(w: World, dt: number): void {
    const ctx = this.ctx;
    const pl = w.player;
    const t = w.time;
    this.particles.update(dt);
    this.shakeT = Math.max(0, this.shakeT - dt);
    this.hurtT = Math.max(0, this.hurtT - dt);
    this.flashT = Math.max(0, this.flashT - dt);
    let sx = 0;
    let sy = 0;
    if (this.opts.shake && this.shakeT > 0) {
      sx = (Math.random() - 0.5) * 10 * this.shakeT;
      sy = (Math.random() - 0.5) * 10 * this.shakeT;
    }
    const scale = this.zoom * CAMERA_CLOSER * this.dpr;
    const camX = pl.x + sx;
    const camY = pl.y + sy;
    const hw = w.view.hw / CAMERA_CLOSER;
    const hh = w.view.hh / CAMERA_CLOSER;
    ctx.setTransform(scale, 0, 0, scale, (this.cssW * this.dpr) / 2 - camX * scale, (this.cssH * this.dpr) / 2 - camY * scale);
    // Sol (motif raccordé qui suit la caméra).
    if (this.ground) {
      ctx.fillStyle = this.ground;
      const x0 = Math.floor((camX - hw) / TILE) * TILE;
      const y0 = Math.floor((camY - hh) / TILE) * TILE;
      ctx.fillRect(x0, y0, Math.ceil((hw * 2) / TILE + 1) * TILE, Math.ceil((hh * 2) / TILE + 1) * TILE);
    }
    const decor = decorAround(w.stage, camX, camY, hw, hh);
    for (const d of decor) drawDecor(ctx, d, this.stage.palette.accent, t);
    for (const f of w.fx) if (f.alive && f.kind === 'puddle') drawFx(ctx, w, f);
    drawPersistent(ctx, w, t);
    // Objets à ramasser.
    const bob = Math.sin(t * 4) * 2;
    for (const g of w.pickups) {
      if (!g.alive || Math.abs(g.x - camX) > hw + 30 || Math.abs(g.y - camY) > hh + 30) continue;
      this.blit(this.bank.pickup(g.kind, g.value), g.x, g.y + (g.kind === 'xp' ? 0 : bob));
    }
    // Ennemis : ombres puis corps.
    ctx.fillStyle = 'rgba(8,4,18,0.28)';
    for (const e of w.enemies) {
      if (!e.alive || Math.abs(e.x - camX) > hw + 80 || Math.abs(e.y - camY) > hh + 80) continue;
      ctx.beginPath();
      ctx.ellipse(e.x, e.y + e.r * 0.85, e.r * 0.8, e.r * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const e of w.enemies) {
      if (!e.alive || Math.abs(e.x - camX) > hw + 80 || Math.abs(e.y - camY) > hh + 80) continue;
      const frame = ((t * (e.boss ? 5 : 9) + e.id * 0.37) | 0) & 1;
      const spr = this.bank.enemy(e.type, frame);
      if (!spr) continue;
      const wob = e.boss ? 0 : Math.sin(t * 8 + e.id) * 1.2;
      if (e.elite || e.boss) glowDot(ctx, e.x, e.y, e.r * 1.6, 'rgba(199,125,255,0.25)');
      this.blit(spr, e.x, e.y + wob);
      if (e.flash > 0) {
        ctx.globalAlpha = Math.min(1, e.flash * 8);
        ctx.globalCompositeOperation = 'lighter';
        this.blit(spr, e.x, e.y + wob);
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
      }
    }
    // Héros (clignote pendant l'invulnérabilité).
    const frame = pl.moving ? ((t * 10) | 0) & 3 : 0;
    if (!(pl.invuln > 0 && ((t * 20) | 0) % 2 === 0)) {
      // Halo chaud sous les pieds : le héros se détache du sol et de la Nuée.
      glowDot(ctx, pl.x, pl.y + 6, 34, 'rgba(255,214,120,0.35)');
      ctx.save();
      ctx.translate(pl.x, pl.y);
      ctx.scale(pl.fx < -0.1 ? -HERO_DRAW : HERO_DRAW, HERO_DRAW);
      this.blit(this.bank.heroFrame(frame), 0, 0);
      ctx.restore();
    }
    for (const pr of w.projs) if (pr.alive) drawProj(ctx, w, pr);
    for (const f of w.fx) if (f.alive && f.kind !== 'puddle') drawFx(ctx, w, f);
    // Tirs ennemis.
    for (const s of w.shots) {
      if (!s.alive) continue;
      glowDot(ctx, s.x, s.y, s.r * 2, '#b05cff');
      ctx.fillStyle = '#2a0f45';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
    this.particles.draw(ctx, this.opts.damageNumbers);
    this.overlay(w);
  }

  private blit(s: Sprite, x: number, y: number): void {
    const k = 1 / this.bank.scale;
    this.ctx.drawImage(s.c, x - s.ox, y - s.oy, s.c.width * k, s.c.height * k);
  }

  /** Brume de la Nuée sur les bords, lumière chaude autour du héros, flashs. */
  private overlay(w: World): void {
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const W = this.canvas.width;
    const H = this.canvas.height;
    const R = Math.hypot(W, H) / 2;
    const g = ctx.createRadialGradient(W / 2, H / 2, R * 0.5, W / 2, H / 2, R * 1.05);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, this.stage.palette.fog);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const lg = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, R * 0.45);
    lg.addColorStop(0, 'rgba(255,200,110,0.10)');
    lg.addColorStop(1, 'rgba(255,200,110,0)');
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = lg;
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
    if (this.hurtT > 0) {
      const hg = ctx.createRadialGradient(W / 2, H / 2, R * 0.4, W / 2, H / 2, R);
      hg.addColorStop(0, 'rgba(200,30,50,0)');
      hg.addColorStop(1, `rgba(200,30,50,${this.hurtT * 1.4})`);
      ctx.fillStyle = hg;
      ctx.fillRect(0, 0, W, H);
    }
    if (this.flashT > 0) {
      ctx.fillStyle = `rgba(255,230,170,${this.flashT * 0.5})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (w.player.hp < w.player.stats.maxHp * 0.25) {
      ctx.fillStyle = `rgba(140,10,40,${0.08 + Math.sin(w.time * 6) * 0.05})`;
      ctx.fillRect(0, 0, W, H);
    }
  }
}
