# Indoor locations: design

Status: Matt answered on 2026-12-28 with one change (the doors belong to `houses`, not here), taken as approval of the rest. Date: 2026-12-28.

Items marked **(call)** are choices made while writing this up, not things Matt asked for. They are open to change.

**Scope now (Matt, 2026-12-28):** just the generator, like `houses`, giving random interiors to look at and walk around. "What `houses` gets", the building-to-level table and SC-2, SC-3b are parked. Later, `houses` owns going in and this project owns coming out. Furniture uses Matt's Meshy props where they fit.

## Intent

`../houses` makes seeded town maps for RPGs. When the player walks through a door in that town, they should be transported to a new level: the inside of that place. This project makes those levels.

Matt's words: "when I walk through a door I expect to be transported to a new location, which is this thing... it's another level. Houses is a map, this is another map, just indoor locations."

## Goals

1. Generate indoor levels for **shop, restaurant, hotel, office, dungeon, sewer, cave, prison**, plus a simple **home** **(call:** 72% of the buildings in a sample of 4,491 are plain houses, and they need something behind the door**)**.
2. Each level looks like it belongs to the town's era and to its own kind of place. All nine `houses` eras: medieval, castle, japan, west, victorian, modern, fifties, nineties, future.
3. You can walk around inside every level and get through all of it: rooms, floors, dungeon corridors, sewer channels, cave passages, and back to the way out.
4. The levels drop into a game: plain data, same map format as the towns, repeatable from a seed.

## Non-goals

- **The door mechanic in the town.** `houses` does that: noticing the player at a door, swapping to the level, and putting them back outside. This project does not edit `houses`; it offers one call to enter a level and a signal when the player leaves (see "What `houses` gets").
- Adding manholes, cave mouths or dungeon stairs to the town map. Also for `houses`, when wanted; the sewers, caves and dungeons are ready to be asked for by kind.
- Characters, combat, shopping, dialogue, loot tables or saves. Levels mark *where* those go; the game supplies them.
- War damage indoors. Ruined buildings stay the walk-through shells they are now, and intact ones get a normal interior.
- Churches, shrines, libraries and fire stations. Their doors are locked for now **(call)**.
- Editing levels by hand.
- Packaging for another engine (Unity, Godot and so on). The game runs in the browser (Matt, 2026-12-28).
- Changing how `houses` generates towns.

## Anti-goals (these make it a failure even if it runs)

- A saloon and a diner that feel like the same room in different colours.
- A door that leads somewhere different the second time.
- Furniture that seals off a room, a counter or the way out.
- The camera or lighting in the town being different after you have been inside.
- Changing or breaking `houses`.

## Approaches considered

| | Approach | Trade-off |
|---|---|---|
| 1 | Separate tool, and doors jump to its page | Barely touches `houses`, but every door is a page load and the town is rebuilt on the way out |
| **2** | **Separate tool that plugs into `houses`** | **Map swaps in the same 3D view, town stays in memory, a game can use interiors without towns. `houses` adds the door hook** |
| 3 | Build it inside `houses` | Least wiring, but tangled with work in progress and unusable without the town tool |

**Matt picked 2** (2026-12-28).

## What the player sees

1. You arrive just inside the way in, facing into the place.
2. Movement feels the same as in the town: WASD or arrows, drag to look, Shift to run, sliding along walls and furniture.
3. Walk into stairs to change floor, with no key press **(call)**. You arrive beside the matching stairs.
4. Walk into the way out to leave. In the town that hands you back to `houses`; on this project's own page it puts you back at the start.
5. Esc leaves walk mode **(call)**.

This project has its own page for browsing and walking levels without a town: pick kind, building name, era, seed and floor, and view as Map, Tactical (line of sight) or 3D, with Walk and Export JSON. The controls and names match the town page. In 3D the overhead view has no ceilings, so you can see in; Walk has ceilings.

Example, a shop as a map:

```
################
#ssssssss#bb..b#   # wall      s tall shelf   t display table
#........D....b#   C counter   k shopkeeper   b stock crates
#.tt..tt.#b...b#   D door      @ arrive here  E way out
#.tt..tt.#######
#............k.#
#s..tt....CCCC.#
#s..tt.........#
#s.............#
#s.....@......s#
#######E########
```

## The levels

**Scale (call).** The town's eye height and door size make one town square about 2.4 m across. Indoors one square is about 1.2 m, a person's space, so tables, beds and aisles come out the right size. Interiors are therefore bigger than the building's footprint, which is normal for RPGs. Walls, doors and eye height double to match.

Sizes are in squares, before walls, and are starting points to tune:

| Kind | Size | Floors | Always has | Layout |
|---|---|---|---|---|
| Shop | 12-18 x 9-14 | 1 | counter with keeper, shelves, display tables, back room | Aisles you can see down from the door |
| Restaurant | 14-20 x 12-16 | 1 | bar or serving counter, 5+ tables with seats, kitchen | Tables in the open middle, booths or benches on the walls |
| Hotel | 20-28 x 14-18 | 2-4 | front desk, lobby seating, 4+ guest rooms each with a bed, stairs | Lobby below, rooms off a hallway above |
| Office | 20-30 x 16-22 | 1-4 | reception, desks, meeting room, a boss's office, stairs if more than one floor | Open desks in the middle, closed rooms round the edge |
| Home | 9-14 x 8-12 | 1-2 | beds, kitchen, table with seats | Two to four rooms, no long hallways |
| Prison | 18-36 x 14-28 | 1-2 | 3+ cells with bars, bunks, guard post, one gate between cells and entrance | Cell rows facing a walkway the guard post can see |
| Dungeon | 40-56 x 32-44 | 3 | 7+ rooms, a loop, a dead end with loot, a boss room on the last floor | Rooms joined by corridors |
| Sewer | 44-60 x 32-44 | 1 | water channels, side walkways, plank or grate crossings, outfall chamber | Long straight channels that meet at junctions |
| Cave | 44-60 x 34-46 | 2 | large cavern, narrow squeezes, pool, a deepest point | Irregular, no straight walls |

Small places stay small: a sheriff's office is a front desk and three cells (the low end of Prison); a police station is the high end.

**Guarantees, for every level:**
- Every open square, stair and way out can be reached from where you arrive.
- Everything in the "Always has" column is there, and you can stand next to it.
- Same kind, era, seed and floor always gives the same level.
- You can see at least 4 squares ahead on arrival, never a wall or the back of a shelf.

## Look

Match the town first. Each era's indoor look starts from the materials and tints already in `houses/public/templates.js`, so an inside wall belongs with the outside one.

Furniture is built in code with the town's mesh builder, like the houses (the asset library had almost nothing usable, and it keeps one style). There is **one shared set of pieces** (table, chair, shelf, bed, counter, desk, crate, lamp and so on) that takes each era's materials and proportions, plus **signature pieces** that make an era obvious at a glance **(call)**:

| Era | Surfaces | Light | Signature pieces |
|---|---|---|---|
| medieval | plaster and beams, board floors | candles, hearth | long benches, barrels, hearth |
| castle | bare stone, flagstones | torches, iron chandelier | banners, suit of armour |
| japan | plaster and dark timber, mat floors | paper lanterns | sliding screens, low tables with cushions |
| west | plank walls and floors | oil lamps | long bar with mirror, piano, wood stove |
| victorian | papered walls over panelling | gas lamps | fireplace, tall bookcases, patterned rug |
| modern | plaster, concrete, glass | ceiling panels | flat screens, glass partitions |
| fifties | pastel walls, checkerboard floor | round pendant lamps | jukebox, chrome stools, red booths |
| nineties | beige walls, patterned carpet | fluorescent strips | bulky monitors, neon, cubicles |
| future | composite and dark metal panels | glowing strips | hologram displays, pods for beds |

The underground places change with the era too **(call)**. Layout rules stay the same; surfaces, lights and signature pieces change:

| Era | Dungeon | Prison | Sewer | Cave lit by |
|---|---|---|---|---|
| medieval | old crypt | stone gaol | brick drain | torches |
| castle | castle dungeon | castle cells | stone culvert | torches |
| japan | shrine vaults | timber-lattice cells | stone channel | paper lanterns |
| west | abandoned mine | sheriff's jail | mine drainage | miners' lamps |
| victorian | catacombs | iron cellblock | brick arches | gas lanterns |
| modern | bunker | concrete cellblock | concrete pipe | work lights |
| fifties | fallout shelter | painted cellblock | concrete pipe | work lights |
| nineties | sealed laboratory | concrete cellblock | concrete pipe | work lights |
| future | derelict station | force-field cells | metal conduit | glow strips |

New textures only where the town has nothing suitable (rock and carpet at least), CC0 from ambientCG like the rest, listed in a sources file.

Interiors are lit by their own lamps, not the sun. They must be readable in Walk without squinting: moody is fine underground, black is not.

## Which building gets which level

`houses` decides when a door opens; this project decides what is behind it, from the building's name, era and position.

| Leads to | Buildings |
|---|---|
| Shop | Market, General Store, Shop, Grocery, Depot, Video Rental, Mall, Barber, Arcade, Smithy, Forge, Armory, Blacksmith, Foundry, Fabricator, Garage, Gas Station |
| Restaurant | Tavern, Teahouse, Saloon, Pub, Diner, Coffee Shop, Cantina |
| Hotel | Inn |
| Office | Hall, Town Hall, City Hall, Council, Bank, Courthouse, Magistrate, Tribunal |
| Prison | Sheriff, Jail, Police, Security, Watch House, Guardhouse |
| Dungeon | Keep, Castle (through a great hall, below) |
| Locked for now | Temple, Chapel, Cathedral, Church, Shrine, Great Shrine, Pagoda, Library, Fire Watch, Fire Tower, Fire Hall, Fire Station, Rescue Hub |

**Great hall (call).** A Keep or Castle has one extra floor above its three dungeon floors: a single 16-20 x 12-16 room with a high table or throne, long tables, banners or screens, and stairs down. It exists only in the castle and japan eras, is checked like any other floor, and is not a tenth kind of place.

That covers all 54 building names. The name also picks what is on show: a Smithy is a shop with an anvil, forge and weapon racks, a Video Rental has tape shelves, a Barber has chairs and mirrors. Names with no special stock get general goods.

Plain "House" buildings **(call)**:
- With a yard, or in the country or a small town: a home.
- Downtown and in the city, where they are really street blocks: a seeded mix of home, shop, restaurant, hotel and office, with taller ones leaning to hotel and office.
- Only medieval towns have a named Inn, so in any other town the plain house nearest the middle (without a yard) becomes the Hotel. Every town then has somewhere to sleep.

Floors follow the building's height, within the range in the table above.

Sewers, caves and wild dungeons have no building. They are asked for by kind.

## Level data

A level is a plain object that also exports to JSON. It uses the town's fields wherever one exists, so the town's line of sight and walking code work on it unchanged:

- `seed`, `era`, `width`, `height`, `tiles` (rows of tile ids), `spawns` (A where you arrive, B at the far end: four squares each, for tactical play), `buildings` (empty; the walking code expects it).
- New: `place` (which door or entrance in the town this belongs to, so a game can link the two), `kind`, `name`, `level` and `levels`, `start` (where you stand and which way you face), `rooms` (type and rectangle), `props` (piece, position, size, turn), `exits` (square, and whether it leads outside or to a floor), `spots` (places for the game to use: keeper, customer, guard, prisoner, bed, loot, boss, enemy).

**No new tile ids (call).** The town's sight and movement rules are fixed lists, and a new id would be see-through. Every indoor square uses the town id that already behaves the right way, and `props` says what is standing there:

| Indoors | Town id | Walk on it | See past it |
|---|---|---|---|
| Floor, stairs | floor | yes | yes |
| Wall, solid rock | wall | no | no |
| Door, way out | door | yes | no |
| Low furniture (table, counter, bed) | cover | no | yes |
| Tall furniture (shelf, wardrobe) | tree | no | no |
| Prison bars | fence | no | yes |
| Sewer channel, cave pool | water | no | yes |
| Crossing | bridge | yes | yes |
| Loose stone | rubble | yes | yes |

Stairs are found through `exits`, not by tile.

`level({ kind, era, seed, level, ... })` makes one floor. A second function takes a town and a building and answers "what is behind this door", including locked. Both run in node with no browser.

## What `houses` gets

Three things, all in this project's scripts:

1. **What is behind this door:** give it the town and a building; it answers with the level, or "locked".
2. **Enter:** give it that level (or a kind, era and seed for a sewer, cave or dungeon). It shows the level in the town's own 3D view and lets the player walk around it, floors included.
3. **Left:** it tells `houses` when the player walks out or presses Esc, and which it was. By then the 3D view is as it was before: camera, lights, sky and the town itself.

How this project works alongside `houses` without editing it:

- The two folders sit side by side. This project links to the town's scripts and textures, so a change to the town's look carries indoors.
- It uses the town's existing 3D setup, materials and mesh builder. The town stays in memory while you are inside.
- It has its own walking code. The town's `walk.js` has a fixed eye height and can only start on a street, so it cannot run indoors as it is **(call)**.
- A short note in the README shows `houses` the three calls.

## Order of work

Each step works and can be walked around in before the next starts.

1. **Shop, all nine eras**, on this project's own page: map, tactical, 3D and walk, plus the calls `houses` needs. The door work in `houses` can start as soon as this step is done.
2. **Restaurant and home.**
3. **Hotel and office**, with stairs.
4. **Prison and dungeon**, with the great hall.
5. **Sewer and cave.**

Until a kind exists, its doors answer "locked".

## How we know it's done

- **SC-1** An automated check covers every kind, era and floor over at least 50 seeds each and proves the four guarantees above, great halls included.
- **SC-2** An automated check covers every building in a sample of towns (all eras and settings): each door gives a level or is on the locked list, and gives the same answer twice.
- **SC-3** In a real browser, for every kind: arrive, walk to the far end, take the stairs if there are any, and walk back out, using the keys a player uses.
- **SC-3b** In a real browser, with the town loaded: enter a level through the calls above, leave, and the town's camera, lights and picture are the same as before.
- **SC-4** A contact sheet of all 81 kind and era pairs, checked by eye: you can name both the kind and the era without a caption. Matt spot-checks about five.
- **SC-5** Nothing in `houses` has been changed by this project.
- **SC-6** Walking indoors is as smooth as walking in the town on Matt's machine, and a still view draws nothing.

## Left to the builder

File layout, how layouts are carved, how furniture is placed, the exact lighting technique, how the scripts and textures are linked, the chances in the downtown mix, the exact tile numbers, and the shape of any piece not named here.
