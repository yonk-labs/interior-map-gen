// Emit the headless ESM source consumed by Xcartridge's map copier.
// This reads only the specified builders and never writes into the SDK.
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const self = fileURLToPath(import.meta.url);

export function xcartSource(dir = join(dirname(self), '../public'), repairs = []) {
  const read = name => readFileSync(join(dir, name + '.js'), 'utf8');
  const core = read('interior');
  const from = core.indexOf('const DIRS = '), end = core.indexOf('\nif (node) {\n  Object.assign(api,');
  if (from < 0 || end <= from) throw Error('Review interior.js module boundaries');
  let generator = core.slice(from, end).replace(" window: [1, 1, 'wall']", " 'window': [1, 1, 'wall']");
  for (const [before, after] of repairs) {
    if (generator.split(before).length !== 2) throw Error('Review Xcart room repair: ' + before);
    generator = generator.replace(before, () => after);
  }
  const factory = name => {
    const text = read(name), start = text.indexOf('\n})(({ ');
    if (start < 0 || !text.trim().endsWith('});')) throw Error('Review ' + name + ' module boundaries');
    return text.trimEnd().slice(start + 4, -2);
  };
  const looks = read('looks');
  const names = key => {
    const match = looks.match(new RegExp('const ' + key + ' = \\{([\\s\\S]*?)\\n\\};'));
    if (!match) throw Error('Review looks.js ' + key);
    const ids = [...match[1].matchAll(/^  (\w+):/gm)].map(m => m[1]);
    if (!ids.length) throw Error('Missing ' + key);
    return JSON.stringify(Object.fromEntries(ids.map(k => [k, true])));
  };
  const source = `import { T as t, WALKABLE as walkable, lineOfSight as sight } from './town.js';
${generator}
const townRules = { T: t, WALKABLE: walkable };
const { path, navigation, bundle, journey, design, closed, interact } = (${factory('navigation')})(api, townRules);
const { readGame } = (${factory('files')})({ ...api, navigation, path }, townRules,
  { SURFACES: ${names('SURFACES')}, LAMPS: ${names('LAMPS')} });
export { interior, sees, litFrom, PIECES, NAMES, KINDS, ERA_LIST, SIZE_LIST, ARTS, drawnEra, period, trade, DIRS,
  doorFrame, path, navigation, bundle, journey, design, closed, interact, readGame };
`;
  if (/\b(require\(|import\(|fetch\(|(module|window|document)\.)/.test(source.replace(/\/\/[^\n]*/g, ''))) throw Error('Unexpected runtime dependency');
  return source;
}
if (process.argv[1] && resolve(process.argv[1]) === self) process.stdout.write(xcartSource(process.argv[2]));
