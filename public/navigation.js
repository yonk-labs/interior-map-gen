// Optional game data, derived from a finished floor. Loading this file never changes a seed.
((build) => {
  if (typeof module !== 'undefined') module.exports = build;
  else Object.assign(window.indoors, build(window.indoors, { T, WALKABLE }));
})(({ DIRS, PIECES, doorFrame, interior, dice }, { T, WALKABLE }) => {
  // Each layer occupies one contiguous range. Only a real flight joins the two.
  function board(map, blocked, all = false) {
    const { width: w, height: h, deck } = map, area = w * h, count = deck ? area * 2 : area;
    const key = (x, y, up = false) => x + y * w + (up ? area : 0);
    const point = n => n >= area ? [n % w, Math.floor((n - area) / w), true] : [n % w, Math.floor(n / w)];
    const cell = p => {
      if (!Array.isArray(p) || p.length > 3) return -1;
      const [x, y, up = false] = p;
      if (typeof up !== 'boolean' || !Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= w || y >= h || (up && !deck)) return -1;
      return key(x, y, up);
    };
    const ends = new Set(map.exits.map(e => key(e.x, e.y))), flights = new Map(), stairs = [];
    const gates = new Set();
    if (!all) for (const e of map.events || []) if (isGate(e)) gates.add(key(e.x, e.y));
    const open = n => {
      if (n < 0 || n >= count || gates.has(n)) return false;
      const up = n >= area, x = n % w, y = Math.floor((n % area) / w);
      return WALKABLE.has((up ? deck : map).tiles[y][x]) && !blocked?.(x, y, up);
    };
    for (const s of deck?.stairs || []) {
      const [i, j] = DIRS[s.turn], lanes = [];
      for (let k = 0; k < (i ? s.h : s.w); k++) {
        const dx = Math.abs(j) * k, dy = Math.abs(i) * k;
        const foot = [s.foot.x + dx, s.foot.y + dy], head = [s.head.x + dx, s.head.y + dy, true];
        const a = cell(foot), b = cell(head);
        if (!open(a) || !open(b)) continue;
        for (const [from, to] of [[a, b], [b, a]]) {
          if (!flights.has(from)) flights.set(from, []);
          flights.get(from).push(to);
        }
        lanes.push({ foot, head });
      }
      stairs.push({ ...s, foot: { ...s.foot }, head: { ...s.head }, lanes });
    }
    function neighbours(n, visit) {
      const x = n % w, y = Math.floor((n % area) / w);
      if (y + 1 < h) visit(n + w);
      if (x + 1 < w) visit(n + 1);
      if (y) visit(n - w);
      if (x) visit(n - 1);
    }
    // Exits are destinations. Walking across one would change the floor.
    function search(start, goal = -1) {
      const previous = new Int32Array(count).fill(-1), distance = new Int32Array(count).fill(-1);
      const queue = new Int32Array(count);
      let end = 0, current = start;
      function visit(n) {
        if (distance[n] !== -1 || !open(n)) return;
        previous[n] = current;
        distance[n] = distance[current] + 1;
        queue[end++] = n;
      }
      if (open(start)) {
        distance[start] = 0;
        queue[end++] = start;
      }
      for (let k = 0; k < end; k++) {
        current = queue[k];
        if (current === goal) break;
        if (current !== start && ends.has(current)) continue;
        neighbours(current, visit);
        flights.get(current)?.forEach(visit);
      }
      return { previous, distance };
    }
    return { count, key, point, cell, open, ends, stairs, neighbours, search };
  }

  // Shortest four-way route including both endpoints. A flight costs one move.
  function path(map, from, to, { blocked } = {}) {
    const b = board(map, blocked), start = b.cell(from), goal = b.cell(to);
    if (start < 0 || goal < 0 || !b.open(goal)) return null;
    const { previous, distance } = b.search(start, goal);
    if (distance[goal] < 0) return null;
    const route = [];
    for (let n = goal; ; n = previous[n]) {
      route.push(b.point(n));
      if (n === start) return route.reverse();
    }
  }

  // A named rectangle may overlap another, contain walls or have separate
  // walkable parts. Flood those parts individually, including unnamed passages.
  function navigation(map) {
    const { count, key, point, cell, open, ends, stairs, neighbours, search } = board(map, null, true);
    const { distance } = search(key(map.start.x, map.start.y));
    const id = (type, q, up = false) => [map.level, up ? 'deck' : 'floor', type, q.x, q.y].join('/');
    const owner = new Int32Array(count).fill(-1), areas = [], at = new Array(count);
    const rooms = map.rooms.map((r, index) => {
      for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) {
        const n = key(x, y), other = map.rooms[owner[n]];
        if (!other || r.w * r.h < other.w * other.h) owner[n] = index;
      }
      return { ...r, id: id('room', r) + '/' + r.w + 'x' + r.h, areas: [], distance: null };
    });
    const doors = [], doorAt = new Map();
    map.tiles.forEach((row, y) => row.forEach((v, x) => {
      if (v !== T.DOOR) return;
      const door = { id: id('door', { x, y }), x, y, ...doorFrame(map, x, y), areas: [] };
      if (map.events) door.closed = closed(map, x, y);
      doors.push(door);
      doorAt.set(key(x, y), door);
    }));
    // A door gets its own node. Games can lock it by excluding that node.
    for (let n = 0; n < count; n++) {
      if (at[n] || !open(n) || ends.has(n)) continue;
      const [x, y, up = false] = point(n), door = doorAt.get(n);
      const room = !door && rooms[owner[n]];
      const area = { id: id('area', { x, y }, up), room: room?.id || null, door: door?.id || null,
        up, entry: null, distance: null, links: [] };
      at[n] = area;
      areas.push(area);
      const line = [n];
      for (const m of line) {
        if (distance[m] >= 0 && (area.distance === null || distance[m] < area.distance)) {
          area.entry = point(m);
          area.distance = distance[m];
        }
        if (!door) neighbours(m, next => {
          if (at[next] || owner[next] !== owner[n] || doorAt.has(next) || ends.has(next) || !open(next)) return;
          at[next] = area;
          line.push(next);
        });
      }
      if (room) {
        room.areas.push(area.id);
        if (area.distance !== null && (room.distance === null || room.distance > area.distance)) room.distance = area.distance;
      }
    }
    const link = (a, b) => { if (a && b && a !== b && !a.links.includes(b.id)) a.links.push(b.id); };
    at.forEach((area, n) => neighbours(n, m => link(area, at[m])));
    for (const [n, door] of doorAt) {
      neighbours(n, m => { if (at[m] && !door.areas.includes(at[m].id)) door.areas.push(at[m].id); });
    }
    for (const s of stairs) {
      s.id = id('flight', s);
      for (const { foot, head } of s.lanes) {
        const a = at[cell(foot)], b = at[cell(head)];
        link(a, b); link(b, a);
      }
    }
    const exits = map.exits.map(e => ({ ...e, stand: { ...e.stand }, id: id('exit', e), area: at[key(e.stand.x, e.stand.y)]?.id || null,
      door: doorAt.get(key(e.x, e.y))?.id || null }));
    const props = [], spots = [];
    for (const layer of [map, map.deck]) {
      if (!layer) continue;
      const up = layer !== map, solid = new Map();
      for (const q of layer.props) {
        const type = PIECES[q.piece][2], approaches = new Set();
        const prop = { ...q, id: id('prop', q, up) + '/' + q.piece + '/' + q.turn, up, class: type, approaches: [] };
        const add = n => { if (at[n] && distance[n] >= 0) approaches.add(n); };
        for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) {
          const n = key(x, y, up);
          if (type === 'low' || type === 'tall' || type === 'stairs') solid.set(n, prop);
          if (at[n]) add(n);
          else neighbours(n, add);
        }
        prop.approaches = [...approaches].sort((a, b) => distance[a] - distance[b]).map(point);
        props.push(prop);
      }
      for (const s of layer.spots) {
        const n = key(s.x, s.y, up), prop = solid.get(n);
        const target = at[n] && distance[n] >= 0 ? point(n) : prop?.approaches[0] || null;
        spots.push({ ...s, id: id('spot', s, up) + '/' + s.type, up, prop: prop?.id || null,
          room: rooms[owner[n]]?.id || null, target, distance: target ? distance[cell(target)] : null });
      }
    }
    return { version: 1, rooms, areas, doors, exits, stairs, props, spots };
  }
  // Each generated place has one pair of stairs between consecutive floors.
  // Taking a detour to another floor can only return through the same pair.
  function journey(game, from, to, { blocked } = {}) {
    const locate = p => Array.isArray(p) && Number.isInteger(p[0]) && game.floors.find(f => f.level === p[0]);
    let floor = locate(from);
    const goal = locate(to);
    if (!floor || !goal) return null;
    const route = [], step = Math.sign(goal.level - floor.level);
    let start = from.slice(1);
    for (;;) {
      const here = floor.level, next = here + step;
      const exit = floor !== goal && floor.exits.find(e => e.to === next);
      if (floor !== goal && !exit) return null;
      const segment = path(floor, start, exit ? [exit.x, exit.y] : to.slice(1),
        { blocked: blocked && ((...p) => blocked(...p, here)) });
      if (!segment) return null;
      for (const p of segment) route.push([here, ...p]);
      if (!exit) return route;
      floor = game.floors.find(f => f.level === next);
      const arrival = floor?.exits.find(e => e.to === here)?.stand;
      if (!arrival) return null;
      start = [arrival.x, arrival.y];
    }
  }

  // Rotate a newly generated building a quarter turn clockwise. Turn 0 faces down.
  function rotate(map) {
    const { width: w, height: h } = map;
    const grid = rows => Array.from({ length: w }, (_, y) => Array.from({ length: h }, (_, x) => rows[h - x - 1][y]));
    const spin = q => {
      [q.x, q.y] = [h - q.y - (q.h || 1), q.x];
      if (q.w) [q.w, q.h] = [q.h, q.w];
      if (q.turn !== undefined) q.turn = (q.turn + 3) % 4;
    };
    for (const layer of [map, map.deck]) if (layer) {
      layer.tiles = grid(layer.tiles);
      for (const q of [...layer.props, ...layer.spots]) spin(q);
    }
    for (const s of map.deck?.stairs || []) {
      spin(s);
      // The canonical lane is always the leftmost or topmost.
      const [i, j] = DIRS[s.turn];
      s.foot = { x: s.x + (i > 0 ? s.w : i), y: s.y + (j > 0 ? s.h : j) };
      s.head = { x: s.x + (i < 0 ? s.w : -i), y: s.y + (j < 0 ? s.h : -j) };
    }
    for (const r of map.rooms) spin(r);
    for (const e of map.exits) spin(e);
    for (const p of new Set([map.start, ...map.exits.map(e => e.stand)])) spin(p);
    for (const p of new Set([...map.players, ...map.spawns.A, ...map.spawns.B])) [p[0], p[1]] = [h - p[1] - 1, p[0]];
    map.width = h; map.height = w;
  }

  function design(options = {}) {
    const map = interior(options);
    const { entrance = 'S', locks = 0, secret = false, traps = 0, enemies } = options;
    const turns = 'SWNE'.indexOf(entrance);
    if (turns < 0 || entrance.length !== 1 || (turns && ['cave', 'dungeon', 'sewer'].includes(map.kind))) throw Error('Choose a building for a compass entrance');
    for (let i = 0; i < turns; i++) rotate(map);
    if (!locks && !secret && !traps && enemies === undefined) return map;
    if (map.kind !== 'dungeon') throw Error('Choose Dungeon for encounter controls');
    for (const [n, limit] of [[locks, 12], [traps, 100], [enemies ?? 0, 100]])
      if (!Number.isInteger(n) || n < 0 || n > limit) throw Error('Encounter count out of range');
    const events = map.events = [], width = map.width, index = (x, y) => x + y * width;
    const reserved = new Set(map.players.map(([x, y]) => index(x, y)));
    for (const e of map.exits) for (const q of [e, e.stand]) reserved.add(index(q.x, q.y));
    for (const p of map.props) if (PIECES[p.piece][2] === 'stairs')
      for (let x = p.x; x < p.x + p.w; x++) for (let y = p.y; y < p.y + p.h; y++) reserved.add(index(x, y));
    if (enemies !== undefined) map.spots = map.spots.filter(s => s.type !== 'enemy');
    for (const s of map.spots) reserved.add(index(s.x, s.y));
    const random = dice(map.seed, map.level, 'adventure');
    // Hide every threshold of one optional room. Never hide the only way to the next floor.
    if (secret) {
      for (const r of random.shuffle(map.rooms)) {
        if (r.wild || ['entrance', 'stair hall', 'boss lair'].includes(r.type)) continue;
        const gates = [];
        for (const [i, j] of DIRS) for (let k = 0; k < (i ? r.h : r.w); k++) {
          const x = r.x + (i ? i > 0 ? r.w : -1 : k), y = r.y + (j ? j > 0 ? r.h : -1 : k);
          if (WALKABLE.has(map.tiles[y][x]) && WALKABLE.has(map.tiles[y - j][x - i])) gates.push({ type: 'secret', x, y });
        }
        if (!gates.length || gates.some(g => reserved.has(index(g.x, g.y)))) continue;
        const b = board(map, (x, y) => gates.some(g => g.x === x && g.y === y));
        const { distance } = b.search(b.cell(map.players[0]));
        if (map.exits.some(e => distance[index(e.x, e.y)] < 0)) continue;
        r.secret = true;
        for (const g of gates) { map.tiles[g.y][g.x] = T.DOOR; events.push(g); reserved.add(index(g.x, g.y)); }
        break;
      }
      if (!events.length) throw Error('No optional room to hide on this floor. Try a different seed.');
    }
    const doors = [], free = [];
    map.tiles.forEach((row, y) => row.forEach((v, x) => {
      if (reserved.has(index(x, y))) return;
      if (v === T.DOOR) doors.push({ x, y });
      if (v === T.FLOOR) free.push({ x, y });
    }));
    if (doors.length < locks) throw Error('Too few doors for that many locks');
    for (const q of random.shuffle(doors).slice(0, locks)) events.push({ type: 'lock', ...q });
    const b = board(map), { distance } = b.search(b.cell(map.players[0]));
    const pool = random.shuffle(free);
    if (locks) {
      const i = pool.findIndex(q => distance[index(q.x, q.y)] > 1);
      if (i < 0) throw Error('No reachable key location');
      events.push({ type: 'key', ...pool.splice(i, 1)[0] });
    }
    if (pool.length < traps + (enemies || 0)) throw Error('Too few free squares');
    for (let i = 0; i < traps; i++) events.push({ type: 'trap', ...pool.pop() });
    for (let i = 0; i < enemies; i++) map.spots.push({ type: 'enemy', ...pool.pop() });
    return map;
  }

  const isGate = e => !e.used && (e.type === 'lock' || e.type === 'secret');
  function closed(map, x, y) {
    return !!map.events?.some(e => isGate(e) && e.x === x && e.y === y);
  }
  // Pickups and traps fire on entry. Deliberate searches reveal adjacent secret doors.
  function interact(map, at, search = false) {
    if (!map.events || !Array.isArray(at) || at[2]) return null;
    const [x, y] = at;
    if (!Number.isInteger(x) || !Number.isInteger(y) || !WALKABLE.has(map.tiles[y]?.[x]) || closed(map, x, y)) return null;
    const event = map.events.find(e => !e.used && (search ?
      e.type === 'secret' && Math.abs(e.x - x) + Math.abs(e.y - y) === 1 :
      ['key', 'trap'].includes(e.type) && e.x === x && e.y === y));
    if (!event) return null;
    event.used = true;
    if (event.type === 'key') for (const e of map.events) if (e.type === 'lock') e.used = true;
    if (map.navigation) map.navigation = navigation(map);
    return event;
  }

  // Replay the original options on every floor. Filling in random choices from
  // the first result would change how many rolls the generator makes.
  function bundle(options = {}) {
    const floors = [];
    do {
      const floor = design({ ...options, level: floors.length });
      for (const k of ['surface', 'light']) if (options[k] !== undefined) floor[k] = options[k];
      floor.navigation = navigation(floor);
      floors.push(floor);
    } while (floors.length < floors[0].levels);
    return { format: 'indoors', version: 1, tileNames: Object.keys(T), floors };
  }
  return { path, navigation, bundle, journey, design, closed, interact };
});
