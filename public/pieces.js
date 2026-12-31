// How each piece of furniture is drawn. One square is 1 unit (about 1.2 m); eye height is 1.44.
// q.box(material, tint, x, y, z, w, h, d): x along the front, z towards the front, y up from the floor.
// q.L is the era's look, q.r() a repeatable random number, q.walled whether its back is to a wall, q.geo shared shapes, q.name the building's name.
// q.good(name, x, y, z, { tint, yaw, roll, pitch, size }): something from models/goods.json; q.size(name) is its [width, height, depth]. q.few: low quality.
(() => {
// Models made with Meshy, by piece and era: [file, width in squares, height x, depth x].
const MODELS = {
  counter: { fifties: ['counter50', 1.95], nineties: ['counter90', 1.95], modern: ['countermodern', 1.95, 1.2], japan: ['counterfeudal', 1.95, 0.88], victorian: ['countervictorian', 1.95] },
  bar: { fifties: ['bardiner', 1.95, 0.92], medieval: ['bartavern', 1.95], castle: ['bartavern', 1.95], west: ['barsaloon', 1.97], victorian: ['barsaloon', 1.97], modern: ['barcocktail', 1.98, 1.35, 1.5] },
  shelf: { fifties: ['shelf50', 1.6], modern: ['shelfmodern', 1.35], nineties: ['shelfmarket', 1.9, 1.05, 0.8] },
  chair: { fifties: ['chairdiner', 0.42] },
  table: { fifties: ['tablediner', 0.8, 0.85] },
  longtable: { medieval: ['tablewood', 1.9, 0.85], castle: ['tablewood', 1.9, 0.85], west: ['tablewood', 1.9, 0.85] },
  bench: { modern: ['benchmodern', 1.85], nineties: ['benchmodern', 1.85] },
};
const ARMS = ['Weapons Shop', 'Gun Range'], MID = ['fifties', 'seventies'];
function model(piece, era, name, kind) {
  if (piece === 'shelf' && ['library', 'lab'].includes(kind)) return null; // the made ones are for shops
  if (piece === 'counter' && ARMS.includes(name)) return null; // a glass case instead
  if (piece === 'shelf') {
    if (era === 'modern' && ['Grocery', 'Market', 'Gas Station', 'Diner'].includes(name)) return ['shelfmarket', 1.9, 1.05, 0.8];
    if (era === 'nineties' && ['Video Rental', 'Office', 'Prison'].includes(name)) return null;
    if (era === 'modern' && ['Garage', 'Bunker', 'Sewer', ...ARMS, 'Hardware Store'].includes(name)) return null;
    if (era === 'fifties' && name === 'Fallout Shelter') return null;
  }
  return MODELS[piece]?.[era] || null;
}

const tone = (q, list) => list[Math.floor(q.r() * list.length)];
const legs = (q, mat, w, d, h, t = 0.09) => { for (const x of [-1, 1]) for (const z of [-1, 1]) q.box(...mat, x * (w - t) / 2, 0, z * (d - t) / 2, t, h, t); };
const works = q => ({ steel: q.L.steel || q.L.metal, rail: q.L.rail || ['paint', '#e0a020'], gear: ['paint', tone(q, q.L.gear || ['#3c6a5c', '#2f5c80'])] });
const sideways = turns => [1, 2, 3, 0].map(n => turns[n]); // a disc whose axle lies along the front
const warning = (q, x, y, z, w, h) => { for (let i = 0; i < 8; i++) q.box(...(i % 2 ? INK : works(q).rail), x - w / 2 + (i + 0.5) * w / 8, y, z, w / 8, h, 0.01); };
const GOODS = ['#b84c3c', '#d8a848', '#5c8454', '#4c6c94', '#e0d8c4', '#8c5c84', '#c87840', '#3c3c44'];
const INK = ['paint', '#26282c'];
// What stands on shelves: [thing in models/goods.json, tints for its label or cloth].
const AMMO = ['#5c6440', '#a83428', '#d8a830', '#34383c', '#c8b890'], PAINTS = ['#c83c2c', '#e0a828', '#2c6ca8', '#3c8c4c', '#f0ece0', '#d8702c', '#7c4c8c'], LABELS = ['#c83c2c', '#2c6ca8', '#e0a828', '#3c8c4c', '#e4dcc8', '#d8702c'];
const EARTH = ['#8c5a3c', '#5c6c7c', '#7c8c5c', '#c0a070'], LINEN = ['#a84438', '#3c5c84', '#c8a050', '#5c7c4c', '#e0d4b8'], GLASSY = ['#3c6c4c', '#6c4424', '#2c5470', '#8c2c2c'], SACKS = ['#c8b48c', '#b89c70', '#d8c8a4'], LEATHER = ['#5c3a24', '#8c6038', '#34281f'], COOL = ['#e4ecf4', '#38c8e0', '#f09030', '#3c4858'];
const OLD = [['crock', EARTH], ['bottle', GLASSY], ['loaf-round'], ['cheese'], ['honey'], ['mug'], ['sack', SACKS], ['cloth', LINEN], ['pot'], ['oillamp']];
const TINNED = [['packet', LABELS], ['tin', LABELS], ['soda-can'], ['bottle-ketchup'], ['bottle-musterd'], ['bottle-oil'], ['peanut-butter'], ['carton', LABELS], ['jar', ['#a83c2c', '#c87c2c', '#5c7c3c', '#6c3c5c']], ['soda-bottle']];
const SHED = [['paint', PAINTS], ['paint', PAINTS], ['tin', LABELS], ['spray', PAINTS], ['toolbox', ['#c83428', '#2c5c9c', '#e0a828']], ['carton', LABELS], ['drill', ['#e8b020', '#1c7c8c', '#c83c2c']], ['tape', ['#e8b020', '#c83c2c']]];
const VAULT = [['tin', ['#8c8468', '#a84c34', '#5c6c50']], ['jar', ['#a83c2c', '#c87c2c', '#5c7c3c']], ['carton', ['#a88c60', '#5c6440']], ['ammocan', ['#5c6440']], ['canister', ['#d8b040', '#5c7c8c']]];
const WORKS = [['bucket'], ['crock', EARTH], ['helm'], ['pot'], ['boot', LEATHER], ['cloth', LINEN], ['mug']];
const WARES = {
  medieval: OLD, castle: OLD,
  japan: [['teapot', ['#3c3430', '#5c7c6c', '#a8442c', '#2c4458']], ['vase', ['#e8e4d8', '#3c5c84', '#5c7c6c', '#a8442c']], ['crock', EARTH], ['sack', SACKS], ['cloth', LINEN], ['bottle', ['#e8e4d8', '#3c5c4c', '#6c4424']]],
  west: [['tin', ['#a84c34', '#c8a050', '#4c6c5c', '#d8c8a4']], ['bottle', GLASSY], ['jar', ['#a83c2c', '#c87c2c', '#6c3c5c']], ['sack', SACKS], ['boot', LEATHER], ['hat', LEATHER], ['cloth', LINEN], ['oillamp'], ['pan'], ['crock', EARTH]],
  victorian: [['jar', ['#a83c2c', '#c87c2c', '#6c3c5c', '#5c7c3c']], ['bottle', GLASSY], ['tin', ['#7c2c30', '#2c4c3c', '#c8a050', '#2c3c5c']], ['packet', ['#7c2c30', '#2c4c3c', '#c8a050']], ['teapot', ['#e8e4d8', '#3c5c84', '#6c3430']], ['hat', ['#28242a', '#4c3c34']], ['honey'], ['wine-red'], ['loaf']],
  fifties: TINNED, seventies: TINNED, modern: TINNED, nineties: TINNED,
  future: [['canister', COOL], ['packet', COOL], ['carton', COOL], ['spray', COOL], ['jar', ['#38c8e0', '#70e080']]],
  kitchen: [['pot'], ['pan'], ['mug'], ['bottle', GLASSY], ['crock', EARTH], ['jar', ['#a83c2c', '#c87c2c', '#5c7c3c']], ['sack', SACKS]],
  office: [['carton', ['#c8a878', '#8c98a4', '#b8b0a0']], ['packet', ['#4c6c94', '#7c2c30', '#8c98a4']]],
  den: [['crock', EARTH], ['bottle', [...GLASSY, '#a03c9c', '#38b09c']], ['sack', SACKS], ['jar', ['#7c9c3c', '#a03c9c', '#a83c2c']], ['oillamp']],
};
const LABWARE = [['canister', COOL], ['jar', ['#70e080', '#38c8e0', '#f0d040']], ['carton', COOL]], FLUID = ['#3cb878', '#3888d0', '#d84c3c', '#e0a830', '#9c54c8', '#40c4c4'];
const REAGENTS = [['jar', FLUID], ['jar', FLUID], ['bottle', [...GLASSY, '#d8e4e8']], ['bottle', FLUID]];
const BY_NAME = {
  'Hardware Store': SHED, Garage: SHED, Bunker: VAULT, 'Fallout Shelter': VAULT, 'Sealed Laboratory': LABWARE,
  Pharmacy: [['bottle', [...GLASSY, '#d8e4e8']], ['jar', ['#e8e4d8', '#c87c2c', '#4c88a8']], ['packet', LABELS], ['packet', LABELS], ['carton', LABELS], ['spray', PAINTS]],
  'Pawn Shop': [['toolbox', PAINTS], ['drill', PAINTS], ['vase', EARTH], ['teapot', EARTH], ['oillamp'], ['hat', LEATHER], ['boot', LEATHER], ['helmet', PAINTS], ['pan'], ['canister', PAINTS]],
  Smithy: WORKS, Forge: WORKS, Blacksmith: WORKS, Foundry: WORKS, Armory: WORKS,
};
for (const name of ARMS) BY_NAME[name] = [['ammo', AMMO], ['ammo', AMMO], ['ammo', AMMO], ['ammocan', ['#5c6440', '#4c5038', '#8c8060']], ['carton', ['#34383c', '#5c6440']], ['helmet', ['#5c6440', '#34383c', '#8c8060']], ['grenade']];
const wares = q => BY_NAME[q.name] || (q.level.kind === 'lab' ? [...REAGENTS, ...(['rustic', 'asian', 'classic'].includes(q.L.style) ? [['crock', EARTH], ['sack', SACKS]] : LABWARE)] : ['office', 'library'].includes(q.level.kind) ? WARES.office : ['restaurant', 'hotel', 'home'].includes(q.level.kind) && !q.L.strip ? WARES.kitchen : ['dungeon', 'sewer', 'cave'].includes(q.level.kind) && !q.L.strip ? WARES.den : WARES[q.era]);
// A shelf's worth: a few of the same thing side by side, then the next thing. high, deep: the room there is for them. turn: Math.PI faces them the other way.
function row(q, list, y, w, z, high = 0.31, deep = 0.44, turn = 0) {
  const fits = list.filter(([name]) => q.size(name)[1] <= high && q.size(name)[2] <= deep);
  for (let x = -w / 2; fits.length;) {
    const [name, tints] = tone(q, fits), [wide, tall] = q.size(name), step = (wide + 0.018) * (q.few ? 2.2 : 1), tint = tints && tone(q, tints), pile = ['ammo', 'cloth', 'soda-can'].includes(name) && !q.few ? Math.floor(high / tall) : 1;
    if (x + wide > w / 2) break;
    for (let n = 1 + Math.floor(q.r() * 4); n-- && x + wide <= w / 2; x += step) if (q.r() < 0.94) for (let i = Math.ceil(q.r() * pile) || 1; i--;) q.good(name, x + wide / 2, y + i * tall, z, { tint, yaw: turn + (q.r() - 0.5) * 0.16 });
    x += 0.02 + q.r() * 0.04;
  }
}
// Goods for a Meshy shelf that comes with bare boards.
const STOCK = {
  shelf50: q => { for (const y of [0.17, 0.53, 0.83, 1.13, 1.45]) row(q, wares(q), y, 1.46, 0.05, 0.28, 0.36); },
  shelfmarket: q => { for (const [z, ys] of [[0.31, [0.23, 0.53, 0.83, 1.15, 1.46]], [-0.3, [0.23, 0.55, 0.88, 1.22, 1.56]]]) if (z > 0 || !q.walled) for (const y of ys) row(q, wares(q), y, 1.76, z, 0.27, 0.24, z < 0 ? Math.PI : 0); },
};
// Things hung or stood side by side, evenly spread over the width w. Each is [name, options].
function spread(q, list, y, w, z) {
  const wide = list.map(([name, o = {}]) => (o.wide || q.size(name)[0]) * (o.size || 1)), gap = (w - wide.reduce((a, b) => a + b, 0)) / list.length;
  list.reduce((x, [name, o = {}], i) => { q.good(name, x + (gap + wide[i]) / 2, y + (o.up || 0), z, o); return x + gap + wide[i]; }, -w / 2);
}
// Rows of long guns lying along the wall, on hooks, with price tags.
function gunWall(q, guns, y0, rows, z, w = 1.84) {
  for (let i = 0; i < rows; i++) {
    const list = [], y = y0 + i * 0.33;
    for (let left = w, tries = 0; tries < 9; tries++) { const [name, tints] = tone(q, guns), wide = q.size(name)[0]; if (wide > left - 0.03 || (list.length && list[list.length - 1][0] === name)) continue; left -= wide + 0.03; list.push([name, { tint: tints && tone(q, tints) }]); }
    spread(q, list, y, w, z);
    if (!q.few) for (const x of [-0.62, -0.28, 0.28, 0.62]) q.box(...q.L.metal, x, y + 0.07, z - 0.02, 0.02, 0.02, 0.09);
    for (const x of [-0.45, 0.45]) q.box('paint', '#f4f0e4', x, y - 0.045, z, 0.1, 0.05, 0.01);
  }
}
const RIFLES = [['ak'], ['m4'], ['barrett'], ['benelli'], ['carbine'], ['autoshotgun'], ['hunting'], ['pump'], ['uzi'], ['smg']], BLASTERS = ['blaster', 'blaster2', 'blaster3'].map(n => [n, ['#e8eef4', '#303844', '#d87830', '#5c7c94']]);
const LONG = { modern: RIFLES, nineties: [['pump'], ['m4'], ['ak'], ['benelli'], ['uzi']], fifties: [['winchester'], ['shotgun'], ['hunting']], seventies: [['hunting'], ['shotgun'], ['winchester'], ['pump']], west: [['winchester'], ['shotgun']], victorian: [['shotgun'], ['winchester']], future: BLASTERS };
const PISTOLS = ['eagle', 'm1911', 'compact', 'service'], HERALD = ['#8c2430', '#2c4a7c', '#2c5c3c', '#c08c2c', '#3c3440'];
const flat = { pitch: -Math.PI / 2 }; // lying down, its top away from you
const kit = (q, name, size) => [name, { size, tint: tone(q, ['#e8b020', '#1c7c8c', '#c83c2c', '#3c7c3c']) }];
const frame = (q, mat, w, h, d, t = 0.07) => { for (const s of [-1, 1]) q.box(...mat, s * (w - t) / 2, 0, 0, t, h, d); };

// Books standing on a board from one x to another; y is the top of the board, z the middle of the row.
const SPINES = ['#7c2c28', '#2c4a3c', '#33456c', '#a07c3c', '#54382c', '#c8b890'];
function books(q, y, from, to, z, deep) { // deep below zero: they face the other way
  const all = []; let set = 0, high;
  for (let x = from; x < to;) { const t = (0.05 + q.r() * 0.05) * (q.few ? 2.5 : 1); if (set-- < 1) { set = q.r() * 4 | 0; high = 0.2 + q.r() * 0.1; } all.push([x + t / 2, t, q.r() < 0.93 ? high : 0]); x += t; }
  all.forEach(([x, t, h], i) => { if (h) q.slab('paint', tone(q, q.L.strip ? ['#5ff0ff', '#dce8f0', '#7890a8', '#304860'] : SPINES), x, y, z, t, h, deep, !(all[i - 1]?.[2] >= h), !(all[i + 1]?.[2] >= h)); }); // a side shows only above a shorter neighbour
}
function openBook(q, x, y, z) {
  q.box('paint', tone(q, SPINES), x, y, z, 0.33, 0.01, 0.23);
  for (const s of [-1, 1]) { q.box('paint', '#f4eeda', x + s * 0.078, y + 0.01, z, 0.15, 0.02, 0.21); if (!q.few) for (let i = 0; i < 4; i++) q.box('paint', '#8c8474', x + s * 0.078, y + 0.03, z - 0.06 + i * 0.04, 0.11, 0.002, 0.01); }
}
// What stands on a laboratory bench. You sit on the -z side of it.
const flask = (q, x, y, z, s, round) => { const c = tone(q, FLUID), m = q.L.strip ? 'glow' : 'paint'; q.shape(m, c, round && !q.few ? q.geo.ball : q.geo.cone, x, y + s / 2, z, s, s, s); q.box('paint', '#dce8ec', x, y + s * 0.68, z, s * 0.24, s * 0.6, s * 0.24); };
const GEAR = {
  flasks(q, x, y, z) { flask(q, x - 0.13, y, z, 0.17); flask(q, x + 0.06, y, z + 0.09, 0.14, true); if (q.r() < 0.6) flask(q, x + 0.17, y, z - 0.05, 0.12); },
  burner(q, x, y, z) { for (const a of [0.5, 2.6, 4.7]) q.tube(...q.L.metal, [x + Math.cos(a) * 0.12, y, z + Math.sin(a) * 0.12], [x + Math.cos(a) * 0.08, y + 0.2, z + Math.sin(a) * 0.08], 0.01, 0.01); q.box(...q.L.metal, x, y, z, 0.045, 0.1, 0.045); q.shape('glow', q.L.style === 'rustic' ? '#ffb040' : '#60a8ff', q.geo.cone, x, y + 0.14, z, 0.04, 0.1, 0.04); q.shape(...q.L.metal, q.geo.barrel, x, y + 0.205, z, 0.2, 0.012, 0.2); flask(q, x, y + 0.21, z, 0.18, true); },
  tubes(q, x, y, z) { for (const h of [0.02, 0.13]) q.box(...q.L.wood, x, y + h, z, 0.34, 0.015, 0.08); for (const s of [-1, 1]) q.box(...q.L.wood, x + s * 0.165, y, z, 0.015, 0.16, 0.08); for (let i = 0; i < 5; i++) q.box(q.L.strip ? 'glow' : 'paint', tone(q, FLUID), x - 0.12 + i * 0.06, y + 0.02, z, 0.027, 0.18, 0.027); },
  microscope(q, x, y, z) { const m = q.L.style === 'plain' || q.L.strip ? ['paint', '#e8ecec'] : q.L.style === 'mid' ? INK : ['paint', '#c09a40']; q.box(...m, x, y, z, 0.18, 0.03, 0.24); q.box(...m, x, y + 0.03, z + 0.09, 0.06, 0.28, 0.05); q.box(...INK, x, y + 0.13, z - 0.01, 0.15, 0.015, 0.15); q.box(...m, x, y + 0.28, z + 0.04, 0.07, 0.05, 0.14); q.tube(...m, [x, y + 0.17, z + 0.01], [x, y + 0.3, z - 0.02], 0.02, 0.03); q.tube(...INK, [x, y + 0.31, z], [x, y + 0.43, z - 0.08], 0.03, 0.026); },
  notes(q, x, y, z) { openBook(q, x, y, z); q.box('paint', '#e0b040', x + 0.21, y, z, 0.012, 0.012, 0.15); },
  mortar(q, x, y, z) { q.shape(...q.L.stone, q.geo.barrel, x, y + 0.07, z, 0.2, 0.14, 0.2); q.tube('timber', '#8c6440', [x, y + 0.08, z], [x + 0.1, y + 0.26, z + 0.03], 0.02, 0.026); q.good('jar', x + 0.2, y, z - 0.04, { tint: tone(q, FLUID) }); },
  alembic(q, x, y, z) { const c = ['paint', '#b8703c']; q.shape(...q.L.metal, q.geo.barrel, x - 0.08, y + 0.03, z, 0.2, 0.06, 0.2); q.shape(...c, q.geo.ball, x - 0.08, y + 0.17, z, 0.24, 0.24, 0.24); q.shape(...c, q.geo.cone, x - 0.08, y + 0.34, z, 0.16, 0.18, 0.16); q.tube(...c, [x - 0.08, y + 0.39, z], [x + 0.17, y + 0.2, z], 0.022, 0.014); flask(q, x + 0.18, y, z, 0.15, true); },
  screen(q, x, y, z) {
    if (q.L.strip) { q.box(...q.L.dark, x, y, z, 0.3, 0.03, 0.1); q.box('glow', '#1c5c7c', x, y + 0.05, z, 0.46, 0.3, 0.012); for (let i = 0; i < 5; i++) q.box('glow', '#8cf4ff', x - 0.16 + i * 0.08, y + 0.08, z - 0.01, 0.04, 0.05 + q.r() * 0.18, 0.004); return; }
    if (MID.includes(q.era)) { q.box('paint', '#5c7068', x, y, z, 0.36, 0.34, 0.32); q.shape('glow', '#3cc470', q.geo.disc, x, y + 0.21, z - 0.165, 0.19, 0.19, 0.01); for (let i = 0; i < 4; i++) q.shape(...INK, q.geo.disc, x - 0.12 + i * 0.08, y + 0.06, z - 0.165, 0.04, 0.04, 0.02); return; }
    const old = q.era === 'nineties'; q.box('paint', old ? '#d8d0bc' : '#24262a', x, y + (old ? 0 : 0.08), z + (old ? 0.04 : 0.08), 0.44, old ? 0.36 : 0.3, old ? 0.34 : 0.03); q.box('glow', old ? '#4c90a8' : '#a8d4e8', x, y + (old ? 0.06 : 0.1), z + (old ? -0.135 : 0.06), 0.38, 0.25, 0.01); if (!old) q.box(...INK, x, y, z + 0.09, 0.14, 0.1, 0.05);
    q.box('paint', old ? '#d0c8b4' : '#34363a', x, y, z - 0.19, 0.36, 0.02, 0.12);
  },
};
const COPPER = ['paint', '#b8703c'], STEEL = ['paint', '#c4ccd0'];

// Cushions, bedding and cloth: a box with its edges taken off.
const soft = (q, tint, x, y, z, w, h, d) => q.few ? q.box('paint', tint, x, y, z, w, h, d) : q.shape('paint', tint, q.geo.soft, x, y + h / 2, z, w, h, d);
const HIDE = ['#6c3424', '#4c3428', '#7c5030', '#3c2c28'];
// Mattress, quilt and pillows for a bed w wide; y is the top of the frame. The head is at -z.
function made(q, w, c, y) {
  soft(q, '#f4f0e4', 0, y, 0, w, 0.18, 1.76); soft(q, c, 0, y + 0.07, 0.24, w + 0.06, 0.17, 1.34); soft(q, shade(c, 1.22), 0, y + 0.1, -0.36, w + 0.08, 0.17, 0.2); soft(q, tone(q, q.L.cloth), 0, y + 0.12, 0.66, w + 0.09, 0.15, 0.34); // a throw across the foot
  for (const x of w > 1 ? [-0.4, 0.4] : [0]) { soft(q, '#faf8f0', x, y + 0.15, -0.68, 0.64, 0.16, 0.34); if (w > 1) soft(q, shade(c, 1.1), x, y + 0.2, -0.54, 0.42, 0.2, 0.16); }
}
function barred(q, w) { // a bed with a rail of bars at each end
  const { L } = q, x1 = w / 2 + 0.02, bars = q.few ? 1 : Math.round(w / 0.19), iron = ['paint', L.style === 'mid' ? '#e8ece8' : w > 1 && L.style === 'classic' ? '#c09a48' : '#3a3c40'], knob = ['paint', '#c8a040']; made(q, w, tone(q, L.cloth), 0.32); q.box(...iron, 0, 0.26, 0, w + 0.02, 0.05, 1.8);
  for (const [z, h] of [[-0.92, 1.02], [0.92, 0.72]]) {
    for (const x of [-x1, x1]) { q.tube(...iron, [x, 0, z], [x, h, z], 0.026, 0.026); q.shape(...knob, q.geo.ball, x, h + 0.02, z, 0.08, 0.08, 0.08); }
    for (const y of [0.36, h - 0.06]) q.tube(...iron, [-x1, y, z], [x1, y, z], 0.02, 0.02); for (let i = 0; i < bars; i++) { const x = ((i + 0.5) / bars - 0.5) * w; q.tube(...iron, [x, 0.36, z], [x, h - 0.06, z], 0.012, 0.012); }
  }
}
// What clothes come in, by style. A few of one colour hang together, as they do in a shop.
const GARB = { rustic: ['#8c3028', '#3c5a38', '#b08a3a', '#7c6a50', '#d8ccb0', '#4c5a6c'], asian: ['#a83430', '#2c4a6c', '#e8dcc0', '#5c4c6c', '#4c6c5c'], classic: ['#34343c', '#5c483c', '#6c2430', '#24483c', '#e4dcc8', '#6c7480'], mid: ['#c8342c', '#3a9a94', '#f0c848', '#f4f0e4', '#e89cac', '#2c4a7c'], plain: ['#2c3e5c', '#e8e4dc', '#c85c3c', '#5c7c6c', '#44484c', '#d8b060', '#8c9cb4', '#a83c4c'], future: ['#e4ecf4', '#38a8c0', '#3c4858', '#d87830', '#8c9cac'] };
const garb = q => GARB[q.L.style];
function rail(q, m, y, w, z, drop, deep) { // hung sideways, y is the rail
  q.box(...m, 0, y, z, w + 0.08, 0.03, 0.03); const n = Math.round(w / (q.few ? 0.25 : 0.115)), step = w / n; let c, left = 0, h;
  for (let i = 0; i < n; i++) { if (left-- < 1) { c = tone(q, garb(q)); left = 1 + q.r() * 5 | 0; h = drop * (0.72 + q.r() * 0.28); } const tall = h * (0.97 + q.r() * 0.03); q.shape('paint', shade(c, 0.9 + q.r() * 0.2), q.geo.coat, -w / 2 + (i + 0.5) * step, y - tall / 2, z, step * 0.96, tall, deep * (0.92 + q.r() * 0.08)); }
}
function pile(q, x, y, z, s, n) { const c = tone(q, garb(q)), h = 0.05; for (let i = 0; i < n; i++) (i < n - 1 ? (...a) => q.box('paint', ...a) : (...a) => soft(q, ...a))(shade(c, i % 2 ? 0.9 : 1.08), x + (q.r() - 0.5) * 0.015, y + i * h, z, s, h, s); }
function shirt(q, x, y, z) { const c = tone(q, garb(q)); soft(q, c, x, y, z, 0.32, 0.52, 0.09); for (const s of [-1, 1]) q.tube('paint', shade(c, 0.94), [x + s * 0.13, y + 0.46, z], [x + s * 0.2, y + 0.2, z], 0.055, 0.04); q.box('paint', shade(c, 0.6), x, y + 0.47, z, 0.12, 0.055, 0.05); }
const sprig = (q, x, y, z, h) => { for (let i = 0; i < (q.few ? 3 : 7); i++) { const a = i * 2.4, r = i ? 0.55 : 0; q.spike('paint', ['#5c9c44', '#4c8c3c', '#3c7834'][i % 3], [x, y, z], [x + Math.cos(a) * h * r, y + h * (1.1 - r * 0.5), z + Math.sin(a) * h * r], 0.028); } }; // a small pot plant's leaves
const cup = (q, x, y, z) => { const c = tone(q, ['#f4f0e4', ...q.L.cloth]); q.shape('paint', c, q.geo.barrel, x, y + 0.055, z, 0.1, 0.11, 0.1); q.box('paint', c, x + 0.065, y + 0.025, z, 0.04, 0.06, 0.02); };
// A computer of its day, facing whoever sits on the -z side.
function screenOn(q, x, y, z) {
  if (q.L.strip) { q.box('glow', '#5ff0ff', x, y + 0.1, z, 0.7, 0.36, 0.015); q.box('glow', '#1c5c7c', x, y + 0.005, z - 0.3, 0.5, 0.01, 0.16); return; }
  if (MID.includes(q.era)) { q.box('paint', tone(q, ['#4c6c64', '#b8482c', '#d8c8a0']), x, y, z - 0.12, 0.42, 0.15, 0.34); q.box(...INK, x, y + 0.15, z - 0.05, 0.4, 0.05, 0.08); q.box('paint', '#f4f0e0', x, y + 0.15, z - 0.02, 0.28, 0.17, 0.02); return; } // a typewriter
  if (q.era === 'nineties') { q.box('paint', '#d8d0bc', x, y, z + 0.02, 0.46, 0.36, 0.36); q.box('glow', '#4c90a8', x, y + 0.06, z - 0.165, 0.36, 0.24, 0.01); }
  else { q.box(...INK, x, y, z + 0.04, 0.2, 0.02, 0.14); q.box(...INK, x, y, z + 0.05, 0.05, 0.12, 0.03); q.box(...INK, x, y + 0.07, z + 0.02, 0.58, 0.24, 0.03); q.box('glow', '#a8d4e8', x, y + 0.09, z, 0.54, 0.2, 0.008); }
  q.box('paint', q.era === 'nineties' ? '#d0c8b4' : '#34363a', x, y, z - 0.29, 0.42, 0.022, 0.15);
}

// A record in its sleeve, facing s (1: front). plain: only its edge shows.
function sleeve(q, x, y, z, s, plain) {
  const c = tone(q, ['#c4602c', '#7c8434', '#d8a030', '#8c2c2c', '#2c5470', '#e8dcc0', '#3a2c28', '#6c3c5c']); q.box('paint', c, x, y, z, 0.33, 0.33, 0.02); if (plain) return;
  const d = tone(q, ['#f4ead0', '#e0a030', '#c84c2c', '#28242a']), k = q.r(); if (k < 0.5) q.shape('paint', d, q.geo.disc, x, y + 0.17, z + s * 0.012, 0.22, 0.22, 0.006); else for (let i = 0; i < 3; i++) q.box('paint', i % 2 ? c : d, x, y + 0.05 + i * 0.08, z + s * 0.012, 0.33, 0.05, 0.006);
}
// Maple Falls. A single counter section, with enamel and chrome in a diner, stained wood at the hardware store.
function service(q, diner) {
  const { L } = q, tools = q.name === 'Hardware Store', edge = L.cinema ? '#ffbf4f' : tools ? '#774126' : '#c5d6d2';
  q.box(...(tools ? L.wood : ['paint', L.accent]), 0, 0, 0, 2, 0.84, 0.72);
  for (const y of [0.06, 0.73]) q.box('paint', edge, 0, y, 0.37, 2, 0.045, 0.045);
  if (!diner) for (const x of [-0.94, 0.94]) q.box('paint', edge, x, 0.1, 0.37, 0.04, 0.64, 0.04);
  q.box('paint', edge, 0, 0.82, 0, 2, 0.08, 0.88);
  q.box('paint', tools ? '#de9849' : '#fff2d1', 0, 0.90, 0, 2, 0.025, 0.89);
  if (diner) {
    // A malt with whipped cream, a cherry and a straw.
    q.tube('paint', '#f39987', [-0.04, 0.93, 0], [-0.04, 1.17, 0], 0.055, 0.092);
    q.shape('paint', '#ffefd4', q.geo.dome, -0.04, 1.17, 0, 0.19, 0.19, 0.19);
    q.shape('paint', '#cd2722', q.geo.ball, -0.03, 1.26, 0, 0.065, 0.065, 0.065);
    q.tube('paint', '#d4372b', [-0.09, 1.2, 0], [-0.15, 1.37, 0], 0.014, 0.014);
    for (const [x, c] of [[0.58, '#c02a21'], [0.71, '#ffb82e']]) {
      q.shape('paint', c, q.geo.barrel, x, 1.02, -0.04, 0.105, 0.19, 0.105);
      q.shape('paint', c, q.geo.cone, x, 1.17, -0.04, 0.1, 0.12, 0.1);
    }
  } else if (L.cinema) {
    for (const x of [-0.17, 0.11]) {
      q.tube('paint', '#f9eac1', [x, 0.93, 0], [x, 1.16, 0], 0.075, 0.11);
      for (let n = 0; n < 8; n++) {
        const a = Math.cos(n * Math.PI / 4), b = Math.sin(n * Math.PI / 4);
        q.tube('paint', '#c52b22', [x + a * 0.07, 0.93, b * 0.07], [x + a * 0.105, 1.16, b * 0.105], 0.019, 0.028);
        q.shape('paint', n % 2 ? '#ffc442' : '#fff2b6', q.geo.ball, x + a * 0.06, 1.17, b * 0.06, 0.085, 0.09, 0.085);
      }
      q.shape('paint', '#ffe298', q.geo.ball, x, 1.21, 0, 0.13, 0.1, 0.13);
    }
  } else if (q.first) {
    q.box('paint', '#214f47', -0.54, 0.93, 0, 0.47, 0.1, 0.4);
    q.shape('paint', '#448e79', q.geo.soft, -0.54, 1.12, 0.055, 0.43, 0.26, 0.29);
    q.box(...L.dark, -0.54, 1.17, 0.2, 0.28, 0.095, 0.035);
    for (let i = 0; i < 4; i++) q.box('paint', '#fff4bf', -0.63 + i * 0.06, 1.19, 0.222, 0.036, 0.055, 0.01);
  } else if (tools) {
    for (const [x, tint] of [[0.45, '#be3928'], [0.69, '#248788']]) q.good('paint', x, 0.93, 0, { tint });
    q.good('hammer', 0, 0.96, 0, flat);
  } else row(q, wares(q), 0.93, 0.86, 0);
}

// Preview only. Games put their own cast at these same keeper spots.
function keeper(q) {
  const diner = q.level.kind === 'restaurant', face = '#ffba86', ink = '#321d1c', ivory = '#fff3d9';
  const hair = diner ? '#bb5922' : '#44271c', coat = diner ? '#dc4938' : q.L.accent;
  const oval = (c, x, y, z, w, h, d) => q.shape('paint', c, q.geo.oval, x, y, z, w, h, d);
  for (const s of [-1, 1]) {
    q.tube('paint', '#25384a', [s * 0.1, 0.09, 0], [s * 0.09, 0.55, 0], 0.075, 0.09);
    oval(ink, s * 0.1, 0.07, 0.045, 0.18, 0.14, 0.27);
    q.tube('paint', coat, [s * 0.16, 0.91, 0], [s * 0.26, 0.71, 0.09], 0.09, 0.07);
    q.tube('paint', face, [s * 0.26, 0.71, 0.09], [s * 0.24, 0.89, 0.34], 0.065, 0.05);
    oval(face, s * 0.24, 0.9, 0.37, 0.15, 0.13, 0.15);
    oval(face, s * 0.32, 1.29, 0, 0.13, 0.17, 0.1);
  }
  q.tube('paint', coat, [0, 0.45, 0], [0, 0.98, 0], 0.21, 0.18);
  q.box('paint', ivory, 0, 0.47, 0.17, 0.23, 0.44, 0.055);
  for (const s of [-1, 1]) oval('#ad2620', 0.05 * s, 0.96, 0.19, 0.12, 0.09, 0.07);
  oval(hair, 0, 1.42, -0.08, 0.72, 0.73, 0.6);
  oval(face, 0, 1.34, 0.035, 0.68, 0.67, 0.61);
  for (const s of [-1, 1]) {
    oval(ivory, s * 0.127, 1.35, 0.307, 0.156, 0.196, 0.07);
    oval(ink, s * 0.116, 1.34, 0.337, 0.091, 0.145, 0.045);
    oval(ivory, s * 0.116 - 0.014, 1.38, 0.358, 0.03, 0.032, 0.014);
    oval(hair, s * 0.136, 1.485, 0.28, 0.139, 0.032, 0.034);
    oval('#f58265', s * 0.194, 1.232, 0.262, 0.083, 0.041, 0.008);
    q.tube('paint', ink, [0, 1.142, 0.287], [s * 0.097, 1.18, 0.289], 0.015, 0.009);
  }
  oval('#f9a26c', 0, 1.257, 0.346, 0.097, 0.08, 0.077);
  if (diner) {
    for (const [x, y] of [[-0.29, 1.53], [-0.18, 1.62], [0, 1.69], [0.18, 1.655], [0.29, 1.53]]) oval(hair, x, y, 0.14, 0.24, 0.24, 0.29);
    oval(hair, -0.23, 1.71, -0.16, 0.39, 0.37, 0.37);
    q.shape('paint', ivory, q.geo.soft, 0, 1.79, 0.01, 0.52, 0.14, 0.36);
    q.box('paint', coat, 0, 1.785, 0.19, 0.43, 0.028, 0.012);
  } else {
    oval(coat, 0, 1.64, 0, 0.78, 0.32, 0.75);
    oval(coat, 0, 1.555, 0.27, 0.63, 0.066, 0.42);
    oval('#ffd075', 0, 1.67, 0.365, 0.115, 0.115, 0.035);
  }
}

const DRAW = {
  aisleline(q) {
    q.box('paint', q.L.lineColour || '#efbb48', 0, 0.004, 0, 0.105, 0.006, 0.99);
    q.box('paint', q.L.lineColour || '#efbb48', 0, 0.004, -0.25, 0.26, 0.006, 0.055);
  },
  fieldcase(q) {
    const shell = tone(q, ['#6b7546', '#857855', '#474f37']);
    for (let i = 0; i < (q.r() < 0.5 ? 2 : 3); i++) {
      const y = i * 0.37;
      q.shape('paint', shell, q.geo.soft, 0, y + 0.18, 0, 0.91, 0.36, 0.72);
      q.box(...INK, 0, y + 0.25, 0, 0.92, 0.028, 0.73);
      for (const x of [-0.32, 0.32]) q.box(...q.L.metal, x, y + 0.16, 0.37, 0.07, 0.15, 0.03);
      q.panel('stencil', 'US-07', 0, y + 0.075, 0.365, 0.36, 0.12);
    }
  },
  kitrack(q) {
    const rail = ['paint', '#343d36'];
    for (const x of [-0.93, 0.93]) for (const z of [-0.34, 0.34]) q.box(...rail, x, 0, z, 0.069, 1.97, 0.075);
    for (const y of [0.11, 0.66, 1.21, 1.86]) q.box(...rail, 0, y, 0, 1.93, 0.07, 0.73);
    q.box('paint', '#dfa339', 0, 1.87, 0.368, 1.82, 0.049, 0.02);
    for (const x of [-0.59, 0, 0.59]) {
      const c = tone(q, ['#777e4c', '#ae9260', '#555937', '#505b4e']);
      for (const y of [0.18, 0.73]) {
        q.shape('paint', c, q.geo.soft, x, y + 0.2, 0, 0.55, 0.4, 0.62);
        q.box(...rail, x, y + 0.28, 0, 0.55, 0.035, 0.62);
        for (const s of [-1, 1]) {
          q.box('paint', '#e5d7ac', x, y + 0.105, s * 0.313, 0.22, 0.075, 0.012);
          if (!q.few) q.box(...rail, x + s * 0.18, y, 0, 0.04, 0.408, 0.63);
        }
      }
      q.shape('paint', c, q.geo.dome, x, 1.37, 0, 0.51, 0.59, 0.52);
      q.shape(...rail, q.geo.barrel, x, 1.34, 0, 0.54, 0.085, 0.54);
    }
  },
  opsdisplay(q) {
    q.box(...INK, 0, 0, -0.21, 4.94, 2.76, 0.48);
    q.panel('ops', q.name, 0, 0.55, 0.04, 4.72, 2.1);
    for (const x of [-1.85, -0.62, 0.62, 1.85]) {
      q.box(...q.L.metal, x, 0.09, 0.04, 1.15, 0.35, 0.04);
      for (let i = 0; i < 4; i++) q.box(...INK, x, 0.15 + i * 0.059, 0.07, 0.71, 0.028, 0.02);
      q.box('glow', '#78fadb', x - 0.45, 0.3, 0.075, 0.06, 0.04, 0.02);
    }
  },
  maptable(q) {
    q.box(...INK, 0, 0, 0, 2.24, 0.84, 1.2);
    q.box(...q.L.metal, 0, 0.74, 0, 2.93, 0.2, 1.92);
    q.box(...INK, 0, 0.94, 0, 2.9, 0.07, 1.89);
    q.panel('chart', 'sector', 0, 1.016, 0, 2.64, 1.65, true);
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++)
      q.box('glow', i < 2 ? '#ec994d' : '#79fbe1', s * 1.385, 1.01, i * 0.105 - 0.37, 0.05, 0.015, 0.066);
  },
  silo(q) {
    // The tip projects out of a dark circular well, with a service gantry behind it.
    const steel = ['paint', '#56616a'], yellow = ['paint', '#f2ad31'], white = ['paint', '#e9e6db'];
    q.box(...steel, 0, 0, 0, 4.95, 0.16, 4.95);
    for (const [d, y, colour] of [[4.9, 0.17, '#292e34'], [4.55, 0.2, '#eca529'], [4.26, 0.23, '#111822']])
      q.shape('paint', colour, q.geo.barrel, 0, y, 0, d, 0.06, d);
    for (const [y, h, c] of [[0.25, 3.77, white], [0.29, 0.42, steel], [1.04, 0.24, INK], [3.08, 0.24, yellow], [3.86, 0.22, INK]])
      q.shape(...c, q.geo.barrel, 0, y + h / 2, 0, c === white ? 1.66 : 1.7, h, c === white ? 1.66 : 1.7);
    q.tube(...white, [0, 4.08, 0], [0, 4.7, 0], 0.83, 0.66);
    q.tube('paint', '#c6412c', [0, 4.7, 0], [0, 5.98, 0], 0.66, 0.04);
    q.panel('stencil', 'V-07', 0, 2.13, 0.84, 0.52, 0.19);
    for (const s of [-1, 1]) {
      q.box(...steel, s * 1.48, 0.16, -1.55, 0.24, 5.28, 0.24);
      for (const y of [1, 2.5, 4]) q.tube(...steel, [-s * 1.48, y, -1.55], [s * 1.48, y + 1.44, -1.55], 0.062, 0.062);
      q.box('glow', '#ff4018', s * 1.48, 5.45, -1.55, 0.16, 0.18, 0.16);
      for (const i of [-1, 0, 1]) q.box(...yellow, s * 2.39, 0.16, i * 2.38, 0.07, 0.96, 0.07);
      q.box(...yellow, 0, 0.16, s * 2.38, 0.07, 0.96, 0.07);
      for (const y of [0.64, 1.09]) {
        q.box(...yellow, s * 2.39, y, 0, 0.06, 0.065, 4.8);
        q.box(...yellow, 0, y, s * 2.38, 4.8, 0.065, 0.06);
      }
    }
    for (const y of [1, 2.5, 4, 5.31]) q.box(...steel, 0, y, -1.55, 3.24, 0.12, 0.82);
  },
  hospitalbed(q) {
    const enamel = ['paint', '#eef5f3'], teal = ['paint', '#277f85'];
    q.box(...q.L.metal, 0, 0.43, 0, 0.9, 0.12, 1.88);
    q.shape(...enamel, q.geo.soft, 0, 0.66, 0, 0.88, 0.23, 1.84);
    q.shape(...teal, q.geo.soft, 0, 0.77, 0.27, 0.89, 0.09, 1.26);
    q.shape(...enamel, q.geo.soft, 0, 0.84, -0.65, 0.68, 0.15, 0.4);
    for (const s of [-1, 1]) {
      q.box(...enamel, 0, 0.44, s * 0.94, 0.94, 0.55, 0.067);
      q.box(...teal, 0, 0.85, s * 0.98, 0.54, 0.07, 0.018);
      for (const z of [-0.73, 0.73]) {
        q.box(...q.L.metal, s * 0.36, 0.12, z, 0.067, 0.32, 0.067);
        q.shape(...INK, q.geo.wheel, s * 0.36, 0.1, z, 0.19, 0.19, 0.09);
      }
      for (const z of [-0.48, 0.42]) q.box(...enamel, 0.452 * s, 0.53, z, 0.04, 0.44, 0.04);
      q.box(...enamel, s * 0.452, 0.96, -0.03, 0.05, 0.055, 0.96);
    }
  },
  medcart(q) {
    q.box(...INK, 0, 0, 0, 0.58, 0.16, 0.42);
    q.box('paint', '#f1f3ed', 0, 0.16, 0, 0.73, 0.67, 0.56);
    for (let i = 0; i < 3; i++) {
      q.box('paint', '#267d83', 0, 0.22 + i * 0.19, 0.29, 0.63, 0.16, 0.04);
      q.box(...q.L.metal, 0, 0.32 + i * 0.19, 0.326, 0.36, 0.036, 0.045);
    }
    q.box(...INK, 0, 0.83, -0.08, 0.1, 0.23, 0.09);
    q.box(...INK, 0, 0.93, -0.08, 0.68, 0.48, 0.14);
    q.panel('monitor', 'pulse', 0, 0.975, 0, 0.61, 0.38);
  },
  dishes(q) {
    q.box('paint', '#306363', 0, 0.87, -0.469, 1, 1.34, 0.05);
    for (let i = 0; i < 4; i++) {
      const y = 0.9 + i * 0.32;
      q.box('paint', '#fbda93', 0, y, -0.35, 1, 0.045, 0.28);
      if (i === 1) for (const x of [-0.32, 0, 0.32]) {
        for (let n = 0; n < 4; n++) q.shape('paint', '#fff4d8', q.geo.barrel, x, y + 0.07 + n * 0.043, -0.32, 0.265, 0.035, 0.265);
      } else row(q, i === 2 ? [['mug', ['#ffeac6', '#e86845']]] : TINNED, y + 0.045, 0.93, -0.32, 0.26, 0.24);
    }
    q.box('paint', '#ac3323', 0, 2.18, -0.34, 1, 0.08, 0.32);
  },
  velvetrope(q) {
    for (const x of [-0.86, 0.86]) {
      q.shape('paint', '#f6b339', q.geo.barrel, x, 0.04, 0, 0.32, 0.08, 0.32);
      q.shape('paint', '#e6a231', q.geo.barrel, x, 0.44, 0, 0.068, 0.8, 0.068);
      q.shape('paint', '#ffbc45', q.geo.ball, x, 0.88, 0, 0.18, 0.18, 0.18);
    }
    const at = n => [n * 0.215, 0.5 + n * n * 0.016, 0];
    for (let n = -4; n < 4; n++) q.tube('paint', '#a5182a', at(n), at(n + 1), 0.05, 0.05);
  },
  moviescreen(q) {
    q.box(...INK, 0, 0.29, -0.29, 4.42, 2.22, 0.23);
    q.panel('screen', true, 0, 0.36, -0.16, 4.2, 2.1);
    for (const side of [-1, 1]) for (let i = 0; i < 4; i++)
      q.shape('paint', i % 2 ? '#871a2c' : '#c73236', q.geo.barrel, side * (2.13 + 0.1 * i), 1.3, -0.1, 0.16, 2.6, 0.32);
    q.box('paint', '#eba538', 0, 0.18, -0.18, 5, 0.1, 0.49);
    q.box(...INK, 0, 0, -0.17, 5, 0.18, 0.48);
  },
  cinemaseat(q) {
    q.box(...INK, 0, 0, 0, 0.57, 0.36, 0.46);
    q.shape('paint', '#bf2631', q.geo.soft, 0, 0.42, 0.04, 0.75, 0.21, 0.62);
    q.shape('paint', '#9c1422', q.geo.soft, 0, 0.69, -0.31, 0.84, 0.87, 0.18);
    for (const x of [-0.4, 0.4]) q.box(...q.L.dark, x, 0.4, 0, 0.09, 0.2, 0.65);
  },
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
  stool(q) {
    const { L } = q;
    if (L.accent) {
      for (const [y, w, h, c] of [[0.035, 0.49, 0.07, '#56626c'], [0.085, 0.36, 0.04, '#e4eeeb'], [0.32, 0.115, 0.48, '#b3cbcf'], [0.55, 0.53, 0.105, '#c3d8d6'], [0.65, 0.51, 0.13, L.cloth[0]]])
        q.shape('paint', c, q.geo.barrel, 0, y, 0, w, h, w);
      q.shape(...L.metal, q.geo.hoop, 0, 0.23, 0, 0.42, 0.42, 0.42);
      return;
    }
    const metal = ['mid', 'plain', 'future'].includes(L.style); q.shape(...(metal ? ['paint', L.cloth[0]] : L.wood), q.geo.barrel, 0, 0.58, 0, 0.4, 0.08, 0.4); if (metal) { q.shape(...L.metal, q.geo.barrel, 0, 0.28, 0, 0.07, 0.56, 0.07); q.shape(...L.metal, q.geo.barrel, 0, 0.02, 0, 0.36, 0.04, 0.36); } else legs(q, L.dark, 0.32, 0.32, 0.55, 0.05); },
  bench(q) { const { L } = q; q.box(...L.wood, 0, 0.34, 0, 1.8, 0.06, 0.36); for (const x of [-0.75, 0.75]) q.box(...L.dark, x, 0, 0, 0.08, 0.34, 0.32); },
  booth(q) { const { L } = q, c = L.cloth[0]; q.box(...L.dark, 0, 0, 0, 1.9, 0.2, 0.6); q.box('paint', c, 0, 0.2, 0.06, 1.88, 0.18, 0.62); q.box('paint', c, 0, 0.38, -0.32, 1.88, 0.62, 0.18); for (const x of [-0.6, 0, 0.6]) q.box('paint', '#f4ece0', x, 0.4, -0.22, 0.05, 0.56, 0.02); q.box(...L.metal, 0, 1, -0.32, 1.92, 0.04, 0.2); },
  sofa(q) { const { L } = q, c = tone(q, L.cloth); q.box('paint', c, 0, 0.08, 0.02, 1.86, 0.28, 0.76); q.box('paint', c, 0, 0.36, -0.29, 1.86, 0.38, 0.2); for (const x of [-0.86, 0.86]) q.box(...(L.style === 'classic' || L.style === 'rustic' ? L.dark : ['paint', c]), x, 0.08, 0.02, 0.16, 0.48, 0.78); for (const x of [-0.39, 0.39]) q.box('paint', shade(c, 1.18), x, 0.36, 0.08, 0.74, 0.09, 0.6); },
  armchair(q) { const { L } = q, c = tone(q, L.cloth); q.box('paint', c, 0, 0.08, 0.02, 0.8, 0.28, 0.74); q.box('paint', c, 0, 0.36, -0.28, 0.8, 0.5, 0.18); for (const x of [-0.36, 0.36]) q.box('paint', c, x, 0.36, 0.04, 0.12, 0.2, 0.68); q.box('paint', shade(c, 1.18), 0, 0.36, 0.08, 0.58, 0.08, 0.56); },
  cushion(q) { q.box('paint', tone(q, q.L.cloth), 0, 0, 0, 0.56, 0.09, 0.56); },

  // Other makes of seat, bed, desk and rack. Each fills the squares of the plain one it stands in for (MAKES in interior.js)
  couch(q) { // deep and soft; buttoned leather in older places
    const { L } = q, old = L.style === 'classic' || L.style === 'rustic', c = tone(q, old ? HIDE : L.cloth), hi = shade(c, 1.16);
    if (L.style === 'mid') for (const x of [-0.82, 0.82]) for (const z of [-0.32, 0.34]) q.tube(...L.wood, [x * 1.05, 0, z * 1.1], [x, 0.16, z], 0.02, 0.035); else for (const x of [-0.84, 0.84]) for (const z of [-0.32, 0.34]) q.box(...L.dark, x, 0, z, 0.1, 0.12, 0.1);
    q.box('paint', shade(c, 0.82), 0, 0.12, 0.02, 1.86, 0.16, 0.8); soft(q, c, 0, 0.26, -0.34, 1.8, old ? 0.44 : 0.52, 0.2); if (L.strip) q.box('glow', L.strip, 0, 0.09, 0.02, 1.8, 0.03, 0.76);
    for (const s of [-1, 1]) { q.box('paint', c, s * 0.86, 0.14, 0.02, 0.18, old ? 0.36 : 0.28, 0.8); if (old && !q.few) q.shape('paint', hi, q.geo.disc, s * 0.87, 0.52, 0.02, 0.24, 0.24, 0.84); else soft(q, c, s * 0.86, 0.4, 0.02, 0.22, 0.17, 0.82); }
    for (const x of [-0.51, 0, 0.51]) { soft(q, hi, x, 0.26, 0.09, 0.51, 0.18, 0.66); if (!old) soft(q, hi, x, 0.42, -0.2, 0.5, 0.36, 0.17); else if (!q.few) for (const y of [0.5, 0.62]) for (const a of [-0.13, 0.13]) q.box('paint', shade(c, 0.6), x + a, y, -0.236, 0.03, 0.03, 0.012); }
    if (old && !q.few) q.tube('paint', hi, [-0.9, 0.7, -0.34], [0.9, 0.7, -0.34], 0.12, 0.12);
    const d = tone(q, L.cloth.filter(v => v !== c)); for (const s of q.r() < 0.6 ? [-1, 1] : [1]) soft(q, d, s * 0.6, 0.44, -0.06, 0.32, 0.28, 0.14);
  },
  recliner(q) { // tipped back, its footrest out
    const { L } = q, c = tone(q, [...L.cloth, ...HIDE.slice(0, 2)]), hi = shade(c, 1.15);
    q.box(...L.dark, 0, 0, -0.04, 0.6, 0.1, 0.6); q.box('paint', shade(c, 0.85), 0, 0.1, -0.02, 0.66, 0.18, 0.7); soft(q, hi, 0, 0.24, 0.02, 0.54, 0.18, 0.62);
    soft(q, c, 0, 0.3, -0.34, 0.7, 0.4, 0.24); soft(q, hi, 0, 0.64, -0.4, 0.68, 0.34, 0.24); soft(q, shade(c, 1.24), 0, 0.84, -0.33, 0.5, 0.17, 0.16);
    for (const s of [-1, 1]) { q.box('paint', c, s * 0.37, 0.1, -0.03, 0.17, 0.32, 0.72); soft(q, hi, s * 0.37, 0.4, -0.03, 0.21, 0.13, 0.76); }
    soft(q, hi, 0, 0.2, 0.46, 0.54, 0.13, 0.24); q.tube(...L.metal, [0.47, 0.24, 0.12], [0.49, 0.4, 0.22], 0.018, 0.024); if (L.strip) q.box('glow', L.strip, 0, 0.1, 0.335, 0.6, 0.02, 0.01);
  },
  wingchair(q) {
    const { L } = q, c = tone(q, L.cloth), hi = shade(c, 1.15), leg = L.style === 'plain' || L.style === 'mid' ? L.wood : L.dark;
    for (const x of [-0.3, 0.3]) for (const z of [-0.28, 0.32]) q.tube(...leg, [x * 1.1, 0, z * 1.1], [x, 0.18, z], 0.02, 0.036);
    q.box('paint', shade(c, 0.85), 0, 0.16, 0.02, 0.72, 0.13, 0.7); soft(q, hi, 0, 0.27, 0.06, 0.54, 0.16, 0.62); soft(q, c, 0, 0.28, -0.33, 0.74, 0.88, 0.18); soft(q, hi, 0, 0.42, -0.23, 0.5, 0.6, 0.1);
    for (const s of [-1, 1]) { q.box('paint', c, s * 0.34, 0.26, 0.02, 0.1, 0.22, 0.62); soft(q, hi, s * 0.35, 0.46, 0.04, 0.17, 0.12, 0.66); soft(q, c, s * 0.36, 0.56, -0.2, 0.1, 0.54, 0.3); }
    soft(q, tone(q, L.cloth.filter(v => v !== c)), 0.02, 0.42, -0.1, 0.34, 0.26, 0.13);
  },
  canopybed(q) { // four posts and tied-back curtains. No roof, or it would hide the bed from above
    const { L } = q, c = tone(q, L.cloth), H = 1.76; made(q, 1.6, c, 0.28); q.box(...L.dark, 0, 0.1, 0, 1.72, 0.22, 1.86); q.box(...L.wood, 0, 0.3, -0.9, 1.6, 0.76, 0.07); q.box(...L.dark, 0, 1.04, -0.9, 1.68, 0.09, 0.1);
    for (const x of [-0.85, 0.85]) for (const z of [-0.9, 0.9]) { q.box(...L.dark, x, 0, z, 0.12, 0.42, 0.12); q.tube(...L.dark, [x, 0.4, z], [x, H, z], 0.045, 0.034); if (!q.few) q.shape(...L.wood, q.geo.ball, x, H + 0.05, z, 0.11, 0.13, 0.11); q.tube('paint', c, [x * 0.97, 0.5, z * 0.95], [x * 0.97, 1, z * 0.95], 0.1, 0.05); q.tube('paint', shade(c, 1.12), [x * 0.97, 1, z * 0.95], [x * 0.97, H - 0.03, z * 0.95], 0.05, 0.1); }
    for (const s of [-1, 1]) { q.box(...L.dark, 0, H - 0.05, s * 0.9, 1.7, 0.06, 0.06); q.box(...L.dark, s * 0.85, H - 0.05, 0, 0.06, 0.06, 1.8); }
  },
  platformbed(q) { // low and wide, with a padded headboard
    const { L } = q, c = tone(q, L.cloth); q.box(...L.dark, 0, 0, 0, 1.6, 0.1, 1.7); q.box(...L.wood, 0, 0.1, 0, 1.94, 0.09, 1.9); if (L.strip) q.box('glow', L.strip, 0, 0.07, 0, 1.8, 0.02, 1.8);
    for (const x of [-0.65, 0, 0.65]) soft(q, shade(c, 0.8), x, 0.16, -0.92, 0.64, 0.74, 0.14); made(q, 1.62, c, 0.18);
  },
  ironbed(q) { barred(q, 0.78); }, brassbed(q) { barred(q, 1.6); },
  nightstand(q) { // and its lamp, which gives light (LIGHTS in view.js)
    const { L } = q, m = L.style === 'future' ? L.stone : L.wood; q.box(...m, 0, 0.08, -0.16, 0.56, 0.4, 0.46); q.box(...L.dark, 0, 0.48, -0.16, 0.62, 0.035, 0.52); for (const x of [-0.23, 0.23]) for (const z of [-0.34, 0.02]) q.box(...L.dark, x, 0, z, 0.05, 0.1, 0.05);
    for (const y of [0.12, 0.3]) { q.box(...L.dark, 0, y, 0.073, 0.48, 0.155, 0.008); q.box(...m, 0, y + 0.01, 0.08, 0.46, 0.135, 0.012); q.box(...L.metal, 0, y + 0.07, 0.095, 0.12, 0.02, 0.02); }
    const x = q.r() < 0.5 ? -0.11 : 0.11; if (L.strip) { q.shape('glow', q.glow, q.geo.ball, x, 0.65, -0.2, 0.24, 0.24, 0.24); } else { q.shape('paint', tone(q, ['#d8d0c0', ...L.cloth]), q.geo.ball, x, 0.6, -0.2, 0.17, 0.2, 0.17); q.box(...L.metal, x, 0.68, -0.2, 0.025, 0.08, 0.025); q.tube('glow', '#ffe6b8', [x, 0.74, -0.2], [x, 0.96, -0.2], 0.16, 0.1); }
    if (q.r() < 0.7) { q.box('paint', tone(q, SPINES), -x * 1.1, 0.515, -0.1, 0.17, 0.035, 0.23); q.box('paint', tone(q, SPINES), -x * 1.05, 0.55, -0.1, 0.15, 0.03, 0.2); } else cup(q, -x, 0.515, -0.08);
  },
  dresser(q) { // drawers under a mirror; a television in a hotel that has them
    const { L } = q, m = L.style === 'future' ? L.stone : L.wood, tv = q.level.kind === 'hotel' && ['modern', 'nineties', 'fifties', 'seventies', 'future'].includes(q.era); q.box(...m, 0, 0.06, -0.12, 1.78, 0.6, 0.6); q.box(...L.dark, 0, 0.66, -0.12, 1.86, 0.045, 0.66); q.box(...L.dark, 0, 0, -0.14, 1.66, 0.08, 0.5);
    for (const x of [-0.44, 0.44]) for (const y of [0.1, 0.285, 0.47]) { q.box(...L.dark, x, y, 0.182, 0.84, 0.17, 0.008); q.box(...m, x, y + 0.008, 0.19, 0.81, 0.15, 0.014); for (const a of [-0.2, 0.2]) q.box(...L.metal, x + a, y + 0.075, 0.205, 0.08, 0.022, 0.022); }
    if (tv && q.era !== 'modern' && q.era !== 'future') { q.box('paint', MID.includes(q.era) ? '#7c4c34' : '#34363a', -0.3, 0.705, -0.16, 0.6, 0.48, 0.44); q.box('glow', '#6c94a8', -0.34, 0.775, 0.063, 0.42, 0.33, 0.01); q.box(...L.metal, -0.06, 0.78, 0.065, 0.06, 0.28, 0.01); }
    else if (tv) { q.box(...INK, -0.2, 0.705, -0.2, 0.3, 0.05, 0.16); q.box(...INK, -0.2, 0.76, -0.22, 1.06, 0.6, 0.04); q.box('glow', '#7cacd0', -0.2, 0.785, -0.195, 1, 0.55, 0.008); }
    else { q.box(...L.dark, 0, 0.7, -0.38, 0.96, 0.72, 0.05); q.box('glass', '#c8dce4', 0, 0.75, -0.352, 0.86, 0.62, 0.008); }
    const y = 0.705; q.tube('paint', tone(q, L.cloth), [0.62, y, -0.16], [0.62, y + 0.2, -0.16], 0.05, 0.08); sprig(q, 0.62, y + 0.19, -0.16, 0.24);
    q.box('paint', tone(q, SPINES), 0.3, y, 0.02, 0.24, 0.09, 0.17); q.good('bottle', -0.76, y, 0, { tint: tone(q, GLASSY), size: 0.7 });
  },
  cubicle(q) { // you sit on the -z side, screened in cloth on the other three
    const { L } = q, cloth = L.strip ? ['paint', '#c8d4e0'] : ['paint', tone(q, ['#7c8ca0', '#8c9488', '#9c8c80'])], h = 1.16, y = 0.61;
    q.box(...cloth, 0, 0.06, 0.45, 1.94, h - 0.08, 0.06); q.box(...L.metal, 0, h - 0.02, 0.45, 1.98, 0.04, 0.08); for (const s of [-1, 1]) { q.box(...cloth, s * 0.96, 0.06, 0.03, 0.06, h - 0.08, 0.82); q.box(...L.metal, s * 0.96, h - 0.02, 0.03, 0.08, 0.04, 0.86); q.box(...L.metal, s * 0.96, 0, -0.4, 0.08, h, 0.05); }
    q.box(...L.wood, 0, 0.56, 0.05, 1.86, 0.05, 0.74); q.box(...L.metal, 0.66, 0, 0.08, 0.42, 0.55, 0.6); for (let i = 0; i < 3; i++) q.box(...INK, 0.66, 0.14 + i * 0.17, -0.225, 0.2, 0.025, 0.02);
    q.box(...L.metal, 0, 0.94, 0.3, 1.84, 0.03, 0.24); books(q, 0.97, -0.86, -0.3, 0.3, -0.18); for (let i = 0; i < 3; i++) q.box('paint', tone(q, ['#c8b898', '#5c7c9c', '#9c5c4c']), 0.1 + i * 0.28, 0.97, 0.3, 0.24, 0.15, 0.2); // a shelf of binders and boxes
    screenOn(q, -0.12, y, 0.14); q.box('paint', '#f4f0e4', -0.62, y, 0, 0.24, 0.04, 0.3); cup(q, 0.42, y, 0.02);
    for (const s of [-1, 1]) for (let i = 0; i < (q.few ? 1 : 4); i++) q.box('paint', tone(q, ['#f8e070', '#f4f0e4', '#f0a0a8', '#a0d0e8']), s * 0.923, 0.66 + q.r() * 0.16, -0.24 + i * 0.13, 0.008, 0.1, 0.1); // notes
  },
  standdesk(q) { // on lifting legs; some have been left up
    const { L } = q, up = q.r() < 0.3, y = up ? 0.88 : 0.6, m = L.strip ? L.stone : L.wood; for (const s of [-1, 1]) { q.box(...L.metal, s * 0.68, 0, 0, 0.1, 0.04, 0.76); q.box(...L.metal, s * 0.68, 0.04, 0, 0.1, y * 0.6, 0.1); q.box('paint', '#e4e6e8', s * 0.68, y * 0.55, 0, 0.07, y * 0.45, 0.07); }
    q.box(...L.metal, 0, y - 0.09, 0, 1.4, 0.05, 0.06); q.box(...m, 0, y - 0.04, 0, 1.84, 0.045, 0.8); q.box(...INK, 0.8, y - 0.06, -0.38, 0.12, 0.02, 0.04);
    q.box(...INK, 0, y, 0.26, 0.2, 0.02, 0.16); q.box(...INK, 0, y, 0.28, 0.04, 0.3, 0.04); for (const s of [-1, 1]) { q.box(...INK, s * 0.31, y + 0.13, 0.22, 0.58, 0.34, 0.03); q.box('glow', L.strip ? '#5ff0ff' : s > 0 ? '#88b8d8' : '#dce8ec', s * 0.31, y + 0.15, 0.2, 0.54, 0.3, 0.008); }
    q.box('paint', '#d8dce0', -0.02, y, -0.14, 0.42, 0.018, 0.14); q.box('paint', '#d8dce0', 0.28, y, -0.13, 0.07, 0.025, 0.1); cup(q, -0.42, y, -0.1); q.box('paint', tone(q, SPINES), 0.64, y, -0.1, 0.2, 0.025, 0.28);
    if (!q.few) { q.shape('paint', '#e8e4dc', q.geo.barrel, -0.74, y + 0.06, 0.1, 0.14, 0.12, 0.14); sprig(q, -0.74, y + 0.11, 0.1, 0.18); }
  },
  execdesk(q) { // panelled to the floor, for whoever runs the place
    const { L } = q, new_ = L.style === 'plain' || L.style === 'future', y = 0.66; q.box(...(new_ ? L.dark : L.wood), 0, 0.59, 0, 1.96, 0.07, 0.9); q.box(...L.dark, 0, 0, 0.3, 1.8, 0.59, 0.08);
    for (const s of [-1, 1]) { q.box(...(new_ ? L.dark : L.wood), s * 0.7, 0, 0, 0.44, 0.59, 0.74); for (const h of [0.08, 0.32]) { q.box(...L.dark, s * 0.7, h, -0.375, 0.36, 0.2, 0.01); q.box(...L.metal, s * 0.7, h + 0.1, -0.39, 0.12, 0.025, 0.02); } }
    for (const x of [-0.6, 0, 0.6]) { q.box(...L.dark, x, 0.08, 0.375, 0.54, 0.44, 0.012); q.box(...L.wood, x, 0.12, 0.385, 0.46, 0.36, 0.016); }
    if (L.strip) q.box('glow', L.strip, 0, 0.565, 0.4, 1.84, 0.02, 0.02); q.box('paint', new_ ? '#24262a' : '#24483c', 0, y, -0.18, 0.72, 0.008, 0.42); q.box('paint', '#f4f0e4', -0.04, y + 0.008, -0.18, 0.26, 0.012, 0.32); q.box(...L.metal, 0, y, 0.3, 0.4, 0.07, 0.03);
    if (new_ || q.era === 'nineties') { q.box('paint', '#c4c8cc', 0.34, y, -0.05, 0.36, 0.02, 0.26); q.box('paint', '#c4c8cc', 0.34, y + 0.02, 0.08, 0.36, 0.25, 0.02); q.box('glow', '#88b8d8', 0.34, y + 0.035, 0.066, 0.33, 0.21, 0.008); }
    else { q.box('paint', '#2c2c30', 0.52, y, 0.06, 0.22, 0.09, 0.2); if (['fifties', 'seventies', 'victorian'].includes(q.era)) q.tube('paint', '#2c2c30', [0.4, y + 0.13, 0.06], [0.64, y + 0.13, 0.06], 0.035, 0.035); }
    q.shape('paint', '#c8a040', q.geo.barrel, -0.64, y + 0.015, 0.06, 0.18, 0.03, 0.14); q.box('paint', '#c8a040', -0.64, y + 0.02, 0.06, 0.025, 0.24, 0.025); if (L.fitting !== 'candles') q.tube('glow', '#58b080', [-0.78, y + 0.27, 0.04], [-0.5, y + 0.27, 0.04], 0.06, 0.06); // a banker's lamp
    books(q, y, -0.9, -0.76, -0.18, -0.2);
  },
  serverrack(q) { // lit up at the front, wired up at the back. In the 1950s, a tape drive
    const { L } = q, w = 0.9, H = 1.84;
    if (MID.includes(q.era)) { q.box('paint', '#c8d0cc', 0, 0, 0, w, 1.74, 0.84); q.box('paint', '#5c7068', 0, 0.86, 0.425, 0.78, 0.8, 0.01); for (const s of [-1, 1]) { q.shape('paint', '#34302c', q.geo.wheel, s * 0.19, 1.4, 0.45, 0.34, 0.34, 0.03); q.shape('paint', '#e8ecec', q.geo.wheel, s * 0.19, 1.4, 0.47, 0.13, 0.13, 0.02); } for (let i = 0; i < 10; i++) q.box('glow', tone(q, ['#ffb84c', '#ff6a3c', '#5cd88c', '#4c4438']), -0.31 + (i % 5) * 0.155, 1.02 + (i / 5 | 0) * 0.09, 0.435, 0.05, 0.04, 0.012); q.box(...L.metal, 0, 0.12, 0.43, 0.74, 0.6, 0.02); q.box('paint', '#34302c', 0, 1.74, 0, w, 0.04, 0.84); return; }
    q.box(...INK, 0, 0, 0, w, H, 0.84); for (const s of [-1, 1]) q.box('paint', '#3c4048', s * 0.42, 0.04, 0.425, 0.05, H - 0.08, 0.05); q.box('paint', '#3c4048', 0, H - 0.05, 0.425, w, 0.05, 0.05);
    for (let y = 0.1; y < H - 0.16;) { // boxes of one, two or three units
      const n = q.few ? 3 : 1 + Math.floor(q.r() * 3), h = Math.min(n * 0.085, H - 0.1 - y), c = tone(q, ['#54585f', '#6c7078', '#40444c', '#8c9098']); q.box('paint', c, 0, y, 0.43, 0.76, h - 0.015, 0.03);
      if (q.r() < 0.85) { const lamp = tone(q, ['#4cf08c', '#4cf08c', '#5cb8ff', '#ffb84c']); if (!q.few) q.box('paint', '#1c1e22', -0.1, y + 0.015, 0.446, 0.42, h - 0.045, 0.006); q.box('glow', lamp, 0.3, y + h * 0.35, 0.448, 0.05, 0.025, 0.008); if (!q.few) for (let i = 0; i < 4; i++) if (q.r() < 0.6) q.box('glow', lamp, 0.15 + i * 0.03, y + h * 0.35, 0.448, 0.014, 0.025, 0.008); }
      y += h;
    }
    q.box('glow', L.strip || '#5cb8ff', 0, H - 0.035, 0.453, 0.6, 0.016, 0.006);
    if (!q.few) for (const [x, c] of [[-0.3, '#2c6ca8'], [-0.22, '#e0a828'], [0.24, '#c83c2c'], [0.31, '#3c8c4c']]) q.tube('paint', c, [x, 0.06, -0.44], [x * 0.9, H - 0.1, -0.44], 0.028, 0.022); q.box('paint', '#3c4048', 0, H, 0, 0.5, 0.05, 0.6);
  },

  // Clothes, as masses on rails and in piles, never one garment at a time
  clothesrack(q) {
    const { L } = q, m = ['rustic', 'asian'].includes(L.style) ? L.wood : L.metal, y = 1.24; for (const s of [-1, 1]) { q.box(...m, s * 0.93, 0, 0, 0.05, y + 0.06, 0.05); q.box(...m, s * 0.93, 0, 0, 0.06, 0.05, 0.62); }
    q.box(...m, 0, 0.12, 0, 1.84, 0.04, 0.04); rail(q, m, y, 1.76, 0, 0.92, 0.46); if (L.strip) q.box('glow', L.strip, 0, y + 0.05, 0, 1.86, 0.02, 0.04);
    if (q.r() < 0.5) for (const s of [-1, 1]) { q.box('paint', tone(q, ['#c83c2c', '#2c6ca8', '#e0a828']), s * 0.93, y + 0.02, 0, 0.03, 0.16, 0.24); }
  },
  roundrack(q) {
    const { L } = q, y = 1.18, n = q.few ? 9 : 18, m = L.style === 'rustic' ? L.dark : L.metal; q.box(...m, 0, 0, 0, 0.05, y + 0.1, 0.05); for (const a of [0, 1.57]) q.tube(...m, [-Math.cos(a) * 0.36, 0.03, -Math.sin(a) * 0.36], [Math.cos(a) * 0.36, 0.03, Math.sin(a) * 0.36], 0.025, 0.025);
    q.shape(...m, q.geo.hoop, 0, y, 0, 0.72, 0.4, 0.72); let c, left = 0, h;
    for (let i = 0; i < n; i++) { if (left-- < 1) { c = tone(q, garb(q)); left = 2 + q.r() * 4 | 0; h = 0.62 + q.r() * 0.2; } const a = i / n * Math.PI * 2, x = Math.cos(a), z = Math.sin(a), t = q.few ? 0.13 : 0.075; q.tube('paint', shade(c, 0.92 + q.r() * 0.16), [x * 0.37, y - h, z * 0.37], [x * 0.35, y - 0.02, z * 0.35], t * 1.25, t * 0.8); }
    q.box('paint', '#f4f0e4', 0, y + 0.08, 0, 0.3, 0.16, 0.02); q.box('paint', tone(q, ['#c83c2c', '#2c6ca8', '#3c8c4c']), 0, y + 0.11, 0, 0.24, 0.07, 0.03);
  },
  foldtable(q) {
    const { L } = q; q.box(...L.wood, 0, 0.5, 0, 0.98, 0.06, 0.98); legs(q, L.dark, 0.9, 0.9, 0.5, 0.07); q.box(...L.wood, 0, 0.16, 0, 0.86, 0.04, 0.86); for (const x of [-0.22, 0.22]) for (const z of [-0.2, 0.2]) pile(q, x, 0.2, z, 0.36, 2);
    for (const x of [-0.31, 0, 0.31]) for (const z of [-0.31, 0, 0.31]) if (x || z) pile(q, x, 0.56, z, 0.27, 2 + q.r() * 4 | 0); q.box(...L.metal, 0, 0.56, 0, 0.03, 0.3, 0.03); q.box('paint', '#f4f0e4', 0, 0.84, 0, 0.26, 0.18, 0.02);
  },
  clotheswall(q) { // a whole bay: two rails, or shirts facing you over shelves of folded things. Stocked on both sides when it stands free
    const { L } = q, w = 1.88, H = 1.9, open = !q.walled, back = L.style === 'plain' ? ['paint', '#dcd8d0'] : L.wood, shelf = L.style === 'plain' ? L.wood : L.dark; frame(q, L.dark, w, H, 0.5, 0.05); q.box(...back, 0, 0, open ? 0 : -0.23, w, H, 0.03); q.box(...L.dark, 0, H, 0, w + 0.04, 0.05, 0.54);
    if (L.strip) for (const z of open ? [0.26, -0.26] : [0.26]) q.box('glow', L.strip, 0, H - 0.03, z, w, 0.02, 0.01);
    for (const z of open ? [0.14, -0.14] : [0.02]) {
      const s = z < 0 ? -1 : 1, deep = open ? 0.24 : 0.4; q.box(...shelf, 0, 0.06, z, w - 0.08, 0.04, deep);
      if (q.r() < 0.5) { rail(q, L.metal, 1.72, w - 0.14, z, 0.74, deep); rail(q, L.metal, 0.86, w - 0.14, z, 0.66, deep); }
      else { for (const y of [0.1, 0.4, 0.7]) { if (y > 0.1) q.box(...shelf, 0, y - 0.03, z, w - 0.08, 0.03, deep); for (let i = 0; i < 5; i++) if (q.r() < 0.9) pile(q, -0.7 + i * 0.35, y, z, open ? 0.23 : 0.29, 2 + q.r() * 3 | 0); } q.box(...shelf, 0, 0.97, z, w - 0.08, 0.03, deep); q.box(...L.metal, 0, 1.72, z, w - 0.08, 0.025, 0.025); for (let i = 0; i < 4; i++) shirt(q, -0.66 + i * 0.44, 1.12, z + s * 0.05); }
    }
  },
  fittingroom(q) { // the curtain is half drawn
    const { L } = q, H = 1.94, c = tone(q, L.cloth); for (const s of [-1, 1]) q.box(...L.wood, s * 0.47, 0, 0, 0.05, H, 0.96); q.box(...L.wood, 0, 0, -0.46, 0.94, H, 0.04); q.box(...L.dark, 0, H, 0.44, 1, 0.1, 0.08); q.box(...L.dark, 0, 0, 0, 0.9, 0.02, 0.9);
    q.box(...L.dark, 0.08, 0.3, -0.435, 0.5, 1.42, 0.02); q.box('glass', '#c8dce4', 0.08, 0.34, -0.42, 0.42, 1.34, 0.01); q.box(...L.wood, 0, 0.36, -0.32, 0.86, 0.05, 0.2); q.tube(...L.metal, [-0.46, H - 0.08, 0.42], [0.46, H - 0.08, 0.42], 0.016, 0.016);
    for (let i = 0; i < 5; i++) { const x = -0.39 + i * 0.115; q.tube('paint', shade(c, i % 2 ? 0.92 : 1.1), [x, 0.1, 0.42], [x, H - 0.09, 0.42], 0.074, 0.062); }
  },

  // Bigger science
  hazdrum(q) {
    const c = q.L.strip ? '#e8eef4' : '#e0b428'; for (const [x, z, h] of [[-0.23, -0.2, 0.74], [0.24, -0.14, 0.74], [-0.02, 0.24, 0.74]]) { q.shape('paint', c, q.geo.barrel, x, h / 2, z, 0.42, h, 0.42); for (const y of q.few ? [0.72] : [0.26, 0.5, 0.72]) q.shape('paint', shade(c, 0.78), q.geo.barrel, x, y, z, 0.445, 0.03, 0.445); q.shape('paint', '#24262a', q.geo.barrel, x, 0.38, z, 0.432, 0.15, 0.432); q.box('paint', '#f4e070', x, 0.32, z + 0.212, 0.15, 0.13, 0.01); q.shape('paint', '#24262a', q.geo.cone, x, 0.385, z + 0.216, 0.1, 0.09, 0.012); }
    if (q.r() < 0.5) q.shape('glow', '#70e850', q.geo.barrel, 0.3, 0.012, 0.32, 0.36, 0.012, 0.26);
  },
  teslacoil(q) {
    const { L } = q, copper = ['paint', '#c07840']; q.box(...L.dark, 0, 0, 0, 0.9, 0.16, 0.9); for (const a of [0.78, 2.36, 3.93, 5.5]) q.tube(...L.metal, [Math.cos(a) * 0.4, 0.16, Math.sin(a) * 0.4], [Math.cos(a) * 0.36, 0.46, Math.sin(a) * 0.36], 0.02, 0.02);
    for (let i = 0; i < 4; i++) q.shape(...copper, q.geo.hoop, 0, 0.22 + i * 0.075, 0, 0.8 - i * 0.06, 0.8, 0.8 - i * 0.06); q.shape('paint', '#a8643c', q.geo.barrel, 0, 0.86, 0, 0.24, 1.4, 0.24); if (!q.few) for (let i = 0; i < 7; i++) q.shape('paint', '#d89050', q.geo.barrel, 0, 0.36 + i * 0.17, 0, 0.255, 0.03, 0.255);
    q.shape(...L.metal, q.geo.ball, 0, 1.64, 0, 0.7, 0.26, 0.7); q.shape(...L.metal, q.geo.hoop, 0, 1.64, 0, 0.78, 1.8, 0.78);
    for (let i = 0; i < (q.few ? 2 : 5); i++) { const a = q.r() * 6.3, x = Math.cos(a), z = Math.sin(a), b = [x * 0.5, 1.5 + q.r() * 0.4, z * 0.5]; q.tube('glow', '#b8e0ff', [x * 0.34, 1.66, z * 0.34], b, 0.035, 0.028); q.spike('glow', '#b8e0ff', b, [x * 0.45 - z * 0.12, b[1] - 0.24, z * 0.45 + x * 0.12], 0.03); } // sparks
  },
  roboarm(q) {
    const c = ['paint', q.L.strip ? '#e8eef4' : '#e8842c'], j = ['paint', '#34383e'], a = [-0.1, 0.52, -0.08], b = [-0.26, 1.24, -0.2], d = [0.18, 1.6, 0.06], e = [0.26, 1.12, 0.3]; q.box(...j, 0, 0, 0, 0.84, 0.08, 0.84); q.shape(...j, q.geo.barrel, -0.1, 0.18, -0.08, 0.54, 0.22, 0.54); q.shape(...c, q.geo.barrel, -0.1, 0.38, -0.08, 0.38, 0.2, 0.38);
    q.tube(...c, a, b, 0.11, 0.085); q.tube(...c, b, d, 0.085, 0.065); q.tube(...c, d, e, 0.06, 0.045); for (const [p, s] of [[a, 0.29], [b, 0.25], [d, 0.2]]) q.shape(...j, q.geo.ball, ...p, s, s, s);
    q.box(...j, e[0], e[1] - 0.07, e[2], 0.2, 0.07, 0.09); for (const s of [-1, 1]) q.box(...q.L.metal, e[0] + s * 0.08, e[1] - 0.24, e[2], 0.03, 0.18, 0.06); q.box('glow', '#5cf08c', e[0], e[1] - 0.02, e[2] + 0.05, 0.05, 0.03, 0.01); if (!q.few) q.tube(...j, [-0.02, 0.5, 0.06], [-0.18, 1.24, -0.06], 0.02, 0.02);
    for (let i = 0; i < 4; i++) q.box('paint', i % 2 ? '#24262a' : '#f0c030', -0.315 + i * 0.21, 0.01, 0.425, 0.21, 0.06, 0.01);
  },
  cryopod(q) { // someone's asleep in there
    const { L } = q, m = L.strip ? L.stone : L.metal; q.box(...L.dark, 0, 0, 0, 1.86, 0.14, 0.8); q.box(...m, 0, 0.14, 0, 1.92, 0.3, 0.86); q.box('glow', '#5ff0ff', 0, 0.3, 0.435, 1.5, 0.03, 0.01); q.shape('glow', '#2c7c9c', q.geo.long, 0.02, 0.44, 0, 1.56, 0.94, 0.74);
    for (const x of [-0.8, 0.82]) { q.shape(...m, q.geo.long, x, 0.44, 0, 0.22, 1.06, 0.84); if (!q.few) q.shape(...L.dark, q.geo.long, x * 0.44, 0.44, 0, 0.05, 0.98, 0.78); } q.shape('glow', '#8cd8e8', q.geo.ball, -0.52, 0.8, 0.16, 0.22, 0.2, 0.2); q.shape('glow', '#5cb0c8', q.geo.ball, 0.02, 0.76, 0.16, 0.7, 0.24, 0.34);
    q.box(...INK, 0.6, 0.18, 0.435, 0.3, 0.09, 0.012); q.box('glow', '#5cf08c', 0.6, 0.2, 0.443, 0.24, 0.05, 0.006); for (const z of [-0.2, 0.2]) q.tube('paint', '#5c6470', [0.94, 0.34, z], [0.96, 0.02, z * 1.4], 0.04, 0.04);
  },
  generator(q) {
    const { L } = q, c = ['paint', L.strip ? '#d8e0e8' : '#e0a828']; q.box(...INK, 0, 0, 0, 1.94, 0.12, 0.76); q.box(...c, -0.32, 0.12, 0, 1.2, 0.72, 0.72); q.box(...INK, -0.32, 0.84, 0, 1.24, 0.05, 0.76); for (let i = 0; i < (q.few ? 3 : 7); i++) q.box(...INK, -0.62, 0.24 + i * (q.few ? 0.18 : 0.075), 0.365, 0.5, 0.035, 0.012);
    q.box('paint', '#34383e', 0.02, 0.36, 0.365, 0.44, 0.38, 0.012); for (let i = 0; i < 3; i++) q.box('glow', ['#5cf08c', '#ffc83c', '#ff5a3c'][i], -0.1 + i * 0.1, 0.62, 0.375, 0.05, 0.05, 0.01); q.shape('paint', '#f4f0e4', q.geo.disc, 0.1, 0.48, 0.375, 0.13, 0.13, 0.012);
    q.box('paint', '#5c6470', 0.6, 0.12, 0, 0.6, 0.42, 0.56); for (const x of [0.42, 0.6, 0.78]) { q.box('paint', '#7c848c', x, 0.54, 0, 0.12, 0.16, 0.44); } q.shape('paint', '#3c4048', q.geo.wheel, 0.6, 0.34, 0.32, 0.36, 0.36, 0.06); q.tube('paint', '#7c6c60', [0.6, 0.66, -0.2], [0.6, 1.24, -0.2], 0.05, 0.05); q.tube('paint', '#7c6c60', [0.6, 1.22, -0.2], [0.76, 1.34, -0.2], 0.05, 0.06);
    for (let i = 0; i < 6; i++) q.box('paint', i % 2 ? '#24262a' : '#f0c030', -0.8 + i * 0.32, 0.02, 0.383, 0.32, 0.07, 0.01);
  },

  // Counters and desks
  counter(q) {
    const { L } = q;
    if (L.accent) return service(q, false);
    if (ARMS.includes(q.name)) { // a lit glass case of handguns, with a till
      q.box('paint', '#34393f', 0, 0, 0, 2, 0.42, 0.7); q.box('paint', '#2c4438', 0, 0.42, 0, 1.96, 0.02, 0.66); q.box(...L.wood, 0, 0.9, 0, 2, 0.05, 0.74); q.box('glow', '#fff4dc', 0, 0.885, 0.3, 1.9, 0.012, 0.03);
      for (const x of [-0.98, 0, 0.98]) for (const z of [-0.33, 0.33]) q.box(...L.metal, x, 0.42, z, 0.03, 0.48, 0.03);
      q.box(...L.metal, 0, 0.66, -0.1, 1.94, 0.015, 0.34);
      spread(q, [1, 2, 3, 4, 5, 6].map(() => [tone(q, PISTOLS), { pitch: -1.1, up: 0.03 }]), 0.44, 1.9, 0.22); spread(q, [1, 2, 3, 4, 5].map(() => [tone(q, [...PISTOLS, 'knife', 'revolver']), { pitch: -1.1, up: 0.03 }]), 0.675, 1.9, -0.02);
      q.box(...INK, 0.6, 0.95, 0, 0.34, 0.08, 0.3); q.box(...INK, 0.6, 1.03, -0.08, 0.3, 0.2, 0.04); q.box('glow', '#8cc8e8', 0.6, 1.06, -0.102, 0.25, 0.14, 0.005); q.good('ammo', -0.5, 0.95, 0.05, { tint: '#a83428' }); q.good('ammo', -0.27, 0.95, 0.02, { tint: '#d8a830', yaw: 0.2 });
      return;
    }
    q.box(...(L.style === 'future' ? L.wood : L.dark), 0, 0, -0.02, 2, 0.82, 0.66); q.box(...(L.style === 'future' ? L.dark : L.wood), 0, 0.82, 0, 2, 0.07, 0.8);
    for (const x of [-0.66, 0, 0.66]) q.box(...L.wood, x, 0.14, 0.32, 0.54, 0.54, 0.03);
    if (L.strip) { q.box('glow', L.strip, 0, 0.72, 0.33, 2, 0.04, 0.02); q.box('glow', L.strip, 0.4, 0.98, 0, 0.44, 0.26, 0.02); }
    else { q.box('paint', '#c8a45c', 0.5, 0.89, 0, 0.3, 0.04, 0.24); q.good(tone(q, ['jar', 'crock', 'mug']), -0.4, 0.89, 0.05, { tint: tone(q, EARTH) }); q.good('sack', -0.68, 0.89, 0, { size: 0.8 }); q.box('paint', '#e8dcc0', 0, 0.89, 0.08, 0.34, 0.03, 0.26); }
  },
  bar(q) {
    const { L } = q;
    if (L.accent) return service(q, true);
    q.box(...(L.style === 'future' ? L.dark : L.wood), 0, 0, 0, 2, 0.86, 0.6); q.box(...(L.style === 'future' ? L.wood : L.dark), 0, 0.86, 0, 2, 0.07, 0.82); q.box(...L.metal, 0, 0.16, 0.42, 1.96, 0.05, 0.05);
    if (L.strip) for (const y of [0.3, 0.6]) q.box('glow', y < 0.5 ? L.strip : '#ff70d0', 0, y, 0.31, 1.9, 0.04, 0.02);
    for (let i = 0; i < 4; i++) { const x = -0.8 + q.r() * 1.6; q.shape('paint', tone(q, ['#4c7c4c', '#8c4c2c', '#c8a050', '#d8e0e0']), q.geo.barrel, x, 1.03, -0.15 + q.r() * 0.2, 0.08, 0.22, 0.08); }
  },
  reception(q) {
    const { L } = q;
    if (L.style === 'future') return DRAW.counter(q);
    q.box(...L.wood, 0, 0, 0.1, 2, 0.8, 0.5); q.box(...L.dark, 0, 0.8, 0.08, 2, 0.07, 0.66); q.box(...L.dark, 0, 0.04, 0.36, 1.9, 0.08, 0.03); q.box(...(L.trim || L.dark), 0, 0.66, 0.36, 1.98, 0.06, 0.03);
    if (q.level.kind === 'military') {
      q.panel('unit', 'NURSES', 0, 0.26, 0.36, 1.45, 0.28);
      return screenOn(q, 0, 0.87, 0.12);
    }
    q.box('paint', '#f0e8d4', -0.4, 0.87, 0.05, 0.36, 0.03, 0.26); q.shape('paint', '#d8b048', q.geo.dome, 0.45, 0.87, 0.18, 0.15, 0.16, 0.15);
  },
  desk(q) {
    const { L, era } = q;
    q.box(...(L.style === 'future' ? L.stone : L.wood), 0, 0.57, 0, 1.8, 0.06, 0.8); for (const x of [-0.68, 0.68]) q.box(...L.dark, x, 0, 0, 0.36, 0.57, 0.68);
    q.box(...L.dark, 0, 0.2, 0.34, 1.1, 0.36, 0.03);
    if (era === 'future') { q.box('glow', '#5ff0ff', 0, 0.78, 0.1, 0.8, 0.42, 0.015); q.box('glow', '#1c5c7c', 0, 0.635, -0.2, 0.56, 0.01, 0.2); return; }
    if (era === 'nineties') { q.box('paint', '#d8d0bc', 0.1, 0.63, 0.12, 0.5, 0.42, 0.44); q.box('paint', '#1c2c3c', 0.1, 0.68, -0.105, 0.4, 0.31, 0.02); q.box('glow', '#4c90a8', 0.1, 0.72, -0.12, 0.33, 0.22, 0.01); q.box('paint', '#d0c8b4', 0.1, 0.63, -0.26, 0.46, 0.03, 0.16); }
    else if (era === 'modern') { q.box('paint', '#24262a', 0.05, 0.75, 0.12, 0.72, 0.42, 0.03); q.box('glow', '#88b8d8', 0.05, 0.77, 0.1, 0.68, 0.37, 0.01); q.box('paint', '#24262a', 0.05, 0.63, 0.14, 0.06, 0.14, 0.05); q.box('paint', '#34363a', 0.05, 0.63, -0.18, 0.46, 0.02, 0.16); }
    else if (MID.includes(era)) { q.box('paint', '#4c6c64', 0.1, 0.63, 0, 0.42, 0.16, 0.36); q.box('paint', '#f4f0e0', 0.1, 0.78, 0.1, 0.3, 0.16, 0.02); }
    else { q.box('paint', '#f0e4c4', 0.1, 0.63, 0, 0.36, 0.02, 0.28); q.shape('paint', '#2c2c34', q.geo.barrel, 0.45, 0.68, 0.12, 0.09, 0.1, 0.09); q.box(...L.cloth.map(c => ['paint', c])[0], -0.35, 0.63, 0.1, 0.22, 0.12, 0.3); }
    q.box('paint', '#f4f0e4', -0.55, 0.63, -0.05, 0.24, 0.05, 0.32);
  },
  workbench(q) {
    const { L } = q, power = ['modern', 'nineties', 'future', 'fifties', 'seventies'].includes(q.era); q.box(...L.wood, 0, 0.62, 0, 1.9, 0.1, 0.8); legs(q, L.dark, 1.8, 0.72, 0.62, 0.12); q.box(...L.wood, 0, 0.18, 0, 1.7, 0.05, 0.66);
    q.box(...L.metal, -0.68, 0.72, 0.1, 0.16, 0.12, 0.26); q.box(...L.metal, -0.68, 0.84, 0.2, 0.18, 0.07, 0.06); q.box(...L.metal, -0.68, 0.84, 0.04, 0.18, 0.07, 0.06); // a vice
    q.good('hammer', -0.3, 0.75, 0.24, { pitch: -Math.PI / 2, yaw: 0.5 }); q.good(power ? 'spanner' : 'tongs', 0.02, 0.74, 0.26, { pitch: -Math.PI / 2, yaw: -0.3, size: 0.9 });
    if (power) { q.good('drill', 0.34, 0.72, 0.1, { tint: L.strip ? '#e8eef4' : tone(q, ['#e8b020', '#1c7c8c', '#c83c2c']), yaw: 0.4 }); q.good('toolbox', 0.68, 0.72, -0.16, { tint: L.strip ? '#5c7c94' : '#c83428' }); } else { q.good('bucket', 0.7, 0.72, -0.12); q.good('saw', 0.4, 0.75, 0.24, { pitch: -Math.PI / 2, yaw: 0.3 }); }
    row(q, power ? SHED : WORKS, 0.23, 1.4, 0, 0.3, 0.4);
  },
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
    const c = L.enamel ? L.enamel[0] : L.style === 'future' ? '#dce4ec' : '#c4c8cc'; q.box('paint', c, 0, 0, -0.08, 0.9, 0.7, 0.74); q.box('paint', '#2c2e32', 0, 0.12, 0.295, 0.66, 0.34, 0.01); q.box('paint', '#e8ecec', 0, 0.52, 0.31, 0.7, 0.03, 0.03); q.box('paint', c, 0, 0.7, -0.4, 0.9, 0.2, 0.08);
    for (const x of [-0.22, 0.22]) for (const z of [-0.25, 0.1]) q.shape(q.L.strip ? 'glow' : 'paint', q.L.strip || '#24262a', q.geo.barrel, x, 0.71, z, 0.26, 0.02, 0.26);
    q.shape('paint', '#b8bcc0', q.geo.barrel, -0.22, 0.82, 0.1, 0.28, 0.2, 0.28);
  },
  fridge(q) {
    const { L } = q;
    if (L.style === 'rustic' || L.style === 'asian' || L.style === 'classic') { q.box(...L.wood, 0, 0, -0.08, 0.9, 1.5, 0.72); for (const y of [0.1, 0.8]) q.box(...L.dark, 0, y, 0.29, 0.76, 0.6, 0.03); q.box(...L.dark, 0, 1.5, -0.08, 0.96, 0.06, 0.78); return; }
    const shop = q.level.kind === 'shop', c = L.enamel ? L.enamel[1] : '#e4e8ea'; q.box('paint', c, 0, 0, -0.08, 0.9, 1.74, 0.74);
    if (shop || L.style === 'future') { q.box('glow', '#d8f0f8', 0, 0.2, 0.29, 0.74, 1.36, 0.01); for (let i = 0; i < 4; i++) { q.box('paint', '#c8ccd0', 0, 0.2 + i * 0.34, 0.33, 0.74, 0.015, 0.08); row(q, L.strip ? WARES.future : [['soda-bottle'], ['soda-can'], ['bottle', GLASSY], ['bottle-oil']], 0.215 + i * 0.34, 0.7, 0.33, 0.3, 0.14); } } else { q.box('paint', '#9ca0a4', 0, 1.1, 0.295, 0.9, 0.02, 0.01); for (const y of [0.7, 1.2]) q.box(...L.metal, 0.34, y, 0.33, 0.04, 0.3, 0.05); }
  },

  // Storage and stock
  shelf(q) {
    const { L, name } = q, w = 1.88, h = 1.8, arms = ARMS.includes(name), steel = arms || ['Hardware Store', 'Garage', 'Bunker', 'Fallout Shelter'].includes(name) && !L.strip, open = !q.walled, sides = open ? [0.13, -0.13] : [0.02]; // open: it stands free, so it is stocked on both sides
    if (steel) { frame(q, L.metal, w, h, 0.5, 0.05); q.box('paint', name === 'Hardware Store' ? '#d86c28' : '#3c4248', 0, 0, open ? 0 : -0.235, w, h, 0.02); } else { q.box(...L.dark, 0, 0, open ? 0 : -0.235, w, h, 0.03); frame(q, L.dark, w, h, 0.5); }
    for (let i = 0; i < 5; i++) {
      const y = 0.08 + i * 0.36; q.box(...(steel ? L.metal : L.wood), 0, y, 0, w, 0.04, 0.5);
      if (L.strip || steel) for (const z of open ? [0.255, -0.255] : [0.255]) L.strip ? q.box('glow', L.strip, 0, y + 0.01, z, w, 0.015, 0.01) : q.box('paint', '#f0ece0', 0, y, z, w, 0.035, 0.008); // price rail
      if (i > 3 && !open) { if (q.r() < 0.6) row(q, wares(q), y + 0.04, w * 0.8, 0.02, 0.24); break; }
      if (i > 3) break;
      if (name === 'Record Store') { for (const z of sides) for (let x = -0.72; x < 0.8; x += 0.36) if (q.r() < 0.94) sleeve(q, x, y + 0.04, z + (z < 0 ? -0.06 : 0.12), z < 0 ? -1 : 1); continue; }
      if (name === 'Video Rental') { for (const z of sides) for (let x = -0.86; x < 0.88; x += 0.09) if (q.r() < 0.92) { q.box('paint', tone(q, GOODS), x, y + 0.04, z, 0.075, 0.26, 0.2); q.box('paint', '#f0ece0', x, y + 0.2, z + (z < 0 ? -0.102 : 0.102), 0.05, 0.05, 0.004); } continue; }
      for (const z of sides) row(q, wares(q), y + 0.04, w - 0.12, z, 0.31, open ? 0.25 : 0.46, z < 0 ? Math.PI : 0);
    }
  },
  bookcase(q) { // out on the floor it holds books on both sides
    const { L } = q, w = 1.88, open = !q.walled, flat = L.style === 'asian' && q.level.kind === 'library'; // flat: sewn books lie in piles
    frame(q, L.dark, w, 1.95, open ? 0.5 : 0.44); q.box(...L.dark, 0, 0, open ? 0 : -0.2, w, 1.95, 0.03); q.box(...L.dark, 0, 1.95, 0, w + 0.08, 0.06, open ? 0.56 : 0.5);
    for (let i = 0; i < 5; i++) {
      const y = 0.08 + i * 0.37; q.box(...L.wood, 0, y, 0, w, 0.04, open ? 0.48 : 0.42);
      for (const z of open ? [0.13, -0.13] : [0.04])
        if (flat) for (let x = -0.74; x < 0.8; x += 0.37) for (let n = 0, t = q.few ? 0.12 : 0.06, high = q.r() * (q.few ? 3 : 5) | 0; n < high; n++) q.slab('paint', tone(q, ['#2c4458', '#e8dcc0', '#8c3430', '#4c6458', '#c8b080']), x + (q.r() - 0.5) * 0.03, y + 0.04 + n * t, z, 0.28, t - 0.007, Math.sign(z) * 0.2, true, true);
        else books(q, y + 0.04, -0.85, 0.82, z, open ? Math.sign(z) * 0.2 : 0.26);
    }
  },
  cabinet(q) { const { L } = q, steel = ['plain', 'mid'].includes(L.style); q.box(...(steel ? L.metal : L.dark), 0, 0, -0.12, 0.8, 1.55, 0.62); for (let i = 0; i < 4; i++) { q.box(...(steel ? ['paint', shade(L.metal[1], 1.12)] : L.wood), 0, 0.07 + i * 0.37, 0.2, 0.7, 0.33, 0.02); q.box(...L.dark, 0, 0.22 + i * 0.37, 0.22, 0.2, 0.04, 0.03); } if (L.strip) q.box('glow', L.strip, 0, 1.55, -0.12, 0.8, 0.02, 0.62); },
  rack(q) {
    const { L, name, era } = q, back = -0.34, face = -0.27, pick = q.r();
    const tools = ['Hardware Store', 'Garage', 'Blacksmith', 'Fabricator'].includes(name), blades = !tools && ['medieval', 'castle', 'japan'].includes(era), modern = ['modern', 'nineties', 'fifties', 'seventies', 'future'].includes(era);
    // The board, with a cabinet or bench under it
    q.box(...(name === 'Hardware Store' ? ['paint', '#e4dcc8'] : modern ? L.strip ? L.dark : name === 'Garage' ? ['paint', '#8c9298'] : L.wood : era === 'japan' ? ['paint', '#38302e'] : L.dark), 0, 0, back, 1.9, 2.02, 0.06); if (era === 'japan') for (const [x, y, w, h] of [[-0.94, 0, 0.05, 2.02], [0.94, 0, 0.05, 2.02], [0, 1.98, 1.93, 0.05]]) q.box(...L.dark, x, y, back + 0.02, w, h, 0.08);
    if (modern && !tools) { for (let y = 0.62; y < 1.95; y += 0.115) q.box('paint', L.strip ? '#1c2430' : '#5c4630', 0, y, back + 0.028, 1.9, 0.012, 0.01); q.box(...L.dark, 0, 1.98, -0.22, 1.94, 0.08, 0.3); q.box('glow', L.strip || '#fff0d0', 0, 1.965, -0.16, 1.8, 0.015, 0.06); }
    q.box(...L.dark, 0, 0, -0.12, 1.9, 0.44, 0.5); q.box(...(modern ? L.metal : L.wood), 0, 0.44, -0.12, 1.94, 0.04, 0.54);
    for (const x of [-0.63, 0, 0.63]) { q.box(...(modern ? ['paint', shade(L.metal[1], 0.8)] : L.wood), x, 0.06, 0.135, 0.58, 0.32, 0.02); q.box(...(modern ? INK : L.metal), x, 0.27, 0.155, 0.18, 0.03, 0.025); }
    if (tools) {
      const hang = (y, list) => spread(q, list, y, 1.8, face);
      if (name === 'Blacksmith') { hang(1.12, [['tool-pickaxe'], ['tool-axe'], ['hammer', { size: 1.3 }], ['tongs'], ['tool-axe'], ['hammer', { size: 1.3 }]]); hang(0.66, [['horseshoe'], ['horseshoe'], ['tongs', { size: 0.8 }], ['horseshoe'], ['horseshoe'], ['horseshoe']]); }
      else if (L.strip) { const c = () => tone(q, ['#e8eef4', '#303844', '#d87830']); hang(1.5, [1.15, 1, 0.9, 0.8, 0.7, 0.6].map(n => ['spanner', { size: n, wide: 0.13 }]).concat([['pliers', { tint: c() }], ['pliers', { tint: c() }]])); hang(1.12, [1, 2, 3, 4].map(() => ['drill', { tint: c() }])); hang(0.76, [1, 2, 3, 4, 5, 6].map(() => ['screwdriver', { tint: c() }]).concat([['tape', { tint: c() }], ['tape', { tint: c() }]])); }
      else if (pick < 0.34) { hang(1.52, [1, 1, 1.15, 1.15].map(n => ['hammer', { size: n }]).concat([['tool-axe', { size: 0.7 }], ['tool-axe', { size: 0.7 }]])); hang(1.12, [1.15, 1.05, 0.95, 0.85, 0.75, 0.65].map(n => ['spanner', { size: n, wide: 0.12 }]).concat([['pliers', { tint: '#c83c2c' }], ['pliers', { tint: '#2c5c9c' }]])); hang(0.78, [1, 2, 3, 4, 5].map(() => kit(q, 'screwdriver')).concat([1, 2, 3].map(() => kit(q, 'tape')))); }
      else if (pick < 0.67) { hang(1.44, [['saw'], ['saw'], ['saw'], kit(q, 'level'), kit(q, 'level'), ['saw']]); hang(1.1, [1, 2, 3, 4].map(() => kit(q, 'drill'))); hang(0.76, [1, 2, 3, 4].map(() => kit(q, 'drill'))); }
      else { hang(1, [['tool-shovel'], ['tool-hoe'], ['tool-pickaxe', { up: 0.2 }], ['tool-shovel'], ['tool-axe', { up: 0.3 }], ['tool-axe', { up: 0.3 }]]); hang(0.77, [1, 2, 3, 4, 5, 6].map(() => kit(q, 'pliers'))); }
      row(q, name === 'Blacksmith' ? WORKS : L.strip ? WARES.future : SHED, 0.48, 1.8, 0.0, 0.24, 0.3);
      return;
    }
    if (blades) {
      const tint = () => tone(q, HERALD), down = { roll: Math.PI };
      if (era === 'japan' && pick < 0.7) { for (let i = 0; i < 4; i++) { const y = 0.72 + i * 0.32; for (const x of [-0.46, 0.46]) q.good('katana', x + 0.43, y, face, { roll: Math.PI / 2, tint: tone(q, ['#2c2c34', '#8c2c2c', '#2c4458', '#5c4c34']) }); for (const x of [-0.7, -0.22, 0.22, 0.7]) q.box(...L.wood, x, y - 0.06, face - 0.01, 0.03, 0.07, 0.09); } }
      else if (pick < 0.35 && era !== 'japan') { spread(q, [['sword', down], ['axe', { up: -1.16 }], ['greatsword', down], ['mace', { up: -1.12 }], ['sword', down], ['greatsword', down], ['axe', { up: -1.16 }]], 1.84, 1.8, face); q.box(...L.wood, 0, 1.5, back + 0.04, 1.9, 0.06, 0.05); }
      else if (pick < 0.6 && era !== 'japan') { spread(q, [['buckler', { tint: tint() }], ['shield', { tint: tint() }], ['buckler', { tint: tint() }]], 1.36, 1.8, face); for (const x of [-0.46, 0.46]) for (const s of [-1, 1]) q.good(q.r() < 0.5 ? 'sword' : 'axe', x - s * 0.3, 0.6, face + 0.03 + s * 0.02, { roll: -s * 0.75, size: 0.9 }); }
      else if (pick < 0.8) { spread(q, [['bow'], ['crossbow', { up: 0.5 }], ['bow'], ['bow'], ['crossbow', { up: 0.5 }]], 0.72, 1.8, face); spread(q, [['dagger', { roll: Math.PI, up: 0.42 }], ['dagger', { roll: Math.PI, up: 0.42 }]], 0.66, 1.1, face + 0.02); }
      else { spread(q, [['spear'], ['spear'], ['axe', { up: 0.6 }], ['spear'], ['axe', { up: 0.6 }], ['spear'], ['spear']], 0.48, 1.8, face); q.box(...L.wood, 0, 1.2, back + 0.05, 1.9, 0.06, 0.07); }
      spread(q, [['helm'], ['dagger', { ...flat, up: 0.03 }], ['helm']], 0.48, 1.7, 0.0);
      return;
    }
    gunWall(q, LONG[era], 0.66, era === 'modern' && !q.few ? 4 : 3, face);
    if (era === 'modern' || era === 'nineties') row(q, BY_NAME['Weapons Shop'], 0.48, 1.8, 0, 0.19, 0.3); else if (L.strip) spread(q, [['sidearm', { tint: '#e8eef4' }], ['sidearm2', { tint: '#d87830' }], ['sidearm', { tint: '#303844' }]], 0.48, 1.7, 0); else spread(q, [1, 2, 3, 4].map(() => ['revolver', { ...flat, up: 0.03 }]), 0.48, 1.7, 0.05);
  },
  crate(q) { const f = q.L.style === 'future' || q.era === 'nineties'; const m = f ? ['graphite', '#c8d0dc'] : ['planks', '#c89c68'], e = f ? ['paint', '#e88c3c'] : ['timber', '#8c6440']; q.box(...m, 0, 0, 0, 0.74, 0.68, 0.74); for (const x of [-0.35, 0.35]) for (const z of [-0.35, 0.35]) q.box(...e, x, 0, z, 0.09, 0.7, 0.09); for (const z of [-0.375, 0.375]) q.box(...e, 0, 0.3, z, 0.7, 0.08, 0.02); },
  cratestack(q) { DRAW.crate(q); const s = q.L.style === 'future' ? ['graphite', '#a8b4c4'] : ['planks', '#b08858']; q.box(...s, 0.05, 0.7, -0.04, 0.64, 0.58, 0.62); q.box(...s, -0.04, 1.28, 0.02, 0.5, 0.44, 0.5); if (q.L.strip) q.box('glow', q.L.strip, 0.05, 0.95, 0.275, 0.4, 0.05, 0.01); },
  barrel(q) { const f = ['modern', 'fifties', 'seventies', 'nineties', 'future'].includes(q.era); const c = f ? ['paint', tone(q, ['#3c6c8c', '#a84c34', '#c8a038', '#4c6c4c'])] : ['planks', '#a87c50']; q.shape(...c, q.geo.barrel, 0, 0.4, 0, 0.6, 0.8, 0.6); for (const y of f ? [0.28, 0.54, 0.79] : [0.14, 0.64]) q.shape('paint', f ? shade(c[1], 0.8) : '#4c443c', q.geo.barrel, 0, y, 0, 0.63, 0.05, 0.63); },
  sacks(q) { const c = '#c0a87c'; for (const [x, y, z, s] of [[-0.18, 0.18, 0.05, 0.48], [0.2, 0.17, -0.06, 0.44], [0.02, 0.45, 0, 0.42]]) q.shape('paint', shade(c, 0.9 + q.r() * 0.2), q.geo.ball, x, y, z, s, s * 0.75, s * 0.9); },
  chest(q) { const { L } = q, m = L.style === 'future' ? L.dark : L.wood; q.box(...m, 0, 0, 0, 0.8, 0.36, 0.5); q.shape(...m, q.geo.long, 0, 0.36, 0, 0.8, 0.44, 0.5); for (const x of [-0.3, 0.3]) { q.box('paint', '#c8a040', x, 0, 0, 0.07, 0.37, 0.53); q.shape('paint', '#c8a040', q.geo.long, x, 0.36, 0, 0.07, 0.47, 0.53); } q.box(L.strip ? 'glow' : 'paint', L.strip || '#e8c050', 0, 0.28, 0.26, 0.13, 0.16, 0.04); },
  display(q) {
    const { L, name, era } = q; q.box(...L.dark, 0, 0, 0, 0.86, 0.5, 0.86); q.box(...L.wood, 0, 0.5, 0, 0.92, 0.05, 0.92);
    if (L.strip) { q.box('glow', L.strip, 0, 0.55, 0, 0.8, 0.02, 0.8); if (q.r() < 0.5) q.good(tone(q, ['blaster', 'blaster2', 'blaster3']), 0, 0.72, 0, { tint: tone(q, COOL), yaw: 0.5 }); else for (const z of [-0.24, 0.1]) row(q, WARES.future, 0.57, 0.76, z, 0.31, 0.3); return; }
    if (q.level.kind === 'library') { q.box('paint', L.cloth[0], 0, 0.55, 0, 0.84, 0.03, 0.84); for (const x of [-0.2, 0.2]) for (const z of [-0.2, 0.16]) openBook(q, x, 0.58, z); for (const s of [-1, 1]) { q.box(...L.metal, s * 0.43, 0.55, 0, 0.03, 0.16, 0.88); q.box(...L.metal, 0, 0.55, s * 0.43, 0.88, 0.16, 0.03); } return; }
    if (ARMS.includes(name)) { // handguns on felt, under a glass edge
      q.box('paint', '#2c4438', 0, 0.55, 0, 0.84, 0.01, 0.84);
      for (const z of [-0.14, 0.12, 0.38]) for (const x of [-0.26, 0, 0.26]) { const what = q.r(); if (what < 0.88) q.good(what < 0.72 ? tone(q, PISTOLS) : 'knife', x, 0.58, z - 0.06, flat); }
      for (const s of [-1, 1]) { q.box(...L.metal, s * 0.43, 0.55, 0, 0.03, 0.14, 0.88); q.box(...L.metal, 0, 0.55, s * 0.43, 0.88, 0.14, 0.03); }
      return;
    }
    if (name === 'Hardware Store') { // a pyramid of paint, or tools on offer
      if (q.r() < 0.6) { const tint = tone(q, PAINTS); for (let n = 3; n > 0; n--) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (n < 3 || i !== 1 || j !== 1) q.good('paint', (i - (n - 1) / 2) * 0.27, 0.55 + (3 - n) * 0.23, (j - (n - 1) / 2) * 0.27, { tint }); }
      else for (const z of [-0.26, 0.05, 0.3]) row(q, SHED.slice(4), 0.55, 0.84, z, 0.4, 0.3);
      return;
    }
    if (['Smithy', 'Armory', 'Blacksmith', 'Forge', 'Foundry'].includes(name)) {
      if (era === 'west') for (const [thing, x, z] of [['revolver', -0.2, 0.3], ['revolver', 0.2, 0.3], ['horseshoe', -0.26, 0], ['horseshoe', 0.02, 0], ['hammer', 0.28, 0.02], ['revolver', -0.2, -0.16], ['horseshoe', 0.18, -0.2]]) q.good(thing, x, 0.58, z, flat);
      else if (era === 'victorian') for (let i = 0; i < 5; i++) q.good(tone(q, ['hammer', 'spanner', 'tongs']), -0.32 + i * 0.16, 0.58, 0.22, flat);
      else { if (era === 'japan') for (const x of [-0.3, 0.3]) q.good('katana', x, 0.58, 0.42, { ...flat, tint: '#8c2c2c' }); else { q.good('sword', -0.3, 0.58, 0.42, flat); q.good('axe', 0.3, 0.58, 0.36, flat); } q.good('helm', 0, 0.55, -0.22); q.good('dagger', 0.02, 0.58, 0.36, flat); }
      return;
    }
    if (name === 'Record Store') { for (const x of [-0.22, 0.22]) for (const z of [-0.3, 0.02, 0.34]) for (let n = 3; n--;) sleeve(q, x, 0.55, z - n * 0.05, 1); return; }
    if (['Market', 'Grocery'].includes(name)) { for (const z of [-0.26, 0.02, 0.3]) row(q, [['loaf-round'], ['loaf'], ['loaf-baguette'], ['cheese'], ['pie'], ['cake'], ['whole-ham']], 0.55, 0.86, z, 0.36, z > 0 ? 0.24 : 0.5); return; }
    const table = name === 'Mall' ? [['cloth', LINEN], ['hat', LINEN], ['boot', LEATHER]] : wares(q);
    for (const z of [-0.28, 0, 0.28]) row(q, table, 0.55, 0.86, z, 0.31, 0.3);
  },
  produce(q) {
    const { L } = q; q.box(...L.dark, 0, 0, 0, 1.86, 0.4, 0.8);
    for (let i = 0; i < 3; i++) {
      const x = -0.6 + i * 0.6, name = tone(q, ['apple', 'orange', 'tomato', 'pear', 'cabbage', 'cauliflower', 'pumpkin']), big = q.size(name)[0] > 0.16, n = big ? 2 : 4, m = big ? 3 : 5;
      q.box(...L.wood, x, 0.4, 0, 0.56, 0.05, 0.76); for (const s of [-1, 1]) { q.box(...L.wood, x + s * 0.27, 0.4, 0, 0.025, 0.17, 0.76); q.box(...L.wood, x, 0.4, s * 0.37, 0.56, 0.17, 0.025); }
      for (let a = 0; a < n; a++) for (let b = 0; b < m; b++) if (!q.few || (a + b) % 2) q.good(name, x + (a - (n - 1) / 2) * (0.5 / n), 0.46 + (b === m >> 1 ? 0.05 : 0) + q.r() * 0.05, (b - (m - 1) / 2) * (0.68 / m), { yaw: q.r() * 6, pitch: (q.r() - 0.5) * 0.4 });
      q.box('paint', '#f4f0e4', x, 0.5, 0.385, 0.16, 0.08, 0.01);
    }
  },
  mannequin(q) {
    const arms = ARMS.includes(q.name), skin = ['paint', '#dccfbe'], c = ['paint', tone(q, arms ? ['#5c6244', '#44484c', '#8c8060'] : q.L.cloth)], legs = ['paint', tone(q, arms ? ['#4c5038', '#34383c'] : ['#3c4458', '#5c4c40', '#2c2c34'])];
    q.shape('paint', '#c8ccd0', q.geo.barrel, 0, 0.02, 0, 0.5, 0.04, 0.5);
    for (const s of [-1, 1]) { q.tube(...legs, [s * 0.09, 0.05, 0], [s * 0.085, 0.76, 0], 0.055, 0.085); q.tube(...c, [s * 0.19, 1.22, 0], [s * 0.25, 0.98, 0.02], 0.055, 0.045); q.tube(...skin, [s * 0.25, 0.98, 0.02], [s * 0.24, 0.74, 0.08], 0.036, 0.028); }
    q.tube(...legs, [0, 0.7, 0], [0, 0.84, 0], 0.15, 0.14); q.tube(...c, [0, 0.8, 0], [0, 1.1, 0], 0.14, 0.18); q.tube(...c, [0, 1.1, 0], [0, 1.27, 0], 0.18, 0.09); q.tube(...skin, [0, 1.25, 0], [0, 1.36, 0], 0.05, 0.045); q.shape(...skin, q.geo.ball, 0, 1.45, 0, 0.18, 0.25, 0.21);
    if (arms) { q.good('vest', 0, 0.8, 0.12, { tint: c[1], size: 0.98 }); q.good('vest', 0, 0.8, -0.12, { tint: c[1], size: 0.98, yaw: Math.PI }); q.good('helmet', 0, 1.46, 0, { tint: c[1], size: 0.86 }); }
    else if (q.r() < 0.6) q.good('hat', 0, 1.53, 0, { tint: tone(q, LINEN), size: 0.85 });
  },
  plant(q) { const { L } = q; q.shape('paint', L.style === 'future' ? '#e4ecf4' : '#a8603c', q.geo.barrel, 0, 0.17, 0, 0.38, 0.34, 0.38); q.box('soil', '#6c5038', 0, 0.33, 0, 0.26, 0.02, 0.26); for (let i = 0; i < 9; i++) { const a = i * 2.4, l = 0.28 + q.r() * 0.16, h = 0.62 + q.r() * 0.42; q.leaf(L.style === 'future' ? '#48c89c' : ['#4c8c3c', '#5c9c44', '#3c7834'][i % 3], [0, 0.32, 0], [Math.cos(a) * l, h, Math.sin(a) * l], 0.11); } },

  // Libraries
  readingtable(q) { // a lamp in the middle, and books left open
    const { L } = q, y = 0.63;
    q.box(...L.wood, 0, 0.56, 0, 1.86, 0.07, 0.8); if (L.strip || L.style === 'plain') for (const x of [-0.8, 0.8]) q.box(...L.dark, x, 0, 0, 0.06, 0.56, 0.66); else legs(q, L.dark, 1.7, 0.66, 0.56);
    if (L.strip) { q.box(...L.dark, 0, y, 0, 0.5, 0.03, 0.12); q.box('glow', '#1c5c7c', 0, y + 0.05, 0, 0.6, 0.34, 0.012); q.box('glow', L.strip, 0, y + 0.41, 0, 0.6, 0.015, 0.02); }
    else if (L.style === 'rustic' || L.style === 'asian') { q.shape('paint', '#b08c40', q.geo.barrel, 0, y + 0.02, 0, 0.18, 0.04, 0.18); q.shape('paint', '#f4ecd0', q.geo.barrel, 0, y + 0.13, 0, 0.06, 0.2, 0.06); q.shape('fire', '#fff', q.geo.cone, 0, y + 0.29, 0, 0.05, 0.12, 0.05); }
    else { q.shape('paint', '#b8943c', q.geo.barrel, 0, y + 0.02, 0, 0.2, 0.04, 0.16); q.box('paint', '#b8943c', 0, y + 0.04, 0, 0.025, 0.28, 0.025); q.shape('paint', L.style === 'plain' ? '#d8dcdc' : '#1f6c48', q.geo.long, 0, y + 0.3, 0, 0.52, 0.2, 0.22); q.box('glow', '#fff0c0', 0, y + 0.285, 0, 0.46, 0.012, 0.16); }
    for (const s of [-1, 1]) for (const z of [-0.22, 0.22]) { const r = q.r(); if (r < 0.45) openBook(q, s * 0.56, y, z); else if (r < 0.7) for (let i = 0; i < 3; i++) q.box('paint', tone(q, SPINES), s * 0.62 + (q.r() - 0.5) * 0.04, y + i * 0.045, z, 0.26, 0.042, 0.19); }
  },
  catalogue(q) { // drawers of cards; later, a screen to search on
    const { L, era } = q;
    if (['nineties', 'modern', 'future'].includes(era)) { q.box(...L.dark, 0, 0, -0.08, 0.5, 0.84, 0.4); q.box(...(L.strip ? L.stone : L.wood), 0, 0.84, 0, 0.84, 0.05, 0.66); q.box('paint', era === 'nineties' ? '#d8d0bc' : '#24262a', 0, 0.94, -0.16, 0.56, 0.42, era === 'nineties' ? 0.36 : 0.04); q.box('glow', L.strip || (era === 'nineties' ? '#3c8c60' : '#88b8d8'), 0, 0.98, era === 'nineties' ? 0.025 : -0.135, 0.48, 0.32, 0.01); q.box('paint', era === 'nineties' ? '#d0c8b4' : '#34363a', 0, 0.89, 0.18, 0.44, 0.025, 0.16); q.box(...L.dark, 0, 0.89, -0.16, 0.16, 0.06, 0.12); return; }
    legs(q, L.dark, 0.88, 0.6, 0.3, 0.07); q.box(...L.wood, 0, 0.3, 0, 0.92, 0.8, 0.62); q.box(...L.dark, 0, 1.1, 0, 0.98, 0.05, 0.68);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = -0.33 + i * 0.22, y = 0.33 + j * 0.19, out = q.r() < 0.06 ? 0.12 : 0; q.box(...L.dark, x, y, 0.31 + out / 2, 0.2, 0.17, 0.02 + out); q.box('paint', '#c8a040', x, y + 0.05, 0.325 + out, 0.06, 0.04, 0.015); q.box('paint', '#f0e8d0', x, y + 0.105, 0.323 + out, 0.09, 0.04, 0.008); }
    openBook(q, -0.1, 1.15, 0.05);
  },
  globe(q) {
    const { L } = q, y = 0.86;
    if (L.strip) { q.shape(...L.dark, q.geo.barrel, 0, 0.2, 0, 0.5, 0.4, 0.5); q.shape('glow', '#2c7ca8', q.geo.sphere, 0, y, 0, 0.6, 0.6, 0.6); for (const s of [0.68, 0.78]) q.shape('glow', L.strip, q.geo.hoop, 0, y, 0, s, 0.3, s); return; }
    for (const a of [0.5, 2.6, 4.7]) q.tube(...L.dark, [Math.cos(a) * 0.32, 0, Math.sin(a) * 0.32], [Math.cos(a) * 0.34, y - 0.02, Math.sin(a) * 0.34], 0.03, 0.022); q.tube(...L.dark, [0, 0.3, 0], [0, 0.56, 0], 0.03, 0.03); for (const a of [0.5, 2.6, 4.7]) q.tube(...L.dark, [0, 0.32, 0], [Math.cos(a) * 0.32, 0.24, Math.sin(a) * 0.32], 0.02, 0.02);
    const sea = L.style === 'plain' || L.style === 'mid' ? '#4c88b8' : '#b8a878', land = L.style === 'plain' || L.style === 'mid' ? '#7c9c54' : '#8c6c40'; q.shape('paint', sea, q.few ? q.geo.ball : q.geo.sphere, 0, y, 0, 0.56, 0.56, 0.56);
    for (const [a, b, s] of [[0.3, 0.4, 0.32], [1.1, -0.4, 0.26], [2.6, 0.5, 0.36], [3.3, -0.1, 0.3], [4.6, 0.3, 0.3], [5.3, -0.6, 0.22]]) q.shape('paint', land, q.geo.ball, Math.cos(a) * Math.cos(b) * 0.15, y + Math.sin(b) * 0.15, Math.sin(a) * Math.cos(b) * 0.15, s, s * 0.9, s);
    q.shape(...L.dark, q.geo.hoop, 0, y, 0, 0.7, 0.7, 0.7); q.shape('paint', '#c8a040', q.geo.ring, 0, y, 0, 0.62, 0.62, 0.62);
  },
  bookcart(q) { const { L } = q, m = ['plain', 'mid', 'future'].includes(L.style) ? L.metal : L.wood; for (const s of [-1, 1]) { q.box(...m, s * 0.4, 0.1, 0, 0.04, 0.86, 0.46); for (const z of [-0.18, 0.18]) q.shape(...INK, q.geo.wheel, s * 0.38, 0.06, z, 0.12, 0.12, 0.05); } for (const y of [0.16, 0.56]) { q.box(...m, 0, y, 0, 0.78, 0.03, 0.46); for (const z of [-0.11, 0.11]) books(q, y + 0.03, -0.36, 0.27, z, Math.sign(z) * 0.19); } },

  // Laboratories
  labbench(q) { // you sit behind it; the rack along its front backs onto the next bench
    const { L } = q, old = ['rustic', 'asian', 'classic'].includes(L.style), y = 0.78;
    if (old) { q.box(...L.wood, 0, 0.7, 0, 1.98, 0.08, 0.88); legs(q, L.dark, 1.86, 0.76, 0.7, 0.1); q.box(...L.wood, 0, 0.18, 0, 1.78, 0.04, 0.6); if (q.r() < 0.4) row(q, wares(q), 0.22, 1.6, 0, 0.3, 0.4); }
    else {
      q.box(...INK, 0, 0, 0.06, 2, 0.08, 0.62); q.box(...(L.strip ? L.stone : ['paint', L.style === 'mid' ? '#a8c8bc' : '#e4e8e8']), 0, 0.08, 0.06, 2, 0.62, 0.7); q.box('paint', L.strip ? '#c8d8e4' : '#2c3034', 0, 0.7, 0, 2, 0.08, 0.9);
      for (const x of [-0.72, -0.24, 0.24, 0.72]) { q.box('paint', L.strip ? '#dce8f0' : L.style === 'mid' ? '#bcd8cc' : '#f4f6f6', x, 0.13, -0.3, 0.44, 0.52, 0.02); q.box(...L.metal, x + 0.14, 0.52, -0.32, 0.1, 0.025, 0.02); } if (L.strip) q.box('glow', L.strip, 0, 0.67, -0.31, 1.94, 0.02, 0.02);
    }
    for (const x of [-0.93, 0.93]) q.box(...(old ? L.dark : L.metal), x, y, 0.32, 0.04, 0.3, 0.18); q.box(...(old ? L.wood : L.metal), 0, 1.08, 0.32, 1.9, 0.025, 0.2); row(q, REAGENTS, 1.105, 1.8, 0.32, 0.3, 0.18);
    const kit = old ? ['flasks', 'burner', 'tubes', 'notes', 'mortar', 'alembic', ...(['west', 'victorian'].includes(q.era) ? ['microscope', 'microscope'] : [])] : ['flasks', 'burner', 'tubes', 'microscope', 'notes', 'screen', 'screen'];
    for (const x of q.few ? [-0.45, 0.45] : [-0.62, 0, 0.62]) { const n = Math.floor(q.r() * kit.length); GEAR[kit.splice(n, 1)[0]](q, x, y, -0.12); }
  },
  fumehood(q) { // a cupboard that draws off fumes; before those, a furnace with a still on it
    const { L } = q, H = L.height;
    if (L.style === 'rustic' || L.style === 'asian') {
      const s = L.stone; q.box(...s, 0, 0, -0.04, 1.9, 0.7, 0.84); q.box(...s, 0, 0.7, -0.38, 1.9, 0.9, 0.16); for (const x of [-0.87, 0.87]) q.box(...s, x, 0.7, -0.12, 0.16, 0.9, 0.6); q.box(...s, 0, 1.6, -0.12, 1.9, 0.3, 0.68); q.box(...s, 0, 1.9, -0.2, 0.8, H - 1.9, 0.5);
      for (const x of [-0.42, 0.42]) { q.box('paint', '#181412', x, 0.14, 0.375, 0.5, 0.36, 0.015); q.box('fire', '#fff', x, 0.15, 0.385, 0.4, 0.16, 0.01); }
      q.shape(...COPPER, q.geo.ball, -0.42, 0.92, 0, 0.5, 0.46, 0.5); q.shape(...COPPER, q.geo.cone, -0.42, 1.24, 0, 0.32, 0.36, 0.32); q.tube(...COPPER, [-0.42, 1.36, 0], [0.12, 1, 0.12], 0.04, 0.025); flask(q, 0.14, 0.7, 0.14, 0.26, true);
      q.shape(...L.metal, q.geo.barrel, 0.52, 0.82, -0.02, 0.34, 0.24, 0.34); q.shape('glow', tone(q, ['#ffb040', '#60e080', '#c070f0']), q.geo.barrel, 0.52, 0.94, -0.02, 0.28, 0.02, 0.28); return;
    }
    const body = L.strip ? L.stone : L.style === 'classic' ? L.wood : ['paint', L.style === 'mid' ? '#a8c8bc' : '#e8ecec'], edge = L.style === 'classic' ? L.dark : L.metal;
    q.box(...body, 0, 0, -0.06, 1.9, 0.72, 0.8); q.box('paint', '#2c3034', 0, 0.72, -0.04, 1.92, 0.05, 0.86); for (const x of [-0.47, 0.47]) { q.box(...edge, x, 0.08, 0.35, 0.88, 0.58, 0.02); q.box(...INK, x * 0.25, 0.32, 0.365, 0.03, 0.16, 0.02); }
    q.box('paint', '#f0f4f0', 0, 0.77, -0.42, 1.8, 1.05, 0.05); for (const x of [-0.92, 0.92]) q.box(...body, x, 0.77, -0.06, 0.07, 1.05, 0.78); q.box(...body, 0, 1.82, -0.06, 1.92, 0.26, 0.8); q.box('glow', L.strip || '#f4fff0', 0, 1.805, -0.1, 1.5, 0.015, 0.2);
    q.box('glass', '#c8e0e8', 0, 1.46, 0.31, 1.76, 0.36, 0.012); q.box(...edge, 0, 1.42, 0.31, 1.78, 0.045, 0.04); q.shape(...L.metal, q.geo.barrel, 0.4, (H + 2.08) / 2, -0.16, 0.34, H - 2.08, 0.34); // the sash, and the pipe out
    q.box('paint', '#e0b030', -0.72, 1.92, 0.345, 0.24, 0.08, 0.01); GEAR.burner(q, -0.5, 0.77, -0.05); GEAR.flasks(q, 0.05, 0.77, -0.08); GEAR.tubes(q, 0.55, 0.77, -0.05);
  },
  skeleton(q) {
    const b = ['paint', '#e8e0c8'], t = (a, c, r0, r1 = r0) => q.tube(...b, a, c, r0, r1), y = 0.12;
    q.shape(...q.L.dark, q.geo.barrel, 0, 0.03, -0.08, 0.6, 0.06, 0.6); q.tube(...q.L.metal, [0, 0.06, -0.1], [0, 1.42, -0.1], 0.016, 0.016);
    for (const s of [-1, 1]) { t([s * 0.1, y, 0], [s * 0.1, y + 0.36, 0.01], 0.024, 0.03); t([s * 0.1, y + 0.37, 0.01], [s * 0.08, y + 0.76, 0], 0.026, 0.034); q.box(...b, s * 0.1, y - 0.03, 0.05, 0.07, 0.035, 0.2); t([s * 0.2, 1.36, 0], [s * 0.25, 1.08, 0.01], 0.024); t([s * 0.25, 1.07, 0.01], [s * 0.26, 0.82, 0.06], 0.018); q.box(...b, s * 0.26, 0.72, 0.07, 0.05, 0.1, 0.025); t([0, 1.38, 0.02], [s * 0.2, 1.37, 0], 0.016); }
    q.box(...b, 0, 0.84, 0, 0.25, 0.1, 0.13); t([0, 0.9, -0.03], [0, 1.46, -0.03], 0.024); for (let i = 0; i < 5; i += q.few ? 2 : 1) q.shape(...b, q.geo.hoop, 0, 1.08 + i * 0.07, 0.01, 0.24 + Math.sin(0.6 + i * 0.5) * 0.08, 0.26, 0.2);
    q.shape(...b, q.geo.ball, 0, 1.58, 0, 0.2, 0.22, 0.23); q.box(...b, 0, 1.45, 0.05, 0.12, 0.06, 0.11); for (const x of [-0.045, 0.045]) q.box(...INK, x, 1.55, 0.095, 0.045, 0.045, 0.02); q.box(...INK, 0, 1.485, 0.106, 0.09, 0.012, 0.005);
  },
  apparatus(q) { // the great machine: a still, a lightning coil, a reactor, or a column of light
    const { L } = q, H = L.height;
    if (L.strip) {
      q.shape(...L.dark, q.geo.barrel, 0, 0.14, 0, 1.8, 0.28, 1.8); q.shape('glow', L.strip, q.geo.barrel, 0, 0.29, 0, 1.3, 0.02, 1.3); q.shape('glow', '#8cf4ff', q.geo.barrel, 0, H / 2, 0, 0.5, H - 0.5, 0.5); q.shape(...L.dark, q.geo.barrel, 0, H - 0.18, 0, 1.4, 0.36, 1.4);
      for (const [y, s] of [[0.75, 1.2], [1.2, 1.5], [1.65, 1.2]]) q.shape(...L.metal, q.geo.hoop, 0, y, 0, s, 1.6, s); for (const a of [0.8, 2.4, 3.9, 5.5]) q.tube(...L.metal, [Math.cos(a) * 0.8, 0.2, Math.sin(a) * 0.8], [Math.cos(a) * 0.6, H - 0.3, Math.sin(a) * 0.6], 0.05, 0.04); return;
    }
    if (L.style === 'rustic' || L.style === 'asian') {
      q.shape(...L.stone, q.geo.barrel, 0, 0.35, 0, 1.4, 0.7, 1.4); q.box('paint', '#181412', 0, 0.1, 0.68, 0.5, 0.4, 0.06); q.box('fire', '#fff', 0, 0.11, 0.715, 0.4, 0.2, 0.01); q.shape(...COPPER, q.geo.sphere, 0, 1.08, 0, 1.2, 1.1, 1.2); for (const y of [0.86, 1.3]) q.shape('paint', '#7c4824', q.geo.hoop, 0, y, 0, 1.12, 0.5, 1.12);
      q.shape(...COPPER, q.geo.cone, 0, 1.86, 0, 0.7, 0.7, 0.7); q.tube(...COPPER, [0, 2.12, 0], [0.62, 1.75, 0.5], 0.07, 0.05); q.tube(...COPPER, [0.62, 1.75, 0.5], [0.74, 0.7, 0.74], 0.05, 0.035); q.shape('planks', '#a87c50', q.geo.barrel, 0.75, 0.3, 0.75, 0.42, 0.6, 0.42); q.shape('glow', '#60e080', q.geo.barrel, 0.75, 0.6, 0.75, 0.34, 0.02, 0.34); return;
    }
    if (L.style === 'classic') {
      q.box(...L.dark, 0, 0, 0, 1.7, 0.12, 1.7); q.box(...L.wood, 0, 0.12, 0, 1.5, 0.24, 1.5); for (let i = 0; i < 4; i++) q.shape(...COPPER, q.geo.hoop, 0, 0.44 + i * 0.07, 0, 1.2, 0.7, 1.2); q.shape(...COPPER, q.geo.barrel, 0, 1.06, 0, 0.34, 1.4, 0.34); for (let i = 0; i < 9; i++) q.shape('paint', '#8c5028', q.geo.barrel, 0, 0.5 + i * 0.14, 0, 0.36, 0.03, 0.36);
      q.shape('paint', '#d0d4d8', q.geo.sphere, 0, 1.86, 0, 0.84, 0.3, 0.84); for (let i = 0; i < 6; i++) { const a = i * 1.05 + q.r(), at = [Math.cos(a) * 0.4, 1.86, Math.sin(a) * 0.4], on = [Math.cos(a + 0.2) * 0.62, 1.94 + q.r() * 0.2, Math.sin(a + 0.2) * 0.62]; q.tube('glow', '#c8dcff', at, on, 0.018, 0.012); q.spike('glow', '#a8c4ff', on, [Math.cos(a - 0.1) * 0.86, 1.6 + q.r() * 0.6, Math.sin(a - 0.1) * 0.86], 0.014); }
      for (const [x, z] of [[-0.6, 0.6], [0.6, 0.6]]) { q.shape(...L.metal, q.geo.barrel, x, 0.52, z, 0.2, 0.32, 0.2); q.shape('paint', '#e8e4d8', q.geo.ball, x, 0.74, z, 0.13, 0.13, 0.13); } return;
    }
    const skin = L.style === 'mid' ? ['paint', '#b8c8c4'] : STEEL;
    q.shape('paint', '#3c4248', q.geo.barrel, 0, 0.06, 0, 1.8, 0.12, 1.8); q.shape('paint', '#e0b030', q.geo.barrel, 0, 0.125, 0, 1.6, 0.01, 1.6); q.shape('paint', '#4c5258', q.geo.barrel, 0, 0.13, 0, 1.45, 0.02, 1.45); for (const a of [0.8, 2.4, 3.9, 5.5]) q.tube(...L.metal, [Math.cos(a) * 0.68, 0.1, Math.sin(a) * 0.68], [Math.cos(a) * 0.46, 0.8, Math.sin(a) * 0.46], 0.06, 0.06);
    q.shape(...skin, q.geo.sphere, 0, 1.2, 0, 1.4, 1.4, 1.4); for (const y of [0.84, 1.56]) q.shape(...L.metal, q.geo.hoop, 0, y, 0, 1.26, 1.6, 1.26); q.shape(...L.metal, q.geo.disc, 0, 1.24, 0.66, 0.56, 0.56, 0.12); q.shape('glow', L.style === 'mid' ? '#70f0a0' : '#70d8ff', q.geo.disc, 0, 1.24, 0.725, 0.4, 0.4, 0.02);
    for (const s of [-1, 1]) { q.tube(...L.metal, [s * 0.6, 1.4, 0], [s * 0.86, 1.6, 0], 0.09, 0.09); q.tube(...L.metal, [s * 0.86, 1.6, 0], [s * 0.86, H, 0], 0.09, 0.09); } q.shape(...L.metal, q.geo.barrel, 0, (H + 1.8) / 2, 0, 0.36, H - 1.8, 0.36);
    q.box('paint', '#34383c', 0.62, 0.1, 0.66, 0.4, 0.62, 0.3); for (let i = 0; i < 4; i++) q.box('glow', ['#ff5a3c', '#ffc83c', '#5cf08c', '#5cc8f0'][i], 0.5 + i * 0.08, 0.56, 0.815, 0.045, 0.045, 0.01);
  },

  // Gun range and hardware
  lane(q) { // a booth: you stand in front of it and fire over the shelf
    const { L } = q; for (const s of [-1, 1]) { q.box('paint', '#59636b', s * 0.475, 0, 0, 0.05, 1.42, 0.9); q.box(...L.metal, s * 0.475, 0, 0.44, 0.06, 1.44, 0.03); }
    q.box('paint', '#3c444c', 0, 0, -0.24, 0.9, 0.7, 0.05); q.box(...L.wood, 0, 0.7, -0.06, 0.9, 0.05, 0.6); q.box('paint', '#e8c030', 0, 0.56, -0.205, 0.24, 0.12, 0.02);
    if (q.r() < 0.6) q.good(tone(q, PISTOLS), -0.14, 0.77, 0.04, flat); if (q.r() < 0.7) q.good('ammo', 0.27, 0.75, -0.1, { tint: tone(q, AMMO), size: 0.9 });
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
  records(q) { // two rows of bins full of sleeves
    const { L } = q; q.box(...L.dark, 0, 0, 0, 1.8, 0.1, 0.8); q.box(...L.wood, 0, 0.1, 0, 1.94, 0.46, 0.94); q.box(...L.dark, 0, 0.56, 0, 1.94, 0.02, 0.94);
    for (const s of [-1, 1]) { q.box(...L.wood, 0, 0.58, s * 0.45, 1.94, 0.16, 0.04); for (const x of [-0.95, -0.475, 0, 0.475, 0.95]) q.box(...L.wood, x, 0.58, s * 0.23, 0.03, 0.2, 0.42); }
    for (const s of [-1, 1]) for (const x of [-0.71, -0.237, 0.237, 0.71]) for (let n = q.few ? 3 : 6; n--;) if (q.r() < 0.92) sleeve(q, x, 0.58 + q.r() * 0.03, s * (0.39 - n * (q.few ? 0.12 : 0.062)), s, n > 0);
  },
  jukebox(q) { q.box('paint', '#7c3c24', 0, 0, -0.08, 0.86, 1.12, 0.62); q.shape('paint', '#7c3c24', q.geo.disc, 0, 1.12, -0.08, 0.86, 0.86, 0.62); for (const [s, c] of [[0.8, '#ffb040'], [0.66, '#ff5080'], [0.5, '#60d8f0']]) { q.shape('glow', c, q.geo.disc, 0, 1.12, 0.24 + (0.8 - s) * 0.05, s, s, 0.02); for (const x of [-1, 1]) q.box('glow', c, x * s / 2 * 0.93, 0.2, 0.24, 0.05, 0.92, 0.02); } q.box('paint', '#e8dcc0', 0, 0.62, 0.26, 0.4, 0.3, 0.02); q.box('paint', '#d4d8dc', 0, 0.16, 0.25, 0.44, 0.34, 0.02); },
  piano(q) { const m = ['timber', '#6a3c28']; q.box(...m, 0, 0, -0.24, 1.7, 1.1, 0.42); q.box(...m, 0, 0.56, 0.1, 1.7, 0.1, 0.36); q.box('paint', '#f4f0e4', 0, 0.66, 0.16, 1.5, 0.02, 0.18); for (let i = 0; i < 15; i++) if (![2, 6, 9, 13].includes(i)) q.box('paint', '#1c1c20', -0.7 + i * 0.1, 0.68, 0.12, 0.05, 0.02, 0.1); for (const x of [-0.78, 0.78]) q.box(...m, x, 0, 0.2, 0.09, 0.56, 0.09); q.box('paint', '#f0e8d0', 0, 0.86, -0.01, 0.4, 0.26, 0.02); },
  tv(q) { const { L, era } = q; q.box(...L.dark, 0, 0, -0.1, 0.9, 0.42, 0.56); if (era === 'modern' || era === 'future') { q.box('paint', '#1c1e22', 0, 0.48, -0.1, 0.96, 0.56, 0.04); q.box('glow', '#7cacd0', 0, 0.51, -0.075, 0.9, 0.5, 0.01); } else if (MID.includes(era) || era === 'nineties') { q.box(...(MID.includes(era) ? L.wood : ['paint', '#2c2c30']), 0, 0.42, -0.1, 0.74, 0.54, 0.5); q.box('glow', '#90b0b8', -0.06, 0.5, 0.155, 0.48, 0.38, 0.01); } else { q.shape('paint', '#7c5c8c', q.geo.barrel, 0, 0.6, -0.1, 0.2, 0.36, 0.2); q.box(...L.wood, 0.26, 0.42, -0.1, 0.22, 0.16, 0.3); } },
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
  statue(q) { const { L } = q, s = [L.stone[0], '#b8b4a8']; if (['west', 'modern', 'fifties', 'seventies', 'nineties', 'future'].includes(q.era)) return DRAW.machine(q); q.box(...s, 0, 0, 0, 0.8, 0.4, 0.8); q.shape(...s, q.geo.cone, 0, 0.95, 0, 0.62, 1.2, 0.5); q.box(...s, 0, 1, 0, 0.5, 0.3, 0.28); q.shape(...s, q.geo.ball, 0, 1.5, 0, 0.26, 0.32, 0.28); if (q.era !== 'japan') { q.box(...s, 0, 0.5, 0.26, 0.08, 0.72, 0.05); q.box(...s, 0, 1.12, 0.26, 0.28, 0.06, 0.05); } },
  coffin(q) {
    const { L } = q, s = [L.stone[0], '#a8a498']; if (['future', 'nineties'].includes(q.era)) { q.box(...L.dark, 0, 0, 0, 0.84, 0.3, 1.86); q.shape('glow', '#3c9cb0', q.geo.ball, 0, 0.36, 0, 0.68, 0.5, 1.6); return; }
    q.box(...s, 0, 0, 0, 0.9, 0.12, 1.9); q.box(...s, 0, 0.12, 0, 0.74, 0.44, 1.72); const slip = q.r() < 0.35 ? 0.08 : 0; q.box(...s, slip, 0.56, slip * 0.6, 0.84, 0.12, 1.82); q.box(...s, slip, 0.68, slip * 0.6 + 0.1, 0.1, 0.03, 1); q.box(...s, slip, 0.68, slip * 0.6 - 0.2, 0.42, 0.03, 0.1);
  },
  altar(q) { const { L } = q, s = [L.stone[0], '#b4aea0']; q.box(...s, 0, 0, 0, 1.9, 0.12, 0.92); q.box(...s, 0, 0.12, 0, 1.5, 0.56, 0.6); q.box(...s, 0, 0.68, 0, 1.76, 0.1, 0.78); q.box('paint', L.cloth[0], 0, 0.785, 0, 0.6, 0.01, 0.8); q.box('paint', L.cloth[0], 0, 0.36, 0.4, 0.6, 0.42, 0.01); for (const x of [-0.6, 0.6]) { q.shape('paint', '#f0e8d0', q.geo.barrel, x, 0.92, 0, 0.09, 0.28, 0.09); q.shape('fire', '#fff', q.geo.cone, x, 1.12, 0, 0.05, 0.12, 0.05); } },
  throne(q) { const { L } = q, m = L.style === 'future' || q.era === 'nineties' ? L.dark : L.stone; q.box(...m, 0, 0, 0, 0.98, 0.16, 0.98); q.box(...m, 0, 0.16, -0.05, 0.8, 0.34, 0.7); q.box('paint', L.cloth[0], 0, 0.5, 0, 0.62, 0.07, 0.56); q.box(...m, 0, 0.16, -0.38, 0.88, 1.6, 0.16); q.box('paint', L.cloth[0], 0, 0.6, -0.295, 0.56, 0.9, 0.02); for (const x of [-0.36, 0.36]) { q.box(...m, x, 0.5, -0.02, 0.14, 0.26, 0.66); q.shape('paint', '#c8a040', q.geo.ball, x, 1.8, -0.38, 0.16, 0.16, 0.16); } if (L.strip) q.box('glow', L.strip, 0, 1.6, -0.29, 0.7, 0.05, 0.02); },
  campfire(q) { if (['modern', 'fifties', 'seventies', 'nineties', 'future'].includes(q.era)) { q.box('paint', '#c8502c', 0, 0, 0, 0.4, 0.34, 0.3); q.box('glow', q.L.light, 0, 0.34, 0, 0.3, 0.2, 0.2); q.box('paint', '#34363a', 0, 0.54, 0, 0.36, 0.05, 0.26); return; } for (let i = 0; i < 9; i++) { const a = i * 0.7; q.shape('rock', '#8c8880', q.geo.ball, Math.cos(a) * 0.36, 0.07, Math.sin(a) * 0.36, 0.2, 0.17, 0.2); } for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; q.tube('timber', '#4c3426', [Math.cos(a) * 0.3, 0.05, Math.sin(a) * 0.3], [0, 0.26, 0], 0.05, 0.04); } for (let i = 0; i < 6; i++) q.shape('fire', '#fff', q.geo.cone, (q.r() - 0.5) * 0.24, 0.28 + q.r() * 0.08, (q.r() - 0.5) * 0.24, 0.17, 0.34 + q.r() * 0.26, 0.17); },
  minecart(q) { for (const z of [-0.3, 0.3]) q.box('paint', '#5c5450', 0, 0.02, z, 2, 0.05, 0.06); for (const x of [-0.75, -0.25, 0.25, 0.75]) q.box('timber', '#6c4c34', x, 0, 0, 0.14, 0.03, 0.86); for (const x of [-0.45, 0.45]) for (const z of [-0.3, 0.3]) q.shape('paint', '#3c3a3a', q.geo.wheel, x, 0.17, z, 0.26, 0.26, 0.07); q.box('paint', '#54504c', 0, 0.22, 0, 1.4, 0.08, 0.66); for (const z of [-0.34, 0.34]) q.box('corrugated', '#8c6c54', 0, 0.28, z, 1.46, 0.44, 0.05); for (const x of [-0.72, 0.72]) q.box('corrugated', '#8c6c54', x, 0.28, 0, 0.05, 0.44, 0.7); for (let i = 0; i < 10; i++) q.shape('rock', i % 3 ? '#8c7c68' : '#e0b040', q.geo.ball, -0.55 + (i % 5) * 0.27, 0.68, i < 5 ? -0.14 : 0.14, 0.32, 0.26, 0.3); },
  console(q) {
    const { L } = q;
    if (q.level.kind === 'military') {
      for (const x of [-0.79, 0.79]) q.box(...L.wood, x, 0, 0, 0.27, 0.68, 0.79);
      q.box(...INK, 0, 0.64, 0, 1.94, 0.08, 0.88);
      for (const side of [-1, 1]) {
        const x = side * 0.45;
        q.box(...L.metal, x, 0.72, -0.26, 0.09, 0.22, 0.09);
        q.box(...INK, x, 0.84, -0.27, 0.87, 0.52, 0.085);
        q.panel(side < 0 ? 'ops' : 'chart', q.name, x, 0.88, -0.22, 0.81, 0.44);
        q.box(...L.metal, x, 0.72, 0.16, 0.56, 0.028, 0.23);
        for (let i = 0; i < 4; i++) q.box(...INK, x, 0.748, 0.09 + 0.05 * i, 0.52, 0.01, 0.036);
        q.box('glow', '#67f0ce', x + 0.36, 0.72, 0.19, 0.045, 0.02, 0.045);
      }
      return;
    }
    q.box(...L.metal, 0, 0, -0.06, 1.88, 0.62, 0.7); q.box('paint', '#34383c', 0, 0.62, 0, 1.88, 0.06, 0.82); q.box(...L.metal, 0, 0.68, -0.32, 1.88, 0.5, 0.2); for (let i = 0; i < 3; i++) q.box('glow', ['#5cd88c', '#ffb84c', '#5cc8f0'][(i + (q.r() * 3 | 0)) % 3], -0.6 + i * 0.6, 0.76, -0.215, 0.44, 0.32, 0.01); for (let i = 0; i < 16; i++) q.box(q.r() < 0.3 ? 'glow' : 'paint', tone(q, ['#f05c3c', '#f0d04c', '#e8e8e0', '#5cc86c']), -0.8 + i * 0.105, 0.68, 0.14 + (i % 2) * 0.12, 0.06, 0.03, 0.06); },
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
  banner(q) {
    if (['Smithy', 'Armory', 'Guardhouse', 'Watch House', 'Tavern', 'Inn', 'Castle Dungeon'].includes(q.name) && q.r() < 0.5) { // crossed blades behind a shield
      const what = tone(q, ['sword', 'axe']); for (const s of [-1, 1]) q.good(what, -s * 0.27, 1.24, -0.46 + s * 0.015, { roll: -s * 0.72 }); q.good(tone(q, ['shield', 'buckler']), 0, 1.36, -0.4, { tint: tone(q, HERALD), size: 0.85 }); return;
    }
    const c = tone(q, q.L.cloth.slice(0, 2)); q.box(...q.L.dark, 0, 2.2, -0.44, 0.76, 0.05, 0.05); q.box('paint', c, 0, 1.2, -0.46, 0.62, 1, 0.02); q.box('paint', q.L.cloth[2], 0, 1.55, -0.445, 0.24, 0.34, 0.01); for (const x of [-0.27, 0.27]) q.box('paint', q.L.cloth[2], x, 1.2, -0.445, 0.04, 1, 0.01);
  },
  picture(q) {
    if (q.L.cinema) return q.panel('poster', q.r() < 0.5, 0, 1.04, -0.47, 0.9, 1.27);
    const { L, name } = q, r = q.r();
    if (L.style === 'asian') { q.box('paint', '#f0e8d0', 0, 1.05, -0.47, 0.36, 0.95, 0.02); q.box('paint', '#34302c', 0.02, 1.35, -0.455, 0.1, 0.36, 0.01); q.box('paint', '#b03428', 0.08, 1.2, -0.455, 0.07, 0.07, 0.01); return; }
    if (q.level.kind === 'lab' && r < 0.7) { // a table of the elements, or the solar system
      const dark = r > 0.4; q.box('paint', dark ? '#1c2844' : '#f4f0e4', 0, 1.2, -0.48, 0.94, 0.66, 0.012);
      if (dark) { q.shape('paint', '#f0c040', q.geo.disc, -0.36, 1.53, -0.47, 0.16, 0.16, 0.006); for (let i = 0; i < 6; i++) q.shape('paint', ['#b0a090', '#e0b070', '#5c90c8', '#c85c3c', '#d8b088', '#e0d090'][i], q.geo.disc, -0.22 + i * 0.12, 1.53 + Math.sin(i * 2) * 0.12, -0.47, 0.04 + (i % 4) * 0.02, 0.04 + (i % 4) * 0.02, 0.006); }
      else for (let i = 0; i < 10; i++) for (let j = 0; j < 5; j++) if (j > 1 || i < 1 + j || i > 8 - j * 2) q.slab('paint', ['#d86c5c', '#e0a848', '#8cb464', '#5c9cc8', '#a078b8'][(i < 2 ? 0 : i < 5 ? 1 : i < 7 ? 2 : i < 9 ? 3 : 4)], -0.387 + i * 0.086, 1.73 - j * 0.1, -0.472, 0.074, 0.084, 0.004);
      return;
    }
    if (ARMS.includes(name) && r < 0.75) { // kit on a hanger, a rifle on a plaque, or a target
      if (r < 0.3) { q.box(...L.metal, 0, 1.83, -0.44, 0.5, 0.025, 0.06); q.good('vest', 0, 1.34, -0.42, { tint: tone(q, ['#8c8060', '#5c6440', '#34383c']) }); }
      else if (r < 0.55) { q.box(...L.wood, 0, 1.3, -0.47, 0.98, 0.42, 0.03); q.good(tone(q, ['winchester', 'ak', 'shotgun']), 0, 1.42, -0.43, { size: 1.05 }); }
      else { q.box('paint', '#f4f0e4', 0, 1.1, -0.48, 0.56, 0.84, 0.012); q.box(...INK, 0, 1.16, -0.471, 0.34, 0.42, 0.006); q.box(...INK, 0, 1.6, -0.471, 0.16, 0.2, 0.006); q.shape('paint', '#f4f0e4', q.geo.disc, 0, 1.38, -0.466, 0.2, 0.2, 0.006); q.shape('paint', '#c83428', q.geo.disc, 0, 1.38, -0.462, 0.08, 0.08, 0.006); }
      return;
    }
    if (['Hardware Store', 'Garage', 'Blacksmith'].includes(name) && r < 0.7) { q.box(...L.wood, 0, 1.96, -0.46, 0.9, 0.05, 0.05); spread(q, [['tool-shovel', { roll: Math.PI, up: 0.9 }], [tone(q, ['tool-hoe', 'tool-pickaxe']), { up: 0.2 }], ['tool-axe', { up: 0.3 }]], 1.05, 0.9, -0.42); return; }
    if (name === 'Saloon' && r < 0.6) { for (const s of [-1, 1]) q.good('winchester', 0, 1.42, -0.45 + s * 0.02, { roll: s * 0.45, yaw: s < 0 ? Math.PI : 0 }); q.good('hat', 0, 1.5, -0.38, { pitch: 1.2, tint: '#5c3a24' }); return; }
    if (['Grocery', 'Market', 'Gas Station', 'Mall', 'Hardware Store'].includes(name) && L.style !== 'rustic' && r < 0.7) { // a sale poster
      const c = tone(q, ['#c83c2c', '#2c6ca8', '#e0a828', '#3c8c4c']); q.box('paint', '#f4f0e4', 0, 1.15, -0.48, 0.62, 0.86, 0.012); q.box('paint', c, 0, 1.7, -0.471, 0.56, 0.26, 0.006); q.shape('paint', '#fcd840', q.geo.disc, 0, 1.46, -0.468, 0.36, 0.36, 0.008); q.shape('paint', c, q.geo.disc, 0, 1.46, -0.462, 0.24, 0.24, 0.008); for (const [y, w] of [[1.8, 0.4], [1.24, 0.44], [1.19, 0.3]]) q.box('paint', y > 1.7 ? '#f4f0e4' : '#3c3c40', 0, y, -0.464, w, 0.035, 0.004); return;
    }
    const w = 0.5 + r * 0.26, h = 0.4 + q.r() * 0.2, y = 1.45, strip = L.strip, mat = strip ? 'glow' : 'paint'; q.box(...(L.style === 'classic' ? ['paint', '#b08c40'] : L.dark), 0, y - 0.05, -0.475, w + 0.1, h + 0.1, 0.04);
    const [sky, haze, hill, field, sun] = tone(q, strip ? [['#142c4c', '#2c6c8c', '#184058', '#0c2434', '#5ff0ff'], ['#2c1c4c', '#6c3c8c', '#3c2460', '#1c1030', '#ffb060']] : [['#7ca4c4', '#c8d8d8', '#6c8878', '#7c9450', '#f8f0d0'], ['#c87c58', '#e8b880', '#7c5868', '#4c4450', '#f8e0a0'], ['#8ca0ac', '#d0d0c4', '#54707c', '#c0a868', '#f4f4ec']]);
    const at = (x, z, ww, hh, c, up) => q.box(mat, c, x, y + up, z, ww, hh, 0.006); at(0, -0.452, w, h, sky, 0); at(0, -0.449, w, h * 0.3, haze, h * 0.3); at(w * 0.18, -0.446, w * 0.64, h * 0.2, hill, h * 0.28); at(-w * 0.24, -0.446, w * 0.52, h * 0.1, hill, h * 0.28); at(0, -0.443, w, h * 0.3, field, 0); at(-w * 0.2, -0.44, w * 0.12, h * 0.16, strip ? '#e8f4ff' : '#a8503c', h * 0.22); at(w * 0.28, -0.44, w * 0.05, h * 0.3, hill, h * 0.2); q.shape(mat, sun, q.geo.disc, -w * 0.24, y + h * 0.78, -0.446, h * 0.17, h * 0.17, 0.006);
  },
  window(q) { const { L } = q, sky = L.sky || (L.strip ? '#243c6c' : L.style === 'asian' ? '#f8ecc8' : '#c4e0f0'), w = L.style === 'plain' || L.strip ? 0.96 : 0.78; q.box('glow', sky, 0, 1.15, -0.485, w, 0.95, 0.01); if (L.strip) for (let i = 0; i < 5; i++) q.box('glow', '#e8f4ff', (q.r() - 0.5) * w * 0.9, 1.2 + q.r() * 0.8, -0.478, 0.02, 0.02, 0.004); const t = L.trim || L.dark; for (const x of [-w / 2, w / 2]) q.box(...t, x, 1.1, -0.46, 0.07, 1.05, 0.08); q.box(...t, 0, 2.08, -0.46, w + 0.14, 0.08, 0.1); q.box(...t, 0, 1.08, -0.44, w + 0.18, 0.07, 0.14); q.box(...t, 0, 1.12, -0.47, 0.04, 0.98, 0.04); if (L.style !== 'plain') for (const y of L.style === 'asian' ? [1.38, 1.62, 1.86] : [1.6]) q.box(...t, 0, y, -0.47, w, 0.035, 0.04); if (['classic', 'mid', 'rustic'].includes(L.style) && q.r() < 0.7) for (const s of [-1, 1]) q.box('paint', L.cloth[1], s * (w / 2 + 0.02), 1.1, -0.42, 0.18, 1.02, 0.05); },
  mirror(q) { q.box(...q.L.dark, 0, 1.0, -0.47, 0.7, 0.96, 0.03); q.box('glass', '#c8dce4', 0, 1.05, -0.45, 0.6, 0.86, 0.01); },
  neon(q) { const c = tone(q, ['#ff50a0', '#40e0ff', '#ffc040', '#70ff90']), d = tone(q, ['#ff50a0', '#40e0ff', '#ffc040']); if (q.r() < 0.5) { q.shape('glow', c, q.geo.ring, 0, 1.75, -0.45, 0.6, 0.6, 0.6); q.box('glow', d, 0, 1.73, -0.45, 0.32, 0.04, 0.03); } else { for (const y of [1.5, 1.96]) q.box('glow', c, 0, y, -0.45, 0.8, 0.04, 0.03); for (let i = 0; i < 4; i++) q.box('glow', d, -0.27 + i * 0.18, 1.6, -0.45, 0.04, 0.28, 0.03); } },
  pipe(q) { const c = tone(q, ['#7c6c54', '#6c746c', '#8c5c44']); q.shape('paint', c, q.geo.barrel, -0.2, q.L.height / 2, -0.38, 0.17, q.L.height, 0.17); q.shape('paint', shade(c, 0.85), q.geo.barrel, 0.08, q.L.height / 2, -0.42, 0.1, q.L.height, 0.1); for (const y of [0.6, 1.7]) q.box('paint', '#3c3c38', -0.06, y, -0.42, 0.5, 0.06, 0.14); },
  board(q) {
    const { L } = q;
    if (q.level.kind === 'lab') { // worked all over in chalk or pen
      const pen = ['modern', 'nineties'].includes(q.era); q.box(...L.dark, 0, 1.02, -0.47, 0.98, 0.9, 0.03); q.box(L.strip ? 'glow' : 'paint', L.strip ? '#1c4c6c' : pen ? '#f4f6f4' : '#24443a', 0, 1.07, -0.45, 0.9, 0.8, 0.01); q.box(...L.wood, 0, 1.02, -0.42, 0.9, 0.03, 0.08);
      for (let i = 0; i < 6; i++) for (let x = -0.38; x < 0.3;) { const w = 0.03 + q.r() * 0.13; if (q.r() < 0.75) q.box(L.strip ? 'glow' : 'paint', L.strip ? '#8cf4ff' : pen ? tone(q, ['#2c4c8c', '#2c4c8c', '#c83c2c']) : '#e8ece4', x + w / 2, 1.16 + i * 0.11 + (q.r() < 0.3 ? 0.02 : 0), -0.443, w, 0.014, 0.004); x += w + 0.03; }
      return;
    }
    q.box(...L.dark, 0, 1.05, -0.47, 0.96, 0.82, 0.03); q.box(L.strip ? 'glow' : 'paint', L.strip ? '#1c4c6c' : ['modern', 'nineties'].includes(q.era) ? '#f4f6f4' : '#c09c6c', 0, 1.1, -0.45, 0.86, 0.72, 0.01); for (let i = 0; i < 5; i++) q.box('paint', tone(q, ['#f0e8cc', '#e8c86c', '#c8dce4']), -0.3 + q.r() * 0.6, 1.16 + q.r() * 0.44, -0.44, 0.15, 0.18, 0.01);
  },

  // On the ceiling
  lamp(q) {
    const { L } = q, H = L.height, c = q.glow;
    if (L.fitting === 'pendant' && q.flush) {
      q.shape('paint', L.accent, q.geo.barrel, 0, H - 0.045, 0, 0.58, 0.09, 0.58);
      q.shape('glow', c, q.geo.barrel, 0, H - 0.11, 0, 0.47, 0.06, 0.47);
      return;
    }
    if (L.fitting === 'pendant') {
      q.box(...L.dark, 0, H - 0.46, 0, 0.035, 0.46, 0.035);
      q.shape('paint', L.accent, q.geo.dome, 0, H - 0.57, 0, 0.72, 0.45, 0.72);
      q.shape(...L.dark, q.geo.barrel, 0, H - 0.57, 0, 0.74, 0.04, 0.74);
      q.shape('glow', c, q.geo.ball, 0, H - 0.59, 0, 0.68, 0.12, 0.68);
      return;
    }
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

  // Factory machines. Painted bodies take a colour from the look's `gear`; frames are its `steel`, warnings its `rail`.
  press(q) {
    const { steel, rail, gear } = works(q), m = q.L.metal;
    q.box(...gear, 0, 0, 0, 1.8, 0.72, 1.6); warning(q, 0, 0.52, 0.81, 1.8, 0.14);
    q.box(...m, 0, 0.72, 0, 1.24, 0.1, 1.1); q.box(...INK, 0, 0.82, 0, 0.6, 0.08, 0.6);
    for (const x of [-0.74, 0.74]) { q.box(...gear, x, 0.72, -0.1, 0.28, 1.8, 1.1); q.shape(...m, q.geo.barrel, x * 0.72, 1.5, 0.3, 0.1, 1.7, 0.1); }
    q.box(...gear, 0, 2.4, -0.05, 1.8, 0.8, 1.4); q.box(...steel, 0, 3.2, -0.05, 1.5, 0.1, 1.1);
    q.shape(...m, q.geo.barrel, 0, 2.1, 0, 0.36, 0.7, 0.36); q.box(...steel, 0, 1.62, 0, 1.06, 0.18, 0.9);
    q.shape(...steel, q.geo.disc, -0.42, 2.8, 0.7, 0.62, 0.62, 0.1); q.shape(...rail, q.geo.disc, -0.42, 2.8, 0.76, 0.16, 0.16, 0.06);
    q.box(...INK, 0.76, 1.06, 0.5, 0.2, 0.42, 0.14); for (let i = 0; i < 3; i++) q.box('glow', ['#5cf08c', '#ffc83c', '#ff5a3c'][i], 0.76, 1.14 + i * 0.11, 0.575, 0.07, 0.06, 0.01);
  },
  vat(q) { // a ladle of molten metal in its cradle
    const { steel, rail } = works(q), iron = ['paint', '#4c4844'];
    q.box(...steel, 0, 0, 0, 1.84, 0.12, 1.5); for (const x of [-0.86, 0.86]) { q.box(...steel, x, 0.12, 0, 0.14, 2.1, 0.3); q.box(...rail, x, 0.12, 0, 0.16, 0.5, 0.32); }
    q.shape(...iron, q.geo.barrel, 0, 0.62, 0, 1.24, 0.76, 1.24); q.shape(...iron, q.geo.barrel, 0, 1.24, 0, 1.42, 0.6, 1.42);
    for (const y of [0.92, 1.56]) q.shape(...steel, q.geo.barrel, 0, y, 0, 1.52, 0.13, 1.52);
    q.shape('fire', '#ffffff', q.geo.barrel, 0, 1.63, 0, 1.3, 0.03, 1.3); q.box(...iron, 0, 1.46, 0.76, 0.34, 0.14, 0.3); q.box('fire', '#ffffff', 0, 1.6, 0.76, 0.18, 0.02, 0.3);
    for (const x of [-0.76, 0.76]) q.shape(...steel, sideways(q.geo.disc), x, 1.3, 0, 0.24, 0.3, 0.3);
    q.box(...steel, 0, 2.22, 0, 1.86, 0.14, 0.3);
  },
  boiler(q) {
    const { steel, rail, gear } = works(q), tank = sideways(q.geo.disc);
    for (const x of [-0.8, 0.8]) q.box(...steel, x, 0, 0, 0.3, 0.6, 1.3);
    q.shape(...gear, tank, 0, 1.16, 0, 2.3, 1.56, 1.56); for (const x of [-1.15, 1.15]) q.shape(...gear, q.geo.oval, x, 1.16, 0, 0.5, 1.54, 1.54);
    for (const x of [-0.98, -0.3, 0.38, 1.04]) q.shape(...steel, tank, x, 1.16, 0, 0.07, 1.62, 1.62);
    q.box(...INK, 0.72, 0.5, 0.72, 0.62, 0.56, 0.12); q.box('fire', '#ffffff', 0.72, 0.6, 0.785, 0.4, 0.26, 0.01); for (let i = 0; i < 4; i++) q.box(...INK, 0.57 + i * 0.1, 0.58, 0.79, 0.03, 0.3, 0.02);
    q.shape(...steel, q.geo.barrel, -0.7, 2.4, -0.1, 0.4, 1.2, 0.4); q.shape(...INK, q.geo.barrel, -0.7, 3, -0.1, 0.5, 0.1, 0.5);
    for (const [x, d] of [[-0.02, 0.24], [0.28, 0.16]]) { q.shape(...q.L.metal, q.geo.disc, x, 1.5, 0.74, d + 0.05, d + 0.05, 0.08); q.shape('paint', '#f4f0e4', q.geo.disc, x, 1.5, 0.785, d, d, 0.01); q.box(...INK, x + 0.02, 1.5, 0.792, 0.02, d * 0.4, 0.005); }
    q.shape(...rail, q.geo.disc, -0.6, 1.02, 0.84, 0.36, 0.36, 0.05); q.shape(...q.L.metal, q.geo.barrel, 0.5, 2.1, 0, 0.12, 0.5, 0.12); q.shape(...rail, q.geo.barrel, 0.5, 2.36, 0, 0.28, 0.06, 0.28);
  },
  post(q) {
    const { steel, rail } = works(q), top = (q.level.deck?.height || q.L.height) - 0.26;
    q.box(...steel, 0, 0, 0, 0.56, 0.05, 0.56); q.box(...steel, 0, 0, 0, 0.1, top, 0.26); for (const z of [-0.15, 0.15]) q.box(...steel, 0, 0, z, 0.32, top, 0.05); q.box(...steel, 0, top - 0.08, 0, 0.6, 0.08, 0.6);
    for (let i = 0; i < 4; i++) q.box(...(i % 2 ? INK : rail), 0, 0.2 + i * 0.24, 0, 0.36, 0.24, 0.38);
  },
  conveyor(q) {
    const { steel, rail } = works(q), gear = ['paint', (q.L.gear || ['#2f5c80'])[0]]; // the sections of a belt match
    for (const x of [-0.7, 0.7]) for (const z of [-0.36, 0.36]) q.box(...steel, x, 0, z, 0.08, 0.6, 0.08);
    for (const z of [-0.42, 0.42]) q.box(...gear, 0, 0.58, z, 2, 0.16, 0.06); q.box(...INK, 0, 0.64, 0, 2, 0.06, 0.78); q.box(...rail, 0.86, 0.5, 0.46, 0.16, 0.18, 0.04);
    for (let i = 0; i < 6; i++) q.box('paint', '#3c4046', -0.83 + i * 0.333, 0.7, 0, 0.03, 0.008, 0.76);
    for (const x of [-0.5, 0.42]) {
      const r = q.r(), a = x + (q.r() - 0.5) * 0.2; if (r < 0.2) continue;
      if (r < 0.5) { q.box(...(q.era === 'future' ? ['composite', '#e0e6ec'] : q.era === 'victorian' ? ['planks', '#b08860'] : ['paint', '#b89468']), a, 0.7, 0, 0.5, 0.36, 0.44); q.box('paint', '#e4dcc4', a, 1.06, 0, 0.08, 0.005, 0.44); }
      else if (r < 0.75) { q.box(...q.L.metal, a, 0.7, 0, 0.5, 0.16, 0.4); q.shape(...steel, q.geo.barrel, a, 0.94, 0, 0.26, 0.2, 0.26); }
      else for (const z of [-0.2, 0.2]) q.shape(...q.L.metal, sideways(q.geo.disc), a, 0.84, z, 0.56, 0.26, 0.26);
    }
  },
  lathe(q) {
    const { steel, rail, gear } = works(q), m = q.L.metal, along = sideways(q.geo.disc);
    for (const [x, w] of [[-0.62, 0.62], [0.68, 0.46]]) q.box(...gear, x, 0, -0.04, w, 0.68, 0.62); q.box(...steel, 0, 0.62, -0.04, 1.88, 0.18, 0.56); q.box(...gear, 0, 0.3, -0.28, 1.5, 0.34, 0.06);
    q.box(...gear, -0.64, 0.8, -0.06, 0.52, 0.52, 0.52); q.shape(...m, along, -0.32, 1.08, -0.04, 0.14, 0.42, 0.42); q.shape(...m, along, 0.12, 1.08, -0.04, 0.8, 0.14, 0.14);
    q.box(...gear, 0.68, 0.8, -0.04, 0.3, 0.38, 0.32); q.shape(...rail, along, 0.88, 1.06, -0.04, 0.05, 0.26, 0.26); q.box(...steel, 0.14, 0.8, 0.1, 0.32, 0.18, 0.5); q.shape(...m, q.geo.disc, 0.14, 0.72, 0.38, 0.24, 0.24, 0.05);
    q.tube(...steel, [0.1, 0.6, -0.28], [0.1, 1.4, -0.22], 0.02, 0.02); q.box('glow', q.L.light, 0.1, 1.36, -0.16, 0.2, 0.05, 0.14);
  },
  pallet(q) {
    const wood = q.era === 'future' ? ['composite', '#a4b0bc'] : ['planks', '#c09870'], r = q.r();
    for (const z of [-0.38, 0, 0.38]) q.box(...wood, 0, 0, z, 0.92, 0.1, 0.09); for (let i = 0; i < 5; i++) q.box(...wood, -0.38 + i * 0.19, 0.1, 0, 0.14, 0.03, 0.9);
    if (r < 0.3) for (let y = 0; y < 3; y++) for (const x of [-0.21, 0.21]) for (const z of [-0.2, 0.2]) q.shape('paint', tone(q, SACKS), q.geo.soft, x, 0.24 + y * 0.19, z, 0.44, 0.22, 0.42);
    else if (r < 0.6) for (let y = 0; y < 2 + (q.r() * 2 | 0); y++) for (const x of [-0.21, 0.21]) for (const z of [-0.21, 0.21]) q.box('paint', tone(q, ['#b89468', '#ac8858', '#c4a078']), x, 0.13 + y * 0.35, z, 0.4, 0.34, 0.4);
    else if (r < 0.8) for (let y = 0; y < 4; y++) for (let i = 0; i < 4; i++) q.box('metal', y % 2 ? '#a8b0b4' : '#c0c4c4', y % 2 ? 0 : -0.3 + i * 0.2, 0.13 + y * 0.12, y % 2 ? -0.3 + i * 0.2 : 0, y % 2 ? 0.8 : 0.16, 0.11, y % 2 ? 0.16 : 0.8);
    else { const c = tone(q, ['#38648c', '#a8442c', '#4c7450']); for (const x of [-0.21, 0.21]) for (const z of [-0.21, 0.21]) { q.shape('paint', c, q.geo.barrel, x, 0.5, z, 0.4, 0.74, 0.4); q.shape(...INK, q.geo.barrel, x, 0.5, z, 0.415, 0.04, 0.415); } }
  },
  forklift(q) {
    const { steel, rail } = works(q), wheel = sideways(q.geo.disc);
    q.box(...rail, 0, 0.2, -0.34, 0.76, 0.42, 1.06); q.box(...rail, 0, 0.62, -0.72, 0.74, 0.3, 0.34); q.box(...INK, 0, 0.62, -0.34, 0.42, 0.12, 0.4); q.box(...INK, 0, 0.74, -0.5, 0.42, 0.34, 0.08);
    for (const x of [-0.33, 0.33]) { for (const [z, d] of [[-0.62, 0.36], [0.06, 0.44]]) q.shape(...INK, wheel, x * 1.12, d / 2, z, 0.14, d, d); for (const z of [-0.6, 0.14]) q.box(...INK, x, 0.6, z, 0.05, 1.16, 0.05); q.box(...steel, x * 0.7, 0.1, 0.3, 0.08, 1.8, 0.1); q.box(...steel, x * 0.6, 0.08, 0.64, 0.12, 0.04, 0.66); }
    q.box(...INK, 0, 1.74, -0.23, 0.72, 0.05, 0.84); q.box(...steel, 0, 0.3, 0.37, 0.62, 0.3, 0.05); q.shape(...INK, q.geo.hoop, 0, 0.98, -0.02, 0.26, 0.26, 0.26); q.box('glow', '#ff9a2c', 0, 1.79, -0.4, 0.1, 0.08, 0.1);
  },
  highbay(q) {
    const { L } = q, H = L.height, c = q.glow, { steel } = works(q);
    if (L.fitting === 'sky') { q.box('glow', L.sky, 0, H - 0.03, 0, 2.6, 0.01, 1.5); for (let i = 0; i < 4; i++) q.box(...steel, -1.3 + i * 0.866, H - 0.08, 0, 0.06, 0.08, 1.56); return; } // glass in the roof
    q.box(...steel, 0, H - 1.2, 0, 0.03, 1.2, 0.03);
    if (L.fitting === 'strip') { q.box(...L.dark, 0, H - 1.3, 0, 0.36, 0.12, 2.4); q.box('glow', mix(c), 0, H - 1.32, 0, 0.24, 0.02, 2.3); return; }
    q.shape(...L.dark, q.geo.barrel, 0, H - 1.24, 0, 0.26, 0.24, 0.26); q.shape(...steel, q.geo.dome, 0, H - 1.66, 0, 0.92, 0.7, 0.92); q.shape('glow', mix(c), q.geo.barrel, 0, H - 1.66, 0, 0.8, 0.03, 0.8);
  },
  crane(q) { // spans the hall and runs on rails along its walls
    const { steel, rail } = works(q), y = 6.9, x = (q.r() - 0.5) * q.w * 0.5, hook = q.level.deck ? q.level.deck.height + 1.9 : y - 1;
    for (const z of [-0.5, 0.5]) q.box(...rail, 0, y, z, q.w - 0.1, 0.44, 0.16); for (const s of [-1, 1]) q.box(...INK, s * (q.w / 2 - 0.2), y - 0.02, 0, 0.34, 0.36, 1.6);
    q.box(...steel, x, y + 0.44, 0, 1.1, 0.3, 1.24); q.shape(...INK, sideways(q.geo.disc), x, y + 0.36, 0, 0.7, 0.42, 0.42);
    for (const s of [-0.09, 0.09]) q.box(...INK, x + s, hook + 0.4, 0, 0.025, y - hook, 0.025); q.box(...rail, x, hook + 0.14, 0, 0.32, 0.3, 0.2); q.tube(...steel, [x, hook + 0.14, 0], [x, hook - 0.06, 0], 0.04, 0.04); q.tube(...steel, [x, hook - 0.06, 0], [x + 0.13, hook - 0.14, 0], 0.04, 0.04); q.tube(...steel, [x + 0.13, hook - 0.14, 0], [x + 0.18, hook, 0], 0.04, 0.02);
  },
  highwindow(q) {
    const { steel } = works(q); q.box('glow', q.L.sky || (q.L.strip ? '#5878a0' : '#c8dcea'), 0, 4.95, -0.485, 1.9, 1.56, 0.01);
    for (let i = 0; i < 5; i++) q.box(...steel, -0.95 + i * 0.475, 4.95, -0.47, i % 4 ? 0.04 : 0.09, 1.56, 0.05); for (let i = 0; i < 4; i++) q.box(...steel, 0, 4.92 + i * 0.52, -0.47, 1.99, i % 3 ? 0.04 : 0.09, 0.05);
  },
  rollerdoor(q) {
    const { steel, rail } = works(q); q.box('corrugated', (q.L.gear || ['#7c8478'])[0], 0, 0, -0.45, 2.8, 3.1, 0.05); q.box(...steel, 0, 3.05, -0.34, 3.1, 0.4, 0.3);
    for (const x of [-1.47, 1.47]) for (let i = 0; i < 8; i++) q.box(...(i % 2 ? INK : rail), x, i * 0.39, -0.42, 0.14, 0.39, 0.14); q.box(...INK, 0, 0, -0.42, 2.8, 0.1, 0.06); q.box('glow', '#ff9a2c', 1.7, 3.1, -0.4, 0.16, 0.18, 0.14);
  },
  catstairs(q) { // you step on at the front, and come out on the deck at the back
    const { steel, rail } = works(q), H = q.level.deck?.height || 4, long = 5, n = 15, y = z => H * (0.5 - z / long);
    for (let i = 1; i < n; i++) { const z = long * (0.5 - i / n); q.box('steel', '#c0c4c4', 0, y(z) - 0.05, z, 1.84, 0.05, 0.34); q.box(...rail, 0, y(z) - 0.05, z + 0.17, 1.84, 0.055, 0.03); }
    for (const x of [-0.95, 0.95]) {
      for (const [m, up, r] of [[steel, -0.06, 0.1], [rail, 1, 0.035], [rail, 0.54, 0.025]]) q.tube(...m, [x, Math.max(0.04, y(2.46) + up), 2.46], [x, y(-2.5) + up, -2.5], r, r);
      for (const z of [2.44, 1.2, 0, -1.2, -2.44]) q.box(...rail, x, y(z), z, 0.05, 1.02, 0.05);
      for (let z = 1; z > -2.5; z -= 0.35) q.box(...steel, x, 0, z, 0.03, y(z), 0.03); q.box(...steel, x, 0.9, -1.1, 0.04, 0.05, 2.7); // the space underneath is caged off
    }
    for (let i = 0; i < 6; i++) q.box(...steel, -0.8 + i * 0.32, 0, -2.44, 0.03, H - 0.2, 0.03);
    for (const [x, z, s] of [[-0.4, -1.7, 0.8], [0.42, -1.8, 0.66], [-0.3, -0.7, 0.6], [0.45, -0.8, 0.5]]) q.box('planks', '#b48c60', x, 0, z, s, s, s);
  },

  // Stairs: you step on at the front (z = +1); the flight fills the back.
  stairsup(q) { const { L } = q, m = L.rough || q.level.underground ? ['stone', '#b0aa9c'] : L.style === 'future' ? L.metal : L.wood, H = L.height, n = 9; for (let i = 0; i < n; i++) { const h = (i + 1) * H / n * 0.98; q.box(...m, 0, 0, 0.86 - i * 0.2, 0.92, h, 0.2); if (L.strip) q.box('glow', L.strip, 0, h - 0.02, 0.965 - i * 0.2, 0.9, 0.02, 0.01); } for (const x of [-0.47, 0.47]) q.tube(...L.dark, [x, 0.75, 0.9], [x, H * 0.98, -0.5], 0.03, 0.03); q.box('glow', q.level.underground ? '#c8d8e0' : '#fff0cc', 0, H - 0.02, -0.5, 0.86, 0.01, 0.9); },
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

const api = { DRAW, STOCK, model, shade, keeper };
if (typeof module !== 'undefined') module.exports = api; else window.pieces = api;
})();
