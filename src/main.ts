import '@fontsource/fraunces/600.css';
import '@fontsource/fraunces/800.css';
import '@fontsource/nunito/400.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import './style.css';
import { App } from './game/app';
import { memoryStore, type Store } from './save/save';
import { initNatif, isNative } from './native/natif';

declare const __APP_VERSION__: string;

function storage(): Store {
  try {
    const k = '__kevnuee_test__';
    localStorage.setItem(k, '1');
    localStorage.removeItem(k);
    return localStorage;
  } catch {
    return memoryStore();
  }
}

const params = new URLSearchParams(location.search);
const root = document.getElementById('app');
if (!root) throw new Error('#app introuvable');
const app = new App(root, {
  store: storage(),
  bot: params.has('bot'),
  speed: Math.min(40, Math.max(0.25, Number(params.get('vitesse') ?? 1) || 1)),
  seed: params.has('graine') ? Number(params.get('graine')) : null,
  version: __APP_VERSION__,
});
// Accès pour les tests de bout en bout.
(window as unknown as { __kev: App }).__kev = app;
initNatif(app);

// Pas de service worker dans l'appli Android : ses fichiers sont déjà embarqués.
if ('serviceWorker' in navigator && import.meta.env.PROD && !isNative()) {
  window.addEventListener('load', () => void navigator.serviceWorker.register('./sw.js').catch(() => undefined));
}
