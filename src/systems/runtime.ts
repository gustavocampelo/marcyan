import { Campaign } from './campaign';
import { AudioSystem } from './audio';
import { defaults, loadSave, writeSave, type SaveData } from './save';
import type { Controls } from '../controls/input';
import type { BattleScene } from '../scenes/BattleScene';
export const runtime = {
  save: defaults(),
  campaign: new Campaign(),
  audio: null as unknown as AudioSystem,
  controls: null as unknown as Controls,
  battle: null as BattleScene | null,
  battleActive: false,
  paused: false,
  onReady: () => {},
  onResult: (_won: boolean) => {},
  onPause: () => {},
  onBoss: () => {},
  offline: false,
  updateAvailable: false,
};
try {
  runtime.save = loadSave(localStorage);
} catch {
  /* Private browsing may disable storage. */
}
runtime.audio = new AudioSystem(runtime.save.settings);
export function persist(save: SaveData = runtime.save) {
  runtime.save = save;
  runtime.audio.settings = save.settings;
  runtime.audio.apply();
  try {
    return writeSave(localStorage, save);
  } catch {
    return false;
  }
}
