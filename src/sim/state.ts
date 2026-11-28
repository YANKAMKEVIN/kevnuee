import type { Rng } from '../core/rng';
import type { Stats } from '../data/types';

export const MAX_SLOTS = 6;

export interface Enemy {
  id: number;
  alive: boolean;
  type: number;
  x: number;
  y: number;
  /** Vitesse de recul (décroît). */
  kx: number;
  ky: number;
  hp: number;
  maxHp: number;
  speed: number;
  dmg: number;
  r: number;
  xp: number;
  knock: number;
  flash: number;
  slowT: number;
  slow: number;
  /** Minuteur et phase du comportement (charge, tir, etc.). */
  t: number;
  phase: number;
  dx: number;
  dy: number;
  elite: boolean;
  boss: boolean;
  /** Délai avant qu'une même arme (par emplacement) puisse retoucher cet ennemi. */
  hitCd: number[];
}

export interface Proj {
  alive: boolean;
  slot: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  dmg: number;
  r: number;
  pierce: number;
  life: number;
  maxLife: number;
  knock: number;
  /** Identifiants des ennemis déjà touchés (projectiles perçants). */
  hits: number[];
  target: number;
  angle: number;
  phase: number;
}

export interface Shot {
  alive: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  dmg: number;
  life: number;
}

export type PickupKind = 'xp' | 'gold' | 'food' | 'magnet' | 'chest' | 'bomb';
export interface Pickup {
  alive: boolean;
  kind: PickupKind;
  x: number;
  y: number;
  value: number;
  pulled: boolean;
}

/** Effet de zone persistant ou bref (frappe, onde, flaque, rayon) : sert à la fois aux dégâts et au rendu. */
export type FxKind = 'sweep' | 'whip' | 'ring' | 'strike' | 'puddle' | 'beam' | 'aura';
export interface Fx {
  alive: boolean;
  kind: FxKind;
  slot: number;
  x: number;
  y: number;
  r: number;
  angle: number;
  t: number;
  life: number;
  dmg: number;
  knock: number;
  /** Les frappes ponctuelles n'infligent leurs dégâts qu'une fois. */
  done: boolean;
}

export interface OwnedWeapon {
  id: string;
  level: number;
  cd: number;
  /** Temps actif restant (orbites, rayons) ; 0 = en recharge. */
  active: number;
  angle: number;
  /** Arme évoluée. */
  evolved: boolean;
  damage: number;
  kills: number;
}

export interface OwnedPassive {
  id: string;
  level: number;
}

export type Choice =
  | { kind: 'weapon'; id: string; level: number }
  | { kind: 'passive'; id: string; level: number }
  | { kind: 'gold'; amount: number }
  | { kind: 'heal'; amount: number };

export interface ChestReward {
  items: { kind: 'evolve' | 'weapon' | 'passive' | 'gold'; id: string; level: number }[];
  gold: number;
}

export type Phase = 'play' | 'levelup' | 'chest' | 'dead' | 'victory';

export interface Player {
  x: number;
  y: number;
  fx: number;
  fy: number;
  moving: boolean;
  hp: number;
  invuln: number;
  level: number;
  xp: number;
  xpNext: number;
  weapons: OwnedWeapon[];
  passives: OwnedPassive[];
  stats: Stats;
  revives: number;
  rerolls: number;
  banishes: number;
  skips: number;
  banished: string[];
  lastHurt: number;
}

export type SimEvent =
  | { k: 'hit'; x: number; y: number; dmg: number; crit: boolean }
  | { k: 'kill'; x: number; y: number; type: number }
  | { k: 'pickup'; kind: PickupKind; value: number }
  | { k: 'hurt'; dmg: number }
  | { k: 'levelup' }
  | { k: 'chest' }
  | { k: 'boss'; id: string }
  | { k: 'bossDown'; id: string }
  | { k: 'evolve'; id: string }
  | { k: 'revive' }
  | { k: 'fire'; slot: number }
  | { k: 'warn'; text: string };

export interface World {
  version: number;
  seed: number;
  rng: Rng;
  stage: string;
  hero: string;
  time: number;
  /** Compteur d'étapes de simulation. */
  tick: number;
  phase: Phase;
  player: Player;
  enemies: Enemy[];
  projs: Proj[];
  shots: Shot[];
  pickups: Pickup[];
  fx: Fx[];
  nextId: number;
  kills: number;
  gold: number;
  eventIndex: number;
  spawnAcc: number;
  bossesKilled: string[];
  bossAlive: string;
  evolutions: string[];
  /** Montées de niveau et coffres en attente. */
  pendingLevels: number;
  pendingChests: number;
  offer: Choice[];
  chest: ChestReward | null;
  /** Demi-dimensions de la vue (unités monde), fournies par le rendu. */
  view: { hw: number; hh: number };
  maxWeapons: number;
  noHitMinute: boolean;
  /** Événements de la dernière étape, consommés par le rendu et le son. Non sauvegardés. */
  events: SimEvent[];
  /** Ennemis débloqués (armes conditionnées par succès). */
  unlocked: string[];
  /** Rangs de boutique au lancement de la partie. */
  shop: Record<string, number>;
}
