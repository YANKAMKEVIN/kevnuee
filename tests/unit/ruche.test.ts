import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { defaultSave } from '../../src/save/schema';
import { titleAction, titleCounters, VERB } from '../../src/ui/accueil';
import { cappedCells, cellFill, cellLabel, COMB_CYCLE, combBackdrop, combDelay, counterCell, FILL_STEPS, fillStep, glyph, LIVE_CELLS, LOW_ROW, type CombLayout } from '../../src/ui/ruche';

const read = (p: string): string => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const css = read('src/ui/ruche.css') + read('src/style.css');

describe('jauges à cellules', () => {
  it('le miel remplit les cellules une à une, de gauche à droite', () => {
    expect([0, 1, 2, 3].map((i) => cellFill(0.5, 4, i))).toEqual([1, 1, 0, 0]);
    expect(cellFill(0.375, 4, 1)).toBeCloseTo(0.5);
    expect(cellFill(0.375, 4, 0)).toBe(1);
    expect(cellFill(0.375, 4, 2)).toBe(0);
  });
  it('les valeurs folles sont bornées', () => {
    expect(cellFill(-3, 6, 0)).toBe(0);
    expect(cellFill(42, 6, 5)).toBe(1);
    expect(cellFill(Number.NaN, 6, 0)).toBe(0);
    expect(fillStep(Number.POSITIVE_INFINITY, 6, 0)).toBe(0);
  });
  it('une cellule entamée montre un fond de miel, et ne s’opercule que pleine', () => {
    expect(fillStep(0.001, 12, 0)).toBe(1);
    expect(fillStep(0.0832, 12, 0)).toBe(FILL_STEPS - 1);
    expect(fillStep(1 / 12, 12, 0)).toBe(FILL_STEPS);
    expect(fillStep(0, 12, 0)).toBe(0);
  });
  it('la somme des niveaux suit la jauge, sans jamais reculer quand elle monte', () => {
    let last = -1;
    for (let r = 0; r <= 1.0001; r += 0.01) {
      let sum = 0;
      for (let i = 0; i < 12; i++) sum += fillStep(r, 12, i);
      expect(sum).toBeGreaterThanOrEqual(last);
      last = sum;
    }
    expect(last).toBe(12 * FILL_STEPS);
  });
  it('compte les cellules operculées', () => {
    expect(cappedCells(0, 12)).toBe(0);
    expect(cappedCells(0.5, 12)).toBe(6);
    expect(cappedCells(0.99, 12)).toBe(11);
    expect(cappedCells(1, 12)).toBe(12);
    expect(cappedCells(0.3, 10)).toBe(3);
  });
});

describe('le rayon de l’accueil (mouvement signature)', () => {
  const layouts = Object.keys(LIVE_CELLS) as CombLayout[];
  it('chaque mise en page a ses cellules vivantes, sans doublon', () => {
    expect(layouts).toEqual(['debout', 'couche', 'large']);
    for (const l of layouts) {
      const keys = LIVE_CELLS[l].map(([c, r]) => `${c}:${r}`);
      expect(keys.length).toBeGreaterThanOrEqual(8);
      expect(new Set(keys).size, l).toBe(keys.length);
    }
  });
  it('les cellules démarrent chacune à leur tour dans la ronde', () => {
    for (const l of layouts) {
      const n = LIVE_CELLS[l].length;
      const delays = LIVE_CELLS[l].map((_, i) => combDelay(i, n));
      for (const d of delays) {
        expect(d).toBeLessThanOrEqual(0);
        expect(d).toBeGreaterThan(-COMB_CYCLE);
      }
      expect(new Set(delays.map((d) => d.toFixed(3))).size, l).toBe(n);
    }
    expect(combDelay(3, 0)).toBe(0);
  });
  it('le rayon est un décor : caché aux lecteurs d’écran, cellules basses marquées', () => {
    const html = combBackdrop();
    expect(html).toMatch(/^<div class="rayon" aria-hidden="true">/);
    const total = layouts.reduce((s, l) => s + LIVE_CELLS[l].length, 0);
    expect(html.match(/class="vive /g)?.length).toBe(total);
    const low = layouts.reduce((s, l) => s + LIVE_CELLS[l].filter(([, r]) => r >= LOW_ROW).length, 0);
    expect(html.match(/ bas"/g)?.length).toBe(low);
  });
  it('le mouvement réduit fige le rayon, l’abeille et les jauges', () => {
    const reduced = [...css.matchAll(/@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n\}/g)].map((m) => m[1]).join('\n');
    for (const sel of ['.vive .miel', '.vive .opercule', '.abeille .aile', '.btn.cta', '.levelup-rays', '.chest-glow', '.coach-hand', '.xpbar.xp-near .jauge']) expect(reduced, sel).toContain(sel);
  });
});

describe('pictogrammes et compteurs', () => {
  it('un pictogramme est décoratif et prend la couleur du texte', () => {
    const g = glyph('ruche');
    expect(g).toContain('aria-hidden="true"');
    expect(g).toContain('class="picto ');
    expect(css).toMatch(/\.picto \{[^}]*fill: currentColor/);
    expect(cellLabel('options', 'A & B')).toContain('<span>A &amp; B</span>');
  });
  it('une cellule-compteur porte son niveau de miel et s’opercule une fois pleine', () => {
    expect(counterCell({ label: 'Miel', value: '12', ratio: 0.25 })).toContain('--niveau:0.25');
    expect(counterCell({ label: 'Miel', value: '12', ratio: 0.25 })).not.toContain('operculee');
    expect(counterCell({ label: 'Terres', value: '4/4', ratio: 1 })).toContain('compteur operculee');
    expect(counterCell({ label: '<b>', value: '9', ratio: 7 })).toContain('--niveau:1');
    expect(counterCell({ label: '<b>', value: '9', ratio: 7 })).toContain('&lt;b&gt;');
  });
});

describe('accueil : le vocabulaire de la ruche', () => {
  it('on ne joue pas, on essaime', () => {
    const s = defaultSave();
    expect(VERB).toBe('Essaimer');
    expect(titleAction(s)).toEqual({ label: 'Essaimer', detail: 'Première nuit · Prairie d’Ambre', testId: 'jouer' });
    s.life.runs = 3;
    expect(titleAction(s)).toMatchObject({ label: 'Essaimer', detail: 'Nuit 4 · choisis ton héros' });
  });
  it('les compteurs suivent le miel, les succès et les terres libérées', () => {
    const s = defaultSave();
    const [gold, ach, lands] = titleCounters(s);
    expect(gold).toMatchObject({ label: 'Miel', value: '0', ratio: 0 });
    expect(ach).toMatchObject({ label: 'Succès', ratio: 0 });
    expect(lands).toMatchObject({ label: 'Terres', value: '0/4', ratio: 0 });
    s.gold = 100_000;
    s.achievements = ['clear_prairie', 'clear_marais', 'survive_5'];
    const [g2, a2, l2] = titleCounters(s);
    expect(g2?.ratio).toBeGreaterThanOrEqual(1);
    expect(a2?.value.startsWith('3/')).toBe(true);
    expect(l2).toMatchObject({ value: '2/4', ratio: 0.5 });
  });
});

describe('identité : matière, lettrage, forme', () => {
  it('Titan One est embarquée avec sa licence, sans dépendance réseau', () => {
    for (const f of ['titan-one-latin-400-normal.woff2', 'titan-one-latin-ext-400-normal.woff2', 'TitanOne-OFL.txt']) expect(existsSync(new URL(`../../src/fonts/${f}`, import.meta.url)), f).toBe(true);
    expect(read('src/fonts/TitanOne-OFL.txt')).toContain('SIL Open Font License');
    expect(css).toMatch(/--title: 'Titan One'/);
    expect(css).not.toMatch(/https?:\/\/(?!www\.w3\.org)/);
    expect(css + read('src/main.ts')).not.toMatch(/fraunces/i);
  });
  it('aucun coin arrondi : les boutons sont des alvéoles, les plaques ont les coins coupés', () => {
    expect(css).not.toMatch(/border-radius/);
    expect(css).toMatch(/\.btn \{[^}]*clip-path: polygon\(var\(--p\) 0, calc\(100% - var\(--p\)\) 0, 100% 50%/);
    expect(css).toMatch(/\.btn\.cell \{[^}]*clip-path: polygon\(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%\)/);
  });
  it('le focus clavier reste visible sur chaque commande', () => {
    for (const sel of ['.btn:focus-visible', '.btn.cell:focus-visible', '.pausebtn:focus-visible', '.choice:focus-visible', '.opt input[type=checkbox]:focus-visible', '.opt select:focus-visible']) expect(css, sel).toContain(sel);
  });
});
