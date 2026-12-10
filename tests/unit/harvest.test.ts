// La récolte qui file : traînes des gouttes aspirées, gorgées autour du héros, onde de l'aimant.
import { describe, expect, it } from 'vitest';
import { ageAll, magnetWave, MAGNET_LIFE, MAX_SIPS, PULLED_SCALE, pullSpeed, sip, SIP_LIFE, trail } from '../../src/render/harvest';

describe('traîne des gouttes aspirées', () => {
  it('pointe à l’opposé du héros et reste bornée', () => {
    const t = trail(100, 0, 0, 0)!;
    expect(t.tx).toBeGreaterThan(100);
    expect(t.ty).toBeCloseTo(0);
    expect(t.tx - 100).toBeLessThanOrEqual(46);
    const far = trail(0, 900, 0, 0)!;
    expect(far.ty - 900).toBeLessThanOrEqual(46);
    expect(far.alpha).toBeLessThanOrEqual(0.95);
  });

  it('disparaît quand la goutte touche le héros', () => {
    expect(trail(10, 10, 0, 0)).toBeNull();
  });

  it('une goutte aspirée est nettement plus grosse et file plus vite de près', () => {
    expect(PULLED_SCALE).toBeGreaterThanOrEqual(1.2);
    expect(pullSpeed(20)).toBeGreaterThan(pullSpeed(280));
  });
});

describe('gorgées de miel', () => {
  it('l’anneau grandit puis s’efface en moins d’un tiers de seconde', () => {
    const a = sip(0)!;
    const b = sip(SIP_LIFE * 0.8)!;
    expect(b.r).toBeGreaterThan(a.r);
    expect(b.alpha).toBeLessThan(a.alpha);
    expect(sip(SIP_LIFE)).toBeNull();
    expect(SIP_LIFE).toBeLessThanOrEqual(0.4);
    expect(MAX_SIPS).toBeGreaterThan(0);
  });

  it('ageAll vieillit et retire les gorgées finies', () => {
    const aged = ageAll([0, 0.1, 0.3], 0.05, SIP_LIFE);
    expect(aged).toHaveLength(2);
    expect(aged[0]).toBeCloseTo(0.05);
    expect(aged[1]).toBeCloseTo(0.15);
    expect(ageAll([], 0.1, SIP_LIFE)).toEqual([]);
  });
});

describe('onde de l’aimant', () => {
  it('balaie tout l’écran puis s’éteint', () => {
    const hw = 200;
    const hh = 360;
    const start = magnetWave(0, hw, hh)!;
    const end = magnetWave(MAGNET_LIFE * 0.99, hw, hh)!;
    expect(end.r).toBeGreaterThanOrEqual(Math.hypot(hw, hh));
    expect(end.alpha).toBeLessThan(start.alpha);
    expect(end.width).toBeLessThan(start.width);
    expect(magnetWave(MAGNET_LIFE, hw, hh)).toBeNull();
  });
});
