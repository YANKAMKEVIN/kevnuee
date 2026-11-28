import { describe, expect, it } from 'vitest';
import type { RunSummary } from '../../src/data/achievements';
import { applyRun, buy, heroUnlocked, nextCost, refundAll, runConfig, stageUnlocked, summarize } from '../../src/meta/progress';
import { defaultSave } from '../../src/save/schema';
import { newWorld } from './helpers';

const run = (over: Partial<RunSummary> = {}): RunSummary => ({
  stage: 'prairie', hero: 'mielle', time: 100, victory: false, kills: 50, level: 5, gold: 40, bossesKilled: [], evolutions: [], maxWeapons: 2, noHitMinute: false, ...over,
});

describe('progression permanente', () => {
  it('ajoute le miel et les statistiques', () => {
    const s = defaultSave();
    const out = applyRun(s, run());
    expect(out.gold).toBe(40);
    expect(s.gold).toBe(40);
    expect(s.life.runs).toBe(1);
    expect(s.life.kills).toBe(50);
    expect(s.life.bestTime.prairie).toBe(100);
  });

  it('une victoire débloque Orin, le Marais et rapporte un bonus', () => {
    const s = defaultSave();
    expect(heroUnlocked(s, 'orin')).toBe(false);
    expect(stageUnlocked(s, 'marais')).toBe(false);
    const out = applyRun(s, run({ victory: true, time: 905, bossesKilled: ['reine', 'bourdon', 'mere'] }));
    expect(out.gold).toBe(290);
    expect(out.newAchievements).toEqual(expect.arrayContaining(['clear_prairie', 'reine', 'bourdon', 'survive_10']));
    expect(heroUnlocked(s, 'orin')).toBe(true);
    expect(heroUnlocked(s, 'sauge')).toBe(true);
    expect(stageUnlocked(s, 'marais')).toBe(true);
    expect(stageUnlocked(s, 'serre')).toBe(false);
    expect(s.life.heroWins).toEqual(['mielle']);
    // Un succès n'est jamais attribué deux fois.
    expect(applyRun(s, run({ victory: true })).newAchievements).not.toContain('clear_prairie');
  });

  it('les succès cumulés se débloquent sur plusieurs parties', () => {
    const s = defaultSave();
    applyRun(s, run({ kills: 1500 }));
    expect(heroUnlocked(s, 'bran')).toBe(false);
    applyRun(s, run({ kills: 600 }));
    expect(heroUnlocked(s, 'bran')).toBe(true);
  });

  it('achats, plafonds et remboursement exact', () => {
    const s = defaultSave();
    s.gold = 100000;
    const c1 = nextCost(s, 'puissance') ?? 0;
    expect(buy(s, 'puissance')).toBe(true);
    expect(s.gold).toBe(100000 - c1);
    expect(buy(s, 'quantite')).toBe(true);
    expect(nextCost(s, 'quantite')).toBeNull();
    expect(buy(s, 'quantite')).toBe(false);
    const spent = 100000 - s.gold;
    expect(refundAll(s)).toBe(spent);
    expect(s.gold).toBe(100000);
    expect(s.shop).toEqual({});
    s.gold = 0;
    expect(buy(s, 'puissance')).toBe(false);
    expect(buy(s, 'inconnu')).toBe(false);
  });

  it('la boutique et les succès passent dans la configuration de partie', () => {
    const s = defaultSave();
    s.shop.vitalite = 3;
    s.achievements.push('reine');
    const cfg = runConfig(s, 'ambre', 'prairie', 5);
    const w = newWorld(cfg);
    expect(w.player.stats.maxHp).toBe(130);
    expect(w.unlocked).toContain('reine');
  });

  it('résume une partie', () => {
    const w = newWorld();
    w.kills = 12;
    w.phase = 'victory';
    const r = summarize(w);
    expect(r.victory).toBe(true);
    expect(r.kills).toBe(12);
  });
});
