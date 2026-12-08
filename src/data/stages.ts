export interface Wave {
  /** Ennemis possibles et leurs poids. */
  roster: [string, number][];
  /** Nombre minimal d'ennemis présents : le directeur complète en dessous. */
  min: number;
  /** Apparitions par seconde au-delà du minimum. */
  rate: number;
}

export type EventKind = 'ring' | 'swoop' | 'elite' | 'boss' | 'swarm';
export interface StageEvent {
  t: number;
  kind: EventKind;
  enemy: string;
  count: number;
  /** Nuée de passage : décalage de la colonne sur le côté du joueur (fraction de la demi-vue). */
  offset?: number;
  /** Nuée de passage : sens de la traversée (radians ; π = d'est en ouest). Au hasard sinon. */
  dir?: number;
  /** Bandeau d'alerte propre à l'événement. */
  text?: string;
}

/**
 * L'arrivée de la Nuée (version 1.4) : dès la 2e seconde, une colonne de papillons cendrés traverse
 * l'écran d'est en ouest à côté du héros, sous le bandeau « La Nuée arrive ! ». Le joueur voit la menace
 * avant d'en affronter le premier rang, sans être touché d'emblée.
 */
export const OPENING: StageEvent = { t: 2, kind: 'swoop', enemy: 'papillon', count: 12, offset: 0.3, dir: Math.PI, text: 'La Nuée arrive !' };

export interface Palette {
  ground: string;
  ground2: string;
  accent: string;
  accent2: string;
  /** Teinte appliquée aux ennemis (overlay). */
  enemyTint: string;
  fog: string;
}

export interface StageDef {
  id: string;
  name: string;
  subtitle: string;
  desc: string;
  art: string;
  hpMul: number;
  spawnMul: number;
  goldMul: number;
  palette: Palette;
  /** Une vague par minute (15). */
  waves: Wave[];
  events: StageEvent[];
  unlock?: string;
  music: number;
}

export const RUN_LENGTH = 15 * 60;

type W = [roster: [string, number][], min: number, rate: number];
const waves = (list: W[]): Wave[] => list.map(([roster, min, rate]) => ({ roster, min, rate }));

/** Événements communs : élites, boss à 5, 10 et 15 minutes, nuées et encerclements. */
function events(extra: StageEvent[] = []): StageEvent[] {
  const base: StageEvent[] = [
    OPENING,
    { t: 120, kind: 'elite', enemy: 'scarabee', count: 1 },
    { t: 165, kind: 'swoop', enemy: 'papillon', count: 18 },
    { t: 240, kind: 'elite', enemy: 'scarabee', count: 1 },
    { t: 300, kind: 'boss', enemy: 'reine', count: 1 },
    { t: 390, kind: 'ring', enemy: 'fane', count: 36 },
    { t: 420, kind: 'elite', enemy: 'scarabee', count: 2 },
    { t: 480, kind: 'swoop', enemy: 'papillon', count: 26 },
    { t: 540, kind: 'elite', enemy: 'scarabee', count: 2 },
    { t: 600, kind: 'boss', enemy: 'bourdon', count: 1 },
    { t: 690, kind: 'ring', enemy: 'cloporte', count: 30 },
    { t: 720, kind: 'elite', enemy: 'scarabee', count: 3 },
    { t: 780, kind: 'swoop', enemy: 'papillon', count: 34 },
    { t: 840, kind: 'swarm', enemy: 'moucheron', count: 90 },
    { t: 855, kind: 'elite', enemy: 'scarabee', count: 3 },
    { t: RUN_LENGTH, kind: 'boss', enemy: 'mere', count: 1 },
  ];
  return [...base, ...extra].sort((a, b) => a.t - b.t);
}

export const STAGES: StageDef[] = [
  {
    id: 'prairie', name: "Prairie d'Ambre", subtitle: 'Terre I', art: 'prairie', music: 0,
    desc: "Les ruches dorées de la prairie tiennent encore. La Nuée arrive par l'est.",
    hpMul: 1, spawnMul: 1, goldMul: 1,
    palette: { ground: '#6b6137', ground2: '#7d7040', accent: '#f2c45a', accent2: '#6f8a3a', enemyTint: '#2a1d3d', fog: 'rgba(28,20,64,0.55)' },
    waves: waves([
      [[['moucheron', 3], ['fane', 2]], 12, 1.4],
      [[['moucheron', 2], ['fane', 3]], 22, 1.6],
      [[['fane', 3], ['guepe', 1], ['moucheron', 2]], 30, 2],
      [[['fane', 2], ['cloporte', 1], ['moucheron', 3]], 38, 2.4],
      [[['fane', 2], ['guepe', 2], ['sac', 1]], 44, 2.6],
      [[['cloporte', 2], ['fane', 3], ['tisseuse', 1]], 54, 3],
      [[['guepe', 2], ['sac', 2], ['moucheron', 4]], 64, 3.4],
      [[['larve', 1], ['fane', 3], ['tisseuse', 1]], 72, 3.6],
      [[['cloporte', 2], ['guepe', 2], ['moucheron', 4]], 84, 4],
      [[['larve', 1], ['sac', 2], ['ombre', 1]], 92, 4.4],
      [[['ombre', 2], ['cloporte', 2], ['tisseuse', 1]], 100, 4.8],
      [[['larve', 2], ['ombre', 2], ['guepe', 2]], 110, 5.2],
      [[['ombre', 3], ['sac', 2], ['cloporte', 2]], 120, 5.6],
      [[['ombre', 3], ['larve', 2], ['moucheron', 4]], 130, 6],
      [[['ombre', 4], ['larve', 2], ['tisseuse', 2]], 140, 6.4],
    ]),
    events: events(),
  },
  {
    id: 'marais', name: 'Marais Cendré', subtitle: 'Terre II', art: 'marais', music: 1, unlock: 'clear_prairie',
    desc: 'La brume grise étouffe les feux follets. Les tisseuses guettent sur les pontons.',
    hpMul: 1.35, spawnMul: 1.15, goldMul: 1.3,
    palette: { ground: '#52555a', ground2: '#5d6267', accent: '#c9b27a', accent2: '#6b7d6a', enemyTint: '#1e2433', fog: 'rgba(30,28,46,0.62)' },
    waves: waves([
      [[['moucheron', 3], ['tisseuse', 1], ['fane', 2]], 16, 1.4],
      [[['fane', 3], ['tisseuse', 1], ['sac', 1]], 26, 1.8],
      [[['sac', 2], ['tisseuse', 2], ['moucheron', 3]], 34, 2.2],
      [[['cloporte', 2], ['tisseuse', 2], ['fane', 2]], 42, 2.6],
      [[['guepe', 2], ['sac', 2], ['tisseuse', 1]], 50, 3],
      [[['larve', 1], ['tisseuse', 2], ['moucheron', 4]], 60, 3.4],
      [[['sac', 3], ['cloporte', 2], ['guepe', 1]], 70, 3.8],
      [[['larve', 2], ['tisseuse', 2], ['ombre', 1]], 80, 4.2],
      [[['ombre', 2], ['sac', 2], ['cloporte', 2]], 90, 4.6],
      [[['larve', 2], ['tisseuse', 3], ['guepe', 2]], 100, 5],
      [[['ombre', 3], ['sac', 3], ['cloporte', 1]], 110, 5.4],
      [[['larve', 2], ['ombre', 3], ['tisseuse', 2]], 120, 5.8],
      [[['ombre', 4], ['cloporte', 2], ['sac', 2]], 130, 6.2],
      [[['ombre', 4], ['larve', 3], ['tisseuse', 2]], 140, 6.6],
      [[['ombre', 5], ['larve', 3], ['guepe', 3]], 150, 7],
    ]),
    events: events([{ t: 450, kind: 'ring', enemy: 'tisseuse', count: 20 }]),
  },
  {
    id: 'serre', name: 'Serre de Verre', subtitle: 'Terre III', art: 'serre', music: 2, unlock: 'clear_marais',
    desc: "Sous les arches de fer, les plantes géantes ont été rongées. Les guêpes nichent dans le verre brisé.",
    hpMul: 1.75, spawnMul: 1.3, goldMul: 1.6,
    palette: { ground: '#465957', ground2: '#4d6662', accent: '#9fe0d0', accent2: '#e7b964', enemyTint: '#1a2033', fog: 'rgba(14,26,40,0.6)' },
    waves: waves([
      [[['guepe', 2], ['moucheron', 3]], 18, 1.6],
      [[['guepe', 3], ['fane', 2]], 28, 2],
      [[['guepe', 2], ['cloporte', 1], ['papillon', 1]], 36, 2.4],
      [[['sac', 2], ['guepe', 2], ['tisseuse', 1]], 44, 2.8],
      [[['ombre', 1], ['guepe', 3], ['cloporte', 1]], 54, 3.2],
      [[['larve', 1], ['guepe', 2], ['papillon', 2]], 64, 3.6],
      [[['ombre', 2], ['sac', 2], ['guepe', 2]], 74, 4],
      [[['larve', 2], ['ombre', 2], ['tisseuse', 1]], 84, 4.4],
      [[['ombre', 3], ['guepe', 3], ['cloporte', 2]], 96, 4.8],
      [[['larve', 2], ['ombre', 3], ['papillon', 2]], 106, 5.2],
      [[['ombre', 4], ['guepe', 3], ['sac', 2]], 118, 5.6],
      [[['larve', 3], ['ombre', 3], ['tisseuse', 2]], 128, 6],
      [[['ombre', 5], ['guepe', 3], ['cloporte', 2]], 138, 6.4],
      [[['ombre', 5], ['larve', 3], ['papillon', 2]], 148, 6.8],
      [[['ombre', 6], ['larve', 3], ['guepe', 3]], 160, 7.2],
    ]),
    events: events([{ t: 210, kind: 'swoop', enemy: 'guepe', count: 16 }, { t: 630, kind: 'swoop', enemy: 'guepe', count: 24 }]),
  },
  {
    id: 'coeur', name: 'Cœur de la Ruche', subtitle: 'Terre IV', art: 'coeur', music: 3, unlock: 'clear_serre',
    desc: 'La Ruche-Mère est presque perdue. Ici, la Nuée ne recule devant rien.',
    hpMul: 2.3, spawnMul: 1.45, goldMul: 2.2,
    palette: { ground: '#6b543d', ground2: '#7b5f40', accent: '#ffcf5a', accent2: '#7a3f8f', enemyTint: '#24102e', fog: 'rgba(36,12,48,0.6)' },
    waves: waves([
      [[['moucheron', 4], ['fane', 2], ['guepe', 1]], 24, 2],
      [[['fane', 3], ['guepe', 2], ['sac', 1]], 34, 2.4],
      [[['cloporte', 2], ['guepe', 2], ['tisseuse', 1]], 44, 2.8],
      [[['ombre', 1], ['sac', 2], ['tisseuse', 2]], 54, 3.2],
      [[['larve', 1], ['ombre', 2], ['guepe', 2]], 64, 3.6],
      [[['ombre', 2], ['cloporte', 2], ['papillon', 1]], 74, 4],
      [[['larve', 2], ['ombre', 2], ['sac', 2]], 86, 4.4],
      [[['ombre', 3], ['tisseuse', 2], ['guepe', 2]], 96, 4.8],
      [[['larve', 2], ['ombre', 3], ['cloporte', 2]], 108, 5.2],
      [[['ombre', 4], ['sac', 3], ['papillon', 2]], 118, 5.6],
      [[['larve', 3], ['ombre', 4], ['tisseuse', 2]], 130, 6],
      [[['ombre', 5], ['larve', 3], ['guepe', 3]], 140, 6.4],
      [[['ombre', 6], ['cloporte', 3], ['sac', 2]], 150, 6.8],
      [[['ombre', 6], ['larve', 4], ['tisseuse', 2]], 160, 7.2],
      [[['ombre', 7], ['larve', 4], ['guepe', 3]], 170, 7.6],
    ]),
    events: events([{ t: 270, kind: 'ring', enemy: 'guepe', count: 24 }, { t: 750, kind: 'ring', enemy: 'ombre', count: 40 }]),
  },
];

export function stageDef(id: string): StageDef {
  const s = STAGES.find((x) => x.id === id);
  if (!s) throw new Error(`terre inconnue : ${id}`);
  return s;
}
