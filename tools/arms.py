#!/usr/bin/env python3
"""Makes the weapons with Meshy, from words alone. MESHY_API_KEY=... tools/arms.py [name...]   (15 credits each; tools/goods.py turns them into goods)
Words alone kept getting a few wrong. For those, `tools/arms.py --draw name...` has Meshy draw a side view first (4 credits), kept in
art-src/arms/pictures/; look at it, then make the model as usual and it is built from that picture.
Every model comes from the text below: no outside pictures, no brand names, no bought packs. art-src/arms/made.json records each one."""
import base64, io, json, os, struct, sys, time, urllib.error, urllib.request
from PIL import Image

API = 'https://api.meshy.ai/openapi/'  # https://docs.meshy.ai/api/text-to-3d.md, image-to-3d.md, text-to-image.md
WORDS, PICTURE, DRAW = API + 'v2/text-to-3d', API + 'v1/image-to-3d', API + 'v1/text-to-image'
OUT = 'art-src/arms/'
STYLE = 'Low-poly stylized game prop, clean hard-surface shapes, crisp silhouette, plain flat matte colors, no logos, no text, one single object, no stand, no hands.'
GUN = ' Straight full-length side profile, correct proportions, trigger guard and grip clearly visible.'
ARMS = {  # name: (what to ask for, faces)
    'ak': ('A rugged assault rifle with a wooden stock, wooden handguard, wooden grip and a long curved black steel magazine, dark steel receiver and barrel with a front sight.' + GUN, 900),
    'service': ('A modern black polymer semi-automatic service pistol with a square steel slide, short barrel and textured grip.' + GUN, 600),
    'sword': ('A one-handed medieval arming sword, long straight double-edged steel blade with a fuller, brass crossguard, brown leather grip, round brass pommel. Standing upright, perfectly straight.', 450),
    'm4': ('A modern black military carbine with a flat-top receiver, ribbed square handguard, slim barrel, straight-curved black magazine, collapsible stock and a small optic sight on top.' + GUN, 900),
    'barrett': ('A very large heavy sniper rifle for long range, very long thick straight barrel ending in a big arrow-shaped muzzle brake, long boxy dark grey steel receiver, large black scope on top, big box magazine, solid shoulder stock with a thick pad.' + GUN, 900),
    'uzi': ('A small boxy submachine gun shaped like a letter T: a plain rectangular steel box body, a very short stubby barrel at the front, and one vertical pistol grip exactly in the middle of the body with a long straight magazine sticking out of the bottom of that grip. Dark grey steel.' + GUN, 650),
    'smg': ('A compact police submachine gun, slim curved black magazine in front of the trigger, smooth rounded black handguard, very short barrel, solid fixed black shoulder stock joined to the body.' + GUN, 800),
    'carbine': ('A modern futuristic-looking tan desert-colored assault rifle with black barrel, black magazine, rail on top and an angular tan stock.' + GUN, 900),
    'benelli': ('A modern black semi-automatic tactical shotgun, long barrel above a tube magazine, black polymer stock with pistol grip and ghost ring sight.' + GUN, 800),
    'autoshotgun': ('A heavy combat shotgun with a huge round drum magazine hanging under the middle of the body like a big disc, thick short barrel, dark grey steel body, solid black shoulder stock.' + GUN, 900),
    'pump': ('A modern pump-action shotgun, long straight dark steel barrel above an equally long tube, a ribbed brown wooden sliding forend around the tube, smooth dark steel receiver, small round trigger guard, brown wooden shoulder stock nearly in line with the barrel.' + GUN, 700),
    'hunting': ('A bolt-action hunting rifle with a polished brown wooden full stock, long slim dark steel barrel, bolt handle and a black telescopic scope mounted on top.' + GUN, 800),
    'winchester': ('A nineteenth century old west lever-action rifle with a brown wooden straight stock, brass receiver, curved lever loop under the trigger, long octagonal dark steel barrel over a tube.' + GUN, 800),
    'shotgun': ('A break-action hunting shotgun, two long parallel dark steel barrels side by side, engraved silver steel receiver, small round trigger guard with two triggers, slim brown walnut stock and short walnut forend.' + GUN, 700),
    'revolver': ('A nineteenth century old west single-action revolver, long steel barrel, round fluted cylinder, curved brown wooden grip, exposed hammer.' + GUN, 650),
    'eagle': ('A very large heavy semi-automatic pistol with a thick triangular bright silver steel slide and barrel, black grip.' + GUN, 600),
    'm1911': ('A classic nineteen-forties army semi-automatic pistol, slim dark grey steel slide and frame, exposed hammer, brown wooden panels only on the handle.' + GUN, 600),
    'compact': ('A small compact two-tone pocket pistol, silver steel slide on a short black frame.' + GUN, 550),
    'knife': ('A military combat knife lying horizontally, black serrated clip-point steel blade, black ribbed rubber handle with small guard. Straight side profile.', 350),
    'grenade': ('A round olive green fragmentation hand grenade with segmented body, steel safety lever and pull ring. Standing upright.', 350),
    'greatsword': ('A two-handed medieval greatsword, very long wide straight steel blade, wide steel crossguard, long dark leather grip, steel pommel. Standing upright, perfectly straight.', 450),
    'katana': ('One samurai sword, drawn: a long slender gently curved single-edged polished steel blade, small round brass guard, long straight handle wrapped in bright red cord. Standing upright, side profile, only the one sword.', 450),
    'mace': ('A one-handed medieval flanged mace: a compact steel head made of six vertical blade-like fins around the top of a straight steel and wood shaft, leather-wrapped grip at the bottom. Standing upright, perfectly straight.', 450),
    'spear': ('One long medieval infantry spear: one thin perfectly straight vertical wooden pole with one leaf-shaped steel spearhead on top.', 300),
    'buckler': ('A round medieval wooden shield, bright red painted planks, steel rim with rivets and a domed steel boss in the middle. Seen from the front, standing upright.', 450),
    'bow': ('A wooden medieval longbow, slim curved brown wooden bow with leather-wrapped grip and a straight taut pale bowstring from tip to tip. Standing upright, side profile, no arrow.', 400),
    'crossbow': ('A medieval hunting crossbow, viewed from directly above and standing on its butt end: a thick short brown wooden stock running vertically, a wide curved steel bow mounted across the top like a letter T, a taut pale string between the bow tips, steel foot stirrup at the very top, trigger lever.', 600),
    'dagger': ('A medieval dagger, short straight double-edged steel blade, brass crossguard, dark leather grip, brass pommel. Standing upright, perfectly straight.', 400),
    'blaster': ('A science fiction laser rifle, white and dark grey angular body with bright orange accent panels, thick short barrel, solid stock.' + GUN, 700),
    'blaster2': ('A science fiction plasma rifle with a rounded white body, dark grey grip, bright orange glowing coils around the barrel and a compact stock.' + GUN, 700),
    'blaster3': ('A science fiction energy shotgun, chunky dark grey body, wide double barrel, bright orange power cell on top, short stock.' + GUN, 700),
    'sidearm': ('A science fiction laser pistol, sleek white body, dark grey grip, bright orange stripe along the barrel.' + GUN, 500),
    'sidearm2': ('A chunky science fiction energy pistol, dark grey angular body with a bright orange battery cell and a wide square barrel.' + GUN, 500),
    'axe': ('A one-handed medieval battle axe, a single curved bearded steel blade on a straight wooden haft with a leather-wrapped grip. Standing upright, perfectly straight.', 450),
}

DRAWN = {  # what to draw, for the few that words alone get wrong
    'shotgun': 'a classic side-by-side double-barreled hunting shotgun seen exactly from its left side, muzzle pointing left. Two long dark steel barrels, plain silver steel receiver, two triggers in one trigger guard, brown walnut stock and short forend',
    'autoshotgun': 'a heavy modern combat shotgun seen exactly from its left side, muzzle pointing left. Dark grey steel body, thick barrel, one round drum magazine under the receiver in front of the trigger, black pistol grip, solid black shoulder stock',
    'm1911': 'a classic nineteen-forties army semi-automatic pistol seen exactly from its left side, muzzle pointing left. Slim dark grey steel slide and frame, exposed hammer, brown wooden panel only on the handle',
    'blaster': 'a science fiction laser rifle seen exactly from its left side, muzzle pointing left. Chunky simple shapes, each part one plain color: smooth white main body, dark grey barrel, dark grey grip and trigger guard, dark grey stock, one bright orange block-shaped power cell on top',
    'katana': 'one single samurai sword standing vertically with the blade up and the handle at the bottom, seen from the side. Long slender gently curved polished steel blade, small round brass guard, long handle wrapped in bright red cord',
}

def slim(src, dst, px=512):
    """The same model with a small JPEG texture: 4 MB becomes about 100 KB, small enough to keep with the project."""
    b = open(src, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j, data = json.loads(b[20:20 + n]), b[28 + n:]
    parts = [data[v.get('byteOffset', 0):][:v['byteLength']] for v in j['bufferViews']]
    for im in j['images']:
        pic, f = Image.open(io.BytesIO(parts[im['bufferView']])).convert('RGB'), io.BytesIO()
        pic.thumbnail((px, px)); pic.save(f, 'JPEG', quality=88); parts[im['bufferView']] = f.getvalue(); im['mimeType'] = 'image/jpeg'
    out = b''
    for v, part in zip(j['bufferViews'], parts): v['byteOffset'], v['byteLength'] = len(out), len(part); out += part + b'\0' * (-len(part) % 4)
    j['buffers'] = [{'byteLength': len(out)}]; head = json.dumps(j, separators=(',', ':')).encode(); head += b' ' * (-len(head) % 4)
    open(dst, 'wb').write(struct.pack('<4sIIII', b'glTF', 2, 28 + len(head) + len(out), len(head), 0x4E4F534A) + head + struct.pack('<II', len(out), 0x004E4942) + out)

def call(url, body=None):
    req = urllib.request.Request(url, data=body and json.dumps(body).encode(), headers={'Authorization': 'Bearer ' + os.environ['MESHY_API_KEY'], 'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=60) as r: return json.load(r)
    except urllib.error.HTTPError as e:
        if e.code == 429: time.sleep(5); return call(url, body)  # its queue is full
        sys.exit(f'{e.code} {e.read().decode()[:400]}')

def wait(asked):
    """Yields (name, finished task) as each is done. asked: {name: (address, task id)}"""
    while asked:
        time.sleep(5)
        for n, (where, task) in list(asked.items()):
            t = call(f'{where}/{task}')
            if t['status'] not in ('SUCCEEDED', 'FAILED', 'CANCELED'): continue
            del asked[n]
            print(n, t['status'], t.get('consumed_credits'), (t.get('task_error') or {}).get('message', ''), flush=True)
            if t['status'] == 'SUCCEEDED': yield n, t

if __name__ == '__main__':
    for d in ('raw', 'pictures'): os.makedirs(OUT + d, exist_ok=True)
    book = json.load(open(OUT + 'made.json')) if os.path.exists(OUT + 'made.json') else {}
    if sys.argv[1:2] == ['--draw']:
        look = 'Low-poly stylized 3D game prop, crisp silhouette, plain flat matte colors, whole object visible with a wide margin, plain white background, no text, no logo, no shadow: '
        for n, t in wait({n: (DRAW, call(DRAW, {'ai_model': 'nano-banana-3', 'prompt': look + DRAWN[n], 'aspect_ratio': '1:1'})['result']) for n in sys.argv[2:]}):
            pic = Image.open(io.BytesIO(urllib.request.urlopen(t['image_urls'][0]).read())).convert('RGB'); pic.thumbnail((1024, 1024)); pic.save(f'{OUT}pictures/{n}.jpg', quality=90)
        sys.exit()
    asked = {}
    for n in sys.argv[1:] or [n for n in ARMS if n not in book]:
        words, faces = ARMS[n]; pic = f'{OUT}pictures/{n}.jpg'; drawn = os.path.exists(pic)
        source = {'image_url': 'data:image/jpeg;base64,' + base64.b64encode(open(pic, 'rb').read()).decode()} if drawn else {'prompt': f'{words} {STYLE}'}
        where = PICTURE if drawn else WORDS
        asked[n] = (where, call(where, {**source, **({'model_type': 'smart-topology'} if drawn else {}), 'ai_model': 'meshy-t2.5', 'topology': 'triangle', 'target_polycount': faces, 'should_texture': True, 'texture_model': 'meshy-n1', 'target_formats': ['glb']})['result'])
    for n, t in wait(asked):
        urllib.request.urlretrieve(t['model_urls']['glb'], f'{OUT}raw/{n}.glb'); slim(f'{OUT}raw/{n}.glb', f'{OUT}{n}.glb')
        drawn = os.path.exists(f'{OUT}pictures/{n}.jpg')
        book[n] = {'by': 'Meshy meshy-t2.5 + meshy-n1', 'task': t['id'], 'date': time.strftime('%Y-%m-%d'), **({'picture': f'pictures/{n}.jpg, drawn by Meshy nano-banana-3', 'prompt': DRAWN[n]} if drawn else {'prompt': f'{ARMS[n][0]} {STYLE}'})}
        json.dump(dict(sorted(book.items())), open(OUT + 'made.json', 'w'), indent=1)
