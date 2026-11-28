import type { StatDelta } from './types';

export interface HeroDef {
  id: string;
  name: string;
  title: string;
  bio: string;
  weapon: string;
  /** Bonus fixes du héros. */
  bonus: StatDelta;
  bonusText: string;
  /** Bonus gagné tous les 10 niveaux pendant une partie. */
  growth: StatDelta;
  growthText: string;
  /** Couleurs du sprite : manteau, chapeau, peau. */
  colors: { coat: string; hat: string; skin: string; trim: string };
  unlock?: string;
}

export const HEROES: HeroDef[] = [
  {
    id: 'mielle', name: 'Mielle', title: "L'apicultrice", weapon: 'essaim',
    bio: "Dernière gardienne des ruches de la prairie. Ses abeilles la suivent partout, même dans la nuit.",
    bonus: { area: 0.1 }, bonusText: '+10 % zone',
    growth: { area: 0.05 }, growthText: '+5 % zone tous les 10 niveaux',
    colors: { coat: '#e3a33b', hat: '#e9cf8a', skin: '#f2c9a0', trim: '#7a4b1c' },
  },
  {
    id: 'ambre', name: 'Ambre', title: 'La sentinelle', weapon: 'dard',
    bio: "Capitaine de la garde de la Ruche-Mère. Elle n'a jamais manqué une cible, et ne compte pas commencer.",
    bonus: { might: 0.1 }, bonusText: '+10 % dégâts',
    growth: { might: 0.05 }, growthText: '+5 % dégâts tous les 10 niveaux',
    colors: { coat: '#c9852e', hat: '#2a2235', skin: '#e7b68f', trim: '#ffd27a' },
  },
  {
    id: 'bran', name: 'Bran', title: 'Le cirier', weapon: 'marteau', unlock: 'kills_2000',
    bio: 'Il forge des chandelles depuis quarante ans. Son marteau de cire chaude ne refroidit jamais.',
    bonus: { maxHp: 30, armor: 1, speed: -0.08 }, bonusText: '+30 PV, +1 armure, -8 % vitesse',
    growth: { armor: 1 }, growthText: '+1 armure tous les 10 niveaux',
    colors: { coat: '#7a4b2a', hat: '#3b2a1e', skin: '#8a5a3b', trim: '#ff9e3d' },
  },
  {
    id: 'sauge', name: 'Sauge', title: "L'herboriste", weapon: 'lierre', unlock: 'survive_10',
    bio: 'Elle parle aux plantes, et les plantes lui répondent. Le lierre fouette pour elle.',
    bonus: { regen: 0.4 }, bonusText: '+0,4 PV par seconde',
    growth: { regen: 0.2 }, growthText: '+0,2 PV/s tous les 10 niveaux',
    colors: { coat: '#4f7a46', hat: '#9fc79a', skin: '#efcfb0', trim: '#d7f0a8' },
  },
  {
    id: 'tiko', name: 'Tiko', title: 'Le garnement', weapon: 'fronde', unlock: 'level_30',
    bio: "Douze ans, les poches pleines de graines et aucune peur. Il court plus vite que la Nuée.",
    bonus: { speed: 0.15, luck: 0.2 }, bonusText: '+15 % vitesse, +20 % chance',
    growth: { luck: 0.1 }, growthText: '+10 % chance tous les 10 niveaux',
    colors: { coat: '#4a6aa8', hat: '#c4492f', skin: '#f3c8a2', trim: '#ffd27a' },
  },
  {
    id: 'orin', name: 'Orin', title: 'Le sonneur', weapon: 'cloche', unlock: 'clear_prairie',
    bio: "Il sonnait l'aube chaque matin. Depuis la Nuée, sa cloche sonne le combat.",
    bonus: { cooldown: -0.08, magnet: 30 }, bonusText: '-8 % recharge, ramassage élargi',
    growth: { cooldown: -0.03 }, growthText: '-3 % recharge tous les 10 niveaux',
    colors: { coat: '#5b2d8c', hat: '#3a2050', skin: '#efd2b8', trim: '#f6c76b' },
  },
];

export function heroDef(id: string): HeroDef {
  const h = HEROES.find((x) => x.id === id);
  if (!h) throw new Error(`héros inconnu : ${id}`);
  return h;
}
