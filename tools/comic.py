"""Builds the drawn styles, public/comic/, cel/ and toon/, from painted tiles.
  python3 -I tools/comic.py comic [folder with name.png files] [names...]
  python3 -I tools/comic.py sheets FOLDER      writes the comic tiles as six sheets, for an image model to repaint in another style
  python3 -I tools/comic.py cel|toon [FOLDER]  cuts the repainted sheets, sheet0.png to sheet5.png
Each painting is cut where its pattern repeats and joined along the least visible seam, so it tiles without a line.
Then STYLE.json is written: which drawn tile stands in for each surface, and the colour that surface has in that style.
Add a tile by painting it (art-src/STYLE/prompts.json says how the others were asked for) and adding a line to TILES and SHEETS."""
import colorsys, json, os, sys
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OVERLAP = 40
# tile: [squares per repeat, keeps its own colours, the surfaces it stands in for]
TILES = {
    'planks': [3.2, 0, 'oak pine boards slats'], 'oldplanks': [3, 0, 'oldplanks darkboards planks timber bark thatch'],
    'herringbone': [3.4, 0, 'herringbone'], 'parquet': [3.2, 0, 'parquet'],
    'smalltile': [4, 0, 'whitetile smalltile dirtytile blacktile mosaic ceramic hex tile panelceiling'], 'panel': [2.8, 0, 'steel hexplate metal graphite composite gold solar copper'],
    'rustplate': [4, 1, 'rustplate rust chipped'], 'tread': [3, 0, 'rustgrate corrugated'],
    'stoneblock': [4, 0, 'stoneblock ashlar sandstone sandtile'], 'brick': [3, 0, 'redbrick brick sandbrick'],
    'cobble': [4, 0, 'cobble setts gravel'], 'paving': [4.5, 0, 'paving stone stonewall drystone rubble slate basalt mosspaving'],
    'rock': [4.5, 0, 'rock bluerock strata redrock sandstrata goldrock mossrock obsidian'], 'dirt': [4.5, 0, 'dirt soil sand mud asphalt'],
    'marble': [4, 0, 'marble blackmarble chessmarble travertine jade redonyx granite'], 'concrete': [5, 0, 'concrete terrazzo peeling'],
    'carpet': [4, 0, 'carpet'], 'tatami': [4, 1, 'tatami'], 'moss': [4.5, 1, 'moss mosswall greenwall grass foliage'],
    'lava': [4.5, 1, 'lava lavacrust embers magma cinder'], 'ice': [4.5, 1, 'ice glacier'], 'water': [4, 0, 'water'],
}
FLAT = 'smooth wallpaper plaster snow'.split()  # walls: plain colour, like the page
WIDE = {'panelceiling': 7, 'travertine': 5}  # drawn larger or smaller than the tile's usual size
PALE = {'tatami': 0.6, 'smalltile': 0.3, 'oldplanks': 0.8}  # repainted stronger than straw, white tiles and tintable wood should be
FINE = {('toon', 'carpet'): 1.6, ('cel', 'carpet'): 2.4}  # tiles whose brush strokes are bigger in one style

# What each style does to a photograph's colour: [lightness times, plus, strength times, at most]
STYLES = {'comic': [1.12, 0.1, 1.2, 0.6], 'cel': [1.1, 0.1, 1.35, 0.62], 'toon': [1.1, 0.13, 1.5, 0.7]}
# Repainted four at a time, so they match. Each shows PERIOD pixels of its tile and then the start of it again, to join by.
SHEETS, CELL, PERIOD, EDGE = ['planks oldplanks herringbone parquet', 'brick stoneblock cobble paving', 'smalltile marble panel tread', 'rock dirt moss ice', 'rustplate lava water concrete', 'carpet tatami'], 1024, 900, 10

def repeat(a, period=None):
    """Where the pattern repeats across: [start, period] that make the two ends most alike. A known period is only fine-tuned."""
    n, s = a.shape[1], 4
    small = np.asarray(Image.fromarray(a).convert('L').resize((n // s, a.shape[0] // s), Image.BOX), float)
    m, o, best = small.shape[1], OVERLAP // s, (1e9, 0, 0)
    for p in range(m // 2, m - o + 1) if not period else range(period // s - 5, period // s + 6):
        d = np.abs(small[:, p:] - small[:, :m - p]).mean(0)  # each column against the one a period away
        run = np.convolve(d, np.ones(o) / o, 'valid')
        i = int(run.argmin())
        best = min(best, (run[i] + 6 * (m - p) / m, i, p))  # a longer repeat is worth a slightly worse match
    return best[1] * s, best[2] * s

def join(a, known=None):
    """Makes the picture repeat across, cutting through the overlap where the two ends differ least."""
    start, period = repeat(a, known)
    out = a[:, start:start + period].copy()
    end, begin = a[:, start + period:start + period + OVERLAP].astype(int), out[:, :OVERLAP].astype(int)
    cost = np.abs(end - begin).sum(2).astype(float)
    for y in range(1, len(cost)):
        near = np.pad(cost[y - 1], 1, constant_values=1e9)
        cost[y] += np.minimum(np.minimum(near[:-2], near[1:-1]), near[2:])
    x = int(cost[-1].argmin())
    for y in range(len(cost) - 1, -1, -1):
        out[y, :x] = end[y, :x]
        lo = max(0, x - 1)
        if y: x = lo + int(cost[y - 1][lo:x + 2].argmin())
    return out

def bricks(a):
    """How brick-red each pixel is, 0 for mortar and ink."""
    return np.clip(((a.max(2) - a.min(2)) / np.maximum(a.max(2), 1) - 0.25) / 0.25, 0, 1)[..., None]

def recut(sheet, i, name):
    """One tile out of a repainted sheet."""
    x, y = i % 2 * CELL, i // 2 * CELL
    cell = sheet.crop((x + EDGE, y + EDGE, x + CELL - EDGE, y + CELL - EDGE))
    slow = np.asarray(cell.filter(ImageFilter.GaussianBlur(90)), float)  # paint that drifts lighter across the cell would show at the join
    a = np.clip(np.asarray(cell) * (slow.mean((0, 1)) / slow), 0, 255).astype(np.uint8)
    a = join(join(a, PERIOD).transpose(1, 0, 2), PERIOD).transpose(1, 0, 2)
    if name == 'brick':  # as in the comic: pale enough to tint
        v = a.astype(float); red = bricks(v)
        a = np.clip(v * (np.array([205, 149, 123]) / np.median(v[red[..., 0] > 0.9], 0)) ** red, 0, 255).astype(np.uint8)
    return ImageEnhance.Color(Image.fromarray(a).resize((1024, 1024), Image.LANCZOS)).enhance(PALE.get(name, 1))

def seamless(path, name):
    a = np.asarray(Image.open(path).convert('RGB'))
    a = join(a)
    if name == 'oldplanks':  # every board ends in the same place: slide the six rows apart
        h = a.shape[0] / 6
        a = np.concatenate([np.roll(a[round(i * h):round((i + 1) * h)], int(a.shape[1] * (i * 0.381966 % 1)), 1) for i in range(6)])
    else: a = join(a.transpose(1, 0, 2)).transpose(1, 0, 2)
    if name == 'brick':  # painted far redder than any brick here: pale the bricks, or tinting them turns the grey mortar blue
        v = a.astype(float)
        a = np.clip(v * np.array([0.96, 2.35, 2.75]) ** bricks(v), 0, 255).astype(np.uint8)
    return Image.fromarray(a).resize((1024, 1024), Image.LANCZOS)

def paint(rgb, style):
    """A photograph's average colour as the style would paint it: brighter and stronger, but never garish."""
    h, l, s = colorsys.rgb_to_hls(*[v / 255 for v in rgb]); times, plus, strong, most = STYLES[style]
    return [round(v * 255) for v in colorsys.hls_to_rgb(h, min(0.88, l * times + plus), min(most, s * strong))]

hexed = lambda rgb: '#%02x%02x%02x' % tuple(int(v) for v in rgb)
def photo(name):
    for folder in ('library', 'textures'):
        path = os.path.join(ROOT, 'public', folder, name, 'color.jpg')
        if os.path.exists(path): return Image.open(path).convert('RGB').resize((1, 1), Image.BOX).getpixel((0, 0))

if __name__ == '__main__':
    style, folder = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None  # no folder: only the json
    OUT = os.path.join(ROOT, 'public', 'comic' if style == 'sheets' else style)
    if style == 'sheets':
        for n, names in enumerate(SHEETS):
            sheet = Image.new('RGB', (CELL * 2, CELL * 2))
            for i, name in enumerate((names.split() * 2)[:4]):
                tile = np.asarray(Image.open(f'{OUT}/{name}.jpg').resize((PERIOD, PERIOD), Image.LANCZOS))
                sheet.paste(Image.fromarray(np.tile(tile, (2, 2, 1))[:CELL, :CELL]), (i % 2 * CELL, i // 2 * CELL))
            sheet.save(f'{folder}/sheet{n}.jpg', quality=92)
        sys.exit()
    os.makedirs(OUT, exist_ok=True)
    save = lambda picture, name: picture.save(f'{OUT}/{name}.jpg', quality=84, optimize=True)
    if folder and style == 'comic':
        for name in sys.argv[3:] or TILES: save(seamless(os.path.join(folder, name + '.png'), name), name)
    elif folder:
        for n, names in enumerate(SHEETS):
            sheet = Image.open(f'{folder}/sheet{n}.png').convert('RGB')
            for i, name in enumerate(names.split()): save(recut(sheet, i, name), name)
    tiles, surfaces = {}, {}
    for name, (squares, own, stands) in TILES.items():
        px = np.asarray(Image.open(f'{OUT}/{name}.jpg')).reshape(-1, 3)
        tiles[name] = [FINE.get((style, name), squares), hexed(np.median(px[px.sum(1) > 200], 0))]  # its main colour, ink left out
        for s in stands.split(): surfaces[s] = [name] if own else [name, hexed(paint({'metal': (150, 158, 168), 'water': (150, 170, 182)}.get(s) or photo(s), style))]
    for s in FLAT: surfaces[s] = [None, hexed(paint(photo(s), style))]
    surfaces['check'] = [None, '#f4f1ea']  # chequered floors: two flat tints
    for s, squares in WIDE.items(): surfaces[s].append(squares)
    json.dump({'tiles': tiles, 'surfaces': surfaces}, open(f'{OUT}/{style}.json', 'w'), indent=1)
    print(f'{len(tiles)} tiles for {len(surfaces)} surfaces, {sum(os.path.getsize(f"{OUT}/{f}") for f in os.listdir(OUT)) // 1024} KB')
