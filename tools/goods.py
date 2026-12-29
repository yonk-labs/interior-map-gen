# blender -b --python tools/goods.py : shop goods -> public/models/goods.json, and simpler ones for phones -> goods-low.json
# Small things to stand on shelves and hang on walls. Every face is one flat colour, so there are no textures.
# {name: {v: [x, y, z, ...] in thousandths of a square, f: [[colour, a, b, c, a, b, c, ...], ...]}}
# Colour "T" is filled in by whoever places it; a colour starting with * is metal. y is up from 0, x the length or
# width, +z the front. Guns point to -x; swords and tools stand on their grips.
import bpy, bmesh, json, math, os
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

KENNEY = '/data/asset-lib/px-art2/Floor-18/Kenney Game Assets All-in-1 3.7.0/3D assets/%s/Models/GLB format/%s.glb'  # CC0
ARMS = 'art-src/arms/%s.glb'  # ours: tools/arms.py
STEEL, DARK, BRASS, WOOD, HIDE, INK = '*#b4bac0', '*#6c7278', '*#c09a48', '#8a5a34', '#4c3224', '#24262a'
made, LOW = {}, False

RAYS = [Vector((math.cos(i * 2.4) * math.sqrt(1 - y * y), y, math.sin(i * 2.4) * math.sqrt(1 - y * y))) for i in range(64) for y in [1 - (i + 0.5) / 32]]
def seen(p, faces):
    """Drops triangles nobody can see: the backs of labels, and parts buried in others."""
    size = float((p.max(0) - p.min(0)).max()); q = [Vector(v) for v in (p / size).tolist()]
    tree = BVHTree.FromPolygons(q, [f for _, f in faces])
    def open_to_air(f):
        a, b, c = (q[i] for i in f); n = (b - a).cross(c - a); mid = (a + b + c) / 3
        if n.length < 1e-12: return False
        n.normalize()
        return any(tree.ray_cast(s + n * (0.0004 if d.dot(n) > 0 else -0.0004), d)[0] is None for s in (mid, mid.lerp(a, 0.9), mid.lerp(b, 0.9), mid.lerp(c, 0.9)) for d in RAYS if abs(d.dot(n)) > 0.05)
    return [(c, f) for c, f in faces if open_to_air(f)]

def save(name, points, faces, size, along):
    """points: n x 3, game axes. faces: [(colour, (a, b, c))]. Scales so that axis `along` is `size` squares, standing on y = 0."""
    p = np.array(points, float); faces = seen(p, faces)
    lo, hi = p.min(0), p.max(0)
    p = (p - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]) * size / (hi - lo)[along]
    ints, index, remap = [], {}, []
    for q in np.round(p * 1000).astype(int).tolist():
        remap.append(index.setdefault(tuple(q), len(index)))
    groups = {}
    for colour, f in faces:
        f = [remap[i] for i in f]
        if len(set(f)) == 3: groups.setdefault(colour, []).extend(f)
    made[name] = {'v': [n for q in index for n in q], 'f': [[c, *f] for c, f in groups.items()]}
    print('GOOD %-14s %5d tris  %.2f x %.2f x %.2f  %s' % (name, sum(len(f) // 3 for f in groups.values()), *((hi - lo) * size / (hi - lo)[along]), ' '.join(list(groups)[:7])))

# --- From models
def few(colours, areas, n=6):
    """The n colours that tell most of a painted texture, and which of them each face gets."""
    c, w = np.array(colours, float), np.array(areas, float)
    seeds = [c[w.argmax()]]
    while len(seeds) < n: seeds.append(c[(np.min([((c - q) ** 2).sum(1) for q in seeds], 0) * np.sqrt(w)).argmax()])
    k = np.array(seeds)
    for _ in range(12):
        near = ((c[:, None] - k) ** 2).sum(2).argmin(1)
        k = np.array([np.average(c[near == i], axis=0, weights=w[near == i]) if (near == i).any() else k[i] for i in range(n)])
    return k, near

def take(name, path, size, along, most=300, low=None, turn=0, painted=False, swap=lambda c: c):
    """turn: quarter turns clockwise, seen from the front. painted: the texture has shading and detail, so boil it down to a few flat colours."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=path)
    for o in list(bpy.context.scene.objects):
        if o.type != 'MESH' or not o.data.polygons: bpy.data.objects.remove(o)
    objects = list(bpy.context.scene.objects)
    total = sum(len(p.vertices) - 2 for o in objects for p in o.data.polygons)
    if LOW: most = low or {400: 80}.get(most, most * 0.55)
    points, faces, images = [], [], {}
    hexed = lambda c: '#' + ''.join('%02x' % min(255, max(0, round(v))) for v in c)
    def colour(material, uv):
        base, image = (0.8, 0.8, 0.8), None
        if material and material.use_nodes:
            node = next((n for n in material.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
            if node:
                base = [12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055 for c in node.inputs['Base Color'].default_value[:3]]
                image = next((n.image for n in material.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image), None)
        if image and uv is not None:
            if image.name not in images: images[image.name] = np.array(image.pixels[:]).reshape(image.size[1], image.size[0], -1)
            px = images[image.name]
            spots = [np.dot(b, uv) for b in ([(1/3, 1/3, 1/3)] if not painted else [(a / 7, b / 7, (7 - a - b) / 7) for a in range(1, 6) for b in range(1, 7 - a)])]
            seen_there = np.array([px[int(v % 1 * px.shape[0]), int(u % 1 * px.shape[1])][:3] for u, v in spots]); base = np.median(seen_there, 0)
            mixed = (np.abs(seen_there - base).max(1) > 0.16).mean() > 0.28
        else: mixed = False
        return [c * 255 for c in base], mixed
    for o in objects:
        bpy.context.view_layer.objects.active = o
        if total > most:
            weld = o.modifiers.new('w', 'WELD'); weld.merge_threshold = max(o.dimensions) / max(o.matrix_world.to_scale()) * 1e-4  # split corners would tear open
            m = o.modifiers.new('d', 'DECIMATE'); m.ratio = most / total
        mesh = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
        mesh.calc_loop_triangles()
        start, uvs = len(points), mesh.uv_layers.active
        for v in mesh.vertices:
            w = o.matrix_world @ v.co; x, y, z = w.x, w.z, -w.y
            for _ in range(turn): x, y = y, -x
            points.append((x, y, z))
        for t in mesh.loop_triangles:
            todo = [([start + i for i in t.vertices], uvs and [np.array(uvs.data[i].uv[:]) for i in t.loops], t.area)]
            for f, uv, area in todo:
                c, mixed = colour(o.material_slots[t.material_index].material if o.material_slots else None, uv)
                if painted and not LOW and mixed and area > 0.0016:  # two colours meet here: cut it in four (models are about 1 long)
                    n = len(points); points += [tuple((np.array(points[f[a]]) + points[f[b]]) / 2) for a, b in ((0, 1), (1, 2), (2, 0))]; m = [(uv[0] + uv[1]) / 2, (uv[1] + uv[2]) / 2, (uv[2] + uv[0]) / 2]
                    todo += [([f[0], n, n + 2], [uv[0], m[0], m[2]], area / 4), ([n, f[1], n + 1], [m[0], uv[1], m[1]], area / 4), ([n + 2, n + 1, f[2]], [m[2], m[1], uv[2]], area / 4), ([n, n + 1, n + 2], m, area / 4)]
                else: faces.append((c, f, area))
    if painted:
        k, near = few([c for c, _, _ in faces], [a for _, _, a in faces])
        names = []
        for c in k:
            c = c * 0.86 + 24  # near-black would hide every edge
            if max(c) - min(c) < 16: c = c * 0.3 + c.mean() * 0.7  # greys without a purple or green cast
            grey = max(c) - min(c) < 34 and max(c) > 104
            names.append(swap(('*' if grey else '') + hexed(c)))
        faces = [(names[i], f, a) for i, (_, f, a) in zip(near, faces)]
    else: faces = [(swap(hexed([round(v / 12) * 12 for v in c])), f, a) for c, f, a in faces]
    save(name, np.array(points), [(c, f) for c, f, _ in faces], size, along)

# --- From outlines
class Made:
    def __init__(s): s.p, s.f = [], []
    def flat(s, colour, outline, depth, z=0, bevel=0.0):
        """A flat shape cut from a sheet `depth` thick, its edges bevelled."""
        area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(outline, outline[1:] + outline[:1]))
        if area < 0: outline = outline[::-1]
        bm = bmesh.new()
        vs = [bm.verts.new((x, y, z - depth / 2)) for x, y in outline]
        bm.faces.new(vs)
        for v in [g for g in bmesh.ops.extrude_face_region(bm, geom=list(bm.faces))['geom'] if isinstance(g, bmesh.types.BMVert)]: v.co.z += depth
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if bevel and not LOW: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-6], offset=bevel, segments=1, affect='EDGES', clamp_overlap=True)
        return s.add(colour, bm)
    def add(s, colour, bm):
        bmesh.ops.triangulate(bm, faces=bm.faces)
        bm.verts.index_update()
        n = len(s.p); s.p += [tuple(v.co) for v in bm.verts]
        s.f += [(colour, [n + v.index for v in f.verts]) for f in bm.faces]
        bm.free(); return s
    def box(s, colour, x, y, z, w, h, d, bevel=0.0):  # x, z: middle; y: bottom
        return s.flat(colour, [(x - w / 2, y), (x + w / 2, y), (x + w / 2, y + h), (x - w / 2, y + h)], d, z, bevel)
    def turn(s, rings, x=0, z=0, sides=10, lie=False):
        """Turned on a lathe: rings of (radius, height, colour of the band below)."""
        n = len(s.p); sides = 6 if LOW else sides
        if LOW:  # leave out thin rims
            kept = [rings[0]]
            for a, b in zip(rings[1:], rings[2:] + [None]):
                if not b or a[2] != kept[-1][2] or abs(a[0] - kept[-1][0]) + abs(a[1] - kept[-1][1]) > 1.2: kept.append(a)
            rings = kept
        for r, y, _ in rings:
            for i in range(sides):
                a = 2 * math.pi * (i + 0.5) / sides; u, v = math.cos(a) * r, math.sin(a) * r
                s.p.append((y, u, v) if lie else (x + u, y, z + v))
        order = (lambda f: f) if lie else (lambda f: f[::-1])
        for k in range(1, len(rings)):
            for i in range(sides):
                a, b, j = n + (k - 1) * sides, n + k * sides, (i + 1) % sides
                s.f += [(rings[k][2], order([a + i, a + j, b + j])), (rings[k][2], order([a + i, b + j, b + i]))]
        for k, c in ((0, rings[1][2]), (len(rings) - 1, rings[-1][2])):
            a = n + k * sides
            for i in range(1, sides - 1): s.f.append((c, order([a, a + i + 1, a + i] if k == 0 else [a, a + i, a + i + 1])))
        return s
    def save(s, name, size, along=1): save(name, s.p, s.f, size, along)

def arc(cx, cy, r, a, b, n=8):
    n = max(3, n // 2) if LOW else n
    return [(cx + r * math.cos(math.radians(a + (b - a) * i / n)), cy + r * math.sin(math.radians(a + (b - a) * i / n))) for i in range(n + 1)]
def band(path, w):  # a strip of width w along a path
    out, back = [], []
    for i, (x, y) in enumerate(path):
        (ax, ay), (bx, by) = path[max(0, i - 1)], path[min(len(path) - 1, i + 1)]
        d = math.hypot(bx - ax, by - ay); nx, ny = -(by - ay) / d * w / 2, (bx - ax) / d * w / 2
        out.append((x + nx, y + ny)); back.append((x - nx, y - ny))
    return out + back[::-1]

def build():
    # Hand tools, about 30 cm long
    Made().flat(WOOD, [(-1.1, 0), (1.1, 0), (1.3, 4), (0.8, 9), (0.8, 24), (-0.8, 24), (-0.8, 9), (-1.3, 4)], 1.8, 0, 0.35).flat(DARK, [(-1.5, 23.5), (1.5, 23.5), (2.2, 24), (5, 23.6), (5, 28.2), (2.2, 27.8), (-2, 28.4), (-5.5, 27.6), (-8, 25), (-5, 25.6), (-1.5, 24.4)], 2.6, 0, 0.3).save('hammer', 0.36)
    Made().flat(STEEL, arc(0, 2.4, 3, 125, 415, 10) + [(1.2, 7), (1, 21)] + arc(0, 25.6, 3.4, -65, 60, 5) + [(1.3, 25), (-1.3, 25)] + arc(0, 25.6, 3.4, 120, 245, 5) + [(-1, 21), (-1.2, 7)], 1.1, 0, 0.25).save('spanner', 0.36)
    teeth = [p for i in range(12) for p in ((4 - 0 * i, 10 + i * 2.2), (4.9, 11.1 + i * 2.2))]
    Made().flat(STEEL, [(-4.2, 9)] + [(3.6, 9)] + teeth + [(2.6, 37), (-1, 37)], 0.35).flat('#c8502c', [(-4.6, 10.5), (-5, 5), (-4.4, 0), (-2.4, 0), (-2.6, 5), (-1.6, 7.4), (1.4, 7.4), (2.2, 3), (1.4, 0.6), (3.6, 0), (4.8, 4), (4.4, 10.5)], 2.4, 0, 0.4).box('#c8502c', -0.5, 0, 0, 5.6, 2, 2.4, 0.3).save('saw', 0.44)
    Made().turn([(1.0, 0, 'T'), (1.5, 0.8, 'T'), (1.2, 3, 'T'), (1.5, 6, INK), (1.3, 9, 'T'), (0.8, 10, 'T'), (0.35, 10.2, STEEL), (0.35, 20, STEEL), (0.55, 20.4, STEEL), (0.1, 22, STEEL)], sides=8).save('screwdriver', 0.28)
    Made().flat('T', band([(-0.6, 13), (-2.2, 9), (-2.8, 4), (-2, 0)], 1.8), 1.5, -0.2, 0.3).flat('T', band([(0.6, 13), (2.2, 9), (2.8, 4), (2, 0)], 1.8), 1.5, 0.2, 0.3).flat(DARK, [(-2.2, 12), (2.2, 12), (2.4, 14.6), (0.9, 20.5), (-0.9, 20.5), (-2.4, 14.6)], 1.7, 0, 0.3).turn([(0.8, 0, STEEL), (0.8, 0.1, STEEL)]).save('pliers', 0.28)
    Made().box('T', 0, 0, 0, 4.6, 46, 2, 0.4).box('#b8f060', 0, 21.5, 0, 2.6, 4, 2.3).box(INK, 0, 5, 0, 2.6, 3, 2.2).box(INK, 0, 38, 0, 2.6, 3, 2.2).box(STEEL, 0, 45.6, 0, 5, 1.2, 2.3).box(STEEL, 0, 0, 0, 5, 1.2, 2.3).save('level', 0.46)
    Made().flat('T', [(-6, 12), (8, 12), (9, 14), (8.4, 18), (6, 19.4), (-5, 19.4), (-6.6, 17.6)], 5.6, 0, 0.8).flat(INK, [(1.6, 3), (6, 2.6), (7.4, 12.4), (2.6, 12.4)], 4.2, 0, 0.6).flat('T', [(-0.6, 0), (8, 0), (8, 3.6), (-0.6, 3.6)], 6.2, 0, 0.6).box(INK, 3.7, 0.8, 0, 6, 1.6, 6.5).flat(DARK, [(-6, 13.4), (-6, 17.8), (-9, 17), (-10.4, 16.2), (-10.4, 15), (-9, 14.2)], 3.4, 0, 0.5).flat(STEEL, [(-10, 15.2), (-10, 16), (-16, 16), (-16, 15.2)], 0.8).box('#c83028', 1.4, 8.6, 0, 1.4, 2.4, 2.4).save('drill', 0.3)
    Made().box('T', 0, 0, 0, 7, 6.6, 3.4, 0.9).turn([(2.3, 0, INK), (2.3, 0.1, INK)]).box(INK, 0, 2.2, 0, 3.6, 2.6, 3.7, 0.3).flat(STEEL, [(3, 0.2), (5.4, 0.2), (5.4, 0.7), (3, 0.7)], 1.8).save('tape', 0.13)
    Made().flat(DARK, band(arc(0, 6, 5.4, -60, 240, 12), 2.4), 1, 0, 0.2).save('horseshoe', 0.2)
    Made().flat(DARK, band([(-2.6, 0), (-1.6, 14), (0.8, 24), (1.6, 30), (0.2, 33)], 1.3), 1, 0.3).flat(DARK, band([(2.6, 0), (1.6, 14), (-0.8, 24), (-1.6, 30), (-0.2, 33)], 1.3), 1, -0.3).save('tongs', 0.5)

    # Tins, jars, boxes: "T" is the label
    Made().turn([(8, 0, STEEL), (8.4, 0.5, STEEL), (8.4, 2.4, STEEL), (8.55, 2.5, 'T'), (8.55, 13.4, 'T'), (8.4, 13.5, STEEL), (8.4, 15.6, STEEL), (8.8, 15.8, STEEL), (8.8, 16.6, STEEL), (7.6, 16.6, STEEL), (7.2, 16, DARK)], sides=14).box('#f4f0e4', 0, 4.4, 8.1, 7, 6.6, 1).box('T', 0, 6, 8.2, 4.6, 2.4, 1).flat(DARK, band(arc(0, 13.6, 9, 180, 360, 10), 0.5), 0.5, 3).save('paint', 0.23)
    Made().turn([(3.3, 0, STEEL), (3.6, 0.3, STEEL), (3.6, 0.9, STEEL), (3.4, 1.1, 'T'), (3.4, 9.9, 'T'), (3.6, 10.1, STEEL), (3.6, 10.8, STEEL), (3.3, 11, STEEL), (3.1, 10.6, STEEL)]).box('#f4ecd8', 0, 3, 2.9, 3.8, 4.4, 1).save('tin', 0.21)
    Made().turn([(3, 0, STEEL), (3.2, 0.4, 'T'), (3.2, 12.6, 'T'), (3, 13.2, STEEL), (2.2, 14.6, STEEL), (1.3, 14.8, INK), (1.3, 17.4, INK)], sides=10).box('#f4f0e4', 0, 4, 2.6, 3.4, 5, 1).save('spray', 0.27)
    Made().turn([(8.6, 0, '#d89830'), (9, 0.8, '#d89830'), (9, 4.6, '#e0a83c'), (8.2, 5.4, '#e0a83c')], sides=14).flat('#f8e4a0', [(0, 5.36), (7.6, 5.36), (7.6, 5.5), (0, 5.5)], 5).save('cheese', 0.3, 0)
    Made().turn([(3.4, 0, 'T'), (3.9, 0.6, 'T'), (3.9, 7, 'T'), (3, 8.4, 'T'), (3, 8.8, '#d8e4e4'), (3.3, 8.9, BRASS), (3.3, 10.4, BRASS), (3, 10.6, BRASS)]).box('#f4ecd8', 0, 2, 3.3, 4, 3.6, 1).save('jar', 0.2)
    Made().turn([(3.2, 0, '#7c5638'), (4.6, 1.4, '#94683f'), (5.2, 4.4, '#94683f'), (5.2, 4.5, 'T'), (4.6, 7.4, 'T'), (3.2, 9, 'T'), (3.5, 9.6, '#94683f'), (3.5, 10.4, '#7c5638'), (2.9, 10.5, HIDE), (2.7, 9.8, HIDE)]).save('crock', 0.23)
    Made().turn([(2.7, 0, 'T'), (3.1, 0.5, 'T'), (3.1, 9, 'T'), (2.6, 11, 'T'), (1.1, 13.4, 'T'), (1.1, 17, 'T'), (1.4, 17.1, 'T'), (1.4, 17.8, 'T'), (0.9, 17.9, '#c8a070'), (0.9, 19, '#c8a070')], sides=10).box('#f0e6cc', 0, 3, 2.55, 3.4, 4.6, 1).save('bottle', 0.29)
    Made().turn([(4.4, 0, 'T'), (5.8, 1, 'T'), (6, 5, 'T'), (5, 9, 'T'), (1.9, 11, 'T'), (1.8, 11.5, '#8c6c44'), (1.8, 12.3, '#8c6c44'), (3.4, 14.4, 'T'), (3, 14.8, 'T')], sides=9).save('sack', 0.27)
    Made().box('T', 0, 0, 0, 9, 13, 5).box('#f6f2e6', 0, 7.6, 0.06, 9.02, 3.4, 5).box('#fcd84c', 0, 1.6, 0.1, 5, 4, 5).box(INK, 0, 8.6, 0.12, 6, 1.2, 5).save('packet', 0.25)
    Made().box('T', 0, 0, 0, 16, 9, 11).box('#f0ece0', 0, 2, 0.1, 9, 4.4, 11).box(INK, -2.4, 3, 0.16, 2.6, 2.4, 11).box('#8c8478', 1.8, 4.4, 0.16, 3.6, 0.7, 11).box('#8c8478', 1.8, 3.2, 0.16, 3.6, 0.7, 11).box('#c8a878', 0, 8.98, 0, 3, 0.08, 11.1).save('carton', 0.19)
    Made().box('T', 0, 0, 0, 14, 5.4, 9).box('T', 0, 5.5, 0, 14.4, 2.2, 9.4).box('#f0e8d0', -2, 1.2, 0.1, 6.6, 3, 9).flat(BRASS, [(2.8, 1.2), (4.2, 1.2), (4.2, 3.2), (3.5, 4.6), (2.8, 3.2)], 9.3).flat(BRASS, [(4.8, 1.2), (6.2, 1.2), (6.2, 3.2), (5.5, 4.6), (4.8, 3.2)], 9.3).save('ammo', 0.105)
    Made().box('T', 0, 0, 0, 14, 16, 26, 0.6).box('T', 0, 16.1, 0, 15, 2.4, 27, 0.5).flat(DARK, band([(-4, 18), (-4, 20.4), (4, 20.4), (4, 18)], 1), 1.4).box('#f0d860', 0, 9, 0.1, 9, 1.2, 26).box('#f0d860', 0, 6, 0.1, 6, 1.2, 26).box(DARK, 0, 11.6, 0.6, 3, 6, 26).save('ammocan', 0.26)
    Made().box('T', 0, 0, 0, 40, 12, 18, 0.8).box('T', 0, 12.2, 0, 41, 5, 19, 1.4).flat(INK, band([(-8, 17), (-8, 21), (8, 21), (8, 17)], 1.8), 2.4, 0, 0.3).box(STEEL, -11, 9.6, 0.6, 3, 5, 18.6).box(STEEL, 11, 9.6, 0.6, 3, 5, 18.6).save('toolbox', 0.4, 0)
    Made().box('T', 0, 0, 0, 20, 2.2, 15, 0.7).box('T', 0.3, 2.3, 0, 19.4, 2.2, 14.6, 0.7).box('T', -0.2, 4.6, 0, 19.8, 2.2, 14.8, 0.7).save('cloth', 0.1)
    Made().turn([(9, 0, 'T'), (9.2, 0.5, 'T'), (4.8, 1, 'T'), (4.6, 1.2, HIDE), (4.5, 2.4, HIDE), (4.4, 5.4, 'T'), (3.4, 6.2, 'T'), (1.6, 5.6, 'T')], sides=14).save('hat', 0.13)
    Made().flat('T', [(-3, 0), (6, 0), (6.6, 2), (5, 4), (1.6, 5.4), (1.4, 14), (-3.4, 14), (-3.2, 5)], 4.2, 0, 0.8).box(INK, 1.4, -0.7, 0, 9.4, 0.9, 4.4).save('boot', 0.25)
    Made().turn([(3, 0, 'T'), (4.8, 1.6, 'T'), (5, 4, 'T'), (3.6, 6.6, 'T'), (2, 7.2, 'T'), (0.6, 7.6, 'T'), (0.8, 8.4, 'T')]).flat('T', band([(4, 3), (6.6, 4.4), (7.8, 7)], 1.3), 1.3).flat(HIDE, band(arc(0, 6.4, 4.6, 20, 160, 8), 0.6), 0.6).save('teapot', 0.2)
    Made().turn([(2.2, 0, 'T'), (3.6, 2.4, 'T'), (4.2, 6.6, 'T'), (3.4, 6.8, '#f0e8d8'), (3.2, 8.4, 'T'), (1.6, 10.6, 'T'), (1.5, 12.4, 'T'), (2.4, 13.4, 'T')]).save('vase', 0.28)
    Made().turn([(4, 0, DARK), (4, 1.4, DARK), (3, 2, '#ffe8a8'), (3.6, 4.4, '#ffe8a8'), (2.6, 7, '#ffe8a8'), (2.8, 7.2, DARK), (1.4, 9.4, DARK)], sides=9).flat(DARK, band(arc(0, 7, 4.2, 0, 180, 8), 0.5), 0.5).save('oillamp', 0.28)
    Made().turn([(3, 0, DARK), (3.4, 0.6, DARK), (3.4, 2.6, DARK), (3, 2.8, 'T'), (3, 10, 'T'), (3.4, 10.2, DARK), (3.4, 12.2, DARK), (2, 13, DARK), (2, 14, STEEL)], sides=8).save('canister', 0.27)

    # Things to wear
    web = '#6c6248'
    Made().flat('T', [(-12, 0), (12, 0), (13, 12), (11, 22), (9.6, 32), (6, 32), (5, 26), (-5, 26), (-6, 32), (-9.6, 32), (-11, 22), (-13, 12)], 6, 0, 1.4).box(web, -7, 3, 3.6, 6, 8, 3, 0.6).box(web, 0, 3, 3.6, 6, 8, 3, 0.6).box(web, 7, 3, 3.6, 6, 8, 3, 0.6).box(web, 0, 15, 3.1, 15, 1.4, 1).box(web, 0, 18, 3.1, 15, 1.4, 1).box(INK, 3.4, 20.6, 3.1, 6, 2.6, 1).save('vest', 0.48)
    Made().turn([(10.4, 0, 'T'), (10.8, 0.8, 'T'), (10, 5, 'T'), (8, 9.4, 'T'), (4.6, 12, 'T'), (1.4, 12.8, 'T')], sides=12).box(INK, 0, 5, 9.6, 5, 4, 2.4, 0.4).save('helmet', 0.17)
    Made().turn([(9.4, 0, STEEL), (9.9, 0.6, BRASS), (9.9, 2.6, BRASS), (9.6, 2.7, STEEL), (8.8, 8, STEEL), (6, 12.4, STEEL), (1.6, 15.4, STEEL), (0.5, 18, BRASS)]).box(STEEL, 0, -5, 9.6, 2.4, 9, 1.2, 0.3).box(STEEL, -8.8, -7, 2, 1, 8, 6, 0.2).box(STEEL, 8.8, -7, 2, 1, 8, 6, 0.2).save('helm', 0.27)

    Made().flat(STEEL, [(0, 0), (11, 9), (13.6, 20), (13.6, 30), (0, 32), (-13.6, 30), (-13.6, 20), (-11, 9)], 1.4, -0.4, 0.3).flat('T', [(0, 3), (9.4, 10.6), (11.6, 20), (11.6, 28.4), (0, 30)], 1.6, 0.2, 0.2).flat('#e0d4b4', [(0, 3), (0, 30), (-11.6, 28.4), (-11.6, 20), (-9.4, 10.6)], 1.6, 0.2, 0.2).turn([(3, 0, STEEL), (1, 1, STEEL)]).box(BRASS, 0, 15, 0.8, 5, 5, 1.6, 0.8).save('shield', 0.56)

    # --- The models
    def rgb(c): return [int(c[i:i + 2], 16) for i in (1, 3, 5)]
    def vivid(c): return max(rgb(c)) - min(rgb(c)) > 60
    def steel(c):  # Kenney's lilac greys become plain steel
        v = rgb(c); return c if v[2] < v[0] or vivid(c) or max(v) < 80 else '*#' + '%02x' % (sum(v) // 3) * 3
    def rgb_is(test): return lambda c: 'T' if test(*rgb(c.lstrip('*'))) else c
    accent, red = rgb_is(lambda r, g, b: r > 150 and r - b > 90), rgb_is(lambda r, g, b: r > 110 and r > 1.7 * g and r > 1.7 * b)  # whoever places it picks these
    bright = lambda k: lambda c: '*' * (sum(rgb(c.lstrip('*'))) > 200 and not vivid(c.lstrip('*'))) + '#' + ''.join('%02x' % min(255, round(v * k)) for v in rgb(c.lstrip('*')))  # dark steel on a dark board
    tan = lambda c: '#b49c74' if vivid(c.lstrip('*')) else c
    for name, size, swap in [('ak', 0.86, None), ('m4', 0.8, None), ('barrett', 1.06, None), ('uzi', 0.54, None), ('smg', 0.56, None), ('carbine', 0.78, tan), ('benelli', 0.86, None), ('autoshotgun', 0.84, None), ('pump', 0.9, None), ('hunting', 0.98, None),
                             ('winchester', 0.88, None), ('shotgun', 0.9, None), ('revolver', 0.27, None), ('eagle', 0.27, None), ('m1911', 0.24, None), ('compact', 0.2, None), ('service', 0.23, None), ('knife', 0.26, None),
                             ('blaster', 0.7, accent), ('blaster2', 0.74, accent), ('blaster3', 0.66, accent), ('sidearm', 0.28, accent), ('sidearm2', 0.32, accent)]:
        take(name, ARMS % name, size, 0, 2000, 230 if size < 0.4 else 300, painted=True, **({'swap': swap} if swap else {}))
    for name, size, turn, swap in [('sword', 0.86, 2, None), ('greatsword', 1.12, 2, None), ('dagger', 0.4, 2, None), ('katana', 0.9, 0, red), ('axe', 0.78, 0, bright(1.6)), ('mace', 0.66, 0, None), ('spear', 1.5, 0, None),
                                   ('buckler', 0.52, 0, red), ('bow', 1.05, 0, bright(1.3)), ('crossbow', 0.66, 1, bright(1.25)), ('grenade', 0.14, 0, None)]:
        take(name, ARMS % name, size, 1, 2000, 230, turn, True, **({'swap': swap} if swap else {}))
    for name, size, along in [('loaf', 0.26, 0), ('loaf-round', 0.27, 0), ('loaf-baguette', 0.36, 0), ('honey', 0.2, 1), ('wine-red', 0.3, 1), ('wine-white', 0.3, 1), ('soda-bottle', 0.27, 1), ('soda-can', 0.15, 1), ('bottle-ketchup', 0.24, 1),
                              ('bottle-musterd', 0.24, 1), ('bottle-oil', 0.29, 1), ('peanut-butter', 0.17, 1), ('mug', 0.16, 1), ('pot', 0.34, 0), ('pan', 0.32, 0), ('whole-ham', 0.34, 1), ('meat-sausage', 0.24, 2), ('cabbage', 0.2, 0), ('cauliflower', 0.2, 0),
                              ('apple', 0.13, 0), ('orange', 0.13, 0), ('tomato', 0.13, 0), ('pear', 0.13, 0), ('pumpkin', 0.24, 0), ('cake', 0.32, 0), ('pie', 0.3, 0)]:
        take(name, KENNEY % ('Food Kit', name), size, along, 400, swap=steel if name in ('pot', 'pan', 'mug') else lambda c: c)
    for name, size in [('tool-shovel', 0.9), ('tool-pickaxe', 0.7), ('tool-hoe', 0.9), ('tool-axe', 0.6), ('bucket', 0.28)]: take(name, KENNEY % ('Survival Kit', name), size, 1, swap=steel)

for LOW in (False, True):
    made.clear()
    build()
    f = 'public/models/goods%s.json' % ('-low' if LOW else '')
    json.dump(made, open(f, 'w'), separators=(',', ':'))
    print('GOODS', len(made), 'things', sum(len(f) // 3 for g in made.values() for f in g['f']), 'triangles', os.path.getsize(f) // 1024, 'KB')
