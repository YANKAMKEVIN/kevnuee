import { formatTime } from '../core/math';
import { HEROES } from '../data/heroes';
import { STAGES } from '../data/stages';
import { weaponDef } from '../data/weapons';
import { ACHIEVEMENTS } from '../data/achievements';
import { heroUnlocked, stageUnlocked } from '../meta/progress';
import type { SaveData } from '../save/schema';
import { drawHero } from '../render/sprites';
import { makeCanvas } from '../render/canvas';
import { art, button, el, esc, fmt } from './dom';
import { iconUrl } from './icons';

export interface MenuNav {
  play: () => void;
  resume: (() => void) | null;
  shop: () => void;
  grimoire: () => void;
  options: () => void;
}

export function titleView(save: SaveData, nav: MenuNav, version: string): HTMLElement {
  const v = el('div', 'screen title-screen');
  v.dataset.testid = 'ecran-titre';
  v.style.setProperty('--art', `url(${art('titre')})`);
  v.innerHTML = `<div class="title-art"></div><div class="title-swarm"></div>
    <div class="title-block"><p class="kicker">Les Apiculteurs de l'Aube</p><h1 class="logo">Kev<span>nuée</span></h1>
    <p class="tagline">Quinze minutes. Une horde. Tiens jusqu'à l'aube.</p></div>`;
  const menu = el('div', 'title-menu');
  if (nav.resume) menu.appendChild(button('Reprendre la partie', 'primary', nav.resume, 'reprendre-partie'));
  menu.appendChild(button('Jouer', nav.resume ? '' : 'primary', nav.play, 'jouer'));
  menu.appendChild(button('La Ruche (améliorations)', '', nav.shop, 'boutique'));
  menu.appendChild(button('Grimoire', '', nav.grimoire, 'grimoire'));
  menu.appendChild(button('Options', '', nav.options, 'options'));
  v.appendChild(menu);
  v.appendChild(el('div', 'title-foot', `<span class="honey">🍯 ${fmt(save.gold)}</span><span>${save.achievements.length}/${ACHIEVEMENTS.length} succès</span><span>v${esc(version)}</span>`));
  return v;
}

/** Portrait de repli : le sprite du héros agrandi, si l'illustration peinte manque. */
function heroFallback(id: string): string {
  const h = HEROES.find((x) => x.id === id);
  if (!h) return '';
  const [c, ctx] = makeCanvas(160, 160);
  ctx.translate(80, 92);
  ctx.scale(4, 4);
  drawHero(ctx, h, 0);
  return c.toDataURL();
}

export function heroView(save: SaveData, onPick: (id: string) => void, back: () => void): HTMLElement {
  const v = el('div', 'screen list-screen');
  v.dataset.testid = 'ecran-heros';
  v.appendChild(el('h2', 'screen-title', 'Choisis ton apiculteur'));
  const grid = el('div', 'hero-grid');
  for (const h of HEROES) {
    const ok = heroUnlocked(save, h.id);
    const card = el('button', `hero-card ${ok ? '' : 'locked'} ${save.lastHero === h.id ? 'last' : ''}`);
    card.type = 'button';
    card.dataset.testid = `heros-${h.id}`;
    card.style.setProperty('--portrait', `url(${art(h.id)}), url(${heroFallback(h.id)})`);
    const lock = ACHIEVEMENTS.find((a) => a.id === h.unlock);
    card.innerHTML = `<div class="portrait"></div><div class="hero-info"><strong>${esc(h.name)}</strong><em>${esc(h.title)}</em>
      ${ok ? `<span class="weapon"><img src="${iconUrl('weapon', h.weapon, 48)}" alt="">${esc(weaponDef(h.weapon).name)}</span><span class="bonus">${esc(h.bonusText)}</span><p>${esc(h.bio)}</p>`
        : `<span class="lock">🔒 ${esc(lock ? lock.desc : 'Verrouillé')}</span>`}</div>`;
    if (ok) card.addEventListener('click', () => onPick(h.id));
    grid.appendChild(card);
  }
  v.appendChild(grid);
  v.appendChild(button('Retour', 'back', back, 'retour-menu'));
  return v;
}

export function stageView(save: SaveData, onPick: (id: string) => void, back: () => void): HTMLElement {
  const v = el('div', 'screen list-screen');
  v.dataset.testid = 'ecran-terres';
  v.appendChild(el('h2', 'screen-title', 'Où défendre la ruche ?'));
  const grid = el('div', 'stage-grid');
  for (const s of STAGES) {
    const ok = stageUnlocked(save, s.id);
    const best = save.life.bestTime[s.id] ?? 0;
    const done = save.achievements.includes(`clear_${s.id}`);
    const card = el('button', `stage-card ${ok ? '' : 'locked'} ${done ? 'done' : ''}`);
    card.type = 'button';
    card.dataset.testid = `terre-${s.id}`;
    card.style.setProperty('--art', `url(${art(s.art)})`);
    card.style.setProperty('--c1', s.palette.ground2);
    card.style.setProperty('--c2', s.palette.accent);
    const lock = ACHIEVEMENTS.find((a) => a.id === s.unlock);
    card.innerHTML = `<div class="stage-art"></div><div class="stage-info"><span class="kicker">${esc(s.subtitle)}${done ? ' · Libérée ✦' : ''}</span><strong>${esc(s.name)}</strong>
      ${ok ? `<p>${esc(s.desc)}</p><span class="meta">Record ${formatTime(best)} · Miel ×${s.goldMul}</span>` : `<span class="lock">🔒 ${esc(lock ? lock.desc : '')}</span>`}</div>`;
    if (ok) card.addEventListener('click', () => onPick(s.id));
    grid.appendChild(card);
  }
  v.appendChild(grid);
  v.appendChild(button('Retour', 'back', back, 'retour-heros'));
  return v;
}

/** Courte histoire montrée avant la toute première partie. */
export function introView(onGo: () => void): HTMLElement {
  const v = el('div', 'screen intro-screen');
  v.dataset.testid = 'intro';
  v.style.setProperty('--art', `url(${art('titre')})`);
  v.innerHTML = `<div class="intro-card"><p class="kicker">Il y a trois nuits</p>
    <p>Une gelée noire est tombée sur les prairies de Vergelune. Avec elle est venue <b>la Nuée</b> : des millions d'ailes sombres qui fanent tout ce qui brille.</p>
    <p>Seule la Ruche-Mère résiste encore. Ses derniers gardiens, les <b>Apiculteurs de l'Aube</b>, doivent tenir quinze minutes chaque nuit, le temps que le soleil revienne.</p>
    <p class="howto">Déplace-toi au doigt ou au clavier. Tes armes tirent toutes seules. Ramasse les gouttes de miel pour grandir.</p></div>`;
  const card = v.querySelector('.intro-card');
  card?.appendChild(button('Prendre la garde', 'primary', onGo, 'intro-ok'));
  return v;
}
