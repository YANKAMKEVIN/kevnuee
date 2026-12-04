import { formatTime } from '../core/math';
import { enemyDef } from '../data/enemies';
import type { World } from '../sim/state';
import { $, el, fmt } from './dom';
import { iconUrl } from './icons';
import { CellGauge, glyph } from './ruche';

/** Interface de jeu en DOM, mise à jour au plus 12 fois par seconde. */
export class Hud {
  readonly root: HTMLElement;
  /** Jauges à cellules : le miel de l'expérience, la gelée de la vie, la marée violette du boss. */
  private xp = new CellGauge(12, 'xp', 'Expérience');
  private hp = new CellGauge(6, 'vie', 'Vie');
  private bossHp = new CellGauge(10, 'nuee', 'Vie du boss');
  private bar: HTMLElement;
  private level: HTMLElement;
  private timer: HTMLElement;
  private kills: HTMLElement;
  private gold: HTMLElement;
  private slots: HTMLElement;
  private boss: HTMLElement;
  private bossName: HTMLElement;
  private warn: HTMLElement;
  private lastKey = '';
  private acc = 0;
  private warnT = 0;

  constructor(parent: HTMLElement, onPause: () => void) {
    this.root = el('div', 'hud');
    this.root.innerHTML = `
      <div class="xpbar"><span class="lvl">Niv. 1</span></div>
      <div class="hudrow">
        <div class="hudleft"><div class="slots"></div></div>
        <div class="timer" data-testid="timer">00:00</div>
        <div class="hudright"><span class="compte">${glyph('nuee')}<span class="kills">0</span></span><span class="compte">${glyph('goutte')}<span class="gold">0</span></span>
        <button class="pausebtn" type="button" aria-label="Pause" data-testid="pause">${glyph('pause')}</button></div>
      </div>
      <div class="bossbar hidden"><span class="bossname"></span></div>
      <div class="warn"></div>`;
    parent.appendChild(this.root);
    this.bar = $('.xpbar', this.root);
    this.bar.appendChild(this.xp.root);
    $('.hudleft', this.root).prepend(this.hp.root);
    this.level = $('.lvl', this.root);
    this.timer = $('.timer', this.root);
    this.kills = $('.kills', this.root);
    this.gold = $('.gold', this.root);
    this.slots = $('.slots', this.root);
    this.boss = $('.bossbar', this.root);
    this.boss.appendChild(this.bossHp.root);
    this.bossName = $('.bossname', this.root);
    this.warn = $('.warn', this.root);
    $('.pausebtn', this.root).addEventListener('click', (e) => {
      e.stopPropagation();
      onPause();
    });
    $('.pausebtn', this.root).addEventListener('pointerdown', (e) => e.stopPropagation());
  }

  /** Montée de niveau : les cellules d'expérience et l'étiquette « Niv. » éclatent. */
  levelPop(): void {
    const bar = this.bar;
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
    this.xp.set(fill);
    this.bar.classList.toggle('xp-near', fill >= 0.85);
    this.hp.set(p.hp / p.stats.maxHp);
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
      this.bossHp.set(boss.hp / boss.maxHp);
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
