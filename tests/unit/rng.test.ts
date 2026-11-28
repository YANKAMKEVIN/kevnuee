import { describe, expect, it } from 'vitest';
import { makeRng, pick, rnd, rndInt, weighted } from '../../src/core/rng';
import { angleDiff, clamp, fnv1a, formatTime, norm } from '../../src/core/math';

describe('aléatoire déterministe', () => {
  it('même graine, même suite', () => {
    const a = makeRng(7);
    const b = makeRng(7);
    for (let i = 0; i < 100; i++) expect(rnd(a)).toBe(rnd(b));
  });

  it('reste dans [0, 1) et se répartit', () => {
    const r = makeRng(1);
    const buckets = [0, 0, 0, 0];
    for (let i = 0; i < 4000; i++) {
      const v = rnd(r);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
      buckets[Math.floor(v * 4)] = (buckets[Math.floor(v * 4)] ?? 0) + 1;
    }
    for (const b of buckets) expect(b).toBeGreaterThan(850);
  });

  it('l’état est un simple nombre : sérialisable', () => {
    const r = makeRng(9);
    rnd(r);
    const copy = JSON.parse(JSON.stringify(r)) as typeof r;
    expect(rnd(copy)).toBe(rnd(r));
  });

  it('tirage pondéré et choix', () => {
    const r = makeRng(3);
    expect(weighted(r, [0, 0, 5])).toBe(2);
    expect(weighted(r, [0, 0])).toBe(-1);
    expect(['a']).toContain(pick(r, ['a']));
    expect(() => pick(r, [])).toThrow();
    expect(rndInt(r, 1)).toBe(0);
  });
});

describe('outils mathématiques', () => {
  it('formate le temps', () => {
    expect(formatTime(0)).toBe('00:00');
    expect(formatTime(905.7)).toBe('15:05');
  });
  it('bornes, normalisation, angles', () => {
    expect(clamp(5, 0, 1)).toBe(1);
    expect(norm(0, 0)).toEqual([0, 0]);
    expect(norm(3, 4)[0]).toBeCloseTo(0.6);
    expect(angleDiff(0.1, -0.1)).toBeCloseTo(-0.2);
    expect(Math.abs(angleDiff(3, -3))).toBeLessThan(0.3);
  });
  it('hachage stable', () => {
    expect(fnv1a('kevnuee')).toBe(fnv1a('kevnuee'));
    expect(fnv1a('a')).not.toBe(fnv1a('b'));
    expect(fnv1a('')).toHaveLength(8);
  });
});
