import { describe, expect, it } from 'vitest';
import { fnv1a } from '../../src/core/math';
import { encode, load, memoryStore, migrate, sanitize, save } from '../../src/save/save';
import { BACKUP_KEY, defaultSave, SAVE_KEY, SAVE_VERSION } from '../../src/save/schema';
import type { World } from '../../src/sim/state';
import { newWorld, playBot } from './helpers';

describe('sauvegarde', () => {
  it('aller-retour fidèle', () => {
    const st = memoryStore();
    const d = defaultSave();
    d.gold = 1234;
    d.shop.puissance = 2;
    d.achievements.push('survive_5');
    expect(save(st, d)).toBe(true);
    const r = load(st);
    expect(r.source).toBe('principale');
    expect(r.data.gold).toBe(1234);
    expect(r.data.shop.puissance).toBe(2);
    expect(r.data.achievements).toEqual(['survive_5']);
  });

  it('sans sauvegarde : progression neuve', () => {
    expect(load(memoryStore()).source).toBe('neuve');
  });

  it('corruption détectée : on repart de la copie de secours', () => {
    const st = memoryStore();
    const d = defaultSave();
    d.gold = 10;
    save(st, d);
    d.gold = 20;
    save(st, d);
    expect(st.map.has(BACKUP_KEY)).toBe(true);
    const raw = st.map.get(SAVE_KEY) ?? '';
    st.map.set(SAVE_KEY, raw.replace('"gold":20', '"gold":99999'));
    const r = load(st);
    expect(r.source).toBe('secours');
    expect(r.data.gold).toBe(10);
  });

  it('JSON illisible et version future sont ignorés', () => {
    const st = memoryStore();
    st.map.set(SAVE_KEY, '{oups');
    expect(load(st).source).toBe('neuve');
    const data = { gold: 5 };
    st.map.set(SAVE_KEY, JSON.stringify({ v: SAVE_VERSION + 1, at: 0, sum: fnv1a(JSON.stringify(data)), data }));
    expect(load(st).source).toBe('neuve');
  });

  it('migre une sauvegarde v1 (miel nommé « honey »)', () => {
    const st = memoryStore();
    const data = { honey: 777, shop: { vitalite: 1 }, settings: { music: 0.2 } };
    st.map.set(SAVE_KEY, JSON.stringify({ v: 1, at: 0, sum: fnv1a(JSON.stringify(data)), data }));
    const r = load(st);
    expect(r.source).toBe('principale');
    expect(r.data.gold).toBe(777);
    expect(r.data.shop.vitalite).toBe(1);
    expect(r.data.settings.music).toBe(0.2);
    expect(r.data.settings.quality).toBe('auto');
    expect(() => migrate(0, {})).toThrow();
  });

  it('migre une sauvegarde v2 : le premier geste guidé est acquis pour qui a déjà joué', () => {
    const st = memoryStore();
    const veteran = { gold: 50, life: { runs: 3 } };
    st.map.set(SAVE_KEY, JSON.stringify({ v: 2, at: 0, sum: fnv1a(JSON.stringify(veteran)), data: veteran }));
    expect(load(st).data.guide).toEqual({ moved: true, chose: true });
    const novice = { gold: 0, life: { runs: 0 } };
    st.map.set(SAVE_KEY, JSON.stringify({ v: 2, at: 0, sum: fnv1a(JSON.stringify(novice)), data: novice }));
    expect(load(st).data.guide).toEqual({ moved: false, chose: false });
  });

  it('le premier geste appris est retenu, et une valeur abîmée ne le fait pas croire acquis', () => {
    const st = memoryStore();
    const d = defaultSave();
    expect(d.guide).toEqual({ moved: false, chose: false });
    d.guide.moved = true;
    save(st, d);
    expect(load(st).data.guide).toEqual({ moved: true, chose: false });
    expect(sanitize({ guide: { moved: 'oui', chose: 1 } }).guide).toEqual({ moved: false, chose: false });
  });

  it('assainit des valeurs absurdes', () => {
    const d = sanitize({ gold: -5, shop: { puissance: 'x', zone: 2.7 }, settings: { music: 9, joystick: 'bizarre' }, achievements: [1, 'ok'], run: { nope: true } });
    expect(d.gold).toBe(0);
    expect(d.shop.puissance).toBe(0);
    expect(d.shop.zone).toBe(2);
    expect(d.settings.music).toBe(1);
    expect(d.settings.joystick).toBe('flottant');
    expect(d.achievements).toEqual(['ok']);
    expect(d.run).toBeNull();
  });

  it('une partie suspendue reprend exactement là où elle était', () => {
    const a = playBot(newWorld({ seed: 21 }), 120);
    const st = memoryStore();
    const d = defaultSave();
    d.run = a;
    save(st, d);
    const restored = load(st).data.run as World;
    expect(restored).not.toBeNull();
    expect(restored.time).toBeCloseTo(a.time);
    // Les deux copies continuent à l'identique.
    playBot(a, 200);
    playBot(restored, 200);
    expect(restored.kills).toBe(a.kills);
    expect(restored.player.level).toBe(a.player.level);
    expect(restored.rng.s).toBe(a.rng.s);
  });

  it('les événements transitoires ne sont pas sauvegardés', () => {
    const d = defaultSave();
    const w = newWorld();
    w.events.push({ k: 'levelup' });
    d.run = w;
    expect(encode(d)).not.toContain('levelup');
  });

  it('stockage en échec : pas d’exception', () => {
    const broken = { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); }, removeItem: () => undefined };
    expect(load(broken).source).toBe('neuve');
    expect(save(broken, defaultSave())).toBe(false);
  });
});
