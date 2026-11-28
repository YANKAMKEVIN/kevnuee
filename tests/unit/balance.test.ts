import { describe, expect, it } from 'vitest';
import { maxShop, newWorld, playBot } from './helpers';

// Parties complètes jouées par le pilote automatique : vérifient que le jeu se termine
// et que la courbe de difficulté reste dans des bornes raisonnables.
describe('équilibrage (parties complètes simulées)', () => {
  it('bien équipée, Ambre libère la Prairie en battant les trois boss', () => {
    const w = playBot(newWorld({ hero: 'ambre', seed: 5, shopRanks: maxShop(), unlocked: ['reine', 'bourdon'] }));
    expect(w.phase).toBe('victory');
    expect(w.bossesKilled).toEqual(['reine', 'bourdon', 'mere']);
    expect(w.evolutions.length).toBeGreaterThan(0);
    expect(w.player.level).toBeGreaterThan(40);
  }, 60_000);

  it('sans amélioration, le Cœur de la Ruche est hors de portée', () => {
    let best = 0;
    for (const seed of [1, 2]) best = Math.max(best, playBot(newWorld({ hero: 'mielle', stage: 'coeur', seed })).time);
    expect(best).toBeLessThan(900);
  }, 60_000);

  it('une première partie sur la Prairie dure plusieurs minutes', () => {
    const times = [1, 2, 3].map((seed) => playBot(newWorld({ hero: 'mielle', seed }), 400).time);
    for (const t of times) expect(t).toBeGreaterThan(150);
  }, 60_000);
});
