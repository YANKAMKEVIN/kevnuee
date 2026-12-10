# Kevnuée

Survivor à hordes original, jouable au doigt (téléphone) et au clavier ou à la manette (ordinateur).

Une gelée noire est tombée sur Vergelune et, avec elle, **la Nuée**. Les Apiculteurs de l'Aube doivent tenir **quinze minutes** chaque nuit face à des centaines de créatures. Les armes tirent toutes seules : on se déplace, on ramasse les gouttes de miel, on choisit ses améliorations et on fait évoluer ses armes jusqu'à affronter la Mère-Nuée.

## Contenu

- 6 héros (2 au départ, 4 à débloquer), chacun avec son arme et son bonus de croissance.
- 12 armes aux comportements distincts (tir, orbite, aura, flaques, frappe en arc, pluie, rebonds, fouet, poursuite, onde, rayon, boomerang) et **12 évolutions** obtenues dans les coffres avec le bon talent.
- 12 talents passifs, relances, bannissements et choix à passer.
- 10 ennemis aux comportements propres (ruée, crachat, division, nuées qui traversent l'écran), des élites porteuses de coffres et 3 boss : la Reine Fanée (5 min), le Bourdon de Ronces (10 min), la Mère-Nuée (15 min).
- 4 terres de difficulté croissante : Prairie d'Ambre, Marais Cendré, Serre de Verre, Cœur de la Ruche.
- Progression permanente : la Ruche (18 améliorations), 20 succès, grimoire (bestiaire, recettes d'évolution).

## La récolte qui file (version 1.5.0)

Les gouttes de miel aspirées grossissent et laissent une traîne dorée qui pointe à l'opposé du héros. Chaque goutte bue fait jaillir un petit anneau de miel autour de lui, et l'aimant ramassé lance une grande onde dorée qui balaie l'écran. Calculs purs dans `src/render/harvest.ts`, testés dans `tests/unit/harvest.test.ts`.

![Avant / après](docs/captures/recolte-avant-apres.webp)

## L'arrivée de la Nuée (version 1.4.0)

Les premières secondes d'une partie montraient un champ sombre presque vide. Désormais, dès la 2e seconde, le bandeau « La Nuée arrive ! » s'allume et une colonne de papillons cendrés traverse l'écran d'est en ouest, juste à côté du héros sans foncer sur lui : on voit la menace avant d'en affronter le premier rang. La première vague de la Prairie est aussi plus fournie (12 ennemis au lieu de 8). Réglages dans `src/data/stages.ts` (`OPENING`), trajectoire dans `src/sim/director.ts` ; tests `tests/unit/opening.test.ts` et `tests/e2e/arrivee.spec.ts`.

## La ruche qui récompense (version 1.3.0)

La première montée de niveau arrive vers 9 secondes : elle est maintenant un moment, comme dans les meilleurs survivors.

- **Onde dorée** : quand la jauge est pleine, une onde de miel part du héros, une colonne de lumière monte et des étincelles jaillissent. Les cartes s'ouvrent 0,6 s plus tard, tout de suite en mouvement réduit.
- **Cartes qui arrivent** : le titre « Niveau N » jaillit sur des rayons qui tournent, les cartes montent l'une après l'autre (90 ms d'écart) puis un reflet les balaie. Chaque carte est teintée selon ce qu'elle offre : or pour une nouvelle arme, bleu pour un nouveau talent, vert pour une montée de niveau. L'étiquette écrite reste, la couleur n'est jamais seule.
- **Jauge d'expérience** : plus épaisse, elle pulse en doré quand elle approche du niveau suivant et éclate à la montée.
- **Nombres de dégâts** : ils jaillissent en arc et retombent, plus gros pour un gros coup. Le coup critique est orange et porte un « ! ».
- **Éclats de miel** : chaque ennemi abattu éclate en gouttes dorées lumineuses et en un anneau. Les élites et les boss en lâchent bien plus.
- **Vibrations** (nouveau réglage « Vibrations », actif par défaut) : montée de niveau, coffre, évolution, arrivée et chute d'un boss, coup reçu. Jamais pour le pilote automatique.

Calculs purs dans `src/render/juice.ts` (`tests/unit/juice.test.ts`). `tests/e2e/juice.spec.ts` vérifie sur téléphone et ordinateur que l'onde part avant les cartes, que les cartes sont teintées et d'au moins 48 px de haut, et que nombres et éclats apparaissent.

## Prise en main (version 1.2.0)

- **Accueil à un seul bouton doré** (« Jouer », ou « Reprendre » si une partie attend), sous le pouce ; la Ruche, le Grimoire et les Options passent en boutons discrets. L'histoire de Vergelune se lit dans le Grimoire (onglet « Histoire »).
- **Un seul toucher avant de jouer** : la toute première partie part directement dans la Prairie d'Ambre avec Mielle. Dès la deuxième nuit, « Jouer » ouvre le choix du héros et de la terre.
- **Premier geste guidé** : une main fantôme montre comment se déplacer, puis quelle carte toucher à la première montée de niveau. Elle ne prend aucun toucher et ne revient plus une fois le geste appris (retenu dans la sauvegarde, version 3).
- **Fin de partie** : titres de victoire qui varient, une phrase qui nomme la performance ou la cause de la défaite, éléments qui arrivent en file toutes les 300 ms et, en dernier, le prochain cap à viser. « Revanche » relance en un toucher après une défaite.
- Grille de qualité vérifiée par `tests/e2e/grille.spec.ts` (bouton principal à 72-79 % de la hauteur et d'au moins 240 × 52 px, premier geste en moins de 10 s, cibles d'au moins 44 px, contrastes) et `tests/unit/palette.test.ts` (contraste 4,5:1, daltonisme ΔE ≥ 10).

## Appli Android

L'APK se télécharge depuis le téléphone : <https://github.com/yankamkevin/kevnuee/releases/latest/download/kevnuee.apk> (l'ouvrir, puis autoriser l'installation).

- Plein écran, écran toujours allumé, icône et écran de démarrage tirés du jeu lui-même (une gardienne au milieu de la Nuée).
- Bouton retour :
  - au titre, il quitte l'appli ;
  - dans un menu (héros, terres, Ruche, grimoire, options), il fait comme son bouton « Retour » ;
  - après une partie, il ramène au titre ;
  - en pleine horde, il met en pause, puis reprend ; il referme un coffre, mais laisse au joueur le choix d'une amélioration.
- Quand l'appli passe derrière, la partie se met en pause, le son se coupe et la partie est sauvegardée.
- Tout est embarqué (pas de service worker dans l'appli) : elle marche hors ligne.

La CI (`.github/workflows/android.yml`) construit l'APK, le fait jouer au doigt sur un émulateur Android (`e2e/android.mjs` : menus, joystick tactile, améliorations choisies au doigt, bouton retour, arrière-plan, paysage) puis le publie dans les Releases à chaque fusion. Signature : secrets `ANDROID_KEYSTORE_BASE64` et `ANDROID_KEYSTORE_PASSWORD`, créés par `bash mobile/creer-cle.sh`.

## Technique

- TypeScript strict, Vite, Canvas 2D. Aucune dépendance de jeu.
- **Simulation pure à pas fixe** (`src/sim`) séparée du rendu (`src/render`) et de l'interface (`src/ui`) : déterministe à graine égale, testable sans navigateur.
- Sauvegarde versionnée (`src/save`) : enveloppe avec somme de contrôle, copie de secours automatique, migrations, assainissement des données. La partie en cours est sauvegardée quand l'appli passe en arrière-plan et peut être reprise à l'identique.
- Mobile : grille spatiale, réserves d'objets, plafonds d'ennemis et de particules, sprites cuits une fois, résolution adaptative si les images ralentissent, joystick flottant ou fixe.
- Pilote automatique (`src/bot`) : joue des parties complètes pour les tests et l'équilibrage (`npm run bot -- prairie mielle 1 0`).

## Commandes

```bash
npm ci
npm run dev        # développement
npm run verify     # typage, lint, tests unitaires, build
npm run e2e        # parcours Playwright (téléphone + ordinateur), dont une partie complète
E2E_PORT=5741 npm run e2e   # même chose sur un autre port (machine partagée)
npm run assets -- art/out   # convertit les illustrations peintes en WebP
```

La CI bloque sur le typage, le lint (fichiers de 450 lignes max), les tests unitaires, le build et les parcours Playwright. Le site est publié sur GitHub Pages à chaque poussée sur `main`.

## Illustrations

Les illustrations peintes sont générées à partir de `art/prompts` (ADN visuel commun dans `_ADN.txt`) avec `art/tout.sh`, puis converties par `npm run assets`. Sans elles, le jeu reste complet : les menus utilisent des dégradés et les sprites peints procéduralement.
