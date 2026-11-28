import type { Enemy, World } from './state';

/** Les `n` ennemis vivants les plus proches d'un point, dans un rayon donné. */
export function nearest(w: World, x: number, y: number, n: number, maxR = 900, exclude?: number[]): Enemy[] {
  const best: Enemy[] = [];
  const bestD: number[] = [];
  const max2 = maxR * maxR;
  for (const e of w.enemies) {
    if (!e.alive) continue;
    if (exclude && exclude.includes(e.id)) continue;
    const d = (e.x - x) ** 2 + (e.y - y) ** 2;
    if (d > max2) continue;
    if (best.length < n) {
      best.push(e);
      bestD.push(d);
    } else {
      let worst = 0;
      for (let i = 1; i < bestD.length; i++) if ((bestD[i] as number) > (bestD[worst] as number)) worst = i;
      if (d < (bestD[worst] as number)) {
        best[worst] = e;
        bestD[worst] = d;
      }
    }
  }
  const order = best.map((e, i) => [e, bestD[i] as number] as const).sort((a, b) => a[1] - b[1]);
  return order.map((o) => o[0]);
}

/** Ennemis visibles à l'écran (pour les frappes du ciel et les flaques). */
export function visible(w: World): Enemy[] {
  const p = w.player;
  const out: Enemy[] = [];
  for (const e of w.enemies) {
    if (e.alive && Math.abs(e.x - p.x) < w.view.hw && Math.abs(e.y - p.y) < w.view.hh) out.push(e);
  }
  return out;
}
