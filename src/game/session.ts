import type { Audio } from '../audio/audio';
import { autopilot, bestChoice } from '../bot/autopilot';
import { introDelay, vibeFor } from '../render/juice';
import { enemyDef } from '../data/enemies';
import { stageDef } from '../data/stages';
import { weaponDef } from '../data/weapons';
import { Input } from '../input/input';
import { guideAdvance, guideStep, type GuideFlags } from '../meta/guide';
import { Renderer } from '../render/renderer';
import type { Settings } from '../save/schema';
import { banishOffer, chooseOffer, closeChest, rerollOffer, skipOffer } from '../sim/levelup';
import type { World } from '../sim/state';
import { DT, step } from '../sim/step';
import { Coach } from '../ui/coach';
import { el } from '../ui/dom';
import { Hud } from '../ui/hud';
import { chestView, levelUpView, pauseView } from '../ui/overlays';

export interface SessionHooks {
  onEnd: (w: World) => void;
  onQuit: (w: World) => void;
  persist: (w: World) => void;
  seen: (w: World) => void;
  openOptions: (onClose: () => void) => void;
  /** Une étape du premier geste guidé vient d'être apprise (à sauvegarder). */
  guideLearned: () => void;
}

export interface SessionOptions {
  bot: boolean;
  speed: number;
  settings: Settings;
  /** Drapeaux du premier geste guidé (null : pas de guide, ex. pilote automatique). */
  guide: GuideFlags | null;
}

/** Une partie en cours : boucle à pas fixe, rendu, interface et sons. */
export class Session {
  readonly world: World;
  readonly root: HTMLElement;
  private renderer: Renderer;
  private hud: Hud;
  private input: Input;
  private coach: Coach;
  private modal: HTMLElement;
  private raf = 0;
  private last = 0;
  private acc = 0;
  private paused = false;
  private shownPhase = '';
  private saveT = 0;
  private botT = 0;
  private ended = false;
  /** Temps réel écoulé depuis l'entrée dans la phase de montée de niveau (mise en scène avant les cartes). */
  private introT = 0;
  private readonly reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(parent: HTMLElement, world: World, private audio: Audio, private hooks: SessionHooks, private opts: SessionOptions) {
    this.world = world;
    world.events = [];
    this.root = el('div', 'game');
    this.root.dataset.testid = 'jeu';
    const canvas = el('canvas', 'view');
    const stick = el('div', 'stick');
    const knob = el('div', 'knob');
    stick.appendChild(knob);
    this.modal = el('div', 'modal hidden');
    this.root.append(canvas, stick, this.modal);
    parent.appendChild(this.root);
    this.renderer = new Renderer(canvas, world);
    this.applySettings(opts.settings);
    this.hud = new Hud(this.root, () => this.togglePause());
    this.coach = new Coach(this.root);
    this.input = new Input(canvas, stick, knob);
    this.input.setMode(opts.settings.joystick);
    this.input.onPause = () => this.togglePause();
    if (opts.bot) this.input.override = () => autopilot(this.world);
    this.renderer.resize(world);
    window.addEventListener('resize', this.onResize);
    document.addEventListener('visibilitychange', this.onVisibility);
    audio.startMusic(stageDef(world.stage).music);
    if (world.time < 1) this.hud.showWarning(`${stageDef(world.stage).name} · tiens 15 minutes`);
  }

  get juice(): { levelWaves: number; numbers: number; drops: number } {
    return { ...this.renderer.juiceStats };
  }

  applySettings(s: Settings): void {
    this.opts.settings = s;
    this.renderer.opts = { shake: s.shake, damageNumbers: s.damageNumbers, quality: s.quality };
    this.input?.setMode(s.joystick);
  }

  start(): void {
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.loop);
  }

  private onResize = (): void => {
    this.renderer.resize(this.world);
  };

  private onVisibility = (): void => {
    if (document.hidden) {
      if (this.world.phase === 'play' && !this.paused) this.togglePause();
      this.hooks.persist(this.world);
    }
  };

  private loop = (now: number): void => {
    this.raf = requestAnimationFrame(this.loop);
    const real = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    const w = this.world;
    const t0 = performance.now();
    if (!this.paused && w.phase === 'play') {
      this.acc += real * this.opts.speed;
      let steps = 0;
      const maxSteps = Math.max(8, Math.ceil(this.opts.speed * 8));
      while (this.acc >= DT && steps < maxSteps && w.phase === 'play') {
        step(w, this.input.vector());
        this.handleEvents();
        this.acc -= DT;
        steps++;
      }
      if (steps >= maxSteps) this.acc = 0;
      this.saveT += real;
      if (this.saveT > 15) {
        this.saveT = 0;
        this.hooks.seen(w);
        this.hooks.persist(w);
      }
    }
    this.syncPhase(real);
    this.syncGuide();
    this.renderer.render(w, this.paused || w.phase !== 'play' ? 0 : real, this.paused ? 0 : real);
    this.hud.update(w, real);
    this.renderer.frameTime(performance.now() - t0, w);
  };

  private handleEvents(): void {
    const w = this.world;
    if (w.events.length === 0) return;
    this.renderer.consume(w.events);
    let kills = 0;
    for (const ev of w.events) {
      switch (ev.k) {
        case 'kill': kills++; break;
        case 'hit': this.audio.play('hit', 0.9 + Math.random() * 0.3); break;
        case 'pickup': this.audio.play(ev.kind === 'xp' ? 'gem' : ev.kind === 'gold' ? 'gold' : 'chest', 1 + Math.min(0.6, (w.player.xp / w.player.xpNext) * 0.6)); break;
        case 'hurt': this.audio.play('hurt'); this.buzz('hurt'); break;
        case 'levelup': this.audio.play('levelup'); this.buzz('levelup'); this.hud.levelPop(); break;
        case 'chest': this.audio.play('chest'); this.buzz('chest'); break;
        case 'evolve': this.audio.play('evolve'); this.buzz('evolve'); this.hud.showWarning(`Évolution : ${weaponDef(ev.id).name} !`); break;
        case 'boss': this.audio.play('boss'); this.buzz('boss'); this.hud.showWarning(`${enemyDef(ev.id).name} approche !`); break;
        case 'bossDown': this.buzz('bossDown'); this.hud.showWarning(`${enemyDef(ev.id).name} est vaincue !`.replace('Bourdon de Ronces est vaincue', 'Bourdon de Ronces est vaincu')); break;
        case 'revive': this.hud.showWarning('La ruche te relève !'); break;
        case 'warn': this.hud.showWarning(ev.text); break;
        default: break;
      }
    }
    if (kills) this.audio.play('kill', 0.8 + Math.random() * 0.4);
    w.events.length = 0;
  }

  /** Vibration du téléphone (réglage « Vibrations », jamais pour le pilote automatique). */
  private buzz(kind: Parameters<typeof vibeFor>[0]): void {
    if (this.opts.bot || !this.opts.settings.vibrations) return;
    try {
      navigator.vibrate?.(vibeFor(kind));
    } catch {
      /* navigateur sans vibration */
    }
  }

  /** Premier geste guidé : la main suit l'étape en cours et s'efface pour de bon une fois le geste fait. */
  private syncGuide(): void {
    const flags = this.opts.guide;
    if (!flags) return;
    const w = this.world;
    let push = 0;
    if (!this.paused && this.coach.step === 'deplacer') {
      const v = this.input.vector();
      push = Math.hypot(v.x, v.y);
    }
    if (guideAdvance(flags, this.coach.step, w.phase, push)) this.hooks.guideLearned();
    this.coach.show(this.paused ? null : guideStep(flags, w.phase), this.modal);
  }

  /** Affiche la bonne fenêtre selon la phase du monde (montée, coffre, fin). */
  private syncPhase(real: number): void {
    const w = this.world;
    const key = w.phase + (w.phase === 'levelup' ? w.offer.map((o) => JSON.stringify(o)).join() + w.player.rerolls + w.player.banishes : '');
    if (this.opts.bot && (w.phase === 'levelup' || w.phase === 'chest')) {
      this.botT += real;
      if (this.botT > 0.25) {
        this.botT = 0;
        if (w.phase === 'levelup') chooseOffer(w, bestChoice(w));
        else closeChest(w);
      }
    }
    if (w.phase === 'levelup' && !this.shownPhase.startsWith('levelup')) {
      // Mise en scène : l'onde dorée se déploie un instant avant que les cartes s'ouvrent.
      if (!this.paused) this.introT += real;
      if (this.introT < introDelay(this.reduced, this.opts.bot)) return;
    }
    if (w.phase !== 'levelup') this.introT = 0;
    if (key === this.shownPhase || this.paused) return;
    this.shownPhase = key;
    if (w.phase === 'levelup') {
      this.showModal(levelUpView(w, {
        choose: (i) => { this.audio.play('click'); chooseOffer(w, i); },
        reroll: () => { rerollOffer(w); },
        banish: (i) => { banishOffer(w, i); },
        skip: () => { skipOffer(w); },
      }));
    } else if (w.phase === 'chest') {
      this.showModal(chestView(w, () => { this.audio.play('click'); closeChest(w); }));
    } else if ((w.phase === 'dead' || w.phase === 'victory') && !this.ended) {
      this.ended = true;
      this.hideModal();
      this.audio.play(w.phase === 'victory' ? 'victory' : 'death');
      this.audio.stopMusic();
      window.setTimeout(() => this.hooks.onEnd(w), 900);
    } else if (w.phase === 'play') {
      this.hideModal();
    }
  }

  private showModal(content: HTMLElement): void {
    this.modal.innerHTML = '';
    this.modal.appendChild(content);
    this.modal.classList.remove('hidden');
    this.input.reset();
    this.coach.invalidate();
  }

  private hideModal(): void {
    this.modal.classList.add('hidden');
    this.modal.innerHTML = '';
  }

  /** Où en est la partie (bouton retour du téléphone). */
  etat(): 'play' | 'paused' | 'levelup' | 'chest' | 'end' {
    const p = this.world.phase;
    if (this.paused) return 'paused';
    return p === 'play' || p === 'levelup' || p === 'chest' ? p : 'end';
  }

  /** Referme le coffre ouvert (bouton retour du téléphone), comme son bouton. */
  fermerCoffre(): void {
    if (this.world.phase !== 'chest') return;
    this.audio.play('click');
    closeChest(this.world);
  }

  togglePause(): void {
    const w = this.world;
    if (w.phase !== 'play' && !this.paused) return;
    this.paused = !this.paused;
    if (this.paused) {
      this.hooks.persist(w);
      this.showModal(pauseView(w, () => this.togglePause(), () => this.quit(), () => this.hooks.openOptions(() => {
        this.paused = false;
        this.togglePause();
      })));
    } else {
      this.shownPhase = '';
      this.hideModal();
      this.last = performance.now();
    }
  }

  private quit(): void {
    this.paused = false;
    this.world.phase = 'dead';
    this.ended = true;
    this.hideModal();
    this.audio.stopMusic();
    this.hooks.onQuit(this.world);
  }

  destroy(): void {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.root.remove();
  }
}
