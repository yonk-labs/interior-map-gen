# Interior map generator

Random interiors for RPGs and tactical games: shop, restaurant, home, hotel, office, library, science lab, prison, dungeon, sewer and cave, in ten eras, three sizes and four art styles: realistic, comic, 1980s cartoon and modern toon. The companion to the [town generator](https://github.com/Yonk-labs/exterior-map-gen): a town is one map, and each interior is another.

**Try it:** https://yonk.dev/interior-map-gen/

![Eleven kinds of place](docs/images/places.jpg)

![The same rooms in the four art styles](docs/images/styles.jpg)

## Run

It uses the town generator's code and textures, so the town must sit next to this folder and be called `houses`.

```sh
git clone https://github.com/Yonk-labs/exterior-map-gen.git houses
git clone https://github.com/Yonk-labs/interior-map-gen.git
cd interior-map-gen
python3 -m http.server 8091 --directory public
```

Open `http://localhost:8091/`. No build step, and nothing is loaded from the internet.

```js
const map = indoors.interior({ kind: 'shop', name: 'Smithy', size: 'small', era: 'medieval', seed: 42 });
```

## Docs

- [Guidebook](docs/GUIDE.md): every control, place, type and size, walking, links, quality
- [Developer guide](docs/DEVELOPERS.md): using it in a game, offline copies, tests, adding things, licences
- [Level format](docs/MAP-FORMAT.md): what a level contains
- [Decisions](DECISIONS.md)

## License

MIT, see `LICENSE`. Bundled third-party files keep their own terms: the ambientCG surfaces and Kenney models (CC0). The [developer guide](docs/DEVELOPERS.md#licences) lists everything.
