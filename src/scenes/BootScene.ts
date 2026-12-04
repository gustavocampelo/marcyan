import Phaser from 'phaser';
import { runtime } from '../systems/runtime';
export class BootScene extends Phaser.Scene {
  private failed = false;
  constructor() {
    super('boot');
  }
  preload() {
    this.load.spritesheet('ascii', `${import.meta.env.BASE_URL}ui/ascii.png`, {
      frameWidth: 8,
      frameHeight: 8,
    });
    for (const kind of ['heal', 'power', 'boost'])
      this.load.image(`item-${kind}`, `${import.meta.env.BASE_URL}ui/${kind}.png`);
    const ui = document.querySelector('#ui')!;
    ui.innerHTML =
      '<div class="loading"><div class="brand">MΛRCYΛN<span>COMANDO ESTELAR</span></div><div class="load-track"><i></i></div><p>Preparando sistemas de voo…</p></div>';
    this.load.on('progress', (v: number) => {
      const bar = ui.querySelector<HTMLElement>('.load-track i');
      if (bar) bar.style.width = `${v * 100}%`;
    });
    this.load.on('loaderror', () => {
      this.failed = true;
      ui.innerHTML =
        '<div class="loading"><h1>Não foi possível carregar os assets.</h1><p>Verifique sua conexão e recarregue a página.</p><button onclick="location.reload()">Tentar novamente</button></div>';
    });
    for (const key of [
      'nave-1',
      'nave-2',
      'nave-3',
      'npc-enemie',
      'boss-enemie',
      'pose-1',
      'pose-2',
    ])
      this.load.image(key, `${import.meta.env.BASE_URL}assets/${key}.png`);
  }
  create() {
    if (this.failed) return;
    this.scene.start('space');
    runtime.onReady();
  }
}
