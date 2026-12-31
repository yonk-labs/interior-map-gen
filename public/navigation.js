// Optional game data, derived from a finished floor. Loading this file never changes a seed.
((build) => {
  if (typeof module !== 'undefined') module.exports = build;
  else Object.assign(window.indoors, build(window.indoors, { T, WALKABLE }));
})(({ DIRS, PIECES, doorFrame, interior }, { T, WALKABLE }) => {
  // Each layer occupies one contiguous range. Only a real flight joins the two.
  function board(map, blocked) {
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
    const open = n => {
      if (n < 0 || n >= count) return false;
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
    const { count, key, point, cell, open, ends, stairs, neighbours, search } = board(map);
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
  // Replay the original options on every floor. Filling in random choices from
  // the first result would change how many rolls the generator makes.
  function bundle(options = {}) {
    const floors = [];
    do {
      const floor = interior({ ...options, level: floors.length });
      for (const k of ['surface', 'light']) if (options[k] !== undefined) floor[k] = options[k];
      floor.navigation = navigation(floor);
      floors.push(floor);
    } while (floors.length < floors[0].levels);
    return { format: 'indoors', version: 1, tileNames: Object.keys(T), floors };
  }
  return { path, navigation, bundle };
});
