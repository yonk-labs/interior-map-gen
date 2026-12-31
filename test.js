// node test.js [seeds per kind, era and size, default 50] [one kind] [one size] [one era].
// Without a kind, everything runs, split over several processes.
const assert = require('assert');
const { interior, sees, litFrom, PIECES, KINDS, ERAS, SIZES, NAMES, DIRS, ARTS, period, trade } = require('./public/interior.js');
const { T, WALKABLE, lineOfSight, ERAS: townEras } = require('./public/houses/town.js');

const SEEDS = +process.argv[2] || 50, only = process.argv[3], sizes = process.argv[4] ? [process.argv[4]] : SIZES, eras = process.argv[5] ? [process.argv[5]] : ERAS, stats = {};
const erasFor = kind => kind === 'military' ? ['modern'] : kind === 'factory' ? Object.keys(NAMES.factory) : ERAS;
const line = (kind, s) => console.log(`${kind.padEnd(17)} ${String(s.maps).padStart(5)} maps · ${(s.props / s.maps).toFixed(0)} pieces · ${(s.open / s.maps).toFixed(0)} open squares · retries mean ${(s.tries / s.maps).toFixed(2)}, worst ${s.worst}`);
if (!only) {
  let busy = 0;
  const { spawn } = require('child_process'), queue = [['general'], ...[...SIZES].reverse().flatMap(s => [...KINDS].reverse().flatMap(k => erasFor(k).map(e => [k, s, e])))]; // the slow ones first
  const show = () => { for (const [kind, s] of Object.entries(stats).sort()) line(kind, s); };
  const next = () => {
    const job = queue.shift();
    if (job) busy++, spawn(process.execPath, [__filename, SEEDS, ...job], { stdio: ['inherit', 'inherit', 'inherit', 'ipc'] }).on('message', from => {
      for (const k in from) { const s = stats[k] ||= { maps: 0, tries: 0, worst: 0, props: 0, open: 0 }; for (const n in s) s[n] = n === 'worst' ? Math.max(s[n], from[k][n]) : s[n] + from[k][n]; }
    }).on('close', code => { process.exitCode ||= code; if (!--busy && !queue.length) show(); next(); });
  };
  for (let n = Math.min(10, Math.max(1, require('os').cpus().length >> 1)); n > 0; n--) next();
  return;
}
// A blocked doorway can still pass the whole-floor check when another passage leads to the same room.
// Look from the hallway into each room, then walk between its entrances without leaving it or using stairs.
function checkPassages(map, id, reached) {
  const { tiles, width: W, exits } = map, { blocked } = require('./public/walk.js');
  const free = (x, y) => WALKABLE.has(tiles[y][x]) && !exits.some(e => e.x === x && e.y === y);
  for (const r of map.rooms) {
    const inside = (x, y) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
    const entries = [];
    for (const [i, j] of DIRS) for (let k = 0; k < (i ? r.h : r.w); k++) {
      const x = r.x + (i ? i > 0 ? r.w - 1 : 0 : k), y = r.y + (j ? j > 0 ? r.h - 1 : 0 : k);
      if (tiles[y + j][x + i] === T.WALL) continue;
      for (let n = -1; n <= 3; n++) {
        const a = x + n * i, b = y + n * j;
        assert(reached.has(b * W + a) && free(a, b) && !blocked(map, a + 0.5, b + 0.5), `${id}: blocked entrance to ${r.type} at ${a},${b}`);
      }
      entries.push([x, y]);
    }
    assert(entries.length, `${id}: no entrance to ${r.type}`);
    const todo = [entries[0]], seen = new Set([todo[0][1] * W + todo[0][0]]);
    for (const [x, y] of todo) for (const [i, j] of DIRS) {
      const a = x + i, b = y + j, n = b * W + a;
      if (inside(a, b) && !seen.has(n) && free(a, b)) { seen.add(n); todo.push([a, b]); }
    }
    // A reachable doorway alone is insufficient. The player must be able to step into the room.
    assert(todo.some(([x, y]) => inside(x - 1, y - 1) && inside(x + 1, y + 1) && reached.has(y * W + x)),
      `${id}: cannot enter ${r.type} at ${r.x},${r.y} from the start`);
    for (const { stand } of exits) if (inside(stand.x, stand.y)) entries.push([stand.x, stand.y]);
    for (const [x, y] of entries) assert(seen.has(y * W + x), `${id}: isolated approach in ${r.type} at ${x},${y}`);
  }
}

// A factory's catwalks: walked with the page's own walking code, up every flight and to every square, and nobody can step off.
function checkDeck(map, id, reached, size) {
  const { deck, tiles, width: W } = map, { blocked, footing } = require('./public/walk.js'), up = (x, y) => WALKABLE.has(deck.tiles[y]?.[x]);
  assert(deck.stairs.length === (size === 'large' ? 3 : 2) && deck.tiles.length === map.height && deck.tiles.every(r => r.length === W), `${id}: deck`);
  const seen = new Set(), line = [];
  for (const s of deck.stairs) {
    const [i, j] = DIRS[s.turn], side = [Math.abs(j), Math.abs(i)], at = n => [s.foot.x + 0.5 + side[0] / 2 - i * n, s.foot.y + 0.5 + side[1] / 2 - j * n];
    assert(reached.has(s.foot.y * W + s.foot.x) && up(s.head.x, s.head.y), `${id}: stairs from nowhere`);
    for (let y = s.y; y < s.y + s.h; y++) for (let x = s.x; x < s.x + s.w; x++) assert(tiles[y][x] === T.COVER && deck.tiles[y][x] === T.FENCE, `${id}: something on the stairs`);
    for (const back of [false, true]) { // up, then down again
      let y = back ? deck.height : 0;
      for (let k = 0; k <= 60; k++) {
        const [x, z] = at((back ? 60 - k : k) / 10); assert(!blocked(map, x, z, y), `${id}: stuck on the stairs at ${x},${z}`); y = footing(map, x, z, y);
        if (k > 5 && k < 55) for (const n of [-1, 1]) assert(blocked(map, x + side[0] * n, z + side[1] * n, y), `${id}: through the handrail at ${x},${z}`);
      }
      assert.strictEqual(y, back ? 0 : deck.height, `${id}: the stairs end in the air`);
    }
    line.push([s.head.x, s.head.y]);
  }
  for (const [x, y] of line) if (up(x, y) && !seen.has(y * W + x)) { seen.add(y * W + x); for (const [i, j] of DIRS) line.push([x + i, y + j]); }
  const flight = (x, y, i, j) => deck.stairs.some(s => DIRS[s.turn][0] === i && DIRS[s.turn][1] === j && x + i >= s.x && x + i < s.x + s.w && y + j >= s.y && y + j < s.y + s.h);
  deck.tiles.forEach((row, y) => row.forEach((v, x) => {
    assert(!(x === 0 || y === 0 || x === W - 1 || y === map.height - 1) || v === T.WALL, `${id}: open edge up there`);
    if (!WALKABLE.has(v)) return;
    assert(seen.has(y * W + x), `${id}: no way to the deck at ${x},${y}`);
    for (const [i, j] of DIRS) if (!up(x + i, y + j) && !flight(x, y, i, j)) assert(blocked(map, x + 0.5 + i * 0.3, y + 0.5 + j * 0.3, deck.height), `${id}: over the rail at ${x},${y}`);
  }));
  for (const s of deck.spots) assert(seen.has(s.y * W + s.x), `${id}: ${s.type} cannot be reached up there`);
  assert(deck.spots.some(s => s.type === 'guard') && deck.spots.some(s => s.type === 'loot'), `${id}: nobody or nothing up there`);
  for (const q of deck.props) for (let x = q.x; x < q.x + q.w; x++) assert.strictEqual(deck.tiles[q.y][x], PIECES[q.piece][2] === 'low' ? T.COVER : T.TREE, `${id}: ${q.piece} up there on the wrong tile`);
  // You look down on the floor from it, and whoever you see can see you.
  const all = [...seen].map(n => [n % W, Math.floor(n / W), true]), floor = [...reached.keys()].map(n => [n % W, Math.floor(n / W)]); let views = 0;
  const adjacent = all.find(([x, y]) => WALKABLE.has(deck.tiles[y][x + 1]));
  assert(adjacent && sees(map, adjacent, [adjacent[0] + 1, adjacent[1], true]), id + ': adjacent deck squares');
  for (let k = 0; k < 60; k++) { const a = all[k * 37 % all.length], b = floor[k * 101 % floor.length], v = sees(map, a, b); assert.strictEqual(v, sees(map, b, a), `${id}: sight between levels not mutual`); views += v; }
  assert(views, `${id}: nothing to see from the deck`);
}

let made = 0;
for (const kind of KINDS.filter(k => k === only)) for (const size of sizes) for (const era of eras.filter(e => erasFor(kind).includes(e)))
  for (const name of ['military', 'factory'].includes(kind) ? NAMES[kind][era] : [undefined]) for (let seed = 0; seed < SEEDS; seed++)
  for (let level = 0, levels = 1; level < levels; level++) {
    const map = interior({ kind, size, era, seed, level, name }), { tiles, width: W, height: H, start, exits, props, spots, spawns, players } = map;
    const id = `${name || kind}/${size}/${era}/${seed}/${level}`;
    assert.deepStrictEqual([map.kind, map.size, map.era], [kind, size, era], `${id}: not what was asked for`);
    levels = map.levels;
    // No room is left bare.
    for (const r of map.rooms) if (r.w * r.h >= 12 && !['corridor', 'hallway', 'landing', 'stairwell', 'stair hall', 'tunnel', 'channel', 'entrance'].includes(r.type))
      assert(props.some(q => ['low', 'tall'].includes(PIECES[q.piece][2]) && q.x >= r.x && q.x < r.x + r.w && q.y >= r.y && q.y < r.y + r.h), `${id}: nothing in the ${r.type}`);
    made++;
    // Every open square, stair and way out can be walked to, without having to cross a stair.
    const ends = new Set(exits.map(e => e.y * W + e.x)), seen = new Map([[start.y * W + start.x, 0]]), todo = [...seen.keys()]; // and how many steps away it is
    for (const n of todo) {
      const x = n % W, y = (n - x) / W;
      if (ends.has(n)) continue;
      for (const [i, j] of DIRS) {
        const m = (y + j) * W + x + i;
        if (WALKABLE.has(tiles[y + j]?.[x + i]) && !seen.has(m)) { seen.set(m, seen.get(n) + 1); todo.push(m); }
      }
    }
    tiles.forEach((row, y) => row.forEach((t, x) => { if (WALKABLE.has(t)) assert(seen.has(y * W + x), `${id}: cut off at ${x},${y}`); }));
    if (kind === 'dungeon') checkPassages(map, id, seen);
    if (kind === 'factory') { assert.strictEqual(map.name, name); checkDeck(map, id, seen, size); } else assert(!('deck' in map), `${id}: a deck`);
    if (kind === 'military') {
      assert.strictEqual(map.name, name);
      for (const s of spots.filter(s => s.type === 'worker' || s.type === 'boss'))
        assert(tiles[s.y][s.x] === T.FLOOR || props.some(q => q.piece === 'chair' && q.x === s.x && q.y === s.y), id);
      const count = piece => props.filter(q => q.piece === piece).length;
      if (name === 'Missile Launch Facility') assert.strictEqual(count('silo'), SIZES.indexOf(size) + 1, id);
      if (name === 'Military Hospital') assert(count('hospitalbed') >= 4 && count('medcart') >= 2, id);
      if (name === 'Command HQ') assert(count('opsdisplay') && count('maptable') && count('meeting'), id);
      if (name === 'Military Supply Room') assert(count('kitrack') >= 3 && count('fieldcase') >= 2, id);
      for (const q of props.filter(q => q.piece === 'aisleline')) {
        assert.strictEqual(tiles[q.y][q.x], T.FLOOR, id);
        if (name !== 'Missile Launch Facility') assert.strictEqual(tiles[q.y][W >> 1], T.FLOOR, id);
      }
      for (const s of spots) if (s.type === 'patient') {
        assert(props.some(q => q.piece === 'hospitalbed' && q.x === s.x && q.y === s.y), id);
      }
      tiles.forEach((row, y) => row.forEach((tile, x) => {
        if (tile !== T.DOOR || ends.has(y * W + x)) return;
        for (const [i, j] of DIRS) if (tiles[y + j][x + i] !== T.WALL)
          for (const n of [1, 2]) assert(seen.has((y + n * j) * W + x + n * i), id + ' blocked doorway');
      }));
    }
    // The edge is closed apart from the way out.
    for (let x = 0; x < W; x++) for (const y of [0, H - 1]) assert(tiles[y][x] === T.WALL || ends.has(y * W + x), `${id}: open edge`);
    for (let y = 0; y < H; y++) for (const x of [0, W - 1]) assert(tiles[y][x] === T.WALL || ends.has(y * W + x), `${id}: open edge`);
    // Solid pieces never overlap, and the map agrees with the furniture.
    const taken = new Set();
    for (const q of props) {
      assert(PIECES[q.piece], `${id}: unknown piece ${q.piece}`);
      const kindOf = PIECES[q.piece][2];
      if (kindOf !== 'low' && kindOf !== 'tall') continue;
      for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) {
        assert(!taken.has(y * W + x), `${id}: ${q.piece} overlaps at ${x},${y}`);
        taken.add(y * W + x);
        assert.strictEqual(tiles[y][x], kindOf === 'low' ? T.COVER : T.TREE, `${id}: ${q.piece} on the wrong tile`);
      }
    }
    // You arrive with something to look at, and both sides have somewhere to stand.
    for (const { stand } of exits) for (let n = 1; n <= 4; n++) assert(![T.WALL, T.TREE, T.DOOR].includes(tiles[stand.y + DIRS[stand.turn][1] * n][stand.x + DIRS[stand.turn][0] * n]), `${id}: blocked view`);
    // Player starts, 4, 8 or 16 by size: the first at the way in, all on open floor you can walk to, nobody sharing a square, and the first two a long walk apart.
    assert(players.length === { small: 4, medium: 8, large: 16 }[size] && new Set(players.map(String)).size === players.length && String(players[0]) === String([start.x, start.y]), `${id}: players ${JSON.stringify(players)}`);
    for (const [i, [x, y]] of players.entries()) assert(seen.has(y * W + x) && (i === 0 || (tiles[y][x] === T.FLOOR && !spots.some(s => s.x === x && s.y === y) && !props.some(p => ['low', 'tall', 'stairs'].includes(PIECES[p.piece][2]) && x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h))), `${id}: player ${i + 1} stands badly at ${x},${y}`);
    assert(seen.get(players[1][1] * W + players[1][0]) > Math.min(W, H) * 0.5, `${id}: players 1 and 2 are too close`);
    for (const side of ['A', 'B']) { assert.strictEqual(spawns[side].length, 4, `${id}: spawn ${side}`); for (const [x, y] of spawns[side]) assert(seen.has(y * W + x), `${id}: bad spawn`); }
    const encounters = new Set(players.map(([x, y]) => y * W + x));
    for (const s of spots) {
      if (s.type === 'bed') assert(props.some(q => q.piece.endsWith('bed') && q.x === s.x && q.y === s.y), id + ': bed marker');
      if (s.type === 'loot' && ['cave', 'dungeon'].includes(kind))
        assert(props.some(q => q.piece === 'chest' && q.x === s.x && q.y === s.y), id + ': loot off chest');
      if (kind === 'prison' && s.type === 'guard') assert(props.some(q => q.piece === 'desk' && Math.abs(q.x - s.x) + Math.abs(q.y - s.y) === 1), id + ': guard away from desk');
      assert(tiles[s.y][s.x] !== T.WALL, `${id}: ${s.type} in a wall`);
      if (['enemy', 'guard', 'keeper', 'shooter'].includes(s.type) || (s.type === 'boss' && map.underground) || s.type === 'loot') {
        assert(!encounters.has(s.y * W + s.x), id + ': stacked ' + s.type);
        encounters.add(s.y * W + s.x);
        const under = props.filter(q => ['chest', 'stairsup', 'stairsdown'].includes(q.piece) && s.x >= q.x && s.x < q.x + q.w && s.y >= q.y && s.y < q.y + q.h).map(q => q.piece);
        assert(s.type === 'loot' && under.includes('chest') || seen.has(s.y * W + s.x) && !under.length, `${id}: ${s.type} stuck at ${s.x},${s.y} ${under}`);
      }
    }
    assert(exits.some(e => e.to === (level ? level - 1 : 'out')), `${id}: no way back`);
    if (level < levels - 1) assert(exits.some(e => e.to === level + 1), `${id}: no way on`);
    const lamps = props.filter(q => ['lamp', 'sconce', 'campfire', 'highbay'].includes(q.piece));
    let dark = 0, open = 0;
    tiles.forEach((row, y) => row.forEach((v, x) => { if (v === T.FLOOR) { open++; if (!lamps.some(l => Math.hypot(l.x - x, l.y - y) < (l.piece === 'highbay' ? 12 : 8) && litFrom(tiles, l.x, l.y, x, y))) dark++; } }));
    assert(lamps.length && dark / open < 0.03, `${id}: ${dark} of ${open} squares see no lamp`);
    const [a, b] = [spawns.A[0], spawns.B[0]];
    assert.strictEqual(lineOfSight(map, ...a, ...b), lineOfSight(map, ...b, ...a), `${id}: sight not mutual`);
    if (seed < 3) assert.deepStrictEqual(map, interior({ kind, size, era, seed, level, name }), `${id}: not repeatable`);
    const s = stats[`${kind} ${size}`] ||= { maps: 0, tries: 0, worst: 0, props: 0, open: 0 };
    s.maps++; s.tries += map.attempt; s.worst = Math.max(s.worst, map.attempt); s.props += props.length; s.open += seen.size;
  }
if (process.send) process.send(stats); else for (const [kind, s] of Object.entries(stats)) line(kind, s);

// Stairs in buildings line up with the floor above.
for (const kind of ['home', 'hotel', 'office'].filter(k => k === only)) for (let seed = 0; seed < SEEDS; seed++) {
  const size = SIZES[seed % 3], ground = interior({ kind, size, era: 'modern', seed });
  for (let level = 0; level + 1 < ground.levels; level++) {
    const up = interior({ kind, size, era: 'modern', seed, level }).exits.find(e => e.to === level + 1), down = interior({ kind, size, era: 'modern', seed, level: level + 1 }).exits.find(e => e.to === level);
    assert.deepStrictEqual([up.x, up.y], [down.x, down.y], `${kind}/${seed}/${level}: stairs do not line up`);
  }
}
if (only !== 'general') return;
require('./tools/navigation-test.js');
require('./tools/design-test.js');
// Nothing asked for: the seed picks, and picks widely. Nonsense is ignored rather than crashing.
const mix = new Set(Array.from({ length: 400 }, (_, seed) => { const m = interior({ seed }); return m.kind + m.era; }));
assert(mix.size > 80, `random picks only ${mix.size} of ${KINDS.reduce((n, k) => n + erasFor(k).length, 0)}`);
// Shops with no type asked for keep the one they had before clothing stores came.
assert.strictEqual([1, 2, 3, 4, 5, 6].map(seed => interior({ kind: 'shop', era: 'modern', size: 'small', seed }).name).join(), 'Grocery,Gun Range,Grocery,Gun Range,Weapons Shop,Grocery');
interior({ kind: 'spaceship', era: 'disco', seed: 'abc', level: 99 });
interior({ seed: -5 });
// Sizes mean something: every large one is bigger than every medium one, and so on. Dungeons are at least the size of a town map.
for (const kind of KINDS) {
  const spans = SIZES.map(size => Array.from({ length: 30 }, (_, seed) => { const m = interior({ kind, size, seed }); return m.width * m.height; }));
  for (let n = 1; n < 3; n++) assert(Math.min(...spans[n]) > Math.max(...spans[n - 1]) * 1.15, `${kind}: ${SIZES[n]} is no bigger than ${SIZES[n - 1]}`);
  if (kind === 'dungeon') assert(Math.min(...spans[0]) >= 3500, 'a small dungeon is smaller than a town');
}
// A gun range: every booth has a target in front of it, in the same lane, and a way round to change it.
for (const size of SIZES) for (let seed = 0; seed < 40; seed++) {
  const { props, tiles } = interior({ kind: 'shop', name: 'Gun Range', size, seed }), lanes = props.filter(q => q.piece === 'lane');
  for (const l of lanes) assert(props.some(q => q.piece === 'target' && q.x === l.x && q.y < l.y - 1), `gun range ${size} ${seed}: no target in lane ${l.x}`);
  assert(tiles[lanes[0].y].some(v => v === T.FLOOR), `gun range ${size} ${seed}: no way past the booths`);
}
// The town's names for its halls open a factory, and what an older request asked for stays what it was.
for (const [era, names] of Object.entries(NAMES.factory)) for (const name of names) for (const seed of [1, 2, 3]) assert.deepStrictEqual([interior({ name, seed }).kind, interior({ name, era, seed }).kind, interior({ name, era, seed }).era], ['factory', 'factory', era], name);
assert.strictEqual(interior({ kind: 'shop', era: 'victorian', name: 'Foundry', seed: 1 }).kind, 'shop'); assert.notStrictEqual(interior({ era: 'medieval', name: 'Workshop', seed: 1 }).kind, 'factory');
for (let seed = 0; seed < 20; seed++) assert(NAMES.factory[interior({ kind: 'factory', era: 'medieval', seed }).era], 'a medieval factory');
// Sight between levels, on a bare floor with one catwalk two squares wide, a tall crate and a wall.
{
  const rows = f => Array.from({ length: 5 }, (_, y) => Array.from({ length: 16 }, (_, x) => x === 15 ? T.WALL : f(x, y))), hall = { width: 16, height: 5, tiles: rows(x => x === 9 ? T.TREE : T.FLOOR), deck: { height: 4, tiles: rows(x => x < 2 ? T.BRIDGE : T.FENCE) } }, from = [1, 2, true];
  const ground = { ...hall, deck: undefined };
  assert(sees(ground, [1, 2], [8, 2]) && !sees(ground, [1, 2], [10, 2]));
  assert(sees(hall, [0.5, 1.2, true], [1.9, 3.7, true]));
  assert(!sees(ground, from, [1, 3]) && !sees(ground, from, [1, 3, true]));
  for (const [x, y] of [[-1, 2], [16, 2], [2, -1], [2, 5], [NaN, 2], [1, Infinity]]) {
    for (const up of [false, true]) assert(!sees(hall, from, [x, y, up]) && !sees(hall, [x, y, up], from));
  }
  assert(!sees(hall, from, [1, 2]) && !sees(hall, from, [2, 2]), 'through the floor you stand on'); assert(sees(hall, from, [5, 2]) && sees(hall, from, [8, 2]), 'down to the floor');
  assert(!sees(hall, from, [10, 2]) && sees(hall, [0, 1, true], [1, 3, true]), 'behind a crate, and along the catwalk'); assert(!sees(hall, [0, 2, true], [2, 2]), 'under the far edge');
}
// A laboratory: whoever works there sits at a bench, and a bigger one has a test chamber with its machine. The town's Library opens a library.
for (const size of SIZES) for (let seed = 0; seed < 40; seed++) {
  const { props, spots, rooms } = interior({ kind: 'lab', size, seed }), inside = (q, s) => s.x >= q.x && s.x < q.x + q.w && s.y >= q.y && s.y < q.y + q.h;
  for (const s of spots.filter(s => s.type === 'worker')) assert(props.some(q => q.piece === 'labbench' && DIRS.some(([i, j]) => inside(q, { x: s.x + i, y: s.y + j }))), `lab ${size} ${seed}: a worker at ${s.x},${s.y} with no bench`);
  if (size !== 'small') assert(rooms.some(r => r.type === 'test chamber' && props.some(q => q.piece === 'apparatus' && inside(r, q))), `lab ${size} ${seed}: no test chamber`);
  assert.strictEqual(interior({ name: 'Library', size, seed }).kind, 'library');
}
// Main Street accepts each sign name from the town. Its default ink and the explicit art choices share a layout.
const street = townEras.mainstreet;
for (const name of [...street.names, ...street.destinations]) {
  const m = interior({ era: 'mainstreet', name, seed: 'door-12', size: 'small' });
  assert(NAMES[m.kind].mainstreet.includes(name) && m.name === name && m.era === 'mainstreet' && m.art === 'comic', name);
}
for (const size of SIZES) {
  const opts = { era: 'mainstreet', seed: 1957, size };
  const diner = interior({ ...opts, name: "Rita's Diner" }), hardware = interior({ ...opts, name: "Hank's Hardware" });
  assert(diner.kind === 'restaurant' && diner.props.some(p => p.piece === 'bar'));
  assert.deepStrictEqual(diner.tiles, interior({ ...opts, era: 'fifties', name: 'Diner' }).tiles);
  assert(hardware.kind === 'shop' && hardware.props.some(p => p.piece === 'rack'));
  const bijou = interior({ ...opts, name: 'Bijou Theater' });
  assert(bijou.rooms.some(r => r.type === 'lobby') && bijou.rooms.some(r => r.type === 'auditorium'));
  assert(bijou.props.some(p => p.piece === 'moviescreen') && bijou.props.filter(p => p.piece === 'cinemaseat').length >= 4);
}
// Comic, cel and toon are ways of drawing and never change the layout.
for (const kind of KINDS) for (const era of erasFor(kind)) {
  const opts = { kind, era, size: 'small', seed: 3 };
  const plain = interior({ ...opts, art: 'realistic' });
  assert(!('art' in plain), `${kind}/${era}: realistic must omit art`);
  assert.deepStrictEqual(interior(opts), era === 'mainstreet' ? { ...plain, art: 'comic' } : plain, `${kind}/${era}: default art`);
  for (const style of ARTS.slice(1)) {
    const { art, ...rest } = interior({ ...opts, art: style });
    assert(art === style, `${kind}/${era}: art is ${art}, not ${style}`); assert.deepStrictEqual(rest, plain, `${kind}/${era}: ${style} changes the layout`);
  }
}
for (const [town, era, art] of [['comic', 'seventies', 'comic'], ['comicmedieval', 'medieval', 'comic'], ['comicjapan', 'japan', 'comic'], ['comicfuture', 'future', 'comic'], ['cel', 'seventies', 'cel'], ['toon', 'modern', 'toon']]) assert.deepStrictEqual(interior({ kind: 'home', era: town, seed: 3 }), interior({ kind: 'home', era, art, seed: 3 }), town);
// Noir borrows the town's palettes. Whatever the palette, the flat map keeps floors white, walls black and doors crimson.
{
  const noir = require('./public/houses/noir.js'), hex = c => [1, 3, 5].map(i => parseInt(c.length === 4 ? c[(i + 1) / 2] + c[(i + 1) / 2] : c.slice(i, i + 2), 16));
  for (const palette of ['classic', 'steel', 'neon', 'pulp', 'custom']) for (const [t, want] of [[T.FLOOR, '255,255,255'], [T.WALL, '0,0,0'], [T.DOOR, '220,20,60']]) {
    const data = new Uint8ClampedArray(16 * 16 * 4).fill(255); for (let i = 0; i < data.length; i += 4) data.set(hex(noir.tiles[t]), i);
    noir.print({ width: 16, height: 16, data }, noir.options(palette, '#abcdef', true, false));
    for (let i = 0; i < data.length; i += 4) assert.strictEqual(data.slice(i, i + 3).join(), want, `${palette}: tile ${t} prints as another ink`);
  }
}
// Every piece turns up somewhere, and feudal Japan keeps its own furniture.
{
  const met = new Set(), gather = (o, list = met) => { for (let level = 0, n = 1; level < n; level++) { const m = interior({ ...o, level }); n = m.levels; for (const q of m.props) list.add(q.piece); } return list; };
  for (const era of ERAS) { for (const kind of KINDS.filter(k => erasFor(k).includes(era))) for (let seed = 1; seed < (['dungeon', 'sewer', 'cave'].includes(kind) ? 2 : 6); seed++) gather({ kind, era, size: 'medium', seed }); for (const name of NAMES.shop[era]) gather({ kind: 'shop', era, name, size: 'medium', seed: 2 }); }
  for (const name of NAMES.military.modern) {
    const opts = { name, size: 'medium', seed: 5 }, m = interior(opts);
    assert(m.kind === 'military' && m.era === 'modern' && m.name === name);
    assert.deepStrictEqual(m, interior({ ...opts, kind: 'military', era: 'modern' }));
    gather(opts);
  }
  assert.deepStrictEqual(Object.keys(PIECES).filter(k => !met.has(k)), [], 'pieces no place uses');
  for (const kind of ['home', 'hotel']) for (let seed = 1; seed < 9; seed++) for (const k of gather({ kind, era: 'japan', seed }, new Set())) assert(!['couch', 'wingchair', 'recliner', 'canopybed', 'platformbed', 'ironbed', 'brassbed', 'nightstand', 'dresser'].includes(k), `a ${k} in feudal Japan`);
}
// The grid: square numbers are the level's own; hexes cover every open square and join up wherever squares do.
const { cells, cellAt } = require('./public/grid.js');
for (const shape of ['hex', 'square']) for (const bad of [NaN, Infinity, -Infinity]) {
  assert.strictEqual(cellAt({ tiles: [] }, shape, bad, 1), null);
  assert.strictEqual(cellAt({ tiles: [] }, shape, 1, bad), null);
}
// Moving markers onto the furniture must not change existing player starts.
assert.deepStrictEqual(interior({ kind: 'home', era: 'modern', size: 'medium', seed: 1 }).players[6], [11, 8]);
for (const kind of KINDS) for (const size of ['small', 'medium']) {
  const map = interior({ kind, size, seed: 3 }), squares = cells(map, 'square'), hexes = cells(map, 'hex'), id = c => `${c.col},${c.row}`, walk = c => WALKABLE.has(map.tiles[Math.floor(c.y)][Math.floor(c.x)]);
  assert(squares.every(c => map.tiles[c.row][c.col] !== T.WALL) && squares.length === map.tiles.flat().filter(v => v !== T.WALL).length, `${kind}: squares do not match the tiles`);
  assert.strictEqual(new Set(hexes.map(c => `${Math.floor(c.x)},${Math.floor(c.y)}`)).size, squares.length, `${kind}: a square with no hex`);
  for (const [shape, list] of [['square', squares], ['hex', hexes]]) for (const c of list) for (const [i, j] of [[0, 0], [0.3, 0.2], [-0.3, -0.2], [0, 0.45], [0.45, 0]]) assert.strictEqual(id(cellAt({ ...map, tiles: map.tiles.map(r => r.map(() => T.FLOOR)) }, shape, c.x + i, c.y + j)), id(c), `${kind}: ${shape} ${id(c)} is not found at its own middle`);
  const free = new Map(hexes.filter(walk).map(c => [id(c), c])), found = [free.values().next().value], seen = new Set(found.map(id));
  for (const c of found) for (const [i, j] of [[1, 0], [-1, 0], ...[-1, 1].flatMap(r => [[c.row & 1 ? 0 : -1, r], [c.row & 1 ? 1 : 0, r]])]) { const n = free.get(`${c.col + i},${c.row + j}`); if (n && !seen.has(id(n))) { seen.add(id(n)); found.push(n); } }
  assert.strictEqual(seen.size, free.size, `${kind}: hexes nobody can walk to`);
}
// Asking for a type gets that type, in an era that has it.
for (const kind in NAMES) for (const era in NAMES[kind]) for (const name of NAMES[kind][era]) {
  const m = interior({ kind, name, size: 'small', seed: 5 });
  assert(m.name === name && NAMES[kind][m.era].includes(name), `${name} came out as ${m.name} in ${m.era}`);
}
console.log(`general    ${mix.size} of ${KINDS.reduce((n, k) => n + erasFor(k).length, 0)} kind and era pairs in 400 random seeds`);

// (A stove counts as low: only its thin chimney goes higher.)
// Every piece can be drawn in every look, stays on its own squares, and names only surfaces that exist.
// Odd requests: text seeds differ, a name alone picks the right place, and a stray name never breaks or changes the layout.
{
  const warn = console.warn, a = interior({ kind: 'shop', seed: 'door-12' }), b = interior({ kind: 'shop', seed: 'door-99' }); console.warn = () => {};
  assert.notDeepStrictEqual(a.tiles, b.tiles); assert.deepStrictEqual(interior({ kind: 'shop', seed: 'door-12' }), a); assert.deepStrictEqual(interior({ kind: a.kind, seed: a.seed }), a, 'the seed handed back rebuilds it');
  for (const seed of [1e308, '1e308', '99999999999999999999', Infinity, '']) assert(Number.isSafeInteger(interior({ kind: 'shop', seed }).seed), `seed ${seed} is not a whole number`);
  for (let seed = 1; seed < 41; seed++) assert.strictEqual(interior({ name: 'Gun Range', seed }).kind, 'shop');
  for (const name of ['constructor', '__proto__', 'dungeon', 'Bob\'s']) { const m = interior({ kind: 'shop', name, seed: 3, size: 'small' }); assert(m.width < 20 && m.name === name, name); }
  for (const seed of [-4, 1.5, 1e15, NaN, Infinity, null, '', undefined]) assert(Number.isInteger(interior({ kind: 'home', seed }).seed));
  assert(interior({ kind: 'nope', era: 'nope', size: 'nope', level: 99 }).tiles); console.warn = warn;
}
const { DRAW, STOCK } = require('./public/pieces.js'), { look, SURFACES, LAMPS } = require('./public/looks.js');
for (const underground of [true, false]) {
  const glows = [];
  DRAW.stairsup({ L: look('home', 'modern'), level: { underground }, tube() {}, box(m, c) { if (m === 'glow') glows.push(c); } });
  assert.strictEqual(glows.at(-1), underground ? '#c8d8e0' : '#fff0cc');
}
const library = require('./public/library/library.json'), town = require('fs').readdirSync(__dirname + '/public/textures').join(' ');
// Every weapon is one we made ourselves: tools/arms.py writes down how, and the converter reads no other weapon models.
const fs = require('fs'), arms = require('./art-src/arms/made.json'), converter = fs.readFileSync(`${__dirname}/tools/goods.py`, 'utf8');
for (const [n, m] of Object.entries(arms)) assert(m.task && m.prompt && fs.existsSync(`${__dirname}/art-src/arms/${n}.glb`), `${n}: nothing says how it was made`);
assert.deepStrictEqual([...converter.matchAll(/^([A-Z]+) = '([^']*%s[^']*)'/gm)].map(m => m[1]), ['KENNEY', 'ARMS'], 'goods come from Kenney (CC0) and our own weapons only');
const goods = require('./public/models/goods.json'), simple = require('./public/models/goods-low.json'), hung = new Set(), size = name => { assert(goods[name], `no ${name} in goods.json`); return [0, 1, 2].map(k => { let lo = 1e9, hi = -1e9; for (let i = k; i < goods[name].v.length; i += 3) { lo = Math.min(lo, goods[name].v[i]); hi = Math.max(hi, goods[name].v[i]); } return (hi - lo) / 1000; }); }, measured = {};
assert.deepStrictEqual(Object.keys(goods), Object.keys(simple), 'the same goods at both detail levels');
const styles = Object.fromEntries(ARTS.slice(1).map(k => [k, require(`./public/${k}/${k}.json`)])), undrawn = new Set();
const drawn = m => { for (const k in styles) if (!styles[k].surfaces[m]) undrawn.add(`${k}: ${m}`); };
Object.keys(library).forEach(drawn);
for (const [style, { tiles, surfaces }] of Object.entries(styles)) {
  for (const k in tiles) assert(fs.existsSync(`${__dirname}/public/${style}/${k}.jpg`), `${style}: no tile ${k}`);
  for (const [k, [, main]] of Object.entries(tiles)) { const c = [1, 3, 5].map(i => parseInt(main.slice(i, i + 2), 16)); assert(Math.max(...c) < Math.min(...c) * 2.6 || !Object.values(surfaces).some(([t, tint]) => t === k && /^#/.test(tint)), `${style}: ${k} is too strongly coloured to tint; its greys would come out the opposite colour`); }
  for (const [k, [tile]] of Object.entries(surfaces)) assert(tile === null || tiles[tile], `${style}: ${k} wants a tile called ${tile}`);
}
const missing = new Set(), use = (id, [m, tint]) => {
  assert(/^#[0-9a-f]{3,6}$/i.test(tint), `${id}: bad tint ${m} ${tint}`);
  if (!library[m] && !['glow', 'fire', 'paint', 'leaf', 'checker', 'glass'].includes(m) && !town.includes(m)) missing.add(m);
  if (!['glow', 'fire', 'paint', 'leaf', 'checker', 'glass'].includes(m) ) drawn(m);
};
assert.deepStrictEqual(Object.keys(DRAW).sort(), Object.keys(PIECES).sort(), 'every piece has a drawing');
const looksTried = [...NAMES.military.modern.map(name => ['military', 'modern', { name }]), ...['shop', 'library', 'lab', 'prison', 'dungeon', 'sewer', 'cave', 'factory'].flatMap(k => erasFor(k).map(e => [k, e, {}])),
  ...Object.keys(SURFACES).flatMap(surface => [['shop', 'modern', { surface }], ['cave', 'castle', { surface }]]), ...NAMES.shop.mainstreet.map(name => ['shop', 'mainstreet', { name }]), ...NAMES.shop.modern.map(name => ['shop', 'modern', { name }]), ...Object.keys(LAMPS).map(light => ['dungeon', 'castle', { light }])];
for (const [kind, era, pick] of looksTried) {
  const L = look(kind, era, pick), of = `${kind}/${era}/${pick.surface || pick.light || ''}`;
  for (const part of ['wall', 'floor', 'ceil', 'trim', 'dado', 'dark', 'steel', 'rail', 'loft']) if (L[part]) use(`${of} ${part}`, L[part]);
  for (const piece in DRAW) for (const few of [false, true]) {
    const [w, d, type] = PIECES[piece], id = `${piece} in ${of}`, solid = type === 'low' || type === 'tall';
    let n = 7;
    const point = (x, y, z) => {
      assert([x, y, z].every(Number.isFinite), `${id}: not a number`);
      if (solid) assert(Math.abs(x) < w / 2 + 0.1 && Math.abs(z) < d / 2 + 0.1 && !(type === 'low' && y > 1.45 && !['stove', 'canopybed'].includes(piece)) /* a pipe and four posts: you see past them */, `${id}: sticks out at ${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)}`);
    };
    for (const draw of piece === 'shelf' && ['fifties', 'nineties'].includes(era) ? [DRAW.shelf, ...Object.values(STOCK)] : [DRAW[piece]]) draw({
      L, era: period(era), glow: L.light, name: trade(era, pick.name) || 'Sample', level: { kind, underground: !['shop', 'library', 'lab', 'prison'].includes(kind) }, r: () => (n = n * 16807 % 2147483647) / 2147483647,
      panel: (design, value, x, y, z, w, h, horizontal) => {
        point(x - w / 2, y, horizontal ? z - h / 2 : z);
        point(x + w / 2, horizontal ? y : y + h, horizontal ? z + h / 2 : z);
      },
      w, geo: new Proxy({}, { get: (_, k) => k }),
      box: (m, t, x, y, z, a, b, c) => { use(id, [m, t]); point(x - a / 2, y, z - c / 2); point(x + a / 2, y + b, z + c / 2); },
      slab: (m, t, x, y, z, a, b, c) => { use(id, [m, t]); point(x - a / 2, y, z - c / 2); point(x + a / 2, y + b, z + c / 2); },
      shape: (m, t, g, x, y, z, a, b, c) => { use(id, [m, t]); point(x - a / 2, y, z - c / 2); point(x + a / 2, y + b / 2, z + c / 2); },
      tube: (m, t, a, b) => { use(id, [m, t]); point(...a); point(...b); }, spike: (m, t, a, b) => { use(id, [m, t]); point(...a); point(...b); },
      leaf: (t, a, b) => { use(id, ['leaf', t]); point(...a); point(...b); },
      few, walled: !few, size: name => measured[name] ||= size(name),
      good: (name, x, y, z, { tint = '#ffffff', yaw = 0, roll = 0, pitch = 0, size: k = 1 } = {}) => {
        const [w2, h2, d2] = (measured[name] ||= size(name)).map(v => v * k); hung.add(name); use(id, ['paint', tint]); assert([yaw, roll, pitch, k].every(Number.isFinite), `${id}: bad turn for ${name}`);
        for (const a of [-w2 / 2, w2 / 2]) for (const b of [0, h2]) for (const c of [-d2 / 2, d2 / 2]) { // the corners of its box, rolled, then pitched, then turned
          const x1 = a * Math.cos(roll) - b * Math.sin(roll), y1 = a * Math.sin(roll) + b * Math.cos(roll), y2 = y1 * Math.cos(pitch) - c * Math.sin(pitch), z2 = y1 * Math.sin(pitch) + c * Math.cos(pitch);
          point(x + x1 * Math.cos(yaw) + z2 * Math.sin(yaw), y + y2, z - x1 * Math.sin(yaw) + z2 * Math.cos(yaw)); assert(y + y2 > -0.02, `${id}: ${name} sinks into the floor`);
        }
      },
    });
  }
}
assert.deepStrictEqual([...missing], [], 'surfaces that do not exist');
assert.deepStrictEqual([...undrawn], [], 'surfaces a style has no drawing for');
for (const name in library) for (const f of ['color.jpg', 'normal.jpg', 'orm.jpg', 'ball.jpg', ...(library[name][4]?.glow ? ['glow.jpg'] : [])]) assert(require('fs').existsSync(`${__dirname}/public/library/${name}/${f}`), `${name}: no ${f}`);
console.log(`looks      ${Object.keys(DRAW).length} pieces drawn in ${looksTried.length} looks · ${hung.size} of ${Object.keys(goods).length} goods used · ${Object.keys(library).length} surfaces complete`);
