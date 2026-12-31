# Level format

What `indoors.interior()` returns and **Export JSON** saves: one floor of one place, as plain data. It is the town's map format (`houses/docs/MAP-FORMAT.md`) with rooms, furniture, exits and player starts added.

**On this page:** [Fields](#fields) · [Navigation](#navigation-and-all-floor-exports) · [Import and events](#import-and-event-state) · [Tiles](#tiles) · [Exits and stairs](#exits-and-stairs) · [Catwalks](#catwalks) · [Player starts](#player-starts) · [Rooms and spots](#rooms-and-spots) · [Furniture](#furniture) · [What is always true](#what-is-always-true) · [Hex games](#hex-games)

```json
{
  "seed": 42, "kind": "shop", "name": "Smithy", "era": "medieval", "size": "small",
  "level": 0, "levels": 1, "underground": false,
  "width": 12, "height": 10,
  "tiles": [[...], ...],
  "rooms":  [{ "type": "shop", "x": 1, "y": 1, "w": 10, "h": 8 }],
  "props":  [{ "piece": "counter", "x": 5, "y": 3, "w": 2, "h": 1, "turn": 0 }],
  "exits":  [{ "x": 8, "y": 9, "to": "out", "stand": { "x": 8, "y": 8, "turn": 2 } }],
  "spots":  [{ "type": "keeper", "x": 6, "y": 2 }],
  "start":  { "x": 8, "y": 8, "turn": 2 },
  "spawns": { "A": [[8, 8], ...], "B": [[2, 1], ...] },
  "players": [[8, 8], [2, 1], ...]
}
```

## Fields

| Field | Meaning |
|---|---|
| `seed` | The whole number used. Text given as a seed is turned into one |
| `kind`, `name`, `era`, `size` | What was asked for, or what the seed picked |
| `level`, `levels` | This floor, from 0, and how many there are. Each floor is its own map |
| `underground` | `true` for dungeon, sewer and cave |
| `width`, `height` | In squares |
| `tiles` | `tiles[y][x]`, tile numbers below |
| `rooms` | Named areas, walls not included. `wild: true` marks a cavern inside a dungeon |
| `props` | Furniture: name, top left square, size, and which way it faces. See [Furniture](#furniture) |
| `exits` | Ways off this floor: the way out and the stairs. See [Exits and stairs](#exits-and-stairs) |
| `spots` | Where people and things belong. See [Rooms and spots](#rooms-and-spots) |
| `start` | Where you begin on this floor: just inside the way in, or beside the stairs on the other floors |
| `spawns` | Four starting squares each for teams A and B |
| `players` | Starting squares, player 1 first: 4, 8 or 16 by size. See [Player starts](#player-starts) |
| `deck` | Only in a factory: the catwalks above the floor. See [Catwalks](#catwalks) |
| `buildings` | Always empty; kept so town code can read the map |
| `attempt` | How many layouts were thrown away before this one |
| `art` | `"comic"`, `"cel"` or `"toon"`. Main Street defaults to `"comic"`. Realistic omits this field |
| `surface`, `light` | Only in exports: the page's choices, empty for the era's own |
| `tileNames` | Only in exports: the name of each tile number |

`turn` is 0 for facing down the map (towards larger y), 1 right, 2 up, 3 left.

## Navigation and all-floor exports

**Export all floors** and `indoors.bundle(options)` produce a JSON object with `format: "indoors"`, `version: 1`, one `tileNames` array and `floors` ordered from level 0. Each floor contains the usual map fields plus `navigation`. **Export JSON** still saves one floor with its own `tileNames` and no navigation data.

Call `indoors.navigation(map)` to derive that same data from a single generated floor. It returns `version: 1` and the following arrays. Each record has an `id`. Store references as opaque strings scoped to the saved place. IDs include the floor and layer and use position and distinguishing properties such as piece and turn. They repeat for the same layout across art styles. They can change when the layout or furniture changes. Use your own location ID to distinguish different buildings.

| Array | Meaning |
|---|---|
| `rooms` | The original room rectangles with their `areas` IDs and shortest walking `distance`. Overlapping squares belong to the smallest rectangle, with the first winning ties |
| `areas` | One node per contiguous walkable part of a room, unnamed passage, interior door or deck. `room` and `door` are IDs or null. `up` marks the deck. `entry` is a nearest square. `links` lists adjoining area IDs in both directions, including stair connections |
| `doors` | One per door tile. `kind` is `plain`, `bars` or `out`. The frame runs along `axis` x or y. `areas` lists adjacent areas. An inside door has its own node between them |
| `exits` | Original exits with the arrival `area` at `stand` and a `door` ID if applicable. The original `up` means travel direction. All exit squares are at ground height. Exits are endpoints and stay outside the area graph |
| `stairs` | Steel flights with both usable `lanes`, each containing a `foot` and `head` coordinate pair across the two layers. Floor changes use `exits` instead |
| `props` | Both layers' furniture with `up`, piece `class` and reachable `approaches` ordered by distance. These are walkable squares on or directly beside the footprint |
| `spots` | Both layers' markers with `up`, `room` and supporting `prop` IDs where applicable. Route to `target`, the marker's square or the nearest usable approach to its furniture. An enclosed chair or chest can have a null target |

Coordinates are `[x, y]` on the floor and `[x, y, true]` on a catwalk. Distances count moves from player 1, including one move per steel flight. A missing destination or distance is `null`. A room can have multiple nodes, and travel through unnamed passages counts too. Use [pathfinding](DEVELOPERS.md#routes-and-interactions) for exact movement costs between arbitrary squares.

## Import and event state

`readGame` accepts exported JSON text or an equivalent object. It returns `{ single, floors }` with fresh navigation. Treat this as an in-memory result. To save all floors use the original version 1 envelope with the updated `floors`. An imported single floor keeps its original `level` number.

Validation checks dimensions (3–192 squares on each axis), tile rows and IDs, map edges, known props and footprints, player positions, room bounds, exits, stair lanes, reachability, event positions and unique navigation IDs. The viewer limits imports to 16 MiB and 16 levels. It rebuilds navigation from map data. When editing, move a solid prop's collision tiles as well as its coordinates. A complete bundle has one entry per level, in order, sharing kind, seed, size and era. Invalid data throws before the viewer switches maps.

Authored dungeons can add `secret: true` to a room and an optional `events` array to the floor. Each event has integer `x`, `y`, a `type` and optional boolean `used`. Missing or false means active. Ground tiles stay in the original dictionary.

| Type | Active behaviour | After use |
|---|---|---|
| `key` | Pickup on entering its floor square | All locks on that floor are released |
| `lock` | Blocks its door tile | The ordinary door is usable |
| `secret` | Blocks a concealed door | A search from a neighbouring square opens that threshold |
| `trap` | Fires when stepped on | Spent until the game resets the event |

The navigation graph describes the layout with all gates passable. On a floor with events, door records include `closed`. A route can be unavailable even if the static graph gives a distance. Replan when an actor changes a gate.

## Tiles

Interiors use these of the town's tiles. Use the names from `tileNames` rather than fixed numbers.

| Tile | Walk through | See through | Used for |
|---|---|---|---|
| `WALL` | no | no | Walls and rock |
| `DOOR` | yes | no | Doors, and the way out |
| `TREE` | no | no | Tall furniture: shelves, pillars, wardrobes |
| `COVER` | no | yes | Low furniture: counters, tables, crates. Also a factory's steel stairs |
| `FENCE` | no | yes | Bars |
| `WATER` | no | yes | Channels, pools, lava |
| `BRIDGE` | yes | yes | Crossings |

Everything else is floor. `WALKABLE` and `lineOfSight(map, x0, y0, x1, y1)` from `houses/public/town.js` work on these maps as they are.

## Exits and stairs

Every way off a floor is in `exits`:

```json
{ "x": 20, "y": 2, "to": 1, "up": true, "stand": { "x": 20, "y": 3, "turn": 0 } }
```

| Field | Meaning |
|---|---|
| `x`, `y` | The square to step on |
| `to` | `"out"` for the way out, or the number of the floor the stairs lead to |
| `up` | `true` for stairs that go up |
| `stand` | Where to put someone who arrives through this exit, and which way they face |

To take the stairs from floor 0 to floor 1, make floor 1 and look there for the exit with `to: 0`. Its `stand` is where you arrive.

## Catwalks

A factory has a second layer over the same squares. `tiles` is the ground floor and works without it.

```json
"deck": {
  "height": 4,
  "tiles": [[...], ...],
  "stairs": [{ "x": 1, "y": 22, "w": 2, "h": 5, "turn": 0, "foot": { "x": 1, "y": 27 }, "head": { "x": 1, "y": 21 } }],
  "props": [{ "piece": "console", "x": 30, "y": 4, "w": 2, "h": 1, "turn": 0 }],
  "spots": [{ "type": "guard", "x": 30, "y": 3 }]
}
```

| Field | Meaning |
|---|---|
| `height` | How far the deck is above the floor, in squares |
| `tiles` | Tile numbers as above, for the deck: `BRIDGE` is a catwalk, floor is the mezzanine over the offices, `FENCE` is open air behind a rail |
| `stairs` | Each flight: its squares, the square before the first step (`foot`), the one after the last (`head`), and the way you face coming down (`turn`). A flight is two squares wide, and `foot` and `head` name the first of the two |
| `props`, `spots` | Furniture, guards and loot up there |

## Player starts

`players` is a list of `[x, y]` squares, player 1 first, on every floor. Its length is how many players the place supports: small 4, medium 8, large 16.

- **One player:** always player 1, who stands on `start`, just inside the way in.
- **More players:** use the first N. Each is as far as possible from the ones before, on foot and through walls, so any number is well spread.

`spawns.A` and `spawns.B` are still there for two teams.

## Rooms and spots

| Place | Rooms | Spots |
|---|---|---|
| Shop | shop, lobby, store room, firing range, armory | keeper, shooter |
| Restaurant | dining, kitchen | keeper, customer |
| Home | living room, bedroom, bathroom, study, landing | bed, customer |
| Hotel | lobby, back office, dining, bar, hallway, landing, guest room | keeper, customer, bed |
| Office | lobby, open office, private office, meeting room, waiting area, corridor, stairwell, canteen, break room, archive, server room, store room | boss, keeper, worker, customer |
| Library | reading room, stacks, study room, rare books, archive, private office, stairwell | keeper, customer, boss |
| Science lab (`lab`) | laboratory, test chamber, specimen store, lobby, private office, meeting room, server room, store room, canteen, waiting area, corridor, stairwell | worker, keeper, boss, customer |
| Prison | front office, cell block, cell, passage, guard room, mess hall | prisoner, guard, keeper, customer |
| Dungeon | entrance, stair hall, pillared hall, quarters, treasury, crypt, cavern, shrine, guard room, store, boss lair | enemy, loot, boss |
| Sewer | entrance, channel, outfall chamber, pump room, cistern, store, rat nest, hideout | enemy, loot, boss |
| Cave | cavern, deep cavern | enemy, loot, boss |
| Factory | factory floor, works office, store room, break room, tool room | worker, boss, customer, guard, loot; guards and loot on the deck too |
| Military Supply Room | supply room, receiving, quartermaster | guard, loot |
| Command HQ | operations, communications, briefing room | boss, worker, guard |
| Missile Launch Facility | silo bay, launch control, power plant | guard, worker |
| Military Hospital | ward, triage, surgery, pharmacy | patient, worker |

A `patient` spot marks the first square of a ward bed. Use the matching `hospitalbed` prop's dimensions and turn to position a character.

A home or hotel `bed` spot marks the top-left square of the bed, including furniture variants. Match its coordinates to the prop and use the prop's dimensions and turn.

`customer`, `worker`, `prisoner` and the `boss` of an office, library or lab are often on a chair, sofa or bed. Seat the character there. Dungeon and cave `loot` marks the chest itself. Elsewhere loot can also be on open floor.

## Furniture

Each entry in `props` has a `piece` name. `indoors.PIECES` lists the size and class of each piece.

| Class | Meaning |
|---|---|
| `low` | Blocks the way, but you can see over it: tables, beds, counters |
| `tall` | Blocks the way and the view: shelves, wardrobes, pillars |
| `stairs` | Stairs up or down |
| `flat`, `wall`, `ceiling` | Rugs, pictures and lamps. They block nothing |

New makes get added over time, such as a `couch` where there was a `sofa`. For a name you do not know, go by its size and class.

## What is always true

`test.js` checks these rules across eras, sizes and seeds.

- Every open square can be reached from `start`, and so can every exit.
- Dungeon passages stay clear through the first step inside each room or cavern. You can walk between its entrances without leaving the room or taking stairs.
- Whoever stands is on open floor you can reach: enemies, guards, keepers, shooters, and the boss of a dungeon, sewer or cave. Loot is on open floor or in a chest, never on stairs.
- Those standing characters and loot each have their own square, separate from player starts on the same layer.
- Every square of a factory's catwalks can be reached by its stairs, and there are at least two flights.
- Furniture never overlaps, and the eight spawn squares are open.
- The player starts are different squares of open floor, with no furniture and nobody else on them. Player 1 is on `start`.
- Every room has furniture in it, apart from passages, hallways, landings, stairwells, entrances and sewer channels.
- The same request gives the same level.

## Hex games

The level stays a map of squares; hexes are laid over it.

- `indoors.cells(map, 'hex')` lists every hex as `{ col, row, x, y }`, with its middle in squares.
- `indoors.cellAt(map, 'hex', x, y)` finds the hex at a point.
- A hex along a straight wall can be half inside it. Its square is open; decide in your game whether to allow it.
