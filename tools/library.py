"""Builds public/library/<name>/ from library.json: python3 -I tools/library.py [cache folder] [names...]
Downloads each CC0 material from ambientCG once, and writes
  color.jpg, normal.jpg (1024 px) · orm.jpg (512 px: red = occlusion, green = roughness, blue = metal)
  glow.jpg (only if it gives off light) · ball.jpg (a preview)
Add a surface by adding a line to library.json: name: [group, label, ambientCG id, squares per repeat, options]."""
import concurrent.futures as cf, io, json, os, sys, urllib.request, zipfile
from PIL import Image, ImageStat

HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'library')
CACHE = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else '/tmp/ambientcg'
LIST = json.load(open(os.path.join(HERE, 'library.json')))

def fetch(url, path):
    if not os.path.exists(path):
        data = urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=90).read()
        with open(path + '.part', 'wb') as f: f.write(data)
        os.rename(path + '.part', path)
    return path

def make(name):
    group, label, asset, repeat, *rest = LIST[name]
    opts, out = (rest or [{}])[0], os.path.join(HERE, name)
    pack = zipfile.ZipFile(fetch(f'https://ambientcg.com/get?file={asset}_1K-JPG.zip', f'{CACHE}/{asset}.zip'))
    have = {n.rsplit('_', 1)[1][:-4]: n for n in pack.namelist() if n.endswith('.jpg')}
    image = lambda kind: Image.open(io.BytesIO(pack.read(have[kind])))
    grey = lambda kind, default: image(kind).convert('L').resize((512, 512), Image.LANCZOS) if kind in have else Image.new('L', (512, 512), default)
    os.makedirs(out, exist_ok=True)
    color = image('Color').convert('RGB')
    if opts.get('grey'):  # light grey, so a tint decides the colour
        flat = color.convert('L'); mean = ImageStat.Stat(flat).mean[0]
        color = flat.point(lambda v: max(0, min(255, round(178 + (v - mean) * 1.5)))).convert('RGB')
    color.save(f'{out}/color.jpg', quality=80, optimize=True)
    image('NormalGL').convert('RGB').save(f'{out}/normal.jpg', quality=78, optimize=True)
    Image.merge('RGB', (grey('AmbientOcclusion', 255), grey('Roughness', 200), grey('Metalness', 0))).save(f'{out}/orm.jpg', quality=80, subsampling=0, optimize=True)
    if opts.get('glow'): (image('Emission').convert('RGB') if 'Emission' in have else color).resize((512, 512), Image.LANCZOS).save(f'{out}/glow.jpg', quality=82)
    Image.open(fetch(f'https://acg-media.struffelproductions.com/file/ambientCG-Web/media/thumbnail/256-JPG-242424/{asset}.jpg', f'{CACHE}/{asset}.jpg')).convert('RGB').resize((144, 144), Image.LANCZOS).save(f'{out}/ball.jpg', quality=82)
    return f'{name:13}{asset:18}{sum(os.path.getsize(f"{out}/{f}") for f in os.listdir(out)) // 1024:5} KB  {" ".join(sorted(have))}'

os.makedirs(CACHE, exist_ok=True)
with cf.ThreadPoolExecutor(10) as pool:
    for line in pool.map(make, sys.argv[2:] or LIST): print(line, flush=True)
with open(os.path.join(HERE, 'SOURCES.txt'), 'w') as f:
    f.write('CC0 (public domain) materials from https://ambientcg.com\n' + ''.join(f'{k}: {v[2]}\n' for k, v in LIST.items()))
