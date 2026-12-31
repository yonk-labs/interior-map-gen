# Interior map generator

Random interiors for RPGs and tactical games, made in the browser from a seed. Pick a place, an era and a size, then walk around in it, or export it as JSON for your game.

**Try it:** https://yonk.dev/interior-map-gen/

[What changed](docs/CHANGELOG.md) · [Guidebook](docs/GUIDE.md) · [Developer guide](docs/DEVELOPERS.md)

[Design a dungeon](https://yonk.dev/interior-map-gen/?kind=dungeon&era=modern&size=small&seed=7&view=map&inspect=1&tools=1) · [Import and export](docs/GUIDE.md#design-and-files) · [Xcart integration handoff](docs/XCART-INTEGRATION.md)

![Eleven kinds of place](docs/images/places.jpg)

## What you get

| | |
|---|---|
| **13 places** | Shop, restaurant, home, hotel, office, library, science lab, prison, dungeon, sewer, cave, military, factory |
| **11 eras** | Medieval, castle, feudal Japan, American West, Victorian, 1950s, Main Street (1950s), 1970s, 1990s, modern, future |
| **3 sizes** | From a corner shop to a three-level dungeon up to 148 squares across |
| **4 art styles** | Realistic, comic, 1980s cartoon, modern toon |
| **Noir overlay** | Black, white and crimson over any of them, with grey, cyan, mustard or your own fourth ink |
| **11 surfaces, 16 lights** | Turn any place to lava, ice or marble, and light it by torch, neon or moonlight |
| **Stairs and exits** | Every staircase says where it leads and where you arrive |
| **Routes** | [Trace a path to a catwalk guard](https://yonk.dev/interior-map-gen/?kind=factory&size=medium&era=modern&seed=7&view=tactical&inspect=1), inspect encounters and count moves |
| **Game export** | [Save all floors](docs/MAP-FORMAT.md#navigation-and-all-floor-exports) with IDs, connected rooms, door types and interaction squares |
| **Player starts** | 4, 8 or 16 numbered starts, spread as far apart as possible |
| **People and loot** | Spots for shopkeepers, customers, guards, enemies, bosses and treasure |
| **Views** | 3D from above, walking, a flat map, and a tactical map with line of sight |
| **Grids** | Squares or hexes, with coordinates |

The same choices and seed always give the same interior.

![The same rooms in the four art styles](docs/images/styles.jpg)

![Furniture](docs/images/furniture.jpg)

## Noir

Choose **Noir** under **Overlay**, in 3D, Walk or on the flat maps. The [guide](docs/GUIDE.md#noir) lists the palettes and some places to try.

![Four palettes, over different places and art styles](docs/images/noir.jpg)

## Factories

Choose **Factory** under **Place** and switch on **Walk**. Steel stairs lead to catwalks four squares above the machines: look down over the rail, or walk underneath. The [guide](docs/GUIDE.md#factory) has links to try.

![A foundry, an assembly hall, a comic one and a noir one](docs/images/factory.jpg)

## Modern military interiors

Choose **Military** under **Place**, then pick **Military Supply Room**, **Command HQ**, **Missile Launch Facility** or **Military Hospital** under **Type**. The [guide](docs/GUIDE.md#military) includes previews and walk-through links for all four.

![Command HQ in Walk mode](docs/images/military-hq.jpg)

## Main Street

Choose **Main Street (1950s)** and leave **Art** on **Era's own** for warm ink, enamel signs and chrome stools. Try **Restaurant → Rita's Diner** or **Shop → Bijou Theater**. The [guide](docs/GUIDE.md#main-street) has more examples.

![The counter at Rita's Diner in Walk mode](docs/images/mainstreet-diner.jpg)

## Use it in a game

```js
const map = indoors.interior({ kind: 'shop', name: 'Smithy', era: 'medieval', size: 'small', seed: 'door-12' });

map.tiles     // walls, doors, floor, cover
map.props     // furniture
map.exits     // the way out and the stairs
map.players   // where each player starts
map.spots     // where people, enemies and loot belong
```

It is plain data, so any engine can draw it. To draw it in a browser with the generator's own 3D view, see the [developer guide](docs/DEVELOPERS.md).

## Run your own copy

It is the companion to the [town generator](https://github.com/Yonk-labs/exterior-map-gen) and uses its code and textures. The town must sit next to this folder and be called `houses`.

```sh
git clone https://github.com/Yonk-labs/exterior-map-gen.git houses
git clone https://github.com/Yonk-labs/interior-map-gen.git
cd interior-map-gen
python3 -m http.server 8091 --directory public
```

Open `http://localhost:8091/`. There is no build step, and nothing is loaded from the internet.

## Docs

| Read this | For |
|---|---|
| [Guidebook](docs/GUIDE.md) | Every control, place, era, style and link |
| [Developer guide](docs/DEVELOPERS.md) | Using it in a game, all the calls, offline copies, tests, adding things, licences |
| [Level format](docs/MAP-FORMAT.md) | What a level contains |
| [Decisions](DECISIONS.md) | What was decided, when and why |

## License

MIT, see `LICENSE`. Bundled third-party files keep their own terms: the ambientCG surfaces and Kenney models (CC0). The [developer guide](docs/DEVELOPERS.md#licences) lists everything.
