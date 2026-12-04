import { ACHIEVEMENTS } from '../data/achievements';
import { ENEMIES } from '../data/enemies';
import { PASSIVES } from '../data/passives';
import { SHOP } from '../data/shop';
import { BASE_WEAPONS, EVOLVED_WEAPONS } from '../data/weapons';
import { passiveDef } from '../data/passives';
import { nextCost } from '../meta/progress';
import type { SaveData, Settings } from '../save/schema';
import { art, button, el, esc, fmt } from './dom';
import { iconUrl } from './icons';
import { cellLabel, glyph } from './ruche';

export function shopView(save: SaveData, buy: (id: string) => void, refund: () => void, back: () => void): HTMLElement {
  const v = el('div', 'screen list-screen');
  v.dataset.testid = 'ecran-boutique';
  v.appendChild(el('h2', 'screen-title', 'La Ruche'));
  v.appendChild(el('p', 'screen-sub', `Le miel récolté renforce la garde pour toutes les nuits à venir. <b class="honey">${glyph('goutte')}${fmt(save.gold)}</b>`));
  const grid = el('div', 'shop-grid');
  for (const item of SHOP) {
    const rank = save.shop[item.id] ?? 0;
    const cost = nextCost(save, item.id);
    const card = el('button', `shop-card ${cost === null ? 'maxed' : save.gold < cost ? 'poor' : ''}`);
    card.type = 'button';
    card.dataset.testid = `achat-${item.id}`;
    const pips = Array.from({ length: item.maxRank }, (_, i) => `<i class="${i < rank ? 'on' : ''}"></i>`).join('');
    card.innerHTML = `<strong>${esc(item.name)}</strong><span>${esc(item.desc)}</span><div class="pips">${pips}</div><b class="cost">${cost === null ? '✦ Maximum' : `${glyph('goutte')}${fmt(cost)}`}</b>${cost !== null && save.gold < cost ? `<span class="lack">Il manque ${fmt(cost - save.gold)} miel</span>` : ''}`;
    card.addEventListener('click', () => buy(item.id));
    grid.appendChild(card);
  }
  v.appendChild(grid);
  const row = el('div', 'row');
  row.append(button('Rembourser tout', 'small', refund, 'rembourser'), button(cellLabel('retour', 'Retour'), 'back', back, 'retour-menu'));
  v.appendChild(row);
  return v;
}

export function grimoireView(save: SaveData, back: () => void): HTMLElement {
  const v = el('div', 'screen list-screen');
  v.dataset.testid = 'ecran-grimoire';
  v.appendChild(el('h2', 'screen-title', 'Grimoire'));
  const tabs = el('div', 'tabs');
  const body = el('div', 'tab-body');
  const show = (which: string): void => {
    for (const b of tabs.querySelectorAll('button')) b.classList.toggle('on', b.dataset.tab === which);
    body.innerHTML = '';
    if (which === 'succes') {
      for (const a of ACHIEVEMENTS) {
        const ok = save.achievements.includes(a.id);
        body.appendChild(el('div', `ach ${ok ? 'ok' : ''}`, `<b>${ok ? '✦' : '◇'} ${esc(a.name)}</b><span>${esc(a.desc)}</span>${a.reward ? `<em>${esc(a.reward)}</em>` : ''}`));
      }
    } else if (which === 'histoire') {
      body.appendChild(el('div', 'story', `<p class="kicker">Il y a trois nuits</p>
        <p>Une gelée noire est tombée sur les prairies de Vergelune. Avec elle est venue <b>la Nuée</b> : des millions d'ailes sombres qui fanent tout ce qui brille.</p>
        <p>Seule la Ruche-Mère résiste encore. Ses derniers gardiens, les <b>Apiculteurs de l'Aube</b>, doivent tenir quinze minutes chaque nuit, le temps que le soleil revienne.</p>`));
    } else if (which === 'nuee') {
      for (const e of ENEMIES) {
        const seen = save.seenEnemies.includes(e.id) || save.life.bossesKilled.includes(e.id);
        const card = el('div', `beast ${seen ? '' : 'unknown'} ${e.boss ? 'boss' : ''}`);
        if (e.boss) card.style.setProperty('--art', `url(${art(e.id === 'mere' ? 'merenuee' : e.id)})`);
        card.innerHTML = seen ? `<div class="beast-art"></div><b>${esc(e.name)}</b><span>${esc(e.lore)}</span><small>${e.hp} PV · ${e.boss ? 'Boss' : e.elite ? 'Élite' : `${e.xp} miel`}</small>` : `<b>???</b><span>Pas encore rencontré.</span>`;
        body.appendChild(card);
      }
    } else {
      for (const wd of BASE_WEAPONS) {
        const evo = EVOLVED_WEAPONS.find((x) => x.id === wd.evolution?.into);
        const known = !!evo && save.life.evolutions.includes(evo.id);
        const partner = wd.evolution ? passiveDef(wd.evolution.passive).name : '';
        body.appendChild(el('div', 'recipe', `<img src="${iconUrl('weapon', wd.id, 64)}" alt=""><span>+</span><img src="${iconUrl('passive', wd.evolution?.passive ?? 'gelee', 64)}" alt=""><span>→</span>
          ${evo && known ? `<img src="${iconUrl('weapon', evo.id, 64)}" alt="">` : '<i class="mystery">?</i>'}<div><b>${esc(wd.name)}</b><small>avec ${esc(partner)}${evo && known ? ` → ${esc(evo.name)}` : ''}</small></div>`));
      }
      body.appendChild(el('p', 'screen-sub wide', `Talents : ${PASSIVES.map((p) => esc(p.name)).join(' · ')}`));
    }
  };
  for (const [id, label] of [['succes', 'Succès'], ['nuee', 'La Nuée'], ['recettes', 'Évolutions'], ['histoire', 'Histoire']] as const) {
    const b = button(label, 'tab', () => show(id));
    b.dataset.tab = id;
    tabs.appendChild(b);
  }
  v.append(tabs, body);
  const life = save.life;
  v.appendChild(el('p', 'screen-sub', `${fmt(life.kills)} ennemis vaincus · ${life.runs} parties · ${life.victories} aubes · niveau max ${life.bestLevel}`));
  v.appendChild(button(cellLabel('retour', 'Retour'), 'back', back, 'retour-menu'));
  show('succes');
  return v;
}

export function optionsView(s: Settings, change: (s: Settings) => void, back: () => void, wipe: () => void): HTMLElement {
  const v = el('div', 'screen list-screen options');
  v.dataset.testid = 'ecran-options';
  v.appendChild(el('h2', 'screen-title', 'Options'));
  const form = el('div', 'opt-form');
  const range = (label: string, key: 'music' | 'sfx'): void => {
    const row = el('label', 'opt', `<span>${label}</span>`);
    const input = el('input');
    input.type = 'range';
    input.min = '0';
    input.max = '1';
    input.step = '0.05';
    input.value = String(s[key]);
    input.addEventListener('input', () => change({ ...s, [key]: Number(input.value) }));
    row.appendChild(input);
    form.appendChild(row);
  };
  const toggle = (label: string, key: 'shake' | 'damageNumbers' | 'vibrations'): void => {
    const row = el('label', 'opt', `<span>${label}</span>`);
    const input = el('input');
    input.type = 'checkbox';
    input.checked = s[key];
    input.addEventListener('change', () => change({ ...s, [key]: input.checked }));
    row.appendChild(input);
    form.appendChild(row);
  };
  const select = <K extends 'joystick' | 'quality'>(label: string, key: K, opts: [Settings[K], string][]): void => {
    const row = el('label', 'opt', `<span>${label}</span>`);
    const sel = el('select');
    for (const [val, txt] of opts) {
      const o = el('option', '', esc(txt));
      o.value = String(val);
      o.selected = s[key] === val;
      sel.appendChild(o);
    }
    sel.addEventListener('change', () => change({ ...s, [key]: sel.value as Settings[K] }));
    row.appendChild(sel);
    form.appendChild(row);
  };
  range('Musique', 'music');
  range('Effets sonores', 'sfx');
  toggle('Secousses d’écran', 'shake');
  toggle('Nombres de dégâts', 'damageNumbers');
  toggle('Vibrations', 'vibrations');
  select('Joystick tactile', 'joystick', [['flottant', 'Flottant (sous le pouce)'], ['fixe', 'Fixe (en bas à gauche)']]);
  select('Qualité graphique', 'quality', [['auto', 'Automatique'], ['haute', 'Haute'], ['economie', 'Économie de batterie']]);
  v.appendChild(form);
  const row = el('div', 'row');
  row.append(button('Effacer la progression', 'danger small', wipe), button(cellLabel('retour', 'Retour'), 'back', back, 'retour-menu'));
  v.appendChild(row);
  return v;
}
