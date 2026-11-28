import { ACHIEVEMENTS, type RunSummary } from '../data/achievements';
import { ENEMIES } from '../data/enemies';
import { HEROES } from '../data/heroes';
import { SHOP, shopCost } from '../data/shop';
import { STAGES } from '../data/stages';
import type { RunConfig } from '../sim/create';
import type { World } from '../sim/state';
import type { SaveData } from '../save/schema';

export function summarize(w: World): RunSummary {
  return {
    stage: w.stage,
    hero: w.hero,
    time: w.time,
    victory: w.phase === 'victory',
    kills: w.kills,
    level: w.player.level,
    gold: Math.floor(w.gold),
    bossesKilled: [...w.bossesKilled],
    evolutions: [...w.evolutions],
    maxWeapons: w.maxWeapons,
    noHitMinute: w.noHitMinute,
  };
}

export interface RunOutcome {
  gold: number;
  newAchievements: string[];
}

const addUnique = (arr: string[], items: string[]): void => {
  for (const it of items) if (!arr.includes(it)) arr.push(it);
};

/** Intègre le résultat d'une partie dans la progression permanente. */
export function applyRun(save: SaveData, run: RunSummary): RunOutcome {
  const life = save.life;
  life.kills += run.kills;
  life.runs++;
  if (run.victory) {
    life.victories++;
    addUnique(life.heroWins, [run.hero]);
  }
  life.bestTime[run.stage] = Math.max(life.bestTime[run.stage] ?? 0, run.time);
  addUnique(life.bossesKilled, run.bossesKilled);
  addUnique(life.evolutions, run.evolutions);
  life.bestLevel = Math.max(life.bestLevel, run.level);
  const gold = run.gold + (run.victory ? 250 : 0);
  life.goldEarned += gold;
  save.gold += gold;
  const fresh: string[] = [];
  for (const a of ACHIEVEMENTS) {
    if (save.achievements.includes(a.id)) continue;
    if (a.test(run, life)) {
      save.achievements.push(a.id);
      fresh.push(a.id);
    }
  }
  save.run = null;
  return { gold, newAchievements: fresh };
}

export const heroUnlocked = (save: SaveData, id: string): boolean => {
  const h = HEROES.find((x) => x.id === id);
  return !!h && (!h.unlock || save.achievements.includes(h.unlock));
};

export const stageUnlocked = (save: SaveData, id: string): boolean => {
  const s = STAGES.find((x) => x.id === id);
  return !!s && (!s.unlock || save.achievements.includes(s.unlock));
};

export function totalRanks(save: SaveData): number {
  return Object.values(save.shop).reduce((a, b) => a + b, 0);
}

export function nextCost(save: SaveData, itemId: string): number | null {
  const item = SHOP.find((s) => s.id === itemId);
  if (!item) return null;
  const rank = save.shop[itemId] ?? 0;
  if (rank >= item.maxRank) return null;
  return shopCost(item, rank, totalRanks(save));
}

export function buy(save: SaveData, itemId: string): boolean {
  const cost = nextCost(save, itemId);
  if (cost === null || save.gold < cost) return false;
  save.gold -= cost;
  save.shop[itemId] = (save.shop[itemId] ?? 0) + 1;
  return true;
}

/** Rembourse tous les achats (sans perte), pour réessayer une autre répartition. */
export function refundAll(save: SaveData): number {
  let refund = 0;
  const ranks = { ...save.shop };
  save.shop = {};
  // On rejoue les achats dans l'ordre inverse du coût pour retrouver la somme exacte dépensée.
  const order: string[] = [];
  for (const item of SHOP) for (let r = 0; r < (ranks[item.id] ?? 0); r++) order.push(item.id);
  const replay: SaveData = { ...save, shop: {}, gold: Number.MAX_SAFE_INTEGER };
  for (const id of order) {
    const c = nextCost(replay, id) ?? 0;
    replay.gold -= c;
    replay.shop[id] = (replay.shop[id] ?? 0) + 1;
    refund += c;
  }
  save.gold += refund;
  return refund;
}

export function runConfig(save: SaveData, hero: string, stage: string, seed: number): RunConfig {
  return { seed, stage, hero, shopRanks: { ...save.shop }, unlocked: [...save.achievements] };
}

/** Marque comme vus les ennemis et armes rencontrés (bestiaire et grimoire). */
export function recordSeen(save: SaveData, w: World): void {
  const types = new Set<number>();
  for (const e of w.enemies) types.add(e.type);
  addUnique(save.seenEnemies, [...types].map((t) => ENEMIES[t]?.id ?? '').filter(Boolean));
  addUnique(save.seenWeapons, w.player.weapons.map((o) => o.id));
}
