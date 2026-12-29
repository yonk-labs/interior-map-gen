# blender -b --python tools/props.py -- [folder] : Meshy downloads -> public/models/*.glb
# Each model ends up 1 unit wide along X, centred, standing on y=0, front towards +Z, with a 512px colour texture.
import bpy, glob, mathutils, os, sys
NAMES = {  # short name: text in the download's file name
    'counter50': '1950s_sales_counter', 'counter90': '1990s_sales_counter', 'countermodern': 'modern_sales_counter',
    'counterfeudal': 'feudal_sales_counter', 'countervictorian': 'victorian_sales_counter',
    'bardiner': '1950s_diner_bar', 'bartavern': 'medieval_tavern_bar', 'barsaloon': 'western_saloon_bar', 'barcocktail': 'modern_cocktail_bar',
    'shelf50': '1950s_store_shelves', 'shelfmodern': 'modern_store_shelves', 'shelfgrocery': 'grocery_store_shelves', 'shelfmarket': 'supermarket_shelves',
    'chairdiner': 'diner_chair', 'tablediner': 'diner_table', 'tablewood': 'old_wooden_table', 'benchmodern': 'modern_bench',
}
MOST = 2500  # triangles: a shop can hold dozens
src = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else '/data/misc/games/upload/inside-building'
os.makedirs('public/models', exist_ok=True)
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
    if tris > MOST:
        mod = o.modifiers.new('decimate', 'DECIMATE')
        mod.ratio = MOST / tris
        bpy.ops.object.modifier_apply(modifier=mod.name)
    pts = [v.co for v in o.data.vertices]
    lo, hi = [[f(p[i] for p in pts) for i in range(3)] for f in (min, max)]
    o.data.transform(mathutils.Matrix.Scale(1 / (hi[0] - lo[0]), 4) @ mathutils.Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2])))
    for m in o.data.materials:  # only the colour texture is used
        bsdf = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        for slot in ('Normal', 'Metallic', 'Roughness', 'Emission Color'):
            for link in list(bsdf.inputs[slot].links):
                m.node_tree.links.remove(link)
    for img in bpy.data.images:
        if img.size[0] > 512:
            img.scale(512, 512)
    bpy.ops.export_scene.gltf(filepath=os.path.abspath(f'public/models/{name}.glb'), export_format='GLB', export_image_format='JPEG', export_jpeg_quality=85)
    w = hi[0] - lo[0]
    print('PROP', name, 'tris', sum(len(p.vertices) - 2 for p in o.data.polygons), 'depth %.2f height %.2f' % ((hi[1] - lo[1]) / w, (hi[2] - lo[2]) / w))
