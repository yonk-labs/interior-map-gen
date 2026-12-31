// Optional argument: path to a generated Xcart place-maps/src/town.ts.
// Its current generated source is valid JS. Work on a private copy.
import { strict as assert } from 'node:assert';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { xcartSource } from './xcart-source.mjs';
import source from '../public/interior.js';

const dir = mkdtempSync(join(tmpdir(), 'indoor-esm-'));
try {
  const town = process.argv[2] ? readFileSync(process.argv[2], 'utf8') :
    `import town from '${new URL('../public/houses/town.js', import.meta.url)}';
     export const { T, WALKABLE, lineOfSight } = town;`;
  writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
  writeFileSync(join(dir, 'town.js'), town);
  writeFileSync(join(dir, 'interior.js'), xcartSource());
  const maps = await import(pathToFileURL(join(dir, 'interior.js')));
  const factory = maps.design({ kind: 'factory', size: 'medium', era: 'modern', seed: 7 });
  const guard = maps.navigation(factory).spots.find(s => s.type === 'guard' && s.up);
  assert.equal(maps.path(factory, factory.players[0], guard.target).length - 1, 59);
  const options = { kind: 'dungeon', size: 'small', era: 'modern', seed: 7, rooms: 5,
    floors: 3, secret: true, locks: 2, traps: 4, enemies: 9, surface: 'lava', light: 'torch' };
  const game = maps.bundle(options);
  assert.deepEqual(game, source.bundle(options));
  const saved = maps.readGame(game);
  for (const floor of saved.floors) {
    const key = floor.events.find(e => e.type === 'key');
    const route = maps.path(floor, floor.players[0], [key.x, key.y]);
    assert.equal(maps.interact(floor, route.at(-1)), key);
  }
  assert(maps.journey(saved, [0, ...saved.floors[0].players[0]], [2, ...saved.floors[2].players[0]]));
  console.log('Xcart source parity, catwalk, key and floor travel passed');
} finally {
  rmSync(dir, { recursive: true, force: true });
}
