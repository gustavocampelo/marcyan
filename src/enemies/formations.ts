import { WORLD, type Wave } from '../config/game';
export function formationPositions(wave: Wave, count: number) {
  const low = WORLD.top + 35,
    high = WORLD.bottom - 35,
    span = high - low;
  const gap = low + wave.lane * span;
  return Array.from({ length: count }, (_, i) => {
    let y = low + (i / Math.max(count - 1, 1)) * span;
    if (wave.formation === 'pairs') y = low + ((i % 2) * 0.55 + 0.15) * span;
    if (wave.formation === 'v')
      y = low + (0.18 + (Math.abs(i - (count - 1) / 2) / count) * 0.95) * span;
    if (wave.formation === 'stair') y = low + ((wave.lane + i * 0.21) % 1) * span;
    if (wave.formation === 'gate' && Math.abs(y - gap) < 70)
      y = gap < (low + high) / 2 ? Math.min(high, gap + 95) : Math.max(low, gap - 95);
    return { x: WORLD.width + 45 + i * 74, y: Math.max(low, Math.min(high, y)) };
  });
}
/** Full-height barrages always leave a player-sized corridor, with 0.95 s notice. */
export function gateRows(gapY: number) {
  const rows: number[] = [];
  for (let y = WORLD.top + 25; y < WORLD.bottom - 15; y += 72)
    if (Math.abs(y - gapY) > 76) rows.push(y);
  return rows;
}
