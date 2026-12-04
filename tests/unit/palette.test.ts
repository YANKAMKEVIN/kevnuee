import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { type Deficiency, contrast, deltaE, hex, simulate, type Rgb } from './support/vision';

const css = readFileSync(new URL('../../src/style.css', import.meta.url), 'utf8');
const token = (name: string): Rgb => {
  const m = css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!m?.[1]) throw new Error(`jeton introuvable : ${name}`);
  return hex(m[1]);
};
const DEFICIENCIES: Deficiency[] = ['protanopie', 'deutéranopie', 'tritanopie'];

describe('palette de la ruche', () => {
  it('les quatre couleurs de la planche sont celles du jeu', () => {
    expect(css).toMatch(/--miel: #F2A900;/);
    expect(css).toMatch(/--cire: #FFF1C2;/);
    expect(css).toMatch(/--noir: #1A1712;/);
    expect(css).toMatch(/--violet: #4B2A6B;/);
  });
});

describe('palette : lisibilité (4,5:1 au moins)', () => {
  it('les textes clairs tiennent sur le noir d’abeille et sur les cellules scellées', () => {
    for (const bg of [token('noir'), token('noir2')]) {
      for (const fg of ['cire', 'miel', 'violet-clair', 'good-clair', 'hp', 'boss'] as const) {
        expect(contrast(token(fg), bg), `${fg} sur ${bg.join(',')}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
  it('l’encre tient sur la cire, même assombrie, et sur le miel', () => {
    for (const bg of [token('cire'), token('cire-claire'), hex('#EAD9A0'), hex('#FFE591')]) {
      for (const fg of ['noir', 'brun', 'violet', 'good', 'danger'] as const) {
        expect(contrast(token(fg), bg), `${fg} sur ${bg.join(',')}`).toBeGreaterThanOrEqual(4.5);
      }
    }
    for (const honey of ['#ffbe1a', '#F2A900']) expect(contrast(token('noir'), hex(honey)), honey).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token('cire'), token('violet'))).toBeGreaterThanOrEqual(4.5);
  });
  it('l’étiquette de niveau est écrite en noir sur le miel', () => {
    expect(css).toMatch(/\.lvl \{[^}]*background: var\(--miel\)[^}]*color: var\(--noir\)/);
  });
});

describe('palette : daltonisme (ΔE ≥ 10 en protanopie, deutéranopie et tritanopie)', () => {
  const pairs: [string, string][] = [['hp', 'xp'], ['hp', 'boss'], ['xp', 'boss'], ['good', 'miel'], ['good', 'violet'], ['miel', 'violet']];
  for (const [a, b] of pairs) {
    it(`${a} / ${b} restent distincts`, () => {
      for (const d of DEFICIENCIES) {
        expect(deltaE(simulate(token(a), d), simulate(token(b), d)), `${a} / ${b} en ${d}`).toBeGreaterThanOrEqual(10);
      }
    });
  }
  it('la nouveauté ne repose pas sur la couleur seule : un ✚ accompagne le vert, une étiquette écrite chaque teinte de carte', () => {
    expect(css).toMatch(/\.tag\.new::before \{ content: '✚ '; \}/);
  });
});
