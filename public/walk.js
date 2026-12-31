// Walking around inside. You collide with the same tile grid the game rules use.
(() => {
  const R = 0.27, EYE = 1.44, SPEED = 3.6; // an indoor square is half a town square, so everything is twice the town's
  const solid = (map, x, y) => !(typeof module !== 'undefined' ? require('./houses/town.js') : { WALKABLE }).WALKABLE.has(map.tiles[y]?.[x]) || !!map.events?.some(e => !e.used && (e.type === 'lock' || e.type === 'secret') && e.x === x && e.y === y) || map.exits.some(e => e.to === 'out' && e.x === x && e.y === y);
  // The steel stairs to a deck at this point, and where on a flight a point is: how far up, 0 to 1, and how far from its middle line.
  const flight = (map, x, z) => map.deck?.stairs.find(s => x >= s.x && x < s.x + s.w && z >= s.y && z < s.y + s.h);
  function along(s, x, z) {
    const a = s.turn * Math.PI / 2, dx = x - s.x - s.w / 2, dz = z - s.y - s.h / 2;
    return { up: 0.5 - (dx * Math.sin(a) + dz * Math.cos(a)) / Math.max(s.w, s.h), aside: Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) };
  }
  // The height of the floor here for someone at height y: the ground, a stair or the deck. Null where they cannot stand.
  function footing(map, x, z, y = 0) {
    const s = flight(map, x, z), { height, tiles } = map.deck || {}, i = Math.floor(x), j = Math.floor(z);
    if (s) { const h = along(s, x, z).up * height; return Math.abs(h - y) < 1 ? h : null; }
    if (y < 1) return solid(map, i, j) ? null : 0;
    return y > height - 1 && !solid({ tiles, exits: [] }, i, j) ? height : null;
  }
  // All four corners of you need a floor, and on stairs you stay between the handrails.
  const blocked = (map, x, z, y) => [-R, R].some(i => [-R, R].some(j => {
    const s = flight(map, x + i, z + j);
    return footing(map, x + i, z + j, y) === null || (s && along(s, x, z).aside > Math.min(s.w, s.h) / 2 - R + 1e-6);
  }));
  // Where you stand after arriving from another floor: beside the stairs that lead back there.
  function arrive(map, from) {
    const s = (from !== undefined && map.exits.find(e => e.to === from)?.stand) || map.start;
    return { x: s.x + 0.5, z: s.y + 0.5, yaw: s.turn * Math.PI / 2, y: 0 };
  }
  const collision = { solid, blocked, footing, arrive, R };
  if (typeof module !== 'undefined') { module.exports = collision; return; }
  Object.assign(window.indoors, collision);

  const keys = new Set(), MOVES = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'];
  let map, el, at, on = false, saved, pitch = 0, last = 0, hooks, busy = false;
  const stick = { x: 0, y: 0 }; // touch thumb stick, -1..1
  let pad, knob, way, searchButton;
  const live = () => on && !el.hidden && !busy, moving = () => keys.size > Number(keys.has('shift')) || stick.x || stick.y;

  function look() {
    const c = world.camera, flat = Math.cos(pitch);
    c.position.set(at.x, at.y + EYE, at.z);
    c.lookAt(at.x + Math.sin(at.yaw) * flat, at.y + EYE + Math.sin(pitch), at.z + Math.cos(at.yaw) * flat);
    indoors.swing(at);
    world.draw();
  }

  // Runs only while a movement key or the thumb stick is held.
  function step(now) {
    if (!live() || !moving()) { last = 0; return; }
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    const held = (...k) => k.some(n => keys.has(n)) ? 1 : 0;
    at.yaw += (held('arrowleft') - held('arrowright')) * 2.2 * dt;
    const f = held('w', 'arrowup') - held('s', 'arrowdown') - stick.y, s = held('d') - held('a') + stick.x;
    const v = SPEED * (held('shift') ? 2 : 1) * dt / Math.max(1, Math.hypot(f, s)); // a half-pushed stick walks slowly
    const dx = (Math.sin(at.yaw) * f - Math.cos(at.yaw) * s) * v, dz = (Math.cos(at.yaw) * f + Math.sin(at.yaw) * s) * v;
    if (!blocked(map, at.x + dx, at.z, at.y)) at.x += dx; // one axis at a time, so you slide along walls
    if (!blocked(map, at.x, at.z + dz, at.y)) at.z += dz;
    at.y = footing(map, at.x, at.z, at.y) ?? at.y;
    if (!trigger(false)) look();
    if (!live()) return;
    const stairs = at.y === 0 && map.exits.find(e => e.to !== 'out' && e.x === Math.floor(at.x) && e.y === Math.floor(at.z));
    if (stairs) {
      last = 0; busy = true;
      if (hooks.floor(stairs.to) === false) { at = arrive(map); busy = false; keys.clear(); letGo(); look(); }
      return;
    }
    requestAnimationFrame(step);
  }

  // The outside door is solid. Leave deliberately from the square beside it.
  indoors.useExit = () => {
    if (!live() || at.y !== 0 || !hooks?.out) return false;
    const exit = map.exits.find(e => e.to === 'out' &&
      Math.abs(e.x - Math.floor(at.x)) + Math.abs(e.y - Math.floor(at.z)) === 1);
    if (!exit) return false;
    hooks.out(exit);
    return true;
  };

  function trigger(search) {
    if (at.y !== 0 || !map.events) return false;
    const event = indoors.interact(map, [Math.floor(at.x), Math.floor(at.z)], search);
    if (!event) return false;
    hooks?.event?.(event);
    if (live()) look();
    return true;
  }
  let listeners;
  function hook() {
    listeners = new AbortController();
    const listen = (target, name, fn) => target.addEventListener(name, fn, { signal: listeners.signal });
    listen(window, 'keydown', e => {
      const k = e.key.toLowerCase();
      if (!live() || e.ctrlKey || e.metaKey || e.altKey || e.target.isContentEditable || /^(SELECT|TEXTAREA|INPUT)$/.test(e.target.tagName)) return;
      if (k === 'e' && !e.repeat && (trigger(true) || indoors.useExit())) return e.preventDefault();
      if (k === 'escape') return hooks.leave();
      if (!MOVES.includes(k)) return;
      e.preventDefault();
      const idle = !moving();
      keys.add(k);
      if (idle && moving()) requestAnimationFrame(step);
    });
    listen(window, 'keyup', e => keys.delete(e.key.toLowerCase()));
    listen(window, 'blur', () => keys.clear());
    const canvas = world.renderer.domElement;
    let drag; // touch pointers report no movementX everywhere, so positions are kept here
    listen(canvas, 'pointerdown', e => { if (live()) { document.activeElement?.blur(); drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; } });
    listen(canvas, 'pointermove', e => {
      if (!live() || drag?.id !== e.pointerId || !e.buttons) return;
      at.yaw -= (e.clientX - drag.x) * 0.005;
      pitch = Math.max(-1.2, Math.min(1.2, pitch - (e.clientY - drag.y) * 0.005));
      drag.x = e.clientX; drag.y = e.clientY;
      look();
    });
    touch();
  }

  // A thumb stick and a way out, shown only while walking on a touch screen, as in the town.
  function touch() {
    pad = Object.assign(document.createElement('div'), { id: 'stick', hidden: true });
    knob = pad.appendChild(document.createElement('i'));
    way = Object.assign(document.createElement('button'), { id: 'leave', textContent: 'Leave walk', hidden: true, onclick: () => hooks.leave() });
    searchButton = Object.assign(document.createElement('button'), { id: 'search', hidden: true, textContent: 'Search', onclick: () => trigger(true) });
    el.append(pad, way, searchButton);
    let id;
    const push = e => {
      const r = pad.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1, n = Math.max(1, Math.hypot(x, y)), idle = !moving();
      stick.x = x / n; stick.y = y / n;
      knob.style.transform = `translate(${stick.x * 36}px, ${stick.y * 36}px)`;
      if (idle) requestAnimationFrame(step);
    };
    pad.addEventListener('pointerdown', e => { id = e.pointerId; pad.setPointerCapture(id); push(e); });
    pad.addEventListener('pointermove', e => e.pointerId === id && push(e));
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(end, letGo);
  }
  function letGo() { stick.x = stick.y = 0; knob.style.transform = ''; }
  function showTouch(show) {
    show &&= matchMedia('(pointer: coarse)').matches;
    if (!show) letGo();
    pad.hidden = way.hidden = !show;
    searchButton.hidden = !show || !map.events?.some(e => e.type === 'secret' && !e.used);
    document.body.classList.toggle('touchwalk', show);
  }

  // Call after every 3D build. `from` is the floor you came from. Leaving puts the overhead camera back where it was.
  indoors.walk = (nextMap, walking, element, from, callbacks) => {
    if (!el) { el = element; hook(); }
    if (callbacks) hooks = callbacks;
    const { camera, controls } = world;
    if (map && ['kind', 'name', 'era', 'size', 'seed', 'level'].some(k => map[k] !== nextMap[k])) at = null; // the same place in new colours: stay put
    map = nextMap; busy = false;
    showTouch(walking);
    if (walking) {
      if (!saved || saved.size !== world.size) saved = { size: world.size, p: camera.position.clone(), t: controls.target.clone() };
      controls.enabled = false;
      camera.near = 0.06; camera.fov = 70; camera.updateProjectionMatrix();
      if (!at) { at = arrive(map, from); pitch = -0.08; }
      on = true;
      indoors.stage(at);
      look();
      if (moving()) requestAnimationFrame(step); // still holding a key after taking the stairs
    } else if (on) {
      on = false;
      keys.clear();
      if (saved.size === world.size) { camera.position.copy(saved.p); controls.target.copy(saved.t); }
      camera.near = 0.5; camera.fov = 45; camera.updateProjectionMatrix();
      controls.enabled = true;
      controls.update();
      saved = null;
      indoors.stage(null);
    }
  };
  indoors.stopWalk = () => {
    if (!el) return;
    listeners.abort(); on = busy = false; last = 0; keys.clear(); letGo();
    pad.remove(); way.remove(); searchButton.remove(); document.body.classList.remove('touchwalk');
    pad = knob = way = searchButton = el = at = saved = map = hooks = null;
  };
  indoors.where = () => at && { ...at }; // for tests
})();
