import { formatTime } from '../core/math';
import { ACHIEVEMENTS } from '../data/achievements';
import { SHOP } from '../data/shop';
import { STAGES } from '../data/stages';
import { nextCost } from '../meta/progress';
import type { SaveData } from '../save/schema';
import { art, button, el, esc, fmt } from './dom';
import { cellLabel, combBackdrop, counterCell, type Counter } from './ruche';

export interface MenuNav {
  play: () => void;
  resume: (() => void) | null;
  shop: () => void;
  grimoire: () => void;
  options: () => void;
}

/** Le verbe du jeu : on ne « joue » pas, on essaime (l'Essaim est la première arme des gardiens). */
export const VERB = 'Essaimer';

/** La grande alvéole de l'accueil : reprendre la partie suspendue, sinon essaimer. */
export function titleAction(save: SaveData): { label: string; detail: string; testId: string } {
  if (save.run) {
    const st = STAGES.find((x) => x.id === save.run?.stage);
    return { label: 'Reprendre le vol', detail: `${st ? st.name : 'Partie en cours'} · ${formatTime(save.run.time)}`, testId: 'reprendre-partie' };
  }
  if (save.life.runs === 0) return { label: VERB, detail: 'Première nuit · Prairie d’Ambre', testId: 'jouer' };
  return { label: VERB, detail: `Nuit ${save.life.runs + 1} · choisis ton héros`, testId: 'jouer' };
}

/**
 * Les trois cellules-compteurs de l'accueil. Le miel monte vers le prochain achat possible à la Ruche,
 * les succès et les terres libérées vers leur total : une cellule pleine s'opercule.
 */
export function titleCounters(save: SaveData): Counter[] {
  const costs = SHOP.map((s) => nextCost(save, s.id)).filter((c): c is number => c !== null);
  const cheapest = costs.length ? Math.min(...costs) : 0;
  const freed = STAGES.filter((s) => save.achievements.includes(`clear_${s.id}`)).length;
  return [
    { label: 'Miel', value: fmt(save.gold), ratio: cheapest > 0 ? save.gold / cheapest : 1 },
    { label: 'Succès', value: `${save.achievements.length}/${ACHIEVEMENTS.length}`, ratio: save.achievements.length / ACHIEVEMENTS.length },
    { label: 'Terres', value: `${freed}/${STAGES.length}`, ratio: freed / STAGES.length },
  ];
}

/** L'abeille posée sur la grande alvéole : ses ailes frémissent par à-coups (décor, sans toucher). */
const BEE = `<svg class="abeille" viewBox="0 0 56 44" aria-hidden="true" focusable="false">
  <ellipse class="aile aile-g" cx="22" cy="13" rx="8" ry="12"/><ellipse class="aile aile-d" cx="33" cy="13" rx="8" ry="12"/>
  <path class="corps" d="M9 28c0-7 8-11 19-11s19 4 19 11-8 11-19 11S9 35 9 28z"/>
  <path class="raies" d="M19 18.300v19.400M28 17v22M37 18.300v19.400"/><circle class="tete" cx="46" cy="27" r="6.500"/>
  <path class="dard" d="M9.500 26L3 28l6.500 2z"/></svg>`.replace(/(\.\d)00/g, '$1');

export function titleView(save: SaveData, nav: MenuNav, version: string): HTMLElement {
  const v = el('div', 'screen title-screen');
  v.dataset.testid = 'ecran-titre';
  // La gardienne et la Nuée, peintes au loin derrière le rayon (le rayon seul reste si l'image manque).
  v.style.setProperty('--titre', `url(${art('titre')})`);
  v.innerHTML = `${combBackdrop()}
    <header class="coulee"><p class="kicker">Les Apiculteurs de l'Aube</p><h1 class="logo">Kev<span>nuée</span></h1>
    <p class="tagline">Quinze minutes. Une horde. Tiens jusqu'à l'aube.</p><span class="version">v${esc(version)}</span></header>
    <div class="title-cells" data-testid="compteurs">${titleCounters(save).map(counterCell).join('')}</div>`;
  // Une seule grande alvéole de miel, sous le pouce ; les autres menus sont des cellules de cire.
  const a = titleAction(save);
  const cta = el('div', 'title-cta', BEE);
  cta.appendChild(button(`${esc(a.label)}<small>${esc(a.detail)}</small>`, 'primary cta', nav.resume ?? nav.play, a.testId));
  v.appendChild(cta);
  const more = el('nav', 'title-more');
  more.setAttribute('aria-label', 'Autres menus');
  if (nav.resume) more.appendChild(button(cellLabel('essaim', 'Nouvelle partie'), 'cell', nav.play, 'jouer'));
  more.append(button(cellLabel('ruche', 'La Ruche'), 'cell', nav.shop, 'boutique'), button(cellLabel('grimoire', 'Grimoire'), 'cell', nav.grimoire, 'grimoire'), button(cellLabel('options', 'Options'), 'cell', nav.options, 'options'));
  v.appendChild(more);
  return v;
}
