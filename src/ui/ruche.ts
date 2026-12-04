/**
 * Habillage « La ruche » : tout ce que l'interface fabrique en alvéoles. Aucune règle de jeu ici.
 * - calculs purs des jauges à cellules (testés sans navigateur) ;
 * - jauge du HUD dont les cellules se remplissent de miel puis s'operculent ;
 * - rayon de l'accueil, pictogrammes et cellules-compteurs.
 */
import { el, esc } from './dom';

/** Une cellule passe par 12 niveaux de miel : assez fin pour l'œil, peu d'écritures dans le DOM. */
export const FILL_STEPS = 12;

const clamp01 = (v: number): number => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0);

/** Part de miel (0 à 1) de la cellule `index` d'une jauge de `count` cellules remplie à `ratio`. */
export function cellFill(ratio: number, count: number, index: number): number {
  return clamp01(clamp01(ratio) * count - index);
}

/** Niveau de miel affiché (0 à FILL_STEPS). Une cellule entamée montre toujours un fond de miel. */
export function fillStep(ratio: number, count: number, index: number): number {
  const f = cellFill(ratio, count, index);
  if (f <= 0) return 0;
  if (f >= 1) return FILL_STEPS;
  return Math.min(FILL_STEPS - 1, Math.max(1, Math.round(f * FILL_STEPS)));
}

/** Nombre de cellules operculées (pleines) d'une jauge. */
export function cappedCells(ratio: number, count: number): number {
  return Math.floor(clamp01(ratio) * count + 1e-9);
}

/**
 * Jauge du HUD : une rangée de cellules de cire. Le miel monte dans chaque cellule (transform seul),
 * une cellule pleine s'opercule. `set` n'écrit dans le DOM que si un niveau a changé : rien n'est
 * alloué tant que la jauge ne bouge pas.
 */
export class CellGauge {
  readonly root: HTMLElement;
  private readonly cells: HTMLElement[] = [];
  private readonly honey: HTMLElement[] = [];
  private readonly steps: Int8Array;
  private percent = -1;

  constructor(readonly count: number, cls: string, label: string) {
    this.root = el('div', `jauge ${cls}`);
    this.root.setAttribute('role', 'progressbar');
    this.root.setAttribute('aria-label', label);
    this.root.setAttribute('aria-valuemin', '0');
    this.root.setAttribute('aria-valuemax', '100');
    this.steps = new Int8Array(count).fill(-1);
    for (let i = 0; i < count; i++) {
      const cell = el('i', 'alv', '<i class="fond"><i class="miel"></i></i>');
      const honey = cell.querySelector<HTMLElement>('.miel');
      if (!honey) throw new Error('cellule sans miel');
      this.cells.push(cell);
      this.honey.push(honey);
      this.root.appendChild(cell);
    }
    this.set(0);
  }

  set(ratio: number): void {
    for (let i = 0; i < this.count; i++) {
      const s = fillStep(ratio, this.count, i);
      if (s === this.steps[i]) continue;
      this.steps[i] = s;
      (this.honey[i] as HTMLElement).style.transform = `scaleY(${s / FILL_STEPS})`;
      (this.cells[i] as HTMLElement).classList.toggle('operculee', s === FILL_STEPS);
    }
    const pc = Math.round(clamp01(ratio) * 100);
    if (pc !== this.percent) {
      this.percent = pc;
      this.root.setAttribute('aria-valuenow', String(pc));
    }
  }
}

export type Glyph = 'ruche' | 'grimoire' | 'options' | 'essaim' | 'pause' | 'goutte' | 'nuee' | 'retour';

const PATHS: Record<Glyph, string> = {
  ruche: 'M12 2.5c-2.6 0-4.6 1.3-5 3.2h10c-.4-1.9-2.4-3.2-5-3.2zM5.2 7.2h13.6c.9 0 1.6.7 1.6 1.6s-.7 1.6-1.6 1.6H5.2c-.9 0-1.6-.7-1.6-1.6s.7-1.6 1.6-1.6zM4 11.9h16c.9 0 1.6.7 1.6 1.6s-.7 1.6-1.6 1.6H4c-.9 0-1.6-.7-1.6-1.6s.7-1.6 1.6-1.6zM5 16.6h14v3.3c0 .9-.7 1.6-1.6 1.6h-3v-2.1a2.4 2.4 0 0 0-4.8 0v2.1h-3c-.9 0-1.6-.7-1.6-1.6z',
  grimoire: 'M6.5 2.5h11c.8 0 1.5.7 1.5 1.5v13.5H7.6c-.9 0-1.6.6-1.6 1.4s.7 1.4 1.6 1.4H19v1.2H7.2A3.2 3.2 0 0 1 4 18.3V5c0-1.4 1.1-2.5 2.5-2.5zm4.5 4l-2.6 1.5v3L11 12.5l2.6-1.5V8z',
  options: 'M12 1.8l8.8 5.1v10.2L12 22.2l-8.8-5.1V6.9zm0 6.4a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6z',
  essaim: 'M13.5 3h-3v7.5H3v3h7.5V21h3v-7.5H21v-3h-7.5z',
  pause: 'M6 4h4.2v16H6zM13.8 4H18v16h-4.2z',
  goutte: 'M12 2.2c3.6 5 6.6 8.3 6.6 12.2a6.6 6.6 0 0 1-13.2 0c0-3.9 3-7.2 6.6-12.2z',
  nuee: 'M12 9.5c1.5 0 2.6 1.4 2.6 3.6 0 3-1.1 6.4-2.6 8.4-1.5-2-2.6-5.4-2.6-8.4 0-2.2 1.1-3.6 2.6-3.6zM10.3 9.2C8.3 5.3 4.3 3 1.8 4.2c-.9 2.9 1.4 6.8 6.3 8.5.3-1.4 1.1-2.7 2.2-3.5zm3.4 0c2-3.9 6-6.2 8.5-5 .9 2.9-1.4 6.8-6.3 8.5-.3-1.4-1.1-2.7-2.2-3.5zM12 4.3a2.3 2.3 0 1 1 0 4.6 2.3 2.3 0 0 1 0-4.6z',
  retour: 'M10.5 4.5L3 12l7.5 7.5v-5H21v-5H10.5z',
};

/** Pictogramme en trait plein, à la couleur du texte (décoratif : caché aux lecteurs d'écran). */
export function glyph(name: Glyph, cls = ''): string {
  return `<svg class="picto ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill-rule="evenodd" d="${PATHS[name]}"/></svg>`;
}

/** Libellé d'un bouton-alvéole : pictogramme au-dessus, texte en dessous. */
export function cellLabel(name: Glyph, text: string): string {
  return `${glyph(name)}<span>${esc(text)}</span>`;
}

export interface Counter {
  label: string;
  value: string;
  /** Niveau de miel de la cellule, de 0 à 1. */
  ratio: number;
}

/** Cellule-compteur : une alvéole dont le miel monte jusqu'à `ratio` et qui s'opercule une fois pleine. */
export function counterCell(c: Counter): string {
  const pc = Math.round(clamp01(c.ratio) * 100);
  return `<div class="compteur ${pc >= 100 ? 'operculee' : ''}" style="--niveau:${pc / 100}"><i class="miel"></i><b>${esc(c.value)}</b><span>${esc(c.label)}</span></div>`;
}

/** Mise en page servie par une cellule vivante : téléphone debout, téléphone couché, grand écran. */
export type CombLayout = 'debout' | 'couche' | 'large';

/**
 * Cellules vivantes du rayon : place (colonne, rangée) sur le treillis du fond, par mise en page, pour
 * qu'aucune ne passe sous un compteur ou une alvéole du menu. Elles se remplissent de miel puis
 * s'operculent l'une après l'autre : le mouvement signature au repos.
 */
export const LIVE_CELLS: Record<CombLayout, readonly (readonly [col: number, row: number])[]> = {
  debout: [[1, 5], [5, 4], [0, 7], [6, 6], [6, 9], [0, 10], [0, 14], [6, 15], [3, 17], [1, 17], [5, 17]],
  couche: [[3, 3], [10, 3], [14, 3], [0, 5], [14, 5], [7, 5], [5, 7], [11, 7]],
  large: [[1, 5], [4, 4], [2, 7], [0, 9], [1, 11], [0, 12], [13, 5], [16, 4], [12, 7], [15, 8], [13, 10], [16, 11], [14, 12], [17, 7], [12, 12]],
};

/** À partir de cette rangée, une cellule est masquée sur les petits écrans debout (elle passerait sous le menu). */
export const LOW_ROW = 10;

/** Durée d'une ronde complète du rayon (secondes) : chaque cellule démarre à son tour. */
export const COMB_CYCLE = 12;

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

/**
 * Retard (négatif : la ronde est déjà en cours à l'affichage) de la cellule vivante `i` parmi `total`.
 * Le pas est premier avec `total` : deux cellules voisines dans la liste ne partent jamais ensemble.
 */
export function combDelay(i: number, total: number): number {
  if (total <= 0) return 0;
  let stride = 5;
  while (gcd(stride, total) !== 1) stride += 2;
  return -((i * stride) % total) * (COMB_CYCLE / total);
}

/** Le rayon de l'accueil : treillis de cire en fond (CSS) et cellules vivantes posées dessus. */
export function combBackdrop(): string {
  const cells = (Object.keys(LIVE_CELLS) as CombLayout[]).map((layout) => {
    const list = LIVE_CELLS[layout];
    return list.map(([col, row], i) => `<i class="vive ${layout}${row >= LOW_ROW ? ' bas' : ''}" style="--col:${col};--row:${row};--odd:${row % 2};--retard:${combDelay(i, list.length).toFixed(2)}s"><i class="miel"></i><i class="opercule"></i></i>`).join('');
  }).join('');
  return `<div class="rayon" aria-hidden="true">${cells}</div>`;
}
