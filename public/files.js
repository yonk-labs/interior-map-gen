// Read exported data without trusting cached navigation, material names or array sizes.
((build) => {
  if (typeof module !== 'undefined') module.exports = build;
  else Object.assign(window.indoors, build(window.indoors, { T, WALKABLE }, looks));
})(({ KINDS, SIZES, ERAS, ARTS, PIECES, NAMES, navigation, path }, { T, WALKABLE }, looks) => {
  const tiles = new Set([T.WALL, T.FLOOR, T.DOOR, T.COVER, T.TREE, T.FENCE, T.WATER, T.BRIDGE]);
  const int = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
  const word = v => typeof v === 'string' && v.length > 0 && v.length <= 256 && !Object.hasOwn(Object.prototype, v);
  function check(ok, why) { if (!ok) throw Error(why); }
  function list(a, max, name) {
    check(Array.isArray(a) && a.length <= max, 'Invalid ' + name);
    return a;
  }
  function validate(m) {
    const { width: w, height: h, level, levels, kind, era } = m;
    check(int(w, 3, 192) && int(h, 3, 192), 'Invalid dimensions');
    check(int(levels, 1, 16) && int(level, 0, levels - 1), 'Invalid floor number');
    check(KINDS.includes(kind) && ERAS.includes(era) && SIZES.includes(m.size) && word(m.name) &&
      Number.isFinite(m.seed) && (kind !== 'factory' || Object.hasOwn(NAMES.factory, era)), 'Invalid place');
    check((m.art === undefined || ARTS.includes(m.art)) &&
      [m.surface, m.light].every((s, i) => s === undefined || s === '' || (word(s) && Object.hasOwn(i ? looks.LAMPS : looks.SURFACES, s))), 'Invalid art, surface or light');
    const point = q => q && int(q.x, 0, w - 1) && int(q.y, 0, h - 1);
    const rect = q => point(q) && int(q.w, 1, w - q.x) && int(q.h, 1, h - q.y);
    const stand = q => point(q) && int(q.turn, 0, 3) && WALKABLE.has(m.tiles[q.y][q.x]);
    const shape = (q, piece) => {
      if (!rect(q) || !int(q.turn, 0, 3) || !word(piece) || !Object.hasOwn(PIECES, piece)) return false;
      const [a, b] = PIECES[piece];
      return piece === 'crane' || (q.w === (q.turn % 2 ? b : a) && q.h === (q.turn % 2 ? a : b));
    };
    for (const layer of [m, ...(m.deck ? [m.deck] : [])]) {
      check(list(layer.tiles, h, 'rows').length === h && layer.tiles.every((row, y) =>
        Array.isArray(row) && row.length === w && row.every((v, x) => tiles.has(v) &&
          (x && y && x < w - 1 && y < h - 1 || v === T.WALL || v === T.DOOR))), 'Invalid tiles or open map edge');
      const occupied = new Set();
      for (const q of list(layer.props, 5000, 'props')) {
        check(shape(q, q.piece), 'Unknown or invalid prop');
        const type = PIECES[q.piece][2];
        if (type !== 'low' && type !== 'tall') continue;
        for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) {
          check(!occupied.has(x + y * w) && layer.tiles[y][x] === (type === 'low' ? T.COVER : T.TREE), 'Furniture and collision disagree');
          occupied.add(x + y * w);
        }
      }
      for (const q of list(layer.spots, 2048, 'spots')) check(point(q) && word(q.type), 'Invalid spot');
    }
    check(!m.deck || typeof m.deck === 'object', 'Invalid deck');
    if (m.deck) {
      check(kind === 'factory' && m.deck.height === 4, 'Invalid deck');
      const parts = m.props.filter(p => p.piece === 'catstairs');
      check(parts.length && list(m.deck.stairs, 32, 'flights').length === parts.length, 'Missing stair');
      for (const s of m.deck.stairs) {
        check(shape(s, 'catstairs') && point(s.foot) && point(s.head) &&
          parts.some(q => q.turn === s.turn && q.x === s.x && q.y === s.y), 'Invalid stair');
        const [a, b] = s.turn % 2 ? ['x', 'y'] : ['y', 'x'];
        const sign = s.turn < 2 ? 1 : -1;
        check(s.foot[b] === s[b] && s.head[b] === s[b] && s.foot[a] - s.head[a] === 6 * sign &&
          Math.min(s.foot[a], s.head[a]) === s[a] - 1, 'Invalid flight endpoints');
      }
    }
    let area = 0;
    for (const r of list(m.rooms, 512, 'rooms')) {
      check(rect(r) && word(r.type) && (area += r.w * r.h) <= 8 * w * h, 'Invalid room');
      if (r.wild) check(r.x && r.y && r.x + r.w < w && r.y + r.h < h, 'Cavern on edge');
    }
    check(stand(m.start), 'Invalid start');
    for (const group of [m.players, m.spawns?.A, m.spawns?.B]) {
      check(list(group, 16, 'starts').length, 'Missing starts');
      for (const p of group) check(Array.isArray(p) && p.length === 2 && point({ x: p[0], y: p[1] }) &&
        WALKABLE.has(m.tiles[p[1]][p[0]]), 'Invalid spawn');
    }
    check(m.start.x === m.players[0][0] && m.start.y === m.players[0][1], 'Player 1 must match start');
    const ways = new Set();
    for (const e of list(m.exits, 3, 'exits')) {
      check(point(e) && WALKABLE.has(m.tiles[e.y][e.x]) && stand(e.stand) &&
        Math.abs(e.stand.x - e.x) + Math.abs(e.stand.y - e.y) === 1 &&
        !ways.has(e.to) && (e.to === 'out' ? !level : int(e.to, 0, levels - 1) && Math.abs(e.to - level) === 1), 'Invalid exit');
      ways.add(e.to);
    }
    check(ways.has(level ? level - 1 : 'out') && (level === levels - 1 || ways.has(level + 1)), 'Missing return exit');
    const used = new Set();
    check(m.events === undefined || (kind === 'dungeon' && Array.isArray(m.events)), 'Invalid events');
    for (const e of list(m.events ?? [], 256, 'events')) {
      const gate = ['lock', 'secret'].includes(e.type);
      check(point(e) && (gate || ['trap', 'key'].includes(e.type)) && m.tiles[e.y][e.x] === (gate ? T.DOOR : T.FLOOR)
        && !used.has(e.x + w * e.y) && (e.used === undefined || typeof e.used === 'boolean'), 'Invalid interaction');
      used.add(e.x + w * e.y);
    }
    if (m.events?.some(e => e.type === 'lock' && !e.used))
      check(m.events.some(e => e.type === 'key' && !e.used && path(m, m.players[0], [e.x, e.y])), 'Locked floor has no reachable key');
    for (const e of m.exits) check(path({ ...m, events: m.events?.filter(e => e.type !== 'lock') }, m.players[0], [e.x, e.y]), 'Unreachable exit');
    delete m.navigation;
    delete m.tileNames;
    const nav = navigation(m);
    check(nav.exits.every(e => e.area) && nav.areas.every(a => a.entry) && nav.stairs.every(s => s.lanes.length === 2), 'Disconnected floor or stair');
    const ids = Object.values(nav).filter(Array.isArray).flat().map(q => q.id);
    check(ids.length === new Set(ids).size, 'Duplicate navigation ID');
    m.navigation = nav;
    return m;
  }
  function readGame(input) {
    const text = typeof input === 'string' ? input : JSON.stringify(input);
    check(text && text.length <= 16 * 1024 * 1024, 'Expected at most 16 MB of JSON');
    const data = JSON.parse(text, (k, v) => {
      check(!['__proto__', 'constructor', 'prototype'].includes(k), 'Reserved property');
      return v;
    });
    check(data && typeof data === 'object', 'Expected an interior or bundle');
    if (data.tileNames) check(JSON.stringify(data.tileNames) === JSON.stringify(Object.keys(T)), 'Different tile dictionary');
    const single = !('floors' in data) && !('format' in data) && !('version' in data);
    check(single || (data.format === 'indoors' && data.version === 1), 'Unsupported file version');
    const floors = (single ? [data] : list(data.floors, 16, 'floors')).map(validate);
    check(single || (floors.length && floors.every((f, i) => f.level === i && f.levels === floors.length &&
      ['kind', 'size', 'seed', 'era'].every(k => f[k] === floors[0][k]))), 'Incomplete or mixed bundle');
    return { single, floors };
  }
  return { readGame };
});
