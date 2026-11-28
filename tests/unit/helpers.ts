import { autopilot, bestChoice } from '../../src/bot/autopilot';
import { SHOP } from '../../src/data/shop';
import { createWorld, type RunConfig } from '../../src/sim/create';
import { chooseOffer, closeChest } from '../../src/sim/levelup';
import type { World } from '../../src/sim/state';
import { step } from '../../src/sim/step';

export function cfg(over: Partial<RunConfig> = {}): RunConfig {
  return { seed: 42, stage: 'prairie', hero: 'mielle', shopRanks: {}, unlocked: [], ...over };
}

export function maxShop(): Record<string, number> {
  return Object.fromEntries(SHOP.filter((s) => s.id !== 'malediction').map((s) => [s.id, s.maxRank]));
}

/** Joue avec le pilote automatique jusqu'à `until` secondes ou la fin de la partie. */
export function playBot(w: World, until = 960): World {
  while (w.phase !== 'dead' && w.phase !== 'victory' && w.time < until) {
    if (w.phase === 'levelup') chooseOffer(w, bestChoice(w));
    else if (w.phase === 'chest') closeChest(w);
    else step(w, autopilot(w));
    w.events.length = 0;
  }
  return w;
}

export function newWorld(over: Partial<RunConfig> = {}): World {
  return createWorld(cfg(over));
}
