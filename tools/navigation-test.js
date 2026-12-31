// Run directly with node tools/navigation-test.js and in the general suite.
const assert = require('node:assert/strict');
const { T } = require('../public/houses/town.js');
const { path, navigation, interior, bundle } = require('../public/interior.js');

const f = T.FLOOR, w = T.WALL, d = T.DOOR;
const tiny = { tiles: [[f, d, f], [f, f, f]], width: 3, height: 2, exits: [] };
assert.deepEqual(path(tiny, [0, 0], [2, 0]), [[0, 0], [1, 0], [2, 0]]);
assert.deepEqual(path(tiny, [0, 0], [0, 0]), [[0, 0]]);
const lock = (x, y, up) => x === 1 && y === 0 && up === false;
assert.deepEqual(path(tiny, [0, 0], [2, 0], { blocked: lock }), [[0, 0], [0, 1], [1, 1], [2, 1], [2, 0]]);
assert.equal(path(tiny, [0, 0], [1, 0], { blocked: lock }), null);
assert.equal(path(tiny, [1, 0], [0, 0], { blocked: lock }), null);
for (const bad of [[3, 0], [-1, 1], [0, 2], [1.5, 0], [0, 0, true], [0, 1, 'floor'], [NaN, 0], [], null]) {
  assert.equal(path(tiny, bad, [0, 0]), null);
  assert.equal(path(tiny, [0, 0], bad), null);
}
tiny.tiles[1] = [f, w, w];
tiny.exits = [{ x: 1, y: 0, to: 1 }];
assert.equal(path(tiny, [0, 1], [2, 0]), null); // no wrapping, no crossing a stair
assert.equal(path(tiny, [0, 1], [1, 1]), null);
assert.equal(path(tiny, [0, 1], [1, 0]).length, 3);

function check(map) {
  const before = JSON.stringify(map), nav = navigation(map);
  const ids = Object.values(nav).filter(Array.isArray).flat().map(q => q.id);
  assert(!ids.includes(undefined));
  assert.equal(new Set(ids).size, ids.length);
  const byId = new Map(nav.areas.map(a => [a.id, a]));
  const seen = new Set([nav.areas.find(a => a.distance === 0).id]);
  for (const id of seen) for (const link of byId.get(id).links) {
    assert(byId.get(link).links.includes(id));
    seen.add(link);
  }
  assert.equal(seen.size, nav.areas.length);
  for (const r of nav.rooms) for (const id of r.areas) assert.equal(byId.get(id).room, r.id);
  for (const a of nav.areas) assert.equal(path(map, map.players[0], a.entry).length - 1, a.distance);
  for (const e of nav.exits) {
    assert(byId.has(e.area));
    assert(path(map, map.players[0], [e.x, e.y]));
    if (e.door) assert(nav.doors.some(d => d.id === e.door && d.kind === 'out'));
  }
  for (const door of nav.doors) {
    assert.equal(map.tiles[door.y][door.x], T.DOOR);
    if (door.kind !== 'out') assert.deepEqual(nav.areas.find(a => a.door === door.id).links, door.areas);
  }
  for (const s of nav.spots) {
    const prop = nav.props.find(q => q.id === s.prop);
    if (s.prop) assert(prop && prop.up === s.up);
    if (s.target) {
      assert.equal(path(map, map.players[0], s.target).length - 1, s.distance);
      if (prop) assert.deepEqual(prop.approaches[0], s.target);
    } else {
      assert.equal(s.distance, null);
      assert.deepEqual(prop.approaches, []);
    }
  }
  assert.equal(JSON.stringify(map), before);
  return nav;
}

const options = { size: 'medium', era: 'modern', seed: 7 };
const factory = interior({ ...options, kind: 'factory' }), nav = check(factory);
assert.deepEqual(nav, navigation(interior({ ...options, kind: 'factory', art: 'cel' })));
assert(nav.stairs.length > 0);
const closed = new Set(nav.stairs.flatMap(s => s.lanes.map(lane => String(lane.head))));
for (const stair of nav.stairs) {
  assert.equal(stair.lanes.length, 2);
  for (const { foot, head } of stair.lanes) {
    assert.deepEqual(path(factory, foot, head), [foot, head]);
    assert.deepEqual(path(factory, head, foot), [head, foot]);
  }
}
const guard = nav.spots.find(s => s.up && s.type === 'guard');
assert.equal(path(factory, factory.players[0], guard.target, { blocked: (...p) => closed.has(String(p)) }), null);
assert(check(interior({ ...options, kind: 'prison' })).doors.some(d => d.kind === 'bars'));
check(interior({ ...options, kind: 'dungeon', seed: 9, level: 1 }));
for (const place of [{ kind: 'hotel', size: 'large', seed: 'door-12' }, { seed: 11 }, { ...options, kind: 'dungeon' }]) {
  const game = JSON.parse(JSON.stringify(bundle({ ...place, level: 1, surface: 'lava', light: 'torch' })));
  assert.equal(game.format, 'indoors');
  assert.equal(game.version, 1);
  assert.equal(game.tileNames[T.DOOR], 'DOOR');
  assert.equal(game.floors.length, interior(place).levels);
  const ids = new Set();
  game.floors.forEach(({ navigation: nav, surface, light, ...floor }, level) => {
    assert.equal(surface, 'lava');
    assert.equal(light, 'torch');
    assert.deepEqual(floor, JSON.parse(JSON.stringify(interior({ ...place, level }))));
    assert.deepEqual(nav, JSON.parse(JSON.stringify(navigation(floor))));
    for (const list of Object.values(nav).filter(Array.isArray)) for (const { id } of list) {
      assert(!ids.has(id));
      ids.add(id);
    }
  });
}

// Furniture cut off on four sides is still a marker, with no usable approach.
const chest = { piece: 'chest', x: 2, y: 0, w: 1, h: 1, turn: 0 };
const boxed = { ...tiny, tiles: [[f, w, T.COVER], [f, f, w]], exits: [], level: 0, start: { x: 0, y: 0 },
  players: [[0, 0]], rooms: [], props: [chest], spots: [{ type: 'loot', x: 2, y: 0 }] };
assert.equal(check(boxed).spots[0].target, null);
