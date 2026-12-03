/**
 * La ruche qui récompense : la montée de niveau devient un moment (onde dorée, colonne de lumière, temps
 * suspendu un instant avant les cartes), les nombres de dégâts sautent et se colorent selon le coup, chaque
 * ennemi abattu éclate en gouttes de miel, et le téléphone vibre aux grands moments.
 * Fonctions pures, testées ; renderer.ts, particles.ts, session.ts et overlays.ts les appliquent.
 */

/** Durée (s) de la mise en scène de la montée de niveau avant que les cartes s'ouvrent. */
export const LEVELUP_INTRO = 0.6;

/** Délai avant l'ouverture des cartes ; nul en mouvement réduit ou pour le pilote automatique. */
export function introDelay(reduced: boolean, bot: boolean): number {
  return reduced || bot ? 0 : LEVELUP_INTRO;
}

/**
 * Onde de la montée de niveau à l'âge `age` (s) : rayon (unités du monde) qui s'élargit en ralentissant,
 * opacité qui retombe, et colonne de lumière qui monte puis s'éteint. `null` une fois finie.
 */
export function levelWave(age: number): { r: number; alpha: number; pillar: number; flash: number } | null {
  const dur = 0.9;
  if (age < 0 || age >= dur) return null;
  const k = age / dur;
  const e = 1 - (1 - k) ** 3;
  return {
    r: 18 + 210 * e,
    alpha: (1 - k) ** 1.5,
    pillar: age < 0.12 ? age / 0.12 : Math.max(0, 1 - (age - 0.12) / 0.6),
    flash: Math.max(0, 0.55 - age * 1.6),
  };
}

export interface NumberStyle {
  /** Taille de police (unités du monde). */
  size: number;
  color: string;
  weight: number;
  /** Texte affiché (un coup critique porte un « ! »). */
  text: string;
}

/** Style d'un nombre de dégâts : petit et crème pour un coup ordinaire, doré pour un gros, orange vif pour un critique. */
export function numberStyle(v: number, crit: boolean): NumberStyle {
  const n = Math.round(v);
  if (crit) return { size: 20, color: '#ff9a3c', weight: 900, text: `${n}!` };
  if (n >= 50) return { size: 18, color: '#ffd27a', weight: 900, text: String(n) };
  if (n >= 20) return { size: 15, color: '#ffe9b0', weight: 800, text: String(n) };
  return { size: 13, color: '#fff4dc', weight: 800, text: String(n) };
}

/** Échelle d'un nombre selon son âge : jaillit (dépasse ~1,35) puis se pose à 1 en 0,16 s. */
export function numberPop(age: number): number {
  if (age < 0) return 0;
  if (age >= 0.16) return 1;
  const k = age / 0.16;
  const c1 = 4;
  return 1 + (c1 + 1) * (k - 1) ** 3 + c1 * (k - 1) ** 2;
}

/** Nombre de gouttes de miel lâchées par un ennemi abattu (boss et élites en lâchent bien plus). */
export function honeyDrops(kind: 'normal' | 'elite' | 'boss'): number {
  return kind === 'boss' ? 40 : kind === 'elite' ? 16 : 7;
}

/** Couleur d'une carte de montée de niveau selon ce qu'elle offre (jamais la couleur seule : l'étiquette dit aussi le type). */
export function cardTone(kind: string, level: number): 'arme' | 'talent' | 'niveau' | 'bonus' {
  if (kind === 'weapon') return level <= 1 ? 'arme' : 'niveau';
  if (kind === 'passive') return level <= 1 ? 'talent' : 'niveau';
  return 'bonus';
}

/** Motifs de vibration (Android) ; vide = pas de vibration. */
export function vibeFor(kind: 'levelup' | 'evolve' | 'boss' | 'bossDown' | 'hurt' | 'chest'): number[] {
  switch (kind) {
    case 'levelup':
      return [18, 40, 28];
    case 'evolve':
      return [30, 40, 30, 40, 70];
    case 'boss':
      return [60, 50, 60];
    case 'bossDown':
      return [30, 40, 30, 40, 30, 40, 120];
    case 'chest':
      return [20, 30, 20];
    default:
      return [35];
  }
}
