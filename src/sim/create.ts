import { makeRng } from '../core/rng';
import { heroDef } from '../data/heroes';
import { baseStats, computeStats, xpForLevel } from './stats';
import type { World } from './state';

export const WORLD_VERSION = 1;

export interface RunConfig {
  seed: number;
  stage: string;
  hero: string;
  shopRanks: Record<string, number>;
  unlocked: string[];
}

export function createWorld(cfg: RunConfig): World {
  const base = baseStats(cfg.hero, cfg.shopRanks);
  const stats = computeStats(base, cfg.hero, 1, []);
  const hero = heroDef(cfg.hero);
  return {
    version: WORLD_VERSION,
    seed: cfg.seed,
    rng: makeRng(cfg.seed),
    stage: cfg.stage,
    hero: cfg.hero,
    time: 0,
    tick: 0,
    phase: 'play',
    player: {
      x: 0,
      y: 0,
      fx: 1,
      fy: 0,
      moving: false,
      hp: stats.maxHp,
      invuln: 0,
      level: 1,
      xp: 0,
      xpNext: xpForLevel(1),
      weapons: [{ id: hero.weapon, level: 1, cd: 0.4, active: 0, angle: 0, evolved: false, damage: 0, kills: 0 }],
      passives: [],
      stats,
      revives: stats.revives,
      rerolls: stats.rerolls,
      banishes: stats.banishes,
      skips: stats.skips,
      banished: [],
      lastHurt: 0,
    },
    enemies: [],
    projs: [],
    shots: [],
    pickups: [],
    fx: [],
    nextId: 1,
    kills: 0,
    gold: 0,
    eventIndex: 0,
    spawnAcc: 0,
    bossesKilled: [],
    bossAlive: '',
    evolutions: [],
    pendingLevels: 0,
    pendingChests: 0,
    offer: [],
    chest: null,
    view: { hw: 420, hh: 300 },
    maxWeapons: 1,
    noHitMinute: false,
    events: [],
    unlocked: [...cfg.unlocked],
    shop: { ...cfg.shopRanks },
  };
}

/** Les statistiques de base (boutique + héros) sont recalculées à partir de la config, jamais sauvegardées en double. */
export function refreshStats(w: World): void {
  const p = w.player;
  const before = p.stats.maxHp;
  p.stats = computeStats(baseStats(w.hero, w.shop), w.hero, p.level, p.passives);
  if (p.stats.maxHp > before) p.hp += p.stats.maxHp - before;
  p.hp = Math.min(p.hp, p.stats.maxHp);
}
