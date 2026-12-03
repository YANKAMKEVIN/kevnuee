import { formatTime } from '../core/math';
import { enemyDef } from '../data/enemies';
import type { World } from '../sim/state';
import { $, el, fmt } from './dom';
import { iconUrl } from './icons';

/** Interface de jeu en DOM, mise à jour au plus 12 fois par seconde. */
export class Hud {
  readonly root: HTMLElement;
  private xp: HTMLElement;
  private level: HTMLElement;
  private timer: HTMLElement;
  private kills: HTMLElement;
  private gold: HTMLElement;
  private hp: HTMLElement;
  private slots: HTMLElement;
  private boss: HTMLElement;
  private bossFill: HTMLElement;
  private bossName: HTMLElement;
  private warn: HTMLElement;
  private lastKey = '';
  private acc = 0;
  private warnT = 0;

  constructor(parent: HTMLElement, onPause: () => void) {
    this.root = el('div', 'hud');
    this.root.innerHTML = `
      <div class="xpbar"><div class="xpfill"></div><span class="lvl">Niv. 1</span></div>
      <div class="hudrow">
        <div class="hudleft"><div class="hpbar"><div class="hpfill"></div></div><div class="slots"></div></div>
        <div class="timer" data-testid="timer">00:00</div>
        <div class="hudright"><span class="kills">0</span><span class="gold">0</span>
        <button class="pausebtn" aria-label="Pause" data-testid="pause">❚❚</button></div>
      </div>
      <div class="bossbar hidden"><span class="bossname"></span><div class="bosstrack"><div class="bossfill"></div></div></div>
      <div class="warn"></div>`;
    parent.appendChild(this.root);
    this.xp = $('.xpfill', this.root);
    this.level = $('.lvl', this.root);
    this.timer = $('.timer', this.root);
    this.kills = $('.kills', this.root);
    this.gold = $('.gold', this.root);
    this.hp = $('.hpfill', this.root);
    this.slots = $('.slots', this.root);
    this.boss = $('.bossbar', this.root);
    this.bossFill = $('.bossfill', this.root);
    this.bossName = $('.bossname', this.root);
    this.warn = $('.warn', this.root);
    $('.pausebtn', this.root).addEventListener('click', (e) => {
      e.stopPropagation();
      onPause();
    });
    $('.pausebtn', this.root).addEventListener('pointerdown', (e) => e.stopPropagation());
  }

  /** Montée de niveau : la barre d'expérience et l'étiquette « Niv. » éclatent en doré. */
  levelPop(): void {
    const bar = this.xp.parentElement;
    if (!bar) return;
    bar.classList.remove('lvl-pop');
    void bar.offsetWidth;
    bar.classList.add('lvl-pop');
  }

  showWarning(text: string): void {
    this.warn.textContent = text;
    this.warn.classList.remove('show');
    void this.warn.offsetWidth;
    this.warn.classList.add('show');
    this.warnT = 2.6;
  }

  update(w: World, dt: number): void {
    const p = w.player;
    const fill = Math.min(1, p.xp / p.xpNext);
    this.xp.style.transform = `scaleX(${fill})`;
    this.xp.parentElement?.classList.toggle('xp-near', fill >= 0.85);
    this.hp.style.transform = `scaleX(${Math.max(0, p.hp / p.stats.maxHp)})`;
    if (this.warnT > 0) {
      this.warnT -= dt;
      if (this.warnT <= 0) this.warn.classList.remove('show');
    }
    this.acc += dt;
    if (this.acc < 0.08) return;
    this.acc = 0;
    this.level.textContent = `Niv. ${p.level}`;
    this.timer.textContent = formatTime(w.time);
    this.timer.classList.toggle('final', w.time >= 840);
    this.kills.textContent = fmt(w.kills);
    this.gold.textContent = fmt(w.gold);
    const key = p.weapons.map((o) => o.id + o.level).join() + '|' + p.passives.map((o) => o.id + o.level).join();
    if (key !== this.lastKey) {
      this.lastKey = key;
      this.slots.innerHTML = '';
      const row1 = el('div', 'slotrow');
      const row2 = el('div', 'slotrow');
      for (const o of p.weapons) row1.appendChild(this.slot(iconUrl('weapon', o.id, 48), o.evolved ? '★' : String(o.level)));
      for (const o of p.passives) row2.appendChild(this.slot(iconUrl('passive', o.id, 48), String(o.level)));
      this.slots.append(row1, row2);
    }
    const boss = w.enemies.find((e) => e.alive && e.boss);
    this.boss.classList.toggle('hidden', !boss);
    if (boss) {
      this.bossName.textContent = w.bossAlive ? enemyDef(w.bossAlive).name : '';
      this.bossFill.style.transform = `scaleX(${Math.max(0, boss.hp / boss.maxHp)})`;
    }
  }

  private slot(src: string, badge: string): HTMLElement {
    const s = el('div', 'slot');
    const img = el('img');
    img.src = src;
    img.alt = '';
    s.append(img, el('b', '', badge));
    return s;
  }
}
