import Phaser from 'phaser';
import { WORLD } from './config/game';
import { registerSW } from 'virtual:pwa-register';
import { BootScene } from './scenes/BootScene';
import { SpaceScene } from './scenes/SpaceScene';
import { BattleScene } from './scenes/BattleScene';
import { Controls } from './controls/input';
import { runtime } from './systems/runtime';
import { AppUI } from './ui/app';
import './ui/style.css';
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: WORLD.width,
  height: WORLD.height,
  backgroundColor: '#070b17',
  pixelArt: true,
  roundPixels: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [BootScene, SpaceScene, BattleScene],
  audio: { noAudio: true },
  input: { activePointers: 5 },
  fps: { target: 60 },
  render: { antialias: false },
});
const app = new AppUI(game);
runtime.controls = new Controls(
  () => app.pause(),
  () => void runtime.audio.unlock(),
);
async function verifyOffline(notify = false) {
  if (!('caches' in window)) return;
  const assets = [
    '/index.html',
    '/ui/ascii.png',
    '/ui/panel.png',
    '/ui/button.png',
    '/ui/selected.png',
    '/ui/boost.png',
    '/ui/laser.png',
    '/ui/missile.png',
    '/ui/medal.png',
    '/ui/starfield.png',
    '/fonts/pixelify-sans-latin-400-normal.woff2',
    '/fonts/pixelify-sans-latin-700-normal.woff2',
    '/assets/nave-1.png',
    '/assets/nave-2.png',
    '/assets/nave-3.png',
    '/assets/nave-1-hero.png',
    '/assets/nave-2-hero.png',
    '/assets/nave-3-hero.png',
    '/assets/npc-enemie.png',
    '/assets/boss-enemie.png',
    '/assets/pose-1.png',
    '/assets/pose-2.png',
  ];
  const bundles = [
    ...document.querySelectorAll<HTMLScriptElement | HTMLLinkElement>(
      'script[src],link[rel="stylesheet"],link[rel="modulepreload"]',
    ),
  ].map((el) => ('src' in el ? el.src : el.href));
  try {
    const cached = await Promise.all(
      [...assets.map((path) => import.meta.env.BASE_URL + path.slice(1)), ...bundles].map((url) =>
        caches.match(url, { ignoreSearch: true }),
      ),
    );
    runtime.offline = cached.every(Boolean);
    const el = document.getElementById('offline-label');
    if (el && runtime.offline) el.textContent = 'SISTEMAS PRONTOS · DISPONÍVEL OFFLINE';
    if (notify && runtime.offline) app.toast('Recursos armazenados. MARCYAN disponível offline.');
  } catch {
    runtime.offline = false;
  }
}
let reloadPending = false;
const updateSW = registerSW({
  onOfflineReady() {
    void verifyOffline(true);
  },
  onNeedRefresh() {
    runtime.updateAvailable = true;
    if (!runtime.battleActive) {
      app.toast('Nova versão disponível. Atualize pela central quando terminar sua missão.');
      const footer = document.querySelector('footer');
      if (footer && !footer.querySelector('[data-action="update"]'))
        footer.insertAdjacentHTML(
          'beforeend',
          '<button data-action="update">ATUALIZAÇÃO DISPONÍVEL ↻</button>',
        );
    }
  },
  onNeedReload() {
    if (runtime.battleActive) {
      reloadPending = true;
      runtime.updateAvailable = true;
    } else window.location.reload();
  },
  onRegisterError() {
    app.toast('Não foi possível preparar o modo offline. O jogo continua online.');
  },
});
if ('serviceWorker' in navigator) void navigator.serviceWorker.ready.then(() => verifyOffline());
window.addEventListener('marcyan-update', () => {
  if (!runtime.battleActive) {
    if (reloadPending) window.location.reload();
    else void updateSW(true);
  }
});
interface InstallPrompt extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
}
let install: InstallPrompt | null = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  install = e as InstallPrompt;
});
window.addEventListener('marcyan-install', () => {
  if (install) {
    void install.prompt();
    void install.userChoice.then(() => {
      install = null;
    });
  } else
    app.toast(
      matchMedia('(display-mode: standalone)').matches
        ? 'MARCYAN já está aberto como aplicativo.'
        : 'No iPhone: Compartilhar → Adicionar à Tela de Início. Em outros navegadores, use o menu “Instalar aplicativo”.',
    );
});
window.addEventListener(
  'pointerdown',
  () => {
    if (!runtime.paused) void runtime.audio.unlock();
  },
  { passive: true },
);
window.addEventListener(
  'keydown',
  () => {
    if (!runtime.paused) void runtime.audio.unlock();
  },
  { passive: true },
);
window.addEventListener('contextmenu', (e) => {
  if (runtime.battleActive) e.preventDefault();
});
