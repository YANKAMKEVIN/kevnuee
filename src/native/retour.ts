/** Ce que fait le bouton retour du téléphone. */
export type ActionRetour = 'quitter' | 'ecran' | 'titre' | 'pause' | 'reprendre' | 'coffre' | 'rien';

/** Ce que voit le joueur au moment d'appuyer sur retour. */
export interface EtatRetour {
  /** Écran affiché : titre, un menu (héros, terres, ruche, grimoire, options…), résultats, ou la partie à nu. */
  ecran: 'title' | 'menu' | 'results' | 'game';
  /** Où en est la partie (quand ecran = 'game'). */
  partie: 'play' | 'paused' | 'levelup' | 'chest' | 'end';
}

/**
 * Bouton retour : au titre on quitte ; un menu fait comme son bouton « Retour » (les options
 * ouvertes depuis la pause y ramènent) ; les résultats ramènent au titre. En partie, il met en
 * pause (jamais de sortie en pleine horde) puis reprend ; il referme un coffre, mais laisse le
 * choix d'une amélioration au joueur (aucun choix fait à sa place).
 */
export function actionRetour(e: EtatRetour): ActionRetour {
  switch (e.ecran) {
    case 'title':
      return 'quitter';
    case 'menu':
      return 'ecran';
    case 'results':
      return 'titre';
  }
  switch (e.partie) {
    case 'play':
      return 'pause';
    case 'paused':
      return 'reprendre';
    case 'chest':
      return 'coffre';
    default:
      return 'rien';
  }
}
