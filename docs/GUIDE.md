# Interior map generator: guidebook

Makes interiors for RPGs and tactical games: places to battle, walk, shop and live in. Each one is its own level, in the same map format as the towns in `houses`. The same choices and seed always give the same interior.

![Eleven kinds of place](images/places.jpg)

## Start it

To look around, open https://yonk.dev/interior-map-gen/. To run your own copy, put the [town generator](https://github.com/Yonk-labs/exterior-map-gen) next to this folder and call it `houses`:

```sh
git clone https://github.com/Yonk-labs/exterior-map-gen.git houses
git clone https://github.com/Yonk-labs/interior-map-gen.git
cd interior-map-gen
python3 -m http.server 8091 --directory public
```

Open `http://localhost:8091/`. To reach it from a phone on the same network, use this machine's address instead of `localhost`. Nothing is loaded from the internet, so it works offline.

## Quick start

1. Choose a **Place**, a **Size** and an **Era**.
2. Press **New interior** until you like it.
3. Tick **Walk** to go inside.
4. Press **Export JSON** to use the level in your game.

## Controls

| Control | Choices | What it changes |
|---|---|---|
| Place | Shop, Restaurant, Home, Hotel, Office, Library, Science lab, Prison, Dungeon, Sewer, Cave | The layout rules |
| Type | Depends on place and era, such as Blacksmith or Bank | Name, stock and furniture |
| Size | Small, Medium, Large | Floor area and number of floors |
| Era | Medieval, Castle, Feudal Japan, American West, Victorian, 1950s, 1970s, 1990s, Modern, Future | Building style, furniture, goods, lamps |
| Surface | Era's own, or 11 themes | What walls, floor and rock are made of |
| Light | Era's own, or 16 kinds | Colour, strength and lamp fitting |
| Art | Realistic, Comic, Cartoon, Toon | How it is drawn, see below |
| Seed | any number | Which interior you get |
| Floor | one entry per floor | Buildings count up, dungeons and caves count down |
| View | 3D, Map, Tactical | See below |
| Quality | Auto, High, Medium, Low | See below |
| Grid | Off, Squares, Hexes | Numbered cells |
| Players | Off, 1 to 4, 8 or 16 | Numbered start points, on the maps and in 3D: up to 4 in a small place, 8 in a medium one, 16 in a large one. Walk always starts as player 1 |

Anything left on random or Any is picked by the seed. Surface, Light, Art, Quality and Grid never change the layout.

## Places

| Place | What you find |
|---|---|
| Shop | Counter, stocked shelves, displays, store room. Weapons and tools hang on the walls |
| Restaurant | Dining room, bar, kitchen |
| Home | Living room, kitchen corner, bedroom, bathroom. Bigger ones have a study and an upstairs |
| Hotel | Lobby, back office, dining room or bar, floors of guest rooms |
| Office | Open offices, meeting rooms, private offices, canteen, archive, lobby |
| Library | Front desk, reading tables, stacks to walk between, study rooms, rare books. Upper floors are mostly stacks |
| Science lab | Benches with glassware, fume cupboards, specimen store, test chamber. Older eras have an alchemist's workshop with furnaces and stills |
| Prison | Front office, cell blocks, guard room, mess hall |
| Dungeon | A maze of passages with rooms, open caverns, a treasury and a boss lair |
| Sewer | Channels with walkways and bridges, pump rooms, a hideout |
| Cave | Open caverns with pools |

### Types by era

| Era | Shop | Restaurant | Hotel | Office | Library | Science lab | Prison | Dungeon |
|---|---|---|---|---|---|---|---|---|
| Medieval | Market, Smithy, General Store, Tailor | Tavern | Inn | Guild Hall | Scriptorium | Alchemist | Watch House | Crypt |
| Castle | Market, Armory, Tailor | Tavern | Inn | Steward's Office | Castle Library | Court Alchemist | Guardhouse | Castle Dungeon |
| Feudal Japan | Market, Forge, General Store, Tailor | Teahouse | Ryokan | Magistrate | Scroll Hall | Apothecary | Guardhouse | Shrine Vaults |
| American West | General Store, Blacksmith, Barber, Outfitter | Saloon | Boarding House | Bank | Reading Room | Assay Office | Jail | Abandoned Mine |
| Victorian | Shop, Grocery, Foundry, Tailor | Pub | Hotel | Town Hall, Bank | Library, Athenaeum | Laboratory | Prison | Catacombs |
| 1950s | Grocery, General Store, Barber, Gas Station, Clothing Store | Diner | Motel | Office | Public Library | Atomic Laboratory | Prison | Fallout Shelter |
| 1970s | Grocery, Pharmacy, Pawn Shop, Record Store, Gas Station, Clothing Store | Diner, Cocktail Bar | Motel | Office | Public Library | Research Laboratory | Prison | Bunker |
| 1990s | Video Rental, Arcade, Mall, Grocery, Clothing Store | Coffee Shop, Diner | Hotel | Office | Public Library, School Library | Research Laboratory, Genetics Laboratory | Prison | Sealed Laboratory |
| Modern | Market, Grocery, Garage, Weapons Shop, Hardware Store, Gun Range, Clothing Store | Diner, Cocktail Bar | Hotel | Office, Bank | Public Library, University Library | Research Laboratory, University Laboratory | Prison | Bunker |
| Future | Depot, Fabricator, Market, Outfitter | Cantina | Hotel | Council | Data Archive | Bio Laboratory | Security | Derelict Station |

![A restaurant in ten eras](images/eras.jpg)

![Shops](images/shops.jpg)

## Sizes

In squares, across and down. One square is about 1.2 m, half a town square. A standard town map is 72 x 52 town squares.

| Place | Small | Medium | Large |
|---|---|---|---|
| Shop | 10–13 x 10–12 | 17–22 x 14–18 | 30–40 x 24–31 |
| Gun Range | 10 x 15 | 16–18 x 22 | 26–30 x 32–38, two bays |
| Restaurant | 12–14 x 13–14 | 18–23 x 16–20 | 30–38 x 24–30 |
| Home | 10–12 x 9–11 | 13–17 x 12–15, 1–2 floors | 22–28 x 18–20, 2 floors |
| Hotel | 20–24 x 14–16, 2 floors | 28–34 x 18–20, 2–4 floors | 46–58 x 20–23, 3–5 floors |
| Office | 19–23 x 16–17 | 36–44 x 26–31, 1–3 floors | 60–74 x 42–50, 2–4 floors |
| Library | 15–19 x 13–16 | 28–34 x 22–27, 1–2 floors | 46–56 x 32–40, 2–3 floors |
| Science lab | 17–21 x 15–17 | 36–42 x 26–30, 1–2 floors | 56–68 x 40–46, 2–3 floors |
| Prison | 14–20 wide | 28–38 wide | 58–74 wide |
| Dungeon | 70–74 x 50–54, 2 floors | 100–108 x 72–80, 3 floors | 140–148 x 100–108, 3 floors |
| Sewer | 46–60 x 34–44 | 70–84 x 50–60 | 104–120 x 74–86 |
| Cave | 46–60 x 36–46, 1–2 floors | 72–84 x 52–60, 2 floors | 104–120 x 76–88, 2–3 floors |

![Small, medium and large](images/sizes.jpg)

## Views

- **3D:** drag to orbit, right-drag to pan, scroll to zoom. Roofs are left off so you can see in.
- **Map:** the level from above, with room names, ways out and stairs.
- **Tactical:** starting squares for teams A and B. Hover over a square to darken everything it cannot see.

![3D, map and tactical](images/views.jpg)

## Walking

| | Computer | Phone or tablet |
|---|---|---|
| Move | W A S D or arrows up and down | Thumb stick |
| Look | Drag, or arrows left and right | Drag |
| Run | Hold Shift | |
| Stop walking | Esc | **Leave walk** |

Walk onto stairs to change floor. Ordinary doors swing open as you come near. The way out stays shut for now: going back to the town is not connected yet.

## Surfaces and lights

- **Surfaces:** lava, stone, sandstone, canyon, marble, obsidian, jade, ice, overgrown, rusted, derelict.
- **Lights:** torch, candle, lantern, paper lantern, gas, bulb, fluorescent, worklight, daylight, moonlight, neon, lava, crystal, toxic, arcane, alarm.

![Surfaces and lights together](images/surfaces.jpg)

The **Surface library** link opens every one of the 63 materials in a sample room, under any light.

## Art styles

![The same rooms, realistic, comic, cartoon and toon](images/styles.jpg)

| Art | What it looks like |
|---|---|
| Realistic | Photographed surfaces and real-looking lamp light |
| Comic | Ink outlines, flat colours in two tones and dots in the shadows |
| Cartoon (1980s cel) | A Saturday morning cartoon: painted backgrounds, even brown-black outlines, purple shadows and a little film grain |
| Toon (modern) | A modern stylised game: chunky hand-painted surfaces, soft bright light, lit edges and no black outlines |

- The style is separate from the era, so there is a medieval cartoon, a future toon and so on. All of them work from above and when walking.
- The town's own drawn eras are understood in links: `era=comic` and `era=cel` (both the 1970s), `era=comicmedieval`, `era=comicfuture` and `era=toon` (modern).

## Grid coordinates

![Squares and hexes](images/grid.jpg)

- **Squares** are numbered as the level is: `12,07` is column 12, row 7.
- **Hexes** are one square across, point up. Odd rows sit half a hex to the right. Each hex belongs to the square under its middle.
- The cell under the mouse is named next to the controls. The numbering matches the town's.

## Quality

| | Textures | Models | Goods | Most triangles drawn at once |
|---|---|---|---|---|
| High | Colour, bumps and shine | Full, simpler further away | All | about 550,000 |
| Medium | Colour only | Simple | All | about 335,000 |
| Low | Colour only | Simple, boxes from 12 squares | Fewer | about 190,000 |

**Auto** means Low on touch screens and High everywhere else. The figures are for the heaviest of 18 levels. Seven of the large ones were timed on High and held 58 to 60 frames a second on the desktop used for testing. Speed on a real phone has not been measured.

![High, medium and low](images/quality.jpg)

## Links that open a specific interior

Every control works in the address:

    http://localhost:8091/?kind=shop&name=Weapons%20Shop&era=modern&size=medium&seed=4&walk=1

| Parameter | Values |
|---|---|
| `kind` | `shop restaurant home hotel office library lab prison dungeon sewer cave` |
| `name` | a type from the table above |
| `era` | `medieval castle japan west victorian fifties seventies nineties modern future` |
| `size` | `small medium large` |
| `seed` | a number |
| `level` | floor, from 0 |
| `art` | `realistic comic cel toon` |
| `surface`, `light` | a name from the lists above; a paper lantern is `paper` |
| `view` | `3d map tactical` |
| `quality` | `auto high medium low` |
| `grid` | `square hex` |
| `players` | `1` to `16`: how many numbered starts to show, up to what the size supports |
| `walk` | `1` |

## Troubleshooting

| Problem | Fix |
|---|---|
| "This page uses files from the town generator" | Put `houses` next to this folder and reload. On Windows, if it is already there, clone this project again with `git clone -c core.symlinks=true` |
| 3D fails to load | Open the page through a web server, not as a file |
| 3D is slow | Set Quality to Medium or Low, or use a smaller Size |
| The same seed gives something else after an update | New types and sizes change what a seed picks. Keep the exported JSON for levels you want to keep |

## Limits

- Town doors do not lead here yet, and the way out does not lead back.
- Lamps are fixed when the level is built: they cannot flicker or be switched off.
- Nobody is home: levels mark where people and enemies belong, and the game puts them there.
