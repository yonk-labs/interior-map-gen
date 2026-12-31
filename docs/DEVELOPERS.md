# Developer guide

How to use the generator in a game, and how to change it. For the page itself, see the [guidebook](GUIDE.md).

**On this page:** [Make a level](#make-a-level) · [Use what is in it](#use-what-is-in-it) · [Routes and interactions](#routes-and-interactions) · [Authoring](#authoring-and-game-state) · [Xcart handoff](XCART-INTEGRATION.md) · [Collision](#collision-and-outside-exits) · [Show it in 3D](#show-it-in-3d) · [All the calls](#all-the-calls) · [Catwalks](#catwalks) · [Noir](#noir) · [Add your own models](#add-your-own-models) · [Seeds and updates](#seeds-and-updates) · [Ship it offline](#ship-it-offline) · [Files](#files) · [How it works](#how-it-works) · [Tests](#tests) · [Publishing](#publishing) · [Add things](#add-things) · [Licences](#licences)

It is plain HTML and JavaScript with no build step. It draws with the town's own 3D code, textures and three.js: `public/houses` and `public/textures` are links into `../houses`, a copy of the [town generator](https://github.com/Yonk-labs/exterior-map-gen).

## Make a level

```js
const map = indoors.interior({ kind: 'shop', name: 'Smithy', era: 'medieval', size: 'small', seed: 'door-12', level: 0, art: 'comic' });
```

| Option | Values | If left out |
|---|---|---|
| `kind` | `shop restaurant home hotel office library lab prison dungeon sewer cave military factory` | The seed picks, or `name` decides |
| `name` | A type, such as `Smithy`. [All of them](GUIDE.md#eras-and-types) | The seed picks |
| `era` | `medieval castle japan west victorian fifties mainstreet seventies nineties modern future`, or a [town era](GUIDE.md#art-styles) such as `cel` | The seed picks |
| `size` | `small medium large` | The seed picks. An American West jail is always small |
| `seed` | A number, or any text such as a door's id | Always the same one. For a surprise, pass your own random number |
| `level` | Floor, from 0 | 0 |
| `art` | `realistic comic cel toon` | Comic for Main Street, Realistic elsewhere |

- `art` only says how to draw the level. The layout stays the same.
- An unknown kind, era or size is reported in the console and picked by the seed instead. An unknown `name` only labels the level.
- A large dungeon takes just under a second to build, so allow for a short fade.
- It also runs in Node: `require('./public/interior.js').interior({ ... })`.

## Use what is in it

Use `indoors.interior({ kind: 'military', name: 'Command HQ', size: 'medium', seed: 7 })` for a modern military interior. A [facility name](GUIDE.md#military) alone also selects the correct kind and era. Omitting the name with `kind: 'military'` lets the seed choose a facility. All four use the Modern era and support every art style. The silo and screens are scenery.

A factory has catwalks above its floor, in `map.deck`. See [Catwalks](#catwalks).

For Main Street, pass the exterior's exact landmark name. For example, `indoors.interior({ era: 'mainstreet', name: 'Bijou Theater', seed: 1957, size: 'small' })` selects a shop with a lobby and auditorium. All 30 town sign names work. Most use an existing layout for their trade. The level keeps `era: 'mainstreet'` and defaults to `art: 'comic'`. Keep the town's `shopart.js` and the interior's `comic/` folder in offline builds.

Main Street starts without people, like every other era. Games can pass `{ keepers: true }` to `indoors.show` to preview a clerk at the first Main Street service desk. The clerk is scenery and leaves collision and the exported keeper spot unchanged.

A level is plain data, described in [Level format](MAP-FORMAT.md). The parts a game needs most:

```js
map.players.slice(0, 4);                          // start squares for four players; player 1 is always first
map.spots.filter(s => s.type === 'enemy');        // where enemies stand
map.exits.find(e => e.to === 'out').stand;        // just inside the way in
map.exits.filter(e => e.to !== 'out');            // stairs: where they are, which floor they lead to, and where to stand

// Taking the stairs from floor 0 to floor 1:
const up = indoors.interior({ ...place, level: 1 });
const arrive = up.exits.find(e => e.to === 0).stand;
```

## Routes and interactions

In a browser load `navigation.js` after `interior.js` to use these calls. In Node, `require('./public/interior.js')` includes them. Games that only call `interior()` pay no cost for finding routes or building the graph.

```js
const place = { kind: 'factory', size: 'medium', era: 'modern', seed: 7 };
const factory = indoors.interior(place);
const nav = indoors.navigation(factory);
const guard = nav.spots.find(s => s.up && s.type === 'guard');
const route = indoors.path(factory, factory.players[0], guard.target);
console.log(route.length - 1, guard.id);  // 59 moves, including the climb
```

Pass integer square coordinates as `[x, y]` or `[x, y, true]` on the catwalk. The shortest path includes both endpoints. Each step moves one square up, down, left or right, or crosses a steel stair lane in one move. This works the same way with a hex grid on screen. An invalid, blocked or unreachable endpoint returns `null`. A route can end at an exit. To continue on the next floor, start a new route at its matching `stand`. In Walk the outside door is solid, so approach it using its `stand`.

To model locked doors, moving obstacles or occupied squares, pass a predicate. It applies to the start and destination too. The generated map and navigation data stay unchanged.

```js
const locked = new Set(nav.doors.filter(d => d.kind === 'plain').map(d => [d.x, d.y].join()));
const detour = indoors.path(factory, factory.players[0], guard.target, {
  blocked: (x, y, up) => !up && locked.has([x, y].join())
});
```

Use `nav.areas` to follow room connections through passages and doors. To approach a piece of furniture from a different start or with obstacles, check its `approaches` with `path` and choose the shortest available route. The default distances and spot targets use player 1 with open doors. The [navigation format](MAP-FORMAT.md#navigation-and-all-floor-exports) describes IDs, references and missing targets.

Call `indoors.bundle(place)` with the same generator options you originally supplied to get all floors in one JSON-ready object. This regenerates each floor synchronously and ignores `level`. Keep random choices unspecified so the seed makes the same decisions. Allow extra time and space for large underground places. Each `floors[i]` works as a normal map and includes `navigation`.

## Authoring and game state

```js
const ask = { kind: 'dungeon', era: 'modern', size: 'small', seed: 7,
  rooms: 5, floors: 3, locks: 2, traps: 4, enemies: 9, secret: true };
const game = indoors.bundle(ask);
const floor = game.floors[0];
const key = floor.events.find(e => e.type === 'key');
const steps = indoors.path(floor, floor.players[0], [key.x, key.y]);
// On actual arrival at the key
const event = indoors.interact(floor, steps.at(-1));
const trip = indoors.journey(game, [0, ...floor.players[0]], [1, ...game.floors[1].players[0]]);
const loaded = indoors.readGame(JSON.stringify(game));
```

Use `design(ask)` to request just one authored floor and `bundle(ask)` for all of them. `interior` remains the base layout generator. It accepts the room and floor counts. Use `design` for rotation and encounters. For a building, set `entrance` to `S`, `W`, `N` or `E` on every floor. This rotates the original south-facing layout. Dungeon, cave and sewer entrances use stairs.

Dungeon settings are optional. Counts apply to every floor. A dungeon has 1–5 floors and can request 5–7 built rooms on small, 5–12 on medium or 5–22 on large. Caverns are additional. Set `enemies` to 0–100 to replace ordinary enemy placements. Bosses stay. `traps` accepts 0–100, `locks` accepts 0–12 and `secret: true` conceals a room. Requests that cannot fit, including more locks than available doors, throw. All placed locks on one floor share a key reachable with the gates shut. Concealed thresholds stay optional for travel to other floors.

`journey(game, from, to, { blocked })` uses tuples beginning with the floor number, then x, y and optional true for the deck. The optional blocker receives `(x, y, up, level)`. Each exit-to-stand transition costs one move. This follows the generator's linear floor connections. Missing floors, invalid endpoints and blocked trips return null. Both route calls respect the current gates. They never collect keys during a search.

`closed(map, x, y)` tests ground gates. Use `interact(map, cell)` when a character enters a square. Call `interact(map, cell, true)` on a deliberate search beside a secret door. Each returns the changed event or null. Walk handles these automatically and calls `event(record)` on the host callbacks. Save the changed floor after the event. The map's optional navigation snapshot is refreshed. A separately retained snapshot must be recomputed by its owner.

In the browser, add `files.js` after `looks.js` and `navigation.js` for `readGame`. Node exposes it with the generator. An invalid file throws. Store the result separately before replacing active game state. See [file contracts](MAP-FORMAT.md#import-and-event-state). The page uses `export.js` for optional scene and tabletop downloads.

### Leaving a viewer

Call `indoors.dispose()` before handing the shared scene back to its host, including when canceling a pending build. It removes Walk listeners and touch controls, restores the saved scene group, background, fog, light settings, camera and render function, and releases indoor geometry, textures, grid, badges and drawing targets. The town's renderer, shared materials and model cache remain available. A later `show` can reuse that viewer. Use the same renderer container. This does not destroy the town's WebGL context or create an independent second viewer.

## Collision and outside exits

The browser's `walk.js` adds the same collision functions to `indoors` as Node's `require('./public/walk.js')`. Use `solid(map, x, y)` for an integer ground square. For continuous movement use `arrive(map, from)` for the starting pose, then `blocked(map, x, z, y)` for clearance at the walker's radius `R`, and `footing(map, x, z, y)` for the new foot height or `null`. In these last two calls `z` runs down the map and `y` is height.

An embedded game can pass an optional `out(exit)` alongside `floor(to)` and `leave()`. While in Walk, stand beside the outside exit at ground height and press **E** or call `indoors.useExit()` from your own button. It returns true if it invoked the callback. The host handles the scene change. The standalone viewer has no outside scene and leaves this callback unset. Supply the complete callback object when replacing handlers on the same viewer. Omitting it keeps the current handlers.

## Show it in 3D

A whole page, with walking and working stairs. Put it in `public/`, next to `index.html`:

```html
<div id="view" style="position: relative; height: 95vh"></div>
<script type="importmap">{"imports": {"three": "./houses/vendor/three/three.module.min.js", "three/addons/": "./houses/vendor/three/addons/"}}</script>
<script src="houses/town.js"></script>
<script src="houses/templates.js"></script>
<script src="houses/scenery.js"></script>
<script src="houses/civic.js"></script>
<script src="houses/shopart.js"></script>
<script src="houses/view3d.js"></script>
<script src="interior.js"></script>
<script src="navigation.js"></script>
<script src="looks.js"></script>
<script src="files.js"></script>
<script src="grid.js"></script>
<script src="pieces.js"></script>
<script src="view.js"></script>
<script src="walk.js"></script>
<script>
  const view = document.getElementById('view'), place = { kind: 'dungeon', era: 'castle', size: 'small', seed: 42 };
  let here = 0;
  async function enter(floor, from) {
    const map = indoors.interior({ ...place, level: floor });
    await indoors.show(view, map, { quality: 'medium' });
    indoors.walk(map, true, view, from, { floor: next => enter(next, here), leave: () => console.log('back to town') });
    here = floor;
  }
  enter(0);
</script>
```

For touch, copy the `#stick`, `#leave` and `touchwalk` styles from `public/index.html`.

## All the calls

| Call | What it does |
|---|---|
| `indoors.interior(options)` | Makes a level |
| `indoors.design(options)` | Generates an authored floor with optional rotation and events |
| `indoors.readGame(jsonOrObject)` | Validates and loads a floor or bundle, rebuilding navigation |
| `indoors.journey(game, from, to, options)` | Routes across floors with level-prefixed coordinates |
| `indoors.closed(map, x, y)` | Checks a ground gate |
| `indoors.interact(map, cell, search)` | Applies a pickup, pressure plate or explicit search |
| `indoors.dispose()` | Removes the indoor viewer and restores the host scene |
| `indoors.path(map, from, to, { blocked })` | Finds a shortest four-way route. The options object is optional |
| `indoors.navigation(map)` | Returns the area graph, doors, exits, stairs, props and encounter targets |
| `indoors.bundle(options)` | Generates every floor and its navigation data |
| `indoors.doorFrame(map, x, y)` | Gives the kind and axis of a door tile |
| `indoors.useExit()` | Tries the host's outside exit action in Walk |
| `indoors.show(element, map, options)` | Builds the 3D view. Wait for it with `await`. `options.quality` is `high`, `medium` or `low`. `options.art` overrides the level's own. Set `map.surface` and `map.light` first to dress it differently |
| `indoors.noir(style)` | Prints the 3D view in noir, or stops with `null`. Works before or after `show` and never rebuilds the level. See [Noir](#noir) |
| `indoors.walk(map, on, element, from, { floor, leave, out, event })` | Starts or stops walking. Call it after every `show`. `from` is the floor you came from. The latest supplied callbacks apply. The same place in a new look keeps the walker where they stand |
| `indoors.where()` | Where the walker is: `{ x, y, z, yaw }` in squares. `y` is the height of their feet: 0 on the floor |
| `indoors.sees(map, a, b)` | Whether two people see each other. Each is `[x, y]`, or `[x, y, true]` on the catwalks. Uses the square containing each point. Returns false for off-map points or a missing deck |
| `indoors.players(map, n)` | Shows the first `n` numbered starts in 3D; 0 hides them. Call it after `show` |
| `indoors.COLOURS` | The 16 player colours |
| `indoors.grid(map, shape)` | Shows a `'square'` or `'hex'` grid in 3D; `''` hides it. Call it after `show` |
| `indoors.cells(map, shape)` | Every cell, as `{ col, row, x, y }` |
| `indoors.cellAt(map, shape, x, y)` | The cell at a point |
| `indoors.label(col, row)` | Its name, such as `12,07` |
| `indoors.pointed(event, element, map)` | Where the mouse points on the floor of the 3D view, as `[x, y]` in squares. With `map`, a third value is `true` on a catwalk |

The lists behind the menus: `indoors.KINDS`, `ERAS`, `SIZES`, `ARTS`, `NAMES` (types by place and era), `PIECES` (furniture, as `[width, depth, class]` in squares), `looks.SURFACES` and `looks.LAMPS`.

In Node, `interior.js` gives you `interior`, `sees`, `doorFrame`, `path`, `navigation`, `bundle` and the lists.

## Catwalks

A factory is one level with a second layer. `map.tiles` is a complete ground floor on its own, so a game that ignores `map.deck` still works: the stairs are then low cover.

```js
const map = indoors.interior({ kind: 'factory', name: 'Foundry', era: 'victorian', size: 'medium', seed: 3 });
const { deck } = map;                                         // only a factory has one
WALKABLE.has(deck.tiles[y][x]);                               // can someone stand up there?
deck.stairs[0].foot; deck.stairs[0].head;                     // the squares to step from and to, if your game moves by squares
[...map.spots, ...deck.spots.map(s => ({ ...s, up: true }))]; // people and loot on both layers
indoors.sees(map, [4, 9, true], [12, 15]);                    // from the catwalk down to the floor
```

- Put a figure on the catwalks at `y = deck.height` in the 3D scene.
- `indoors.walk` climbs, stops at the rails and passes underneath by itself.
- Between the layers, walls, doors, tall furniture and the deck's own floor block the view in `sees`. From the middle of a catwalk you do not see what is right below you.
- All the fields are in [Level format](MAP-FORMAT.md#catwalks).

## Noir

`style` comes from the town's `noir.options(palette, custom, halftone, grain)`. Load `houses/noir.js` for it, next to the town's other scripts.

```js
await indoors.noir(noir.options('steel', null, true, false)); // classic, steel, neon, pulp, or 'custom' with a colour such as '#9a70ff'
await indoors.noir(null);                                      // off
```

It is a setting of the view, not of the level: it stays on when you show another one. The town's own `world.noir` is for the town's page and does not work here.

## Add your own models

The 3D scene is an ordinary three.js scene, called `world.scene`. One unit is one square: `x` runs across the map, `z` down it, and the floor is at `y = 0`.

```js
await indoors.show(view, map, { quality: 'high' });
const { THREE, scene } = world;
for (const { x, y } of map.spots.filter(s => s.type === 'customer')) {
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, 0.9), new THREE.MeshStandardMaterial({ color: '#4477cc' }));
  body.position.set(x + 0.5, 0.7, y + 0.5); // the middle of the square
  scene.add(body);
}
world.draw(); // a still view is only drawn when something asks for it
```

- Your models stay in the scene when a new level is shown. Remove the old ones yourself.
- Lamp light is stored in the room, so your models get an even light instead of each lamp's.
- In comic, cartoon and toon your models are drawn as they are, with no ink lines or shadow. Walls and furniture still hide them.
- In noir your models are printed with the room. Only objects named `grid` or `players` keep their colours.

## Seeds and updates

The same request always gives the same level, until the generator itself changes.

| You chose | After an update |
|---|---|
| Place, type, era and size | Walls, rooms and spots are kept. A piece of furniture can become another make of the same size, such as a couch for a sofa |
| Some of them, the rest left to the seed | The seed can pick something else, because the lists have grown |

The December 31 marker corrections are an exception. Regenerating a saved seed can move misplaced bed, loot, guard and encounter spots. The generator reserves the old marker positions while choosing player starts so those corrections can keep existing starts.

For a level that must never change, keep the exported JSON instead of the seed.

## Ship it offline

The links have to become real files:

```sh
cp -rL public my-game
rm -r my-game/houses/index.html my-game/houses/models my-game/houses/textures   # the town's own page, vehicles and second set of textures
```

The copy is about 46 MB and loads nothing from the internet. To make it smaller, delete what your levels never use:

- folders in `library/`, the largest part at 25 MB. Each is one surface.
- `comic/`, `cel/` or `toon/`, 2 to 3 MB each, if you never use that style.

## Files

| File | Role |
|---|---|
| `public/interior.js` | The generator: names, sizes, layouts, furniture placing, player starts. Browser and Node |
| `public/looks.js` | What each era, surface and light looks like |
| `public/pieces.js` | Draws every piece of furniture, and what stands on the shelves |
| `public/view.js` | 3D scene, lamp light, quality levels |
| `public/comic.js` | The three drawn styles: how each shades, and how it draws its lines. Also the noir print. Loaded only when one of them is asked for |
| `public/comic/`, `cel/`, `toon/` | Each style's 22 painted tiles, and a list such as `cel.json`, which says which tile and colour each surface gets |
| `public/navigation.js` | Pathfinding, room and door connections, interaction squares and all-floor exports |
| `public/files.js` | JSON validation and import |
| `public/export.js` | Browser downloads for Godot, Tiled and Universal VTT |
| `public/walk.js` | Walking, collision, touch |
| `public/grid.js` | Square and hex coordinates, and the numbered player starts |
| `public/index.html`, `library.html` | The generator page and the surface library |
| `public/library/` | 63 surfaces and `library.json`, which lists them |
| `public/models/` | Furniture models (`low/` has the simple ones) and `goods.json`, the things on shelves and walls |
| `art-src/` | What the weapons and painted tiles were made from, with the words used |
| `tools/` | Scripts that make the models, surfaces and tiles, and the play-test |

## How it works

**Building a level**

1. The seed fills in whatever was not asked for.
2. The place's layout in `LAYOUTS` draws walls, rooms, doors and stairs, then furnishes each room.
3. The result is checked: everything reachable, no blocked doors, no empty rooms. If it fails, the next attempt uses new dice.
4. Some furniture is swapped for another make of the same size, such as a sofa for a couch or desks for cubicles.
5. The player starts are spread out by walking distance. Bed and chest markers then move onto their props and overlapping encounters spread out to free squares.

Every choice uses seeded dice, so adding or reordering one changes what old seeds give. Steps 4 and 5 come last and cannot move a wall.

**Drawing it in 3D**

- Walls and furniture are merged into one mesh per material per 24-square block, so what is behind you is skipped.
- Goods on shelves are instanced, in 6-square blocks (12 on low quality). Blocks further away switch to simpler shapes.
- Lamp light is worked out once per level and stored in the geometry. Walls block it, and any number of lamps costs the same.

**The drawn styles**

- Comic, cartoon and toon swap every photographed surface for one of 22 painted tiles, tinted to match.
- The room is drawn into two pictures at once, one of its colours and one of the direction each face points. A last pass finds the edges and draws the lines, or for toon the light along them.
- Only the drawing changes. Layout, camera and lamps are the same as in realistic.

**Noir**

- The finished picture, realistic or drawn, goes to a texture first. One more pass (`PRESS` in `comic.js`) picks an ink for each pixel, so nothing but the chosen inks reaches the screen.
- Exposure is worked out once per level from its average lamp light and how pale its floor and walls are (`exposure` in `view.js`). That also takes the colour of the lamps out, so torchlight does not turn plaster crimson.
- Lines come from bends in the depth picture, measured against the width of a pixel, so one limit works at any distance.
- The flat map uses the town's `noir.print` and keeps the printed picture while the mouse moves.

## Tests

```sh
node test.js                 # every place, era and size, 50 seeds each
node test.js 100 military    # all four facilities at all three sizes
node test.js 50 factory      # every type, with its stairs climbed and its rails tried
node test.js 5 cave          # five seeds of one place
node tools/xcart-test.mjs    # test the generated headless ESM and compare its output
node tools/benchmark.js > /tmp/floors.jsonl  # timed generation and a full map per line
python3 tools/authoring-test.py  # import, exports, controls, events and disposal
python3 tools/playtest.py    # plays it in a real browser (about three minutes; needs the server, Playwright and a graphics card)
```

To check an optimization, run the benchmark before and after with the same Node version and town checkout. Save each run to a different file and use `cmp` to check for changes. The benchmark covers all sizes and floors for modern places with seeds 0 through 9. It reports generation times for large floors to standard error, excluding JSON export.

The play-test uses `http://localhost:8091/`; give another address as its argument. It:

- walks to the far end of levels with real key presses, and takes the stairs both ways
- climbs to the catwalks of four factories, runs into the rails, comes down and walks underneath
- tries every quality level and art style, noir over each of them and in every palette, both grids, and the player starts for each size
- walks on a phone-sized touch screen
- times the largest places, and checks that nothing comes from the internet

Run it with nothing else busy: other work on the machine slows the walks and fails the speed checks.

## Publishing

Every push to `main` publishes https://yonk.dev/interior-map-gen/ (`.github/workflows/pages.yml`), together with the town's latest published version. So a change to the town reaches this page at its next push, not before.

If the deploy step reports that no `github-pages` artifact was found, start the workflow again from the Actions tab.

## Add things

- **A shop type:** add its name to `NAMES` and its furniture to `STOCK` in `interior.js`, then what it sells to `BY_NAME` in `pieces.js`.
- **Another make of a piece:** add it to `PIECES` with the same size and height class, to `MAKES` and its eras to `MADE` in `interior.js`, and draw it in `DRAW` in `pieces.js`. A piece is a few boxes and shapes that look full, not separate items.
- **A drawn surface:** describe the tile in `art-src/comic/prompts.json`, paint it with any image model, list the surfaces it stands in for under `TILES` in `tools/comic.py`, then run `python3 -I tools/comic.py comic /folder/with/pngs name`. That makes it seamless and rewrites `public/comic/comic.json`. Add it to `SHEETS` too, and repaint its sheet for the other styles as below.
- **Another drawn style:** `python3 -I tools/comic.py sheets /some/folder` writes the comic tiles as six sheets. Have an image model repaint each in the new style with the layout kept (`art-src/cel/prompts.json` shows how to ask), save them as `sheet0.png` to `sheet5.png`, add the style to `STYLES` in `tools/comic.py` and run `python3 -I tools/comic.py STYLE /that/folder`. Then add it to `ARTS` in `interior.js`, to the page's Art menu, and to `INK` and the shaders in `comic.js`.
- **A size:** change `SIZES` in `interior.js`.
- **A thing for the shelves:** add it to `tools/goods.py`, run `blender -b --python tools/goods.py`, then name it in one of the lists at the top of `pieces.js`.
- **A weapon:** describe it in `ARMS` in `tools/arms.py` and run `tools/arms.py name` (15 Meshy credits). If words alone get it wrong, describe a side view in `DRAWN` and run `tools/arms.py --draw name` first (4 credits). Look at the result, then list it with a size in `tools/goods.py`. Use plain descriptions, not brand names.
- **A furniture model:** add it to `tools/props.py`, run that with and without `-- --low`, then add it to `MODELS` in `pieces.js`. Look at the low version: thinning can lose parts.
- **A surface:** add a line to `public/library/library.json` with its group, name, ambientCG id and size in squares, then run `python3 -I tools/library.py /some/cache/folder name`.
- **A surface theme or a light:** `SURFACES` and `LAMPS` in `looks.js`.

- **An era:** add it to `ERA_LIST` and to each place in `NAMES` in `interior.js`, and to the lists there of what each era has. Give it a look in `ERA`, `JAIL`, `DEN` and `drain` in `looks.js`, its goods in `pieces.js`, and its name in `index.html`. Searching for `seventies` finds every spot.
- **A place:** add it to `KINDS`, `SIZES` and `NAMES` in `interior.js` and write its layout in `LAYOUTS`. The office's layout also builds the bigger labs, so look there before writing a new one.

`tools/goods.py` reads Kenney's kits and `tools/props.py` reads the furniture uploads from this machine's disk, so they only run where those are. The weapons' own models are in `art-src/arms/`.

## Licences

| What | Licence |
|---|---|
| This project | MIT (`LICENSE`) |
| Surfaces | CC0, from ambientCG (`public/library/SOURCES.txt`) |
| Furniture models | Made for this project with Meshy |
| Weapons | Made for this project with Meshy, from words alone (`art-src/arms/made.json` has the words, date and task of each) |
| Comic, cartoon and toon floors and walls | Made for this project with GPT Image (`prompts.json` in `art-src/comic/`, `cel/` and `toon/` has the words) |
| Food, garden tools | CC0, from Kenney |
| Other goods, such as hand tools and boxes | Drawn for this project in `tools/goods.py` |
| The town's code | MIT, from the [town generator](https://github.com/Yonk-labs/exterior-map-gen) |
| The town's textures | CC0 from ambientCG, or made for the town (`public/textures/SOURCES.txt`) |
| three.js | MIT, from the town's copy |

Models made on a [paid Meshy plan](https://help.meshy.ai/en/articles/9992001-can-i-use-meshy-assets-commercially-license-copyright-explained) belong to whoever made them, with no credit needed. Nothing comes from a bought pack. `public/models/SOURCES.txt` has the full list.
