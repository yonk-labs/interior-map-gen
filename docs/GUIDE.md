# Guidebook

How to use the interior generator page. To use it from code, see the [developer guide](DEVELOPERS.md).

**On this page:** [Quick start](#quick-start) · [Controls](#controls) · [Places](#places) · [Eras and types](#eras-and-types) · [Sizes](#sizes) · [Furniture](#furniture) · [Art styles](#art-styles) · [Noir](#noir) · [Surfaces and lights](#surfaces-and-lights) · [Views](#views) · [Design and files](#design-and-files) · [Walking](#walking) · [Stairs and exits](#stairs-and-exits) · [Player starts](#player-starts) · [Grid](#grid) · [Quality](#quality) · [Links](#links) · [Export](#export) · [Troubleshooting](#troubleshooting) · [Limits](#limits)

## Quick start

1. Open https://yonk.dev/interior-map-gen/, or [run your own copy](../README.md#run-your-own-copy).
2. Choose a **Place**, a **Size** and an **Era**.
3. Press **New interior** until you like it.
4. Tick **Walk** to go inside.
5. Press **Export JSON** to use the level in your game.

To reach your own copy from a phone on the same network, use the computer's address instead of `localhost`.

## Controls

| Control | Choices | What it changes |
|---|---|---|
| Place | 13 places | The layout rules |
| Type | Depends on place and era, such as Blacksmith or Bank | Name, stock and furniture |
| Size | Small, Medium, Large | Floor area, number of floors, and how many players fit |
| Era | 11 eras | Building style, furniture, goods, lamps |
| Surface | Era's own, or 11 themes | What walls, floor and rock are made of |
| Light | Era's own, or 16 kinds | Colour, strength and lamp fitting |
| Art | Era's own, Realistic, Comic, Cartoon (1980s cel), Toon (modern) | How it is drawn |
| Seed | A number or text such as `door-12` | Which interior you get |
| Floor | One entry per floor | Buildings count up, dungeons and caves count down |
| View | 3D, Map, Tactical | How you look at it |
| Routes | Map or Tactical | Trace a path from player 1 to a square, person, item or exit |
| Quality | Auto, High, Medium, Low | How much detail 3D draws |
| Grid | Off, Squares, Hexes | Numbered cells |
| Players | Off, or 1 up to what the size supports | Shows the numbered starts |
| Walk | On, off | Puts you inside |

- Anything left on Random or Any is picked by the seed.
- Surface, Light, Art, Quality, Grid and Players never change the layout.

## Places

| Place | What you find |
|---|---|
| Shop | Counter, stocked shelves, displays, store room. Weapons and tools hang on the walls, clothes on racks |
| Restaurant | Dining room, bar, kitchen |
| Home | Living room, kitchen corner, bedroom, bathroom. Bigger ones have a study and an upstairs |
| Hotel | Lobby, back office, dining room or bar, floors of guest rooms |
| Office | Open offices, meeting rooms, private offices, canteen, archive, server room, lobby |
| Library | Front desk, reading tables, stacks to walk between, study rooms, rare books. Upper floors are mostly stacks |
| Science lab | Benches with glassware, fume cupboards, specimen store, test chamber. Older eras have an alchemist's workshop with furnaces and stills |
| Prison | Front office, cell blocks, guard room, mess hall |
| Dungeon | A maze of passages with rooms, open caverns, a treasury and a boss lair |
| Sewer | Channels with walkways and bridges, pump rooms, a hideout |
| Cave | Open caverns with pools |
| [Military](#military) | Modern supply, command, launch and hospital facilities |
| [Factory](#factory) | A tall hall of machines with catwalks you can climb to, and offices along one side |

## Eras and types

![A restaurant in ten eras](images/eras.jpg)

The names under **Type**. Homes, sewers and caves have only one type.

| Era | Shop | Restaurant | Hotel | Office |
|---|---|---|---|---|
| Medieval | Market, Smithy, General Store, Tailor | Tavern | Inn | Guild Hall |
| Castle | Market, Armory, Tailor | Tavern | Inn | Steward's Office |
| Feudal Japan | Market, Forge, General Store, Tailor | Teahouse | Ryokan | Magistrate |
| American West | General Store, Blacksmith, Barber, Outfitter | Saloon | Boarding House | Bank |
| Victorian | Shop, Grocery, Foundry, Tailor | Pub | Hotel | Town Hall, Bank |
| 1950s | Grocery, General Store, Barber, Gas Station, Clothing Store | Diner | Motel | Office |
| Main Street | [Bijou Theater, Hank's Hardware and more](#main-street) | Rita's Diner, Soda Pop, Bakery, Ice Cream | Starlite Motel | WFM Radio, Maple Falls Bank, Post Office, Daily News, Maple Falls High |
| 1970s | Grocery, Pharmacy, Pawn Shop, Record Store, Gas Station, Clothing Store | Diner, Cocktail Bar | Motel | Office |
| 1990s | Video Rental, Arcade, Mall, Grocery, Clothing Store | Coffee Shop, Diner | Hotel | Office |
| Modern | Market, Grocery, Garage, Weapons Shop, Hardware Store, Gun Range, Clothing Store | Diner, Cocktail Bar | Hotel | Office, Bank |
| Future | Depot, Fabricator, Market, Outfitter | Cantina | Hotel | Council |

| Era | Library | Science lab | Prison | Dungeon |
|---|---|---|---|---|
| Medieval | Scriptorium | Alchemist | Watch House | Crypt |
| Castle | Castle Library | Court Alchemist | Guardhouse | Castle Dungeon |
| Feudal Japan | Scroll Hall | Apothecary | Guardhouse | Shrine Vaults |
| American West | Reading Room | Assay Office | Jail | Abandoned Mine |
| Victorian | Library, Athenaeum | Laboratory | Prison | Catacombs |
| 1950s | Public Library | Atomic Laboratory | Prison | Fallout Shelter |
| Main Street | Library | Atomic Laboratory | Police Station | Fallout Shelter |
| 1970s | Public Library | Research Laboratory | Prison | Bunker |
| 1990s | Public Library, School Library | Research Laboratory, Genetics Laboratory | Prison | Sealed Laboratory |
| Modern | Public Library, University Library | Research Laboratory, University Laboratory | Prison | Bunker |
| Future | Data Archive | Bio Laboratory | Security | Derelict Station |

![Shops](images/shops.jpg)

## Military

Choose **Military** under **Place**. The era switches to **Modern** and the **Type** menu offers four layouts. Switching to a different place restores your previous era. Each layout comes in three sizes and starts without people.

The following links open Walk mode on the [local server](../README.md#run-your-own-copy) with seed 7.

| [Military Supply Room](http://localhost:8091/?name=Military+Supply+Room&size=small&seed=7&walk=1) | [Command HQ](http://localhost:8091/?name=Command+HQ&size=small&seed=7&walk=1) |
|---|---|
| ![Equipment racks and painted aisle](images/military-supply.jpg) | ![Map table and operations wall](images/military-hq.jpg) |
| The marked aisle runs between racks of helmets and cases. Receiving and the quartermaster have their own rooms. | Twin monitors face the map table and operations display. Side doors lead to communications and briefing rooms. |
| **[Missile Launch Facility](http://localhost:8091/?name=Missile+Launch+Facility&size=small&seed=7&walk=1)** | **[Military Hospital](http://localhost:8091/?name=Military+Hospital&size=small&seed=7&walk=1)** |
| ![Silo bay with a gantry and safety rails](images/military-silo.jpg) | ![Hospital ward with monitors and nurses' desks](images/military-hospital.jpg) |
| Walk around one, two or three silos depending on size. Launch control and the power plant flank the bay. | Follow the stretcher aisle past beds and monitors to surgery, triage and the pharmacy. |

## Factory

![A foundry, an assembly hall, a comic one and a noir one](images/factory.jpg)

Choose **Factory** under **Place**, from Victorian to future. The hall is three times as tall as an ordinary room.

| Type | Eras | What stands in it |
|---|---|---|
| Foundry | Victorian to future | Vats of molten metal, boilers, lathes |
| Ironworks | Victorian, 1950s | Much like the foundry |
| Assembly | 1950s to future | Presses and machines along conveyor belts |
| Workshop | Victorian to future | Mostly lathes and workbenches, with a belt or two |

- **Climb:** walk up the steel stairs. There are two flights, or three in a large factory, and you never leave the level.
- **Look down:** the catwalks are four squares up, with a mezzanine over the offices. Rails stop you falling.
- **Walk underneath:** the floor below stays open, apart from the posts.
- **Tactical view:** set **Look from** to **Floor** or **Catwalk**. The small square in the middle of a catwalk square shows whether you see someone up there; the edge shows the floor below.
- **Grid:** the catwalks have cells of their own, named like `26,06, catwalk`.

Try a [Victorian foundry](http://localhost:8091/?kind=factory&name=Foundry&era=victorian&size=medium&seed=3&walk=1), a [modern assembly hall](http://localhost:8091/?kind=factory&name=Assembly&era=modern&size=medium&seed=5&walk=1) or a [noir ironworks](http://localhost:8091/?kind=factory&name=Ironworks&era=victorian&size=small&seed=3&walk=1&overlay=noir) on the [local server](../README.md#run-your-own-copy).

## Main Street

Pick **Main Street (1950s)** under **Era**. Leave **Art** on **Era's own** for the town's warm paper colours, dark outlines and film grain. Like other eras, Main Street leaves the counter free for your game's characters. The exported map marks where the clerk can stand.

Try these links with the [local server](../README.md#run-your-own-copy) running. Each starts at the front door with seed 1957.

| [Rita's Diner](http://localhost:8091/?era=mainstreet&kind=restaurant&name=Rita%27s%20Diner&size=small&seed=1957&walk=1) | [Hank's Hardware](http://localhost:8091/?era=mainstreet&kind=shop&name=Hank%27s%20Hardware&size=small&seed=1957&walk=1) |
|---|---|
| ![Malted shakes and red stools at Rita's](images/mainstreet-diner.jpg) | ![Tools, paint tins and a green register at Hank's](images/mainstreet-hardware.jpg) |
| [Bijou Theater](http://localhost:8091/?era=mainstreet&kind=shop&name=Bijou%20Theater&size=small&seed=1957&walk=1) | Take either door beside the popcorn counter to reach the auditorium. |
| ![Velvet ropes and concessions at the Bijou](images/mainstreet-lobby.jpg) | ![Orbit X on the big screen](images/mainstreet-screen.jpg) |

**Shop** also includes Pharmacy, General Store, Sal's Barbershop, Spin City Records, Gus's Gas, Pip's Garage, Florist, Clock Shop, Maple Books, Five & Dime, Gem Jewelers, Rosa's Trading Post, Town Arcade, Hi-Fi Repair, Skyview Drive-In, Wonder Wheel, Maple Lanes and Clothing Store. Outdoor attractions use shop interiors for their ticket or snack counters.

## Sizes

In squares, across and down. One square is about 1.2 m, half a town square. A standard town map is 72 x 52 town squares.

| Place | Small | Medium | Large |
|---|---|---|---|
| Shop | 10–13 x 10–12 | 17–22 x 14–18 | 30–40 x 24–31 |
| Bijou Theater | 12 x 16–17 | 18–22 x 17–19 | 30–36 x 26–30 |
| Gun Range | 10 x 15 | 16–18 x 22 | 26–30 x 32–38, two bays |
| Restaurant | 12–14 x 13–14 | 18–23 x 16–20 | 30–38 x 24–30 |
| Home | 10–12 x 9–11 | 13–17 x 12–15, 1–2 floors | 22–28 x 18–20, 2 floors |
| Hotel | 20–24 x 14–16, 2 floors | 28–34 x 18–20, 2–4 floors | 46–58 x 20–23, 3–5 floors |
| Office | 19–23 x 16–17 | 36–44 x 26–31, 1–3 floors | 60–74 x 42–50, 2–4 floors |
| Library | 15–19 x 13–16 | 28–34 x 22–27, 1–2 floors | 46–56 x 32–40, 2–3 floors |
| Science lab | 17–21 x 15–17 | 36–42 x 26–30, 1–2 floors | 56–68 x 40–46, 2–3 floors |
| Military | 21–23 x 17–19 | 29–31 x 23–25 | 39–43 x 29–33 |
| Factory | 23–27 x 19–22 | 35–42 x 26–31 | 52–62 x 38–45 |
| Prison | 14–20 x 16–17 | 28–38 x 20–21 | 58–74 x 20–21 |
| Dungeon | 70–74 x 50–54, 2 floors | 100–108 x 72–80, 3 floors | 140–148 x 100–108, 3 floors |
| Sewer | 46–60 x 34–44 | 70–84 x 50–60 | 104–120 x 74–86 |
| Cave | 46–60 x 36–46, 1–2 floors | 72–84 x 52–60, 2 floors | 104–120 x 76–88, 2–3 floors |

![Small, medium and large](images/sizes.jpg)

## Furniture

![Some of the furniture](images/furniture.jpg)

Rooms are furnished for what they are and when they are. These are some of the pieces to look for:

| Where | Pieces |
|---|---|
| Homes and hotels | Sofas, couches, armchairs, recliners, wing chairs; canopy, platform, iron and brass beds; nightstands, dressers, wardrobes |
| Offices | Desks, cubicles, standing and executive desks, meeting tables, filing cabinets, server racks |
| Clothing stores | Clothing racks, round racks, folded clothes, clothing walls, mannequins, fitting rooms |
| Other shops | Stocked shelves, displays, forges and anvils, arcade machines, record bins |
| Factories | Presses, conveyors, lathes, vats, boilers, pallets, forklifts, an overhead crane |
| Libraries | Bookcases, reading tables, card catalogues, book carts, globes |
| Science labs | Lab benches, fume cupboards, specimen tanks, hazard drums, Tesla coils, robot arms, cryopods, generators |

- **Era matters:** cubicles start in the 1970s, server racks in the 1950s as tape drives, and feudal Japan has furniture of its own.
- **It sets the scene:** books, clothes and groceries are part of the shelf or rack. They cannot be picked up.

## Art styles

![The same rooms in the four art styles](images/styles.jpg)

| Art | What it looks like |
|---|---|
| Era's own | Comic with warm ink and grain for Main Street, Realistic elsewhere |
| Realistic | Photographed surfaces and real-looking lamp light |
| Comic | Ink outlines, flat colours in two tones, and dots in the shadows |
| Cartoon (1980s cel) | A Saturday morning cartoon: painted backgrounds, even brown-black outlines, purple shadows and a little film grain |
| Toon (modern) | A modern stylised game: chunky hand-painted surfaces, soft bright light, lit edges and no black outlines |

The style is separate from the era, so there is a medieval cartoon, a future toon and so on. All of them work from above and when walking.

The town generator has eras that are already drawn. Their names work in links here too:

| Town era | Opens |
|---|---|
| `mainstreet` | Main Street (1950s), with its own landmark names. You can override the default Comic style with `art` |
| `comic` | 1970s, comic |
| `comicmedieval` | Medieval, comic |
| `comicjapan` | Feudal Japan, comic |
| `comicfuture` | Future, comic |
| `cel` | 1970s, cartoon. The town draws its cartoon city over its 1970s one |
| `toon` | Modern, toon |

## Noir

![Four palettes, over different places and art styles](images/noir.jpg)

Choose **Overlay → Noir** in any view. It prints the picture in black, white and crimson, and works over every place, era, art style, surface and light. The controls are the same as in the town generator.

| Palette | Inks |
|---|---|
| Classic | Black, white and crimson |
| Steel | Adds grey for the midtones |
| Neon | Adds cyan for blue things and neon light |
| Pulp | Adds mustard for yellow things and lava |
| Custom | Adds a fourth colour you pick |

- **Halftone** and **Film grain** change the pattern of dots. The inks stay the same.
- **Light:** ordinary lamps print much alike, because the exposure adjusts to them. **Red alert** and **Neon** stand out, with pools of colour under the lamps.
- **Lines** are black where it is light and white where it is dark, so you can read a cave or a dungeon.
- **Crimson is for details:** books, chairs, rugs, doors on the flat map. Red brick walls stay black and white.
- The grid, player starts and team markers keep their colours. The layout, camera and exported JSON do not change.

Try the [Bijou Theater](http://localhost:8091/?era=mainstreet&kind=shop&name=Bijou%20Theater&size=small&seed=1957&walk=1&overlay=noir), a [torchlit home](http://localhost:8091/?kind=home&era=medieval&size=small&seed=7&light=torch&walk=1&overlay=noir) or a [neon bar](http://localhost:8091/?kind=restaurant&name=Cocktail%20Bar&era=modern&size=small&seed=7&light=neon&walk=1&overlay=noir&palette=neon) on the [local server](../README.md#run-your-own-copy).

## Surfaces and lights

![Surfaces and lights together](images/surfaces.jpg)

- **Surfaces:** lava, stone, sandstone, red canyon, marble, obsidian, jade, ice, overgrown, rusted, derelict.
- **Lights:** torches, candles, oil lanterns, paper lanterns, gas lamps, light bulbs, fluorescent, work lights, daylight, moonlight, neon, lava glow, crystals, toxic glow, arcane fire, red alert.

Any surface goes with any light, place, era and art style. The **Surface library** link opens all 63 materials in a sample room, under any light.

## Views

![3D, map and tactical](images/views.jpg)

- **3D:** drag to orbit, right-drag to pan, scroll to zoom. Roofs are left off so you can see in.
- **Map:** the level from above, with room names, stairs and the way out.
- **Tactical:** starting squares for teams A and B. Hover over a square to darken everything it cannot see. In a [factory](#factory) you can also look from the catwalks.

### Routes

Open [this factory](https://yonk.dev/interior-map-gen/?kind=factory&size=medium&era=modern&seed=7&view=tactical&inspect=1) and choose **Guard · 7, 3 · Catwalk**. The 59-move route starts at player 1. Cyan shows the ground, gold shows the stairs and catwalk. Each flight counts as one move.

- Turn on **Routes** in Map or Tactical. Choose an exit, person or item from the list, or click a square. When two layers overlap, use **Click on** to choose one.
- A green ring marks the selection. For a bed, seat or chest, the line stops where a player can stand beside it. Red means there is no route.
- Routes follow square tiles even when the hex grid is visible. Turn Routes off to return to Tactical sight lines and team starts.

## Design and files

Open [a small dungeon with the tools visible](https://yonk.dev/interior-map-gen/?kind=dungeon&era=modern&size=small&seed=7&view=map&inspect=1&tools=1). **Design & files** opens this panel in any view.

- For a building, choose an entrance edge. All floors rotate together, including furniture, starts and factory catwalks.
- For a dungeon, set floors, rooms per floor, ordinary enemies per floor, locks, traps and a secret room. Blank room, enemy and floor counts keep the generator's choices. Caverns and bosses are extra. The same settings apply to each floor.
- Choose **Apply design**. An impossible combination reports an error. Reduce the counts or try another seed. **Reset design** returns to the default layout.
- In Map, **K** marks the key, **L** a lock, and **!** a trap. Routes also marks concealed entrances in orange for the designer. To plan a trip to another floor, choose a destination floor and a person, item or exit. The move count covers the trip. The line shows its first leg. A click on this floor switches the destination back here.
- In Walk, step on the gold key to unlock that floor. A red pressure plate fires once. Press **E** beside a hidden entrance to reveal it or tap **Search** on a touchscreen. The viewer reports the event. Your game controls damage and rewards.
- **Import JSON** opens a single exported floor or a complete bundle. A valid file replaces the preview and pauses the generator settings. You can change view and quality, walk around and re-export. Stair travel requires a bundle. **Return to generator** discards the preview. Download your changes before leaving.
- **Godot + Tiled ZIP** includes a 2D scene, a map with editable object layers, a PNG and the current floor data. Extract the files together. In a Godot 4 project open `interior.tscn`. In Tiled open `interior.tmj` and enable the object layers you want. The background is a single plan image.
- **Universal VTT** saves a `.dd2vtt` file with the PNG, visibility boundaries, doors and light records. Use a compatible VTT importer. The 2D formats show one floor at 18 pixels per square. They omit elevated geometry and game logic. Use JSON for the complete catwalk, events and travel data.

## Walking

| | Computer | Phone or tablet |
|---|---|---|
| Move | W A S D or arrows up and down | Thumb stick |
| Look | Drag, or arrows left and right | Drag |
| Run | Hold Shift | |
| Stop walking | Esc | **Leave walk** |

- You start just inside the way in, as player 1.
- Ordinary doors swing open as you come near.
- A new light, surface, art style or quality keeps you where you stand. A new place starts you at its way in.

## Stairs and exits

- Walk onto stairs to change floor. You arrive beside the matching stairs.
- A factory's steel stairs are different: you climb them, and the catwalks are part of the same floor.
- Both flat views label them **Up**, **Down** and **Way out**.
- The way out stays shut for now: going back to the town is not connected yet.

## Player starts

![Player starts by size](images/players.jpg)

| Size | Players |
|---|---|
| Small | up to 4 |
| Medium | up to 8 |
| Large | up to 16 |

- **Player 1** is always just inside the way in. A single player is always player 1.
- **The others** are placed as far as possible from everyone before them, so any number of players is well spread.
- On other floors, player 1 starts by the stairs.
- Nobody starts on furniture, in a doorway or on top of a character.

Choose a number under **Players** to see them in any view.

## Grid

![Squares and hexes](images/grid.jpg)

- **Squares** are numbered as the level is: `12,07` is column 12, row 7.
- **Hexes** are one square across, point up. Odd rows sit half a hex to the right. Each hex belongs to the square under its middle.
- The cell under the mouse is named next to the controls. The numbering matches the town's.

## Quality

![High, medium and low](images/quality.jpg)

| | Textures | Models | Goods | Most triangles drawn at once |
|---|---|---|---|---|
| High | Colour, bumps and shine | Full, simpler further away | All | about 520,000 |
| Medium | Colour only | Simple | All | about 400,000 |
| Low | Colour only | Simple, boxes from 12 squares | Fewer | about 250,000 |

- **Auto** means Low on touch screens and High everywhere else.
- **Speed:** eleven large places were timed on High, four of them in the drawn styles. They ran at 46 to 60 frames a second on the desktop used for testing. A real phone has not been measured.
- The triangle counts are the worst view found in the large places that were measured, in the realistic style.

## Links

These parameters open a generated interior. Use JSON to share custom designs or saved interactions.

    https://yonk.dev/interior-map-gen/?kind=shop&name=Weapons%20Shop&era=modern&size=medium&seed=4&walk=1

| Parameter | Values |
|---|---|
| `kind` | `shop restaurant home hotel office library lab prison dungeon sewer cave military factory` |
| `name` | A type from [the tables above](#eras-and-types) |
| `era` | `medieval castle japan west victorian fifties mainstreet seventies nineties modern future`, or a [town era](#art-styles) |
| `size` | `small medium large` |
| `seed` | A number or text such as `door-12`. Export JSON saves the equivalent whole number |
| `level` | Floor, from 0 |
| `art` | `realistic comic cel toon` |
| `overlay` | `off noir` |
| `palette` | `classic steel neon pulp custom` |
| `accent` | Six hex digits for the custom ink, for example `9a70ff` |
| `halftone`, `grain` | `1` turns the effect on and `0` turns it off. Halftone starts on and grain off |
| `surface` | `lava stone sandstone canyon marble obsidian jade ice overgrown rusted derelict` |
| `light` | `torch candle lantern paper gas bulb fluorescent worklight daylight moonlight neon lava crystal toxic arcane alarm` |
| `view` | `3d map tactical` |
| `tools` | `1` opens Design & files |
| `inspect` | `1` enables Routes in Map or Tactical |
| `stand` | `floor deck`: where the tactical view of a factory looks from |
| `quality` | `auto high medium low` |
| `grid` | `square hex` |
| `players` | `1` to `16`: how many starts to show, up to what the size supports |
| `walk` | `1` |

The aliases `comic`, `comicmedieval`, `comicjapan`, `comicfuture`, `cel` and `toon` set the art style and take precedence over `art`.

## Export

**Export JSON** saves the floor you are looking at. **Export all floors** saves a single file with every floor, navigation data, doors, encounter IDs and interaction squares. [Level format](MAP-FORMAT.md) explains what is in the file.

## Troubleshooting

| Problem | Fix |
|---|---|
| "This page uses files from the town generator" | Put `houses` next to this folder and reload. On Windows, if it is already there, clone this project again with `git clone -c core.symlinks=true` |
| "3D failed to load" | Open the page through a web server, not as a file. If it already is, reload the page: a picture may have failed to download |
| Choosing Noir does nothing | The `houses` folder is from before the town had it. Run `git pull` in it and reload |
| 3D is slow | Set Quality to Medium or Low, or use a smaller Size |
| The same seed gives something else after an update | See [Seeds and updates](DEVELOPERS.md#seeds-and-updates). Keep the exported JSON for levels you want to keep |

## Limits

- The standalone viewer has no outside scene. Games can connect their own [outside exit action](DEVELOPERS.md#collision-and-outside-exits).
- Lamps are fixed when the level is built: they cannot flicker or be switched off.
- Nobody is home: levels mark where people and enemies belong, and the game puts them there.
