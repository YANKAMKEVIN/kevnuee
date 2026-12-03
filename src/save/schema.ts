import type { Lifetime } from '../data/achievements';
import { freshGuide, type GuideFlags } from '../meta/guide';
import type { World } from '../sim/state';

export const SAVE_VERSION = 3;
export const SAVE_KEY = 'kevnuee.save';
export const BACKUP_KEY = 'kevnuee.save.bak';

export interface Settings {
  music: number;
  sfx: number;
  shake: boolean;
  damageNumbers: boolean;
  /** Vibrations du téléphone aux grands moments (montée de niveau, boss, coffre…). */
  vibrations: boolean;
  /** Joystick flottant (là où le pouce se pose) ou fixe en bas à gauche. */
  joystick: 'flottant' | 'fixe';
  quality: 'auto' | 'haute' | 'economie';
}

export interface SaveData {
  gold: number;
  shop: Record<string, number>;
  achievements: string[];
  life: Lifetime;
  settings: Settings;
  lastHero: string;
  lastStage: string;
  seenEnemies: string[];
  seenWeapons: string[];
  /** Partie en cours, sauvegardée quand l'appli passe en arrière-plan. */
  run: World | null;
  /** Premier geste guidé : étapes déjà apprises (la main ne revient plus). */
  guide: GuideFlags;
}

export interface Envelope {
  v: number;
  at: number;
  sum: string;
  data: unknown;
}

export function defaultSave(): SaveData {
  return {
    gold: 0,
    shop: {},
    achievements: [],
    life: { kills: 0, runs: 0, victories: 0, bestTime: {}, bossesKilled: [], evolutions: [], goldEarned: 0, bestLevel: 0, heroWins: [] },
    settings: { music: 0.6, sfx: 0.8, shake: true, damageNumbers: true, vibrations: true, joystick: 'flottant', quality: 'auto' },
    lastHero: 'mielle',
    lastStage: 'prairie',
    seenEnemies: [],
    seenWeapons: [],
    run: null,
    guide: freshGuide(),
  };
}
