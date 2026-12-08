import { existsSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { HEROES } from '../../src/data/heroes';
import { STAGES } from '../../src/data/stages';
import { art } from '../../src/ui/dom';

describe('illustrations peintes', () => {
  it('donne une URL absolue (les variables CSS résolvent les URL relatives depuis la feuille de style)', () => {
    expect(art('mielle')).toMatch(/^https?:\/\/.+\/assets\/mielle\.webp$/);
  });

  it('chaque héros, chaque terre, chaque boss et le titre ont leur image, légère pour le mobile', () => {
    const ids = ['titre', 'reine', 'bourdon', 'merenuee', ...HEROES.map((h) => h.id), ...STAGES.map((s) => s.art)];
    let total = 0;
    for (const id of ids) {
      const f = `public/assets/${id}.webp`;
      expect(existsSync(f), f).toBe(true);
      const size = statSync(f).size;
      expect(size, f).toBeLessThan(320_000);
      total += size;
    }
    expect(total).toBeLessThan(2_000_000);
  });
});
