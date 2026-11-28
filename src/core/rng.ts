/** Générateur pseudo-aléatoire déterministe (mulberry32). L'état tient dans un entier : sérialisable. */
export interface Rng {
  s: number;
}

export function makeRng(seed: number): Rng {
  return { s: seed >>> 0 || 0x9e3779b9 };
}

/** Nombre dans [0, 1). Fait avancer l'état. */
export function rnd(r: Rng): number {
  r.s = (r.s + 0x6d2b79f5) >>> 0;
  let t = r.s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function rndRange(r: Rng, a: number, b: number): number {
  return a + (b - a) * rnd(r);
}

export function rndInt(r: Rng, n: number): number {
  return Math.floor(rnd(r) * n);
}

export function pick<T>(r: Rng, arr: readonly T[]): T {
  const v = arr[rndInt(r, arr.length)];
  if (v === undefined) throw new Error('pick: tableau vide');
  return v;
}

/** Tirage pondéré : renvoie l'indice choisi. */
export function weighted(r: Rng, weights: readonly number[]): number {
  let total = 0;
  for (const w of weights) total += Math.max(0, w);
  if (total <= 0) return -1;
  let x = rnd(r) * total;
  for (let i = 0; i < weights.length; i++) {
    x -= Math.max(0, weights[i] ?? 0);
    if (x < 0) return i;
  }
  return weights.length - 1;
}
