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

## Appli iOS

Le même jeu existe en appli iPhone et iPad (Capacitor), construite et lancée sur un simulateur iPhone à chaque PR (`.github/workflows/ios.yml`, `e2e/ios.mjs`).

- **Usages d'iOS** : plein écran sans barre d'état, indicateur d'accueil discret (un premier glisser du bas ne quitte pas la partie par mégarde), interface hors de l'encoche et de la barre d'accueil (`env(safe-area-inset-*)`), pas de rebond de la page. Le **glisser depuis le bord gauche** fait ce que fait le bouton retour d'Android ; l'appli ne se ferme jamais d'elle-même (règle de l'App Store). En arrière-plan, la partie se met en pause.
- **Icône et démarrage** : `npm run mobile:icones-ios` (même source que l'icône Android).
- **Version** : `npm run mobile:ios` reprend la version de `package.json` (et le numéro de build, comme le versionCode d'Android).

```bash
npm run mobile:ios      # jeu construit -> ios/ (Mac avec Xcode pour la suite)
open ios/App/App.xcodeproj
```

**Ce qu'il reste à faire de ton côté (Kevin)** : sans compte Apple Developer (99 $ par an), l'appli n'est pas signée ; elle tourne sur le simulateur mais ne s'installe ni sur un vrai iPhone, ni sur TestFlight, ni sur l'App Store. Avec le compte, il faudra créer l'identifiant `dev.kevin.kevnuee` dans App Store Connect et ajouter aux secrets du dépôt le certificat de distribution et une clé d'API App Store Connect ; la CI pourra alors publier sur TestFlight.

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
npm run assets -- art/out   # convertit les illustrations peintes en WebP
```

La CI bloque sur le typage, le lint (fichiers de 450 lignes max), les tests unitaires, le build et les parcours Playwright. Le site est publié sur GitHub Pages à chaque poussée sur `main`.

## Illustrations

Les illustrations peintes sont générées à partir de `art/prompts` (ADN visuel commun dans `_ADN.txt`) avec `art/tout.sh`, puis converties par `npm run assets`. Sans elles, le jeu reste complet : les menus utilisent des dégradés et les sprites peints procéduralement.
