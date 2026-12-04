import type { ShipId, StageId } from '../config/game';
export interface Settings {
  master: number;
  music: number;
  effects: number;
  muted: boolean;
  touch: boolean;
  inputMode: 'auto' | 'keyboard' | 'touch';
  sensitivity: number;
}
export interface SaveData {
  version: 2;
  finalEquipped: boolean;
  tutorialSeen: boolean;
  completed: StageId[];
  selected: ShipId;
  best: number;
  settings: Settings;
}
export const SAVE_KEY = 'marcyan.save.v2';
export const LEGACY_KEY = 'marcyan.save.v1';
export const defaults = (): SaveData => ({
  version: 2,
  finalEquipped: false,
  tutorialSeen: false,
  completed: [],
  selected: 1,
  best: 0,
  settings: {
    master: 0.65,
    music: 0.35,
    effects: 0.65,
    muted: false,
    touch: false,
    inputMode: 'auto',
    sensitivity: 1,
  },
});
export const unlockedShips = (s: SaveData): ShipId[] => [
  1,
  ...(s.completed.includes(5) ? [2 as const] : []),
  ...(s.completed.includes(10) ? [3 as const] : []),
];
export const finalUnlocked = (s: SaveData) => s.completed.includes(14);
export const availableStages = (s: SaveData): StageId[] =>
  Array.from({ length: Math.min(15, s.completed.length + 1) }, (_, i) => (i + 1) as StageId);
export function validateSave(raw: unknown): SaveData {
  const base = defaults();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Record<string, unknown>;
  if (r.version !== 1 && r.version !== 2) return base;
  if (Array.isArray(r.completed)) {
    // Legacy victories retain their original IDs. Never synthesize wins at new milestones.
    for (let id = 1; id <= (r.version === 1 ? 3 : 15); id++) {
      if (!r.completed.includes(id)) break;
      base.completed.push(id as StageId);
    }
  }
  base.finalEquipped = r.version === 2 && r.finalEquipped === true && finalUnlocked(base);
  base.tutorialSeen = r.version === 2 && r.tutorialSeen === true;
  if (typeof r.best === 'number' && Number.isFinite(r.best))
    base.best = Math.max(0, Math.floor(r.best));
  if (unlockedShips(base).includes(r.selected as ShipId)) base.selected = r.selected as ShipId;
  if (r.settings && typeof r.settings === 'object') {
    const s = r.settings as Record<string, unknown>;
    for (const key of ['master', 'music', 'effects'] as const)
      if (typeof s[key] === 'number' && Number.isFinite(s[key]))
        base.settings[key] = Math.max(0, Math.min(1, s[key]));
    if (s.inputMode === 'auto' || s.inputMode === 'keyboard' || s.inputMode === 'touch')
      base.settings.inputMode = s.inputMode;
    if (typeof s.sensitivity === 'number' && Number.isFinite(s.sensitivity))
      base.settings.sensitivity = Math.max(0.5, Math.min(2, s.sensitivity));
    for (const key of ['muted', 'touch'] as const)
      if (typeof s[key] === 'boolean') base.settings[key] = s[key];
  }
  return base;
}
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
export function loadSave(storage: StorageLike): SaveData {
  try {
    const current = storage.getItem(SAVE_KEY);
    const legacy = current === null ? storage.getItem(LEGACY_KEY) : null;
    const save = validateSave(JSON.parse(current ?? legacy ?? 'null'));
    if (current === null && legacy !== null) writeSave(storage, save);
    return save;
  } catch {
    return defaults();
  }
}
export function writeSave(storage: StorageLike, save: SaveData): boolean {
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}
export function completeStage(save: SaveData, stage: StageId, score: number): SaveData {
  const next = validateSave(save);
  if (availableStages(next).includes(stage) && !next.completed.includes(stage))
    next.completed.push(stage);
  next.best = Math.max(next.best, Number.isFinite(score) ? Math.max(0, Math.floor(score)) : 0);
  return next;
}
