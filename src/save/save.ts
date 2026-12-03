import { fnv1a } from '../core/math';
import { WORLD_VERSION } from '../sim/create';
import type { World } from '../sim/state';
import { BACKUP_KEY, defaultSave, SAVE_KEY, SAVE_VERSION, type Envelope, type SaveData } from './schema';

/** Stockage minimal (localStorage en jeu, Map en test). */
export interface Store {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}

export function memoryStore(): Store & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const strArr = (x: unknown): string[] => (Array.isArray(x) ? x.filter((s): s is string => typeof s === 'string') : []);
const num = (x: unknown, d: number): number => (typeof x === 'number' && Number.isFinite(x) ? x : d);

type Migration = (data: Record<string, unknown>) => Record<string, unknown>;

/** Migrations successives : la clé est la version de départ. */
export const MIGRATIONS: Record<number, Migration> = {
  // v1 (préversion) : le miel s'appelait « honey » et il n'y avait ni reprise de partie ni réglage de qualité.
  1: (d) => {
    const { honey, ...rest } = d as { honey?: number } & Record<string, unknown>;
    const settings = { ...(rest.settings as object | undefined), quality: 'auto' };
    return { ...rest, gold: typeof honey === 'number' ? honey : 0, run: null, settings };
  },
  // v2 → v3 : premier geste guidé. Qui a déjà joué une partie sait se déplacer et choisir.
  2: (d) => {
    const runs = isObj(d.life) ? num(d.life.runs, 0) : 0;
    return { ...d, guide: { moved: runs > 0, chose: runs > 0 } };
  },
};

export function migrate(v: number, data: Record<string, unknown>): Record<string, unknown> {
  let cur = data;
  for (let ver = v; ver < SAVE_VERSION; ver++) {
    const m = MIGRATIONS[ver];
    if (!m) throw new Error(`aucune migration depuis la version ${ver}`);
    cur = m(cur);
  }
  return cur;
}

/** Complète et assainit des données partielles avec les valeurs par défaut. */
export function sanitize(raw: Record<string, unknown>): SaveData {
  const d = defaultSave();
  const life = isObj(raw.life) ? raw.life : {};
  const settings = isObj(raw.settings) ? raw.settings : {};
  const shop: Record<string, number> = {};
  if (isObj(raw.shop)) for (const [k, v] of Object.entries(raw.shop)) shop[k] = Math.max(0, Math.floor(num(v, 0)));
  const bestTime: Record<string, number> = {};
  if (isObj(life.bestTime)) for (const [k, v] of Object.entries(life.bestTime)) bestTime[k] = num(v, 0);
  return {
    gold: Math.max(0, num(raw.gold, 0)),
    shop,
    achievements: strArr(raw.achievements),
    life: {
      kills: num(life.kills, 0),
      runs: num(life.runs, 0),
      victories: num(life.victories, 0),
      bestTime,
      bossesKilled: strArr(life.bossesKilled),
      evolutions: strArr(life.evolutions),
      goldEarned: num(life.goldEarned, 0),
      bestLevel: num(life.bestLevel, 0),
      heroWins: strArr(life.heroWins),
    },
    settings: {
      music: Math.min(1, Math.max(0, num(settings.music, d.settings.music))),
      sfx: Math.min(1, Math.max(0, num(settings.sfx, d.settings.sfx))),
      shake: typeof settings.shake === 'boolean' ? settings.shake : d.settings.shake,
      damageNumbers: typeof settings.damageNumbers === 'boolean' ? settings.damageNumbers : d.settings.damageNumbers,
      vibrations: typeof settings.vibrations === 'boolean' ? settings.vibrations : d.settings.vibrations,
      joystick: settings.joystick === 'fixe' ? 'fixe' : 'flottant',
      quality: settings.quality === 'haute' || settings.quality === 'economie' ? settings.quality : 'auto',
    },
    lastHero: typeof raw.lastHero === 'string' ? raw.lastHero : d.lastHero,
    lastStage: typeof raw.lastStage === 'string' ? raw.lastStage : d.lastStage,
    seenEnemies: strArr(raw.seenEnemies),
    seenWeapons: strArr(raw.seenWeapons),
    run: validRun(raw.run) ? (raw.run as World) : null,
    guide: {
      moved: isObj(raw.guide) && raw.guide.moved === true,
      chose: isObj(raw.guide) && raw.guide.chose === true,
    },
  };
}

function validRun(x: unknown): boolean {
  if (!isObj(x)) return false;
  return x.version === WORLD_VERSION && isObj(x.player) && Array.isArray(x.enemies) && typeof x.time === 'number' && isObj(x.rng);
}

function readEnvelope(text: string | null): SaveData | null {
  if (!text) return null;
  try {
    const env = JSON.parse(text) as Envelope;
    if (!isObj(env) || typeof env.v !== 'number' || !isObj(env.data)) return null;
    if (env.v > SAVE_VERSION) return null;
    if (fnv1a(JSON.stringify(env.data)) !== env.sum) return null;
    return sanitize(migrate(env.v, env.data));
  } catch {
    return null;
  }
}

export interface LoadResult {
  data: SaveData;
  source: 'principale' | 'secours' | 'neuve';
}

export function load(store: Store): LoadResult {
  let primary: string | null = null;
  let backup: string | null = null;
  try {
    primary = store.getItem(SAVE_KEY);
    backup = store.getItem(BACKUP_KEY);
  } catch {
    return { data: defaultSave(), source: 'neuve' };
  }
  const a = readEnvelope(primary);
  if (a) return { data: a, source: 'principale' };
  const b = readEnvelope(backup);
  if (b) return { data: b, source: 'secours' };
  return { data: defaultSave(), source: 'neuve' };
}

export function encode(data: SaveData): string {
  const clean = { ...data, run: data.run ? { ...data.run, events: [] } : null };
  const json = JSON.stringify(clean);
  const env: Envelope = { v: SAVE_VERSION, at: Date.now(), sum: fnv1a(json), data: JSON.parse(json) as unknown };
  return JSON.stringify(env);
}

/** Écrit la sauvegarde ; l'ancienne version valide devient la copie de secours. */
export function save(store: Store, data: SaveData): boolean {
  try {
    const prev = store.getItem(SAVE_KEY);
    if (prev && readEnvelope(prev)) store.setItem(BACKUP_KEY, prev);
    store.setItem(SAVE_KEY, encode(data));
    return true;
  } catch {
    return false;
  }
}
