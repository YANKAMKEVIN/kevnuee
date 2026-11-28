import { BASE_STATS, type StatDelta, type Stats, type StatKey } from '../data/types';
import { heroDef } from '../data/heroes';
import { passiveDef } from '../data/passives';
import { SHOP } from '../data/shop';
import type { OwnedPassive } from './state';

export function addDelta(s: Stats, d: StatDelta, times = 1): void {
  for (const k of Object.keys(d) as StatKey[]) s[k] += (d[k] ?? 0) * times;
}

/** Statistiques issues de la boutique et du héros : fixes pendant la partie. */
export function baseStats(hero: string, shopRanks: Record<string, number>): Stats {
  const s: Stats = { ...BASE_STATS };
  for (const item of SHOP) {
    const r = shopRanks[item.id] ?? 0;
    if (r > 0) s[item.stat] += item.perRank * r;
  }
  addDelta(s, heroDef(hero).bonus);
  return s;
}

/** Statistiques effectives : base + passifs + croissance du héros. */
export function computeStats(base: Stats, hero: string, level: number, passives: OwnedPassive[]): Stats {
  const s: Stats = { ...base };
  for (const p of passives) addDelta(s, passiveDef(p.id).perLevel, p.level);
  addDelta(s, heroDef(hero).growth, Math.floor(level / 10));
  s.cooldown = Math.max(0.4, s.cooldown);
  s.speed = Math.max(0.5, s.speed);
  return s;
}

/** Expérience requise pour passer du niveau `level` au suivant. */
export function xpForLevel(level: number): number {
  if (level < 20) return 5 + (level - 1) * 10;
  if (level < 40) return 195 + (level - 20) * 16;
  return 455 + (level - 40) * 34;
}
