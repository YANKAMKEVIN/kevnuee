import { describe, expect, it } from 'vitest';
import { freshGuide, guideAdvance, guideStep, guideTip, HAND_PATH, MOVE_THRESHOLD } from '../../src/meta/guide';

describe('premier geste guidé', () => {
  it('une règle à la fois : se déplacer, puis choisir à la première montée de niveau', () => {
    const g = freshGuide();
    expect(guideStep(g, 'play')).toBe('deplacer');
    // Tant que le joueur n'a pas bougé, la montée de niveau n'est pas encore guidée.
    expect(guideStep(g, 'levelup')).toBeNull();
    g.moved = true;
    expect(guideStep(g, 'play')).toBeNull();
    expect(guideStep(g, 'levelup')).toBe('choisir');
    expect(guideStep(g, 'chest')).toBeNull();
    g.chose = true;
    expect(guideStep(g, 'levelup')).toBeNull();
  });

  it('pas de guide pour le pilote automatique', () => {
    expect(guideStep(null, 'play')).toBeNull();
    expect(guideAdvance(null, 'deplacer', 'play', 1)).toBe(false);
  });

  it('le déplacement compte dès une poussée franche, pas sur un effleurement', () => {
    const g = freshGuide();
    expect(guideAdvance(g, 'deplacer', 'play', MOVE_THRESHOLD / 2)).toBe(false);
    expect(g.moved).toBe(false);
    expect(guideAdvance(g, 'deplacer', 'play', 0.8)).toBe(true);
    expect(g.moved).toBe(true);
    // Une fois appris, rien ne change plus.
    expect(guideAdvance(g, null, 'play', 1)).toBe(false);
  });

  it('le choix est acquis quand la fenêtre de montée se referme (carte, passer)', () => {
    const g = { moved: true, chose: false };
    expect(guideAdvance(g, 'choisir', 'levelup', 0)).toBe(false);
    expect(guideAdvance(g, 'choisir', 'play', 0)).toBe(true);
    expect(g.chose).toBe(true);
    expect(guideStep(g, 'levelup')).toBeNull();
  });

  it('des consignes courtes, au doigt comme au clavier', () => {
    expect(guideTip('deplacer', true)).toBe('Glisse le doigt pour te déplacer');
    expect(guideTip('deplacer', false)).toContain('ZQSD');
    expect(guideTip('choisir', true)).toContain('carte éclairée');
    expect(guideTip(null, true)).toBe('');
    for (const s of ['deplacer', 'choisir'] as const) expect(guideTip(s, true).length).toBeLessThan(48);
    expect(HAND_PATH.startsWith('M')).toBe(true);
  });
});
