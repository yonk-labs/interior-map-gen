# blender -b --python tools/props.py -- [folder] [--low] : Meshy downloads -> public/models/*.glb
# Each model ends up 1 unit wide along X, centred, standing on y=0, front towards +Z, with a 512px colour texture.
import bpy, glob, mathutils, os, sys
NAMES = {  # short name: text in the download's file name
    'counter50': '1950s_sales_counter', 'counter90': '1990s_sales_counter', 'countermodern': 'modern_sales_counter',
    'counterfeudal': 'feudal_sales_counter', 'countervictorian': 'victorian_sales_counter',
    'bardiner': '1950s_diner_bar', 'bartavern': 'medieval_tavern_bar', 'barsaloon': 'western_saloon_bar', 'barcocktail': 'modern_cocktail_bar',
    'shelf50': '1950s_store_shelves', 'shelfmodern': 'modern_store_shelves', 'shelfmarket': 'supermarket_shelves',
    'chairdiner': 'diner_chair', 'tablediner': 'diner_table', 'tablewood': 'old_wooden_table', 'benchmodern': 'modern_bench',
}
LOW = '--low' in sys.argv  # simpler models for phones, in public/models/low
MOST, SIDE, OUT = (450, 256, 'public/models/low') if LOW else (2500, 512, 'public/models')  # triangles, texture size: a shop can hold dozens
src = next((a for a in sys.argv[sys.argv.index('--') + 1:] if a != '--low'), None) if '--' in sys.argv else None
src = src or '/data/misc/games/upload/inside-building'
os.makedirs(OUT, exist_ok=True)
for name, key in NAMES.items():
    found = [f for f in glob.glob(src + '/*.glb') if '_AI_' + key in f]
    if not found:
        print('MISSING', name)
        continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=found[0])
    o = next(o for o in bpy.context.scene.objects if o.type == 'MESH')
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if name == 'tablewood':  # a stray spike sticks out past the table top
        xs = sorted(v.co.x for v in o.data.vertices)
        edge = xs[len(xs) // 100]
        import bmesh
        m = bmesh.new()
        m.from_mesh(o.data)
        spike = [v for v in m.verts if v.co.x < edge - 0.03]
        print('SPIKE', len(spike), 'vertices past', round(edge, 3))
        bmesh.ops.delete(m, geom=spike, context='VERTS')
        m.to_mesh(o.data)
        m.free()
    tris = sum(len(p.vertices) - 2 for p in o.data.polygons)
    most = ({'barcocktail': 900, 'bartavern': 800, 'chairdiner': 700} if LOW else {'shelfmarket': 900}).get(name, MOST)  # the first three lose parts with fewer; the shelf is hidden by its goods, and a grocery has 50
    if tris > most:
        mod = o.modifiers.new('decimate', 'DECIMATE')
        mod.ratio = most / tris
        bpy.ops.object.modifier_apply(modifier=mod.name)
    pts = [v.co for v in o.data.vertices]
    lo, hi = [[f(p[i] for p in pts) for i in range(3)] for f in (min, max)]
    o.data.transform(mathutils.Matrix.Scale(1 / (hi[0] - lo[0]), 4) @ mathutils.Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2])))
    if name == 'shelfmarket':  # a loose panel hangs in front of the bottom shelf
        import bmesh
        m = bmesh.new()
        m.from_mesh(o.data)
        span = lambda f, i: max(v.co[i] for v in f.verts) - min(v.co[i] for v in f.verts)
        panel = [f for f in m.faces if min(v.co.y for v in f.verts) > 0.27 and min(v.co.z for v in f.verts) > 0.13 and span(f, 2) > 0.05 and span(f, 0) > 0.12]
        print('PANEL', len(panel), 'faces')
        bmesh.ops.delete(m, geom=panel, context='FACES')
        m.to_mesh(o.data)
        m.free()
    for m in o.data.materials:  # only the colour texture is used
        bsdf = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        for slot in ('Normal', 'Metallic', 'Roughness', 'Emission Color'):
            for link in list(bsdf.inputs[slot].links):
                m.node_tree.links.remove(link)
    for img in bpy.data.images:
        if img.size[0] > SIDE:
            img.scale(SIDE, SIDE)
    bpy.ops.export_scene.gltf(filepath=os.path.abspath(f'{OUT}/{name}.glb'), export_format='GLB', export_image_format='JPEG', export_jpeg_quality=85)
    w = hi[0] - lo[0]
    print('PROP', name, 'tris', sum(len(p.vertices) - 2 for p in o.data.polygons), 'depth %.2f height %.2f' % ((hi[1] - lo[1]) / w, (hi[2] - lo[2]) / w))
