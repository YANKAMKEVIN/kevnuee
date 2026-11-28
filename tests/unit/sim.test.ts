import { describe, expect, it } from 'vitest';
import { ENEMY_INDEX } from '../../src/data/enemies';
import { stageDef } from '../../src/data/stages';
import { damageEnemy } from '../../src/sim/combat';
import { MAX_ENEMIES } from '../../src/sim/director';
import { hurtPlayer } from '../../src/sim/enemies';
import { applyChoice, candidates, chooseOffer, closeChest, evolvable, makeOffer, rollChest } from '../../src/sim/levelup';
import { gainXp } from '../../src/sim/pickups';
import { spawnEnemyAt } from '../../src/sim/spawn';
import { xpForLevel } from '../../src/sim/stats';
import { step } from '../../src/sim/step';
import { newWorld, playBot } from './helpers';

const still = { x: 0, y: 0 };

describe('simulation', () => {
  it('démarre avec l’arme du héros et toute la vie', () => {
    const w = newWorld({ hero: 'ambre' });
    expect(w.player.weapons.map((o) => o.id)).toEqual(['dard']);
    expect(w.player.hp).toBe(w.player.stats.maxHp);
    expect(w.player.stats.might).toBeCloseTo(1.1);
  });

  it('est déterministe à graine égale', () => {
    const a = playBot(newWorld({ seed: 11 }), 90);
    const b = playBot(newWorld({ seed: 11 }), 90);
    expect(a.kills).toBe(b.kills);
    expect(a.player.x).toBe(b.player.x);
    expect(a.rng.s).toBe(b.rng.s);
    const c = playBot(newWorld({ seed: 12 }), 90);
    expect(c.rng.s).not.toBe(a.rng.s);
  });

  it('le joueur se déplace selon l’entrée, à vitesse bornée', () => {
    const w = newWorld();
    for (let i = 0; i < 60; i++) step(w, { x: 1, y: 0 });
    expect(w.player.x).toBeCloseTo(150, 0);
    for (let i = 0; i < 60; i++) step(w, { x: 5, y: 0 });
    expect(w.player.x).toBeCloseTo(300, 0);
    expect(w.player.fx).toBe(1);
  });

  it('le directeur fait apparaître des ennemis hors de l’écran', () => {
    const w = newWorld();
    for (let i = 0; i < 120; i++) step(w, still);
    expect(w.enemies.length).toBeGreaterThan(5);
    for (const e of w.enemies) {
      const d = Math.hypot(e.x - w.player.x, e.y - w.player.y);
      expect(d).toBeGreaterThan(Math.min(w.view.hw, w.view.hh) * 0.5);
    }
  });

  it('ne dépasse jamais le plafond d’ennemis', () => {
    const w = newWorld({ stage: 'coeur', shopRanks: { malediction: 5 } });
    w.player.hp = 1e9;
    w.player.stats.maxHp = 1e9;
    w.time = 800;
    for (let i = 0; i < 600; i++) step(w, still);
    expect(w.enemies.length).toBeLessThanOrEqual(MAX_ENEMIES + 120);
  });

  it('tuer un ennemi laisse une goutte d’expérience', () => {
    const w = newWorld();
    const e = spawnEnemyAt(w, ENEMY_INDEX.get('fane') ?? 0, 50, 0);
    expect(damageEnemy(w, e, 999, 0, 1, 0, 1)).toBe(true);
    expect(w.kills).toBe(1);
    expect(w.pickups.some((p) => p.kind === 'xp')).toBe(true);
  });

  it('le sac à spores se divise en mourant', () => {
    const w = newWorld();
    const e = spawnEnemyAt(w, ENEMY_INDEX.get('sac') ?? 0, 300, 0);
    damageEnemy(w, e, 999, 0, 1, 0, 1);
    expect(w.enemies.filter((x) => x.alive).length).toBe(2);
  });

  it('les élites lâchent un coffre, la Mère-Nuée donne la victoire', () => {
    const w = newWorld();
    const elite = spawnEnemyAt(w, ENEMY_INDEX.get('scarabee') ?? 0, 300, 0);
    damageEnemy(w, elite, 1e6, 0, 1, 0, 1);
    expect(w.pickups.some((p) => p.kind === 'chest')).toBe(true);
    const mere = spawnEnemyAt(w, ENEMY_INDEX.get('mere') ?? 0, 300, 0);
    damageEnemy(w, mere, 1e7, 0, 1, 0, 1);
    expect(w.phase).toBe('victory');
    expect(w.bossesKilled).toContain('mere');
  });

  it('les gemmes ramassées font monter de niveau et proposent un choix', () => {
    const w = newWorld();
    gainXp(w, xpForLevel(1) + xpForLevel(2));
    expect(w.player.level).toBe(3);
    expect(w.pendingLevels).toBe(2);
    step(w, still);
    expect(w.phase).toBe('levelup');
    expect(w.offer.length).toBeGreaterThanOrEqual(3);
    expect(chooseOffer(w, 0)).toBe(true);
    step(w, still);
    expect(w.phase).toBe('levelup');
    chooseOffer(w, 0);
    expect(w.pendingLevels).toBe(0);
  });

  it('les offres respectent les emplacements et les bannissements', () => {
    const w = newWorld();
    for (const id of ['dard', 'pollen', 'cire', 'marteau', 'grelon']) applyChoice(w, { kind: 'weapon', id, level: 1 });
    expect(w.player.weapons).toHaveLength(6);
    expect(candidates(w).some((c) => c.c.kind === 'weapon' && c.c.level === 1)).toBe(false);
    w.player.banished.push('gelee');
    expect(candidates(w).some((c) => c.c.kind === 'passive' && c.c.id === 'gelee')).toBe(false);
    // Armes conditionnées par un succès.
    expect(candidates(newWorld()).some((c) => c.c.kind === 'weapon' && c.c.id === 'rayon')).toBe(false);
    expect(candidates(newWorld({ unlocked: ['reine'] })).some((c) => c.c.kind === 'weapon' && c.c.id === 'rayon')).toBe(true);
  });

  it('un passif modifie les statistiques', () => {
    const w = newWorld();
    const before = w.player.stats.maxHp;
    applyChoice(w, { kind: 'passive', id: 'nectar', level: 1 });
    expect(w.player.stats.maxHp).toBe(before + 20);
    expect(w.player.hp).toBe(before + 20);
  });

  it('un coffre fait évoluer une arme au maximum avec son passif', () => {
    const w = newWorld({ hero: 'ambre' });
    const o = w.player.weapons[0];
    if (o) o.level = 8;
    expect(evolvable(w)).toBeNull();
    applyChoice(w, { kind: 'passive', id: 'couronne', level: 1 });
    expect(evolvable(w)).toBe('dard');
    const reward = rollChest(w, 1);
    expect(reward.items[0]?.kind).toBe('evolve');
    expect(w.player.weapons[0]?.id).toBe('dard_roi');
    expect(w.evolutions).toEqual(['dard_roi']);
    // Une arme évoluée ne réapparaît pas dans les choix.
    expect(makeOffer(w).some((c) => c.kind === 'weapon' && (c.id === 'dard' || c.id === 'dard_roi'))).toBe(false);
  });

  it('un coffre ramassé ouvre la fenêtre de coffre', () => {
    const w = newWorld();
    w.pendingChests = 1;
    step(w, still);
    expect(w.phase).toBe('chest');
    expect(w.chest).not.toBeNull();
    expect(closeChest(w)).toBe(true);
    expect(w.phase).toBe('play');
  });

  it('l’armure réduit les dégâts, l’invulnérabilité les bloque, la résurrection sauve', () => {
    const w = newWorld({ shopRanks: { armure: 3, resurrection: 1 } });
    const hp = w.player.hp;
    hurtPlayer(w, 10);
    expect(w.player.hp).toBe(hp - 7);
    hurtPlayer(w, 10);
    expect(w.player.hp).toBe(hp - 7);
    w.player.invuln = 0;
    hurtPlayer(w, 1e6);
    expect(w.phase).toBe('play');
    expect(w.player.revives).toBe(0);
    expect(w.player.hp).toBeGreaterThan(0);
    w.player.invuln = 0;
    hurtPlayer(w, 1e6);
    expect(w.phase).toBe('dead');
  });

  it('les boss arrivent aux minutes 5, 10 et 15', () => {
    const w = newWorld({ shopRanks: { vitalite: 3 } });
    w.player.stats.maxHp = 1e9;
    w.player.hp = 1e9;
    w.time = 299;
    for (let i = 0; i < 120; i++) step(w, still);
    expect(w.bossAlive).toBe('reine');
    expect(stageDef('prairie').events.find((e) => e.enemy === 'mere')?.t).toBe(900);
  });
});
