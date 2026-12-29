# Indoor locations

Random interiors for RPGs and tactical games: shop, restaurant, home, hotel, office, prison, dungeon, sewer and cave, in nine eras and three sizes. The companion to the [town generator](https://github.com/TheYonk/houses): a town is one map, and each interior is another.

![Nine kinds of place](docs/images/places.jpg)

## Run

`houses` must sit next to this folder.

```sh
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
