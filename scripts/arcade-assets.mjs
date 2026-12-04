import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
await mkdir('public/ui', { recursive: true });
const palette = {
  '.': '#00000000',
  o: '#111728',
  s: '#25334c',
  b: '#4b6686',
  l: '#94b0c2',
  w: '#edf4d2',
  g: '#f5ca68',
  p: '#e97fa5',
  c: '#7bd6bd',
};
async function pixels(name, rows, colors = palette) {
  const width = Math.max(...rows.map((r) => r.length)),
    height = rows.length;
  const data = Buffer.alloc(width * height * 4);
  rows.forEach((r, y) =>
    [...r].forEach((v, x) => {
      const color = colors[v] ?? '#00000000';
      const i = (y * width + x) * 4;
      data[i] = parseInt(color.slice(1, 3), 16);
      data[i + 1] = parseInt(color.slice(3, 5), 16);
      data[i + 2] = parseInt(color.slice(5, 7), 16);
      data[i + 3] = color.length === 9 ? parseInt(color.slice(7, 9), 16) : 255;
    }),
  );
  await sharp(data, { raw: { width, height, channels: 4 } })
    .png()
    .toFile(`public/ui/${name}.png`);
}
const icons = {
  missile: [
    '................',
    '..........oo....',
    '.........owwo...',
    '........owgwo...',
    '.......owggbo...',
    '......owggbo....',
    '.....owggbo.....',
    '....osggbo......',
    '...osbbbo.......',
    '..osbbbo........',
    '..obbbo.........',
    '...ooppo........',
    '....oppo........',
    '...oppo.........',
    '...oo...........',
    '................',
  ],
  laser: [
    '................',
    '..oo............',
    '..ocoo..........',
    '..occcoooooooo..',
    '..ocwwwwwwwwwco.',
    '..ocwwwwwwwwwco.',
    '..occcoooooooo..',
    '..ocoo..........',
    '..oo............',
    '................',
    '....c...c...c...',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  lock: [
    '................',
    '.....oooooo.....',
    '....obbbbbbo....',
    '...obbo..obbo...',
    '...obo....obo...',
    '...obo....obo...',
    '..oooooooooooo..',
    '..oggggggggggo..',
    '..ogwwwwwwwggo..',
    '..oggggooggggo..',
    '..oggggooggggo..',
    '..oggggggggggo..',
    '..osssssssssso..',
    '..oooooooooooo..',
    '................',
    '................',
  ],
  shield: [
    '................',
    '..oooooooooooo..',
    '..olwwwwwwwblo..',
    '..olbbbbbbbblo..',
    '...olbbccbblo...',
    '...olbcccb blo...'.replace(' ', ''),
    '....olbccblo....',
    '....olbbblo.....',
    '.....olblo......',
    '......olo.......',
    '.......o........',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  medal: [
    '....oo....oo....',
    '...oppo..oppo...',
    '...opppoopp po...'.replace(' ', ''),
    '....oppppppo....',
    '.....oooooo.....',
    '....oggggggo....',
    '...ogwwwwgggo...',
    '...ogwgwwgggo...',
    '...ogwwwwgggo...',
    '...oggggggggo...',
    '....oggggggo....',
    '.....oooooo.....',
    '................',
    '................',
    '................',
    '................',
  ],
  boost: [
    '......oooo......',
    '.....occcco.....',
    '....ocwwccco....',
    '...ocwwwwccco...',
    '..ocwwwwwwccco..',
    '..ocwcoocwccco..',
    '..ocwccccwccco..',
    '..ocwwwwwwccco..',
    '..ocwccccwccco..',
    '..ocwcoocwccco..',
    '...occcccccco...',
    '....occcccco....',
    '.....occcco.....',
    '......oooo......',
    '................',
    '................',
  ],
  heal: [
    '................',
    '.....oooooo.....',
    '.....occcco.....',
    '.....ocwwco.....',
    '..oooocwwcoooo..',
    '..occcwwwwccco..',
    '..ocwwwwwwwwco..',
    '..ocwwwwwwwwco..',
    '..occcwwwwccco..',
    '..oooocwwcoooo..',
    '.....ocwwco.....',
    '.....occcco.....',
    '.....oooooo.....',
    '................',
    '................',
    '................',
  ],
  power: [
    '................',
    '.......oooo.....',
    '......ogwgo.....',
    '.....ogwgo......',
    '....ogwgo.......',
    '...ogwwggggo....',
    '..ogwwwwgggo....',
    '..ooooogwgo.....',
    '......oggo......',
    '.....oggo.......',
    '....oggo........',
    '...oggo.........',
    '...ooo..........',
    '................',
    '................',
    '................',
  ],
  pause: [
    '................',
    '...oooo..oooo...',
    '...owwo..owwo...',
    '...owwo..owwo...',
    '...owwo..owwo...',
    '...owwo..owwo...',
    '...owwo..owwo...',
    '...owwo..owwo...',
    '...owwo..owwo...',
    '...owwo..owwo...',
    '...oooo..oooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  badge: [
    '.......oo.......',
    '......oggo......',
    '......oggo......',
    '.....ogwggo.....',
    '..oooogwgooooo..',
    '..ogggwwwggggo..',
    '...ogwwwwwggo...',
    '....ogwwwggo....',
    '...ogwwwwwggo...',
    '...ogggoogggo...',
    '...oggo..oggo...',
    '...ooo....ooo...',
    '................',
    '................',
    '................',
    '................',
  ],
  settings: [
    '................',
    '.....oooooo.....',
    '..oo.osssso.oo..',
    '..osoooooooo so..'.replace(' ', ''),
    '..ossooooossso..',
    '...osolllosso...',
    '..osooloolosso..',
    '..osooloolosso..',
    '...osolllosso...',
    '..ossooooossso..',
    '..osoooooooo so..'.replace(' ', ''),
    '..oo.osssso.oo..',
    '.....oooooo.....',
    '................',
    '................',
    '................',
  ],
};
for (const [name, rows] of Object.entries(icons))
  await pixels(
    name,
    rows.map((r) => r.padEnd(16, '.').slice(0, 16)),
  );
for (const [name, edge, face] of [
  ['panel', 'b', 's'],
  ['button', 'l', 'b'],
  ['selected', 'g', 's'],
  ['disabled', 's', 'o'],
]) {
  const rows = Array.from({ length: 16 }, (_, y) =>
    Array.from({ length: 16 }, (_, x) => {
      if ((x < 2 || x > 13) && (y < 2 || y > 13)) return '.';
      if (x === 0 || x === 15 || y === 0 || y === 15) return 'o';
      if (x === 1 || y === 1) return edge;
      if (x === 14 || y === 14) return 'o';
      if (x === 2 || y === 2) return 'l';
      if (x === 13 || y === 13) return 's';
      return face;
    }).join(''),
  );
  await pixels(name, rows);
}
const glyphs = [
  ['.....', '.....', '.....', '.....', '.....', '..#..', '.....'],
  ['.....', '..#..', '.....', '.....', '..#..', '.....', '.....'],
  ['.....', '#.#.#', '.###.', '#####', '.###.', '#.#.#', '.....'],
  ['.....', '..#..', '..#..', '#####', '..#..', '..#..', '.....'],
  ['.....', '.....', '.....', '#####', '.....', '.....', '.....'],
  ['.....', '.....', '#####', '.....', '#####', '.....', '.....'],
  ['#....', '.#...', '..#..', '...#.', '..#..', '.#...', '#....'],
  ['....#', '...#.', '...#.', '..#..', '.#...', '.#...', '#....'],
  ['#....', '.#...', '.#...', '..#..', '...#.', '...#.', '....#'],
  ['..#..', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  ['.#.#.', '.#.#.', '#####', '.#.#.', '#####', '.#.#.', '.#.#.'],
];
await pixels(
  'ascii',
  Array.from({ length: 8 }, (_, y) => glyphs.map((g) => '.' + (g[y] ?? '.....') + '..').join('')),
  { '.': '#00000000', '#': '#ffffff' },
);
// A small, tileable, pixel-native star field; all coordinates sit on a 2 px grid.
const sky = Array.from({ length: 64 }, () => Array(64).fill('o'));
for (let i = 0; i < 33; i++) {
  const x = (i * 19 + 7) % 64,
    y = (i * 31 + 13) % 64;
  sky[y][x] = i % 4 === 0 ? 'g' : 'b';
  if (i % 7 === 0) {
    if (x > 0) sky[y][x - 1] = 's';
    if (y > 0) sky[y - 1][x] = 's';
  }
}
await pixels(
  'starfield',
  sky.map((r) => r.join('')),
);
console.log('Interface pixel art e atlas ASCII gerados.');
