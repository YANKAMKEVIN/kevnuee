/**
 * Parcours complet de l'appli Android de KEVNUEE sur un vrai Android (émulateur de la CI ou
 * téléphone branché en USB) : installation, démarrage, polices embarquées, pont natif, menus au
 * doigt, entrée directe en partie avec la main fantôme, vraie partie au doigt (joystick tactile, amélioration choisie), bouton retour (menus,
 * montée de niveau, pause, options de la pause, résultats, titre), arrière-plan (partie en pause
 * et sauvegardée), paysage, cadence d'images, puis sortie de l'appli.
 *
 * Lancer : npm run mobile:test -- [chemin/vers/app.apk]
 * (APK de debug par défaut : il autorise l'inspection de la WebView par adb)
 */
import { back, check, diag, finish, front, homeAndBack, inForeground, launch, measureFps, MIN_FPS, rotate, screenPoint, sh, shot, sleep, tapOn, until, VERSION } from './android-kit.mjs';

const APK = process.argv[2] || 'android/app/build/outputs/apk/debug/app-debug.apk';
const etat = (page) => page.evaluate(() => window.__kev.etatRetour());
const monde = (page) => page.evaluate(() => { const w = window.__kev.world; return w && { time: w.time, phase: w.phase, x: w.player.x, level: w.player.level }; });

/** Bouton retour, puis attente de l'état attendu. */
async function retourVers(page, libelle, fn, arg = null) {
  await back();
  if (await until(page, libelle, fn, 8000, arg)) check(true, libelle);
  else await diag(libelle);
}

/** Remet l'appli au premier plan et la partie en marche (l'écran d'accueil d'Android repasse
 * parfois devant l'appli sur l'émulateur, ce qui met la partie en pause). */
async function enJeu(page) {
  await front();
  // Une montée de niveau ou un coffre arrivés entre deux étapes : on choisit / referme au doigt.
  for (let k = 0; k < 3; k++) {
    const p = (await etat(page)).partie;
    // L'état passe à « levelup » avant que la carte n'entre en scène : on attend que le choix existe.
    if (p === 'levelup') await page.waitForSelector('[data-testid=choix-0]', { timeout: 8000 }).catch(() => {});
    else if (p === 'chest') await page.waitForSelector('[data-testid=coffre-ok]', { timeout: 8000 }).catch(() => {});
    if (p === 'levelup') await tapOn(page, '[data-testid=choix-0]');
    else if (p === 'chest') await tapOn(page, '[data-testid=coffre-ok]');
    else break;
    await sleep(600);
  }
  if ((await etat(page)).partie !== 'paused') return;
  await tapOn(page, '[data-testid=reprendre]');
  await page.waitForFunction(() => window.__kev.etatRetour().partie !== 'paused', null, { timeout: 5000 }).catch(() => {});
}

let error = null;
try {
  const t0 = Date.now();
  const page = await launch(APK);
  await until(page, 'le jeu démarre', () => !!window.__kev && !!document.querySelector('[data-testid=ecran-titre]') && !!document.querySelector('[data-testid=jouer]'), 60000);
  check(true, `appli ouverte et écran titre affiché en ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  // Charge les polices depuis les fichiers de l'appli (elles ne sont lues qu'à leur premier usage).
  await page.evaluate(() => Promise.all(['400 20px "Titan One"', '800 20px Nunito'].map((f) => document.fonts.load(f))).then(() => document.fonts.ready)).catch(() => {});
  check(
    await page.evaluate(() => ['Titan One', 'Nunito'].every((n) => [...document.fonts].some((f) => f.family.replace(/"/g, '') === n && f.status === 'loaded'))),
    'polices embarquées chargées (hors ligne)',
  );
  check(await page.evaluate(() => window.Capacitor?.isNativePlatform() && document.documentElement.classList.contains('natif')), 'pont natif Capacitor actif');
  check((await sh('logcat -d -s Capacitor/Console:*')).includes(`KEVNUEE natif prêt v${VERSION}`), `plugin App branché (journal : « natif prêt v${VERSION} »)`);
  await sleep(1500);
  check(await page.evaluate(() => !navigator.serviceWorker?.controller), "pas de service worker dans l'appli (fichiers déjà embarqués)");
  check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'portrait : aucun débordement horizontal');
  await shot('1-titre');

  // Menus au doigt ; le bouton retour fait comme leur bouton « Retour ».
  for (const [bouton, ecran] of [['options', 'ecran-options'], ['grimoire', 'ecran-grimoire'], ['boutique', 'ecran-boutique']]) {
    await tapOn(page, `[data-testid=${bouton}]`);
    // Sur l'émulateur lent, un toucher se perd parfois : on touche une seconde fois (comme kevblast).
    const ouvert = (s) => !!document.querySelector(`[data-testid=${s}]`);
    if (!(await page.waitForFunction(ouvert, ecran, { timeout: 6000 }).then(() => true, () => false))) {
      console.log(`      ${ecran} pas encore ouvert : toucher perdu, on touche de nouveau`);
      await tapOn(page, `[data-testid=${bouton}]`);
    }
    await until(page, `${ecran} au toucher`, ouvert, 8000, ecran);
    await retourVers(page, `retour depuis ${ecran} : titre`, () => !!document.querySelector('[data-testid=ecran-titre]'));
  }

  // « Jouer » (toute première partie) : droit dans la Prairie, la main fantôme montre le geste.
  await tapOn(page, '[data-testid=jouer]');
  if (!(await until(page, 'la partie commence', () => window.__kev.etatRetour().ecran === 'game' && (window.__kev.world?.time ?? 0) > 0.3, 30000))) throw new Error('la partie n’a pas commencé');
  await enJeu(page);
  if (await until(page, 'main fantôme au premier lancement', () => !!document.querySelector('.coach:not(.hidden) [data-testid=main-guide]'), 8000)) check(true, 'main fantôme affichée au premier lancement (un seul toucher depuis le titre)');
  await shot('2-guide');

  // Joystick tactile : un vrai glissement du doigt vers la droite déplace la gardienne.
  let bouge = false;
  for (let k = 0; k < 4 && !bouge; k++) {
    await enJeu(page);
    const x0 = (await monde(page)).x;
    const v = await page.evaluate(() => ({ w: innerWidth, h: innerHeight }));
    const a = await screenPoint(page, v.w / 2, v.h * 0.6);
    const b = await screenPoint(page, v.w / 2 + 70, v.h * 0.6);
    await sh(`input swipe ${a.x} ${a.y} ${b.x} ${b.y} 2000`);
    await sleep(300);
    bouge = (await monde(page)).x > x0 + 30;
  }
  check(bouge, 'joystick tactile : la gardienne se déplace au doigt');
  await shot('3-partie');

  // Première montée de niveau : le retour ne choisit rien à la place du joueur, puis on choisit au doigt.
  await enJeu(page);
  if (await until(page, 'première montée de niveau', () => window.__kev.world?.phase === 'levelup' && !!document.querySelector('[data-testid=levelup]'), 120000)) {
    await back();
    await sleep(1200);
    check((await monde(page)).phase === 'levelup' && (await page.evaluate(() => !!document.querySelector('[data-testid=levelup]'))), "retour pendant une montée de niveau : le choix reste au joueur");
    await shot('4-niveau');
    for (let k = 0; k < 3 && (await monde(page)).phase === 'levelup'; k++) {
      await tapOn(page, '[data-testid=choix-0]');
      await sleep(600);
    }
    const m = await monde(page);
    check(m.phase !== 'levelup' && m.level >= 2, `amélioration choisie au doigt (niveau ${m.level})`);
  }

  await enJeu(page);
  const fps = await measureFps(page);
  check(fps >= MIN_FPS, `cadence en partie : ${fps.toFixed(0)} images/s (minimum ${MIN_FPS} sur l'émulateur sans carte graphique)`);

  // Bouton retour en pleine horde : pause (temps figé) ; les options de la pause y ramènent ; reprise.
  await enJeu(page);
  await until(page, 'partie en cours', () => window.__kev.etatRetour().partie === 'play', 20000);
  await retourVers(page, "retour en pleine horde : pause (l'appli ne se ferme pas)", () => window.__kev.etatRetour().partie === 'paused' && !!document.querySelector('[data-testid=pause-panel]'));
  const t = (await monde(page)).time;
  await sleep(1200);
  check((await monde(page)).time === t, 'le temps est figé en pause');
  await shot('5-pause');
  await tapOn(page, 'text=Options');
  await until(page, 'options depuis la pause', () => !!document.querySelector('[data-testid=ecran-options]'));
  await retourVers(page, 'retour dans les options de la pause : la pause', () => window.__kev.etatRetour().ecran === 'game' && !!document.querySelector('[data-testid=pause-panel]'));
  await retourVers(page, 'retour en pause : la partie reprend', () => window.__kev.etatRetour().partie !== 'paused');

  // Arrière-plan (bouton accueil) : partie en pause et sauvegardée.
  await enJeu(page);
  await until(page, 'partie en cours', () => window.__kev.etatRetour().partie === 'play', 20000);
  await page.evaluate(() => localStorage.removeItem('kevnuee.save'));
  await homeAndBack();
  await sleep(1500);
  const sauve = await page.evaluate(() => (localStorage.getItem('kevnuee.save') || '').includes('"run":{'));
  const pause = (await etat(page)).partie === 'paused';
  if (!check(sauve && pause, `après un passage en arrière-plan : partie en pause et sauvegardée (sauvegarde : ${sauve})`)) await diag('après accueil');

  // Paysage (téléphone tenu à l'horizontale), en pause.
  if (!pause) await back();
  await rotate(page, 1);
  const land = await page.evaluate(() => {
    const inside = (sel) => { const b = document.querySelector(sel)?.getBoundingClientRect(); return !!b && b.width > 0 && b.left >= -1 && b.right <= innerWidth + 1 && b.top >= -1 && b.bottom <= innerHeight + 1; };
    const c = document.querySelector('canvas').getBoundingClientRect();
    return { w: innerWidth, h: innerHeight, landscape: innerWidth > innerHeight, overflow: document.documentElement.scrollWidth > innerWidth + 1, canvas: c.width >= innerWidth - 1 && c.height >= innerHeight - 1, reprendre: inside('[data-testid=reprendre]'), abandonner: inside('[data-testid=abandonner]') };
  });
  check(land.landscape && !land.overflow && land.canvas && land.reprendre && land.abandonner, `paysage : partie plein écran et menu de pause entier (${JSON.stringify(land)})`);
  await shot('6-paysage');
  await rotate(page, 0);

  // Abandon au doigt, résultats, retour au titre, puis sortie par le bouton retour.
  await tapOn(page, '[data-testid=abandonner]');
  await until(page, 'résultats après « Abandonner »', () => !!document.querySelector('[data-testid=resultats]'), 10000);
  await retourVers(page, 'retour sur les résultats : titre', () => !!document.querySelector('[data-testid=ecran-titre]') && window.__kev.etatRetour().ecran === 'title');
  check((await page.evaluate(() => window.__kev.data.life.runs)) === 1, 'la partie abandonnée est comptée');
  check(await page.evaluate(() => window.__kev.data.guide.moved === true), 'premier geste retenu : la main ne reviendra plus');

  // Dès la deuxième nuit, « Jouer » ouvre les héros puis les terres ; le retour remonte d'un cran.
  await tapOn(page, '[data-testid=jouer]');
  await until(page, 'héros', () => !!document.querySelector('[data-testid=ecran-heros]'));
  await retourVers(page, 'retour sur les héros : titre', () => !!document.querySelector('[data-testid=ecran-titre]'));
  await tapOn(page, '[data-testid=jouer]');
  await until(page, 'héros', () => !!document.querySelector('[data-testid=heros-mielle]'));
  await tapOn(page, '[data-testid=heros-mielle]');
  await until(page, 'terres', () => !!document.querySelector('[data-testid=ecran-terres]'));
  await shot('7-terres');
  await retourVers(page, 'retour sur les terres : héros', () => !!document.querySelector('[data-testid=ecran-heros]'));
  await retourVers(page, 'retour sur les héros : titre', () => !!document.querySelector('[data-testid=ecran-titre]') && window.__kev.etatRetour().ecran === 'title');
  await sleep(800);
  await back();
  await sleep(2500);
  if (!check(!(await inForeground()), "retour depuis le titre : l'appli se ferme")) await diag('retour au titre');
} catch (e) {
  error = e;
  // Page de la WebView disparue : on garde la trace d'Android (plantage du moteur de rendu ?).
  if (/closed/.test(String(e))) {
    await diag('page de la WebView fermée').catch(() => {});
    console.log((await sh('logcat -d -v time').catch(() => '')).split('\n').filter((l) => /chromium|WebView|renderer|lowmem|lmkd|kill|crash|SIGSEGV|OOM/i.test(l)).slice(-40).map((l) => '      | ' + l.trim()).join('\n'));
  }
}
await finish(error);
