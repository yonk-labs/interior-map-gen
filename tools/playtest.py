"""Plays the generator in a real browser, with real key presses: python3 tools/playtest.py [http://127.0.0.1:8091/]
Needs `python3 -m http.server 8091 --directory public` and the Python playwright package.
Uses the graphics card; without one the walks run out of time, because a slow frame also means a slow step."""
import asyncio, json, sys
from playwright.async_api import async_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8091/'
READY = "document.getElementById('info').textContent.includes('failed') || (built === level && !!level)"
# Steers with the same keys a player holds: finds a way over the squares, turns with the arrows, walks with W.
WALK = """async ([gx, gy, seconds = 40]) => {
  const key = (type, k) => dispatchEvent(new KeyboardEvent(type, { key: k })), held = new Set();
  const hold = (k, on) => { if (on !== held.has(k)) { key(on ? 'keydown' : 'keyup', k); on ? held.add(k) : held.delete(k); } };
  const here = level, W = level.width, stairs = new Set(level.exits.map(e => e.y * W + e.x)), goal = gy * W + gx, from = new Map([[goal, -1]]), far = new Map([[goal, 0]]), todo = [goal];
  for (const n of todo) for (const [i, j] of indoors.DIRS) { const x = n % W + i, y = Math.floor(n / W) + j, m = y * W + x; if (WALKABLE.has(level.tiles[y]?.[x]) && !stairs.has(m) && !from.has(m)) { from.set(m, n); far.set(m, far.get(n) + 1); todo.push(m); } }
  const end = performance.now() + seconds * 1000, begun = performance.now(); let steps = 0, inWall = 0, at = -1, since = begun, stall = 0, first, left;
  while (performance.now() < end) {
    if (level !== here) break;
    const p = indoors.where(), x = Math.floor(p.x), y = Math.floor(p.z), n = y * W + x;
    if (!WALKABLE.has(level.tiles[y]?.[x])) inWall++;
    if (n !== at) { at = n; since = performance.now(); left = far.get(n); first ??= left; } else stall = Math.max(stall, performance.now() - since);
    if (n === goal) break;
    let next = from.get(n); if (next === undefined) return { lost: [p.x, p.z] };
    const tx = next % W + 0.5 - p.x, tz = Math.floor(next / W) + 0.5 - p.z;
    let turn = Math.atan2(tx, tz) - p.yaw; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    hold('ArrowLeft', turn > 0.12); hold('ArrowRight', turn < -0.12); hold('w', Math.abs(turn) < 0.45); hold('Shift', Math.abs(turn) < 0.2);
    steps++; await new Promise(requestAnimationFrame);
  }
  for (const k of [...held]) hold(k, false);
  return { floor: level.level, changed: level !== here, fps: Math.round(steps / (performance.now() - begun) * 1000), inWall, walked: first - left, left, stall: Math.round(stall), reached: Math.floor(indoors.where().x) === gx && Math.floor(indoors.where().z) === gy };
}"""

# On the second layer: a way over its squares, then through points at any height with the same keys, and a run into the rails on every side.
ROUTE = "([fx, fy, tx, ty]) => { const W = level.width, from = new Map([[fy * W + fx, -1]]), line = [[fx, fy]], out = []; for (const [x, y] of line) for (const [i, j] of indoors.DIRS) { const n = (y + j) * W + x + i; if (WALKABLE.has(level.deck.tiles[y + j]?.[x + i]) && !from.has(n)) { from.set(n, y * W + x); line.push([x + i, y + j]); } } for (let n = ty * W + tx; n >= 0; n = from.get(n)) out.unshift([n % W + .5, Math.floor(n / W) + .5]); return out; }"
FOLLOW = """async ([points]) => {
  const key = (type, k) => dispatchEvent(new KeyboardEvent(type, { key: k })), held = new Set(), end = performance.now() + 25000;
  const hold = (k, on) => { if (on !== held.has(k)) { key(on ? 'keydown' : 'keyup', k); on ? held.add(k) : held.delete(k); } };
  let stuck = false;
  for (const [x, z] of points) while (!stuck) {
    const p = indoors.where(), dx = x - p.x, dz = z - p.z; if (Math.hypot(dx, dz) < 0.16) break;
    const turn = Math.atan2(Math.sin(Math.atan2(dx, dz) - p.yaw), Math.cos(Math.atan2(dx, dz) - p.yaw));
    hold('ArrowLeft', turn > 0.06); hold('ArrowRight', turn < -0.06); hold('w', Math.abs(turn) < 0.35);
    stuck = performance.now() > end; await new Promise(requestAnimationFrame);
  }
  for (const k of [...held]) hold(k, false);
  await new Promise(requestAnimationFrame); return { ...indoors.where(), stuck };
}"""
PUSH = "async () => { const key = (type, k) => dispatchEvent(new KeyboardEvent(type, { key: k })), at = []; for (const k of ['w', 'd', 's', 'a']) { key('keydown', 'Shift'); key('keydown', k); for (const end = performance.now() + 700; performance.now() < end;) { await new Promise(requestAnimationFrame); at.push(indoors.where().y); } key('keyup', k); key('keyup', 'Shift'); } return [Math.min(...at), Math.max(...at)]; }"

async def main():
    problems, done = [], []
    async with async_playwright() as p:
        turns = asyncio.Semaphore(5)
        async def taking_turns(job):
            async with turns: await job

        async def page():
            browser = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist'])
            tab = await browser.new_page(viewport={'width': 700, 'height': 460})
            tab.on('console', lambda m: problems.append(m.text[:200]) if m.type == 'error' else None)
            tab.on('pageerror', lambda e: problems.append(str(e)[:200]))
            return browser, tab
        def check(ok, what):
            (done if ok else problems).append(what)

        # Take every staircase there and back.
        async def stairs(kind, size, era, seed):
            browser, tab = await page()
            await tab.goto(f'{URL}?kind={kind}&size={size}&era={era}&seed={seed}&walk=1'); await tab.wait_for_function(READY, timeout=20000)
            exits = await tab.evaluate("level.exits.filter(e => e.to !== 'out').map(e => [e.x, e.y])")
            check(len(exits) > 0, f'{size} {kind}: has stairs')
            for way in ('leave', 'return'):
                to = await tab.evaluate("(back) => { const e = level.exits.find(e => e.to === (back ? 0 : 1)); return [e.x, e.y]; }", way == 'return')
                r = await tab.evaluate(WALK, to)
                if not r.get('changed'):
                    problems.append(f'{size} {kind}: failed to {way} by the stairs {r}')
                    break
                await tab.wait_for_function(READY, timeout=20000); await tab.wait_for_timeout(150)
                near = await tab.evaluate("(back) => { const w = indoors.where(), s = level.exits.find(e => e.to === (back ? 1 : 0)).stand; return Math.hypot(w.x - s.x - .5, w.z - s.y - .5); }", way == 'return')
                check(r.get('changed') and r['inWall'] == 0 and near < 0.6, f'{size} {kind}: {way} by the stairs {r} lands {near:.2f} from them')
            await browser.close()

        # Walk to the far end of places without stairs.
        async def cross(kind, size, era, seed, name=''):
            browser, tab = await page()
            await tab.goto(f'{URL}?kind={kind}&size={size}&era={era}&seed={seed}&name={name}&walk=1'); await tab.wait_for_function(READY, timeout=20000)
            r = await tab.evaluate(WALK, await tab.evaluate("level.spawns.B[0]"))
            check(r.get('reached') and r['inWall'] == 0, f'{size} {name or kind}: crossed to the far end {r}')
            await browser.close()

        # Too far to cross here (over 200 squares): a stretch of it, without getting stuck. Turning a corner takes half a second.
        async def explore(kind, size, era, seed):
            browser, tab = await page()
            await tab.goto(f'{URL}?kind={kind}&size={size}&era={era}&seed={seed}&walk=1'); await tab.wait_for_function(READY, timeout=20000)
            r = await tab.evaluate(WALK, await tab.evaluate("[...level.spawns.B[0], 15]"))
            check(r['walked'] > 30 and r['stall'] < 1500 and r['inWall'] == 0, f'{size} {kind}: walked without getting stuck {r}')
            await browser.close()

        # Up the steel stairs of a factory, along the catwalk, into its rails, down again and underneath, all by keyboard.
        async def climb(size, era, seed, name):
            browser, tab = await page(); what = f'{size} {name}'
            await tab.goto(f'{URL}?kind=factory&size={size}&era={era}&seed={seed}&name={name}&walk=1'); await tab.wait_for_function(READY, timeout=20000)
            s = await tab.evaluate("(() => { const s = level.deck.stairs[0], [i, j] = indoors.DIRS[s.turn], a = Math.abs(j) / 2, b = Math.abs(i) / 2; return { foot: [s.foot.x + .5 + a, s.foot.y + .5 + b], head: [s.head.x + .5 + a, s.head.y + .5 + b], far: [...level.deck.tiles.flatMap((r, y) => r.flatMap((v, x) => v === T.BRIDGE && Math.hypot(x - s.head.x, y - s.head.y) > 5 ? [[x, y]] : []))].sort((p, q) => Math.hypot(p[0] - s.head.x, p[1] - s.head.y) - Math.hypot(q[0] - s.head.x, q[1] - s.head.y))[0], squares: [[s.foot.x, s.foot.y], [s.head.x, s.head.y]] }; })()")
            mid = [(a + b) / 2 for a, b in zip(s['foot'], s['head'])]
            r = await tab.evaluate(WALK, s['squares'][0]); check(r.get('reached'), f'{what}: walked to the steel stairs {r}')
            half = await tab.evaluate(FOLLOW, [[s['foot'], mid]]); top = await tab.evaluate(FOLLOW, [[s['head']]])
            check(1.5 < half['y'] < 2.5 and top['y'] == 4, f"{what}: climbed smoothly to the catwalk, {half['y']:.2f} half way and {top['y']} at the top")
            eye = await tab.evaluate("world.camera.position.y"); check(abs(eye - 5.44) < 0.01, f'{what}: looks from eye height up there, {eye:.2f}')
            along = await tab.evaluate(FOLLOW, [[*await tab.evaluate(ROUTE, [*s['squares'][1], *s['far']])]]); check(along['y'] == 4 and not along.get('stuck'), f'{what}: walked along the catwalk')
            low = await tab.evaluate(PUSH); check(low == [4, 4], f'{what}: running into the rails never leaves the catwalk {low}')
            back = await tab.evaluate("(() => { const w = indoors.where(); return [Math.floor(w.x), Math.floor(w.z)]; })()")
            down = await tab.evaluate(FOLLOW, [[*await tab.evaluate(ROUTE, [*back, *s['squares'][1]]), s['head'], mid, s['foot']]]); check(down['y'] < 0.3 and not down.get('stuck'), f"{what}: came down again, to {down['y']:.2f}")
            under = await tab.evaluate("(() => { const w = indoors.where(), c = []; level.deck.tiles.forEach((r, y) => r.forEach((v, x) => { if (v === T.BRIDGE && level.tiles[y][x] === T.FLOOR) c.push([x, y]); })); return c.sort((p, q) => Math.hypot(p[0] - w.x, p[1] - w.z) - Math.hypot(q[0] - w.x, q[1] - w.z))[0]; })()")
            r = await tab.evaluate(WALK, under); check(r.get('reached') and await tab.evaluate("indoors.where().y") == 0, f'{what}: and walked underneath it')
            await browser.close()

        # The catwalks on the page's maps, and the eras a factory has.
        async def factory():
            browser, tab = await page(); await tab.goto(f'{URL}?kind=factory&size=medium&era=modern&seed=5&name=Assembly&view=tactical'); await tab.wait_for_function("!!level")
            spot = "(up => { const r = document.getElementById('map').getBoundingClientRect(), k = r.width / level.width, tiles = (up ? level.deck : level).tiles; for (let y = Math.floor(level.height * .6); y < level.height; y++) for (let x = level.width >> 1; x < level.width; x++) if (tiles[y][x] === (up ? T.BRIDGE : T.FLOOR)) return [r.left + (x + .5) * k, r.top + (y + .5) * k]; })"
            plain = await tab.locator('#map').screenshot(); await tab.mouse.move(*await tab.evaluate(spot + '(false)')); below = await tab.locator('#map').screenshot()
            await tab.select_option('#stand', 'deck'); await tab.mouse.move(*await tab.evaluate(spot + '(true)')); above = await tab.locator('#map').screenshot()
            check(len({plain, below, above}) == 3 and await tab.is_visible('#standBox'), 'tactical shows what you see from the floor and from the catwalk')
            check(await tab.evaluate("[...document.getElementById('era').options].filter(o => o.disabled).map(o => o.value).join()") == 'castle,medieval,japan,west,mainstreet', 'a factory offers only the eras that had them')
            await tab.select_option('#view', '3d'); await tab.wait_for_function(READY); await tab.select_option('#grid', 'square'); await tab.wait_for_timeout(300)
            seen = await tab.evaluate("(() => { let x, y; level.deck.tiles.some((r, j) => { x = r.findIndex((v, i) => v === T.BRIDGE && i > level.width / 2 - 2); y = j; return x >= 0 && level.deck.tiles[y][x] === T.BRIDGE; }); const v = new world.THREE.Vector3(x + .5, level.deck.height, y + .5).project(world.camera), r = document.getElementById('view3d').getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height, indoors.label(x, y)]; })()")
            await tab.mouse.move(seen[0], seen[1]); await tab.wait_for_timeout(100); cell = await tab.inner_text('#cell'); check(f'{seen[2]}, catwalk' in cell, f'the grid names catwalk squares: {cell}')
            await tab.goto(f'{URL}?name=Foundry&era=modern&size=small&seed=2'); await tab.wait_for_function(READY, timeout=20000); check(await tab.input_value('#kind') == 'factory', "the town's Foundry opens a factory")
            await browser.close()

        # Full-size window, on its own, after the rest: is it smooth?
        async def smooth(kind, size, era, seed, grid='', art='', name='', overlay=''):
            browser, tab = await page(); await tab.set_viewport_size({'width': 1600, 'height': 900})
            await tab.goto(f'{URL}?kind={kind}&size={size}&era={era}&seed={seed}&grid={grid}&art={art}&name={name}&overlay={overlay}&walk=1'); await tab.wait_for_function(READY, timeout=20000)
            r = await tab.evaluate(WALK, await tab.evaluate("[...level.spawns.B[0], 4]"))
            drawn = await tab.evaluate("(() => { const r = world.renderer; r.info.autoReset = false; r.info.reset(); r.render(world.scene, world.camera); r.info.autoReset = true; return r.info.render.triangles; })()") # every pass: comic has several
            check(r['fps'] >= 45 and drawn <= 550000, f"{size} {name or kind}{art and ' in ' + art}{overlay and ' with ' + overlay}: {r['fps']} frames a second at 1600x900{grid and ' with the ' + grid + ' grid'}, {drawn} triangles")
            await browser.close()

        # The page itself, by hand.
        async def controls():
            browser, tab = await page()
            await tab.goto(f'{URL}?kind=home&size=medium&era=modern&seed=3'); await tab.wait_for_function(READY, timeout=20000)
            await tab.evaluate("""() => {
              window.exitCalls = [];
              const start = name => indoors.walk(level, true, $('view3d'), undefined, {
                out: exit => exitCalls.push([name, exit.to]), leave() {}, floor() {}
              });
              start('first'); start('second');
            }""")
            await tab.keyboard.press('e')
            check(await tab.evaluate('exitCalls') == [['second', 'out']], 'E uses the latest outside exit callback once from the entry square')
            await tab.evaluate("render()")
            check(not await tab.evaluate('indoors.useExit()'), 'the exit action is inactive outside Walk')
            camera = "[...world.camera.position.toArray(), ...world.controls.target.toArray(), world.camera.fov].map(v => +v.toFixed(3)).join()"
            await tab.mouse.move(350, 300); await tab.mouse.wheel(0, -300); await tab.wait_for_timeout(300)
            before = await tab.evaluate(camera)
            await tab.select_option('#surface', 'lava'); await tab.wait_for_function(READY); await tab.select_option('#light', 'moonlight'); await tab.wait_for_function(READY)
            check(before == await tab.evaluate(camera), 'new surface and light leave the camera alone')
            await tab.check('#walk'); await tab.wait_for_timeout(300)
            stood = await tab.evaluate("JSON.stringify(indoors.where())")
            await tab.keyboard.down('w'); await tab.wait_for_timeout(500); await tab.keyboard.up('w')
            moved = await tab.evaluate("JSON.stringify(indoors.where())")
            check(stood != moved, 'W walks')
            await tab.mouse.move(350, 300); await tab.mouse.down(); await tab.mouse.move(420, 300, steps=4); await tab.mouse.up()
            check(moved != await tab.evaluate("JSON.stringify(indoors.where())"), 'dragging looks around')
            spot = await tab.evaluate("JSON.stringify(indoors.where())")
            await tab.select_option('#light', 'torch'); await tab.wait_for_function(READY); await tab.wait_for_timeout(200)
            check(spot == await tab.evaluate("JSON.stringify(indoors.where())"), 'changing the light while walking keeps your place')
            # Each drawn style and back, where you stand.
            still, layout = tab.locator('#view3d'), 'JSON.stringify([level.tiles, level.props])'; await tab.wait_for_timeout(300); real, was = await still.screenshot(), await tab.evaluate(layout); seen = {real}
            for art in ('comic', 'cel', 'toon'):
                await tab.select_option('#art', art); await tab.wait_for_function(READY); await tab.wait_for_timeout(300); ink = await still.screenshot()
                check(ink not in seen and spot == await tab.evaluate("JSON.stringify(indoors.where())") and was == await tab.evaluate(layout), f'{art} redraws the same rooms from where you stand'); seen.add(ink)
                await tab.wait_for_timeout(300); drawn = await tab.evaluate("world.renderer.info.render.frame"); await tab.wait_for_timeout(500); check(drawn == await tab.evaluate("world.renderer.info.render.frame"), f'a still view in {art} draws nothing')
            await tab.select_option('#art', 'realistic'); await tab.wait_for_function(READY); await tab.wait_for_timeout(300); check(real == await still.screenshot(), 'realistic again brings back exactly the same picture')
            await tab.wait_for_timeout(300); drawn = await tab.evaluate("world.renderer.info.render.frame"); await tab.wait_for_timeout(700)
            check(drawn == await tab.evaluate("world.renderer.info.render.frame"), 'a still view draws nothing')
            await tab.evaluate("document.activeElement.blur()"); await tab.keyboard.press('Escape'); await tab.wait_for_timeout(300)
            check(before == await tab.evaluate(camera) and not await tab.is_checked('#walk'), 'Esc returns to the same overhead view')
            old = await tab.input_value('#seed'); await tab.click('#next'); await tab.wait_for_function(READY)
            check(old != await tab.input_value('#seed'), 'New interior picks a new seed')
            check(not await tab.is_visible('#name'), 'a home has no types to choose from')
            await tab.select_option('#kind', 'shop'); await tab.select_option('#era', 'west'); await tab.select_option('#name', 'Blacksmith'); areas = []
            for size in ('small', 'medium', 'large'):
                await tab.select_option('#size', size); await tab.wait_for_function(READY, timeout=20000)
                areas.append(await tab.evaluate("[level.kind, level.name, level.size, level.era].join() + ' ' + level.width * level.height")); check(size in await tab.inner_text('#info'), f'the page says {size}')
            check([a.split()[0] for a in areas] == [f'shop,Blacksmith,{s},west' for s in ('small', 'medium', 'large')] and int(areas[0].split()[1]) < int(areas[1].split()[1]) < int(areas[2].split()[1]), f'asked for a Blacksmith in three sizes: {areas}')
            await tab.select_option('#size', ''); await tab.select_option('#kind', ''); await tab.select_option('#era', ''); names = set()
            for _ in range(8): await tab.click('#next'); await tab.wait_for_function(READY, timeout=20000); names.add(await tab.evaluate("level.kind + ' ' + level.era"))
            check(len(names) > 4, f'Random gives different places: {", ".join(sorted(names))}')
            await tab.select_option('#kind', 'shop'); await tab.select_option('#era', 'modern'); await tab.select_option('#size', 'small'); await tab.select_option('#name', 'Weapons Shop'); await tab.wait_for_function(READY, timeout=20000)
            before = await tab.evaluate(camera)
            for shape in ('square', 'hex'):
                await tab.select_option('#grid', shape); r = await tab.evaluate("""async shape => { // point the mouse at the middle of every cell in view
                  const el = document.getElementById('view3d'), r = el.getBoundingClientRect(), wrong = []; let tried = 0;
                  for (const c of indoors.cells(level, shape)) { const v = new world.THREE.Vector3(c.x, 0, c.y).project(world.camera); if (Math.abs(v.x) > 0.95 || Math.abs(v.y) > 0.95) continue; tried++;
                    el.dispatchEvent(new PointerEvent('pointermove', { clientX: r.left + (v.x + 1) / 2 * r.width, clientY: r.top + (1 - v.y) / 2 * r.height }));
                    if (!document.getElementById('cell').textContent.endsWith(' ' + indoors.label(c.col, c.row))) wrong.push(c.col + ',' + c.row + ' read ' + document.getElementById('cell').textContent); }
                  return { tried, wrong: wrong.slice(0, 3), shown: !!world.scene.getObjectByName('grid') }; }""", shape)
                check(r['shown'] and r['tried'] > 20 and not r['wrong'], f'{shape} grid: the mouse reads the right cell {r}')
                tops = [await tab.evaluate("([w, t]) => { document.getElementById('view3d').style.width = document.body.style.width = w + 'px'; document.getElementById('cell').textContent = t; return document.getElementById('view3d').getBoundingClientRect().top; }", [w, t]) for w in range(420, 700, 20) for t in ('', 'Square 12,07')]; await tab.evaluate("document.getElementById('view3d').style.width = document.body.style.width = ''")
                check(tops[::2] == tops[1::2], f'naming a cell on the {shape} grid never moves the view, at any width: {sum(a != b for a, b in zip(tops[::2], tops[1::2]))} of {len(tops) // 2} widths moved')
            check(before == await tab.evaluate(camera), 'the grid leaves the camera alone')
            await tab.click('#next'); await tab.wait_for_function(READY); check(await tab.evaluate("world.scene.children.filter(o => o.name === 'grid').length") == 1, 'a new interior keeps the grid, once')
            await tab.check('#walk'); await tab.keyboard.down('w'); await tab.wait_for_timeout(300); await tab.keyboard.up('w'); stood = await tab.evaluate("JSON.stringify(indoors.where())")
            await tab.select_option('#grid', 'square'); check(stood == await tab.evaluate("JSON.stringify(indoors.where())"), 'changing the grid while walking keeps your place')
            await tab.evaluate("document.activeElement.blur()"); await tab.keyboard.press('Escape'); await tab.select_option('#grid', ''); check(not await tab.evaluate("!!world.scene.getObjectByName('grid')"), 'the grid switches off')
            # Players: numbered starts, as many as the size has room for, without a rebuild or a camera move. Walking alone is always player 1.
            marks, menu = "world.scene.getObjectByName('players')?.children.length / 2 || 0", "document.getElementById('players').options.length - 1"; counts = []
            await tab.select_option('#size', 'large'); await tab.wait_for_function(READY, timeout=20000); before = await tab.evaluate(camera)
            for n in ('16', '5', '1', '0', '16'): await tab.select_option('#players', n); counts.append(await tab.evaluate(marks))
            check(counts == [16, 5, 1, 0, 16] and before == await tab.evaluate(camera), f'players: 16, 5, 1 and no starts shown {counts}, camera left alone'); counts = []
            for size in ('small', 'medium', 'large'): await tab.select_option('#size', size); await tab.wait_for_function(READY, timeout=20000); await tab.wait_for_timeout(100); counts += [await tab.evaluate(marks), await tab.evaluate(menu)]
            check(counts == [4, 4, 8, 8, 16, 16], f'small shows 4 players, medium 8, large 16, and the menu stops there {counts}')
            await tab.click('#next'); await tab.wait_for_function(READY, timeout=20000); await tab.check('#walk'); await tab.wait_for_timeout(300)
            check(await tab.evaluate("(() => { const w = indoors.where(), [x, y] = level.players[0]; return x === level.start.x && y === level.start.y && Math.hypot(w.x - x - .5, w.z - y - .5) < .3; })()") and await tab.evaluate(marks) == 16, 'one player starts as player 1, and a new interior keeps the markers')
            await tab.evaluate("document.activeElement.blur()"); await tab.keyboard.press('Escape'); await tab.select_option('#players', '0'); await tab.select_option('#size', 'small'); await tab.wait_for_function(READY, timeout=20000)
            # A new place chosen on the map, then a new light: Walk must not keep the old spot, which may be inside a wall there.
            await tab.goto(f'{URL}?seed=2&kind=dungeon&size=large&walk=1'); await tab.wait_for_function(READY, timeout=20000); await tab.wait_for_timeout(200)
            await tab.select_option('#view', 'map'); await tab.fill('#seed', '9'); await tab.dispatch_event('#seed', 'change'); await tab.select_option('#light', 'moonlight'); await tab.select_option('#view', '3d'); await tab.wait_for_function(READY, timeout=20000); await tab.wait_for_timeout(300)
            check(await tab.evaluate("(() => { const w = indoors.where(); return level.seed === 9 && Math.hypot(w.x - level.start.x - .5, w.z - level.start.y - .5) < .3; })()"), 'a new place picked on the map starts Walk at its way in, also after a change of light')
            await tab.goto(f'{URL}?kind=home&size=small&era=modern&seed=3'); await tab.wait_for_function(READY, timeout=20000)
            await tab.select_option('#view', 'tactical'); box = await tab.evaluate("(() => { const [x, y] = level.spawns.A[0], m = document.getElementById('map'); scrollTo(0, m.getBoundingClientRect().top + scrollY + y / level.height * m.clientHeight - 200); const r = m.getBoundingClientRect(); return [r.left + (x + .5) * r.width / level.width, r.top + (y + .5) * r.height / level.height]; })()")
            await tab.mouse.move(*box); check(await tab.evaluate("!!hover"), 'tactical hover shows line of sight')
            async with tab.expect_download() as got: await tab.click('#save')
            check((await got.value).suggested_filename.endswith('.json'), 'Export JSON downloads a file')
            single = json.loads((await (await got.value).path()).read_text())
            check('navigation' not in single and single['tileNames'][5] == 'DOOR', 'the single floor download keeps its original fields')
            await tab.goto(f'{URL}?kind=factory&size=medium&era=modern&seed=7&view=tactical&inspect=1')
            check(await tab.evaluate("""() => {
              const { x, y, z } = indoors.arrive(level);
              return indoors.R > 0 && !indoors.solid(level, Math.floor(x), Math.floor(z)) &&
                !indoors.blocked(level, x, z, y) && indoors.footing(level, x, z, y) === 0;
            }"""), 'browser collision helpers agree at arrival')
            guard = await tab.evaluate("indoors.navigation(level).spots.find(s => s.up && s.type === 'guard')")
            plan = tab.locator('#map')
            previous = await plan.screenshot()
            await tab.select_option('#goal', guard['id'])
            check((await tab.inner_text('#steps')).startswith(f"{guard['distance']} moves") and 'catwalk' in await tab.inner_text('#steps') and previous != await plan.screenshot(), 'Routes draws the path to a catwalk guard and reports its length')
            await tab.select_option('#stand', 'deck')
            await plan.click(position={'x': 6, 'y': 6})
            check('No route' in await tab.inner_text('#steps'), 'a click on a wall clears the route')
            await tab.uncheck('#inspect')
            check(not await tab.is_visible('#goal'), 'Routes switches off')
            await tab.goto(f'{URL}?kind=hotel&size=large&seed=door-12&level=1&surface=lava&view=map&inspect=1')
            async with tab.expect_download() as got: await tab.click('#game')
            game = json.loads((await (await got.value).path()).read_text())
            floor = await tab.evaluate('level')
            check(game['version'] == 1 and len(game['floors']) == floor['levels'] > 1 and
                  all(m['level'] == n and m['navigation']['areas'] and m['surface'] == 'lava' for n, m in enumerate(game['floors'])) and
                  all(game['floors'][1][k] == v for k, v in floor.items()), 'Export all floors includes the current floor, every other floor and navigation')
            await browser.close()

        async def quality():
            browser = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist'])
            outside = []
            async def local(route):
                if '127.0.0.1' in route.request.url or 'localhost' in route.request.url or route.request.url.startswith(('data:', 'blob:')): await route.continue_()
                else: outside.append(route.request.url); await route.abort()
            count = "(() => { let goods = 0; world.group.traverse(o => { if (o.isLOD) goods += o.levels[0].object.count; }); return { goods, drawn: world.renderer.info.render.triangles }; })()"
            async def opened(query, path='', **device):
                context = await browser.new_context(**device); await context.route('**/*', local); tab = await context.new_page(); await tab.goto(URL + path + query); return tab
            tab = await opened('?kind=shop&name=Hardware%20Store&era=modern&size=medium&seed=4'); await tab.wait_for_function(READY); seen = {}
            camera = "JSON.stringify([world.camera.position, world.camera.quaternion])"; before = await tab.evaluate(camera)
            for level in ('high', 'medium', 'low', 'high'):
                await tab.select_option('#quality', level); await tab.wait_for_function(READY); await tab.wait_for_timeout(200); now = await tab.evaluate(count)
                check(seen.setdefault(level, now) == now and 'failed' not in await tab.inner_text('#info'), f'{level} quality builds, and the same each time {now}')
            check(seen['high']['drawn'] > seen['medium']['drawn'] > seen['low']['drawn'] and seen['high']['goods'] == seen['medium']['goods'] > seen['low']['goods'], 'each quality step is lighter, and only low has fewer goods')
            check(before == await tab.evaluate(camera), 'changing quality leaves the camera alone')
            phone = await opened('?kind=shop&name=Hardware%20Store&era=modern&size=medium&seed=4', viewport={'width': 390, 'height': 780}, has_touch=True, is_mobile=True); await phone.wait_for_function(READY)
            check((await phone.evaluate(count))['goods'] == seen['low']['goods'], 'a phone gets low quality on Auto')
            await phone.check('#walk'); await phone.wait_for_selector('#stick'); hand = await phone.context.new_cdp_session(phone); box = await phone.locator('#stick').bounding_box(); x, y = box['x'] + 60, box['y'] + 60
            began = await phone.evaluate("indoors.where()"); await hand.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]}); await hand.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x, 'y': y - 50}]}); await phone.wait_for_timeout(700)
            await hand.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); await phone.wait_for_timeout(100); ended = await phone.evaluate("indoors.where()"); await phone.wait_for_timeout(200)
            check(abs(ended['x'] - began['x']) + abs(ended['z'] - began['z']) > 0.8 and ended == await phone.evaluate("indoors.where()"), 'on a phone the thumb stick walks, and letting go stops')
            await phone.screenshot(path=sys.argv[2]) if len(sys.argv) > 2 else None
            await hand.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': 200, 'y': 300}]}); await hand.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': 260, 'y': 300}]}); await hand.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
            check(abs((await phone.evaluate("indoors.where()"))['yaw'] - ended['yaw']) > 0.1, 'dragging on a phone looks around'); await phone.click('#leave'); check(await phone.is_visible('nav') and not await phone.is_checked('#walk'), 'Leave walk brings the controls back')
            library = await opened('?surface=lava', 'library.html'); await library.wait_for_function("!!window.world?.group || (typeof world !== 'undefined' && !!world?.group)")
            check(not outside, f'nothing is fetched from the internet {outside[:3]}')
            alone = await browser.new_page(); await alone.route('**/houses/**', lambda r: r.fulfill(status=404, body='')); await alone.goto(URL)
            check('houses' in await alone.inner_text('body') and 'git clone' in await alone.inner_text('body'), 'without the houses project, the page says what to do')
            await browser.close()

        # A second build shares the first one's unfinished material. A missing file can be retried.
        async def surfaces():
            browser, tab = await page()
            url = f'{URL}?kind=shop&era=modern&size=small&surface=lava&seed=door-12&walk=1'
            file = '**/library/embers/color.jpg'
            requested, release = asyncio.Event(), asyncio.Event()
            async def slow(route):
                requested.set()
                await release.wait()
                await route.continue_()
            await tab.route(file, slow)
            await tab.goto(url)
            await asyncio.wait_for(requested.wait(), 20)
            await tab.select_option('#light', 'torch')
            await tab.wait_for_timeout(500)
            check(await tab.evaluate("!world.group"), 'a later build waits for earlier library textures')
            release.set()
            await tab.wait_for_function(READY, timeout=20000)
            loaded = """() => {
              let ok = false;
              world.group?.traverse(o => { if (o.material?.name === 'embers' && o.material.map.image?.width) ok = true; });
              return ok && built === level;
            }"""
            check(await tab.evaluate(loaded), 'library material has its image before display')
            check(await tab.evaluate("level.seed === indoors.interior({kind:'shop', seed:'door-12'}).seed"), 'a link keeps a text seed')
            await tab.wait_for_timeout(400)
            frames = await tab.evaluate('world.renderer.info.render.frame')
            await tab.keyboard.down('Shift')
            await tab.wait_for_timeout(250)
            await tab.keyboard.up('Shift')
            check(frames == await tab.evaluate('world.renderer.info.render.frame'), 'Shift alone leaves Walk idle')
            await tab.focus('#seed')
            await tab.keyboard.press('End')
            await tab.keyboard.type('wasd')
            await tab.keyboard.press('Escape')
            check(await tab.input_value('#seed') == 'door-12wasd' and await tab.is_checked('#walk'), 'Walk leaves text editing keys alone')
            await tab.locator('#seed').blur()
            await tab.wait_for_function(READY)
            check(await tab.evaluate("level.seed === indoors.interior({kind:'shop', seed:'door-12wasd'}).seed"), 'an edited text seed rebuilds the map')
            await tab.unroute(file)
            found = len(problems)
            await tab.route(file, lambda r: r.fulfill(status=404, body=''))
            await tab.goto(url)
            await tab.wait_for_function("document.getElementById('info').textContent.includes('embers/color.jpg is missing')", timeout=20000)
            await tab.unroute(file)
            await tab.select_option('#light', 'torch')
            await tab.wait_for_function(READY, timeout=20000)
            problems[found:] = [x for x in problems[found:] if '404' not in x and 'embers/color.jpg is missing' not in x]
            check(await tab.evaluate(loaded), 'a failed library texture is fetched again')
            await browser.close()

        # Comic: the grid and a game's own objects show, behind walls too, and slow or failed drawings do not leave black rooms.
        async def comic():
            browser, tab = await page(); url = f'{URL}?kind=shop&name=Grocery&era=modern&size=small&seed=3&art=comic'
            await tab.goto(url); await tab.wait_for_function(READY, timeout=20000); still = tab.locator('#view3d'); await tab.wait_for_timeout(300); bare = await still.screenshot()
            await tab.select_option('#grid', 'square'); await tab.wait_for_timeout(300); check(bare != await still.screenshot(), 'comic shows the grid')
            await tab.select_option('#grid', ''); await tab.wait_for_timeout(300); check(bare == await still.screenshot(), 'comic without the grid is the same picture again')
            pink = """([x, y, z]) => { const { THREE, scene, camera, renderer } = world, box = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#ff00ff', toneMapped: false })); box.position.set(x, y, z); scene.add(box); renderer.render(scene, camera);
              const gl = renderer.getContext(), at = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4); gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, at); scene.remove(box); renderer.render(scene, camera);
              let n = 0; for (let i = 0; i < at.length; i += 4) n += at[i] > 240 && at[i + 1] < 15 && at[i + 2] > 240; return n; }"""
            seen, under = await tab.evaluate(pink, [5, 4, 5]), await tab.evaluate(pink, [5, -1, 5])
            check(seen > 100 and under == 0, f"comic shows a game's own objects, and the floor hides what is under it: {seen} and {under} pixels")
            await browser.close()
            dark = "(() => { const { renderer, scene, camera } = world; renderer.render(scene, camera); const gl = renderer.getContext(), at = new Uint8Array(4), v = new world.THREE.Vector3(level.start.x + .5, 0, level.start.y + .5).project(camera); gl.readPixels((v.x + 1) / 2 * gl.drawingBufferWidth, (v.y + 1) / 2 * gl.drawingBufferHeight, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, at); return at[0] + at[1] + at[2]; })()"
            browser, tab = await page(); held = asyncio.Event()
            async def slow(route): await held.wait(); await route.continue_()
            await tab.route('**/comic/*.jpg', slow); await tab.goto(url); await tab.wait_for_function("document.getElementById('light').options.length > 1"); await tab.wait_for_timeout(1500)
            await tab.select_option('#light', 'torch'); await tab.wait_for_timeout(1500); early = await tab.evaluate("!!world?.group"); held.set(); await tab.wait_for_function(READY, timeout=20000)
            check(not early and await tab.evaluate(dark) > 90, 'a change while comic drawings load waits for them')
            await browser.close()
            browser, tab = await page(); found = len(problems); await tab.route('**/comic/*.jpg', lambda r: r.fulfill(status=404, body='')); await tab.goto(url); await tab.wait_for_function("document.getElementById('info').textContent.includes('missing')", timeout=20000)
            await tab.unroute('**/comic/*.jpg'); await tab.select_option('#light', 'torch'); await tab.wait_for_function(READY, timeout=20000); problems[found:] = [x for x in problems[found:] if '404' not in x and 'jpg is missing' not in x] # the page says so, as it should
            check(await tab.evaluate(dark) > 90, 'comic drawings that failed are fetched again')
            await browser.close()

        # Noir: every art and view in its own inks and no others, from where you stand, and gone without a trace when switched off.
        async def noir():
            browser, tab = await page(); red, extra = '220,20,60', {'steel': '106,118,133', 'neon': '0,216,235', 'pulp': '232,172,31', 'custom': '171,205,239'}
            inks = "(() => { const r = world.renderer, c = document.createElement('canvas').getContext('2d'), s = new Set(); r.render(world.scene, world.camera); c.canvas.width = r.domElement.width; c.canvas.height = r.domElement.height; c.drawImage(r.domElement, 0, 0); const d = c.getImageData(0, 0, c.canvas.width, c.canvas.height).data; for (let i = 0; i < d.length; i += 4) s.add([d[i], d[i + 1], d[i + 2]].join()); return [...s]; })()"
            state = "JSON.stringify([level.tiles, level.props, level.players, indoors.where(), world.camera.position, world.camera.quaternion])"
            await tab.goto(f'{URL}?kind=restaurant&era=fifties&size=small&seed=7&walk=1'); await tab.wait_for_function(READY, timeout=20000); still = tab.locator('#view3d')
            for art in ('realistic', 'comic', 'cel', 'toon'):
                await tab.select_option('#art', art); await tab.wait_for_function(READY, timeout=20000); await tab.wait_for_timeout(300); bare, was = await tab.evaluate("(() => { world.renderer.render(world.scene, world.camera); return world.renderer.domElement.toDataURL(); })()"), await tab.evaluate(state)
                await tab.select_option('#overlay', 'noir'); await tab.wait_for_function("document.getElementById('noirBox').hidden === false"); await tab.wait_for_timeout(400); seen = set(await tab.evaluate(inks))
                check(seen == {'0,0,0', '255,255,255', red} and was == await tab.evaluate(state), f'noir over {art}: black, white and crimson only, from where you stand {sorted(seen)[:5]}')
                await tab.select_option('#overlay', 'off'); await tab.wait_for_timeout(300)
                check(bare == await tab.evaluate("(() => { world.renderer.render(world.scene, world.camera); return world.renderer.domElement.toDataURL(); })()"), f'noir off again brings back exactly the same {art} picture')
            await tab.select_option('#art', 'realistic'); await tab.select_option('#overlay', 'noir'); await tab.wait_for_function(READY); looks = set()
            for palette, ink in extra.items():
                await tab.select_option('#palette', palette)
                if palette == 'custom': await tab.fill('#accent', '#abcdef')
                await tab.wait_for_timeout(200); seen = set(await tab.evaluate(inks)); check(seen <= {'0,0,0', '255,255,255', red, ink} and len(seen) > 2, f'noir {palette}: no stray colours {sorted(seen)[:6]}')
            await tab.select_option('#palette', 'classic')
            for box in ('#halftone', '#grain', '#halftone'): looks.add(await still.screenshot()); await tab.click(box); await tab.wait_for_timeout(200)
            looks.add(await still.screenshot()); check(len(looks) == 4, f'halftone and grain each change the print: {len(looks)} of 4 pictures')
            await tab.wait_for_timeout(300); drawn = await tab.evaluate("world.renderer.info.render.frame"); await tab.wait_for_timeout(500); check(drawn == await tab.evaluate("world.renderer.info.render.frame"), 'a still view in noir draws nothing')
            await tab.select_option('#players', '4'); await tab.evaluate("document.activeElement.blur()"); await tab.keyboard.press('Escape'); await tab.wait_for_timeout(400); colour = "[1, 3, 5].map(i => parseInt(indoors.COLOURS[1].slice(i, i + 2), 16)).join()"
            check(await tab.evaluate(colour) in await tab.evaluate(inks), 'player starts keep their colours in noir'); await tab.select_option('#players', '0')
            await tab.click('#next'); await tab.wait_for_function(READY, timeout=20000); await tab.wait_for_timeout(200); check(set(await tab.evaluate(inks)) <= {'0,0,0', '255,255,255', red}, 'a new interior stays in noir')
            # The flat maps, before the labels go on.
            flat = "(() => { const d = printed.data, s = new Set(); for (let i = 0; i < d.length; i += 4) s.add([d[i], d[i + 1], d[i + 2]].join()); return [...s]; })()"
            await tab.goto(f'{URL}?kind=sewer&era=victorian&size=small&seed=7&view=map&overlay=noir&palette=neon'); check(set(await tab.evaluate(flat)) == {'0,0,0', '255,255,255', red, extra['neon']}, 'a link opens the flat map in neon noir')
            await tab.select_option('#view', 'tactical'); before = await tab.evaluate("document.getElementById('map').toDataURL()"); await tab.evaluate("scrollTo(0, 9999)"); box = await tab.locator('#map').bounding_box(); spot = await tab.evaluate("[(level.spawns.A[0][0] + .5) / level.width, (level.spawns.A[0][1] + .5) / level.height]")
            await tab.mouse.move(box['x'] + spot[0] * box['width'], box['y'] + spot[1] * box['height']); check(await tab.evaluate("!!hover") and before != await tab.evaluate("document.getElementById('map').toDataURL()"), 'line of sight shows over the printed map')
            await tab.mouse.move(1, 1); await tab.select_option('#overlay', 'off'); await tab.select_option('#view', 'map'); plain = await tab.evaluate("document.getElementById('map').toDataURL()"); await tab.goto(f'{URL}?kind=sewer&era=victorian&size=small&seed=7&view=map'); check(plain == await tab.evaluate("document.getElementById('map').toDataURL()"), 'the flat map without noir is as it was')
            await tab.route('**/houses/noir.js', lambda r: r.fulfill(status=404, body='')); found = len(problems); await tab.goto(f'{URL}?kind=home&size=small&seed=3&overlay=noir'); await tab.wait_for_function(READY, timeout=20000)
            problems[found:] = [x for x in problems[found:] if '404' not in x]; check(len(problems) == found, 'a noir link still opens the place when the town copy is from before noir')
            await browser.close()

        jobs = [controls(), quality(), surfaces(), comic(), noir(), factory(), climb('small', 'victorian', 3, 'Ironworks'), climb('medium', 'modern', 5, 'Assembly'), climb('large', 'seventies', 2, 'Foundry'), climb('large', 'future', 7, 'Workshop'), cross('factory', 'large', 'nineties', 4), stairs('dungeon', 'small', 'castle', 11), stairs('cave', 'medium', 'west', 3), stairs('office', 'large', 'nineties', 3), stairs('hotel', 'large', 'victorian', 3), stairs('home', 'large', 'medieval', 11), stairs('library', 'large', 'victorian', 4), stairs('lab', 'large', 'future', 4),
                cross('shop', 'small', 'west', 4), cross('shop', 'medium', 'modern', 4, 'Gun Range'), cross('shop', 'large', 'modern', 4, 'Hardware Store'), cross('shop', 'large', 'modern', 4, 'Clothing Store'), cross('shop', 'small', 'comicmedieval', 4, 'Tailor'), cross('office', 'medium', 'comicfuture', 4), cross('home', 'medium', 'cel', 4), cross('shop', 'medium', 'toon', 4, 'Clothing Store'), cross('shop', 'medium', 'comic', 4, 'Record Store'), cross('restaurant', 'large', 'fifties', 2), cross('prison', 'large', 'modern', 4), cross('library', 'small', 'japan', 2), cross('lab', 'small', 'medieval', 1), cross('sewer', 'medium', 'modern', 3), explore('dungeon', 'large', 'medieval', 6)]
        for r in await asyncio.gather(*map(taking_turns, jobs), return_exceptions=True):
            if isinstance(r, Exception): problems.append(f'{type(r).__name__}: {str(r)[:300]}')
        for place in (('dungeon', 'large', 'castle', 3, 'hex'), ('office', 'large', 'modern', 3), ('library', 'large', 'modern', 7), ('lab', 'large', 'medieval', 2), ('cave', 'large', 'west', 3), ('shop', 'large', 'modern', 3, '', '', 'Clothing Store'), ('shop', 'large', 'nineties', 3, '', '', 'Grocery'), ('office', 'large', 'modern', 3, '', 'comic'), ('lab', 'large', 'medieval', 2, '', 'comic'), ('office', 'large', 'modern', 3, '', 'cel'), ('lab', 'large', 'medieval', 2, '', 'toon'), ('office', 'large', 'modern', 3, '', '', '', 'noir'), ('lab', 'large', 'medieval', 2, '', 'comic', '', 'noir'), ('factory', 'large', 'modern', 2), ('factory', 'large', 'victorian', 2, 'square'), ('factory', 'large', 'modern', 2, '', 'comic')): await smooth(*place)
    print('\n'.join('ok    ' + d for d in done)); print('\n'.join('FAIL  ' + x for x in problems))
    sys.exit(bool(problems))

asyncio.run(asyncio.wait_for(main(), 240))
