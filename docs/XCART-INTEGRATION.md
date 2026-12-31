# Xcart handoff for indoor maps

This is the integration checklist for Xcartridge. It covers the generator fixes in `f34831e`, navigation in `3b77c54`, and the authoring release that contains this document. The reference consumer was the local Xcartridge checkout at `703562e` (0.6.33). The changes live in this repository. The SDK still needs to import and expose them.

## Recommended first merge

Start with the headless generator in `packages/place-maps`. Keep the existing street simulation, controller, camera, save IDs and actor placement. Adopt the renderer separately once the SDK has passed its place and travel tests.

1. Pin this repository and the matching exterior builder revision in the SDK's import record. Keep the existing MIT notices and asset notices. Run the import on a branch with a clean working tree because the SDK copier replaces generated files.
2. Use [tools/xcart-source.mjs](../tools/xcart-source.mjs) in the generator section of `tools/sdk/import-maps.mjs`. The old exact replacement for the end of `interior.js` will fail. The generator now attaches two additional modules under Node. The helper emits one headless ESM source string, imports the SDK's sibling `./town.js`, removes the browser and CommonJS wrappers, and includes the known light and surface names. It has no rendering dependencies.
3. Keep the SDK's current `ROOM_REPAIRS` for the Japanese library seat and large gun range. Pass them to the helper exactly once. Keep `free()`, the existing header and the write to `place-maps/src/interior.ts`. Replace the entire old `const interior = free(...port(...))` expression with the following code. Add `pathToFileURL` to the existing `node:url` import.

```js
const adapter = pathToFileURL(join(insides, '..', 'tools', 'xcart-source.mjs'))
const { xcartSource } = await import(adapter.href)
const interior = free('interior.js', xcartSource(insides, ROOM_REPAIRS))
```

Use a trusted pinned checkout for that import. For a manual review from the indoor repository, run `node tools/xcart-source.mjs > /tmp/interior.mjs`. The CLI omits the SDK repairs. The helper's default directory is this repository's `public/`. Inputs are `interior.js`, `navigation.js`, `files.js` and `looks.js`. Keep `town.ts`'s exports of `T`, `WALKABLE` and `lineOfSight`. The helper preserves the SDK's existing `ERA_LIST` and `SIZE_LIST` export names.

**Important** — The stock SDK command also rebuilds the renderer. Update the renderer replacements below before running that full command. A headless-only import can write the helper result plus the SDK's existing header to a scratch copy of `interior.ts` and test it first. Keep changes in the copier so the next refresh reproduces the result.

Run this check from the indoor repository before the copy. Supply the path to your trusted generated SDK town module. It runs the emitted ESM against a temporary copy of that module and compares the sample bundle with the Node generator.

```sh
node tools/xcart-test.mjs /path/to/xcartridge/packages/place-maps/src/town.ts
```

## Where the SDK should connect

| SDK location | Change |
|---|---|
| `packages/place-maps/src/places.ts` · `PlaceAsk` | Add optional `entrance`, `rooms`, `floors`, `locks`, `secret`, `traps`, `enemies`. Validate these at the SDK boundary. Leave them absent on existing cartridges. |
| `PlaceMap` | Add optional `events` and room flag `secret`. The existing `look` corresponds to the generator's `surface`. Convert these at the file boundary. Preserve existing `light`, `art`, deck and spawn handling. |
| `placeAt(region, doorId, level)` | Change the local `const build = interior as ...` binding to use the imported `design` function for authored options. Keep the town era, logical door ID, request seed, cache and factory era check. Call `navigation(map)` after `cleared()` or other terrain edits. Cache the result per actual map. Invalidate it on edits. |
| `mapAt`, `enterPlace`, `takeExit` | Continue using these for transitions. The new route describes movement. Only the game should switch scenes. Keep the town outside the floor array. |
| `walkable`, `floorAt`, `walkWay`, `reachable` | For interiors apply `closed(map, x, y)` to integer ground cells. Test the collision footprint when moving continuously. Keep the outdoor rules and existing continuous stair height calculations. Use `path` for square routes and `journey` for multiple floors. |
| `canSee` | Keep the SDK's height conversion. Catwalk visibility now passes dimensions along with deck tiles. Preserve town-specific sight checks. |
| `thingsIn` and saved leftovers | Preserve old IDs. Use navigation IDs as secondary references. Add deck spots and event items explicitly. An anchored chest can already be represented by a loot spot. Use its prop reference to avoid awarding it twice. |
| `packages/place-maps/src/index.ts` | Export typed SDK wrappers from `places.ts`. Avoid a second wildcard export that could collide with SDK constants. |

The existing SDK caches a map by door and level. If an author replaces a map in a running game, invalidate that cache or create a new region before looking it up again. Keep the original floor data for existing saves. Regeneration now corrects some bed, loot, prison guard and overlapping encounter coordinates. Never silently convert a saved coordinate ID into a new ID by array index.

## Calls and coordinates

```ts
type Cell = [number, number] | [number, number, true]
type Step = [number, number, number] | [number, number, number, true]
type EventSquare = { type: 'key' | 'lock' | 'secret' | 'trap', x: number, y: number, used?: boolean }
```

- A cell contains integer x and y, with `true` for the catwalk. Convert SDK actor positions using `Math.floor`. Convert a cell back to its centre with `x + 0.5, y + 0.5`. Indoor cells are already at the SDK's indoor scale. In SDK coordinates z is foot height. A browser Walk pose uses x and z on the plane, y for height, and a different yaw convention. Keep `TURN_YAW` in the SDK.
- A step prepends the level number to a cell. `path(map, from, to, { blocked })` returns cells. `journey({ floors }, from, to, { blocked })` returns steps. Both include endpoints and return null if the route fails. The optional predicate receives x, y and a boolean deck flag. Journey supplies the level as its fourth argument. Do not block the moving actor's own start.
- Routes follow square neighbours. The jump from a steel stair's foot to its head costs one move. Interpolate along that lane using the game's existing movement code. On a floor change the route lists the exit, then the matching arrival stand. Call `takeExit` once. A street exit ends the indoor route.
- `navigation(map)` describes static connectivity with doors passable. Its door records include current closure when events exist. Use live path checks for actual permission to move. An area can represent part of a room, a doorway, an unnamed corridor or the deck. Store `doorId + '/' + record.id` for new local references, including a region ID if several regions share a save.
- A spot's `target` is a reachable square on or beside the object. It can be null. Skip unavailable interactions or use the game's own reach rules. The actor's visual seat and a suitable interaction square can differ. See the [record reference](MAP-FORMAT.md#navigation-and-all-floor-exports).

## Dungeon rules and saves

```js
const options = { kind: 'dungeon', size: 'small', era: 'modern', seed: 7,
  floors: 3, rooms: 5, enemies: 9, locks: 2, traps: 4, secret: true }
const game = bundle(options)
const first = game.floors[0]
const key = first.events.find(e => e.type === 'key')
const approach = path(first, first.players[0], [key.x, key.y])
// After the actor really reaches the last cell in approach
const pickedUp = interact(first, approach.at(-1))
const save = JSON.stringify(game)
const restored = readGame(save).floors
```

Call `interact(map, cell)` once on entering a ground square. A key opens all locks on that floor. A trap marks itself spent. The return value is the changed event or null. Award inventory, damage, sound and messages in the game. For an explicit search call `interact(map, cell, true)` to reveal one adjacent secret door. The mutation sets `used: true` and refreshes attached navigation. Drop any separately cached paths. Do not run interaction during speculative pathfinding. The routing functions respect the current doors and never spend a key or plan a pickup automatically.

Persist changed events by region, door, level, type and square, or save the full bundle. `readGame(jsonOrObject)` returns `{single, floors}`, validates saved data and rebuilds navigation. This wrapper is for consumption. For a complete save emit `{format:'indoors', version:1, tileNames, floors}`. A single imported upper floor retains its original level number. Prevent travel to missing floors. Keep a failed import separate from the active region.

Building entrances accept `S`, `W`, `N`, `E` and rotate the entire building. Determine the compass edge using the exterior door's outward normal, then use the same setting on every floor. Dungeon room counts exclude caverns, with bounds 5–7, 5–12 and 5–22 for small, medium and large. Dungeon floors range from 1 to 5. Per-floor bounds are 0–12 locks, 0–100 traps and 0–100 ordinary enemies. Bosses remain separate. An impossible request throws. Surface the error to the author.

## Renderer copier changes

The 0.6.33 importer checks for each source string exactly once. Review these anchors in `tools/sdk/import-maps.mjs` against the pinned files before rebuilding the 3D package.

- **Door swing.** Retain the new `d.gate && !d.gate.used` guard before calling the SDK's optional `at.open` function. Preserve the outside door guard. Include `doorFrame` in the headless exports because the renderer uses it for the frame direction and barred doors.
- **Comic loading.** Replace the new whole `async function drawing()` with the SDK's bundled equivalent `async function drawing() { comic ||= comicRooms(world) }`. Remove the old dynamic-import line substitution. Keep the existing shader clipping, model override and art path edits.
- **Texture promises.** The old `pending.push(...)` edit is incompatible. `pending` is a WeakMap keyed by the cloned material. If keeping the SDK's lazy `world.quality(quality, false)`, store the promise with `pending.set(made, promise)`. Copy the dressed street maps into that clone before resolving. Evict the failed clone from `surfaces` on rejection. Do not dispose textures borrowed from the town. The viewer already waits on each group's materials.
- **Comic targets.** Remove the old replacements for `leave()` and zero-size shadow cleanup. These are upstream. The new `print` body releases the proof target when Noir stops. If the SDK defers exposure, keep that cleanup and evaluate its exposure function only after the no-style return. Keep the SDK's desired quality policy alongside the new `!inked()` condition for proof MSAA.
- **Host lifecycle.** The final registration now includes `dispose` and `LIGHTS`. Update the SDK's `shownNow` capture there and verify it was actually inserted. In `packages/place-view/src/view.ts`, the SDK already calls `keep()`, detaches the town group, restores it in `back()`, then calls `engine.freeRoom()`. Keep that ownership. A compatible pass-only release inside the ported view closure can call `comic?.leave()` and clear `shown`, `owned`, `host` and `doors` after the SDK drops the room. Also clear any active Noir proof via `comic?.print(null, ...)` using the signature you ported. Do not wire the SDK's post-restore `freeRoom()` to the standalone `dispose()`. That would overwrite the street you just restored. Full standalone teardown belongs before a host takes its scene back. The camera stub needs a cloneable target and a camera with `clone` and `copy`.
- **Input.** Skip the demo's `index.html`, `walk.js`, `grid.js` and `export.js` in the headless package. Xcart already owns input, its grid and its street handoff. The standalone page uses an optional `out(exit)` on E. Connect the equivalent game action to `takeExit(region, spot, 'out')`.

## Acceptance checks

1. Run the indoor repo's `node tools/design-test.js`, `node tools/navigation-test.js` and `node test.js 1 general`. Run the SDK's place-map tests and renderer smoke tests after copying.
2. For a modern medium factory with seed 7, the first deck guard has a 59-move route from player 1. Both stair lanes work up and down. Repeat after each compass rotation.
3. Use the three-floor dungeon above. Verify each floor has five built rooms plus caverns and nine ordinary enemies. The key must be reachable before opening locks. Verify the lock, trap and secret states survive saving, restoring and going upstairs and back.
4. Load a pre-update save with a seated character and a claimed chest. Confirm claimed loot stays claimed. Check an upper-floor single file, malformed JSON and an unknown version.
5. Test street → room → street twice in realistic, comic and Noir. Verify the original camera, fog, input and town group survive. Check a failed texture load followed by retry, and a canceled build during travel.

The helper was exercised with a scratch copy of the SDK's `town.ts`, with and without its two existing repairs. Both variants passed the factory and dungeon examples. The complete SDK importer, SDK build, save migration and integrated renderer remain consumer-side work.
