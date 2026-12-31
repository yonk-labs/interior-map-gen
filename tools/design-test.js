// Also run in the Pages job through test.js.
const assert = require('node:assert/strict');
const { bundle, design, path, journey, closed, interact, readGame, navigation } = require('../public/interior.js');
const { solid } = require('../public/walk.js');

const options = { kind: 'dungeon', size: 'small', seed: 7, era: 'modern', rooms: 5, floors: 3, enemies: 9, secret: true, traps: 4, locks: 2 };
const game = bundle(options);
assert.deepEqual(bundle(options), game);
assert.equal(game.floors.length, 3);
assert.throws(() => design({ ...options, rooms: 200 }), /rooms/);
assert.throws(() => design({ ...options, floors: -1 }), /floors/);
assert.throws(() => design({ ...options, traps: 1.5 }), /count/);
for (const m of game.floors) {
  assert.equal(m.rooms.filter(r => !r.wild).length, 5);
  assert.equal(m.spots.filter(s => s.type === 'enemy').length, 9);
  assert.equal(m.events.filter(e => e.type === 'trap').length, 4);
  const entry = m.players[0], get = type => m.events.find(e => e.type === type);
  const key = get('key'), lock = get('lock'), trap = get('trap');
  assert(path(m, entry, [key.x, key.y]));
  assert(!path(m, entry, [lock.x, lock.y]));
  assert(solid(m, lock.x, lock.y));
  assert.equal(interact(m, [key.x, key.y, true]), null);
  assert.equal(interact(m, [key.x, key.y]), key);
  assert.equal(interact(m, [key.x, key.y]), null);
  assert(!solid(m, lock.x, lock.y));
  assert(path(m, entry, [lock.x, lock.y]));
  assert.equal(interact(m, [trap.x, trap.y]), trap);
  assert.equal(interact(m, [trap.x, trap.y]), null);
  for (const e of m.exits) assert(path(m, entry, [e.x, e.y]));
  const room = m.rooms.find(r => r.secret);
  const inside = m.navigation.areas.find(a => a.room === m.navigation.rooms.find(r => r.secret).id).entry;
  assert(room && !path(m, entry, inside));
  const gate = get('secret');
  assert(closed(m, gate.x, gate.y));
  const approach = path({ ...m, events: [] }, entry, [gate.x, gate.y]).at(-2);
  assert(interact(m, approach, true));
  assert(path(m, entry, inside));
}
const reread = readGame(game);
assert.deepEqual(reread.floors[0].events, game.floors[0].events);
const from = [0, ...game.floors[0].players[0]], to = [2, ...game.floors[2].players[1]];
for (const [a, b] of [[from, to], [to, from]]) {
  const route = journey(game, a, b);
  assert.deepEqual(route[0], a);
  assert.deepEqual(route.at(-1), b);
  assert.equal(route.filter(([level], i) => i && route[i - 1][0] !== level).length, 2);
}
assert.equal(journey(game, from, to, { blocked: (x, y, up, level) => level === 1 }), null);
assert.equal(journey(game, from, [99, 1, 1]), null);
for (const entrance of 'SWNE') {
  const m = design({ kind: 'factory', size: 'medium', era: 'modern', seed: 7, entrance });
  const exit = m.exits.find(e => e.to === 'out');
  assert({ S: exit.y === m.height - 1, W: exit.x === 0, N: exit.y === 0, E: exit.x === m.width - 1 }[entrance]);
  const n = navigation(m);
  assert(n.stairs.every(s => s.lanes.length === 2));
  assert.equal(n.spots.find(s => s.up && s.type === 'guard').distance, 59);
  assert(readGame(m).single);
}
const original = bundle({ kind: 'hotel', size: 'large', seed: 'door-12' });
const single = original.floors[1];
single.navigation = { bad: true };
assert.deepEqual(readGame(single).floors[0].navigation, navigation(single));
assert.throws(() => readGame({ ...original, version: 2 }));
assert.throws(() => readGame({ ...original, floors: original.floors.slice(1) }));
for (const change of [
  m => m.tiles.pop(), m => m.tiles[1][1] = 999, m => m.rooms[0].w = 999, m => m.exits = [],
  m => m.props[0].piece = 'constructor', m => m.players[0] = [-1, 2], m => m.surface = 'bogus',
]) {
  const bad = structuredClone(single);
  change(bad);
  assert.throws(() => readGame(bad));
}
