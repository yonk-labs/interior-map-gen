# Indoor locations

Random interiors for the towns in `../houses`: shop, restaurant, hotel, office, home, prison, dungeon, sewer and cave, each in nine eras and three sizes. An interior is its own level, in the same map format as a town.

## Run

    python3 -m http.server 8091 --directory public

- http://localhost:8091/ is the generator: pick a place, type (Blacksmith, Diner...), size, era, surface, light and seed, or leave them on random. Links work too: `/?kind=shop&name=Blacksmith&size=small`, `/?kind=office&size=large&era=modern`. Tick **Walk** to go in: WASD or arrows, drag to look, Shift to run, Esc to leave. Stairs change floor.
- http://localhost:8091/library.html is the surface library: every surface in a sample room, under any light.

`../houses` has to sit next to this folder (`public/houses` and `public/textures` are links into it), and three.js comes from the internet.

## Use a level in a game

    const map = indoors.interior({ kind: 'shop', name: 'Smithy', size: 'small', era: 'medieval', seed: 42, level: 0 });

Leave any of them out and the seed picks it. The same options always give the same map. It has `tiles` (the town's tile numbers), `start`, `exits`, `spawns`, `spots`, `props`, `rooms` and `levels`. **Export JSON** saves the same thing. One square is about 1.2 m, half a town square.

## Sizes

In squares, across and down. A standard town map is 72×52.

| | small | medium | large |
|---|---|---|---|
| shop | 10–13 × 10–12 | 17–22 × 14–18 | 30–40 × 24–31 |
| restaurant | 12–14 × 13–14 | 18–23 × 16–20 | 30–38 × 24–30 |
| home | 10–12 × 9–11 | 13–17 × 12–15, 1–2 floors | 22–28 × 18–20, 2 floors |
| hotel | 20–24 × 14–16, 2 floors | 28–34 × 18–20, 2–4 floors | 46–58 × 20–23, 3–5 floors |
| office | 19–23 × 16–17 | 36–44 × 26–31, 1–3 floors | 60–74 × 42–50, 2–4 floors |
| prison | 14–20 wide | 28–38 wide | 58–74 wide |
| dungeon | 70–74 × 50–54, 2 levels | 100–108 × 72–80, 3 levels | 140–148 × 100–108, 3 levels |
| sewer | 46–60 × 34–44 | 70–84 × 50–60 | 104–120 × 74–86 |
| cave | 46–60 × 36–46, 1–2 levels | 72–84 × 52–60, 2 levels | 104–120 × 76–88, 2–3 levels |

Change them in `SIZES` at the top of `public/interior.js`.

A gun range (a modern shop type) has its own shape: 10 × 15, 16–18 × 22, or 26–30 × 32–38 with two bays.

## Grid

**Grid** draws squares or hexes over the floor with a coordinate in each, and names the cell under the mouse. `&grid=square` or `&grid=hex` in a link.

- **Squares** are numbered as the level is: `12,07` is `tiles[7][12]`.
- **Hexes** are one square across, point up; odd rows sit half a hex to the right. A hex belongs to the square under its middle, so the same level works for a hex game: `indoors.cells(map, 'hex')` lists every hex as `{ col, row, x, y }` with its middle in squares, and `indoors.cellAt(map, 'hex', x, y)` finds the one at a point.

## Surfaces and lights

- **Add a surface:** add a line to `public/library/library.json` with its group, name, ambientCG id and size in squares, then run `python3 -I tools/library.py /some/cache/folder name`.
- **Add a theme** (which surface goes on walls, floor, ceiling, rock and liquid): `SURFACES` in `public/looks.js`.
- **Add a light source** (colour, strength, fitting): `LAMPS` in the same file.

All surfaces are CC0 from ambientCG, listed in `public/library/SOURCES.txt`.

## Check

    node test.js                 # every place, era and size, 50 seeds each, plus all pieces and surfaces
    python3 tools/playtest.py    # walks through levels in a real browser (server running, needs a graphics card)
