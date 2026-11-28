import type { Enemy, Fx, Pickup, Proj, Shot, World } from './state';
import { MAX_SLOTS } from './state';

/** Réserves d'objets morts réutilisés (hors sauvegarde) pour limiter le ramasse-miettes sur mobile. */
const spare = { enemies: [] as Enemy[], projs: [] as Proj[], shots: [] as Shot[], pickups: [] as Pickup[], fx: [] as Fx[] };

export function newEnemy(w: World): Enemy {
  const e = spare.enemies.pop() ?? ({ hitCd: new Array<number>(MAX_SLOTS).fill(0) } as Enemy);
  e.id = w.nextId++;
  e.alive = true;
  e.kx = 0;
  e.ky = 0;
  e.flash = 0;
  e.slowT = 0;
  e.slow = 0;
  e.t = 0;
  e.phase = 0;
  e.dx = 0;
  e.dy = 0;
  e.elite = false;
  e.boss = false;
  for (let i = 0; i < MAX_SLOTS; i++) e.hitCd[i] = 0;
  w.enemies.push(e);
  return e;
}

export function newProj(w: World): Proj {
  const p = spare.projs.pop() ?? ({ hits: [] as number[] } as Proj);
  p.alive = true;
  p.hits.length = 0;
  p.target = -1;
  p.angle = 0;
  p.phase = 0;
  p.knock = 1;
  w.projs.push(p);
  return p;
}

export function newShot(w: World): Shot {
  const s = spare.shots.pop() ?? ({} as Shot);
  s.alive = true;
  w.shots.push(s);
  return s;
}

export function newPickup(w: World): Pickup {
  const p = spare.pickups.pop() ?? ({} as Pickup);
  p.alive = true;
  p.pulled = false;
  w.pickups.push(p);
  return p;
}

export function newFx(w: World): Fx {
  const f = spare.fx.pop() ?? ({} as Fx);
  f.alive = true;
  f.done = false;
  f.t = 0;
  w.fx.push(f);
  return f;
}

function compactList<T extends { alive: boolean }>(list: T[], bin: T[]): void {
  let j = 0;
  for (let i = 0; i < list.length; i++) {
    const it = list[i] as T;
    if (it.alive) list[j++] = it;
    else if (bin.length < 2000) bin.push(it);
  }
  list.length = j;
}

/** Retire les entités mortes en conservant l'ordre (déterminisme). */
export function compact(w: World): void {
  compactList(w.enemies, spare.enemies);
  compactList(w.projs, spare.projs);
  compactList(w.shots, spare.shots);
  compactList(w.pickups, spare.pickups);
  compactList(w.fx, spare.fx);
}
