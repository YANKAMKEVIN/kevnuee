import { ENEMIES } from '../data/enemies';
import { heroDef } from '../data/heroes';
import { stageDef, type StageDef } from '../data/stages';
import type { SimEvent, World } from '../sim/state';
import { glowDot, type Ctx } from './canvas';
import { decorAround, drawDecor, paintGround, TILE } from './ground';
import { Particles } from './particles';
import { SpriteBank, type Sprite } from './sprites';
import { drawFx, drawPersistent, drawProj } from './weaponsfx';
import { honeyDrops, levelWave } from './juice';
import { ageAll, magnetWave, MAGNET_LIFE, MAX_SIPS, PULLED_SCALE, sip, SIP_LIFE, trail } from './harvest';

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
  /** Âge (s, temps réel) de la mise en scène de la montée de niveau ; négatif = rien en cours. */
  private lvlAge = -1;
  private lvlBurst = false;
  /** Compteurs pour les tests de bout en bout. */
  readonly juiceStats = { levelWaves: 0, numbers: 0, drops: 0, sips: 0, magnets: 0, trails: 0 };
  /** Âges (s) des gorgées de miel autour du héros. */
  private sips: number[] = [];
  /** Âge (s) de l'onde de l'aimant ; négatif = rien en cours. */
  private magnetAge = -1;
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
          if (this.opts.damageNumbers) {
            this.particles.number(ev.x, ev.y, ev.dmg, ev.crit);
            this.juiceStats.numbers++;
          }
          break;
        case 'kill': {
          const def = ENEMIES[ev.type];
          const n = def?.boss ? 60 : def?.elite ? 24 : 5;
          this.particles.burst(ev.x, ev.y, n, def?.boss ? '#ffcf5a' : '#8a6bb0', def?.boss ? 220 : 80, def?.boss ? 5 : 2.5);
          // Éclat de miel : gouttes dorées lumineuses et anneau, la Nuée se défait en douceur.
          const drops = honeyDrops(def?.boss ? 'boss' : def?.elite ? 'elite' : 'normal');
          this.particles.burst(ev.x, ev.y, drops, '#ffc94d', def?.boss ? 200 : 110, def?.boss ? 3.4 : 2.2, true);
          this.particles.ring(ev.x, ev.y, def?.boss ? 90 : def?.elite ? 40 : 22, 'rgba(255,214,120,0.9)', def?.boss ? 0.6 : 0.28);
          this.juiceStats.drops += drops;
          if (def?.boss) { this.shakeT = 0.6; this.flashT = 0.4; }
          break;
        }
        case 'hurt':
          this.hurtT = 0.35;
          this.shakeT = Math.max(this.shakeT, 0.15);
          break;
        case 'evolve':
          this.flashT = 0.25;
          break;
        case 'levelup':
          this.lvlAge = 0;
          this.lvlBurst = true;
          this.juiceStats.levelWaves++;
          break;
        case 'boss':
          this.shakeT = 0.5;
          break;
        case 'pickup':
          if (ev.kind === 'xp') {
            if (this.sips.length < MAX_SIPS) this.sips.push(0);
            this.juiceStats.sips++;
          } else if (ev.kind === 'magnet') {
            this.magnetAge = 0;
            this.juiceStats.magnets++;
          }
          break;
        default:
          break;
      }
    }
  }

  /**
   * `dt` : temps de simulation écoulé (0 en pause ou pendant un choix) ; `fxDt` : temps réel pour les
   * effets qui continuent pendant la montée de niveau (onde, étincelles), 0 en pause.
   */
  render(w: World, dt: number, fxDt = dt): void {
    const ctx = this.ctx;
    const pl = w.player;
    const t = w.time;
    this.particles.update(fxDt);
    if (this.lvlAge >= 0) {
      this.lvlAge += fxDt;
      if (!levelWave(this.lvlAge)) this.lvlAge = -1;
    }
    this.sips = ageAll(this.sips, fxDt, SIP_LIFE);
    if (this.magnetAge >= 0) {
      this.magnetAge += fxDt;
      if (this.magnetAge >= MAGNET_LIFE) this.magnetAge = -1;
    }
    this.shakeT = Math.max(0, this.shakeT - fxDt);
    this.hurtT = Math.max(0, this.hurtT - fxDt);
    this.flashT = Math.max(0, this.flashT - fxDt);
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
    // Traînes dorées des gouttes aspirées : la récolte file vers le héros.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (const g of w.pickups) {
      if (!g.alive || !g.pulled || g.kind !== 'xp' || Math.abs(g.x - camX) > hw + 60 || Math.abs(g.y - camY) > hh + 60) continue;
      const tr = trail(g.x, g.y, pl.x, pl.y);
      if (!tr) continue;
      const lg = ctx.createLinearGradient(g.x, g.y, tr.tx, tr.ty);
      lg.addColorStop(0, `rgba(255,214,110,${tr.alpha})`);
      lg.addColorStop(1, 'rgba(255,170,60,0)');
      ctx.strokeStyle = lg;
      ctx.lineWidth = tr.width;
      ctx.beginPath();
      ctx.moveTo(g.x, g.y);
      ctx.lineTo(tr.tx, tr.ty);
      ctx.stroke();
      this.juiceStats.trails++;
    }
    ctx.restore();
    for (const g of w.pickups) {
      if (!g.alive || Math.abs(g.x - camX) > hw + 30 || Math.abs(g.y - camY) > hh + 30) continue;
      const spr = this.bank.pickup(g.kind, g.value);
      if (g.pulled && g.kind === 'xp') {
        ctx.save();
        ctx.translate(g.x, g.y);
        ctx.scale(PULLED_SCALE, PULLED_SCALE);
        this.blit(spr, 0, 0);
        ctx.restore();
      } else this.blit(spr, g.x, g.y + (g.kind === 'xp' ? 0 : bob));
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
    this.drawLevelWave(pl.x, pl.y);
    this.drawHarvest(pl.x, pl.y, hw, hh);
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

  /** Onde dorée et colonne de lumière de la montée de niveau, centrées sur le héros. */
  private drawLevelWave(x: number, y: number): void {
    const lw = this.lvlAge >= 0 ? levelWave(this.lvlAge) : null;
    if (!lw) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // Colonne de lumière.
    if (lw.pillar > 0) {
      const pw = 46;
      const g = ctx.createLinearGradient(x, y - 260, x, y + 20);
      g.addColorStop(0, 'rgba(255,220,130,0)');
      g.addColorStop(0.7, `rgba(255,220,130,${0.55 * lw.pillar})`);
      g.addColorStop(1, `rgba(255,245,200,${0.8 * lw.pillar})`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x - pw * 0.35, y - 260);
      ctx.lineTo(x + pw * 0.35, y - 260);
      ctx.lineTo(x + pw / 2, y + 14);
      ctx.lineTo(x - pw / 2, y + 14);
      ctx.closePath();
      ctx.fill();
    }
    // Onde : anneau épais doré, puis anneau fin crème juste derrière.
    ctx.globalAlpha = lw.alpha;
    ctx.strokeStyle = '#ffc94d';
    ctx.lineWidth = 10 * lw.alpha + 2;
    ctx.beginPath();
    ctx.arc(x, y, lw.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#fff2c4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, lw.r * 0.82, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.restore();
    if (lw.flash > 0) this.flashT = Math.max(this.flashT, lw.flash * 0.5);
    if (this.lvlBurst) {
      this.lvlBurst = false;
      this.particles.burst(x, y - 10, 26, '#ffd76a', 210, 3, true);
    }
  }

  /** Gorgées de miel autour du héros et grande onde de l'aimant. */
  private drawHarvest(x: number, y: number, hw: number, hh: number): void {
    const mw = this.magnetAge >= 0 ? magnetWave(this.magnetAge, hw, hh) : null;
    if (!mw && this.sips.length === 0) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const a of this.sips) {
      const s = sip(a);
      if (!s) continue;
      ctx.globalAlpha = s.alpha;
      ctx.strokeStyle = '#ffd36a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, s.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (mw) {
      ctx.globalAlpha = mw.alpha;
      ctx.strokeStyle = '#ffc94d';
      ctx.lineWidth = mw.width;
      ctx.beginPath();
      ctx.arc(x, y, mw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#fff2c4';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, mw.r * 0.9, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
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
