import { formatTime } from '../core/math';
import { ACHIEVEMENTS } from '../data/achievements';
import { heroDef } from '../data/heroes';
import { passiveDef } from '../data/passives';
import { stageDef } from '../data/stages';
import { weaponDef } from '../data/weapons';
import { endingButtons, endingOf, endingTitle, nextReward, performanceLine } from '../meta/praise';
import type { RunOutcome } from '../meta/progress';
import type { SaveData } from '../save/schema';
import type { World } from '../sim/state';
import { art, button, el, esc, fmt } from './dom';
import { iconUrl } from './icons';
import { glyph } from './ruche';
import { choiceText, evolutionHint } from './text';
import { cardTone } from '../render/juice';

export interface LevelUpActions {
  choose: (i: number) => void;
  reroll: () => void;
  banish: (i: number) => void;
  skip: () => void;
}

export function levelUpView(w: World, a: LevelUpActions): HTMLElement {
  const p = w.player;
  const box = el('div', 'panel levelup');
  box.appendChild(el('div', 'levelup-rays'));
  box.dataset.testid = 'levelup';
  box.appendChild(el('h2', 'title-deco', `Niveau ${p.level - w.pendingLevels + 1}`));
  box.appendChild(el('p', 'sub', 'La ruche t’offre un présent. Choisis :'));
  let banishMode = false;
  const list = el('div', 'choices');
  w.offer.forEach((c, i) => {
    const t = choiceText(c);
    const card = el('button', `choice tone-${cardTone(c.kind, 'level' in c ? Number(c.level) : 1)}`);
    card.type = 'button';
    card.style.setProperty('--i', String(i));
    card.dataset.testid = `choix-${i}`;
    const icon = t.icon ? `<img src="${iconUrl(t.icon, t.id, 96)}" alt="">` : `<span class="bonus-icon">${glyph(t.id === 'gold' ? 'goutte' : 'essaim')}</span>`;
    const hint = c.kind === 'weapon' && c.level === 1 ? `<small class="hint">${esc(evolutionHint(c.id))}</small>` : '';
    card.innerHTML = `${icon}<div class="ctext"><span class="tag ${t.tag.startsWith('Nouv') ? 'new' : ''}">${esc(t.tag)}</span><strong>${esc(t.name)}</strong><span>${esc(t.desc)}</span>${hint}</div>`;
    card.addEventListener('click', () => (banishMode ? a.banish(i) : a.choose(i)));
    list.appendChild(card);
  });
  box.appendChild(list);
  const tools = el('div', 'tools');
  if (p.rerolls > 0) tools.appendChild(button(`Relancer (${p.rerolls})`, 'small', a.reroll, 'relancer'));
  if (p.banishes > 0) {
    const b = button(`Bannir (${p.banishes})`, 'small', () => {
      banishMode = !banishMode;
      box.classList.toggle('banishing', banishMode);
    });
    tools.appendChild(b);
  }
  if (p.skips > 0) tools.appendChild(button(`Passer (${p.skips})`, 'small', a.skip));
  if (tools.childElementCount) box.appendChild(tools);
  return box;
}

export function chestView(w: World, onClose: () => void): HTMLElement {
  const box = el('div', 'panel chest');
  box.dataset.testid = 'coffre';
  box.appendChild(el('div', 'chest-glow'));
  box.appendChild(el('h2', 'title-deco', 'Coffre de la ruche'));
  const list = el('div', 'loot');
  for (const it of w.chest?.items ?? []) {
    const row = el('div', `loot-item ${it.kind === 'evolve' ? 'evolve' : ''}`);
    const isW = it.kind === 'evolve' || it.kind === 'weapon';
    const name = isW ? weaponDef(it.id).name : it.kind === 'passive' ? passiveDef(it.id).name : 'Miel';
    const label = it.kind === 'evolve' ? 'ÉVOLUTION !' : `Niveau ${it.level}`;
    row.innerHTML = `<img src="${iconUrl(isW ? 'weapon' : 'passive', it.id, 96)}" alt=""><div><span class="tag">${label}</span><strong>${esc(name)}</strong>${it.kind === 'evolve' ? `<span>${esc(weaponDef(it.id).desc)}</span>` : ''}</div>`;
    list.appendChild(row);
  }
  box.appendChild(list);
  box.appendChild(el('p', 'gold-line', `${glyph('goutte')}+${fmt(w.chest?.gold ?? 0)} miel`));
  box.appendChild(button('Continuer', 'primary', onClose, 'coffre-ok'));
  return box;
}

export function pauseView(w: World, resume: () => void, quit: () => void, options: () => void): HTMLElement {
  const box = el('div', 'panel pause');
  box.dataset.testid = 'pause-panel';
  box.appendChild(el('h2', 'title-deco', 'Pause'));
  const st = stageDef(w.stage);
  box.appendChild(el('p', 'sub', `${esc(heroDef(w.hero).name)} · ${esc(st.name)} · ${formatTime(w.time)}`));
  const grid = el('div', 'pause-grid');
  for (const o of w.player.weapons) {
    grid.appendChild(el('div', 'pause-item', `<img src="${iconUrl('weapon', o.id, 64)}" alt=""><span>${esc(weaponDef(o.id).name)}<br><small>${o.evolved ? 'Évoluée' : `Niv. ${o.level}`} · ${fmt(o.damage)} dégâts</small></span>`));
  }
  for (const o of w.player.passives) {
    grid.appendChild(el('div', 'pause-item', `<img src="${iconUrl('passive', o.id, 64)}" alt=""><span>${esc(passiveDef(o.id).name)}<br><small>Niv. ${o.level}</small></span>`));
  }
  box.appendChild(grid);
  const row = el('div', 'row');
  row.append(button('Reprendre', 'primary', resume, 'reprendre'), button('Options', '', options), button('Abandonner', 'danger', quit, 'abandonner'));
  box.appendChild(row);
  return box;
}

export function resultsView(w: World, out: RunOutcome, save: SaveData, quit: boolean, onDone: () => void, onRetry: () => void): HTMLElement {
  const ending = endingOf(w, quit);
  const box = el('div', `panel results file ${ending === 'victoire' ? 'win' : 'lose'}`);
  box.dataset.testid = 'resultats';
  box.dataset.fin = ending;
  const st = stageDef(w.stage);
  box.style.setProperty('--art', `url(${art(st.art)})`);
  // Les éléments arrivent en file, toutes les 300 ms ; ce qui attend le joueur vient en dernier.
  let rank = 0;
  const queue = (e: HTMLElement, testId?: string): void => {
    e.style.setProperty('--i', String(rank++));
    if (testId) e.dataset.testid = testId;
    box.appendChild(e);
  };
  queue(el('h2', 'title-deco big', esc(endingTitle(ending, w))), 'titre-fin');
  queue(el('p', 'sub feat', esc(performanceLine(ending, w, st.name))), 'exploit');
  const stats = el('div', 'stats');
  const cell = (k: string, v: string): string => `<div><span>${k}</span><b>${v}</b></div>`;
  stats.innerHTML = cell('Temps', formatTime(w.time)) + cell('Niveau', String(w.player.level)) + cell('Ennemis', fmt(w.kills)) + cell('Miel', `+${fmt(out.gold)}`);
  queue(stats);
  const table = el('div', 'dmg-table');
  const weapons = [...w.player.weapons].sort((a, b) => b.damage - a.damage);
  for (const o of weapons) {
    table.appendChild(el('div', 'dmg-row', `<img src="${iconUrl('weapon', o.id, 48)}" alt=""><span>${esc(weaponDef(o.id).name)}</span><b>${fmt(o.damage)}</b><small>${fmt(o.kills)} ×</small>`));
  }
  queue(table);
  if (out.newAchievements.length) {
    const ach = el('div', 'new-ach');
    ach.appendChild(el('h3', '', '✦ Succès débloqués'));
    for (const id of out.newAchievements) {
      const a = ACHIEVEMENTS.find((x) => x.id === id);
      if (a) ach.appendChild(el('p', '', `<b>${esc(a.name)}</b>${a.reward ? ` · ${esc(a.reward)}` : ''}`));
    }
    queue(ach);
  }
  queue(el('p', 'reward', `<span aria-hidden="true">➜</span> ${esc(nextReward(save, out.newAchievements))}`), 'suite');
  // Les boutons, eux, sont là tout de suite : on relance en un toucher.
  const b = endingButtons(ending);
  const retry = button(esc(b.retry), b.primary === 'rejouer' ? 'primary wide' : 'ghost', onRetry, 'rejouer');
  const camp = button(esc(b.camp), b.primary === 'retour' ? 'primary wide' : 'ghost', onDone, 'retour');
  const row = el('div', 'end-actions');
  row.append(...(b.primary === 'rejouer' ? [retry, camp] : [camp, retry]));
  box.appendChild(row);
  return box;
}
