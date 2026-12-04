import { Audio } from '../audio/audio';
import { applyRun, buy, recordSeen, refundAll, runConfig, summarize } from '../meta/progress';
import { load, save as writeSave, type Store } from '../save/save';
import { defaultSave, type SaveData, type Settings } from '../save/schema';
import { createWorld } from '../sim/create';
import type { World } from '../sim/state';
import { el } from '../ui/dom';
import { titleView } from '../ui/accueil';
import { heroView, stageView } from '../ui/menus';
import { grimoireView, optionsView, shopView } from '../ui/menus2';
import { resultsView } from '../ui/overlays';
import { Session } from './session';
import type { ActionRetour, EtatRetour } from '../native/retour';

export interface AppOptions {
  store: Store;
  bot: boolean;
  speed: number;
  seed: number | null;
  version: string;
}

/** Enchaînement des écrans, sauvegarde et parties. */
export class App {
  private save: SaveData;
  private screen: HTMLElement;
  private session: Session | null = null;
  private audio = new Audio();
  private hero = 'mielle';
  /** Écran affiché et ce que fait son bouton « Retour » (repris par le bouton retour du téléphone). */
  private ecran: 'title' | 'menu' | 'results' = 'title';
  private backFn: () => void = () => {};

  constructor(private root: HTMLElement, private opts: AppOptions) {
    this.save = load(opts.store).data;
    this.hero = this.save.lastHero;
    this.screen = el('div', 'screens');
    root.appendChild(this.screen);
    this.audio.setVolumes(this.save.settings.sfx, this.save.settings.music);
    const unlock = (): void => this.audio.unlock();
    root.addEventListener('pointerdown', unlock);
    root.addEventListener('keydown', unlock);
    this.title();
  }

  get data(): SaveData {
    return this.save;
  }

  /** Compteurs du retour de jeu (tests de bout en bout). */
  get juice(): { levelWaves: number; numbers: number; drops: number } | null {
    return this.session?.juice ?? null;
  }

  get world(): World | null {
    return this.session?.world ?? null;
  }

  private persist(): void {
    writeSave(this.opts.store, this.save);
  }

  private show(v: HTMLElement, back: (() => void) | null = null, ecran: 'title' | 'menu' | 'results' = 'menu'): void {
    this.ecran = ecran;
    this.backFn = back ?? (() => this.title());
    this.screen.innerHTML = '';
    this.screen.appendChild(v);
    this.screen.classList.remove('hidden');
    this.audio.play('click');
  }

  title(): void {
    this.show(titleView(this.save, {
      // Toute première partie : on entre directement en jeu, la main fantôme fait le reste.
      play: () => {
        if (this.save.life.runs > 0 || this.opts.bot) return this.heroes();
        this.hero = this.save.lastHero;
        this.startRun(this.save.lastStage);
      },
      resume: this.save.run ? () => this.resume() : null,
      shop: () => this.shop(),
      grimoire: () => this.show(grimoireView(this.save, () => this.title())),
      options: () => this.options(() => this.title()),
    }, this.opts.version), null, 'title');
  }

  private heroes(): void {
    this.show(heroView(this.save, (id) => {
      this.hero = id;
      this.save.lastHero = id;
      this.show(stageView(this.save, (stage) => this.startRun(stage), () => this.heroes()), () => this.heroes());
    }, () => this.title()), () => this.title());
  }

  private shop(): void {
    this.show(shopView(this.save, (id) => {
      if (buy(this.save, id)) {
        this.persist();
        this.audio.play('gold');
      }
      this.shop();
    }, () => {
      refundAll(this.save);
      this.persist();
      this.shop();
    }, () => this.title()), () => this.title());
  }

  private options(back: () => void): void {
    this.show(optionsView(this.save.settings, (s: Settings) => {
      this.save.settings = s;
      this.audio.setVolumes(s.sfx, s.music);
      this.session?.applySettings(s);
      this.persist();
    }, back, () => {
      if (!window.confirm('Effacer toute la progression ?')) return;
      this.save = defaultSave();
      this.persist();
      this.title();
    }), back);
  }

  startRun(stage: string): void {
    this.save.lastStage = stage;
    const seed = this.opts.seed ?? (Math.random() * 2 ** 31) | 0;
    const w = createWorld(runConfig(this.save, this.hero, stage, seed));
    this.save.run = w;
    this.persist();
    this.launch(w);
  }

  private resume(): void {
    const w = this.save.run;
    if (w) this.launch(w);
  }

  private launch(w: World): void {
    this.screen.classList.add('hidden');
    this.screen.innerHTML = '';
    this.session?.destroy();
    this.session = new Session(this.root, w, this.audio, {
      onEnd: (world) => this.finish(world),
      onQuit: (world) => this.finish(world, true),
      persist: (world) => {
        if (world.phase === 'dead' || world.phase === 'victory') return;
        recordSeen(this.save, world);
        this.save.run = world;
        this.persist();
      },
      seen: (world) => recordSeen(this.save, world),
      guideLearned: () => this.persist(),
      openOptions: (close) => {
        this.options(() => {
          this.screen.classList.add('hidden');
          close();
        });
      },
    }, { bot: this.opts.bot, speed: this.opts.speed, settings: this.save.settings, guide: this.opts.bot ? null : this.save.guide });
    this.session.start();
  }

  private finish(w: World, quit = false): void {
    recordSeen(this.save, w);
    const out = applyRun(this.save, summarize(w));
    this.persist();
    const stage = w.stage;
    const panel = resultsView(w, out, this.save, quit, () => {
      this.session?.destroy();
      this.session = null;
      this.title();
    }, () => {
      this.session?.destroy();
      this.session = null;
      this.startRun(stage);
    });
    const wrap = el('div', 'screen results-screen');
    wrap.appendChild(panel);
    this.screen.innerHTML = '';
    this.screen.appendChild(wrap);
    this.screen.classList.remove('hidden');
    this.ecran = 'results';
    this.backFn = () => {
      this.session?.destroy();
      this.session = null;
      this.title();
    };
  }

  // ——— Appli Android (voir native/retour.ts) ———

  etatRetour(): EtatRetour {
    if (this.session && this.screen.classList.contains('hidden')) return { ecran: 'game', partie: this.session.etat() };
    return { ecran: this.ecran, partie: 'end' };
  }

  retour(a: Exclude<ActionRetour, 'quitter'>): void {
    if (a === 'ecran' || a === 'titre') this.backFn();
    else if (a === 'pause' || a === 'reprendre') this.session?.togglePause();
    else if (a === 'coffre') this.session?.fermerCoffre();
  }

  /** L'appli passe derrière (true) ou revient (false) : partie en pause, son coupé, partie sauvegardée. */
  veille(active: boolean): void {
    this.audio.veille(active);
    if (!active) return;
    if (this.session?.etat() === 'play') this.session.togglePause();
    else if (this.save.run) this.persist();
  }
}
