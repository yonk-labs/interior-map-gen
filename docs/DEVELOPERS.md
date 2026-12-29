# Developer guide

Plain HTML and JavaScript with no build step. It draws with the town's own 3D code, textures and three.js: `public/houses` and `public/textures` are links into `../houses`, a copy of the [town generator](https://github.com/Yonk-labs/exterior-map-gen). Every push to `main` publishes the page (`.github/workflows/pages.yml`), with the town's latest version.

## Make a level

```js
const map = indoors.interior({ kind: 'shop', name: 'Smithy', size: 'small', era: 'medieval', seed: 'door-12', level: 0 });
```

- Leave anything out and the seed picks it. A `name` alone is enough to say what kind of place it is.
- A seed can be a number or any text, so a door's id works.
- `art: 'comic'`, `'cel'` or `'toon'` says how the level is drawn. The layout stays the same. The town's `comic`, `comicmedieval`, `comicfuture`, `cel` and `toon` work as an `era` too.
- An unknown kind, era or size is reported in the console and picked by the seed instead. An unknown `name` only labels the level.
- It also runs in Node: `require('./public/interior.js').interior({ ... })`.
- The result is described in [MAP-FORMAT.md](MAP-FORMAT.md). A large dungeon takes just under a second to build, so allow for a short fade.

## Show it in your own page

```html
<div id="view" style="position: relative; height: 95vh"></div>
<script type="importmap">{"imports": {"three": "./houses/vendor/three/three.module.min.js", "three/addons/": "./houses/vendor/three/addons/"}}</script>
<script src="houses/town.js"></script>
<script src="houses/templates.js"></script>
<script src="houses/scenery.js"></script>
<script src="houses/civic.js"></script>
<script src="houses/view3d.js"></script>
<script src="interior.js"></script>
<script src="looks.js"></script>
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

| Call | What it does |
|---|---|
| `indoors.show(element, map, options)` | Builds the 3D view. `options.quality` is `high`, `medium` or `low`. `options.art` (`realistic`, `comic`, `cel` or `toon`) overrides the level's own. Set `map.surface` and `map.light` first to dress it differently |
| `indoors.walk(map, on, element, from, { floor, leave })` | Starts or stops walking. Call it after every `show`. `from` is the floor you came from. The two callbacks are kept from the first call |
| `indoors.where()` | Where the walker is: `{ x, z, yaw }` in squares |
| `indoors.cells`, `cellAt`, `label` | Grid coordinates |

For touch, copy the `#stick`, `#leave` and `touchwalk` styles from `public/index.html`.

## Ship it offline

The links have to become real files:

```sh
cp -rL public my-game/
```

The copy is about 48 MB and loads nothing from the internet. Half of it is the surface library: folders in `library/` that your levels never use can go.

## Files

| File | Role |
|---|---|
| `public/interior.js` | The generator: names, sizes, layouts, furniture placing. Browser and Node |
| `public/looks.js` | What each era, surface and light looks like |
| `public/pieces.js` | Draws every piece of furniture, and what stands on the shelves |
| `public/view.js` | 3D scene, lamp light, quality levels |
| `public/comic.js` | The three drawn styles: how each shades, and how it draws its lines. Loaded only when a level asks for one |
| `public/comic/`, `cel/`, `toon/` | Each style's 22 painted tiles, and a list such as `cel.json`, which says which tile and colour each surface gets |
| `public/walk.js` | Walking, collision, touch |
| `public/grid.js` | Square and hex coordinates |
| `public/index.html`, `library.html` | The generator page and the surface library |
| `public/library/` | 63 surfaces and `library.json`, which lists them |
| `public/models/` | Furniture models (`low/` has the simple ones) and `goods.json`, the things on shelves and walls |
| `tools/` | Scripts that make the models and surfaces, and the play-test |

## How a level is built

1. The seed fills in whatever was not asked for.
2. The place's layout in `LAYOUTS` draws walls, rooms, doors and stairs, then furnishes each room.
3. The result is checked: everything reachable, no blocked doors, no empty rooms. If it fails, the next attempt uses new dice.
4. Some furniture is swapped for another make of the same size, such as a sofa for a couch or desks for cubicles. This has its own dice, so walls, rooms and spots never depend on it.

Every choice uses seeded dice, so adding or reordering one changes what old seeds give.

## How 3D draws it

- Walls and furniture are merged into one mesh per material per 24-square block, so what is behind you is skipped.
- Goods on shelves are instanced, in 12-square blocks. Blocks further away switch to simpler shapes.
- Lamp light is worked out once per level and stored in the geometry. Walls block it, and any number of lamps costs the same.

## Tests

```sh
node test.js                 # every place, era and size, 50 seeds each, and every piece in every look (about 50 s)
node test.js 5 cave          # five seeds of one place
python3 tools/playtest.py    # plays it in a real browser (about 95 s; needs the server, Playwright and a graphics card)
```

The play-test walks to the far end of levels with real key presses, takes the stairs both ways, tries all quality levels, walks on a phone-sized touch screen, and checks that nothing comes from the internet.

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
