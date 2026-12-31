// 3D view of an interior, built with the town's own renderer, materials and mesh builder (houses/view3d.js).
// Three groups: `base` (floors, walls up to CUT, furniture), `upper` (the rest, shown when walking) and
// `cap` (dark wall tops, shown from above). Lamp light is worked out once per build and stored per vertex.
(() => {
const CUT = 1.1, DOOR = 1.95, UNLIT = ['glow', 'fire', 'lamp'];
// What gives off light: [height, strength, reach, colour]; without a colour it is the era's lamp colour.
const LIGHTS = {
  opsdisplay: [1.7, 0.65, 5, '#6ce4ff'], maptable: [1.2, 0.4, 4, '#64e8de'], silo: [3.8, 1.2, 6, '#ffc28d'],
  highbay: [7.4, 1.1, 15], highwindow: [5.8, 0.5, 8, '#dce8ff'], vat: [2.1, 0.8, 6.5, '#ff8a3c'], boiler: [0.9, 0.5, 4.5, '#ff9a4c'],
  lamp: [2, 1, 7.5], sconce: [1.7, 0.85, 7], campfire: [0.6, 1.1, 8], hearth: [0.7, 1, 7, '#ff9a4c'], forge: [0.9, 1, 6, '#ff8a3c'], altar: [1.1, 0.7, 5, '#ffc070'],
  window: [1.6, 0.6, 5, '#e4eeff'], neon: [1.7, 0.5, 4.5, '#ff80d0'], jukebox: [1, 0.6, 4.5, '#ff90a0'], arcade: [1.1, 0.35, 3, '#a0b0ff'], hologram: [0.8, 0.7, 5, '#60f0ff'],
  console: [0.9, 0.4, 3.5, '#90e0c0'], nightstand: [0.95, 0.4, 3.5, '#ffdca0'], serverrack: [1.2, 0.2, 3, '#80c0ff'], teslacoil: [1.6, 0.6, 5, '#b0d8ff'], cryopod: [0.8, 0.45, 4, '#70d8f0'], readingtable: [1, 0.35, 3, '#ffe0a8'], fumehood: [1.2, 0.45, 4], apparatus: [1.3, 0.7, 5.5], stairsup: [2, 0.7, 6, '#e8f0ff'], crystal: [0.5, 0.8, 5.5, '#90c8ff'],
};
// Pushed back against the wall behind, by this much, so there is no gap.
const BACK = { shelf: 0.23, bookcase: 0.25, rack: 0.12, bench: 0.28, cabinet: 0.05, counter: 0, clotheswall: 0.23 };

const noise = (x, y, z = 0) => { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); };

// Unit shapes, ready turned four ways. Cylinders stand up, `disc` and `wheel` face the front, `long` lies along x.
// `soft` is a box with its edges taken off, for cushions; `coat` one narrowed at the shoulders, for clothes on a rail.
let shapes, stock, goods = {}; // stock: library/library.json. goods: models/goods.json, and goods-low.json as goods.low
function makeShapes(THREE) {
  const cylinder = (...a) => new THREE.CylinderGeometry(0.5, 0.5, 1, ...a), ring = new THREE.TorusGeometry(0.5, 0.045, 5, 18);
  const bevel = () => { // a 3x3x3 grid of faces, with only the middle ones left on the outside
    const g = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3), p = g.attributes.position, near = v => Math.abs(v) < 0.4;
    for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)], edges = v.filter(a => !near(a)).length; p.setXYZ(i, ...v.map(a => near(a) ? Math.sign(a) * 0.36 : Math.sign(a) * (edges > 2 ? 0.44 : edges > 1 ? 0.46 : 0.5))); }
    return g;
  };
  const coat = () => { const g = new THREE.BoxGeometry(1, 1, 1, 1, 2, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0.4) p.setXYZ(i, p.getX(i) * 0.6, y, p.getZ(i) * 0.4); else if (y > -0.4) p.setY(i, 0.36); } return g; };
  const all = {
    soft: bevel(), coat: coat(), barrel: cylinder(10), ball: new THREE.IcosahedronGeometry(0.5, 1), sphere: new THREE.SphereGeometry(0.5, 40, 24), oval: new THREE.SphereGeometry(0.5, 20, 12), cone: new THREE.ConeGeometry(0.5, 1, 7), dome: new THREE.SphereGeometry(0.5, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2),
    disc: cylinder(18).rotateX(Math.PI / 2), wheel: cylinder(12).rotateX(Math.PI / 2), long: cylinder(8, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), ring, hoop: ring.clone().rotateX(Math.PI / 2),
  };
  return Object.fromEntries(Object.entries(all).map(([k, g]) => [k, [0, 1, 2, 3].map(n => (g.index ? g.toNonIndexed() : g.clone()).rotateY(n * Math.PI / 2))]));
}

// Fictional island chart shared by the operations wall and the horizontal briefing table.
function militaryPanel(design, value) {
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d');
  const [w, h] = { ops: [1024, 448], chart: [640, 400], monitor: [256, 160], stencil: [192, 64], unit: [512, 100] }[design];
  canvas.width = w; canvas.height = h;
  const fill = (colour, x, y, a, b) => { c.fillStyle = colour; c.fillRect(x, y, a, b); };
  const text = (str, x, y, size, colour = '#c5f6fd') => { c.fillStyle = colour; c.font = 'bold ' + size + 'px monospace'; c.fillText(str, x, y); };
  const path = (colour, points, solid = false) => {
    c.beginPath(); for (const [x, y] of points) c.lineTo(x, y);
    if (solid) { c.fillStyle = colour; c.fill(); }
    else { c.strokeStyle = colour; c.lineWidth = 3; c.stroke(); }
  };
  fill('#0b202c', 0, 0, w, h);
  if (design === 'unit' || design === 'stencil') {
    const unit = design === 'unit', med = ['WARD', 'PHARMACY', 'TRIAGE', 'SURGERY', 'NURSES'].includes(value);
    fill(med ? '#026765' : '#252e30', 0, 0, w, h);
    fill(med ? '#b6f9df' : '#efb442', 0, 0, w, unit ? 9 : 4);
    c.textAlign = 'center';
    text(value, w / 2, unit ? 71 : 49, unit ? Math.min(55, 745 / value.length) : 44, '#fff9df');
  } else if (design === 'monitor') {
    text('ECG', 12, 24, 16);
    text('72', 178, 54, 50, '#89ff99');
    text('98', 184, 126, 40);
    for (let i = 0; i < 2; i++) {
      const x = 8 + i * 76;
      path('#75ff92', [[x, 68], [x+16, 68], [x+24, 55], [x+31, 78], [x+38, 23], [x+44, 88], [x+52, 68], [x+76, 68]]);
      path('#62d6ff', [[x, 132], [x+12, 104], [x+22, 99], [x+39, 116], [x+53, 113], [x+76, 132]]);
    }
  } else {
    const wall = design === 'ops';
    if (wall) {
      fill('#16394c', 0, 0, w, 50);
      text(value === 'Command HQ' ? 'JOINT COMMAND   /   SECTOR 07' : 'SILO GROUP   /   SECTOR 07', 20, 34, 25);
      text('●   STANDBY', 828, 34, 23, '#fbc05e');
      c.translate(0, 50);
    }
    for (const [x, y, r] of [[192, 166, 124], [405, 292, 63], [507, 95, 48]]) {
      for (let k = 0; k < 4; k++) {
        const coast = Array.from({ length: 65 }, (_, i) => {
          const a = i * Math.PI / 32, d = r * (1 + 0.18 * Math.sin(5*a) + 0.14 * Math.cos(11*a)) * (1 - k * 0.23);
          return [x + d * Math.cos(a), y + d * Math.sin(a) * 0.78];
        });
        path(['#4d9b9b', '#346d77', '#285864', '#214450'][k], coast, true);
      }
    }
    for (let x = 0; x < 640; x += 32) fill('#82cfd436', x, 0, 1, 400);
    for (let y = 0; y < 400; y += 32) fill('#82cfd436', 0, y, 640, 1);
    const route = [[93, 191], [212, 118], [398, 290], [535, 214]];
    c.setLineDash([10, 7]); path('#ffcc68', route); c.setLineDash([]);
    route.forEach(([x, y], i) => { fill('#ffc454', x - 6, y - 6, 12, 12); text('0' + (i + 1), x + 10, y - 8, 17, '#ffdc8c'); });
    if (wall) {
      fill('#277481', 640, 0, 3, 400);
      text('AIR PICTURE', 670, 35, 18);
      c.strokeStyle = '#378b90'; c.lineWidth = 2;
      for (const r of [36, 72, 108, 144]) { c.beginPath(); c.arc(832, 209, r, 0, 2*Math.PI); c.stroke(); }
      fill('#378b90', 680, 209, 304, 2); fill('#378b90', 831, 57, 2, 304);
      path('#56e6ce', [[832, 209], [933, 108]]);
      for (const [x, y] of [[795, 103], [845, 156], [873, 275], [731, 247]]) fill('#9dfbe1', x, y, 7, 7);
    }
  }
  return canvas;
}

// The drawing tools handed to pieces.js: local coordinates, turned and moved into place.
function painter(B, L, map, p, back = 0, up = 0) { // up: how high the floor it stands on is
  const c = [1, 0, -1, 0][p.turn], s = [0, 1, 0, -1][p.turn], odd = p.turn % 2, cx = p.x + p.w / 2, cz = p.y + p.h / 2;
  const at = ([x, y, z]) => [cx + x * c + (z - back) * s, y + up, cz - x * s + (z - back) * c];
  let n = map.seed * 31 + p.x * 131 + p.y * 977 + 1;
  const q = {
    L, glow: (p.x + p.y) % 2 && L.second || L.light, era: indoors.period(map.era), name: indoors.trade(map.era, map.name), // neon alternates between two colours
    level: map, w: p.w, geo: shapes, walled: back > 0, few: L.quality === 'low',
    // Something from models/goods.json, standing at x, y, z. roll turns it like a clock hand, pitch tips it forwards.
    good(name, x, y, z, { tint = '#c8b48c', yaw = 0, roll = 0, pitch = 0, size = 1 } = {}) { (B.goods ||= []).push({ name, tint, at: at([x, y, z]), yaw: p.turn * Math.PI / 2 + yaw, roll, pitch, size }); },
    size: name => measure(goods.high[name]),
    panel(design, value, x, y, z, w, h, horizontal = false) {
      const key = design + ':' + value, cache = B.panels ||= new Map();
      if (!cache.has(key)) cache.set(key, ['military', 'factory'].includes(map.kind) ? militaryPanel(design, value) : shopArt[design](value));
      B.panel(key, cache.get(key), (u, v) => at([x + (u - 0.5) * w, horizontal ? y : y + v * h, horizontal ? z + (0.5 - v) * h : z]));
    },
    r: () => noise(n++, 3.7),
    box(mat, tint, x, y, z, w, h, d) { const [a, , b] = at([x, y, z]); B.box(mat, tint, a, y + up, b, odd ? d : w, h, odd ? w : d); },
    shape(mat, tint, geometry, x, y, z, w, h, d) { const [a, , b] = at([x, y, z]); B.shape(mat, tint, geometry[p.turn], a, y + up, b, odd ? d : w, h, odd ? w : d); },
    // Only the front and top of a box, and the sides asked for (toward -x, toward +x): for things packed in rows. Negative d faces it the other way.
    slab(mat, tint, x, y, z, w, h, d, low, high) {
      const s = Math.sign(d), a = x - s * w / 2, b = x + s * w / 2, f = z + d / 2, k = z - d / 2, face = (...c) => B.quad(mat, tint, ...c.map(at)), side = (e, k, f) => face([e, y, f], [e, y, k], [e, y + h, k], [e, y + h, f]);
      face([a, y, f], [b, y, f], [b, y + h, f], [a, y + h, f]); face([a, y + h, k], [a, y + h, f], [b, y + h, f], [b, y + h, k]);
      if (low) side(x - w / 2, z + Math.abs(d) / 2, z - Math.abs(d) / 2); if (high) side(x + w / 2, z - Math.abs(d) / 2, z + Math.abs(d) / 2);
    },
    tube(mat, tint, a, b, r0, r1) { B.tube(mat, tint, at(a), at(b), r0, r1); },
    spike(mat, tint, a, b, r) { B.tube(mat, tint, at(a), at(b), r, 0.005); },
    // A flat pointed leaf, bent once.
    leaf(tint, a, b, w) {
      const mid = [(a[0] + b[0]) / 2 * 0.7, (a[1] + b[1]) / 2 + 0.12, (a[2] + b[2]) / 2 * 0.7], len = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, u = [-(b[2] - a[2]) / len * w, 0, (b[0] - a[0]) / len * w];
      const l = at([mid[0] + u[0], mid[1], mid[2] + u[2]]), r = at([mid[0] - u[0], mid[1], mid[2] - u[2]]);
      B.tri('paint', tint, at(a), l, r); B.tri('paint', tint, l, at(b), r);
    },
  };
  return q;
}

// Works out which lamps reach any point. Walls stop light; a closed door lets a little through.
// Fills `out` with ambient light, lamp light, and the direction the lamp light mostly comes from (3 numbers each).
function lighting(THREE, map, L) {
  const { deck } = map, ground = lights(THREE, map, L, map.tiles, map.props); if (!deck) return ground;
  // Above the deck the rooms underneath are gone, and so is their light.
  const above = lights(THREE, map, L, deck.tiles, [...map.props.filter(p => !lofty(map, p.x, p.y)), ...deck.props.map(p => ({ ...p, up: deck.height }))]);
  return (x, y, ...rest) => (y > deck.height - 0.01 ? above : ground)(x, y, ...rest);
}
const lofty = (map, x, y) => ![undefined, T.WALL, T.FENCE, T.BRIDGE].includes(map.deck?.tiles[y]?.[x]); // the mezzanine, not the catwalks
function lights(THREE, map, L, tiles, props) {
  const W = map.width, tile = (x, y) => tiles[y]?.[x] ?? T.WALL, deck = tiles === map.tiles && map.deck, near = Array.from({ length: W * map.height }, () => []);
  const lamp = (x, z, [y, strength, reach, colour], other) => {
    const c = new THREE.Color(colour || (other && L.second) || L.light), k = strength * L.power / Math.max(c.r, c.g, c.b), light = { x, y, z, reach, c: [c.r * k, c.g * k, c.b * k], lum: (c.r + c.g + c.b) * k / 3 };
    for (let ty = Math.floor(z - reach); ty <= z + reach; ty++) for (let tx = Math.floor(x - reach); tx <= x + reach; tx++) {
      if (tile(tx, ty) === T.WALL) continue;
      const dx = tx + 0.5 - x, dz = ty + 0.5 - z, steps = Math.ceil(Math.hypot(dx, dz) * 4);
      let through = 1, was = -1;
      for (let i = 1; i < steps && through; i++) {
        const a = Math.floor(x + dx * i / steps), b = Math.floor(z + dz * i / steps), id = b * W + a, v = tile(a, b);
        if (id !== was && v === T.WALL) through = 0;
        if (id !== was && v === T.DOOR) through *= 0.45;
        was = id;
      }
      if (through) near[ty * W + tx].push([light, through]);
    }
  };
  for (const p of props) {
    let s = LIGHTS[p.piece]; if (!s) continue; if (p.up) s = [s[0] + p.up, ...s.slice(1)];
    const wall = indoors.PIECES[p.piece][2] === 'wall' ? 0.25 : 0, sky = ['window', 'highwindow'].includes(p.piece) && L.sky;
    lamp(p.x + p.w / 2 - Math.sin(p.turn * Math.PI / 2) * wall, p.y + p.h / 2 - Math.cos(p.turn * Math.PI / 2) * wall, sky ? [...s.slice(0, 3), L.sky] : s, (p.x + p.y) % 2);
  }
  for (const e of map.exits) if (e.to === 'out' && tile(e.x, e.y) === T.DOOR) lamp(e.stand.x + 0.5, e.stand.y + 0.5, [2, 0.5, 5, L.sky || '#e8f0ff']);
  if (L.liquid?.[2]) map.tiles.forEach((row, y) => row.forEach((v, x) => { if ((v === T.WATER || v === T.BRIDGE) && x % 2 && y % 2) lamp(x + 0.5, y + 0.5, [0.1, 0.5, 5, L.liquid[2]]); }));
  const base = new THREE.Color(L.sky || L.light).lerp(new THREE.Color('#c8d4f0'), L.sky ? 0.2 : 0.55), amb = [base.r, base.g, base.b].map(v => v * L.ambient);
  return (x, y, z, nx, ny, nz, out, o) => {
    const px = x + nx * 0.3 - 0.5, pz = z + nz * 0.3 - 0.5, ix = Math.floor(px), iz = Math.floor(pz);
    const under = deck && ![undefined, T.WALL, T.FENCE].includes(deck.tiles[Math.floor(z + nz * 0.3)]?.[Math.floor(x + nx * 0.3)]); // in the shadow of the deck
    let sum = 0, r = 0, g = 0, b = 0, fx = 0, fy = 0, fz = 0, lum = 0;
    for (let k = 0; k < 4; k++) {
      const tx = ix + (k & 1), ty = iz + (k >> 1), w = Math.abs(1 - (k & 1) - (px - ix)) * Math.abs(1 - (k >> 1) - (pz - iz));
      if (w < 0.001 || tile(tx, ty) === T.WALL) continue;
      sum += w;
      for (const [l, through] of near[ty * W + tx]) {
        const dx = l.x - x, dy = l.y - y, dz = l.z - z, d2 = dx * dx + dy * dy + dz * dz, fade = 1 - d2 / (l.reach * l.reach);
        if (fade <= 0) continue;
        const v = w * through * fade * fade * (under && l.y > deck.height ? 0.4 : 1), d = Math.sqrt(d2 + 0.05), t = v * l.lum / d;
        r += l.c[0] * v; g += l.c[1] * v; b += l.c[2] * v; lum += v * l.lum; fx += dx * t; fy += dy * t; fz += dz * t;
      }
    }
    // Floors are darker beside walls and under furniture.
    let shade = 1;
    if (ny > 0.9 && y < 0.03) {
      const gx = x - 0.5, gz = z - 0.5, jx = Math.floor(gx), jz = Math.floor(gz);
      for (let k = 0; k < 4; k++) {
        const v = tile(jx + (k & 1), jz + (k >> 1)), w = Math.abs(1 - (k & 1) - (gx - jx)) * Math.abs(1 - (k >> 1) - (gz - jz));
        if (v === T.WALL) shade -= w * 0.55; else if (v === T.COVER || v === T.TREE) shade -= w * 0.3;
      }
    }
    // Lamps on all sides cancel out into soft light; one lamp alone stays directional.
    const len = Math.hypot(fx, fy, fz), one = lum ? len / lum : 0, soft = 0.3 + 0.35 * (1 - one), s = sum ? shade / sum : 0, tame = 1 / (1 + (sum ? lum / sum : 0) * 0.3);
    out[o] = amb[0] * shade + r * soft * s * tame; out[o + 1] = amb[1] * shade + g * soft * s * tame; out[o + 2] = amb[2] * shade + b * soft * s * tame;
    out[o + 3] = r * one * s * tame; out[o + 4] = g * one * s * tame; out[o + 5] = b * one * s * tame;
    out[o + 6] = len ? fx / len : 0; out[o + 7] = len ? fy / len : 1; out[o + 8] = len ? fz / len : 0;
  };
}
// The nine numbers above, as one attribute buffer shared by a mesh's vertices or by an instanced mesh's copies.
function lit(THREE, geometry, data, instanced) {
  const buffer = instanced ? new THREE.InstancedInterleavedBuffer(data, 9) : new THREE.InterleavedBuffer(data, 9);
  ['litSoft', 'litLamp', 'litFrom'].forEach((name, i) => geometry.setAttribute(name, new THREE.InterleavedBufferAttribute(buffer, 3, i * 3)));
}
function bake(THREE, group, light) {
  for (const mesh of group.children) {
    mesh.castShadow = false;
    if (UNLIT.includes(mesh.material.name)) continue;
    const p = mesh.geometry.attributes.position.array, n = mesh.geometry.attributes.normal.array, data = new Float32Array(p.length * 3);
    for (let i = 0; i < p.length; i += 3) light(p[i], p[i + 1], p[i + 2], n[i], n[i + 1], n[i + 2], data, i * 3);
    lit(THREE, mesh.geometry, data);
  }
  return group;
}

// Materials for indoors: the library's surfaces, and copies of the town's own. All of them take their light from the
// stored lamps, through the same shading three.js uses for real lights, so bumps, gloss and metal respond to it.
// Source: https://github.com/mrdoob/three.js/blob/r188/src/renderers/shaders/ShaderChunk/lights_fragment_begin.glsl.js
const surfaces = new Map(), pending = new WeakMap();
let plain = false; // medium and low quality: colour textures only
let comic, coming, inked = false; // comic.js, loaded when first asked for, and whether this level is drawn: comic, cel or toon
let print = null; // the noir style, over any art
async function drawing() {
  const request = coming ||= import('./comic.js');
  try {
    const module = await request;
    if (request === coming) comic ||= module.default(world);
  } catch (e) { if (request === coming) coming = null; throw e; }
}
function lampLit(material) {
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute vec3 litSoft, litLamp, litFrom; varying vec3 vSoft, vLamp, vFrom;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vSoft = litSoft; vLamp = litLamp; vFrom = ( viewMatrix * vec4( litFrom, 0.0 ) ).xyz;');
    shader.fragmentShader = 'varying vec3 vSoft, vLamp, vFrom;\n' + shader.fragmentShader
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        irradiance = vSoft * PI * ( 0.85 + 0.15 * dot( geometryNormal, ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ) );
        radiance *= vSoft + vLamp * 0.4;
        directLight.color = vLamp * PI; directLight.direction = normalize( vFrom + vec3( 0.0, 0.0, 1e-4 ) ); directLight.visible = true;
        RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );`);
  };
  return material;
}
// The town builder caches canvas signs through this same material interface.
const surface = {
  has: name => surfaces.has(name),
  set: (name, material) => surfaces.set(name, material),
  get: getSurface,
};
function getSurface(name) {
  if (inked) return comic.material(name, name.startsWith('sign:') ? surfaces.get(name).map : null);
  if (name.startsWith('sign:')) return surfaces.get(name);
  const id = plain ? name + ' plain' : name;
  if (surfaces.has(id)) return surfaces.get(id);
  const { THREE, materials, renderer } = world;
  let made;
  if (stock[name]) {
    const options = stock[name][4] || {}, loader = new THREE.TextureLoader(), files = [];
    const texture = (file, colour) => {
      let t;
      files.push(new Promise((done, fail) => { t = loader.load(`library/${name}/${file}.jpg`, done, undefined, () => fail(new Error(`library/${name}/${file}.jpg is missing`))); }));
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
      if (colour) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    const orm = plain ? null : texture('orm');
    made = plain ? new THREE.MeshStandardMaterial({ map: texture('color', true), roughness: 0.85, vertexColors: true, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ map: texture('color', true), normalMap: texture('normal'), aoMap: orm, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: options.metal ? 1 : 0, vertexColors: true, side: THREE.DoubleSide });
    if (options.glow) Object.assign(made, { emissiveMap: texture('glow', true), emissive: new THREE.Color('#ffffff'), emissiveIntensity: options.glow });
    lampLit(made);
    // Every build using this material waits for the same files, even on a cache hit.
    pending.set(made, Promise.all(files).catch(error => {
      if (surfaces.get(id) === made) surfaces.delete(id);
      for (const t of [made.map, made.normalMap, made.aoMap, made.emissiveMap]) t?.dispose();
      made.dispose();
      throw error;
    }));
  } else {
    if (!materials.has(name)) throw new Error(`no surface called ${name}`);
    made = materials.get(name).clone();
    if (made.isMeshStandardMaterial) lampLit(made);
  }
  made.name = name;
  surfaces.set(id, made);
  return made;
}

// Open caverns inside a dungeon: how many squares each of their squares is from rock, or 0 for everywhere else.
function caverns(map) {
  const W = map.width, deep = new Uint8Array(W * map.height), line = [];
  for (const r of map.rooms) if (r.wild) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++)
    if (map.tiles[y][x] !== T.WALL) { deep[y * W + x] = 255; if (indoors.DIRS.some(([i, j]) => map.tiles[y + j][x + i] === T.WALL)) { deep[y * W + x] = 1; line.push(y * W + x); } }
  for (const n of line) for (const m of [n - 1, n + 1, n - W, n + W]) if (deep[m] === 255) { deep[m] = deep[n] + 1; line.push(m); }
  return deep;
}

// Floors, walls and ceilings.
function shell(map, L, base, upper, cap) {
  const W = map.width, H = L.height, at = (x, y) => map.tiles[y]?.[x] ?? T.WALL, solid = (x, y) => at(x, y) === T.WALL;
  const lid = (x, y) => lofty(map, x, y) ? map.deck.height - 0.12 : null; // the rooms below a mezzanine are as high as it is
  const wet = v => v === T.WATER || v === T.BRIDGE, liquid = L.liquid || ['water', L.water || '#3c6470'], hole = new Set(), floors = new Map(), deep = caverns(map), wild = (x, y) => deep[y * W + x] || 0;
  for (const p of map.props) if (p.piece === 'stairsdown') for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) hole.add(y * W + x);
  for (const r of map.rooms) { const f = looks.roomFloor(L, r.type); if (f) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) floors.set(y * W + x, f); }

  // Every corner of the grid can be moved, for rough rock and vaulted ceilings. Halfway points follow their corners.
  const corners = new Map();
  const corner = (x, z) => {
    const id = z * (W + 1) + x; if (corners.has(id)) return corners.get(id);
    let walls = 0, dx = 0, dz = 0;
    for (const [i, j] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) if (solid(x + i, z + j)) { walls++; dx += i + 0.5; dz += j + 0.5; }
    const len = Math.hypot(dx, dz) || 1, c = { x, z, dx: dx / len, dz: dz / len, top: L.vault && walls ? H - L.vault * (0.8 + 0.2 * noise(x, z)) : H };
    const inside = Math.min(...[[-1, -1], [0, -1], [-1, 0], [0, 0]].map(([i, j]) => wild(x + i, z + j)));
    c.rough = L.rough || [[-1, -1], [0, -1], [-1, 0], [0, 0]].some(([i, j]) => wild(x + i, z + j)) ? 1 : 0;
    if (inside) c.top = H + 2.6 * Math.min(1, inside / 5) ** 0.7; // the roof rises away from the walls
    if (c.rough) {
      let pool = 0, px = 0, pz = 0; // pools get rounded shores the same way
      if (!walls) for (const [i, j] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) if (wet(at(x + i, z + j))) { pool++; px += i + 0.5; pz += j + 0.5; }
      if (pool && pool < 4) { const k = (pool === 1 ? 0.35 : pool === 3 ? -0.3 : (noise(x, z, 5) - 0.5) * 0.45) / (Math.hypot(px, pz) || 1); c.x += px * k; c.z += pz * k; }
      const push = walls === 1 ? 0.4 : walls === 3 ? -0.18 : (noise(x, z, 1) - 0.4) * 0.2;
      c.x += c.dx * push + (noise(x, z, 2) - 0.5) * 0.18 * (walls ? 1 : 0); c.z += c.dz * push + (noise(x, z, 3) - 0.5) * 0.18 * (walls ? 1 : 0);
      c.top += (noise(x, z, 4) - 0.5) * 0.5;
    }
    corners.set(id, c); return c;
  };
  const spot = (x, z, y) => { // y: a height, or 'top'
    const x0 = Math.floor(x), z0 = Math.floor(z), of = [corner(x0, z0)];
    if (x > x0) of.push(corner(x0 + 1, z0)); if (z > z0) of.push(corner(x0, z0 + 1)); if (of.length === 3) of.push(corner(x0 + 1, z0 + 1));
    const mean = k => of.reduce((s, c) => s + c[k], 0) / of.length, top = mean('top'), h = y === 'top' ? top : Math.min(y, top);
    const rough = mean('rough'), bump = rough && h > 0 ? rough * Math.sin(Math.min(1, h / 1.6) * 2.4) * 0.3 * noise(x, z, Math.round(h * 3)) : 0;
    return [mean('x') + mean('dx') * bump, h, mean('z') + mean('dz') * bump];
  };

  // From the floor up: [bottom, top, surface].
  const bands = [[0, CUT, L.wall]];
  if (L.trim) bands.splice(0, 1, [0, 0.12, L.trim], ...(L.dado ? [[0.12, 0.8, L.dado], [0.8, 0.87, L.trim], [0.87, CUT, L.wall]] : [[0.12, CUT, L.wall]]));
  else if (L.dado) bands.splice(0, 1, [0, 0.95, L.dado], [0.95, CUT, L.wall]);
  else if (L.rough) bands.splice(0, 1, [0, 0.55, L.wall], [0.55, CUT, L.wall]);
  const rise = L.trim && !L.vault ? H - 0.1 : 'top';
  const high = L.strip ? [[CUT, 2.25, L.wall], [2.25, 2.29, ['glow', L.strip]], [2.29, rise, L.wall]] : [[CUT, 1.9, L.wall], [1.9, rise, L.wall]];
  if (H > 7) high.splice(-1, 1, ...[[high.at(-1)[0], 4], [4, 6.5], [6.5, rise]].map(([a, b]) => [a, b, L.wall])); // light is stored at the corners, so tall walls need more of them
  if (rise !== 'top') high.push([rise, 'top', L.trim]);
  const rock = L.den?.wall, rockLow = rock && [[0, 0.55, rock], [0.55, CUT, rock]], rockHigh = rock && [[CUT, 1.9, rock], [1.9, 'top', rock]];

  for (let y = 0; y < map.height; y++) for (let x = 0; x < W; x++) {
    const v = at(x, y), id = y * W + x;
    if (v === T.WALL) {
      let edge = false;
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) edge ||= !solid(x + i, y + j);
      if (!edge) continue;
      cap.quad('glow', '#15161a', spot(x, y, CUT), spot(x, y + 1, CUT), spot(x + 1, y + 1, CUT), spot(x + 1, y, CUT));
      for (const [i, j] of indoors.DIRS) {
        if (solid(x + i, y + j)) continue;
        const cx = x + 0.5 + i / 2, cz = y + 0.5 + j / 2, a = [cx - j / 2, cz + i / 2], b = [cx + j / 2, cz - i / 2], m = [cx, cz];
        const cave = wild(x + i, y + j), low = lid(x, y) ? map.deck.height : lid(x + i, y + j);
        for (const [list, B] of [[cave ? rockLow : bands, base], [cave ? rockHigh : high, upper]]) for (let [y0, y1, [mat, tint]] of list) {
          if (low) { if (y0 >= low) continue; y1 = y1 === 'top' ? low : Math.min(y1, low); }
          for (const [p, q, n] of [[a, m, 0], [m, b, 1]]) B.quad(mat, L.paper && n && mat === L.wall[0] && tint === L.wall[1] ? L.paper : tint, spot(...p, y0), spot(...q, y0), spot(...q, y1), spot(...p, y1));
        }
        if (L.posts && (x + y) % 3 === 0) for (const [B, y0, h] of [[base, 0, CUT], [upper, CUT, H - CUT]]) B.box('timber', L.props ? '#8c6440' : L.dark[1], cx + i * 0.05, y0, cz + j * 0.05, i ? 0.1 : 0.15, h, j ? 0.1 : 0.15);
      }
      continue;
    }
    if (!wet(v) && !hole.has(id)) {
      const f = wild(x, y) ? L.den.floor : floors.get(id) || L.floor, check = f[0] === 'checker'; // two tints of plain marble, half a square each
      for (let k = 0; k < 4; k++) {
        const a = x + (k & 1) / 2, b = y + (k >> 1) / 2;
        base.quad(check ? (inked ? 'check' : 'marble') : f[0], check ? f[1 + ((k & 1) + (k >> 1)) % 2] : f[1], spot(a, b, 0), spot(a, b + 0.5, 0), spot(a + 0.5, b + 0.5, 0), spot(a + 0.5, b, 0));
      }
    }
    if (wet(v)) {
      const low = -0.32, down = (px, pz, h) => { const s = spot(px, pz, 0); return [s[0], h, s[2]]; };
      base.quad(liquid[0], liquid[1], down(x, y, low), down(x, y + 1, low), down(x + 1, y + 1, low), down(x + 1, y, low));
      for (const [i, j] of indoors.DIRS) {
        const n = at(x + i, y + j); if (wet(n)) continue;
        const cx = x + 0.5 + i / 2, cz = y + 0.5 + j / 2; // the bank faces the water
        base.quad(...(solid(x + i, y + j) ? (wild(x, y) ? L.den.wall : L.wall) : wild(x, y) ? L.den.floor : L.floor), down(cx - j / 2, cz + i / 2, low - 0.1), down(cx + j / 2, cz - i / 2, low - 0.1), down(cx + j / 2, cz - i / 2, 0), down(cx - j / 2, cz + i / 2, 0));
      }
      if (v === T.BRIDGE) for (let n = 0; n < 4; n++) { const along = wet(at(x + 1, y)) && wet(at(x - 1, y)); base.box(...L.wood, x + (along ? 0.5 : 0.13 + n * 0.25), -0.07, y + (along ? 0.13 + n * 0.25 : 0.5), along ? 1.04 : 0.22, 0.08, along ? 0.22 : 1.04); }
    }
    if (v === T.DOOR && !barred(map, x, y)) {
      const wide = acrossX(map, x, y), jamb = L.trim || L.dark;
      upper.box(...L.wall, x + 0.5, DOOR, y + 0.5, 1, (lid(x, y) ? map.deck.height - 0.02 : H) - DOOR, 1);
      for (const s of [-1, 1]) for (const [B, y0, h] of [[base, 0, CUT], [upper, CUT, DOOR - CUT]]) B.box(...jamb, x + 0.5 + (wide ? s * 0.47 : 0), y0, y + 0.5 + (wide ? 0 : s * 0.47), wide ? 0.06 : 1.04, h, wide ? 1.04 : 0.06);
      if (['military', 'factory'].includes(map.kind)) for (const turn of wide ? [0, 2] : [1, 3]) {
        const [i, j] = indoors.DIRS[turn];
        const room = map.rooms.find(r => x - i >= r.x && x - i < r.x + r.w && y - j >= r.y && y - j < r.y + r.h);
        if (at(x + i, y + j) !== T.WALL) painter(upper, L, map, { x, y, turn, w: 1, h: 1 })
          .panel('unit', room ? room.type.toUpperCase() : 'EXIT', 0, 2.03, 0.514, 1.9, 0.37);
      }
      upper.box(...jamb, x + 0.5, DOOR - 0.06, y + 0.5, wide ? 1 : 1.04, 0.06, wide ? 1.04 : 1);
      continue;
    }
    if (v === T.FENCE || v === T.DOOR) bars(map, L, base, upper, x, y);
    for (let k = 0; k < 4; k++) { // quartered like the walls, so no gaps show where they meet
      const a = x + (k & 1) / 2, b = y + (k >> 1) / 2, top = lid(x, y) || 'top';
      upper.quad(...(wild(x, y) ? L.den.ceil : L.ceil), spot(a, b, top), spot(a + 0.5, b, top), spot(a + 0.5, b + 0.5, top), spot(a, b + 0.5, top));
    }
    if (L.beams && !wild(x, y) && y % 3 === 1) upper.box(...L.dark, x + 0.5, H - 0.2, y + 0.5, 1, 0.2, 0.2);
  }
}

// The second layer: catwalks with their rails (`B`, always shown), and the mezzanine, the walls round it and the roof frame (`upper`).
function decking(map, L, B, upper) {
  const { deck } = map, Y = deck.height, H = L.height, W = map.width, at = (x, y) => deck.tiles[y]?.[x] ?? T.WALL, whole = inked || plain; // drawn styles and simple quality get plates, not slats
  const steps = (x, y, i, j) => deck.stairs.some(s => indoors.DIRS[s.turn][0] === i && indoors.DIRS[s.turn][1] === j && x + i >= s.x && x + i < s.x + s.w && y + j >= s.y && y + j < s.y + s.h);
  const quarters = f => { for (const a of [0, 0.5]) for (const b of [0, 0.5]) f(a, b); }, plate = ['steel', inked ? '#ffffff' : '#c0c4c4'], steel = L.steel || L.dark, rail = L.rail || L.metal;
  deck.tiles.forEach((row, y) => row.forEach((v, x) => {
    if (v === T.WALL || v === T.FENCE) return;
    if (v !== T.BRIDGE) {
      quarters((a, b) => { for (const [h, m] of [[Y, map.surface ? L.floor : L.loft || L.floor], [H, L.ceil]]) upper.quad(...m, [x + a, h, y + b], [x + a, h, y + b + 0.5], [x + a + 0.5, h, y + b + 0.5], [x + a + 0.5, h, y + b]); });
      for (const [i, j] of indoors.DIRS) if (at(x + i, y + j) === T.WALL) for (const [y0, y1] of [[Y, 5.2], [5.2, 6.5], [6.5, H]]) for (const n of [-0.5, 0]) {
        const p = (n, h) => [x + 0.5 + i / 2 - j * n, h, y + 0.5 + j / 2 + i * n];
        upper.quad(...L.wall, p(n, y0), p(n + 0.5, y0), p(n + 0.5, y1), p(n, y1));
      }
    } else if (whole) quarters((a, b) => B.box(...plate, x + a + 0.25, Y - 0.05, y + b + 0.25, 0.5, 0.05, 0.5));
    else { for (let n = 0; n < 7; n++) B.box(...plate, x + 0.5, Y - 0.05, y + (n + 0.5) / 7, 1, 0.05, 0.09); for (const a of [0.02, 0.5]) B.box(...steel, x + a, Y - 0.15, y + 0.5, 0.06, 0.1, 1); }
    for (const [i, j] of indoors.DIRS) {
      const n = at(x + i, y + j), side = (m, out, y0, w, h, d, along = 0) => B.box(...m, x + 0.5 + i * out + Math.abs(j) * along, y0, y + 0.5 + j * out + Math.abs(i) * along, i ? d : w, h, i ? w : d);
      if (n === T.FENCE || (n === T.WALL && v === T.BRIDGE)) side(steel, 0.46, Y - 0.26, 1, 0.26, 0.08);
      if (n !== T.FENCE || steps(x, y, i, j)) continue;
      side(rail, 0.46, Y + 0.98, 1, 0.055, 0.055); side(rail, 0.46, Y + 0.52, 1, 0.04, 0.04); side(steel, 0.47, Y, 1, 0.12, 0.02);
      if ((x + y) % 2) for (const along of [-0.47, 0.47]) side(rail, 0.46, Y, 0.05, 1, 0.05, along);
    }
  }));
  for (let y = 3; y < map.height - 1; y += 4) { // roof trusses
    for (const h of [H - 1, H - 0.14]) upper.box(...steel, W / 2, h, y, W - 2, 0.12, 0.14);
    for (let x = 1; x < W - 2; x += 2) { upper.tube(...steel, [x, H - 0.94, y], [x + 1, H - 0.1, y], 0.04, 0.04); upper.tube(...steel, [x + 1, H - 0.1, y], [Math.min(x + 2, W - 1), H - 0.94, y], 0.04, 0.04); }
  }
  for (const x of [1.14, W - 1.14]) upper.box(...steel, x, 6.66, map.height / 2, 0.28, 0.24, map.height - 2); // what the crane runs on
}

const barred = (map, x, y) => indoors.doorFrame(map, x, y).kind === 'bars';
const acrossX = (map, x, y) => indoors.doorFrame(map, x, y).axis === 'x';
// Prison bars: iron, a timber lattice, or beams of light. Over a door only the part above it.
function bars(map, L, base, upper, x, y) {
  const wide = acrossX(map, x, y), door = map.tiles[y][x] === T.DOOR, H = L.height, wood = map.era === 'japan', beam = map.era === 'future';
  const put = (B, mat, tint, a, y0, w, h, d) => B.box(mat, tint, x + (wide ? a : 0.5), y0, y + (wide ? 0.5 : a), wide ? w : d, h, wide ? d : w);
  const [mat, tint] = wood ? ['timber', '#8a5c40'] : ['paint', '#54585c'], t = wood ? 0.08 : 0.045;
  for (const h of door ? [DOOR, H - 0.08] : [0, 0.95, DOOR, H - 0.08]) put(h > CUT ? upper : base, mat, tint, 0.5, h, 1, 0.07, 0.09);
  for (let n = 0; n < 6; n++) {
    const a = (n + 0.5) / 6, m = beam ? ['glow', '#ff6a4c'] : [mat, tint], w = beam ? 0.025 : t;
    if (!door) { put(base, ...m, a, 0, w, CUT, w); put(upper, ...m, a, CUT, w, DOOR - CUT, w); }
    put(upper, ...m, a, DOOR, w, H - DOOR, w);
  }
}
// One door leaf, hinged at 0 and reaching to x = 0.88.
function leaf(B, L, map, kind) {
  const h = DOOR - 0.08, w = 0.88;
  if (kind === 'secret') return B.box(...L.wall, w / 2, 0, 0, 1, DOOR, 0.3);
  if (kind === 'bars') {
    const wood = map.era === 'japan', beam = map.era === 'future', m = wood ? ['timber', '#7a5038'] : ['paint', '#4c5054'];
    for (const y of [0.03, 0.95, h - 0.07]) B.box(...m, w / 2, y, 0, w, 0.08, 0.07);
    for (let n = 0; n < 6; n++) B.box(...(beam && n % 5 ? ['glow', '#ff6a4c'] : m), 0.04 + n * (w - 0.08) / 5, 0.03, 0, n % 5 ? 0.045 : 0.08, h - 0.03, n % 5 ? 0.045 : 0.07);
    return B.box(...m, w - 0.1, 0.82, 0, 0.16, 0.2, 0.1);
  }
  const iron = ['military', 'factory'].includes(map.kind) || map.kind === 'sewer' || (map.underground && ['modern', 'fifties', 'seventies', 'nineties', 'future'].includes(indoors.period(map.era))), out = kind === 'out';
  const m = iron ? ['paint', '#6c7674'] : L.style === 'asian' ? ['paint', '#f0e6cc'] : L.style === 'future' ? ['composite', '#e4ecf4'] : L.wood, e = iron ? ['paint', '#4c5452'] : L.dark;
  B.box(...m, w / 2, 0.02, 0, w, h, 0.06);
  if (L.style === 'asian' && !iron) { for (const x of [0.03, 0.31, 0.58, w - 0.03]) B.box(...e, x, 0.02, 0, 0.05, h, 0.08); for (const y of [0.02, 0.5, 1, 1.45, h - 0.04]) B.box(...e, w / 2, y, 0, w, 0.05, 0.08); }
  else if (L.style === 'rustic' && !iron) for (const y of [0.3, 1.4]) B.box('paint', '#3c3a38', w / 2 - 0.08, y, 0, w - 0.18, 0.08, 0.09);
  else if (L.strip) B.box('glow', out ? '#7cffb0' : L.strip, w / 2, 1, 0, 0.5, 0.05, 0.075);
  else for (const y of [0.16, 1]) B.box(...e, w / 2, y, 0, 0.6, 0.66, 0.07);
  if (out && ['modern', 'nineties', 'fifties', 'seventies'].includes(indoors.period(map.era))) B.box('glow', '#d8ecf8', w / 2, 1.02, 0, 0.56, 0.62, 0.08);
  B.shape('paint', '#c8a860', shapes.ball[0], w - 0.09, 0.95, 0, 0.09, 0.09, 0.2);
}

let doors = [], shown;
// Doors swing open as you come close, away from you.
function swing(at) {
  const { THREE } = world, pose = new THREE.Object3D(), walking = !!at;
  for (const o of owned?.children || []) if (o.userData.event) o.visible = !o.userData.event.used;
  for (const { meshes, list } of doors) {
    list.forEach((d, i) => {
      const cx = d.x + 0.5, cz = d.y + 0.5, open = !walking || d.shut || d.gate && !d.gate.used || at.y > 1 ? 0 : Math.max(0, Math.min(1, (1.75 - Math.hypot(at.x - cx, at.z - cz)) / 0.8));
      const side = !walking ? 1 : d.wide ? (at.z > cz ? 1 : -1) : (at.x > cx ? -1 : 1);
      pose.position.set(d.wide ? d.x + 0.06 : cx, 0, d.wide ? cz : d.y + 0.06);
      pose.rotation.y = (d.wide ? 0 : -Math.PI / 2) + side * open * 1.5;
      pose.scale.y = walking ? 1 : CUT / DOOR; // cut level with the walls when seen from above
      pose.updateMatrix();
      for (const m of meshes) m.setMatrixAt(i, pose.matrix);
    });
    for (const m of meshes) m.instanceMatrix.needsUpdate = true;
  }
}

const json = file => fetch(file).then(r => { if (!r.ok) throw new Error(`${file} is missing`); return r.json(); });
async function prepare(el) {
  [world, stock, goods.high, goods.low] = await Promise.all([loading ||= setup(el), stock || json('library/library.json'), goods.high || json('models/goods.json'), goods.low || json('models/goods-low.json')]);
  shapes ||= makeShapes(world.THREE);
}

const measured = new Map();
function measure(g) { // [width, height, depth] in squares
  if (!measured.has(g)) measured.set(g, [0, 1, 2].map(k => { const v = g.v.filter((_, i) => i % 3 === k); return (Math.max(...v) - Math.min(...v)) / 1000; }));
  return measured.get(g);
}
// The same thing seen from across a hall: a box in its main colour, or two for a bottle. Other long thin things keep their shape.
function crude(name) {
  const g = goods.low[name], [w, h, d] = measure(g), bottle = h > Math.max(w, d) * 2.5 && Math.min(w, d) > Math.max(w, d) * 0.6;
  if (!bottle && Math.min(w, h, d) < Math.max(w, h, d) * 0.3 || g.f.reduce((n, f) => n + f.length, 0) < 100) return g;
  const v = [], main = [g.f.reduce((a, b) => b.length > a.length ? b : a)[0]];
  for (const [wide, from, to] of bottle ? [[440, 0, 600], [180, 600, 960]] : [[440, 0, 960]]) {
    const [x, y, z, base, n] = [w * wide, h * to, d * wide, h * from, v.length / 3];
    v.push(-x, base, -z, x, base, -z, x, base, z, -x, base, z, -x, y, -z, x, y, -z, x, y, z, -x, y, z); main.push(...[4, 7, 6, 4, 6, 5, 3, 2, 6, 3, 6, 7, 2, 1, 5, 2, 5, 6, 1, 0, 4, 1, 4, 5, 0, 3, 7, 0, 7, 4].map(k => k + n));
  }
  return { v, f: [main] };
}
// One thing as triangles with flat colours. part.x: takes the copy's own tint, part.y: metal.
const cut = new Map();
function goodShape(THREE, name, set) {
  const id = set + name; if (cut.has(id)) return cut.get(id);
  const { v, f } = set === 'far' ? crude(name) : goods[set][name], n = f.reduce((sum, g) => sum + g.length - 1, 0), at = new Float32Array(n * 3), colour = new Float32Array(n * 3), part = new Float32Array(n * 2), c = new THREE.Color();
  let i = 0;
  for (const [hex, ...corners] of f) {
    c.set(hex === 'T' ? '#ffffff' : hex.replace('*', ''));
    for (const k of corners) { at.set([v[k * 3] / 1000, v[k * 3 + 1] / 1000, v[k * 3 + 2] / 1000], i * 3); colour.set([c.r, c.g, c.b], i * 3); part.set([hex === 'T' ? 1 : 0, hex[0] === '*' ? 1 : 0], i * 2); i++; }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setAttribute('color', new THREE.BufferAttribute(colour, 3)); g.setAttribute('part', new THREE.BufferAttribute(part, 2));
  g.computeVertexNormals();
  cut.set(id, g);
  return g;
}
function goodsMaterial(THREE) {
  if (inked) return comic.material('goods');
  if (surfaces.has('goods')) return surfaces.get('goods');
  const made = lampLit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0, side: THREE.DoubleSide })), lamps = made.onBeforeCompile;
  made.onBeforeCompile = shader => {
    lamps(shader);
    shader.vertexShader = 'attribute vec2 part; attribute vec3 tint; varying float vMetal;\n' + shader.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n vColor.rgb = mix( vColor.rgb, tint, part.x ); vMetal = part.y;');
    shader.fragmentShader = 'varying float vMetal;\n' + shader.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = 0.7 * vMetal; roughnessFactor = mix( roughnessFactor, 0.36, vMetal );');
  };
  made.name = 'goods';
  surfaces.set('goods', made);
  return made;
}
// Everything on shelves and walls: one instanced mesh for each thing in each block of squares, so what is behind you
// is skipped. Blocks further off switch to simpler shapes. Phones get bigger blocks: fewer things to draw matters more there.
function lay(THREE, list = [], light, quality) {
  const groups = new Map(), pose = new THREE.Object3D(), c = new THREE.Color(), block = quality === 'low' ? 12 : 6, steps = { high: [['high', 0], ['low', 10], ['far', 20]], medium: [['low', 0], ['far', 20]], low: [['low', 0], ['far', 12]] }[quality], material = goodsMaterial(THREE);
  for (const g of list) { const id = `${g.name} ${Math.floor(g.at[0] / block)} ${Math.floor(g.at[2] / block)}`; groups.has(id) ? groups.get(id).push(g) : groups.set(id, [g]); }
  return [...groups.values()].map(same => {
    const n = same.length, data = new Float32Array(n * 9), tints = new Float32Array(n * 3), middle = [same[0].at[0], same[0].at[2]].map(v => (Math.floor(v / block) + 0.5) * block);
    const place = new THREE.InstancedBufferAttribute(new Float32Array(n * 16), 16), tint = new THREE.InstancedBufferAttribute(tints, 3);
    same.forEach((g, i) => {
      pose.position.set(g.at[0] - middle[0], g.at[1], g.at[2] - middle[1]); pose.rotation.set(g.pitch, g.yaw, g.roll, 'YXZ'); pose.scale.setScalar(g.size); pose.updateMatrix(); pose.matrix.toArray(place.array, i * 16);
      c.set(g.tint); tints.set([c.r, c.g, c.b], i * 3);
      light(g.at[0], g.at[1] + 0.1, g.at[2], 0, 0, 0, data, i * 9);
    });
    const lod = new THREE.LOD(); lod.position.set(middle[0], 0, middle[1]);
    for (const [set, from] of steps) {
      const source = goodShape(THREE, same[0].name, set), geometry = new THREE.BufferGeometry();
      for (const k in source.attributes) geometry.setAttribute(k, source.attributes[k]);
      geometry.setAttribute('tint', tint); lit(THREE, geometry, data, true);
      const mesh = Object.assign(new THREE.InstancedMesh(geometry, material, n), { instanceMatrix: place, name: same[0].name }); mesh.computeBoundingSphere();
      lod.addLevel(mesh, from);
    }
    return lod;
  });
}

// `own` replaces parts of the era's look, and sets `quality`: 'high' (the default), 'medium' (colour textures only and
// simple models) or 'low' (also fewer goods and a shorter view, for phones).
async function show(el, map, own) {
  const turn = ++latest;
  await prepare(el);
  if (turn !== latest) return;
  remember();
  const art = own?.art || map.art, drawn = indoors.ARTS.indexOf(art) > 0; // anything but realistic
  if (drawn || print) await drawing();
  if (turn !== latest) return;
  if (drawn) await comic.load(art);
  if (turn !== latest) return;
  const { THREE, scene } = world, L = { ...looks.look(map.kind, map.era, map), ...own }, light = lighting(THREE, map, L), quality = ['low', 'medium'].includes(L.quality) ? L.quality : 'high', wanted = new Map(), modelled = new Map();
  const against = p => { const a = p.turn * Math.PI / 2; return map.tiles[Math.floor(p.y + p.h / 2 - Math.cos(a) * 0.8)]?.[Math.floor(p.x + p.w / 2 - Math.sin(a) * 0.8)] === T.WALL; }; // its back to a wall
  if (!drawn && map.era !== 'mainstreet') for (const p of map.props) { const m = pieces.model(p.piece, map.era, map.name, map.kind); if (m) { modelled.set(p, m[0]); wanted.set(m[0], [...(wanted.get(m[0]) || []), { ...p, model: m }]); } }
  L.quality = quality;
  if (drawn) for (const k of ['wall', 'ceil']) if (L[k][0] === 'corrugated') L[k] = ['metal', L[k][1]]; // the drawn corrugated tile is floor plate
  await world.quality(quality); // the town's own switch: model folder, sharpness, shared textures
  if (turn !== latest) return;
  for (const name of wanted.keys()) PROPS[name] ||= [1, 0.7];
  await Promise.all([...wanted.keys()].map(world.load));
  if (turn !== latest) return;
  // An indoor square is half a town square, so textures cover twice as many squares.
  const outdoors = { ...SCALE }, group = new THREE.Group(), leaves = [];
  const finish = (B, name) => Object.assign(B.build(), { name });
  plain = quality !== 'high'; inked = drawn; if (drawn) comic.use(art);
  try {
    for (const k in SCALE) SCALE[k] *= 1.7;
    for (const k in stock) SCALE[k] = stock[k][3];
    if (drawn) for (const k of [...Object.keys(outdoors), ...Object.keys(stock)]) SCALE[k] = comic.scale(k) || SCALE[k];
    const [base, upper, cap, deck] = [0, 0, 0, 0].map(() => builder(THREE, surface));
    shell(map, L, base, upper, cap);
    if (map.deck) decking(map, L, deck, upper);
    const deep = caverns(map), rocky = { ...L, rough: true, stone: L.den?.wall || L.stone }; // furniture in a cavern is drawn as it is in a cave
    const low = map.deck && { ...L, height: map.deck.height - 0.12 }, loft = map.deck && { ...L, height: L.height - map.deck.height }; // rooms under the mezzanine, and what stands on it
    const service = { shop: 'counter', restaurant: 'bar', office: 'reception', hotel: 'reception', library: 'reception' }[map.kind];
    const counters = map.era === 'mainstreet' && service ? map.props.filter(p => p.piece === service) : [];
    // Some lobbies have two desks with a passage between. Hang the sign over the first run.
    const left = counters[0];
    let right = left;
    for (const next of counters.slice(1)) {
      if (next.x !== right.x + right.w || next.y !== right.y) break;
      right = next;
    }
    const centre = left && (left.x + right.x + right.w) / 2;
    for (const p of map.props) {
      const bare = modelled.has(p), draw = bare ? pieces.STOCK[modelled.get(p)] : pieces.DRAW[p.piece]; if (!draw) continue;
      const type = indoors.PIECES[p.piece][2], behind = BACK[p.piece] && against(p);
      const q = painter(type === 'wall' || type === 'ceiling' ? upper : base, deep[p.y * map.width + p.x] ? rocky : lofty(map, p.x, p.y) ? low : L, map, p, behind ? BACK[p.piece] * (bare ? 0.8 : 1) : 0);
      q.first = p === left;
      // Low-hanging lamps can cover lettering from the entrance.
      q.flush = p.piece === 'lamp' && left && Math.abs(p.x + 0.5 - centre) < 2.3 && Math.abs(p.y - left.y) < 2;
      draw(q);
    }
    for (const p of map.deck?.props || []) pieces.DRAW[p.piece](painter(upper, loft, map, p, 0, map.deck.height));
    if (map.kind === 'military' && map.name === 'Military Supply Room') {
      const hall = map.rooms.find(r => r.type === 'supply room');
      if (hall) painter(upper, L, map, { x: map.width / 2, y: hall.y, w: 0, h: 0, turn: 0 })
        .panel('unit', 'FIELD SUPPLY', 0, 1.65, 0.02, 3, 0.6);
    }
    if (left) {
      // A hanging enamel sign over the serving counter. Keep the space underneath clear for walking.
      const sign = map.name === 'Movie Theater' ? 'Bijou Theater' : map.name;
      if (Object.hasOwn(shopArt.designs, sign)) {
        const x = centre, z = left.y + 0.5;
        const w = Math.min(3.5, right.x + right.w - left.x), h = w / 6;
        for (const side of [-1, 1]) upper.box(...L.dark, x + side * w * 0.36, 2.43, z, 0.035, L.height - 2.43, 0.035);
        upper.box(...L.dark, x, 2.54 - h, z, w + 0.06, h + 0.04, 0.09);
        const board = painter(upper, L, map, { x, y: z, w: 0, h: 0, turn: 0 });
        board.panel('board', sign, 0, 2.56 - h, 0.05, w, h);
      }
      const keeper = map.spots.find(s => s.type === 'keeper');
      if (L.keepers && keeper) pieces.keeper(painter(base, L, map, { ...keeper, w: 1, h: 1, turn: 0 }));
    }
    group.add(...[[base, 'base'], [upper, 'upper'], ...(map.deck ? [[deck, 'deck']] : [])].map(([B, name]) => { const g = bake(THREE, finish(B, name), light), things = lay(THREE, B.goods, light, quality); if (things.length) g.add(...things); return g; }), finish(cap, 'cap'));

    // Keep each pickup and pressure plate separate so it can disappear without rebuilding.
    for (const event of map.events || []) {
      if (event.used || !['key', 'trap', 'lock'].includes(event.type)) continue;
      const B = builder(THREE, surface), x = event.x + .5, z = event.y + .5;
      if (event.type === 'trap') {
        B.box('paint', '#493736', x, .01, z, .78, .04, .78);
        for (const dx of [-.26, 0, .26]) B.box('glow', '#f95b37', x + dx, .05, z, .06, .01, .53);
      } else if (event.type === 'key') {
        B.shape('glow', '#ffd343', shapes.ring[0], x - .18, .62, z, .27, .27, .27);
        B.box('glow', '#ffd343', x + .13, .59, z, .4, .06, .07);
        for (const dx of [.15, .28]) B.box('glow', '#ffd343', x + dx, .5, z, .05, .1, .07);
      } else {
        const wide = indoors.doorFrame(map, event.x, event.y).axis === 'x';
        B.box('glow', '#ff8536', x, .85, z, wide ? .32 : .13, .22, wide ? .13 : .32);
      }
      const marker = bake(THREE, finish(B, event.type), light);
      marker.userData.event = event;
      group.add(marker);
    }

    // Door leaves, one shape per kind.
    const kinds = {};
    map.tiles.forEach((row, y) => row.forEach((v, x) => {
      if (v !== T.DOOR) return;
      const { kind, axis } = indoors.doorFrame(map, x, y);
      const gate = map.events?.find(e => e.x === x && e.y === y && ['lock', 'secret'].includes(e.type));
      (kinds[gate?.type === 'secret' ? 'secret' : kind] ||= []).push({ x, y, gate, wide: axis === 'x', shut: kind === 'out' });
    }));
    for (const [kind, list] of Object.entries(kinds)) {
      const B = builder(THREE, surface);
      leaf(B, L, map, kind);
      const data = new Float32Array(list.length * 9);
      list.forEach((d, i) => { // lit from its brighter side
        const [i1, j1] = d.wide ? [0, 1] : [1, 0], a = [], b = [];
        light(d.x + 0.5 + i1 * 0.6, 1, d.y + 0.5 + j1 * 0.6, 0, 0, 0, a, 0); light(d.x + 0.5 - i1 * 0.6, 1, d.y + 0.5 - j1 * 0.6, 0, 0, 0, b, 0);
        data.set(a[0] + a[3] > b[0] + b[3] ? a : b, i * 9);
      });
      const meshes = finish(B).children.map(m => {
        lit(THREE, m.geometry, data, true);
        return Object.assign(new THREE.InstancedMesh(m.geometry, m.material, list.length), { frustumCulled: false });
      });
      leaves.push({ meshes, list });
      group.add(...meshes);
    }
  } finally { for (const k in SCALE) if (!(k in outdoors)) delete SCALE[k]; Object.assign(SCALE, outdoors); }

  // The Meshy models: one instanced mesh each.
  const pose = new THREE.Object3D();
  for (const [name, list] of wanted) {
    const source = world.models[name], geometry = new THREE.BufferGeometry(), data = new Float32Array(list.length * 9), id = `model ${name} ${plain}`;
    if (!surfaces.has(id)) surfaces.set(id, lampLit(source.material.clone()));
    geometry.index = source.geometry.index;
    for (const k in source.geometry.attributes) geometry.setAttribute(k, source.geometry.attributes[k]);
    lit(THREE, geometry, data, true);
    const mesh = new THREE.InstancedMesh(geometry, surfaces.get(id), list.length);
    list.forEach((p, i) => {
      const [, w, tall = 1, deep = 1] = p.model, a = p.turn * Math.PI / 2, back = BACK[p.piece] && against(p) ? BACK[p.piece] * 0.8 : 0;
      const x = p.x + p.w / 2 - Math.sin(a) * back, z = p.y + p.h / 2 - Math.cos(a) * back;
      pose.position.set(x, 0, z); pose.rotation.y = a; pose.scale.set(w, w * tall, w * deep); pose.updateMatrix();
      mesh.setMatrixAt(i, pose.matrix);
      light(x + Math.sin(a) * 0.4, 0.8, z + Math.cos(a) * 0.4, 0, 0, 0, data, i * 9);
    });
    group.add(mesh);
  }
  const waiting = new Set();
  group.traverse(o => { if (pending.has(o.material)) waiting.add(pending.get(o.material)); });
  if (drawn) waiting.add(comic.ready());
  const discard = () => group.traverse(o => { if (o.isMesh) o.geometry.dispose(); o.dispose?.(); });
  try { await Promise.all(waiting); }
  catch (error) {
    discard();
    if (turn === latest) throw error;
    return;
  }
  if (turn !== latest) return discard(); // a newer interior was asked for meanwhile

  if (world.group) scene.remove(world.group);
  owned?.traverse(o => { if (o.isMesh) o.geometry.dispose(); o.dispose?.(); });
  owned = group;
  doors = leaves;
  world.group = group;
  scene.add(group);
  world.comic = false; // the town's own comic era has another pass
  if (drawn) comic.enter(group, map, quality, art); else comic?.leave();
  scene.background = new THREE.Color('#0c0d10');
  scene.environment = environment(THREE, world.renderer, '#c8ccd4', '#a8a8a8');
  scene.environmentIntensity = 1.2;
  world.sun.castShadow = false;
  world.sun.intensity = world.hemi.intensity = 0; // all light comes from the lamps

  const size = `${map.width}x${map.height}`;
  if (world.size !== size) { // reframe only when the map changes size, as the town does
    world.size = size;
    const { camera, controls } = world, tilt = 1.02, fit = Math.tan(22.5 * Math.PI / 180);
    const far = Math.max(map.height * Math.sin(tilt) / 2 / fit, map.width / 2 / fit / camera.aspect) * 1.12 + 2;
    controls.target.set(map.width / 2, 0, map.height / 2);
    camera.position.set(map.width / 2, far * Math.sin(tilt), map.height / 2 + far * Math.cos(tilt));
    controls.maxDistance = 200;
    controls.update();
  }
  shown = { map, L, print: exposure(light, map, L) };
  comic?.print(print, shown.print);
  stage(null);
  if (print && !comic) await noir(print); // asked for while this was being built
}

// The light at chest height over every open square. A geometric mean, so a few bright lamps do not speak for a dark dungeon.
function average(light, map) {
  const sum = [0, 0, 0], one = []; let n = 0;
  map.tiles.forEach((row, y) => row.forEach((v, x) => { if (v === T.WALL) return; light(x + 0.5, 0.9, y + 0.5, 0, 1, 0, one, 0); n++; for (let k = 0; k < 3; k++) sum[k] += Math.log(one[k] + one[k + 3] * 0.6 + 0.001); }));
  return sum.map(v => Math.exp(v / n));
}
// The average colour of a surface, from its picture and tint, in linear light.
function colourOf([name, tint, other]) {
  const { THREE } = world, c = Object.assign(document.createElement('canvas'), { width: 8, height: 8 }).getContext('2d', { willReadFrequently: true }), one = new THREE.Color(), sum = new THREE.Color(0, 0, 0);
  const check = name === 'checker', picture = getSurface(check ? 'marble' : name).map?.image, tints = new THREE.Color(tint); // a checker is marble in two colours
  if (check) tints.lerp(new THREE.Color(other), 0.5);
  c.fillStyle = '#fff'; c.fillRect(0, 0, 8, 8); c.imageSmoothingQuality = 'high'; if (picture) c.drawImage(picture, 0, 0, 8, 8);
  const px = c.getImageData(0, 0, 8, 8).data;
  for (let i = 0; i < px.length; i += 4) sum.add(one.setRGB(px[i] / 255, px[i + 1] / 255, px[i + 2] / 255, THREE.SRGBColorSpace));
  return sum.multiplyScalar(1 / 64).multiply(tints).toArray();
}
// What noir needs to know to print this level: its light, times how pale it is. Dark stone needs more of it than white plaster, but underground stays in the dark.
function exposure(light, map, L) {
  const lamps = average(light, map); if (inked) return { lamps, wall: [1, 1, 1] };
  const wall = colourOf(L.wall), floor = colourOf(L.floor), pale = [0.2126, 0.7152, 0.0722].reduce((n, k, i) => n + k * (wall[i] + floor[i]) / 2, 0);
  return { lamps: lamps.map(v => v * pale ** 0.6 * (map.underground ? 1.45 : 1)), wall };
}
// Prints the picture in black, white and a few inks, as the town's Noir overlay does. `style` comes from the town's
// noir.options; nothing turns it off. Works before or after `show`, and never rebuilds the level.
async function noir(style) {
  print = style || null;
  if (!shown || (!print && !comic)) return;
  await drawing(); if (comic && shown) { comic.print(print, shown.print); world.draw(); }
}

// Overhead cutaway (no `at`), or inside with the ceiling on.
function stage(at) {
  for (const g of world.group.children) if (g.name === 'upper') g.visible = !!at; else if (g.name === 'cap') g.visible = !at;
  world.scene.fog.color.set('#0c0d10');
  world.scene.fog.near = at && shown.map.underground ? 8 : 400; world.scene.fog.far = at && shown.map.underground ? (shown.L.quality === 'low' ? 24 : 34) : 900;
  world.camera.far = at ? world.scene.fog.far + 1 : 2000; world.camera.updateProjectionMatrix(); // nothing past the fog is drawn
  swing(at);
  world.draw();
}

// Save the host's scene once, across any number of interior floor changes.
let host, owned;
function remember() {
  if (host) return;
  const { scene, sun, hemi, camera, controls, renderer, size, group, comic } = world;
  host = { group, size, comic, background: scene.background, environment: scene.environment,
    intensity: scene.environmentIntensity, fog: scene.fog.clone(), sun: sun.intensity, hemi: hemi.intensity,
    cast: sun.castShadow, shadows: renderer.shadowMap.enabled, shadowSize: sun.shadow.mapSize.clone(),
    ratio: renderer.getPixelRatio(), camera: camera.clone(), target: controls.target.clone(),
    enabled: controls.enabled, max: controls.maxDistance };
}

function dispose() {
  latest++;
  print = null;
  indoors.stopWalk?.();
  if (owned) {
    indoors.clearMarkers?.();
    owned.removeFromParent();
    owned.traverse(o => { if (o.isMesh) o.geometry.dispose(); o.dispose?.(); });
  }
  comic?.dispose();
  comic = coming = shown = owned = null;
  doors = [];
  for (const [name, m] of surfaces) {
    if (Object.hasOwn(stock, m.name) || name.startsWith('sign:')) {
      for (const t of new Set([m.map, m.normalMap, m.aoMap, m.emissiveMap])) t?.dispose();
    }
    m.dispose();
  }
  surfaces.clear();
  if (!host) return;
  const { scene, sun, hemi, camera, controls, renderer } = world;
  const h = host;
  host = null;
  world.group = h.group; world.size = h.size; world.comic = h.comic;
  if (h.group) scene.add(h.group);
  scene.background = h.background; scene.environment = h.environment;
  scene.environmentIntensity = h.intensity;
  scene.fog.color.copy(h.fog.color); scene.fog.near = h.fog.near; scene.fog.far = h.fog.far;
  sun.intensity = h.sun; hemi.intensity = h.hemi; sun.castShadow = h.cast;
  renderer.shadowMap.enabled = h.shadows; sun.shadow.mapSize.copy(h.shadowSize);
  renderer.setPixelRatio(h.ratio);
  camera.copy(h.camera, false); controls.target.copy(h.target);
  controls.enabled = h.enabled; controls.maxDistance = h.max;
  controls.update();
  world.draw();
}

Object.assign(window.indoors, { show, stage, swing, noir, dispose, LIGHTS });
})();
