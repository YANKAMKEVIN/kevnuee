import type { Enemy } from './state';

/** Grille spatiale reconstruite à chaque étape : requêtes de voisinage en O(1) par cellule. */
export class Grid {
  readonly cell: number;
  private cells = new Map<number, number[]>();
  private pool: number[][] = [];
  private used: number[][] = [];

  constructor(cell = 64) {
    this.cell = cell;
  }

  private key(cx: number, cy: number): number {
    return (cx + 32768) * 65536 + (cy + 32768);
  }

  rebuild(enemies: Enemy[]): void {
    for (const arr of this.used) {
      arr.length = 0;
      this.pool.push(arr);
    }
    this.used.length = 0;
    this.cells.clear();
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e || !e.alive) continue;
      const k = this.key(Math.floor(e.x / this.cell), Math.floor(e.y / this.cell));
      let arr = this.cells.get(k);
      if (!arr) {
        arr = this.pool.pop() ?? [];
        this.used.push(arr);
        this.cells.set(k, arr);
      }
      arr.push(i);
    }
  }

  /** Appelle `fn` pour chaque indice d'ennemi dont la cellule touche le cercle (x, y, r). */
  query(x: number, y: number, r: number, fn: (index: number) => void): void {
    const c = this.cell;
    const x0 = Math.floor((x - r) / c);
    const x1 = Math.floor((x + r) / c);
    const y0 = Math.floor((y - r) / c);
    const y1 = Math.floor((y + r) / c);
    for (let cx = x0; cx <= x1; cx++) {
      for (let cy = y0; cy <= y1; cy++) {
        const arr = this.cells.get(this.key(cx, cy));
        if (!arr) continue;
        for (let i = 0; i < arr.length; i++) fn(arr[i] as number);
      }
    }
  }
}
