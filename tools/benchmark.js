// Run on both revisions with the same town checkout and Node version.
// node tools/benchmark.js > /tmp/before.jsonl  # compare with cmp or diff
const { interior, KINDS, SIZES } = require('../public/interior.js');
const { performance } = require('node:perf_hooks');

for (const kind of KINDS) {
  const large = [];
  for (const size of SIZES) {
    const place = { kind, size, era: 'modern' };
    interior({ ...place, seed: -1 }); // warm up
    for (let seed = 0; seed < 10; seed++) for (let level = 0, levels = 1; level < levels; level++) {
      const start = performance.now();
      const map = interior({ ...place, seed, level });
      const ms = performance.now() - start;
      if (size === 'large') large.push(ms);
      levels = map.levels;
      console.log(JSON.stringify(map));
    }
  }
  large.sort((a, b) => a - b);
  const mean = large.reduce((a, b) => a + b) / large.length;
  const median = (large[(large.length - 1) >> 1] + large[large.length >> 1]) / 2;
  console.error(kind, large.length, 'large floors, ms per floor, mean', mean.toFixed(2), 'median', median.toFixed(2));
}
