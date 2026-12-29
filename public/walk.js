// Walking around inside. You collide with the same tile grid the game rules use.
(() => {
  const R = 0.27, EYE = 1.44, SPEED = 3.6; // an indoor square is half a town square, so everything is twice the town's
  const solid = (map, x, y) => !(typeof module !== 'undefined' ? require('./houses/town.js') : { WALKABLE }).WALKABLE.has(map.tiles[y]?.[x]) || map.exits.some(e => e.to === 'out' && e.x === x && e.y === y);
  const blocked = (map, x, z) => [-R, R].some(i => [-R, R].some(j => solid(map, Math.floor(x + i), Math.floor(z + j))));
  // Where you stand after arriving from another floor: beside the stairs that lead back there.
  function arrive(map, from) {
    const s = (from !== undefined && map.exits.find(e => e.to === from)?.stand) || map.start;
    return { x: s.x + 0.5, z: s.y + 0.5, yaw: s.turn * Math.PI / 2 };
  }
  if (typeof module !== 'undefined') { module.exports = { solid, blocked, arrive, R }; return; }

  const keys = new Set(), MOVES = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'];
  let map, el, at, on = false, saved, pitch = 0, last = 0, hooks, busy = false;
  const live = () => on && !el.hidden && !busy;

  function look() {
    const c = world.camera, flat = Math.cos(pitch);
    c.position.set(at.x, EYE, at.z);
    c.lookAt(at.x + Math.sin(at.yaw) * flat, EYE + Math.sin(pitch), at.z + Math.cos(at.yaw) * flat);
    indoors.swing(at);
    world.draw();
  }

  // Runs only while a movement key is held.
  function step(now) {
    if (!live() || !keys.size) { last = 0; return; }
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    const held = (...k) => k.some(n => keys.has(n)) ? 1 : 0;
    at.yaw += (held('arrowleft') - held('arrowright')) * 2.2 * dt;
    const f = held('w', 'arrowup') - held('s', 'arrowdown'), s = held('d') - held('a');
    const v = SPEED * (held('shift') ? 2 : 1) * dt / (Math.hypot(f, s) || 1);
    const dx = (Math.sin(at.yaw) * f - Math.cos(at.yaw) * s) * v, dz = (Math.cos(at.yaw) * f + Math.sin(at.yaw) * s) * v;
    if (!blocked(map, at.x + dx, at.z)) at.x += dx; // one axis at a time, so you slide along walls
    if (!blocked(map, at.x, at.z + dz)) at.z += dz;
    look();
    const stairs = map.exits.find(e => e.to !== 'out' && e.x === Math.floor(at.x) && e.y === Math.floor(at.z));
    if (stairs) { last = 0; busy = true; return hooks.floor(stairs.to); }
    requestAnimationFrame(step);
  }

  function hook() {
    addEventListener('keydown', e => {
      const k = e.key.toLowerCase();
      if (!on || el.hidden || e.ctrlKey || e.metaKey || e.altKey || /SELECT|TEXTAREA/.test(e.target.tagName) || e.target.type === 'number') return;
      if (k === 'escape') return hooks.leave();
      if (!MOVES.includes(k)) return;
      e.preventDefault();
      const idle = !keys.size;
      keys.add(k);
      if (idle) requestAnimationFrame(step);
    });
    addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
    addEventListener('blur', () => keys.clear());
    const canvas = world.renderer.domElement;
    canvas.addEventListener('pointerdown', () => live() && document.activeElement?.blur());
    canvas.addEventListener('pointermove', e => {
      if (!live() || !e.buttons) return;
      at.yaw -= e.movementX * 0.005;
      pitch = Math.max(-1.2, Math.min(1.2, pitch - e.movementY * 0.005));
      look();
    });
  }

  // Call after every 3D build. `from` is the floor you came from. Leaving puts the overhead camera back where it was.
  indoors.walk = (nextMap, walking, element, from, callbacks) => {
    if (!hooks) { hooks = callbacks; el = element; hook(); }
    const fresh = map !== nextMap, { camera, controls } = world;
    map = nextMap; busy = false;
    if (walking) {
      if (!saved || saved.size !== world.size) saved = { size: world.size, p: camera.position.clone(), t: controls.target.clone() };
      controls.enabled = false;
      camera.near = 0.06; camera.fov = 70; camera.updateProjectionMatrix();
      if ((fresh && from !== 'here') || !at) { at = arrive(map, from); pitch = -0.08; } // 'here': same place in new colours, so stay put
      on = true;
      indoors.stage(at);
      look();
      if (keys.size) requestAnimationFrame(step); // still holding a key after taking the stairs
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
  indoors.where = () => at && { ...at }; // for tests
})();
