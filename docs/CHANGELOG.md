# Interior generator changes

## 2026-12-31 · Level authoring, imports, game rules and engine exports

[Open the design panel](https://yonk.dev/interior-map-gen/?kind=dungeon&size=small&era=modern&seed=7&view=map&inspect=1&tools=1) · [Xcart handoff](XCART-INTEGRATION.md) · [Authoring API](DEVELOPERS.md#authoring-and-game-state)

### For level designers

- **Design & files** lets you rotate a building's entrance and every floor together. In a dungeon, set a floor count, built room count, number of ordinary enemies, locks and traps, and optionally hide a room. Caverns and the final boss are additional. Apply checks all floors before switching the viewer to the new design.
- **Import JSON** loads an edited single floor or a version 1 all-floor bundle. The importer checks map bounds, furniture, player and exit positions, travel connections, events and navigation IDs. It ignores stale navigation and rebuilds it from the edited map. A failed validation leaves the previous map active. A single floor cannot supply missing neighbours.
- **Routes** can trace a trip across floors. Choose a destination floor and a target to see the total cost and the first part of the trip. Locks and secret doors block routes until opened. Collecting a key is a game action, so route to the key first.
- **Walk** picks up a gold key and opens that floor's locks, triggers a pressure plate once, and reveals a nearby secret entrance when you press E or tap Search. The host game chooses the consequence of a trap. Re-export to save used interactions. There is no automatic persistent storage.

### For game integrations

- `design` returns one authored floor. `bundle` accepts the same options. `journey` travels between levels using paired exits and arrival squares. `interact` and `closed` expose the event rules. `readGame` validates JSON and returns playable floors. [File format and event state](MAP-FORMAT.md#import-and-event-state)
- `dispose` cancels pending indoor builds, removes indoor markers and input controls, disposes owned graphics resources and restores the saved host scene. Switching art or leaving Noir releases unused render targets. Noir over a drawn scene skips a redundant multisample pass.
- **Godot + Tiled ZIP** packages the current ground plan, a Godot 4 scene with collision polygons and markers, a Tiled JSON map with object layers, and a floor JSON file. Keep the PNG beside the scene and map. These are 2D starting points. Runtime interaction rules and elevated movement remain in JSON.
- **Universal VTT** includes the ground image, grid scale, sight boundaries, doors and lights. The export uses one image, and individual VTT importers may interpret lighting or doors differently.
- **Xcart** gets a [dedicated migration guide](XCART-INTEGRATION.md), a headless ESM source adapter and a parity test. This release does not modify or publish the SDK.

### Verification

- Default generation matched the previous release byte for byte on 611 floors. The importer opened the same 611 files. The full generator suite passed on 33,969 maps.
- A separate sample checked 144 dungeon floors across sizes, including keyed access, hidden rooms and exit reachability. Browser tests exercised edited imports, invalid files, downloads, event handling, cancellation and reuse.
- Godot 4.7.1 instantiated the exported hotel scene, loaded its texture and found 228 collision polygons. Tiled read the exported map and converted it to TMX. Universal VTT was checked at the file level. No VTT client session was run.
- The headless Xcart adapter passed against the local SDK's town module. The complete SDK importer and renderer integration are separate follow-up work.

## 2026-12-31 · Routes, game integration and all-floor downloads

[Open the factory route example](https://yonk.dev/interior-map-gen/?kind=factory&size=medium&era=modern&seed=7&view=tactical&inspect=1). Choose **Guard · 7, 3 · Catwalk**. The 59 moves from player 1 include a climb onto the catwalk. The floor section is cyan and the climb and upper section are gold.

### Using the generator

- Turn on **Routes** in Map or Tactical to see people and item markers. Choose a marker or exit from the menu or click a square. In factories, **Click on** lets you choose the layer. A green ring marks a reachable selection, a red ring an unreachable one. Turning Routes off restores Tactical sight lines and team markers.
- A bed, seat or chest can occupy a solid square. The route ends at a reachable square beside the object. The status reports the move count and destination coordinates. If all adjacent squares are blocked, the marker stays visible and the viewer explains why there is no route.
- **Export all floors** saves a versioned JSON file containing every level, including the selected surface and light, plus navigation data. It works even when the selected floor is upstairs and the seed chose some of the settings. **Export JSON** retains the original one-floor format and file naming.

### Using the game API

- `path(map, from, to, options)` finds shortest routes with four-way movement. A factory's two stair lanes work in both directions. Crossing a flight costs one move. Exits can be destinations and cannot serve as shortcuts. A game can supply `blocked(x, y, up)` to account for a locked door or an occupied square.
- `navigation(map)` describes the connected parts of each room, including unnamed connecting passages and door nodes. It gives each area links and a shortest walking distance from player 1. An interior door can be closed in the graph by excluding its node. The renderer and exporter use the same door kind and frame orientation.
- The data includes IDs for rooms, areas, doors, exits, steel stair flights, props and spots. Props list reachable approaches. Spots identify their furniture where applicable and give a target and distance. A missing approach produces a null target and distance.
- `bundle(options)` creates the same all-floor data as the new download. In browsers, load `navigation.js` after `interior.js` for these three calls. Node consumers should keep both files and require `interior.js` as before.
- Browser games can reuse Walk's `solid`, `blocked`, `footing`, `arrive` and radius `R`. Walk accepts updated callbacks when the host changes screens. The optional `out(exit)` handler fires on **E** or `useExit()` at ground height beside the outside exit. The game supplies the outside scene.

### Compatibility and verification

The generator still returns a single plain floor. Navigation is calculated on request. Routes use square tiles even with the hex overlay and cover one floor including its catwalk. Continue across floors using the exit and arrival records. IDs are local to a place and can change with its layout. For a saved game, persist the exported levels alongside the game's own location ID.

- The full generator suite passed on 33,969 maps. The new Node tests cover invalid endpoints, blocked cells, exits, stairs, reciprocal graph links, interaction targets, IDs and JSON round trips. They also run in the Pages workflow.
- The benchmark produced byte-identical single-floor output to `f34831e` on 611 floors. The navigation audit found no duplicate IDs within a floor or unreachable area nodes. Of the sampled markers, 252 people and one loot marker lacked a reachable approach. Those positions are preserved.
- A separate check followed 24,000 routes from player 1 across that sample, including 832 exits and 23,168 reachable markers. Each route used walkable squares and valid stair transitions. The graph check reached all 15,586 area nodes and confirmed reciprocal links.
- All 171 browser checks passed, including Routes, both downloads, collision helpers and the latest outside exit callback.

See the [guidebook](GUIDE.md#routes), [API examples](DEVELOPERS.md#routes-and-interactions) and [file format](MAP-FORMAT.md#navigation-and-all-floor-exports).

## 2026-12-31 · Map markers, visibility and generation speed

Games can keep using the same API and exported map format. The main visible change for an existing seed is where some people and items appear. Large maps also generate faster, and the Tactical view does less work as the pointer moves.

### What changes for saved games

Existing JSON files stay as saved. When regenerating a level, games that store encounter state by coordinate should check the new `spots` against their saved positions. Keep the original JSON for a game in progress if exact coordinates matter.

- Home and hotel bed markers now point to the top-left square of the actual bed, including furniture variants. A failed placement no longer creates a hotel bed marker.
- Each treasure chest placed for loot in a dungeon treasury, maze dead end or cave gets its own marker. Sewer stores and hideouts use the chest when present. Other loot can still be loose on the floor.
- If a boss and an enemy share a square, the boss keeps it and the extra occupant moves to a nearby reachable square. The generator also separates duplicate enemies and keeps standing encounters and loot clear of player starts.
- Prison guards follow the desk when it moves to a fallback position.
- Player placement uses the original marker reservations before attaching the corrected markers to furniture. If the level cannot fit everyone separately, generation retries the layout.

In a comparison with revision `a9394a8`, only `spots` changed across 611 sampled floors. The affected floors comprised 34 homes, 61 hotels, 80 dungeons, 30 sewers and 59 caves. All 611 retained their player starts, team spawns, tiles, rooms, props, exits and other fields. All 789 bed markers and 657 dungeon and cave loot markers matched their props. The sample covers modern places in all three sizes with seeds 0 through 9.

### Playing and exporting

- [Try a text seed](https://yonk.dev/interior-map-gen/?kind=shop&era=modern&size=small&seed=door-12). Both the Seed field and URL accept text. Export JSON retains the equivalent numeric seed so the level can be rebuilt. The download URL stays valid long enough for the browser to start the download.
- [Try catwalk visibility](https://yonk.dev/interior-map-gen/?kind=factory&era=modern&size=medium&seed=5&view=tactical&stand=deck). The line-of-sight call passes the deck's grid dimensions to the town library. Fractional positions use their containing squares. Off-map points and requests for a missing deck return false. Grid lookup returns null for non-finite coordinates.
- Walk leaves typing and Escape to focused form and editable fields. Holding Shift alone no longer redraws the scene. The walker keeps the last valid foot height if a query fails, and floor transitions trigger at ground height.
- Overlapping 3D builds wait for the same unfinished library textures. A failed material is evicted so another build can fetch it again. Failed and superseded builds release their temporary meshes. Underground stairs use the intended cool glow.
- Tactical caches the plan, grid and labels as pixels. It shades the map in one pass and checks visibility only within the existing 14-square radius. Catwalk markers still distinguish the two layers. Switching Noir off restores the original pixels.

### Generation performance

The generator indexes stairs and chests once per floor. Underground lighting searches nearby lamp buckets and skips impossible sconce locations. Player placement reuses a traversal queue, a walkability mask and distance arrays. Cave tunnels compare component boundaries while preserving the original tie order. The optimization pass produced byte-identical JSON to the corrected generator on all 611 floors.

These are mean milliseconds per large floor from the same local Node 24.18.0 benchmark, excluding JSON serialization. Timings vary with hardware and load.

| Place | Floors | Before | After |
|---|---:|---:|---:|
| Shop | 10 | 4.43 | 1.37 |
| Restaurant | 10 | 3.93 | 1.37 |
| Home | 20 | 1.54 | 0.40 |
| Hotel | 42 | 3.97 | 1.38 |
| Office | 30 | 21.82 | 10.81 |
| Library | 26 | 8.86 | 2.84 |
| Lab | 24 | 13.41 | 6.27 |
| Prison | 10 | 7.00 | 2.16 |
| Dungeon | 30 | 147.83 | 43.41 |
| Sewer | 10 | 24.83 | 4.27 |
| Cave | 24 | 67.30 | 26.03 |
| Military | 10 | 3.03 | 1.08 |
| Factory | 10 | 12.62 | 5.29 |

### Verification and tooling

- The full Node suite checked 33,969 maps. New checks cover generated catwalks, invalid sight and grid queries, marker placement, player separation and stair lighting.
- The final Chromium run passed 163 checks. The 16 full-size rendering cases ran at 55–60 FPS at 1600×900 on the test machine. The browser suite now covers text seeds, keyboard focus, idle Shift, overlapping texture loads and retries after a missing texture.
- [Benchmark instructions](DEVELOPERS.md#tests) explain how to capture a JSON file for comparison. The [level format](MAP-FORMAT.md#rooms-and-spots) explains marker coordinates.
- The design checker assumes a white background for the Surface library link, which appears on the dark page background. The contrast warning is suppressed for `public/index.html` only. The checker cannot scope the exception to a single link, so future changes to that page still need a manual contrast check.
