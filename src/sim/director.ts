import { rnd, weighted } from '../core/rng';
import { TAU } from '../core/math';
import { ENEMY_INDEX } from '../data/enemies';
import { RUN_LENGTH, stageDef, type StageEvent } from '../data/stages';
import { spawnAtEdge, spawnEnemyAt } from './spawn';
import type { World } from './state';

export const MAX_ENEMIES = 520;
/** Distance minimale (px) entre le joueur et la nuée d'ouverture qui passe à côté de lui. */
export const SWOOP_CLEAR = 80;

function typeOf(id: string): number {
  const t = ENEMY_INDEX.get(id);
  if (t === undefined) throw new Error(`ennemi inconnu : ${id}`);
  return t;
}

function runEvent(w: World, ev: StageEvent): void {
  const p = w.player;
  const type = typeOf(ev.enemy);
  const R = Math.hypot(w.view.hw, w.view.hh) + 30;
  switch (ev.kind) {
    case 'boss': {
      const a = rnd(w.rng) * TAU;
      spawnEnemyAt(w, type, p.x + Math.cos(a) * R, p.y + Math.sin(a) * R);
      w.bossAlive = ev.enemy;
      w.events.push({ k: 'boss', id: ev.enemy });
      break;
    }
    case 'elite':
      for (let i = 0; i < ev.count; i++) spawnAtEdge(w, type);
      w.events.push({ k: 'warn', text: ev.count > 1 ? 'Des scarabées blindés approchent' : 'Un scarabée blindé approche' });
      break;
    case 'ring': {
      const r = Math.min(w.view.hw, w.view.hh) * 0.95;
      for (let i = 0; i < ev.count; i++) {
        const a = (i / ev.count) * TAU;
        spawnEnemyAt(w, type, p.x + Math.cos(a) * r, p.y + Math.sin(a) * r);
      }
      w.events.push({ k: 'warn', text: 'Encerclement !' });
      break;
    }
    case 'swoop': {
      // Une colonne traverse l'écran d'un bord à l'autre.
      const a = ev.dir ?? rnd(w.rng) * TAU;
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      // Décalage latéral : la colonne passe à côté du joueur au lieu de lui foncer dessus.
      // Le papillon le plus proche passe à SWOOP_CLEAR au moins du joueur.
      const side = ev.offset ? Math.max(SWOOP_CLEAR, ev.offset * Math.min(w.view.hw, w.view.hh)) + ev.count * 11 : 0;
      // Nuée d'ouverture : elle part juste derrière le bord de l'écran, pour entrer dans le champ aussitôt.
      const from = ev.offset ? Math.abs(dx) * w.view.hw + Math.abs(dy) * w.view.hh + 30 : R;
      for (let i = 0; i < ev.count; i++) {
        const off = side + (i - ev.count / 2) * 22;
        const e = spawnEnemyAt(w, type, p.x - dx * from - dy * off + (rnd(w.rng) - 0.5) * 40, p.y - dy * from + dx * off);
        e.dx = dx;
        e.dy = dy;
        if (ev.enemy !== 'papillon') { e.t = 0; }
      }
      w.events.push({ k: 'warn', text: ev.text ?? 'Une nuée traverse !' });
      break;
    }
    case 'swarm':
      for (let i = 0; i < ev.count; i++) spawnAtEdge(w, type);
      w.events.push({ k: 'warn', text: 'La Nuée se déchaîne !' });
      break;
  }
}

/** Fait apparaître les ennemis selon la vague de la minute en cours et les événements planifiés. */
export function direct(w: World, dt: number): void {
  const st = stageDef(w.stage);
  while (w.eventIndex < st.events.length) {
    const ev = st.events[w.eventIndex];
    if (!ev || ev.t > w.time) break;
    w.eventIndex++;
    runEvent(w, ev);
  }
  // Après l'apparition de la Mère-Nuée, plus de renforts ordinaires.
  if (w.time >= RUN_LENGTH) return;
  const wave = st.waves[Math.min(st.waves.length - 1, Math.floor(w.time / 60))];
  if (!wave) return;
  const mul = st.spawnMul * w.player.stats.curse;
  let alive = 0;
  for (const e of w.enemies) if (e.alive) alive++;
  if (alive >= MAX_ENEMIES) return;
  const weights = wave.roster.map((r) => r[1]);
  const spawnOne = (): void => {
    const pickI = weighted(w.rng, weights);
    const entry = wave.roster[pickI];
    if (entry) spawnAtEdge(w, typeOf(entry[0]));
  };
  // Remplissage rapide jusqu'au minimum, puis flux continu.
  const minute = w.time / 60;
  const min = Math.round(wave.min * mul * (1 + Math.max(0, minute - 6) * 0.14));
  let deficit = Math.min(8, min - alive);
  while (deficit-- > 0) spawnOne();
  // Flux continu, freiné quand l'écran est déjà bien rempli.
  const crowd = alive > min * 1.6 ? 0.25 : 1;
  w.spawnAcc += wave.rate * 0.55 * mul * crowd * dt;
  while (w.spawnAcc >= 1) {
    w.spawnAcc -= 1;
    if (alive++ < MAX_ENEMIES) spawnOne();
  }
}
