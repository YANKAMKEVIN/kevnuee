/**
 * La récolte qui file (version 1.5) : les gouttes de miel étaient de petits points qui glissaient
 * vers le héros sans qu'on les voie. Désormais :
 * - une goutte aspirée grossit et laisse une traîne dorée qui pointe à l'opposé du héros, plus longue
 *   quand elle file plus vite ;
 * - chaque goutte bue fait jaillir un petit anneau de miel autour du héros (une « gorgée ») ;
 * - l'aimant ramassé déclenche une grande onde dorée qui balaie l'écran, et toutes les gouttes
 *   convergent en traînées vers le héros.
 * Fonctions pures, testées dans tests/unit/harvest.test.ts ; renderer.ts les dessine.
 */

/** Taille d'une goutte aspirée par rapport à une goutte posée. */
export const PULLED_SCALE = 1.35;

/** Vitesse d'aspiration (unités/s) en fonction de la distance, comme dans sim/pickups.ts. */
export function pullSpeed(dist: number): number {
  return 520 + Math.max(0, 300 - dist) * 2;
}

/**
 * Traîne d'une goutte en (x, y) aspirée vers le héros en (hx, hy) : extrémité de la queue (à l'opposé
 * du héros), largeur et opacité. `null` quand la goutte est presque arrivée.
 */
export function trail(x: number, y: number, hx: number, hy: number): { tx: number; ty: number; width: number; alpha: number } | null {
  const dx = hx - x;
  const dy = hy - y;
  const d = Math.hypot(dx, dy);
  if (d < 26) return null;
  const len = Math.min(46, 10 + (pullSpeed(d) - 520) * 0.04 + d * 0.06);
  return { tx: x - (dx / d) * len, ty: y - (dy / d) * len, width: 9, alpha: Math.min(0.95, 0.5 + d / 400) };
}

/** Gorgée : petit anneau de miel autour du héros à chaque goutte bue (0,32 s). */
export const SIP_LIFE = 0.32;
/** Gorgées affichées au plus à la fois (les autres se fondent dans les premières). */
export const MAX_SIPS = 6;

export function sip(age: number): { r: number; alpha: number } | null {
  if (age < 0 || age >= SIP_LIFE) return null;
  const k = age / SIP_LIFE;
  return { r: 20 + 22 * (1 - (1 - k) ** 2), alpha: (1 - k) * 0.9 };
}

/** Onde de l'aimant : anneau doré qui balaie tout l'écran (0,8 s), rayon final selon la taille de la vue. */
export const MAGNET_LIFE = 0.8;

export function magnetWave(age: number, hw: number, hh: number): { r: number; alpha: number; width: number } | null {
  if (age < 0 || age >= MAGNET_LIFE) return null;
  const k = age / MAGNET_LIFE;
  const e = 1 - (1 - k) ** 3;
  return { r: 30 + e * Math.hypot(hw, hh) * 1.05, alpha: (1 - k) ** 1.2, width: 6 + 18 * (1 - k) };
}

/** Fait vieillir une liste d'âges et retire ceux qui sont finis. */
export function ageAll(ages: number[], dt: number, life: number): number[] {
  const out: number[] = [];
  for (const a of ages) if (a + dt < life) out.push(a + dt);
  return out;
}
