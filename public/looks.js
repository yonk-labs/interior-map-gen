// What each era looks like indoors. Materials are the town's own (houses/textures) or the library's (library/library.json).
// Edit these to restyle a place. [material, tint] pairs; style decides the shape of plain furniture.
(() => {
const ERA = {
  medieval: { style: 'rustic', wall: ['plaster', '#e9d9b6'], dado: ['timber', '#a07850'], floor: ['oldplanks', '#d8c4ac'], ceil: ['oldplanks', '#a08c78'], trim: ['timber', '#b08c68'], beams: true,
    wood: ['oldplanks', '#d0b090'], dark: ['darkboards', '#e0c8b0'], metal: ['paint', '#4c4a48'], cloth: ['#8c3028', '#3c5a38', '#b08a3a'], rug: ['#7c2c24', '#c8a050'], stone: ['stone', '#c8c0b0'], wet: ['cobble', '#b8b0a4'], light: '#ffcc98', power: 1.35, fitting: 'candles' },
  castle: { style: 'rustic', wall: ['stone', '#c4beb2'], floor: ['paving', '#c8c0b0'], ceil: ['oldplanks', '#8c7460'], trim: ['stone', '#a49c90'], beams: true,
    wood: ['oldplanks', '#b89478'], dark: ['darkboards', '#e0c8b0'], metal: ['paint', '#50525a'], cloth: ['#8a1c24', '#24386c', '#c0a040'], rug: ['#7a1a20', '#d0a848'], stone: ['ashlar', '#d0c8bc'], wet: ['cobble', '#a8a298'], light: '#ffc08c', power: 1.4, fitting: 'candles' },
  japan: { style: 'asian', wall: ['plaster', '#f2ead8'], dado: null, floor: ['tatami', '#ffffff'], ceil: ['pine', '#c8a888'], trim: ['timber', '#8c6448'], posts: true,
    wood: ['pine', '#b07c5c'], dark: ['darkboards', '#e0c8b0'], metal: ['paint', '#38343a'], cloth: ['#a83430', '#2c4a6c', '#d8c89c'], rug: ['#8a2c2c', '#e0d0a0'], stone: ['stone', '#c0bcb0'], wet: ['paving', '#a8a498'], light: '#ffe2bc', power: 1.4, fitting: 'paper' },
  west: { style: 'rustic', wall: ['pine', '#d8b894'], dado: ['oldplanks', '#b08c70'], floor: ['oldplanks', '#d0b8a0'], ceil: ['pine', '#b09070'], trim: ['timber', '#a07450'],
    wood: ['oldplanks', '#d8a880'], dark: ['darkboards', '#e0c8b0'], metal: ['paint', '#3a3a3c'], cloth: ['#8c3a2c', '#3a5a6a', '#c8a868'], rug: ['#8c3a2c', '#e0c890'], stone: ['rubble', '#c0a890'], wet: ['planks', '#987858'], light: '#ffd8a8', power: 1.35, fitting: 'lantern' },
  victorian: { style: 'classic', wall: ['wallpaper', '#6c8474'], dado: ['parquet', '#b08070'], floor: ['herringbone', '#c89878'], ceil: ['plaster', '#efe6d4'], trim: ['timber', '#9c6448'], paper: '#87a08c',
    wood: ['parquet', '#d0a088'], dark: ['darkboards', '#e0c8b0'], metal: ['paint', '#b08c40'], cloth: ['#6c2430', '#24483c', '#b89048'], rug: ['#6c2430', '#d0b070'], stone: ['ashlar', '#e0d8c8'], wet: ['checker', '#e8e4da', '#3c4448'], light: '#ffe2ba', power: 1.45, fitting: 'gas' },
  modern: { style: 'plain', wall: ['wallpaper', '#f0ece4'], floor: ['oak', '#f0e4d8'], ceil: ['wallpaper', '#f4f2ec'], trim: ['paint', '#e4e0d8'],
    wood: ['oak', '#f0d8c0'], dark: ['paint', '#3c3e44'], metal: ['paint', '#8c9094'], cloth: ['#5c7080', '#c07850', '#8a9a7c'], rug: ['#8090a0', '#d8d4c8'], stone: ['smooth', '#e8e4dc'], wet: ['whitetile', '#ffffff'], light: '#fff2dc', power: 1.55, fitting: 'panel' },
  fifties: { style: 'mid', wall: ['wallpaper', '#b4e0d8'], dado: ['paint', '#f4f0e4'], floor: ['checker', '#f0ece0', '#c23a34'], ceil: ['wallpaper', '#f8f4ea'], trim: ['paint', '#e8ecec'],
    wood: ['oak', '#e0b890'], dark: ['paint', '#3a3c40'], metal: ['paint', '#d4d8dc'], cloth: ['#c8342c', '#3a9a94', '#f0c848'], rug: ['#3a9a94', '#f4ead0'], stone: ['redbrick', '#f0e0d4'], wet: ['checker', '#f4f0e8', '#8cc8c0'], light: '#fff0cc', power: 1.55, fitting: 'globe', enamel: ['#a8dcd4', '#f0c8b8'] },
  seventies: { style: 'mid', wall: ['wallpaper', '#ecd6a4'], dado: ['slats', '#a87450'], floor: ['carpet', '#a8683c'], ceil: ['plaster', '#efe4cc'], trim: ['timber', '#94603c'], paper: '#e0b878',
    wood: ['oak', '#b88058'], dark: ['paint', '#4a3428'], metal: ['paint', '#c0b498'], cloth: ['#c4602c', '#7c8434', '#d8a030'], rug: ['#8c4420', '#e0a83c'], stone: ['redbrick', '#d8b8a0'], wet: ['checker', '#f0e4c4', '#cc9c50'], light: '#ffdfa8', power: 1.5, fitting: 'globe', enamel: ['#8c9044', '#d8a438'] },
  nineties: { style: 'plain', wall: ['wallpaper', '#e4d8c0'], dado: ['paint', '#a8988c'], floor: ['carpet', '#54607c'], ceil: ['panelceiling', '#ffffff'], trim: ['paint', '#c0b4a4'],
    wood: ['oak', '#e0c0a0'], dark: ['paint', '#3c3a40'], metal: ['paint', '#9a9c9e'], cloth: ['#5a3c7c', '#1c7c7c', '#c84c70'], rug: ['#5a3c7c', '#30b0a8'], stone: ['redbrick', '#e8d0c4'], wet: ['checker', '#e8e4d8', '#9aa8a8'], light: '#f4fadc', power: 1.5, fitting: 'panel' },
  future: { style: 'future', wall: ['composite', '#e8eef4'], dado: ['hexplate', '#d8e0e8'], floor: ['graphite', '#c8d0dc'], ceil: ['composite', '#c8d0d8'], trim: ['metal', '#a8b4c0'], strip: '#5ff0ff',
    wood: ['composite', '#f4f6f8'], dark: ['graphite', '#ffffff'], metal: ['metal', '#d0d8e0'], cloth: ['#2c4c6c', '#d07030', '#70c8c0'], rug: ['#1c3850', '#5ff0ff'], stone: ['marble', '#ffffff'], wet: ['hex', '#d8e4ec'], light: '#c8f0ff', power: 1.5, fitting: 'strip' },
};
// Rooms that differ from the rest of the building: a floor, by room type.
const WET = ['kitchen', 'bathroom', 'break room', 'laboratory', 'test chamber', 'specimen store'], PLAIN = ['store room', 'back office'];

const UNDER = { trim: null, beams: false, dado: null, posts: false, paper: null, strip: null };
const DEN = {
  medieval: { wall: ['stone', '#a09a8e'], floor: ['cobble', '#8c867a'], ceil: ['stone', '#6e6a62'] },
  castle: { wall: ['ashlar', '#a8a294'], floor: ['paving', '#8a857a'], ceil: ['stone', '#66625c'] },
  japan: { wall: ['stone', '#a8a69a'], floor: ['paving', '#928e80'], ceil: ['timber', '#5c4030'], posts: true },
  west: { wall: ['rock', '#b8936c'], floor: ['dirt', '#a08058'], ceil: ['rock', '#8c6c4c'], posts: true, props: true },
  victorian: { wall: ['redbrick', '#a08478'], floor: ['cobble', '#847c74'], ceil: ['redbrick', '#705a50'] },
  modern: { wall: ['concrete', '#b4b8b8'], floor: ['concrete', '#8c9090'], ceil: ['concrete', '#8a8c8c'], light: '#f0f4e4', fitting: 'cage' },
  fifties: { wall: ['concrete', '#b8c0a8'], dado: ['paint', '#6c8468'], floor: ['concrete', '#9a9a8c'], ceil: ['concrete', '#90948a'], light: '#ffeeb8', fitting: 'cage' },
  seventies: { wall: ['concrete', '#c0b498'], dado: ['paint', '#a8602c'], floor: ['concrete', '#a0947c'], ceil: ['concrete', '#948a78'], light: '#ffe0a0', fitting: 'cage' },
  nineties: { wall: ['smalltile', '#dce4e4'], dado: ['paint', '#5c7c84'], floor: ['dirtytile', '#c8d0d0'], ceil: ['panelceiling', '#b8c0c0'], light: '#dcfff0', fitting: 'cage' },
  future: { wall: ['graphite', '#c0cad8'], floor: ['metal', '#98a4b0'], ceil: ['graphite', '#8c96a4'], light: '#7fdcff', fitting: 'cage', strip: '#ff6a3c' },
};
const JAIL = {
  medieval: { wall: ['stone', '#b8b0a2'], floor: ['cobble', '#a09888'], ceil: ['planks', '#8a6c50'] },
  castle: { wall: ['ashlar', '#bcb6a8'], floor: ['paving', '#a09a8e'], ceil: ['timber', '#5c4434'] },
  japan: { wall: ['plaster', '#e0d8c4'], floor: ['pine', '#c8a890'], ceil: ['pine', '#b09078'], posts: true },
  west: { wall: ['pine', '#c8a888'], floor: ['oldplanks', '#c0a890'], ceil: ['pine', '#a88c74'] },
  victorian: { wall: ['redbrick', '#c0a498'], dado: ['paint', '#4c5c54'], floor: ['paving', '#9c968c'], ceil: ['plaster', '#d0c8b8'] },
  modern: { wall: ['smooth', '#e0e4e4'], dado: ['paint', '#7c94a4'], floor: ['concrete', '#b4b8b8'], ceil: ['smooth', '#d4d8d8'] },
  fifties: { wall: ['redbrick', '#dcd0bc'], dado: ['paint', '#8ca890'], floor: ['concrete', '#a8a498'], ceil: ['smooth', '#e4e0d0'] },
  seventies: { wall: ['smooth', '#e4d4ac'], dado: ['paint', '#8c8840'], floor: ['concrete', '#ac9f88'], ceil: ['smooth', '#dcd0b8'] },
  nineties: { wall: ['smooth', '#e4dcc8'], dado: ['paint', '#a87850'], floor: ['concrete', '#b0aca0'], ceil: ['smooth', '#d0ccc0'] },
  future: { wall: ['composite', '#c8d4e0'], floor: ['graphite', '#a8b4c4'], ceil: ['graphite', '#98a4b4'], strip: '#ff5a3c' },
};
const DRAIN = {
  old: { wall: ['redbrick', '#8c8074'], floor: ['cobble', '#7c786c'], ceil: ['redbrick', '#64584e'] },
  stone: { wall: ['stone', '#94948a'], floor: ['paving', '#828074'], ceil: ['stone', '#66665e'] },
  mine: { wall: ['rubble', '#a89078'], floor: ['planks', '#8c7050'], ceil: ['rock', '#7c6450'] },
  pipe: { wall: ['concrete', '#a0a498'], floor: ['concrete', '#84887c'], ceil: ['concrete', '#707468'], light: '#f4f0c8', fitting: 'cage' },
  duct: { wall: ['metal', '#8c98a0'], floor: ['corrugated', '#8c969c'], ceil: ['graphite', '#7c8890'], light: '#9ce8d8', fitting: 'cage', strip: '#40e0a0' },
};
const drain = { medieval: 'old', castle: 'stone', japan: 'stone', west: 'mine', victorian: 'old', modern: 'pipe', fifties: 'pipe', seventies: 'pipe', nineties: 'pipe', future: 'duct' };
const CAVE = { wall: ['rock', '#a09888'], floor: ['dirt', '#94826a'], ceil: ['rock', '#6c665c'] };
const CAVES = { west: { wall: ['rock', '#c4946c'], floor: ['dirt', '#b48c60'], ceil: ['rock', '#8c6848'] }, japan: { wall: ['rock', '#94a094'] }, future: { wall: ['rock', '#8490b0'], floor: ['dirt', '#707890'], ceil: ['rock', '#586080'], light: '#70e8ff', fitting: 'cage' } };

// Looks you can put on any place instead of the era's own. `rock` and `ground` are for caves; `liquid` replaces water:
// [material, tint, colour it lights the room with].
const WHITE = '#ffffff';
const SURFACES = {
  lava:      { label: 'Lava', wall: ['embers', WHITE], floor: ['cinder', WHITE], ceil: ['basalt', '#e0d8d4'], rock: 'embers', ground: 'lavacrust', trim: ['lava', WHITE], liquid: ['lava', WHITE, '#ff5c1c'], light: 'lava' },
  stone:     { label: 'Stone', wall: ['stoneblock', WHITE], floor: ['setts', WHITE], ceil: ['stonewall', '#c0bcb4'], rock: 'strata', ground: 'gravel' },
  sandstone: { label: 'Sandstone', wall: ['sandstone', WHITE], floor: ['sandtile', WHITE], ceil: ['drystone', '#d8d0c4'], rock: 'sandstrata', ground: 'sand' },
  canyon:    { label: 'Red canyon', wall: ['redrock', WHITE], floor: ['sand', '#e8c0a0'], ceil: ['redrock', '#d0b8a8'], rock: 'redrock', ground: 'sand' },
  marble:    { label: 'Marble', wall: ['marble', WHITE], floor: ['chessmarble', WHITE], ceil: ['marble', '#e8e8ec'], trim: ['smooth', '#c89a3c'], rock: 'travertine', ground: 'marble' },
  obsidian:  { label: 'Obsidian', wall: ['obsidian', WHITE], floor: ['blackmarble', WHITE], ceil: ['obsidian', WHITE], trim: ['redonyx', WHITE], rock: 'obsidian', ground: 'cinder' },
  jade:      { label: 'Jade', wall: ['jade', WHITE], floor: ['mosaic', WHITE], ceil: ['travertine', WHITE], trim: ['smooth', '#c89a3c'], rock: 'jade', ground: 'travertine' },
  ice:       { label: 'Ice', wall: ['glacier', '#e8f4ff'], floor: ['snow', WHITE], ceil: ['ice', '#e0f0ff'], rock: 'ice', ground: 'snow', liquid: ['water', '#7cb8d0'] },
  overgrown: { label: 'Overgrown', wall: ['mosswall', WHITE], floor: ['mosspaving', WHITE], ceil: ['mossrock', '#d0d0c8'], rock: 'mossrock', ground: 'moss' },
  rusted:    { label: 'Rusted', wall: ['rustplate', WHITE], floor: ['rustgrate', WHITE], ceil: ['steel', '#c0c0c0'], dado: ['chipped', WHITE], rock: 'rust', ground: 'mud', liquid: ['water', '#6c5a28'] },
  derelict:  { label: 'Derelict', wall: ['peeling', WHITE], floor: ['dirtytile', WHITE], ceil: ['smooth', '#c8c8c0'], rock: 'bluerock', ground: 'mud' },
};
// Light sources you can put in any place. `fitting` is the lamp you see, `sky` colours the windows and shadows.
const LAMPS = {
  torch:       { label: 'Torches', light: '#ff9440', power: 1.5, fitting: 'candles' },
  candle:      { label: 'Candles', light: '#ffb860', power: 1, fitting: 'candles', ambient: 0.22 },
  lantern:     { label: 'Oil lanterns', light: '#ffbc68', power: 1.35, fitting: 'lantern' },
  paper:       { label: 'Paper lanterns', light: '#ffc888', power: 1.35, fitting: 'paper' },
  gas:         { label: 'Gas lamps', light: '#ffd48c', power: 1.45, fitting: 'gas' },
  bulb:        { label: 'Light bulbs', light: '#ffe4b4', power: 1.5, fitting: 'globe' },
  fluorescent: { label: 'Fluorescent', light: '#eaf8e6', power: 1.6, fitting: 'panel' },
  worklight:   { label: 'Work lights', light: '#f6f4e0', power: 1.6, fitting: 'cage' },
  daylight:    { label: 'Daylight', light: '#fff2dc', power: 1.7, fitting: 'sky', sky: '#cfe4ff', ambient: 0.65 },
  moonlight:   { label: 'Moonlight', light: '#88a8ff', power: 0.95, fitting: 'sky', sky: '#6c8cf0', ambient: 0.2 },
  neon:        { label: 'Neon', light: '#ff48b4', second: '#30d4ff', power: 1.5, fitting: 'strip', ambient: 0.25 },
  lava:        { label: 'Lava glow', light: '#ff7a38', power: 2.8, fitting: 'bowl', ambient: 0.42 },
  crystal:     { label: 'Crystals', light: '#6cc4ff', power: 1.5, fitting: 'crystal' },
  toxic:       { label: 'Toxic glow', light: '#8cff4c', power: 1.6, fitting: 'bowl', ambient: 0.28 },
  arcane:      { label: 'Arcane fire', light: '#a870ff', power: 1.5, fitting: 'candles', flame: '#b88cff', ambient: 0.25 },
  alarm:       { label: 'Red alert', light: '#ff3420', power: 1.4, fitting: 'cage', ambient: 0.16 },
};

// Factories: brick and iron, then concrete, then sheet steel. steel: frames and catwalks, rail: handrails and warnings, gear: paint on the machines.
const WORKS = {
  victorian: { wall: ['redbrick', '#94847c'], floor: ['setts', '#a8a29a'], ceil: ['planks', '#907860'], loft: ['planks', '#a08868'], steel: ['paint', '#34463e'], rail: ['paint', '#c09a48'], gear: ['#3c5a4c', '#6c3a2c', '#3a4450'], metal: ['paint', '#6c6a64'] },
  fifties: { wall: ['redbrick', '#c4b8ac'], dado: ['paint', '#7c9c86'], floor: ['concrete', '#aca898'], ceil: ['corrugated', '#a8aca4'], steel: ['paint', '#667870'], rail: ['paint', '#e0b030'], gear: ['#5c8c78', '#7c9088', '#a8583c'] },
  seventies: { wall: ['concrete', '#ccbc9c'], dado: ['paint', '#a8602c'], floor: ['concrete', '#a89c88'], ceil: ['corrugated', '#b0a48c'], steel: ['paint', '#6c6250'], rail: ['paint', '#e8a828'], gear: ['#c8842c', '#6c7c4c', '#8c8468'] },
  nineties: { wall: ['corrugated', '#c4c8c0'], dado: ['concrete', '#a8a8a0'], floor: ['concrete', '#989c98'], ceil: ['corrugated', '#a0a4a4'], steel: ['paint', '#546474'], rail: ['paint', '#f0b820'], gear: ['#3c7c80', '#c8c4b4', '#7c5a8c'] },
  modern: { wall: ['corrugated', '#ccd4d8'], dado: ['concrete', '#b4b8b8'], floor: ['concrete', '#a4a8a8'], ceil: ['corrugated', '#a8b0b4'], steel: ['paint', '#4c5c68'], rail: ['paint', '#f4b81c'], gear: ['#2f6c94', '#d4d8d8', '#d0682c'] },
  future: { wall: ['composite', '#c0ccd8'], dado: ['hexplate', '#d0d8e0'], floor: ['metal', '#ccd4dc'], ceil: ['graphite', '#9ca8b4'], steel: ['metal', '#8c9cac'], rail: ['paint', '#ff8a3c'], gear: ['#e8ecf0', '#38586c', '#e07030'], strip: '#5ff0ff' },
};
// den: the rock of open caverns inside a dungeon. height: floor to ceiling. vault: how much lower the ceiling is at the walls. ambient: light with no lamp near. Eye height is 1.44.
function own(kind, era) {
  const base = ERA[era], electric = ['modern', 'fifties', 'seventies', 'nineties'].includes(era);
  if (kind === 'cave') return { ...base, ...UNDER, ...CAVE, ...CAVES[era], ...(electric ? { fitting: 'cage', light: '#fff0d0' } : {}), height: 3.2, vault: 0.8, ambient: 0.3, power: 1.7, rough: true };
  if (kind === 'sewer') return { ...base, ...UNDER, ...DRAIN[drain[era]], height: 3, vault: 0.8, ambient: 0.36, power: 1.8, water: era === 'future' ? '#2c9c84' : '#5c7048' };
  if (kind === 'dungeon') return { ...base, ...UNDER, ...DEN[era], den: { ...CAVE, ...CAVES[era] }, height: 2.9, vault: ['medieval', 'victorian', 'west'].includes(era) ? 0.6 : 0, ambient: 0.3, power: 1.8, water: '#3c5a60' };
  if (kind === 'prison') return { ...base, ...UNDER, ...JAIL[era], height: 2.7, ambient: 0.42, power: 1.2 };
  if (kind === 'factory') return { ...base, ...UNDER, ...WORKS[era], height: 9, ambient: 0.4, power: 1.7, lineColour: '#e8b830' };
  return { ...base, height: 2.7, ambient: 0.5 };
}
// Enamel, walnut and brass above ground, brick and green water below Maple Falls.
function mainStreet(kind, name) {
  const L = own(kind, 'fifties');
  Object.assign(L, { wood: ['oak', '#efad68'], dark: ['paint', '#49302a'], metal: ['paint', '#b7ced1'],
    cloth: ['#c63228', '#198d89', '#edac40'], rug: ['#a62c23', '#f4bf60'], enamel: ['#72beb4', '#ffe4af'], light: '#ffdda1' });
  if (kind === 'sewer') return { ...L, wall: ['redbrick', '#bd8560'], water: '#238687', second: '#60deb6' };
  if (['cave', 'dungeon', 'prison'].includes(kind)) return { ...L, second: '#73d8c6' };
  const cinema = ['Bijou Theater', 'Movie Theater'].includes(name), tools = ["Hank's Hardware", 'Hardware Store', "Pip's Garage"].includes(name);
  const accent = cinema ? '#90202a' : tools ? '#245569' : kind === 'restaurant' ? '#bc3226' : '#207c77';
  const floor = ['shop', 'restaurant'].includes(kind) ? ['checker', '#ffeac1', tools ? '#cb754b' : '#353337'] : ['parquet', '#ffcd8d'];
  return { ...L, wall: ['plaster', '#ffe0a5'], dado: tools ? L.wood : ['paint', cinema ? accent : '#388f88'], trim: ['paint', '#e7a344'],
    floor, ceil: ['plaster', '#fff0cd'], fitting: 'pendant', accent, cinema };
}
function military(name) {
  const medical = name === 'Military Hospital', silo = name === 'Missile Launch Facility', depot = name === 'Military Supply Room';
  const stripe = medical ? '#148a89' : silo ? '#efa632' : depot ? '#e4bb58' : '#50b5c9';
  return { ...own('military', 'modern'), lineColour: stripe, height: silo ? 6.6 : 3.2, fitting: medical ? 'panel' : 'strip',
    wall: medical ? ['smooth', '#eff6ef'] : ['concrete', silo ? '#818991' : depot ? '#cbc7af' : '#79919e'],
    floor: medical ? ['whitetile', '#cee2e1'] : ['concrete', depot ? '#a29f8a' : '#687580'],
    ceil: ['smooth', medical ? '#f9fffd' : '#818a8e'], trim: ['paint', stripe],
    dado: ['paint', medical ? '#93c5be' : silo ? '#323b42' : depot ? '#535f44' : '#243946'],
    wood: ['paint', medical ? '#e5ebeb' : depot ? '#777957' : '#4b5962'], dark: ['paint', '#252e32'],
    cloth: ['#475d62', '#56634d', '#485962'], light: medical ? '#f3ffff' : depot ? '#ffebc5' : '#d2eaff',
    power: silo ? 1.85 : 1.5, ambient: medical ? 0.62 : depot ? 0.48 : 0.38 };
}
function look(kind, era, { surface, light, name } = {}) {
  const L = kind === 'military' ? military(name) : era === 'mainstreet' ? mainStreet(kind, name) : own(kind, era), S = SURFACES[surface], lamps = LAMPS[light || (S && S.light)];
  if (S) Object.assign(L, UNDER, { wall: S.wall, floor: S.floor, ceil: S.ceil, dado: S.dado || null, trim: S.trim || null, stone: S.wall, liquid: S.liquid, plain: true }, L.rough && { wall: [S.rock, WHITE], ceil: [S.rock, '#d0d0d0'], floor: [S.ground, WHITE], dado: null, trim: null }, L.den && { den: { wall: [S.rock, WHITE], ceil: [S.rock, '#d0d0d0'], floor: [S.ground, WHITE] } });
  if (lamps) { Object.assign(L, { second: null, flame: null, sky: null }, lamps); L.power *= L.height > 2.8 ? 1.15 : 1; }
  return L;
}
const roomFloor = (L, type) => L.plain ? null : type === 'auditorium' ? ['carpet', '#af2835'] : type === 'firing range' ? ['concrete', '#a8acac'] : WET.includes(type) ? L.wet : PLAIN.includes(type) && L.floor[0] === 'checker' ? L.stone : null;

const api = { look, roomFloor, SURFACES, LAMPS };
if (typeof module !== 'undefined') module.exports = api; else window.looks = api;
})();
