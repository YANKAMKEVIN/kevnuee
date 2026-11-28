export type Behavior = 'chase' | 'dash' | 'spit' | 'swoop' | 'split' | 'boss';
export type Shape =
  | 'gnat'
  | 'fane'
  | 'woodlouse'
  | 'wasp'
  | 'sac'
  | 'spinner'
  | 'moth'
  | 'beetle'
  | 'larva'
  | 'shade'
  | 'queen'
  | 'bramble'
  | 'mother';

export interface EnemyDef {
  id: string;
  name: string;
  lore: string;
  hp: number;
  speed: number;
  dmg: number;
  radius: number;
  xp: number;
  /** Résistance au recul : 1 = normal, 0 = insensible. */
  knock: number;
  behavior: Behavior;
  shape: Shape;
  /** Couleur principale (teintée ensuite selon la terre). */
  color: string;
  boss?: boolean;
  elite?: boolean;
}

export const ENEMIES: EnemyDef[] = [
  { id: 'moucheron', name: 'Moucheron noir', lore: 'Né par milliers des fleurs fanées. Seul, il ne fait rien. Jamais seul.', hp: 5, speed: 92, dmg: 3, radius: 9, xp: 1, knock: 1.4, behavior: 'chase', shape: 'gnat', color: '#2b2140' },
  { id: 'fane', name: 'Fané', lore: "Une fleur que la Nuée a vidée de sa lumière. Elle marche vers la tienne.", hp: 12, speed: 62, dmg: 5, radius: 13, xp: 1, knock: 1, behavior: 'chase', shape: 'fane', color: '#45305e' },
  { id: 'cloporte', name: 'Cloporte de cendre', lore: "Lent, lourd, têtu. Sa carapace a la couleur des feux éteints.", hp: 38, speed: 40, dmg: 10, radius: 17, xp: 3, knock: 0.4, behavior: 'chase', shape: 'woodlouse', color: '#4d4860' },
  { id: 'guepe', name: 'Guêpe noire', lore: "Elle observe, recule… puis fonce. Ne reste pas dans son axe.", hp: 16, speed: 78, dmg: 9, radius: 12, xp: 2, knock: 0.9, behavior: 'dash', shape: 'wasp', color: '#3a2a4f' },
  { id: 'sac', name: 'Sac à spores', lore: 'Crève-le et il se divise. La Nuée ne gaspille rien.', hp: 26, speed: 46, dmg: 8, radius: 16, xp: 2, knock: 0.7, behavior: 'split', shape: 'sac', color: '#5b3b6e' },
  { id: 'tisseuse', name: 'Tisseuse', lore: 'Elle crache des fils de suie collants depuis la lisière.', hp: 22, speed: 50, dmg: 6, radius: 14, xp: 3, knock: 0.8, behavior: 'spit', shape: 'spinner', color: '#3d2c55' },
  { id: 'papillon', name: 'Papillon cendré', lore: 'Ils traversent la nuit en nuées serrées, droit devant eux.', hp: 14, speed: 150, dmg: 8, radius: 12, xp: 1, knock: 0.6, behavior: 'swoop', shape: 'moth', color: '#5a4a72' },
  { id: 'scarabee', name: 'Scarabée blindé', lore: "Un garde de la Reine. Il porte souvent un trésor dans sa carapace.", hp: 260, speed: 48, dmg: 16, radius: 24, xp: 20, knock: 0.15, behavior: 'chase', shape: 'beetle', color: '#2f2a45', elite: true },
  { id: 'larve', name: 'Larve géante', lore: 'Elle grossit à chaque fleur avalée. Celle-ci en a avalé beaucoup.', hp: 90, speed: 36, dmg: 14, radius: 22, xp: 6, knock: 0.3, behavior: 'chase', shape: 'larva', color: '#6a4d7d' },
  { id: 'ombre', name: 'Ombre vive', lore: 'La Nuée a appris à courir. Personne ne sait comment.', hp: 30, speed: 112, dmg: 12, radius: 12, xp: 3, knock: 0.8, behavior: 'chase', shape: 'shade', color: '#1d1530' },
  { id: 'reine', name: 'La Reine Fanée', lore: "Elle régnait jadis sur les papillons de nuit. Ses ailes sèment aujourd'hui la cendre.", hp: 2600, speed: 58, dmg: 22, radius: 46, xp: 120, knock: 0, behavior: 'boss', shape: 'queen', color: '#4b2a6b', boss: true },
  { id: 'bourdon', name: 'Le Bourdon de Ronces', lore: 'Une forteresse vivante couverte d’épines. Il charge sans prévenir.', hp: 7200, speed: 52, dmg: 30, radius: 54, xp: 260, knock: 0, behavior: 'boss', shape: 'bramble', color: '#2e2438', boss: true },
  { id: 'mere', name: 'La Mère-Nuée', lore: "Des milliers d'ailes qui ont pris forme. Son cœur de miel bat encore, quelque part.", hp: 22000, speed: 46, dmg: 40, radius: 64, xp: 0, knock: 0, behavior: 'boss', shape: 'mother', color: '#1a1029', boss: true },
];

const BY_ID = new Map(ENEMIES.map((e) => [e.id, e]));

export function enemyDef(id: string): EnemyDef {
  const e = BY_ID.get(id);
  if (!e) throw new Error(`ennemi inconnu : ${id}`);
  return e;
}

export const ENEMY_INDEX = new Map(ENEMIES.map((e, i) => [e.id, i]));
