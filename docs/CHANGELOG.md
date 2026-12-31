# Interior generator changes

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
