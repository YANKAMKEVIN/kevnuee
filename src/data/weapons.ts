import type { WeaponDef, WeaponParams } from './types';

const P = (p: Partial<WeaponParams>): WeaponParams => ({
  dmg: 10,
  cooldown: 1,
  amount: 1,
  area: 1,
  speed: 300,
  pierce: 1,
  duration: 1,
  knockback: 1,
  hitEvery: 0.5,
  slow: 0,
  ...p,
});

export const MAX_WEAPON_LEVEL = 8;

/** Les douze armes de base. Chacune évolue au niveau 8 avec son passif partenaire. */
export const BASE_WEAPONS: WeaponDef[] = [
  {
    id: 'dard', name: "Dard d'ambre", pattern: 'bolt', color: '#ffb347',
    desc: "Tire un dard vers l'ennemi le plus proche.",
    base: P({ dmg: 11, cooldown: 0.9, speed: 520, pierce: 1, duration: 1.4 }),
    levels: [{ amount: 1 }, { dmg: 5 }, { amount: 1, pierce: 1 }, { dmg: 5, cooldown: -0.1 }, { amount: 1 }, { dmg: 6, pierce: 1 }, { amount: 1, dmg: 6 }],
    levelText: ['+1 dard', '+5 dégâts', '+1 dard, perce +1', '+5 dégâts, cadence', '+1 dard', '+6 dégâts, perce +1', '+1 dard, +6 dégâts'],
    evolution: { passive: 'couronne', into: 'dard_roi' },
  },
  {
    id: 'essaim', name: 'Essaim', pattern: 'orbit', color: '#ffd27a',
    desc: 'Des abeilles dorées tournent autour de toi.',
    base: P({ dmg: 12, cooldown: 1.4, amount: 3, area: 1.15, speed: 3.6, duration: 3.2, hitEvery: 0.35, knockback: 2.6 }),
    levels: [{ amount: 1 }, { dmg: 4, area: 0.15 }, { duration: 0.6, speed: 0.4 }, { amount: 1 }, { dmg: 5, area: 0.15 }, { duration: 0.8 }, { amount: 1, dmg: 5 }],
    levelText: ['+1 abeille', '+4 dégâts, +15 % rayon', 'Dure plus, tourne plus vite', '+1 abeille', '+5 dégâts, +15 % rayon', 'Dure plus longtemps', '+1 abeille, +5 dégâts'],
    evolution: { passive: 'bourdon', into: 'essaim_eternel' },
  },
  {
    id: 'pollen', name: 'Nuage de pollen', pattern: 'aura', color: '#e8f07a',
    desc: 'Une aura de pollen brûlant blesse les ennemis proches.',
    base: P({ dmg: 4, cooldown: 0, area: 1, hitEvery: 0.6, knockback: 0.2, slow: 0.1 }),
    levels: [{ area: 0.2, dmg: 1 }, { dmg: 2, hitEvery: -0.05 }, { area: 0.2, slow: 0.05 }, { dmg: 2 }, { area: 0.2, hitEvery: -0.05 }, { dmg: 3 }, { area: 0.2, slow: 0.05, dmg: 2 }],
    levelText: ['+20 % zone, +1 dégât', '+2 dégâts, plus fréquent', '+20 % zone, ralentit plus', '+2 dégâts', '+20 % zone, plus fréquent', '+3 dégâts', '+20 % zone, +2 dégâts'],
    evolution: { passive: 'rosee', into: 'pollen_aube' },
  },
  {
    id: 'cire', name: 'Cire brûlante', pattern: 'puddle', color: '#ff8a3d',
    desc: 'Lance des flaques de cire en feu sur les ennemis.',
    base: P({ dmg: 6, cooldown: 2.6, amount: 1, area: 1, duration: 2.4, hitEvery: 0.5, knockback: 0 }),
    levels: [{ amount: 1 }, { dmg: 3, area: 0.15 }, { duration: 0.6 }, { amount: 1, dmg: 2 }, { area: 0.2 }, { dmg: 4, duration: 0.6 }, { amount: 1, dmg: 3 }],
    levelText: ['+1 flaque', '+3 dégâts, +15 % zone', 'Dure plus longtemps', '+1 flaque, +2 dégâts', '+20 % zone', '+4 dégâts, dure plus', '+1 flaque, +3 dégâts'],
    evolution: { passive: 'cire_dure', into: 'cire_volcan' },
  },
  {
    id: 'marteau', name: 'Marteau de cire', pattern: 'sweep', color: '#ffa94d',
    desc: 'Frappe en arc de cercle devant toi.',
    base: P({ dmg: 18, cooldown: 1.5, area: 1, knockback: 2.2, duration: 0.25 }),
    levels: [{ dmg: 6 }, { area: 0.15 }, { amount: 1 }, { dmg: 8, cooldown: -0.15 }, { area: 0.2 }, { dmg: 10 }, { amount: 1, dmg: 8 }],
    levelText: ['+6 dégâts', '+15 % zone', 'Frappe aussi derrière', '+8 dégâts, plus rapide', '+20 % zone', '+10 dégâts', '+1 frappe, +8 dégâts'],
    evolution: { passive: 'gelee', into: 'marteau_forge' },
  },
  {
    id: 'grelon', name: "Grêlon d'ambre", pattern: 'rain', color: '#ffc861',
    desc: "Des éclats d'ambre tombent du ciel sur les ennemis.",
    base: P({ dmg: 16, cooldown: 2.2, amount: 2, area: 1, knockback: 0.6 }),
    levels: [{ amount: 1 }, { dmg: 6 }, { area: 0.2, amount: 1 }, { cooldown: -0.25 }, { amount: 1, dmg: 6 }, { area: 0.2 }, { amount: 2, dmg: 8 }],
    levelText: ['+1 grêlon', '+6 dégâts', '+20 % zone, +1 grêlon', 'Plus fréquent', '+1 grêlon, +6 dégâts', '+20 % zone', '+2 grêlons, +8 dégâts'],
    evolution: { passive: 'trefle', into: 'grelon_comete' },
  },
  {
    id: 'fronde', name: 'Fronde à graines', pattern: 'bounce', color: '#9be26b',
    desc: 'Des graines rebondissent entre les ennemis.',
    base: P({ dmg: 12, cooldown: 1.2, amount: 1, speed: 420, pierce: 3, duration: 2.2 }),
    levels: [{ pierce: 1 }, { amount: 1 }, { dmg: 4 }, { pierce: 2 }, { amount: 1, dmg: 3 }, { speed: 80, pierce: 1 }, { amount: 1, dmg: 5 }],
    levelText: ['+1 rebond', '+1 graine', '+4 dégâts', '+2 rebonds', '+1 graine, +3 dégâts', 'Plus rapide, +1 rebond', '+1 graine, +5 dégâts'],
    evolution: { passive: 'ailes', into: 'fronde_foret' },
  },
  {
    id: 'lierre', name: 'Fouet-lierre', pattern: 'whip', color: '#6fd17a',
    desc: 'Fouette horizontalement les ennemis proches.',
    base: P({ dmg: 14, cooldown: 1.3, area: 1, knockback: 1.5, duration: 0.22 }),
    levels: [{ amount: 1 }, { dmg: 5 }, { area: 0.15 }, { dmg: 5, cooldown: -0.1 }, { area: 0.15 }, { dmg: 6 }, { dmg: 8, area: 0.1 }],
    levelText: ['Fouette des deux côtés', '+5 dégâts', '+15 % portée', '+5 dégâts, plus rapide', '+15 % portée', '+6 dégâts', '+8 dégâts, +10 % portée'],
    evolution: { passive: 'nectar', into: 'lierre_ronce' },
  },
  {
    id: 'spores', name: 'Spores', pattern: 'homing', color: '#b6f0c0',
    desc: 'Des spores lumineuses traquent les ennemis.',
    base: P({ dmg: 8, cooldown: 1.6, amount: 2, speed: 260, pierce: 1, duration: 3.2 }),
    levels: [{ amount: 1 }, { dmg: 3 }, { amount: 1 }, { cooldown: -0.2, dmg: 2 }, { amount: 1 }, { dmg: 4, pierce: 1 }, { amount: 2 }],
    levelText: ['+1 spore', '+3 dégâts', '+1 spore', 'Plus fréquent, +2 dégâts', '+1 spore', '+4 dégâts, perce +1', '+2 spores'],
    evolution: { passive: 'sablier', into: 'spores_jardin' },
  },
  {
    id: 'cloche', name: 'Cloche de bronze', pattern: 'ring', color: '#f6c76b',
    desc: 'Une onde sonore repousse et blesse tout autour.',
    base: P({ dmg: 12, cooldown: 3.2, area: 1, knockback: 3, speed: 260, duration: 0.9 }),
    levels: [{ dmg: 4 }, { area: 0.2 }, { cooldown: -0.3 }, { dmg: 6 }, { amount: 1 }, { area: 0.25, dmg: 4 }, { cooldown: -0.4, dmg: 6 }],
    levelText: ['+4 dégâts', '+20 % portée', 'Plus fréquent', '+6 dégâts', 'Double onde', '+25 % portée, +4 dégâts', 'Plus fréquent, +6 dégâts'],
    evolution: { passive: 'aimant', into: 'cloche_tocsin' },
  },
  {
    id: 'rayon', name: 'Rayon de miel', pattern: 'beam', color: '#ffe08a',
    desc: 'Un rayon de lumière tourne autour de toi.',
    base: P({ dmg: 7, cooldown: 5, amount: 1, area: 1, speed: 1.6, duration: 2.4, hitEvery: 0.3, knockback: 0.3 }),
    levels: [{ duration: 0.6 }, { dmg: 3 }, { amount: 1 }, { area: 0.2, speed: 0.3 }, { dmg: 3, duration: 0.6 }, { cooldown: -0.8 }, { amount: 1, dmg: 4 }],
    levelText: ['Dure plus longtemps', '+3 dégâts', '+1 rayon', '+20 % longueur, plus rapide', '+3 dégâts, dure plus', 'Plus fréquent', '+1 rayon, +4 dégâts'],
    evolution: { passive: 'rayonnement', into: 'rayon_soleil' },
    unlock: 'reine',
  },
  {
    id: 'faucille', name: 'Faucille de cire', pattern: 'boomerang', color: '#ffbe76',
    desc: 'Lance une faucille qui revient vers toi.',
    base: P({ dmg: 14, cooldown: 1.8, amount: 1, speed: 420, pierce: 99, duration: 1.4, knockback: 1, hitEvery: 0.4 }),
    levels: [{ dmg: 5 }, { amount: 1 }, { speed: 60, area: 0.15 }, { dmg: 6 }, { amount: 1 }, { area: 0.2, dmg: 4 }, { amount: 1, dmg: 6 }],
    levelText: ['+5 dégâts', '+1 faucille', 'Plus vive, +15 % taille', '+6 dégâts', '+1 faucille', '+20 % taille, +4 dégâts', '+1 faucille, +6 dégâts'],
    evolution: { passive: 'tambour', into: 'faucille_lune' },
    unlock: 'bourdon',
  },
];

const evo = (id: string, from: string, name: string, desc: string, color: string, base: Partial<WeaponParams>): WeaponDef => {
  const src = BASE_WEAPONS.find((w) => w.id === from);
  if (!src) throw new Error(`évolution sans arme de base : ${from}`);
  return { id, name, desc, pattern: src.pattern, color, base: P({ ...base }), levels: [], levelText: [], evolved: true };
};

/** Évolutions : obtenues dans un coffre quand l'arme est au niveau 8 avec son passif. */
export const EVOLVED_WEAPONS: WeaponDef[] = [
  evo('dard_roi', 'dard', 'Dard du Roi', 'Une salve continue de dards royaux qui transpercent tout.', '#fff0a8', { dmg: 26, cooldown: 0.35, amount: 5, speed: 640, pierce: 6, duration: 1.6 }),
  evo('essaim_eternel', 'essaim', 'Essaim éternel', 'Les abeilles ne repartent plus jamais.', '#fff3b0', { dmg: 22, cooldown: 0.1, amount: 6, area: 1.5, speed: 4.2, duration: 9999, hitEvery: 0.3, knockback: 1.8 }),
  evo('pollen_aube', 'pollen', "Pollen de l'Aube", 'Une aura immense qui soigne quand elle tue.', '#fdfdb0', { dmg: 12, area: 2.4, hitEvery: 0.35, knockback: 0.4, slow: 0.35 }),
  evo('cire_volcan', 'cire', 'Volcan de cire', 'Les flaques se réunissent en lacs ardents.', '#ff6a2b', { dmg: 16, cooldown: 1.8, amount: 5, area: 1.8, duration: 4, hitEvery: 0.35, knockback: 0 }),
  evo('marteau_forge', 'marteau', 'Marteau-forge', 'Chaque frappe libère une onde de chaleur.', '#ff9e3d', { dmg: 60, cooldown: 0.9, area: 1.8, amount: 2, knockback: 3, duration: 0.3 }),
  evo('grelon_comete', 'grelon', "Comète d'ambre", 'Une pluie de comètes qui laisse des éclats.', '#ffd76b', { dmg: 40, cooldown: 1, amount: 8, area: 1.6, knockback: 1 }),
  evo('fronde_foret', 'fronde', 'Fronde-forêt', 'Les graines germent à chaque rebond.', '#b8ff7a', { dmg: 24, cooldown: 0.9, amount: 4, speed: 560, pierce: 10, duration: 3 }),
  evo('lierre_ronce', 'lierre', 'Ronce vivante', 'Le fouet draine la vie des ennemis.', '#8af08e', { dmg: 40, cooldown: 0.8, amount: 2, area: 1.6, knockback: 2, duration: 0.25 }),
  evo('spores_jardin', 'spores', 'Jardin de spores', 'Un torrent de spores chercheuses.', '#d4ffd9', { dmg: 18, cooldown: 0.6, amount: 6, speed: 320, pierce: 3, duration: 4 }),
  evo('cloche_tocsin', 'cloche', 'Tocsin', 'Le glas de la Nuée : immense, aimante les gemmes.', '#ffe39a', { dmg: 38, cooldown: 1.8, area: 2.2, knockback: 4, speed: 360, duration: 1.1, amount: 2 }),
  evo('rayon_soleil', 'rayon', 'Soleil captif', 'Quatre rayons tournent sans fin.', '#fff6c2', { dmg: 18, cooldown: 0.1, amount: 4, area: 1.6, speed: 2.2, duration: 9999, hitEvery: 0.2, knockback: 0.4 }),
  evo('faucille_lune', 'faucille', 'Faucille de lune', 'Des croissants géants qui reviennent sans cesse.', '#ffe0b0', { dmg: 36, cooldown: 1, amount: 4, speed: 520, pierce: 99, duration: 1.6, area: 1.8, knockback: 1.4, hitEvery: 0.3 }),
];

export const ALL_WEAPONS: WeaponDef[] = [...BASE_WEAPONS, ...EVOLVED_WEAPONS];

const BY_ID = new Map(ALL_WEAPONS.map((w) => [w.id, w]));

export function weaponDef(id: string): WeaponDef {
  const w = BY_ID.get(id);
  if (!w) throw new Error(`arme inconnue : ${id}`);
  return w;
}

/** Paramètres cumulés d'une arme au niveau donné. */
export function weaponParams(id: string, level: number): WeaponParams {
  const def = weaponDef(id);
  const p: WeaponParams = { ...def.base };
  const n = Math.min(level, MAX_WEAPON_LEVEL) - 1;
  for (let i = 0; i < n; i++) {
    const inc = def.levels[i];
    if (!inc) continue;
    for (const k of Object.keys(inc) as (keyof WeaponParams)[]) p[k] += inc[k] ?? 0;
  }
  return p;
}

export function maxLevelOf(id: string): number {
  return weaponDef(id).evolved ? 1 : MAX_WEAPON_LEVEL;
}
