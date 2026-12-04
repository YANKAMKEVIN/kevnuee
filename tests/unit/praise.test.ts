import { describe, expect, it } from 'vitest';
import { applyRun, summarize } from '../../src/meta/progress';
import { CROWD_RADIUS, deathCause, endingButtons, endingOf, endingTitle, LOSE_TITLE, nextReward, performanceLine, QUIT_TITLE, WIN_TITLES } from '../../src/meta/praise';
import { defaultSave } from '../../src/save/schema';
import type { World } from '../../src/sim/state';
import { newWorld, playBot } from './helpers';

function won(seed: number, kills: number): World {
  const w = newWorld({ seed });
  w.phase = 'victory';
  w.time = 900;
  w.kills = kills;
  w.bossesKilled = ['reine', 'bourdon', 'mere'];
  return w;
}

describe('fin de partie : titres', () => {
  it('6 à 8 titres de victoire, tous différents, qui varient d’une aube à l’autre', () => {
    expect(WIN_TITLES.length).toBeGreaterThanOrEqual(6);
    expect(WIN_TITLES.length).toBeLessThanOrEqual(8);
    expect(new Set(WIN_TITLES).size).toBe(WIN_TITLES.length);
    const seen = new Set(Array.from({ length: 40 }, (_, i) => endingTitle('victoire', won(i, 1000 + i * 7))));
    expect(seen.size).toBeGreaterThanOrEqual(6);
  });

  it('défaite et abandon ont leur propre titre, sans faux triomphe', () => {
    const w = newWorld();
    w.phase = 'dead';
    expect(endingOf(w, false)).toBe('defaite');
    expect(endingOf(w, true)).toBe('abandon');
    expect(endingTitle('defaite', w)).toBe(LOSE_TITLE);
    expect(endingTitle('abandon', w)).toBe(QUIT_TITLE);
    expect(WIN_TITLES).not.toContain(LOSE_TITLE as never);
  });
});

describe('fin de partie : la phrase qui nomme', () => {
  it('la victoire nomme la terre, les créatures, les boss et le niveau', () => {
    const w = won(3, 2345);
    w.evolutions = ['nuee'];
    const line = performanceLine('victoire', w, 'Prairie d’Ambre');
    expect(line).toContain('Prairie d’Ambre libérée');
    expect(line).toContain('2 345 créatures vaincues');
    expect(line).toContain('3 boss abattus');
    expect(line).toContain('1 arme évoluée');
  });

  it('l’échec dit pourquoi : la foule autour du joueur, ou le boss encore debout', () => {
    const w = playBot(newWorld({ seed: 9 }), 60);
    w.phase = 'dead';
    const p = w.player;
    let n = 0;
    for (const e of w.enemies) {
      if (!e.alive) continue;
      e.x = p.x + (n % 2 ? 40 : -40);
      e.y = p.y;
      n++;
    }
    expect(n).toBeGreaterThan(1);
    expect(deathCause(w)).toMatch(new RegExp(`à 01:00, au milieu de ${n} créatures\\.$`));
    for (const e of w.enemies) e.x = p.x + CROWD_RADIUS * 3;
    expect(deathCause(w)).toBe('Tes PV sont tombés à zéro à 01:00.');
    w.bossAlive = 'reine';
    expect(performanceLine('defaite', w, 'Prairie d’Ambre')).toBe('La Reine Fanée a eu le dernier mot à 01:00.');
    expect(performanceLine('abandon', w, 'Prairie d’Ambre')).toBe('Garde quittée à 01:00 sur Prairie d’Ambre.');
  });
});

describe('fin de partie : ce qui attend le joueur', () => {
  it('un déblocage tout frais passe en premier', () => {
    const save = defaultSave();
    const w = won(1, 1500);
    const out = applyRun(save, summarize(w));
    expect(out.newAchievements).toContain('clear_prairie');
    expect(nextReward(save, out.newAchievements)).toMatch(/^Débloqué : /);
  });

  it('sinon, le prochain cap avec le record à battre', () => {
    const save = defaultSave();
    save.life.bestTime.prairie = 192;
    expect(nextReward(save, [])).toBe('Prochain cap : survivre 5 minutes (record : 03:12).');
    save.achievements.push('survive_5');
    expect(nextReward(save, [])).toBe('Prochain cap : survivre 10 minutes (record : 03:12) · Débloque Sauge.');
  });
});

describe('fin de partie : boutons', () => {
  it('« Revanche » seulement après une défaite, relance en un toucher', () => {
    expect(endingButtons('defaite')).toEqual({ primary: 'rejouer', retry: 'Revanche', camp: 'Rentrer à la ruche' });
    expect(endingButtons('abandon').retry).not.toBe('Revanche');
    expect(endingButtons('abandon').primary).toBe('rejouer');
    const win = endingButtons('victoire');
    expect(win.primary).toBe('retour');
    expect(win.retry).not.toBe('Revanche');
  });
});
