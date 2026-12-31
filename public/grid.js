// A grid over the floor, in squares or hexes, with a coordinate in every cell.
// Squares are numbered as the level is: "12,07" is tiles[7][12]. The numbering, the hexes and the labels are the town's (../houses).
// Hexes are one square across, point up, in rows √3/2 apart; every other row sits half a hex to the right ("odd-r" offset
// coordinates). A hex belongs to the square under its middle, so every open square has at least one.
(() => {
const node = typeof module !== 'undefined', t = node ? require('./houses/town.js').T : T, ROW = Math.sqrt(3) / 2, TOP = 1 / Math.sqrt(3); // rows apart, and the middle of the first one
const middle = (shape, col, row) => shape === 'hex' ? [col + 0.5 + (row & 1) / 2, row * ROW + TOP] : [col + 0.5, row + 0.5];
const label = (...cell) => cell.map(n => String(n).padStart(2, '0')).join();
const open = (map, x, y) => (map.tiles[Math.floor(y)]?.[Math.floor(x)] ?? t.WALL) !== t.WALL;

// Every cell that is not wall: { col, row, x, y }, with x, y its middle in squares.
function cells(map, shape) {
  const list = [];
  for (let row = 0; middle(shape, 0, row)[1] < map.height; row++) for (let col = 0; col < map.width; col++) {
    const [x, y] = middle(shape, col, row);
    if (open(map, x, y)) list.push({ col, row, x, y });
  }
  return list;
}

// The cell at a point, or null in a wall.
function cellAt(map, shape, px, py) {
  if (!Number.isFinite(px) || !Number.isFinite(py)) return null;
  let best = null, near = Infinity;
  const guess = shape === 'hex' ? Math.round((py - TOP) / ROW) : Math.floor(py);
  for (const row of shape === 'hex' ? [guess - 1, guess, guess + 1] : [guess]) {
    const col = Math.round(px - middle(shape, 0, row)[0]), [x, y] = middle(shape, col, row), d = Math.hypot(x - px, y - py);
    if (d < near) { near = d; best = { col, row, x, y }; }
  }
  return open(map, best.x, best.y) ? best : null;
}

// Outlines and digits share one picture, so the whole grid is a single mesh, and far-off numbers blur away instead of flickering.
const SIZE = 512, HALF = 256, GLYPH = [46, 96], INK = '0123456789,';
function picture(THREE, renderer) {
  const canvas = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE }), c = canvas.getContext('2d');
  const twice = draw => { for (const [style, width] of [['rgba(0,0,0,.55)', 13], ['rgba(255,255,255,.85)', 6]]) { c.strokeStyle = style; c.lineWidth = width; draw(); } };
  twice(() => c.strokeRect(6, 6, HALF - 12, HALF - 12));
  twice(() => { c.beginPath(); for (const [x, y] of [[0.5, 0.03], [0.975, 0.262], [0.975, 0.738], [0.5, 0.97], [0.025, 0.738], [0.025, 0.262]]) c.lineTo(HALF + x * HALF, y * HALF); c.closePath(); c.stroke(); });
  c.font = '700 66px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 9; c.strokeStyle = 'rgba(0,0,0,.8)'; c.fillStyle = '#fff';
  [...INK].forEach((ch, i) => { const at = [(i + 0.5) * GLYPH[0], HALF + GLYPH[1] / 2]; c.strokeText(ch, ...at); c.fillText(ch, ...at); });
  return Object.assign(new THREE.CanvasTexture(canvas), { colorSpace: THREE.SRGBColorSpace, anisotropy: renderer.capabilities.getMaxAnisotropy() });
}

// The catwalks as a map of their own; with `all`, the mezzanine too.
const upstairs = (map, all) => ({ ...map, tiles: map.deck.tiles.map(row => row.map(v => v === t.BRIDGE || (all && v !== t.FENCE) ? v : t.WALL)) });

let material, mesh;
// Shows the grid for the level on screen: 'square', 'hex', or nothing. Leaves the camera and the level alone.
function grid(map, shape) {
  const { THREE, scene, renderer, draw } = world;
  if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); mesh = null; }
  if (shape) {
    const place = [], uv = [], index = [];
    let high = 0.045;
    const quad = (x, z, w, d, u, v, uw, vh) => { // x, z: its middle. u, v: its corner in the picture, in pixels
      const n = place.length / 3;
      for (const [i, j] of [[0, 0], [0, 1], [1, 1], [1, 0]]) { place.push(x + (i - 0.5) * w, high, z + (j - 0.5) * d); uv.push((u + i * uw) / SIZE, 1 - (v + j * vh) / SIZE); }
      index.push(n, n + 1, n + 2, n, n + 2, n + 3);
    };
    const tall = 0.25, wide = tall * GLYPH[0] / GLYPH[1];
    const levels = [[map, high], ...(map.deck ? [[upstairs(map, !world.controls.enabled), map.deck.height + high]] : [])]; // from above, the mezzanine is cut away
    for (const [on, y0] of levels) for (const { col, row, x, y } of cells(on, shape)) {
      high = y0;
      quad(x, y, 1, shape === 'hex' ? 1 / ROW : 1, shape === 'hex' ? HALF : 0, 0, HALF, HALF);
      const text = label(col, row);
      [...text].forEach((ch, i) => quad(x + (i - (text.length - 1) / 2) * wide, y, wide, tall, INK.indexOf(ch) * GLYPH[0], HALF, ...GLYPH));
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(place, 3)); geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geometry.setIndex(index);
    material ||= new THREE.MeshBasicMaterial({ map: picture(THREE, renderer), transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    scene.add(mesh = Object.assign(new THREE.Mesh(geometry, material), { name: 'grid' }));
  }
  draw();
}

// Player markers, 1 to 16: a pad on the start square and a numbered badge over it. The colours are the town's.
const COLOURS = ['#e53935', '#1e88e5', '#43a047', '#fdd835', '#8e24aa', '#fb8c00', '#00acc1', '#ec407a', '#c0ca33', '#3949ab', '#00897b', '#f4511e', '#7cb342', '#d81b60', '#6d4c41', '#546e7a'];
const badges = [];
let marks;
function badge(THREE, i) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), c = canvas.getContext('2d');
  c.beginPath(); c.arc(64, 64, 58, 0, 7); c.fillStyle = COLOURS[i]; c.fill(); c.lineWidth = 8; c.strokeStyle = '#fff'; c.stroke();
  c.font = 'bold 72px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 12; c.strokeStyle = '#000'; c.strokeText(i + 1, 64, 68); c.fillStyle = '#fff'; c.fillText(i + 1, 64, 68);
  return { sign: new THREE.SpriteMaterial({ map: Object.assign(new THREE.CanvasTexture(canvas), { colorSpace: THREE.SRGBColorSpace }), toneMapped: false }), pad: new THREE.MeshBasicMaterial({ color: COLOURS[i], toneMapped: false }) };
}
// Shows the first n player starts of the level on screen; 0 hides them. Leaves the camera and the level alone.
function players(map, n) {
  const { THREE, scene, draw } = world;
  if (marks) { scene.remove(marks); marks.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); marks = null; }
  if (n) {
    marks = Object.assign(new THREE.Group(), { name: 'players' });
    const round = new THREE.CylinderGeometry(0.42, 0.42, 0.05, 24), above = world.controls.enabled; // from above the badges keep one size on screen and are never hidden; when walking they stand in the room
    map.players.slice(0, n).forEach(([x, y], i) => {
      const { sign, pad } = badges[i] ||= badge(THREE, i), disc = new THREE.Mesh(round, pad), top = new THREE.Sprite(sign);
      disc.position.set(x + 0.5, 0.03, y + 0.5); top.position.set(x + 0.5, 1.5, y + 0.5); top.scale.setScalar(above ? 0.042 : 0.9);
      if (sign.depthTest === above) Object.assign(sign, { depthTest: !above, sizeAttenuation: !above, needsUpdate: true });
      marks.add(disc, top);
    });
    scene.add(marks);
  }
  draw();
}

// Where a mouse event points on the floor of the 3D view, in squares. Given the map, a third value says it is on a catwalk.
function pointed(e, el, map) {
  const { THREE, camera } = world, r = el.getBoundingClientRect(), from = camera.position;
  const ray = new THREE.Vector3((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2, 0.5).unproject(camera).sub(from);
  const hit = h => ray.y < 0 && from.y > h ? [from.x - ray.x * (from.y - h) / ray.y, from.z - ray.z * (from.y - h) / ray.y] : null, up = map?.deck && hit(map.deck.height);
  return up && map.deck.tiles[Math.floor(up[1])]?.[Math.floor(up[0])] === t.BRIDGE ? [...up, true] : hit(0);
}

function clearMarkers() {
  grid(null, ''); players(null, 0);
  material?.map.dispose(); material?.dispose(); material = null;
  for (const b of badges) if (b) { b.sign.map.dispose(); b.sign.dispose(); b.pad.dispose(); }
  badges.length = 0;
}
const api = { clearMarkers, cells, cellAt, label, grid, pointed, players, COLOURS };
if (node) module.exports = api; else Object.assign(window.indoors, api);
})();
