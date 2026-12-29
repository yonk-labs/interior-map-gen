# Decisions

- 2026-12-28: An interior is its own level, separate from the town map. Walking through a town door transports you to it.
- 2026-12-28: Separate tool that plugs into `../houses` (option 2 of 3): the map swaps in the same 3D view, the town stays in memory.
- 2026-12-28: The game runs in the browser.
- 2026-12-28: The door mechanic belongs to `../houses`. This project makes the levels and the walking inside them (stairs and way out included), and does not edit `houses`.
- 2026-12-28: For now, only the generator: a page like `houses` that makes random interiors. Entering and leaving through town doors is parked. When it is picked up, `houses` owns going in and this project owns coming out.
- 2026-12-28: Furniture is Matt's uploaded Meshy props first (`/data/misc/games/upload/inside-building`), then built in code or made with Meshy.
- 2026-12-28: Matt asked for a library of PBR surfaces for different looks (lava, stone, sandstone and more) with different light sources. It lives in `public/library`, all CC0 from ambientCG. Surface and light are picked separately from place and era; left alone, the era decides.
- 2026-12-28: Lamps are worked out once per level and stored in the geometry (walls block them, normal maps still respond), not run as live lights. Walking stays at 60 frames a second with any number of lamps; the cost is that lamps cannot move or flicker.
- 2026-12-28: Homes were added as a ninth place, because most town buildings are plain houses.
- 2026-12-28: Matt picks place, type (Blacksmith, Bank...) and size (small, medium, large); the seed fills in whatever is left on random. The numbers are in `SIZES` in `public/interior.js`.
- 2026-12-28: Dungeons are as big as towns: a maze of passages with rooms and open caverns set into it. Small matches a standard town map (72x52), large is about 144x104 on each of three levels.
- 2026-12-28: Offices and other buildings can be large, because these are places to battle, walk, shop and live in. Big floors are split by walls, pillars or shelves so a fight has cover, and no room is left empty (`test.js` checks that).
- 2026-12-28: Modern shops gained a Weapons Shop, a Hardware Store and a Gun Range. The range is a shop type with its own layout and sizes (looked up by name before kind).
- 2026-12-28: Matt asked for a visible grid, squares or hexes, with coordinates. The level stays a square map; hexes are laid over it, one square across, each belonging to the square under its middle.
