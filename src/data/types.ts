/** Statistiques du joueur. Les multiplicateurs valent 1 au départ. */
export interface Stats {
  might: number;
  area: number;
  speed: number;
  armor: number;
  maxHp: number;
  regen: number;
  cooldown: number;
  amount: number;
  duration: number;
  projSpeed: number;
  magnet: number;
  luck: number;
  growth: number;
  greed: number;
  curse: number;
  revives: number;
  rerolls: number;
  banishes: number;
  skips: number;
}

export type StatKey = keyof Stats;
export type StatDelta = Partial<Stats>;

export const BASE_STATS: Readonly<Stats> = {
  might: 1,
  area: 1,
  speed: 1,
  armor: 0,
  maxHp: 100,
  regen: 0,
  cooldown: 1,
  amount: 0,
  duration: 1,
  projSpeed: 1,
  magnet: 85,
  luck: 1,
  growth: 1,
  greed: 1,
  curse: 1,
  revives: 0,
  rerolls: 0,
  banishes: 0,
  skips: 0,
};

/** Familles de comportements d'armes : chacune est simulée par un module dédié. */
export type Pattern =
  | 'bolt'
  | 'orbit'
  | 'aura'
  | 'puddle'
  | 'sweep'
  | 'rain'
  | 'bounce'
  | 'whip'
  | 'homing'
  | 'ring'
  | 'beam'
  | 'boomerang';

/** Paramètres d'une arme à un niveau donné (avant application des stats du joueur). */
export interface WeaponParams {
  dmg: number;
  cooldown: number;
  amount: number;
  area: number;
  speed: number;
  pierce: number;
  duration: number;
  knockback: number;
  /** Intervalle entre deux coups sur un même ennemi (armes de zone). */
  hitEvery: number;
  /** Ralentissement infligé (0..1). */
  slow: number;
}

export interface WeaponDef {
  id: string;
  name: string;
  desc: string;
  pattern: Pattern;
  color: string;
  base: WeaponParams;
  /** Bonus cumulés à chaque niveau suivant (niveaux 2..8). */
  levels: Partial<WeaponParams>[];
  /** Description courte de chaque niveau suivant, pour l'écran de montée. */
  levelText: string[];
  evolution?: { passive: string; into: string };
  evolved?: boolean;
  /** Succès requis pour que l'arme apparaisse dans les tirages. */
  unlock?: string;
}

export interface PassiveDef {
  id: string;
  name: string;
  desc: string;
  color: string;
  maxLevel: number;
  perLevel: StatDelta;
  unlock?: string;
}
