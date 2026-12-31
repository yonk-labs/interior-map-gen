"""Exercise file import, game rules, 2D scene exports and viewer cleanup in Chromium."""
import json
import sys
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8091/'
with sync_playwright() as p:
    browser = p.chromium.launch(args=['--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist'])
    tab = browser.new_page()
    tab.set_default_timeout(15000)
    errors = []
    tab.on('pageerror', lambda e: (errors.append(str(e)), print(e)))

    def save(button):
        with tab.expect_download() as download:
            tab.click('#' + button)
        return download.value.path().read_bytes()

    def load(data):
        tab.set_input_files('#load', dict(name='place.json', mimeType='application/json', buffer=json.dumps(data).encode()))

    tab.goto(url + '?kind=dungeon&size=small&era=modern&seed=7&view=map&tools=1&inspect=1')
    for name, value in dict(floors=3, rooms=5, enemies=9, locks=2, traps=4).items():
        tab.fill('#' + name, str(value))
    tab.check('#secret')
    tab.click('#apply')
    print(tab.inner_text('#message'))
    game = json.loads(save('game'))
    assert len(game['floors']) == 3
    for m in game['floors']:
        assert sum(not r.get('wild') for r in m['rooms']) == 5 and any(r.get('secret') for r in m['rooms'])
        assert sum(s['type'] == 'enemy' for s in m['spots']) == 9
        assert sum(e['type'] == 'trap' for e in m['events']) == 4
    # Restyling a place should not create a fresh, unused set of events.
    tab.evaluate('''() => {
      const key = level.events.find(e => e.type === 'key');
      indoors.interact(level, [key.x, key.y]);
    }''')
    tab.select_option('#surface', 'lava')
    assert tab.evaluate("level.events.filter(e=>e.type==='lock').every(e=>e.used) && level.surface==='lava'")
    m = game['floors'][0]
    m['name'] = 'Test <vault>'
    m['navigation']['doors'] = []
    load(game)
    tab.wait_for_function("level.name === 'Test <vault>'")
    assert tab.evaluate("!!level.navigation.doors.length && !document.querySelector('#info vault')")
    assert json.loads(save('game'))['floors'][0]['name'] == m['name']
    load({'format': 'indoors', 'version': 99, 'floors': []})
    tab.wait_for_function("$('message').textContent.includes('Import failed')")
    assert tab.evaluate("level.name === 'Test <vault>'")
    tab.select_option('#floor', '1')
    single = json.loads(save('save'))
    assert 'navigation' not in single
    load(single)
    tab.wait_for_function("!!imported.single")
    assert tab.is_disabled('#game') and tab.evaluate('level.level') == 1
    tab.select_option('#quality', 'low')
    tab.select_option('#view', '3d')
    tab.wait_for_function("built === level && !!world.group")
    tab.check('#walk')
    tab.wait_for_function('!!indoors.where()')
    tab.uncheck('#walk')
    tab.select_option('#view', 'map')
    tab.click('#resume')
    tab.click('#reset')
    tab.select_option('#kind', 'hotel')
    tab.select_option('#size', 'large')
    tab.select_option('#entrance', 'E')
    tab.click('#apply')
    assert tab.evaluate("level.exits.find(e=>e.to==='out').x===level.width-1")
    tab.select_option('#destination', '1')
    tab.select_option('#goal', index=1)
    assert 'moves total' in tab.inner_text('#steps')
    print('Import, invalid file recovery, design, cross-floor routes OK')
    files = ZipFile(BytesIO(save('engine')))
    assert files.testzip() is None
    data = json.loads(files.read('interior.tmj'))
    assert data['layers'][0]['image'] == 'plan.png' and data['layers'][1]['objects']
    assert b'CollisionPolygon2D' in files.read('interior.tscn')
    vtt = json.loads(save('vtt'))
    assert vtt['image'].startswith('iVBOR') and vtt['portals'] and vtt['line_of_sight'] and vtt['lights']
    if len(sys.argv) > 2:
        for name in ['interior.tscn', 'interior.tmj', 'plan.png', 'floor.json']:
            Path(sys.argv[2], name).write_bytes(files.read(name))
    print('ZIP, Tiled objects and Universal VTT OK')
    tab.goto(url + '?kind=home&size=small&era=modern&view=map')
    result = tab.evaluate("""async () => {
      const el = $('view3d'); el.hidden = false;
      world = await (loading ||= setup(el));
      const render = world.renderer.render, host = new world.THREE.Group();
      world.scene.add(host); world.group = host;
      const before = world.scene.fog.far;
      await indoors.show(el, level, {art:'comic', quality:'low'});
      indoors.walk(level, true, el, undefined, {leave(){},floor(){}});
      indoors.grid(level, 'square'); indoors.players(level, 1);
      indoors.dispose(); indoors.dispose();
      const clean = world.renderer.render === render && world.group === host && host.parent === world.scene &&
        world.scene.fog.far === before && !world.scene.getObjectByName('grid') && !world.scene.getObjectByName('players') &&
        !document.querySelector('#stick') && !indoors.where();
      const old = indoors.show(el, level, {art:'toon'});
      indoors.dispose(); await old;
      if (world.group !== host) return false;
      await indoors.show(el, level, {quality:'low'});
      return clean && world.group !== host;
    }""")
    assert result and not errors, errors
    print('Renderer teardown, cancellation and reuse OK')
    # Start in reach of real generated events, then use live movement/search keys.
    tab.goto(url + '?kind=dungeon&size=small&era=modern&seed=7&view=map')
    tested = tab.evaluate("""async () => {
      const el = $('view3d'); el.hidden = false;
      const m = indoors.design({kind:'dungeon', size:'small', era:'modern', seed:7, secret:true, locks:2, traps:4});
      await indoors.show(el, m, {quality:'low'});
      const results = [], wait = () => new Promise(done => requestAnimationFrame(done));
      for (const type of ['key','trap','secret']) {
        const e = m.events.find(e => e.type === type);
        const [x,y] = type === 'secret' ? indoors.path({...m,events:[]}, m.players[0], [e.x,e.y]).at(-2) : [e.x,e.y];
        indoors.stopWalk();
        indoors.walk({...m,start:{x,y,turn:0}}, true, el, undefined, {event:e=>results.push(e.type),leave(){},floor(){}});
        const key = type === 'secret' ? 'e' : 'ArrowLeft';
        dispatchEvent(new KeyboardEvent('keydown',{key}));
        await wait(); await wait();
        dispatchEvent(new KeyboardEvent('keyup',{key}));
        await wait();
      }
      indoors.dispose();
      return results;
    }""")
    assert tested == ['key', 'trap', 'secret'], tested
    print('Walk key, trap and secret search OK')
    assert not errors, errors
    browser.close()
