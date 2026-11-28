import { rnd, weighted } from '../core/rng';
import { passiveDef, PASSIVES } from '../data/passives';
import { BASE_WEAPONS, maxLevelOf, weaponDef } from '../data/weapons';
import { refreshStats } from './create';
import { MAX_SLOTS, type ChestReward, type Choice, type World } from './state';
import { stageDef } from '../data/stages';

function ownsBaseOf(w: World, baseId: string): boolean {
  return w.player.weapons.some((o) => o.id === baseId || (o.evolved && BASE_WEAPONS.find((b) => b.evolution?.into === o.id)?.id === baseId));
}

/** Toutes les options possibles à cet instant, avec leur poids. */
export function candidates(w: World): { c: Choice; weight: number }[] {
  const p = w.player;
  const out: { c: Choice; weight: number }[] = [];
  for (const o of p.weapons) {
    if (o.level < maxLevelOf(o.id)) out.push({ c: { kind: 'weapon', id: o.id, level: o.level + 1 }, weight: 1.3 });
  }
  if (p.weapons.length < MAX_SLOTS) {
    for (const def of BASE_WEAPONS) {
      if (ownsBaseOf(w, def.id) || p.banished.includes(def.id)) continue;
      if (def.unlock && !w.unlocked.includes(def.unlock)) continue;
      out.push({ c: { kind: 'weapon', id: def.id, level: 1 }, weight: 1 });
    }
  }
  for (const o of p.passives) {
    if (o.level < passiveDef(o.id).maxLevel) out.push({ c: { kind: 'passive', id: o.id, level: o.level + 1 }, weight: 1.1 });
  }
  if (p.passives.length < MAX_SLOTS) {
    for (const def of PASSIVES) {
      if (p.passives.some((o) => o.id === def.id) || p.banished.includes(def.id)) continue;
      out.push({ c: { kind: 'passive', id: def.id, level: 1 }, weight: 0.85 });
    }
  }
  return out;
}

export function makeOffer(w: World): Choice[] {
  const pool = candidates(w);
  const n = rnd(w.rng) < Math.min(0.6, (w.player.stats.luck - 1) * 0.6 + 0.05) ? 4 : 3;
  const offer: Choice[] = [];
  while (offer.length < n && pool.length > 0) {
    const i = weighted(w.rng, pool.map((x) => x.weight));
    const [picked] = pool.splice(i, 1);
    if (picked) offer.push(picked.c);
  }
  if (offer.length === 0) {
    offer.push({ kind: 'gold', amount: 25 }, { kind: 'heal', amount: 30 });
  }
  return offer;
}

export function applyChoice(w: World, c: Choice): void {
  const p = w.player;
  if (c.kind === 'weapon') {
    const o = p.weapons.find((x) => x.id === c.id);
    if (o) o.level = c.level;
    else if (p.weapons.length < MAX_SLOTS) {
      p.weapons.push({ id: c.id, level: 1, cd: 0.3, active: 0, angle: 0, evolved: false, damage: 0, kills: 0 });
      w.maxWeapons = Math.max(w.maxWeapons, p.weapons.length);
    }
  } else if (c.kind === 'passive') {
    const o = p.passives.find((x) => x.id === c.id);
    if (o) o.level = c.level;
    else if (p.passives.length < MAX_SLOTS) p.passives.push({ id: c.id, level: 1 });
    refreshStats(w);
  } else if (c.kind === 'gold') {
    w.gold += c.amount;
  } else {
    p.hp = Math.min(p.stats.maxHp, p.hp + c.amount);
  }
}

function finishLevel(w: World): void {
  w.pendingLevels = Math.max(0, w.pendingLevels - 1);
  w.offer = [];
  w.phase = 'play';
}

export function chooseOffer(w: World, index: number): boolean {
  if (w.phase !== 'levelup') return false;
  const c = w.offer[index];
  if (!c) return false;
  applyChoice(w, c);
  finishLevel(w);
  return true;
}

export function rerollOffer(w: World): boolean {
  if (w.phase !== 'levelup' || w.player.rerolls <= 0) return false;
  w.player.rerolls--;
  w.offer = makeOffer(w);
  return true;
}

export function banishOffer(w: World, index: number): boolean {
  const c = w.offer[index];
  if (w.phase !== 'levelup' || w.player.banishes <= 0 || !c || (c.kind !== 'weapon' && c.kind !== 'passive')) return false;
  w.player.banishes--;
  w.player.banished.push(c.id);
  w.offer = makeOffer(w);
  return true;
}

export function skipOffer(w: World): boolean {
  if (w.phase !== 'levelup' || w.player.skips <= 0) return false;
  w.player.skips--;
  finishLevel(w);
  return true;
}

/** Arme prête à évoluer : niveau max et passif partenaire possédé. */
export function evolvable(w: World): string | null {
  for (const o of w.player.weapons) {
    if (o.evolved) continue;
    const def = weaponDef(o.id);
    if (!def.evolution || o.level < maxLevelOf(o.id)) continue;
    if (w.player.passives.some((p) => p.id === def.evolution?.passive)) return o.id;
  }
  return null;
}

export function rollChest(w: World, value: number): ChestReward {
  const reward: ChestReward = { items: [], gold: 0 };
  const greed = w.player.stats.greed * stageDef(w.stage).goldMul;
  for (let k = 0; k < value; k++) {
    const evo = evolvable(w);
    if (evo) {
      const into = weaponDef(evo).evolution?.into ?? evo;
      const o = w.player.weapons.find((x) => x.id === evo);
      if (o) { o.id = into; o.level = 1; o.evolved = true; }
      w.evolutions.push(into);
      w.events.push({ k: 'evolve', id: into });
      reward.items.push({ kind: 'evolve', id: into, level: 1 });
      continue;
    }
    const ups = candidates(w).filter((x) => (x.c.kind === 'weapon' || x.c.kind === 'passive') && x.c.level > 1);
    const pickIt = ups[Math.floor(rnd(w.rng) * ups.length)];
    if (pickIt && (pickIt.c.kind === 'weapon' || pickIt.c.kind === 'passive')) {
      applyChoice(w, pickIt.c);
      reward.items.push({ kind: pickIt.c.kind, id: pickIt.c.id, level: pickIt.c.level });
    } else {
      reward.gold += Math.round(30 * greed);
    }
  }
  reward.gold += Math.round((20 + rnd(w.rng) * 40) * value * greed);
  w.gold += reward.gold;
  return reward;
}

export function closeChest(w: World): boolean {
  if (w.phase !== 'chest') return false;
  w.chest = null;
  w.phase = 'play';
  return true;
}
