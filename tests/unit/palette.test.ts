import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { type Deficiency, contrast, deltaE, hex, simulate, type Rgb } from './support/vision';

const css = readFileSync(new URL('../../src/style.css', import.meta.url), 'utf8');
const token = (name: string): Rgb => {
  const m = css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!m?.[1]) throw new Error(`jeton introuvable : ${name}`);
  return hex(m[1]);
};
/** Fond le plus clair sous un texte clair : le panneau violet posé sur la nuit. */
const PANEL: Rgb = [42, 26, 78];
const DEFICIENCIES: Deficiency[] = ['protanopie', 'deutéranopie', 'tritanopie'];

describe('palette : lisibilité (4,5:1 au moins)', () => {
  it('les textes clairs tiennent sur la nuit et sur les panneaux', () => {
    for (const bg of [token('ink2'), token('ink'), PANEL]) {
      for (const fg of ['cream', 'honey', 'amber', 'good', 'xp'] as const) {
        expect(contrast(token(fg), bg), `${fg} sur ${bg.join(',')}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
  it('le texte brun du bouton doré tient sur tout son dégradé', () => {
    for (const gold of ['#ffe08a', '#f2a93b', '#d3861f']) {
      expect(contrast(token('on-gold'), hex(gold)), gold).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('l’étiquette de niveau ne pose plus de brun sur la nuit', () => {
    expect(css).toMatch(/\.lvl \{[^}]*background: var\(--ink2\)[^}]*color: var\(--cream\)/);
  });
});

describe('palette : daltonisme (ΔE ≥ 10 en protanopie, deutéranopie et tritanopie)', () => {
  const pairs: [string, string][] = [['hp', 'xp'], ['hp', 'boss'], ['xp', 'boss'], ['good', 'amber']];
  for (const [a, b] of pairs) {
    it(`${a} / ${b} restent distincts`, () => {
      for (const d of DEFICIENCIES) {
        expect(deltaE(simulate(token(a), d), simulate(token(b), d)), `${a} / ${b} en ${d}`).toBeGreaterThanOrEqual(10);
      }
    });
  }
  it('la nouveauté ne repose pas sur la couleur seule : un ✚ accompagne le vert', () => {
    expect(css).toMatch(/\.tag\.new::before \{ content: '✚ '; \}/);
  });
});
