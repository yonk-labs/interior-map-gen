// How each piece of furniture is drawn. One square is 1 unit (about 1.2 m); eye height is 1.44.
// q.box(material, tint, x, y, z, w, h, d): x along the front, z towards the front, y up from the floor.
// q.L is the era's look, q.r() a repeatable random number, q.walled whether its back is to a wall, q.geo shared shapes, q.name the building's name.
(() => {
// Models made with Meshy, by piece and era: [file, width in squares, height x, depth x].
const MODELS = {
  counter: { fifties: ['counter50', 1.95], nineties: ['counter90', 1.95], modern: ['countermodern', 1.95, 1.2], japan: ['counterfeudal', 1.95, 0.88], victorian: ['countervictorian', 1.95] },
  bar: { fifties: ['bardiner', 1.95, 0.92], medieval: ['bartavern', 1.95], castle: ['bartavern', 1.95], west: ['barsaloon', 1.97], victorian: ['barsaloon', 1.97], modern: ['barcocktail', 1.98, 1.35, 1.5] },
  shelf: { fifties: ['shelf50', 1.6], modern: ['shelfmodern', 1.35], nineties: ['shelfgrocery', 1.9, 1, 0.8] },
  chair: { fifties: ['chairdiner', 0.42] },
  table: { fifties: ['tablediner', 0.8, 0.85] },
  longtable: { medieval: ['tablewood', 1.9, 0.85], castle: ['tablewood', 1.9, 0.85], west: ['tablewood', 1.9, 0.85] },
  bench: { modern: ['benchmodern', 1.85], nineties: ['benchmodern', 1.85] },
};
const ARMS = ['Weapons Shop', 'Gun Range'];
function model(piece, era, name, r) {
  if (piece === 'shelf') {
    if (era === 'modern' && ['Grocery', 'Market', 'Gas Station', 'Diner'].includes(name)) return ['shelfgrocery', 1.9, 1, 0.8];
    if (era === 'nineties' && ['Video Rental', 'Office', 'Prison'].includes(name)) return null;
    if (era === 'nineties' && r < 0.2) return ['shelfmarket', 1.9, 1.05, 0.8];
    if (era === 'modern' && ['Garage', 'Bunker', 'Sewer', ...ARMS, 'Hardware Store'].includes(name)) return null;
    if (era === 'fifties' && name === 'Fallout Shelter') return null;
  }
  return MODELS[piece]?.[era] || null;
}

const tone = (q, list) => list[Math.floor(q.r() * list.length)];
const legs = (q, mat, w, d, h, t = 0.09) => { for (const x of [-1, 1]) for (const z of [-1, 1]) q.box(...mat, x * (w - t) / 2, 0, z * (d - t) / 2, t, h, t); };
const GOODS = ['#b84c3c', '#d8a848', '#5c8454', '#4c6c94', '#e0d8c4', '#8c5c84', '#c87840', '#3c3c44'];
// A row of small things standing on a board.
function goods(q, y, w, d, high = 0.26) {
  for (let x = -w / 2 + 0.1; x < w / 2 - 0.06;) {
    const s = 0.1 + q.r() * 0.1, h = high * (0.55 + q.r() * 0.45), c = tone(q, q.L.style === 'future' ? ['#e8f0f4', '#5ff0ff', '#ffb060', '#8090a0'] : q.L.style === 'rustic' ? ['#a07850', '#c8b088', '#8c4c38', '#6c7c5c', '#d8d0bc'] : GOODS);
    if (q.r() < 0.4) q.shape('paint', c, q.geo.barrel, x + s / 2, y + h / 2, 0, s, h, s); else q.box('paint', c, x + s / 2, y, 0, s, h, Math.min(d * 0.8, s * 1.6));
    x += s + 0.03 + q.r() * 0.09;
  }
}
const INK = ['paint', '#26282c'];
// A rifle standing on its butt, side on.
function rifle(q, x, y, z) {
  const grip = ['paint', tone(q, ['#2c2e32', '#6a4c34', '#6c6848', '#8c8068'])];
  q.box(...grip, x + 0.02, y, z, 0.11, 0.3, 0.05); q.box(...INK, x, y + 0.3, z, 0.08, 0.26, 0.06); q.box(...grip, x + 0.07, y + 0.3, z, 0.1, 0.05, 0.04); q.box(...INK, x + 0.1, y + 0.42, z, 0.14, 0.07, 0.04);
  q.box(...grip, x, y + 0.56, z, 0.07, 0.24, 0.06); q.box(...INK, x, y + 0.8, z, 0.03, 0.22, 0.03); if (q.r() < 0.5) q.box(...INK, x - 0.07, y + 0.36, z, 0.045, 0.2, 0.045);
}
const pistol = (q, x, y, z) => { q.box(...INK, x, y, z, 0.24, 0.035, 0.05); q.box('paint', tone(q, ['#3a3c40', '#6a4c34', '#4c5044']), x + 0.09, y, z + 0.07, 0.06, 0.035, 0.12); };
// Hand tools hanging on a board: hammer, saw, spanner, spirit level, drill, axe.
const TOOLS = [
  (q, x, y, z) => { q.box('timber', '#c89858', x, y, z, 0.04, 0.34, 0.04); q.box(...q.L.metal, x, y + 0.32, z, 0.2, 0.08, 0.06); },
  (q, x, y, z) => { q.box(...q.L.metal, x, y, z, 0.13, 0.32, 0.015); q.box('paint', '#c84c2c', x, y + 0.32, z, 0.17, 0.12, 0.04); },
  (q, x, y, z) => { q.box(...q.L.metal, x, y + 0.04, z, 0.045, 0.34, 0.025); for (const e of [0, 0.36]) q.box(...q.L.metal, x, y + e, z, 0.12, 0.08, 0.03); },
  (q, x, y, z) => { q.box('paint', '#e8c030', x, y, z, 0.08, 0.44, 0.04); q.box('paint', '#7cd06c', x, y + 0.2, z + 0.01, 0.05, 0.06, 0.04); },
  (q, x, y, z) => { const c = ['paint', tone(q, ['#e8b020', '#1c7c8c', '#c83c2c'])]; q.box(...c, x, y + 0.24, z, 0.24, 0.12, 0.09); q.box(...c, x + 0.05, y + 0.06, z, 0.07, 0.2, 0.07); q.box(...INK, x + 0.05, y, z, 0.13, 0.07, 0.1); q.box(...q.L.metal, x - 0.13, y + 0.28, z, 0.06, 0.03, 0.03); },
  (q, x, y, z) => { q.box('timber', '#c89858', x, y, z, 0.04, 0.44, 0.04); q.box('paint', '#b83428', x + 0.05, y + 0.32, z, 0.15, 0.13, 0.03); },
];
const tin = (q, x, y, z) => { q.shape('paint', '#d4d8dc', q.geo.barrel, x, y + 0.09, z, 0.2, 0.18, 0.2); q.shape('paint', tone(q, GOODS), q.geo.barrel, x, y + 0.09, z, 0.205, 0.11, 0.205); };
// Boxed goods in neat stacks, all one colour to a stack.
function boxes(q, y, w, high, colours, z = 0.02, d = 0.3) {
  for (let x = -w / 2 + 0.12; x < w / 2 - 0.08; x += 0.23) { const c = tone(q, colours), n = 1 + Math.floor(q.r() * 3); for (let i = 0; i < n; i++) q.box('paint', shade(c, 0.92 + i * 0.08), x, y + i * high / 3, z, 0.2, high / 3 - 0.012, d); }
}
const AMMO = ['#5c6440', '#a83428', '#d8a830', '#34383c', '#c8b890'];
const frame = (q, mat, w, h, d, t = 0.07) => { for (const s of [-1, 1]) q.box(...mat, s * (w - t) / 2, 0, 0, t, h, d); };

const DRAW = {
  // Tables and seats
  table(q) {
    const { L } = q;
    if (L.style === 'rustic') { q.box(...L.wood, 0, 0.56, 0, 0.86, 0.07, 0.86); legs(q, L.dark, 0.78, 0.78, 0.56); q.shape('paint', '#f0e4c0', q.geo.barrel, 0.12, 0.69, 0.1, 0.05, 0.12, 0.05); }
    else { q.shape(...(L.style === 'future' ? L.stone : L.wood), q.geo.barrel, 0, 0.6, 0, 0.88, 0.05, 0.88); q.shape(...L.dark, q.geo.barrel, 0, 0.29, 0, 0.09, 0.58, 0.09); q.shape(...L.dark, q.geo.barrel, 0, 0.02, 0, 0.5, 0.04, 0.5); if (L.strip) q.shape('glow', L.strip, q.geo.barrel, 0, 0.57, 0, 0.9, 0.015, 0.9); }
  },
  longtable(q) { const { L } = q; q.box(...L.wood, 0, 0.56, 0, 1.86, 0.07, 0.8); legs(q, L.dark, 1.7, 0.66, 0.56); },
  lowtable(q) { const { L } = q; q.box(...L.dark, 0, 0.27, 0, 1.6, 0.06, 0.8); legs(q, L.dark, 1.5, 0.7, 0.27, 0.08); q.shape('paint', '#5c7c74', q.geo.barrel, 0.2, 0.38, 0, 0.16, 0.12, 0.16); q.shape('paint', '#e8e0cc', q.geo.barrel, -0.2, 0.36, 0.1, 0.09, 0.07, 0.09); },
  meeting(q) { const { L } = q; q.box(...L.wood, 0, 0.58, 0, 3.6, 0.07, 1.3); for (const x of [-1.3, 0, 1.3]) q.box(...L.dark, x, 0, 0, 0.12, 0.58, 0.8); for (let i = 0; i < 5; i++) q.box('paint', '#f4f0e4', -1.4 + i * 0.7, 0.65, q.r() * 0.6 - 0.3, 0.2, 0.01, 0.28); if (L.strip) q.box('glow', L.strip, 0, 0.6, 0, 3.64, 0.02, 1.34); },
  chair(q) {
    const { L } = q, c = q.level.kind === 'office' ? '#2c3440' : L.cloth[0];
    if (L.style === 'future') { q.shape(...L.stone, q.geo.barrel, 0, 0.36, 0, 0.5, 0.07, 0.5); q.shape(...L.dark, q.geo.barrel, 0, 0.17, 0, 0.08, 0.34, 0.08); q.box(...L.stone, 0, 0.42, -0.2, 0.44, 0.42, 0.06); q.box('glow', L.strip || '#5ff0ff', 0, 0.8, -0.2, 0.44, 0.02, 0.07); return; }
    const padded = L.style !== 'rustic';
    q.box(...(padded ? ['paint', c] : L.wood), 0, 0.33, 0, 0.46, 0.06, 0.46); legs(q, padded ? L.dark : L.wood, 0.44, 0.44, 0.33, 0.05);
    for (const x of [-0.19, 0.19]) q.box(...(padded ? L.dark : L.wood), x, 0.38, -0.2, 0.05, 0.46, 0.05);
    if (padded) q.box('paint', c, 0, 0.52, -0.2, 0.42, 0.3, 0.05); else for (const y of [0.52, 0.7]) q.box(...L.wood, 0, y, -0.2, 0.36, 0.09, 0.04);
  },
  stool(q) { const { L } = q; const metal = ['mid', 'plain', 'future'].includes(L.style); q.shape(...(metal ? ['paint', L.cloth[0]] : L.wood), q.geo.barrel, 0, 0.58, 0, 0.4, 0.08, 0.4); if (metal) { q.shape(...L.metal, q.geo.barrel, 0, 0.28, 0, 0.07, 0.56, 0.07); q.shape(...L.metal, q.geo.barrel, 0, 0.02, 0, 0.36, 0.04, 0.36); } else legs(q, L.dark, 0.32, 0.32, 0.55, 0.05); },
  bench(q) { const { L } = q; q.box(...L.wood, 0, 0.34, 0, 1.8, 0.06, 0.36); for (const x of [-0.75, 0.75]) q.box(...L.dark, x, 0, 0, 0.08, 0.34, 0.32); },
  booth(q) { const { L } = q, c = L.cloth[0]; q.box(...L.dark, 0, 0, 0, 1.9, 0.2, 0.6); q.box('paint', c, 0, 0.2, 0.06, 1.88, 0.18, 0.62); q.box('paint', c, 0, 0.38, -0.32, 1.88, 0.62, 0.18); for (const x of [-0.6, 0, 0.6]) q.box('paint', '#f4ece0', x, 0.4, -0.22, 0.05, 0.56, 0.02); q.box(...L.metal, 0, 1, -0.32, 1.92, 0.04, 0.2); },
  sofa(q) { const { L } = q, c = tone(q, L.cloth); q.box('paint', c, 0, 0.08, 0.02, 1.86, 0.28, 0.76); q.box('paint', c, 0, 0.36, -0.29, 1.86, 0.38, 0.2); for (const x of [-0.86, 0.86]) q.box(...(L.style === 'classic' || L.style === 'rustic' ? L.dark : ['paint', c]), x, 0.08, 0.02, 0.16, 0.48, 0.78); for (const x of [-0.39, 0.39]) q.box('paint', shade(c, 1.18), x, 0.36, 0.08, 0.74, 0.09, 0.6); },
  armchair(q) { const { L } = q, c = tone(q, L.cloth); q.box('paint', c, 0, 0.08, 0.02, 0.8, 0.28, 0.74); q.box('paint', c, 0, 0.36, -0.28, 0.8, 0.5, 0.18); for (const x of [-0.36, 0.36]) q.box('paint', c, x, 0.36, 0.04, 0.12, 0.2, 0.68); q.box('paint', shade(c, 1.18), 0, 0.36, 0.08, 0.58, 0.08, 0.56); },
  cushion(q) { q.box('paint', tone(q, q.L.cloth), 0, 0, 0, 0.56, 0.09, 0.56); },

  // Counters and desks
  counter(q) {
    const { L } = q;
    q.box(...(L.style === 'future' ? L.wood : L.dark), 0, 0, -0.02, 2, 0.82, 0.66); q.box(...(L.style === 'future' ? L.dark : L.wood), 0, 0.82, 0, 2, 0.07, 0.8);
    for (const x of [-0.66, 0, 0.66]) q.box(...L.wood, x, 0.14, 0.32, 0.54, 0.54, 0.03);
    if (L.strip) { q.box('glow', L.strip, 0, 0.72, 0.33, 2, 0.04, 0.02); q.box('glow', L.strip, 0.4, 0.98, 0, 0.44, 0.26, 0.02); }
    else { q.box('paint', '#c8a45c', 0.5, 0.89, 0, 0.3, 0.04, 0.24); q.shape('paint', '#a88848', q.geo.barrel, -0.4, 0.96, 0.05, 0.16, 0.14, 0.16); q.box('paint', '#e8dcc0', 0, 0.89, 0.08, 0.34, 0.03, 0.26); }
  },
  bar(q) {
    const { L } = q;
    q.box(...(L.style === 'future' ? L.dark : L.wood), 0, 0, 0, 2, 0.86, 0.6); q.box(...(L.style === 'future' ? L.wood : L.dark), 0, 0.86, 0, 2, 0.07, 0.82); q.box(...L.metal, 0, 0.16, 0.42, 1.96, 0.05, 0.05);
    if (L.strip) for (const y of [0.3, 0.6]) q.box('glow', y < 0.5 ? L.strip : '#ff70d0', 0, y, 0.31, 1.9, 0.04, 0.02);
    for (let i = 0; i < 4; i++) { const x = -0.8 + q.r() * 1.6; q.shape('paint', tone(q, ['#4c7c4c', '#8c4c2c', '#c8a050', '#d8e0e0']), q.geo.barrel, x, 1.03, -0.15 + q.r() * 0.2, 0.08, 0.22, 0.08); }
  },
  reception(q) {
    const { L } = q;
    if (L.style === 'future') return DRAW.counter(q);
    q.box(...L.wood, 0, 0, 0.1, 2, 0.8, 0.5); q.box(...L.dark, 0, 0.8, 0.08, 2, 0.07, 0.66); q.box(...L.dark, 0, 0.04, 0.36, 1.9, 0.08, 0.03); q.box(...(L.trim || L.dark), 0, 0.66, 0.36, 1.98, 0.06, 0.03);
    q.box('paint', '#f0e8d4', -0.4, 0.87, 0.05, 0.36, 0.03, 0.26); q.shape('paint', '#d8b048', q.geo.dome, 0.45, 0.87, 0.18, 0.15, 0.16, 0.15);
  },
  desk(q) {
    const { L, era } = q;
    q.box(...(L.style === 'future' ? L.stone : L.wood), 0, 0.57, 0, 1.8, 0.06, 0.8); for (const x of [-0.68, 0.68]) q.box(...L.dark, x, 0, 0, 0.36, 0.57, 0.68);
    q.box(...L.dark, 0, 0.2, 0.34, 1.1, 0.36, 0.03);
    if (era === 'future') { q.box('glow', '#5ff0ff', 0, 0.78, 0.1, 0.8, 0.42, 0.015); q.box('glow', '#1c5c7c', 0, 0.635, -0.2, 0.56, 0.01, 0.2); return; }
    if (era === 'nineties') { q.box('paint', '#d8d0bc', 0.1, 0.63, 0.12, 0.5, 0.42, 0.44); q.box('paint', '#1c2c3c', 0.1, 0.68, -0.105, 0.4, 0.31, 0.02); q.box('glow', '#4c90a8', 0.1, 0.72, -0.12, 0.33, 0.22, 0.01); q.box('paint', '#d0c8b4', 0.1, 0.63, -0.26, 0.46, 0.03, 0.16); }
    else if (era === 'modern') { q.box('paint', '#24262a', 0.05, 0.75, 0.12, 0.72, 0.42, 0.03); q.box('glow', '#88b8d8', 0.05, 0.77, 0.1, 0.68, 0.37, 0.01); q.box('paint', '#24262a', 0.05, 0.63, 0.14, 0.06, 0.14, 0.05); q.box('paint', '#34363a', 0.05, 0.63, -0.18, 0.46, 0.02, 0.16); }
    else if (era === 'fifties') { q.box('paint', '#4c6c64', 0.1, 0.63, 0, 0.42, 0.16, 0.36); q.box('paint', '#f4f0e0', 0.1, 0.78, 0.1, 0.3, 0.16, 0.02); }
    else { q.box('paint', '#f0e4c4', 0.1, 0.63, 0, 0.36, 0.02, 0.28); q.shape('paint', '#2c2c34', q.geo.barrel, 0.45, 0.68, 0.12, 0.09, 0.1, 0.09); q.box(...L.cloth.map(c => ['paint', c])[0], -0.35, 0.63, 0.1, 0.22, 0.12, 0.3); }
    q.box('paint', '#f4f0e4', -0.55, 0.63, -0.05, 0.24, 0.05, 0.32);
  },
  workbench(q) { const { L } = q; q.box(...L.wood, 0, 0.62, 0, 1.9, 0.1, 0.8); legs(q, L.dark, 1.8, 0.72, 0.62, 0.12); q.box(...L.metal, -0.6, 0.72, 0.05, 0.22, 0.2, 0.3); q.tube(...L.wood, [0.1, 0.75, 0.2], [0.5, 0.75, -0.1], 0.025, 0.025); q.box(...L.metal, 0.5, 0.72, -0.12, 0.1, 0.1, 0.22); q.box(...L.wood, 0, 0.18, 0, 1.7, 0.05, 0.66); },
  prep(q) { const { L } = q, metal = ['plain', 'mid', 'future'].includes(L.style); q.box(...(metal ? L.metal : L.wood), 0, 0.68, 0, 1.92, 0.07, 0.82); legs(q, metal ? L.metal : L.dark, 1.84, 0.74, 0.68, 0.07); q.box(...(metal ? L.metal : L.wood), 0, 0.22, 0, 1.8, 0.04, 0.7); q.box('boards', '#e0b880', -0.4, 0.75, 0.05, 0.5, 0.03, 0.34); for (let i = 0; i < 3; i++) q.shape('paint', tone(q, ['#c84c34', '#6c9c44', '#e8c050']), q.geo.ball, 0.2 + i * 0.2, 0.82, q.r() * 0.3 - 0.15, 0.13, 0.13, 0.13); q.shape(...L.metal, q.geo.barrel, 0.3, 0.36, 0, 0.36, 0.24, 0.36); },

  // Bedrooms and washing
  bed(q) { sleep(q, 0.86); }, bigbed(q) { sleep(q, 1.66); },
  bunk(q) {
    const { L } = q, c = L.style === 'future' ? '#3c5870' : tone(q, ['#7c7460', '#6c7478', '#8c7c64']);
    q.box(...L.metal, 0, 0.26, 0, 0.82, 0.06, 1.84); for (const x of [-0.37, 0.37]) for (const z of [-0.88, 0.88]) q.box(...(L.style === 'rustic' ? L.dark : L.metal), x, 0, z, 0.06, 0.4, 0.06);
    q.box('paint', c, 0, 0.32, 0.06, 0.78, 0.11, 1.7); q.box('paint', '#d8d4c4', 0, 0.42, -0.7, 0.6, 0.09, 0.28);
  },
  wardrobe(q) { const { L } = q; q.box(...(L.style === 'plain' ? L.wood : L.dark), 0, 0, -0.1, 0.92, 1.8, 0.66); for (const x of [-0.22, 0.22]) { q.box(...L.wood, x, 0.12, 0.24, 0.4, 1.56, 0.03); q.box(...L.metal, x * 0.25, 0.86, 0.27, 0.03, 0.16, 0.03); } q.box(...L.dark, 0, 1.8, -0.1, 1, 0.07, 0.74); },
  toilet(q) { const { L } = q; if (L.style === 'rustic' || L.style === 'asian') { q.shape(...L.wood, q.geo.barrel, 0, 0.2, 0, 0.4, 0.4, 0.4); q.shape(...L.metal, q.geo.barrel, 0, 0.3, 0, 0.42, 0.04, 0.42); return; } const m = q.level.kind === 'prison' ? ['paint', '#a8b0b4'] : ['paint', '#f4f4f0']; q.shape(...m, q.geo.barrel, 0, 0.17, 0.04, 0.36, 0.34, 0.44); q.box(...m, 0, 0.3, -0.3, 0.44, 0.4, 0.2); },
  sink(q) { const { L } = q; q.box(...(L.style === 'future' ? L.stone : L.wood), 0, 0, -0.1, 0.92, 0.66, 0.7); q.box(...(L.style === 'rustic' ? L.stone : ['paint', '#eceee8']), 0, 0.66, -0.1, 0.94, 0.06, 0.74); q.box('paint', '#8ca4ac', 0, 0.721, -0.06, 0.6, 0.004, 0.44); q.tube(...L.metal, [0, 0.7, -0.38], [0, 0.98, -0.34], 0.03, 0.03); q.tube(...L.metal, [0, 0.97, -0.35], [0, 0.93, -0.1], 0.025, 0.025); },
  tub(q) { const m = q.L.style === 'rustic' || q.L.style === 'asian' ? q.L.wood : ['paint', '#f4f4f0']; q.box(...m, 0, 0.06, 0, 0.84, 0.06, 1.8); for (const s of [-1, 1]) { q.box(...m, s * 0.39, 0.06, 0, 0.08, 0.46, 1.8); q.box(...m, 0, 0.06, s * 0.87, 0.84, 0.46, 0.08); } q.box('paint', '#a8d0dc', 0, 0.36, 0, 0.72, 0.01, 1.68); },

  // Kitchens
  stove(q) {
    const { L } = q;
    if (L.style === 'rustic' || L.style === 'classic' || L.style === 'asian') { const brick = L.style === 'asian' ? L.stone : ['paint', '#2c2c2e']; q.box(...brick, 0, 0, -0.08, 0.86, 0.68, 0.72); q.box('fire', '#fff', 0, 0.16, 0.285, 0.42, 0.2, 0.01); q.box(...L.metal, 0, 0.68, -0.08, 0.92, 0.05, 0.78); q.shape(...L.metal, q.geo.barrel, 0.24, 1.7, -0.3, 0.16, 2, 0.16); q.shape('paint', '#5c5c60', q.geo.barrel, -0.16, 0.84, 0, 0.32, 0.22, 0.32); return; }
    const c = L.style === 'mid' ? '#a8dcd4' : L.style === 'future' ? '#dce4ec' : '#c4c8cc'; q.box('paint', c, 0, 0, -0.08, 0.9, 0.7, 0.74); q.box('paint', '#2c2e32', 0, 0.12, 0.295, 0.66, 0.34, 0.01); q.box('paint', '#e8ecec', 0, 0.52, 0.31, 0.7, 0.03, 0.03); q.box('paint', c, 0, 0.7, -0.4, 0.9, 0.2, 0.08);
    for (const x of [-0.22, 0.22]) for (const z of [-0.25, 0.1]) q.shape(q.L.strip ? 'glow' : 'paint', q.L.strip || '#24262a', q.geo.barrel, x, 0.71, z, 0.26, 0.02, 0.26);
    q.shape('paint', '#b8bcc0', q.geo.barrel, -0.22, 0.82, 0.1, 0.28, 0.2, 0.28);
  },
  fridge(q) {
    const { L } = q;
    if (L.style === 'rustic' || L.style === 'asian' || L.style === 'classic') { q.box(...L.wood, 0, 0, -0.08, 0.9, 1.5, 0.72); for (const y of [0.1, 0.8]) q.box(...L.dark, 0, y, 0.29, 0.76, 0.6, 0.03); q.box(...L.dark, 0, 1.5, -0.08, 0.96, 0.06, 0.78); return; }
    const shop = q.level.kind === 'shop', c = L.style === 'mid' ? '#f0c8b8' : '#e4e8ea'; q.box('paint', c, 0, 0, -0.08, 0.9, 1.74, 0.74);
    if (shop || L.style === 'future') { q.box('glow', '#d8f0f8', 0, 0.2, 0.29, 0.74, 1.36, 0.01); for (let i = 0; i < 4; i++) for (let x = -0.3; x < 0.32; x += 0.12) q.box('paint', tone(q, GOODS), x, 0.24 + i * 0.33, 0.31, 0.09, 0.2, 0.02); } else { q.box('paint', '#9ca0a4', 0, 1.1, 0.295, 0.9, 0.02, 0.01); for (const y of [0.7, 1.2]) q.box(...L.metal, 0.34, y, 0.33, 0.04, 0.3, 0.05); }
  },

  // Storage and stock
  shelf(q) {
    const { L, name } = q, w = 1.88, h = 1.8, arms = ARMS.includes(name), tools = name === 'Hardware Store';
    if (arms || tools) { // steel shelving
      frame(q, L.metal, w, h, 0.5, 0.05); q.box('paint', tools ? '#d86c28' : '#3c4248', 0, 0, 0, w, h, 0.02);
      for (let i = 0; i < 5; i++) { const y = 0.08 + i * 0.36; q.box(...L.metal, 0, y, 0, w, 0.03, 0.5); if (i > 3) break; for (const z of q.walled ? [0.13] : [0.13, -0.13]) if (tools && q.r() < 0.45) for (let x = -0.8; x < 0.84; x += 0.23) tin(q, x, y + 0.03, z); else boxes(q, y + 0.03, w - 0.1, 0.28, arms ? AMMO : GOODS, z, 0.2); } // stocked on both sides, unless it is against a wall
      return;
    }
    q.box(...L.dark, 0, 0, -0.235, w, h, 0.03); frame(q, L.dark, w, h, 0.5);
    for (let i = 0; i < 5; i++) { const y = 0.08 + i * 0.36; q.box(...L.wood, 0, y, 0, w, 0.04, 0.5); if (L.strip) q.box('glow', L.strip, 0, y + 0.01, 0.255, w, 0.015, 0.01); if (q.name === 'Video Rental') { for (let x = -0.86; x < 0.88; x += 0.09) if (q.r() < 0.92) q.box('paint', tone(q, GOODS), x, y + 0.04, 0.02, 0.075, 0.26, 0.3); } else if (i < 4) goods(q, y + 0.04, w - 0.1, 0.4); }
  },
  bookcase(q) { const { L } = q, w = 1.88; frame(q, L.dark, w, 1.95, 0.44); q.box(...L.dark, 0, 0, -0.2, w, 1.95, 0.03); q.box(...L.dark, 0, 1.95, 0, w + 0.08, 0.06, 0.5); for (let i = 0; i < 5; i++) { const y = 0.08 + i * 0.37; q.box(...L.wood, 0, y, 0, w, 0.04, 0.42); for (let x = -0.85; x < 0.86;) { const t = 0.04 + q.r() * 0.05; if (q.r() < 0.9) q.box('paint', tone(q, L.strip ? ['#5ff0ff', '#dce8f0', '#7890a8', '#304860'] : ['#7c2c28', '#2c4a3c', '#33456c', '#a07c3c', '#54382c', '#c8b890']), x + t / 2, y + 0.04, 0.04, t * 0.9, 0.2 + q.r() * 0.1, 0.26); x += t; } } },
  cabinet(q) { const { L } = q, steel = ['plain', 'mid'].includes(L.style); q.box(...(steel ? L.metal : L.dark), 0, 0, -0.12, 0.8, 1.55, 0.62); for (let i = 0; i < 4; i++) { q.box(...(steel ? ['paint', shade(L.metal[1], 1.12)] : L.wood), 0, 0.07 + i * 0.37, 0.2, 0.7, 0.33, 0.02); q.box(...L.dark, 0, 0.22 + i * 0.37, 0.22, 0.2, 0.04, 0.03); } if (L.strip) q.box('glow', L.strip, 0, 1.55, -0.12, 0.8, 0.02, 0.62); },
  rack(q) {
    const { L, name, era } = q;
    if (name === 'Hardware Store') { // pegboard
      q.box('paint', '#c8ac80', 0, 0, -0.34, 1.9, 1.78, 0.05); q.box(...L.metal, 0, 0.04, -0.1, 1.9, 0.3, 0.5); boxes(q, 0.34, 1.8, 0.2, GOODS);
      for (const y of [0.66, 1.22]) for (let i = 0; i < 6; i++) tone(q, TOOLS)(q, -0.76 + i * 0.305, y, -0.28);
      return;
    }
    if (era === 'modern' && name !== 'Garage') { // rifles
      q.box('paint', '#4a5058', 0, 0, -0.32, 1.9, 1.75, 0.08); q.box(...L.metal, 0, 0.04, -0.1, 1.9, 0.3, 0.5); for (const y of [0.78, 1.24]) q.box(...L.metal, 0, y, -0.26, 1.9, 0.04, 0.05);
      for (let i = 0; i < 6; i++) if (q.r() < 0.92) rifle(q, -0.78 + i * 0.31, 0.36, -0.18);
      return;
    }
    q.box(...L.dark, 0, 0, -0.32, 1.9, 1.75, 0.08); for (const y of [0.55, 1.3]) q.box(...L.wood, 0, y, -0.25, 1.9, 0.07, 0.08);
    const guns = ['modern', 'nineties', 'future', 'fifties', 'west'].includes(era), tools = ['Garage', 'Blacksmith', 'Fabricator'].includes(name);
    for (let i = 0; i < 6; i++) { const x = -0.78 + i * 0.31; if (tools) { q.box(...L.wood, x, 0.75, -0.2, 0.05, 0.6, 0.05); q.box(...L.metal, x, 1.3, -0.2, 0.2, 0.12, 0.08); } else if (guns) { q.box('paint', '#2c2c30', x, 0.7, -0.18, 0.06, 0.85, 0.07); q.box(...(era === 'west' ? L.wood : ['paint', '#3c4044']), x, 0.5, -0.18, 0.08, 0.32, 0.1); } else { q.box('paint', '#c0c4c8', x, 0.62, -0.18, 0.07, 0.85, 0.02); q.box('paint', '#8c7038', x, 1.46, -0.18, 0.22, 0.05, 0.05); q.box(...L.dark, x, 1.5, -0.18, 0.05, 0.2, 0.05); } }
    q.box(...L.wood, 0, 0.04, -0.1, 1.9, 0.32, 0.5);
  },
  crate(q) { const f = q.L.style === 'future' || q.era === 'nineties'; const m = f ? ['graphite', '#c8d0dc'] : ['planks', '#c89c68'], e = f ? ['paint', '#e88c3c'] : ['timber', '#8c6440']; q.box(...m, 0, 0, 0, 0.74, 0.68, 0.74); for (const x of [-0.35, 0.35]) for (const z of [-0.35, 0.35]) q.box(...e, x, 0, z, 0.09, 0.7, 0.09); for (const z of [-0.375, 0.375]) q.box(...e, 0, 0.3, z, 0.7, 0.08, 0.02); },
  cratestack(q) { DRAW.crate(q); const s = q.L.style === 'future' ? ['graphite', '#a8b4c4'] : ['planks', '#b08858']; q.box(...s, 0.05, 0.7, -0.04, 0.64, 0.58, 0.62); q.box(...s, -0.04, 1.28, 0.02, 0.5, 0.44, 0.5); if (q.L.strip) q.box('glow', q.L.strip, 0.05, 0.95, 0.275, 0.4, 0.05, 0.01); },
  barrel(q) { const f = ['modern', 'fifties', 'nineties', 'future'].includes(q.era); const c = f ? ['paint', tone(q, ['#3c6c8c', '#a84c34', '#c8a038', '#4c6c4c'])] : ['planks', '#a87c50']; q.shape(...c, q.geo.barrel, 0, 0.4, 0, 0.6, 0.8, 0.6); for (const y of f ? [0.28, 0.54, 0.79] : [0.14, 0.64]) q.shape('paint', f ? shade(c[1], 0.8) : '#4c443c', q.geo.barrel, 0, y, 0, 0.63, 0.05, 0.63); },
  sacks(q) { const c = '#c0a87c'; for (const [x, y, z, s] of [[-0.18, 0.18, 0.05, 0.48], [0.2, 0.17, -0.06, 0.44], [0.02, 0.45, 0, 0.42]]) q.shape('paint', shade(c, 0.9 + q.r() * 0.2), q.geo.ball, x, y, z, s, s * 0.75, s * 0.9); },
  chest(q) { const { L } = q, m = L.style === 'future' ? L.dark : L.wood; q.box(...m, 0, 0, 0, 0.8, 0.36, 0.5); q.shape(...m, q.geo.long, 0, 0.36, 0, 0.8, 0.44, 0.5); for (const x of [-0.3, 0.3]) { q.box('paint', '#c8a040', x, 0, 0, 0.07, 0.37, 0.53); q.shape('paint', '#c8a040', q.geo.long, x, 0.36, 0, 0.07, 0.47, 0.53); } q.box(L.strip ? 'glow' : 'paint', L.strip || '#e8c050', 0, 0.28, 0.26, 0.13, 0.16, 0.04); },
  display(q) {
    const { L, name } = q; q.box(...L.dark, 0, 0, 0, 0.86, 0.5, 0.86); q.box(...L.wood, 0, 0.5, 0, 0.92, 0.05, 0.92);
    if (L.strip) { q.box('glow', L.strip, 0, 0.55, 0, 0.8, 0.02, 0.8); q.shape('paint', '#e8f0f8', q.geo.ball, 0, 0.82, 0, 0.3, 0.3, 0.3); return; }
    if (ARMS.includes(name)) { // handguns on felt, under a glass edge
      q.box('paint', '#2c4438', 0, 0.55, 0, 0.84, 0.01, 0.84); for (const z of [-0.28, 0, 0.26]) for (const x of [-0.2, 0.2]) if (q.r() < 0.9) pistol(q, x, 0.56, z - 0.03);
      for (const s of [-1, 1]) { q.box(...L.metal, s * 0.43, 0.55, 0, 0.03, 0.14, 0.88); q.box(...L.metal, 0, 0.55, s * 0.43, 0.88, 0.14, 0.03); }
      return;
    }
    if (name === 'Hardware Store') { // a pyramid of paint
      for (let n = 3; n > 0; n--) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) tin(q, (i - (n - 1) / 2) * 0.24, 0.55 + (3 - n) * 0.18, (j - (n - 1) / 2) * 0.24);
      return;
    }
    if (['Smithy', 'Armory', 'Blacksmith', 'Forge', 'Foundry'].includes(name)) { for (let i = 0; i < 3; i++) { q.box('paint', '#c4c8cc', -0.26 + i * 0.26, 0.55, 0.05, 0.07, 0.03, 0.66); q.box('paint', '#8c7038', -0.26 + i * 0.26, 0.55, 0.24, 0.2, 0.05, 0.05); } return; }
    for (let i = 0; i < 9; i++) { const x = -0.28 + (i % 3) * 0.28, z = -0.28 + Math.floor(i / 3) * 0.28, s = 0.14 + q.r() * 0.08; if (q.r() < 0.5) q.box('paint', tone(q, L.style === 'rustic' ? ['#b08050', '#8c4c38', '#d0c098', '#64785c'] : GOODS), x, 0.55, z, s, s * (0.6 + q.r()), s); else q.shape('paint', tone(q, GOODS), q.geo.barrel, x, 0.55 + s * 0.6, z, s, s * 1.2, s); }
  },
  produce(q) { const { L } = q; q.box(...L.dark, 0, 0, 0, 1.86, 0.4, 0.8); for (let i = 0; i < 3; i++) { const x = -0.6 + i * 0.6, c = tone(q, ['#c83c2c', '#e08c30', '#6c9c3c', '#e8c848', '#8c4c7c', '#c8a878']); q.box(...L.wood, x, 0.4, 0, 0.56, 0.16, 0.76); for (let n = 0; n < 12; n++) q.shape('paint', shade(c, 0.88 + q.r() * 0.24), q.geo.ball, x - 0.18 + (n % 3) * 0.18, 0.58 + q.r() * 0.05, -0.27 + Math.floor(n / 3) * 0.18, 0.17, 0.17, 0.17); } },
  mannequin(q) { const arms = ARMS.includes(q.name), c = tone(q, arms ? ['#5c6244', '#44484c', '#8c8060'] : q.L.cloth); if (arms) { q.box(...INK, 0, 0.84, 0, 0.42, 0.4, 0.26); for (const x of [-0.12, 0, 0.12]) q.box('paint', '#3c4038', x, 0.86, 0.14, 0.09, 0.14, 0.06); } q.shape('paint', '#dcd4c8', q.geo.barrel, 0, 0.03, 0, 0.5, 0.06, 0.5); for (const x of [-0.09, 0.09]) q.box('paint', '#3c4458', x, 0.06, 0, 0.13, 0.72, 0.15); q.box('paint', c, 0, 0.78, 0, 0.38, 0.52, 0.2); for (const x of [-0.24, 0.24]) q.box('paint', c, x, 0.82, 0, 0.09, 0.46, 0.13); q.shape('paint', '#e8dccc', q.geo.ball, 0, 1.46, 0, 0.2, 0.26, 0.22); },
  plant(q) { const { L } = q; q.shape('paint', L.style === 'future' ? '#e4ecf4' : '#a8603c', q.geo.barrel, 0, 0.17, 0, 0.38, 0.34, 0.38); q.box('soil', '#6c5038', 0, 0.33, 0, 0.26, 0.02, 0.26); for (let i = 0; i < 9; i++) { const a = i * 2.4, l = 0.28 + q.r() * 0.16, h = 0.62 + q.r() * 0.42; q.leaf(L.style === 'future' ? '#48c89c' : ['#4c8c3c', '#5c9c44', '#3c7834'][i % 3], [0, 0.32, 0], [Math.cos(a) * l, h, Math.sin(a) * l], 0.11); } },

  // Gun range and hardware
  lane(q) { // a booth: you stand in front of it and fire over the shelf
    const { L } = q; for (const s of [-1, 1]) { q.box('paint', '#59636b', s * 0.475, 0, 0, 0.05, 1.42, 0.9); q.box(...L.metal, s * 0.475, 0, 0.44, 0.06, 1.44, 0.03); }
    q.box('paint', '#3c444c', 0, 0, -0.24, 0.9, 0.7, 0.05); q.box(...L.wood, 0, 0.7, -0.06, 0.9, 0.05, 0.6); q.box('paint', '#e8c030', 0, 0.56, -0.205, 0.24, 0.12, 0.02);
    if (q.r() < 0.6) pistol(q, -0.12, 0.75, 0); if (q.r() < 0.7) q.box('paint', tone(q, AMMO), 0.26, 0.75, -0.1, 0.16, 0.08, 0.12);
    if (q.r() < 0.35) for (const s of [-1, 1]) q.shape('paint', '#c83c2c', q.geo.barrel, -0.22 + s * 0.07, 0.8, -0.22, 0.09, 0.1, 0.09);
  },
  target(q) {
    for (const s of [-1, 1]) { q.box(...q.L.metal, s * 0.24, 0, 0, 0.04, 1.36, 0.04); q.box(...q.L.metal, s * 0.24, 0, 0, 0.06, 0.04, 0.5); }
    q.box('paint', '#ece4cc', 0, 0.42, 0.03, 0.56, 0.94, 0.015);
    const rings = q.r() < 0.4, disc = (c, y, s, z) => q.shape('paint', c, q.geo.disc, 0, y, z, s, s, 0.006);
    if (rings) ['#26282c', '#ece4cc', '#26282c', '#ece4cc', '#c83428'].forEach((c, i) => disc(c, 0.9, 0.5 - i * 0.1, 0.042 + i * 0.004));
    else { q.box(...INK, 0, 0.46, 0.04, 0.36, 0.52, 0.008); q.box(...INK, 0, 0.96, 0.04, 0.12, 0.08, 0.008); disc('#26282c', 1.12, 0.22, 0.044); disc('#ece4cc', 0.78, 0.16, 0.052); disc('#c83428', 0.78, 0.07, 0.057); }
    for (let i = 0; i < 5; i++) q.box('paint', '#8c8474', (q.r() - 0.5) * 0.4, 0.55 + q.r() * 0.6, 0.064, 0.022, 0.022, 0.004);
  },
  lumber(q) { for (const x of [-0.6, 0.6]) q.box(...q.L.metal, x, 0, 0, 0.08, 0.08, 0.86); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (i < 3 || q.r() < 0.6) q.box('planks', tone(q, ['#e8c898', '#d8b480', '#f0d4a8']), (q.r() - 0.5) * 0.08, 0.08 + i * 0.1, -0.31 + j * 0.205, 1.8, 0.09, 0.19); },
  ladder(q) { const c = ['paint', '#e0a020']; for (const s of [-1, 1]) for (const f of [-1, 1]) q.tube(...(f > 0 ? c : q.L.metal), [s * 0.26, 0, f * 0.36], [s * 0.17, 1.66, f * 0.05], 0.025, 0.025); for (let i = 1; i < 6; i++) { const y = i * 0.28; q.box(...q.L.metal, 0, y, 0.36 - 0.31 * y / 1.66, 0.52 - 0.18 * y / 1.66, 0.03, 0.09); } q.box(...c, 0, 1.64, 0, 0.4, 0.04, 0.2); },

  // Trades
  anvil(q) { q.shape('timber', '#7c5c40', q.geo.barrel, 0, 0.2, 0, 0.5, 0.4, 0.5); q.box('paint', '#44464c', 0, 0.4, 0, 0.3, 0.1, 0.26); q.box('paint', '#54565c', 0, 0.5, 0, 0.62, 0.14, 0.24); q.shape('paint', '#54565c', q.geo.cone, 0.38, 0.58, 0, 0.2, 0.12, 0.2); },
  forge(q) { const s = q.L.stone; q.box(...s, 0, 0, 0, 1.9, 0.6, 0.86); q.box('paint', '#1c1816', 0, 0.6, 0.04, 1.3, 0.03, 0.6); q.box('fire', '#fff', 0, 0.62, 0.04, 0.9, 0.08, 0.4); q.box(...s, 0, 0.6, -0.34, 1.9, 1.3, 0.18); for (const x of [-0.85, 0.85]) q.box(...s, x, 0.6, 0, 0.2, 0.8, 0.8); q.box(...s, 0, 1.4, -0.04, 1.9, 0.5, 0.78); q.box(...s, 0, 1.9, -0.16, 0.9, q.L.height - 1.9, 0.5); },
  tyres(q) { for (let i = 0; i < 4; i++) q.shape('paint', i % 2 ? '#2a2a2c' : '#343438', q.geo.barrel, (q.r() - 0.5) * 0.06, 0.1 + i * 0.19, 0, 0.7, 0.18, 0.7); q.shape('paint', '#141416', q.geo.barrel, 0, 0.765, 0, 0.36, 0.01, 0.36); },
  machine(q) { const { L } = q; q.box(...(L.style === 'future' ? L.dark : L.metal), 0, 0, -0.06, 0.88, 1.6, 0.76); q.box('paint', '#24282c', 0, 0.9, 0.325, 0.66, 0.5, 0.01); q.box('glow', L.strip || '#7cdc8c', -0.1, 1.05, 0.335, 0.36, 0.26, 0.01); for (let i = 0; i < 3; i++) q.box('glow', ['#ff5a3c', '#ffc83c', '#5cf08c'][i], 0.22, 1 + i * 0.12, 0.335, 0.05, 0.05, 0.01); q.box(...L.dark, 0, 0.1, 0.325, 0.66, 0.6, 0.02); for (let i = 0; i < 5; i++) q.box(...L.metal, 0, 0.16 + i * 0.1, 0.34, 0.56, 0.03, 0.01); },
  barberchair(q) { const c = '#a82c2c'; q.shape('paint', '#c4c8cc', q.geo.barrel, 0, 0.04, 0, 0.6, 0.08, 0.6); q.shape('paint', '#c4c8cc', q.geo.barrel, 0, 0.2, 0, 0.14, 0.32, 0.14); q.box('paint', c, 0, 0.36, 0, 0.54, 0.12, 0.54); q.box('paint', c, 0, 0.48, -0.25, 0.5, 0.56, 0.1); q.box('paint', c, 0, 1.06, -0.25, 0.26, 0.14, 0.09); for (const x of [-0.31, 0.31]) q.box('paint', '#d8dcdc', x, 0.62, 0, 0.08, 0.05, 0.44); q.box('paint', '#c4c8cc', 0, 0.12, 0.4, 0.4, 0.04, 0.16); },
  arcade(q) { const c = tone(q, ['#7c2c8c', '#1c4c9c', '#c83c3c', '#1c7c6c']); q.box('paint', c, 0, 0, -0.1, 0.72, 0.74, 0.66); q.box('paint', shade(c, 0.8), 0, 0.74, 0.02, 0.72, 0.08, 0.6); q.box('paint', '#16161c', 0, 0.8, -0.24, 0.72, 0.72, 0.38); q.box('glow', tone(q, ['#40c8f0', '#f060c0', '#60f080', '#f0c040']), 0, 0.92, -0.04, 0.54, 0.44, 0.01); q.box('paint', c, 0, 1.52, -0.16, 0.72, 0.24, 0.52); q.box('glow', '#fff0a0', 0, 1.57, 0.105, 0.6, 0.13, 0.01); for (const s of [-1, 1]) q.box('paint', c, s * 0.37, 0.74, -0.14, 0.04, 1.02, 0.6); q.shape('paint', '#f04040', q.geo.ball, -0.15, 0.92, 0.18, 0.08, 0.08, 0.08); },
  jukebox(q) { q.box('paint', '#7c3c24', 0, 0, -0.08, 0.86, 1.12, 0.62); q.shape('paint', '#7c3c24', q.geo.disc, 0, 1.12, -0.08, 0.86, 0.86, 0.62); for (const [s, c] of [[0.8, '#ffb040'], [0.66, '#ff5080'], [0.5, '#60d8f0']]) { q.shape('glow', c, q.geo.disc, 0, 1.12, 0.24 + (0.8 - s) * 0.05, s, s, 0.02); for (const x of [-1, 1]) q.box('glow', c, x * s / 2 * 0.93, 0.2, 0.24, 0.05, 0.92, 0.02); } q.box('paint', '#e8dcc0', 0, 0.62, 0.26, 0.4, 0.3, 0.02); q.box('paint', '#d4d8dc', 0, 0.16, 0.25, 0.44, 0.34, 0.02); },
  piano(q) { const m = ['timber', '#6a3c28']; q.box(...m, 0, 0, -0.24, 1.7, 1.1, 0.42); q.box(...m, 0, 0.56, 0.1, 1.7, 0.1, 0.36); q.box('paint', '#f4f0e4', 0, 0.66, 0.16, 1.5, 0.02, 0.18); for (let i = 0; i < 15; i++) if (![2, 6, 9, 13].includes(i)) q.box('paint', '#1c1c20', -0.7 + i * 0.1, 0.68, 0.12, 0.05, 0.02, 0.1); for (const x of [-0.78, 0.78]) q.box(...m, x, 0, 0.2, 0.09, 0.56, 0.09); q.box('paint', '#f0e8d0', 0, 0.86, -0.01, 0.4, 0.26, 0.02); },
  tv(q) { const { L, era } = q; q.box(...L.dark, 0, 0, -0.1, 0.9, 0.42, 0.56); if (era === 'modern' || era === 'future') { q.box('paint', '#1c1e22', 0, 0.48, -0.1, 0.96, 0.56, 0.04); q.box('glow', '#7cacd0', 0, 0.51, -0.075, 0.9, 0.5, 0.01); } else if (era === 'fifties' || era === 'nineties') { q.box(...(era === 'fifties' ? L.wood : ['paint', '#2c2c30']), 0, 0.42, -0.1, 0.74, 0.54, 0.5); q.box('glow', '#90b0b8', -0.06, 0.5, 0.155, 0.48, 0.38, 0.01); } else { q.shape('paint', '#7c5c8c', q.geo.barrel, 0, 0.6, -0.1, 0.2, 0.36, 0.2); q.box(...L.wood, 0.26, 0.42, -0.1, 0.22, 0.16, 0.3); } },
  hologram(q) { q.shape(...q.L.dark, q.geo.barrel, 0, 0.12, 0, 0.8, 0.24, 0.8); q.shape('glow', '#5ff0ff', q.geo.barrel, 0, 0.25, 0, 0.66, 0.02, 0.66); for (let i = 0; i < 4; i++) q.shape('glow', ['#2ca8c8', '#3cc8e0', '#5ff0ff', '#a8f8ff'][i], q.geo.barrel, 0, 0.5 + i * 0.2, 0, 0.44 - Math.abs(i - 1.5) * 0.14, 0.015, 0.44 - Math.abs(i - 1.5) * 0.14); q.shape('glow', '#8cf4ff', q.geo.ball, 0, 0.8, 0, 0.2, 0.2, 0.2); },
  armour(q) { const s = ['paint', '#a4a8b0'], d = ['paint', '#70747c']; q.box(...q.L.dark, 0, 0, 0, 0.6, 0.1, 0.5); for (const x of [-0.11, 0.11]) q.box(...s, x, 0.1, 0, 0.16, 0.66, 0.18); q.box(...s, 0, 0.76, 0, 0.44, 0.54, 0.28); q.box(...d, 0, 0.74, 0, 0.46, 0.07, 0.3); for (const x of [-0.3, 0.3]) { q.shape(...s, q.geo.ball, x, 1.24, 0, 0.24, 0.2, 0.26); q.box(...s, x, 0.72, 0, 0.12, 0.46, 0.14); } q.shape(...s, q.geo.ball, 0, 1.47, 0, 0.26, 0.32, 0.28); q.box('paint', '#1c1c20', 0, 1.47, 0.13, 0.18, 0.03, 0.03); q.shape('paint', q.L.cloth[0], q.geo.cone, 0, 1.7, -0.04, 0.09, 0.24, 0.16); },
  screen(q) { const { L } = q; for (let i = 0; i < 3; i++) { const x = -0.62 + i * 0.62, z = i % 2 ? 0.08 : -0.08; q.box('paint', '#f4ecd4', x, 0.12, z, 0.56, 1.5, 0.02); for (const s of [-0.29, 0.29]) q.box(...L.dark, x + s, 0, z, 0.05, 1.72, 0.05); for (const y of [0.1, 0.62, 1.14, 1.64]) q.box(...L.dark, x, y, z, 0.6, 0.04, 0.04); } },
  hearth(q) {
    const s = q.L.stone; if (q.L.style === 'future') { q.box(...q.L.dark, 0, 0, -0.2, 1.9, 1.5, 0.5); q.box('glow', '#ff9040', 0, 0.4, 0.06, 1.4, 0.16, 0.01); q.box('glow', '#ffc070', 0, 0.46, 0.07, 1.2, 0.05, 0.01); return; }
    for (const x of [-0.75, 0.75]) q.box(...s, x, 0, -0.1, 0.4, 1, 0.74); q.box(...s, 0, 1, -0.1, 1.9, 0.26, 0.74); q.box(...s, 0, 1.26, -0.26, 1.2, q.L.height - 1.26, 0.44); q.box('paint', '#181412', 0, 0, -0.42, 1.1, 1, 0.06); q.box(...q.L.dark, 0, 1.26, 0, 2, 0.08, 0.86);
    for (const [x, r] of [[-0.2, 0.09], [0.14, 0.1], [0, 0.08]]) q.tube('timber', '#4c3426', [x - 0.28, 0.1, -0.1], [x + 0.28, 0.12 + r, -0.2], 0.06, 0.05);
    for (let i = 0; i < 5; i++) q.shape('fire', '#fff', q.geo.cone, -0.26 + i * 0.13, 0.32 + q.r() * 0.08, -0.18 + q.r() * 0.08, 0.2, 0.3 + q.r() * 0.26, 0.16);
  },

  // Underground
  pillar(q) {
    const { L } = q, H = L.height; if (L.props) { q.box('timber', '#8c6440', 0, 0, 0, 0.3, H, 0.3); q.box('timber', '#7a5638', 0, H - 0.3, 0, 1, 0.24, 0.3); return; }
    if (L.style === 'future' || q.era === 'nineties') { q.box(...L.wall, 0, 0, 0, 0.7, H, 0.7); q.box('glow', L.strip || '#7cf0d0', 0, 0.2, 0.355, 0.08, H - 0.6, 0.01); return; }
    q.box(...L.wall, 0, 0, 0, 0.9, 0.24, 0.9); q.shape(...L.wall, q.geo.barrel, 0, H / 2, 0, 0.64, H, 0.64); q.box(...L.wall, 0, H - 0.26, 0, 0.9, 0.26, 0.9);
  },
  statue(q) { const { L } = q, s = [L.stone[0], '#b8b4a8']; if (['west', 'modern', 'fifties', 'nineties', 'future'].includes(q.era)) return DRAW.machine(q); q.box(...s, 0, 0, 0, 0.8, 0.4, 0.8); q.shape(...s, q.geo.cone, 0, 0.95, 0, 0.62, 1.2, 0.5); q.box(...s, 0, 1, 0, 0.5, 0.3, 0.28); q.shape(...s, q.geo.ball, 0, 1.5, 0, 0.26, 0.32, 0.28); if (q.era !== 'japan') { q.box(...s, 0, 0.5, 0.26, 0.08, 0.72, 0.05); q.box(...s, 0, 1.12, 0.26, 0.28, 0.06, 0.05); } },
  coffin(q) {
    const { L } = q, s = [L.stone[0], '#a8a498']; if (['future', 'nineties'].includes(q.era)) { q.box(...L.dark, 0, 0, 0, 0.84, 0.3, 1.86); q.shape('glow', '#3c9cb0', q.geo.ball, 0, 0.36, 0, 0.68, 0.5, 1.6); return; }
    q.box(...s, 0, 0, 0, 0.9, 0.12, 1.9); q.box(...s, 0, 0.12, 0, 0.74, 0.44, 1.72); const slip = q.r() < 0.35 ? 0.08 : 0; q.box(...s, slip, 0.56, slip * 0.6, 0.84, 0.12, 1.82); q.box(...s, slip, 0.68, slip * 0.6 + 0.1, 0.1, 0.03, 1); q.box(...s, slip, 0.68, slip * 0.6 - 0.2, 0.42, 0.03, 0.1);
  },
  altar(q) { const { L } = q, s = [L.stone[0], '#b4aea0']; q.box(...s, 0, 0, 0, 1.9, 0.12, 0.92); q.box(...s, 0, 0.12, 0, 1.5, 0.56, 0.6); q.box(...s, 0, 0.68, 0, 1.76, 0.1, 0.78); q.box('paint', L.cloth[0], 0, 0.785, 0, 0.6, 0.01, 0.8); q.box('paint', L.cloth[0], 0, 0.36, 0.4, 0.6, 0.42, 0.01); for (const x of [-0.6, 0.6]) { q.shape('paint', '#f0e8d0', q.geo.barrel, x, 0.92, 0, 0.09, 0.28, 0.09); q.shape('fire', '#fff', q.geo.cone, x, 1.12, 0, 0.05, 0.12, 0.05); } },
  throne(q) { const { L } = q, m = L.style === 'future' || q.era === 'nineties' ? L.dark : L.stone; q.box(...m, 0, 0, 0, 0.98, 0.16, 0.98); q.box(...m, 0, 0.16, -0.05, 0.8, 0.34, 0.7); q.box('paint', L.cloth[0], 0, 0.5, 0, 0.62, 0.07, 0.56); q.box(...m, 0, 0.16, -0.38, 0.88, 1.6, 0.16); q.box('paint', L.cloth[0], 0, 0.6, -0.295, 0.56, 0.9, 0.02); for (const x of [-0.36, 0.36]) { q.box(...m, x, 0.5, -0.02, 0.14, 0.26, 0.66); q.shape('paint', '#c8a040', q.geo.ball, x, 1.8, -0.38, 0.16, 0.16, 0.16); } if (L.strip) q.box('glow', L.strip, 0, 1.6, -0.29, 0.7, 0.05, 0.02); },
  campfire(q) { if (['modern', 'fifties', 'nineties', 'future'].includes(q.era)) { q.box('paint', '#c8502c', 0, 0, 0, 0.4, 0.34, 0.3); q.box('glow', q.L.light, 0, 0.34, 0, 0.3, 0.2, 0.2); q.box('paint', '#34363a', 0, 0.54, 0, 0.36, 0.05, 0.26); return; } for (let i = 0; i < 9; i++) { const a = i * 0.7; q.shape('rock', '#8c8880', q.geo.ball, Math.cos(a) * 0.36, 0.07, Math.sin(a) * 0.36, 0.2, 0.17, 0.2); } for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; q.tube('timber', '#4c3426', [Math.cos(a) * 0.3, 0.05, Math.sin(a) * 0.3], [0, 0.26, 0], 0.05, 0.04); } for (let i = 0; i < 6; i++) q.shape('fire', '#fff', q.geo.cone, (q.r() - 0.5) * 0.24, 0.28 + q.r() * 0.08, (q.r() - 0.5) * 0.24, 0.17, 0.34 + q.r() * 0.26, 0.17); },
  minecart(q) { for (const z of [-0.3, 0.3]) q.box('paint', '#5c5450', 0, 0.02, z, 2, 0.05, 0.06); for (const x of [-0.75, -0.25, 0.25, 0.75]) q.box('timber', '#6c4c34', x, 0, 0, 0.14, 0.03, 0.86); for (const x of [-0.45, 0.45]) for (const z of [-0.3, 0.3]) q.shape('paint', '#3c3a3a', q.geo.wheel, x, 0.17, z, 0.26, 0.26, 0.07); q.box('paint', '#54504c', 0, 0.22, 0, 1.4, 0.08, 0.66); for (const z of [-0.34, 0.34]) q.box('corrugated', '#8c6c54', 0, 0.28, z, 1.46, 0.44, 0.05); for (const x of [-0.72, 0.72]) q.box('corrugated', '#8c6c54', x, 0.28, 0, 0.05, 0.44, 0.7); for (let i = 0; i < 10; i++) q.shape('rock', i % 3 ? '#8c7c68' : '#e0b040', q.geo.ball, -0.55 + (i % 5) * 0.27, 0.68, i < 5 ? -0.14 : 0.14, 0.32, 0.26, 0.3); },
  console(q) { const { L } = q; q.box(...L.metal, 0, 0, -0.06, 1.88, 0.62, 0.7); q.box('paint', '#34383c', 0, 0.62, 0, 1.88, 0.06, 0.82); q.box(...L.metal, 0, 0.68, -0.32, 1.88, 0.5, 0.2); for (let i = 0; i < 3; i++) q.box('glow', ['#5cd88c', '#ffb84c', '#5cc8f0'][(i + (q.r() * 3 | 0)) % 3], -0.6 + i * 0.6, 0.76, -0.215, 0.44, 0.32, 0.01); for (let i = 0; i < 16; i++) q.box(q.r() < 0.3 ? 'glow' : 'paint', tone(q, ['#f05c3c', '#f0d04c', '#e8e8e0', '#5cc86c']), -0.8 + i * 0.105, 0.68, 0.14 + (i % 2) * 0.12, 0.06, 0.03, 0.06); },
  tank(q) { const { L } = q; q.shape(...L.dark, q.geo.barrel, 0, 0.14, 0, 0.9, 0.28, 0.9); if (['future', 'nineties'].includes(q.era)) { q.shape('glow', q.r() < 0.5 ? '#1c7c74' : '#2c8c5c', q.geo.barrel, 0, 1, 0, 0.66, 1.44, 0.66); q.shape('glow', '#8cf0d0', q.geo.ball, 0, 0.95, 0.2, 0.3, 0.7, 0.3); } else q.shape('paint', '#6c7c70', q.geo.barrel, 0, 1, 0, 0.8, 1.44, 0.8); q.shape(...L.dark, q.geo.barrel, 0, 1.82, 0, 0.9, 0.24, 0.9); for (const a of [0.8, 2.4, 3.9, 5.5]) q.box(...L.metal, Math.cos(a) * 0.4, 0.28, Math.sin(a) * 0.4, 0.06, 1.44, 0.06); },
  valve(q) { q.shape('paint', '#6c6c5c', q.geo.barrel, 0, 0.35, -0.1, 0.34, 0.7, 0.34); q.shape('paint', '#7c7c6c', q.geo.barrel, 0, 0.72, -0.1, 0.44, 0.1, 0.44); q.box('paint', '#5c5c50', 0, 0.45, 0.1, 0.12, 0.12, 0.3); q.shape('paint', '#b83c2c', q.geo.wheel, 0, 0.51, 0.28, 0.5, 0.5, 0.06); q.shape('paint', '#7c2820', q.geo.wheel, 0, 0.51, 0.3, 0.34, 0.34, 0.06); },
  stalagmite(q) { const c = q.L.wall[1], h = 1.7 + q.r() * 0.6; q.shape('rock', c, q.geo.cone, 0, h / 2, 0, 0.8, h, 0.8); q.shape('rock', shade(c, 0.9), q.geo.cone, 0.26, 0.4, 0.18, 0.46, 0.8, 0.46); q.shape('rock', shade(c, 1.08), q.geo.cone, -0.26, 0.28, 0.2, 0.36, 0.56, 0.36); },
  boulder(q) { const c = q.L.wall[1]; q.shape('rock', c, q.geo.ball, 0, 0.3, 0, 0.9, 0.75, 0.82); q.shape('rock', shade(c, 0.88), q.geo.ball, 0.28, 0.14, 0.26, 0.42, 0.34, 0.4); },
  crystal(q) { const c = tone(q, q.era === 'west' ? ['#ffb84c', '#ffd880'] : ['#6cc8f0', '#b07cf0', '#70f0c0']); for (let i = 0; i < 6; i++) { const a = i * 1.05, h = 0.4 + q.r() * 0.55; q.spike('glow', shade(c, 0.45 + q.r() * 0.35), [Math.cos(a) * 0.14, 0, Math.sin(a) * 0.14], [Math.cos(a) * (0.2 + q.r() * 0.2), h, Math.sin(a) * (0.2 + q.r() * 0.2)], 0.1); } q.shape('rock', '#7c7870', q.geo.ball, 0, 0.05, 0, 0.7, 0.22, 0.7); },

  // Lying on the floor
  rug(q) { const [a, b] = q.L.rug; q.box('carpet', a, 0, 0, 0, 2.8, 0.018, 1.8); q.box('carpet', b, 0, 0.004, 0, 2.5, 0.018, 1.5); q.box('carpet', a, 0, 0.008, 0, 2.3, 0.018, 1.3); q.box('carpet', b, 0, 0.012, 0, 0.8, 0.018, 0.5); },
  mat(q) { q.box('carpet', '#5c4c3c', 0, 0, 0, 0.9, 0.02, 0.6); },
  bones(q) { const c = '#d8d0b8'; for (let i = 0; i < 5; i++) { const a = q.r() * 3.1, x = (q.r() - 0.5) * 0.5, z = (q.r() - 0.5) * 0.5; q.tube('paint', c, [x - Math.cos(a) * 0.14, 0.03, z - Math.sin(a) * 0.14], [x + Math.cos(a) * 0.14, 0.04, z + Math.sin(a) * 0.14], 0.022, 0.022); } q.shape('paint', c, q.geo.ball, 0.1, 0.09, -0.1, 0.17, 0.17, 0.2); },
  rubble(q) { for (let i = 0; i < 7; i++) { const s = 0.1 + q.r() * 0.2; q.shape(q.L.wall[0] === 'rock' ? 'rock' : q.L.wall[0], q.L.wall[1], q.geo.ball, (q.r() - 0.5) * 0.7, s * 0.25, (q.r() - 0.5) * 0.7, s, s * 0.8, s); } },
  mushrooms(q) { const c = tone(q, q.era === 'future' ? ['#5cf0d0', '#c070f0'] : ['#c85c3c', '#c8a878', '#5cb8c8']); for (let i = 0; i < 5; i++) { const x = (q.r() - 0.5) * 0.6, z = (q.r() - 0.5) * 0.6, h = 0.08 + q.r() * 0.16; q.shape('paint', '#e8dcc4', q.geo.barrel, x, h / 2, z, 0.05, h, 0.05); q.shape(c === '#c85c3c' || c === '#c8a878' ? 'paint' : 'glow', c, q.geo.dome, x, h, z, 0.18, 0.16, 0.18); } },
  drain(q) { q.box('paint', '#3c4040', 0, 0, 0, 0.6, 0.01, 0.6); for (let i = 0; i < 5; i++) q.box('paint', '#101212', -0.2 + i * 0.1, 0.004, 0, 0.05, 0.01, 0.46); },

  // On the walls: the wall is at z = -0.5
  sconce(q) {
    const { L } = q, z = L.rough ? -0.2 : -0.42, c = q.glow; if (L.rough && !['cage', 'sky'].includes(L.fitting)) { q.tube('timber', '#6c4a30', [0, 0, z], [0, 1.3, z], 0.05, 0.04); }
    if (L.fitting === 'sky' && L.rough) { for (let i = 0; i < 4; i++) q.shape('glow', L.sky, q.geo.ball, (q.r() - 0.5) * 0.9, 2.5, (q.r() - 0.5) * 0.7, 0.5 + q.r() * 0.4, 0.5, 0.4 + q.r() * 0.3); return; } // a break in the rock
    if (L.fitting === 'sky') { q.box('glow', L.sky, 0, 1.55, -0.485, 0.34, 0.75, 0.02); for (const x of [-0.2, 0.2]) q.box(...L.dark, x, 1.5, -0.47, 0.06, 0.85, 0.06); return; }
    if (L.fitting === 'bowl') { q.shape('paint', '#2c2826', q.geo.dome, 0, 1.5, z + 0.1, 0.4, -0.36, 0.4); q.shape('glow', c, q.geo.ball, 0, 1.52, z + 0.1, 0.34, 0.16, 0.34); q.box('paint', '#2c2826', 0, 1.36, z - 0.05, 0.08, 0.1, 0.3); return; }
    if (L.fitting === 'crystal') { for (let i = 0; i < 5; i++) q.spike('glow', shade(c, 0.6 + q.r() * 0.5), [0, 1.45, z - 0.02], [(i - 2) * 0.12, 1.75 + q.r() * 0.2 - Math.abs(i - 2) * 0.1, z + 0.12 + q.r() * 0.1], 0.06); return; }
    if (['cage', 'panel', 'globe', 'strip'].includes(L.fitting)) { q.box(...L.dark, 0, 1.7, z, 0.3, 0.12, 0.14); q.box('glow', c, 0, 1.52, z + 0.02, 0.24, 0.18, 0.12); if (L.rough) q.box(...L.dark, 0, 0, z, 0.06, 1.7, 0.06); return; } // electric
    if (L.fitting === 'paper') { q.box('paint', '#3c2c24', 0, 1.86, z, 0.2, 0.03, 0.2); q.shape('glow', c, q.geo.ball, 0, 1.68, z + 0.06, 0.26, 0.34, 0.26); return; }
    if (L.fitting === 'lantern' || L.fitting === 'gas') { q.box('paint', '#3c3834', 0, 1.8, z - 0.02, 0.18, 0.04, 0.2); q.box('glow', c, 0, 1.58, z, 0.12, 0.2, 0.12); q.box('paint', '#3c3834', 0, 1.53, z, 0.18, 0.05, 0.18); return; }
    q.tube('timber', '#5c4030', [0, 1.28, z], [0, 1.56, z + 0.1], 0.035, 0.05); q.box('paint', '#2c2a28', 0, 1.36, z - 0.03, 0.12, 0.08, 0.12);
    for (let i = 0; i < 3; i++) q.shape(...(L.flame ? ['glow', L.flame] : ['fire', '#fff']), q.geo.cone, (q.r() - 0.5) * 0.06, 1.68 + q.r() * 0.05, z + 0.12, 0.13, 0.26 + q.r() * 0.12, 0.13);
  },
  banner(q) { const c = tone(q, q.L.cloth.slice(0, 2)); q.box(...q.L.dark, 0, 2.2, -0.44, 0.76, 0.05, 0.05); q.box('paint', c, 0, 1.2, -0.46, 0.62, 1, 0.02); q.box('paint', q.L.cloth[2], 0, 1.55, -0.445, 0.24, 0.34, 0.01); for (const x of [-0.27, 0.27]) q.box('paint', q.L.cloth[2], x, 1.2, -0.445, 0.04, 1, 0.01); },
  picture(q) { const { L } = q; if (L.style === 'asian') { q.box('paint', '#f0e8d0', 0, 1.05, -0.47, 0.36, 0.95, 0.02); q.box('paint', '#34302c', 0.02, 1.35, -0.455, 0.1, 0.36, 0.01); q.box('paint', '#b03428', 0.08, 1.2, -0.455, 0.07, 0.07, 0.01); return; } const w = 0.5 + q.r() * 0.26, h = 0.4 + q.r() * 0.2; q.box(...(L.strip ? L.dark : L.style === 'classic' ? ['paint', '#b08c40'] : L.dark), 0, 1.4, -0.475, w + 0.1, h + 0.1, 0.04); q.box(L.strip ? 'glow' : 'paint', tone(q, L.strip ? ['#2c6c8c', '#6c3c8c'] : ['#7c9cac', '#a8b88c', '#c8a078', '#546c80']), 0, 1.45, -0.45, w, h, 0.01); q.box(L.strip ? 'glow' : 'paint', tone(q, ['#c86c4c', '#e8d8a0', '#3c5444']), (q.r() - 0.5) * 0.2, 1.45, -0.444, w * 0.4, h * 0.45, 0.01); },
  window(q) { const { L } = q, sky = L.sky || (L.strip ? '#243c6c' : L.style === 'asian' ? '#f8ecc8' : '#c4e0f0'), w = L.style === 'plain' || L.strip ? 0.96 : 0.78; q.box('glow', sky, 0, 1.15, -0.485, w, 0.95, 0.01); if (L.strip) for (let i = 0; i < 5; i++) q.box('glow', '#e8f4ff', (q.r() - 0.5) * w * 0.9, 1.2 + q.r() * 0.8, -0.478, 0.02, 0.02, 0.004); const t = L.trim || L.dark; for (const x of [-w / 2, w / 2]) q.box(...t, x, 1.1, -0.46, 0.07, 1.05, 0.08); q.box(...t, 0, 2.08, -0.46, w + 0.14, 0.08, 0.1); q.box(...t, 0, 1.08, -0.44, w + 0.18, 0.07, 0.14); q.box(...t, 0, 1.12, -0.47, 0.04, 0.98, 0.04); if (L.style !== 'plain') for (const y of L.style === 'asian' ? [1.38, 1.62, 1.86] : [1.6]) q.box(...t, 0, y, -0.47, w, 0.035, 0.04); if (['classic', 'mid', 'rustic'].includes(L.style) && q.r() < 0.7) for (const s of [-1, 1]) q.box('paint', L.cloth[1], s * (w / 2 + 0.02), 1.1, -0.42, 0.18, 1.02, 0.05); },
  mirror(q) { q.box(...q.L.dark, 0, 1.0, -0.47, 0.7, 0.96, 0.03); q.box('glass', '#c8dce4', 0, 1.05, -0.45, 0.6, 0.86, 0.01); },
  neon(q) { const c = tone(q, ['#ff50a0', '#40e0ff', '#ffc040', '#70ff90']), d = tone(q, ['#ff50a0', '#40e0ff', '#ffc040']); if (q.r() < 0.5) { q.shape('glow', c, q.geo.ring, 0, 1.75, -0.45, 0.6, 0.6, 0.6); q.box('glow', d, 0, 1.73, -0.45, 0.32, 0.04, 0.03); } else { for (const y of [1.5, 1.96]) q.box('glow', c, 0, y, -0.45, 0.8, 0.04, 0.03); for (let i = 0; i < 4; i++) q.box('glow', d, -0.27 + i * 0.18, 1.6, -0.45, 0.04, 0.28, 0.03); } },
  pipe(q) { const c = tone(q, ['#7c6c54', '#6c746c', '#8c5c44']); q.shape('paint', c, q.geo.barrel, -0.2, q.L.height / 2, -0.38, 0.17, q.L.height, 0.17); q.shape('paint', shade(c, 0.85), q.geo.barrel, 0.08, q.L.height / 2, -0.42, 0.1, q.L.height, 0.1); for (const y of [0.6, 1.7]) q.box('paint', '#3c3c38', -0.06, y, -0.42, 0.5, 0.06, 0.14); },
  board(q) { const { L } = q; q.box(...L.dark, 0, 1.05, -0.47, 0.96, 0.82, 0.03); q.box(L.strip ? 'glow' : 'paint', L.strip ? '#1c4c6c' : ['modern', 'nineties'].includes(q.era) ? '#f4f6f4' : '#c09c6c', 0, 1.1, -0.45, 0.86, 0.72, 0.01); for (let i = 0; i < 5; i++) q.box('paint', tone(q, ['#f0e8cc', '#e8c86c', '#c8dce4']), -0.3 + q.r() * 0.6, 1.16 + q.r() * 0.44, -0.44, 0.15, 0.18, 0.01); },

  // On the ceiling
  lamp(q) {
    const { L } = q, H = L.height, c = q.glow;
    if (L.fitting === 'cage') { q.box(...L.dark, 0, H - 0.1, 0, 0.5, 0.1, 0.3); q.box('glow', c, 0, H - 0.24, 0, 0.4, 0.14, 0.2); for (const x of [-0.14, 0, 0.14]) q.box(...L.dark, x, H - 0.26, 0, 0.02, 0.17, 0.23); return; }
    if (L.fitting === 'sky') { q.box(...L.dark, 0, H - 0.05, 0, 1.5, 0.05, 1.1); q.box('glow', shade(L.sky, 1.1), 0, H - 0.06, 0, 1.4, 0.015, 1); for (const x of [-0.35, 0, 0.35]) q.box(...L.dark, x, H - 0.08, 0, 0.04, 0.03, 1); return; }
    if (L.fitting === 'bowl') { for (const a of [0.5, 2.6, 4.7]) q.tube('paint', '#2c2826', [0, H, 0], [Math.cos(a) * 0.28, H - 0.7, Math.sin(a) * 0.28], 0.015, 0.015); q.shape('paint', '#2c2826', q.geo.dome, 0, H - 0.7, 0, 0.62, -0.5, 0.62); q.shape('glow', c, q.geo.ball, 0, H - 0.68, 0, 0.54, 0.2, 0.54); return; }
    if (L.fitting === 'crystal') { for (let i = 0; i < 7; i++) { const a = i * 0.9; q.spike('glow', shade(c, 0.6 + q.r() * 0.5), [Math.cos(a) * 0.1, H, Math.sin(a) * 0.1], [Math.cos(a) * 0.28, H - 0.4 - q.r() * 0.45, Math.sin(a) * 0.28], 0.08); } return; }
    if (L.fitting === 'panel') { q.box('paint', '#e0e0d8', 0, H - 0.05, 0, 1.1, 0.05, 0.6); q.box('glow', mix(c), 0, H - 0.06, 0, 1, 0.015, 0.5); }
    else if (L.fitting === 'strip') { q.box(...L.dark, 0, H - 0.07, 0, 0.3, 0.07, 1.7); q.box('glow', mix(c), 0, H - 0.085, 0, 0.18, 0.02, 1.6); }
    else if (L.fitting === 'globe') { q.box(...L.metal, 0, H - 0.55, 0, 0.03, 0.55, 0.03); q.shape('glow', '#fff4d8', q.geo.ball, 0, H - 0.68, 0, 0.36, 0.36, 0.36); q.shape(...L.metal, q.geo.barrel, 0, H - 0.5, 0, 0.16, 0.05, 0.16); }
    else if (L.fitting === 'paper') { q.box('paint', '#3c2c24', 0, H - 0.4, 0, 0.02, 0.4, 0.02); q.shape('glow', '#ffd8a0', q.geo.ball, 0, H - 0.6, 0, 0.46, 0.42, 0.46); q.shape('paint', '#3c2c24', q.geo.barrel, 0, H - 0.4, 0, 0.2, 0.04, 0.2); }
    else if (L.fitting === 'gas') { q.shape(...L.metal, q.geo.barrel, 0, H - 0.3, 0, 0.04, 0.6, 0.04); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; q.tube(...L.metal, [0, H - 0.6, 0], [Math.cos(a) * 0.36, H - 0.52, Math.sin(a) * 0.36], 0.022, 0.022); q.shape('glow', '#ffe0a8', q.geo.ball, Math.cos(a) * 0.36, H - 0.42, Math.sin(a) * 0.36, 0.17, 0.19, 0.17); } }
    else if (L.fitting === 'lantern') { q.box('paint', '#3c3834', 0, H - 0.5, 0, 0.02, 0.5, 0.02); q.box('paint', '#3c3834', 0, H - 0.56, 0, 0.26, 0.06, 0.26); q.box('glow', '#ffd088', 0, H - 0.8, 0, 0.17, 0.24, 0.17); q.box('paint', '#3c3834', 0, H - 0.86, 0, 0.26, 0.06, 0.26); }
    else { q.box(...L.metal, 0, H - 0.6, 0, 0.03, 0.6, 0.03); q.shape(...L.dark, q.geo.hoop, 0, H - 0.66, 0, 0.9, 0.9, 0.9); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; q.shape('paint', '#f4ecd0', q.geo.barrel, Math.cos(a) * 0.42, H - 0.56, Math.sin(a) * 0.42, 0.06, 0.16, 0.06); q.shape('glow', L.flame || '#ffc868', q.geo.cone, Math.cos(a) * 0.42, H - 0.43, Math.sin(a) * 0.42, 0.05, 0.1, 0.05); } }
  },

  // Stairs: you step on at the front (z = +1); the flight fills the back.
  stairsup(q) { const { L } = q, m = L.rough || q.level.underground ? ['stone', '#b0aa9c'] : L.style === 'future' ? L.metal : L.wood, H = L.height, n = 9; for (let i = 0; i < n; i++) { const h = (i + 1) * H / n * 0.98; q.box(...m, 0, 0, 0.86 - i * 0.2, 0.92, h, 0.2); if (L.strip) q.box('glow', L.strip, 0, h - 0.02, 0.965 - i * 0.2, 0.9, 0.02, 0.01); } for (const x of [-0.47, 0.47]) q.tube(...L.dark, [x, 0.75, 0.9], [x, H * 0.98, -0.5], 0.03, 0.03); q.box('glow', L.underground ? '#c8d8e0' : '#fff0cc', 0, H - 0.02, -0.5, 0.86, 0.01, 0.9); },
  stairsdown(q) { const { L } = q, m = q.level.underground ? ['stone', '#a8a294'] : L.wood; for (let i = 0; i < 8; i++) q.box(...m, 0, -0.18 - i * 0.24, 0.88 - i * 0.24, 0.94, 0.17, 0.24); for (const [x, z, w, d] of [[-0.5, 0, 0.04, 2], [0.5, 0, 0.04, 2], [0, -1, 1, 0.04]]) q.box('paint', '#2c2824', x, -2.1, z, w, 2.1, d); q.box('paint', '#080808', 0, -2.1, 0, 1, 0.02, 2); for (const x of [-0.47, 0.47]) q.box(...L.dark, x, 0.62, -0.1, 0.05, 0.05, 1.8); q.box(...L.dark, 0, 0.62, -0.97, 0.98, 0.05, 0.05); for (const [x, z] of [[-0.47, 0.75], [0.47, 0.75], [-0.47, -0.97], [0.47, -0.97], [-0.47, -0.1], [0.47, -0.1]]) q.box(...L.dark, x, 0, z, 0.05, 0.64, 0.05); },
};

const mix = hex => { const n = parseInt(hex.slice(1), 16); return '#' + [16, 8, 0].map(s => Math.round((n >> s & 255) * 0.6 + 102).toString(16).padStart(2, '0')).join(''); }; // paler, as bright glass looks

function sleep(q, w) {
  const { L } = q, c = tone(q, L.cloth), m = L.style === 'future' ? L.stone : L.style === 'mid' || L.style === 'plain' ? L.wood : L.dark;
  if (L.style === 'asian') { q.box('paint', '#f0e8d8', 0, 0, 0, w, 0.14, 1.8); q.box('paint', c, 0, 0.14, 0.24, w + 0.04, 0.07, 1.3); q.box('paint', '#f8f4e8', 0, 0.14, -0.68, w * 0.5, 0.11, 0.26); return; }
  q.box(...m, 0, 0.06, 0, w + 0.06, 0.2, 1.86); q.box(...m, 0, 0, -0.93, w + 0.1, L.style === 'classic' ? 1.05 : 0.8, 0.08); if (L.style !== 'plain' && L.style !== 'future') q.box(...m, 0, 0, 0.93, w + 0.1, 0.5, 0.07);
  q.box('paint', '#f0ece0', 0, 0.26, 0, w, 0.18, 1.78); q.box('paint', c, 0, 0.32, 0.26, w + 0.05, 0.15, 1.28); q.box('paint', shade(c, 1.2), 0, 0.33, -0.36, w + 0.06, 0.15, 0.12);
  for (const x of w > 1 ? [-0.4, 0.4] : [0]) q.box('paint', '#faf8f0', x, 0.44, -0.68, 0.6, 0.11, 0.32);
  if (L.strip) q.box('glow', L.strip, 0, 0.04, 0, w + 0.1, 0.03, 1.9);
}
function shade(hex, m) { const n = parseInt(hex.slice(1), 16); return '#' + [16, 8, 0].map(s => Math.max(0, Math.min(255, Math.round((n >> s & 255) * m))).toString(16).padStart(2, '0')).join(''); }

const api = { DRAW, model, shade };
if (typeof module !== 'undefined') module.exports = api; else window.pieces = api;
})();
