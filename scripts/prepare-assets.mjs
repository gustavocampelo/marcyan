import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
await mkdir('public/assets', { recursive: true });
await mkdir('public/icons', { recursive: true });
const report = [];
for (const name of [
  'nave-1',
  'nave-2',
  'nave-3',
  'npc-enemie',
  'boss-enemie',
  'pose-1',
  'pose-2',
]) {
  const src = `assets-originals/${name}.png`;
  const meta = await sharp(src).metadata();
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let transparent = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] < 255) transparent++;
  report.push({
    name,
    width: meta.width,
    height: meta.height,
    hasAlpha: meta.hasAlpha,
    transparentPixels: transparent,
  });
  // Only remove a connected near-black matte from the outer edge, never internal dark details.
  const seen = new Uint8Array(info.width * info.height);
  const queue = [];
  const add = (x, y) => {
    const p = y * info.width + x;
    if (seen[p]) return;
    seen[p] = 1;
    const i = p * 4;
    if (data[i + 3] === 0 || Math.max(data[i], data[i + 1], data[i + 2]) < 18) {
      queue.push(p);
      data[i + 3] = 0;
    }
  };
  for (let x = 0; x < info.width; x++) {
    add(x, 0);
    add(x, info.height - 1);
  }
  for (let y = 0; y < info.height; y++) {
    add(0, y);
    add(info.width - 1, y);
  }
  for (let n = 0; n < queue.length; n++) {
    const p = queue[n],
      x = p % info.width,
      y = Math.floor(p / info.width);
    if (x > 0) add(x - 1, y);
    if (x < info.width - 1) add(x + 1, y);
    if (y > 0) add(x, y - 1);
    if (y < info.height - 1) add(x, y + 1);
  }
  const clean = await sharp(data, { raw: info }).png().toBuffer();
  if (name.startsWith('pose'))
    await sharp(clean).trim().resize({ height: 850 }).png().toFile(`public/assets/${name}.png`);
  else {
    const box =
      name === 'boss-enemie'
        ? { left: 40, top: 15, width: 350, height: 335 }
        : { left: 1155, top: 80, width: 380, height: 270 };
    await sharp(await sharp(clean).extract(box).png().toBuffer())
      .trim()
      .png()
      .toFile(`public/assets/${name}.png`);
    if (name.startsWith('nave'))
      await sharp(
        await sharp(clean)
          .extract({ left: 770, top: 390, width: 380, height: 300 })
          .png()
          .toBuffer(),
      )
        .trim()
        .png()
        .toFile(`public/assets/${name}-hero.png`);
  }
}
for (const [name, size, pad] of [
  ['icon-192', 192, 28],
  ['icon-512', 512, 70],
  ['maskable-512', 512, 120],
  ['apple-touch-icon', 180, 25],
]) {
  const ship = await sharp('public/assets/nave-1-hero.png')
    .resize(size - pad * 2, size - pad * 2, { fit: 'inside', kernel: 'nearest' })
    .toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: '#10182b' } })
    .composite([{ input: ship, gravity: 'center' }])
    .png()
    .toFile(`public/icons/${name}.png`);
}
await writeFile('assets-originals/inspection.json', JSON.stringify(report, null, 2));
console.log(report);
