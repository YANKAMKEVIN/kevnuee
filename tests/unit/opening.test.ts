import { describe, expect, it } from 'vitest';
import { ENEMIES } from '../../src/data/enemies';
import { OPENING, STAGES } from '../../src/data/stages';
import { direct, SWOOP_CLEAR } from '../../src/sim/director';
import { newWorld } from './helpers';

// L'arrivée de la Nuée : une colonne de papillons traverse l'écran à côté du héros dès les premières secondes.
describe('arrivée de la Nuée', () => {
  it('chaque terre s’ouvre sur la nuée de passage, avant la 3e seconde', () => {
    for (const st of STAGES) {
      const first = st.events[0]!;
      expect(first).toBe(OPENING);
      expect(first.t).toBeLessThan(3);
    }
  });

  function opened(hw: number, hh: number) {
    const w = newWorld();
    w.view.hw = hw;
    w.view.hh = hh;
    const before = new Set(w.enemies.filter((e) => e.alive));
    w.time = OPENING.t;
    direct(w, 0);
    const moths = w.enemies.filter((e) => e.alive && !before.has(e) && ENEMIES[e.type]?.id === 'papillon');
    return { w, moths };
  }

  for (const [label, hw, hh] of [['téléphone', 206, 450], ['ordinateur', 640, 360]] as const) {
    it(`${label} : la colonne entre juste derrière le bord et passe à côté du héros`, () => {
      const { w, moths } = opened(hw, hh);
      expect(moths).toHaveLength(OPENING.count);
      const p = w.player;
      for (const m of moths) {
        // D'est en ouest, juste au-delà du bord droit.
        expect(m.dx).toBeCloseTo(-1);
        expect(m.x - p.x).toBeGreaterThan(hw);
        expect(m.x - p.x).toBeLessThan(hw + 60);
        // Jamais dans l'axe du héros : elle passe à côté.
        expect(Math.abs(m.y - p.y)).toBeGreaterThanOrEqual(SWOOP_CLEAR - 1);
      }
      // Au moins la moitié de la colonne reste dans le champ en hauteur.
      expect(moths.filter((m) => Math.abs(m.y - p.y) < hh).length).toBeGreaterThanOrEqual(OPENING.count / 2);
      expect(w.events.some((e) => e.k === 'warn' && e.text === 'La Nuée arrive !')).toBe(true);
    });
  }

  it('la première vague remplit plus vite le terrain', () => {
    const prairie = STAGES[0]!;
    expect(prairie.waves[0]!.min).toBeGreaterThanOrEqual(12);
  });
});
