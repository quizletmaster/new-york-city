"""Hard-surface modelling helpers for the Arsenal guns. Runs in Blender's Python (pip install bpy).

Everything is in millimetres. +X is towards the muzzle, +Z is up, +Y is the gun's left side.
The bore is on z = 0, y = 0.
"""
import math
import bpy, bmesh
import numpy as np
from mathutils import Matrix, Vector

# Surface kinds. The same numbers are used by the game's gun shader (guns.js).
ANOD, STEEL, BARE, POLY, RUBBER, GRIP, WOOD, BRASS, COPPER, GLASS, MARK, GLOW, STAIN, DARK = range(14)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def obj(bm, name='p'):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    return o


def drop(o):
    me = o.data
    bpy.data.objects.remove(o)
    if me and me.users == 0:
        (bpy.data.curves if isinstance(me, bpy.types.Curve) else bpy.data.meshes).remove(me)


def baked(o):
    """Apply every modifier."""
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), depsgraph=dg)
    old = o.data
    o.modifiers.clear()
    o.data = me
    if old.users == 0 and isinstance(old, bpy.types.Mesh):
        bpy.data.meshes.remove(old)
    return o


# ---------------------------------------------------------------- outlines

def outline(pts, n=5):
    """Points are (a, b) or (a, b, radius): a corner with a radius becomes an arc."""
    out = []
    m = len(pts)
    for i, p in enumerate(pts):
        if len(p) < 3 or p[2] <= 0:
            out.append((p[0], p[1]))
            continue
        a, b, c = Vector(pts[i - 1][:2]), Vector(p[:2]), Vector(pts[(i + 1) % m][:2])
        u, v = (a - b), (c - b)
        lu, lv = u.length, v.length
        u.normalize(); v.normalize()
        ang = math.acos(max(-1, min(1, u.dot(v))))
        if ang > math.pi - .02:
            out.append((p[0], p[1]))
            continue
        t = min(p[2] / math.tan(ang / 2), lu * .49, lv * .49)
        r = t * math.tan(ang / 2)
        mid = (u + v).normalized() * (r / math.sin(ang / 2))
        cen = b + mid
        s, e = b + u * t - cen, b + v * t - cen
        a0 = math.atan2(s.y, s.x)
        d = math.atan2(e.y, e.x) - a0
        while d > math.pi: d -= 2 * math.pi
        while d < -math.pi: d += 2 * math.pi
        k = max(2, int((n if r > 4.5 else min(n, 3)) * abs(d) / (math.pi / 2) + .5) + (1 if r > 6 else 0))
        for j in range(k + 1):
            q = a0 + d * j / k
            out.append((cen.x + r * math.cos(q), cen.y + r * math.sin(q)))
    clean = []
    for p in out:
        if not clean or math.hypot(p[0] - clean[-1][0], p[1] - clean[-1][1]) > .02:
            clean.append(p)
    if math.hypot(clean[0][0] - clean[-1][0], clean[0][1] - clean[-1][1]) < .02:
        clean.pop()
    return clean


def ell(rx, rz, n=28, p=2.0, cx=0, cz=0):
    """Superellipse ring: p = 2 is round, higher is boxier."""
    out = []
    for i in range(n):
        t = 2 * math.pi * i / n
        c, s = math.cos(t), math.sin(t)
        out.append((cx + rx * math.copysign(abs(c) ** (2 / p), c), cz + rz * math.copysign(abs(s) ** (2 / p), s)))
    return out


AX = {
    # local (a, b, along) -> world
    'x': lambda a, b, t: (t, a, b),   # outline in Y/Z, pushed along X
    'y': lambda a, b, t: (a, t, b),   # outline in X/Z (side view), pushed along Y
    'z': lambda a, b, t: (a, b, t),   # outline in X/Y (top view), pushed along Z
}


def ext(pts, t0, t1, ax='y', b=.5, seg=2, n=5, ends=(1, 1)):
    """Push an outline along an axis, with its end edges rounded by b."""
    ring = outline(pts, n)
    f = AX[ax]
    bm = bmesh.new()
    lo = [bm.verts.new(f(p[0], p[1], t0)) for p in ring]
    hi = [bm.verts.new(f(p[0], p[1], t1)) for p in ring]
    c0 = bm.faces.new(lo)
    c1 = bm.faces.new(hi)
    k = len(ring)
    for i in range(k):
        bm.faces.new((lo[i], lo[(i + 1) % k], hi[(i + 1) % k], hi[i]))
    if b > 0:
        ed = (list(c0.edges) if ends[0] else []) + (list(c1.edges) if ends[1] else [])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bmesh.ops.bevel(bm, geom=ed, offset=b, offset_type='OFFSET', segments=seg, profile=.5, affect='EDGES', clamp_overlap=True)
    return obj(bm)


def box(x0, x1, y0, y1, z0, z1, b=.5, seg=2):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = (x0 + (x1 - x0) * (v.co.x + .5), y0 + (y1 - y0) * (v.co.y + .5), z0 + (z1 - z0) * (v.co.z + .5))
    if b > 0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=b, offset_type='OFFSET', segments=seg, profile=.5, affect='EDGES', clamp_overlap=True)
    return obj(bm)


def lathe(prof, n=48, y=0, z=0, ax='x', at=(0, 0, 0), phase=0):
    """Spin a (along, radius) outline. A radius of 0 at an end closes it to a point; otherwise it is capped."""
    bm = bmesh.new()
    rings = []
    f = AX[ax]
    for t, r in prof:
        if r <= 1e-6:
            rings.append([bm.verts.new(f(0, 0, t))])
        else:
            rings.append([bm.verts.new(f(r * math.cos(phase + 2 * math.pi * i / n), r * math.sin(phase + 2 * math.pi * i / n), t)) for i in range(n)])
    for a, b in zip(rings, rings[1:]):
        for i in range(n):
            j = (i + 1) % n
            if len(a) == 1 and len(b) == 1: continue
            if len(a) == 1: bm.faces.new((a[0], b[i], b[j]))
            elif len(b) == 1: bm.faces.new((a[i], a[j], b[0]))
            else: bm.faces.new((a[i], a[j], b[j], b[i]))
    for r in (rings[0], rings[-1]):
        if len(r) > 1: bm.faces.new(r)
    o = obj(bm)
    return move(o, at[0], at[1] + y, at[2] + z)


def cyl(x0, x1, r, b=.5, n=48, r2=None, **k):
    r2 = r if r2 is None else r2
    s = 1 if x1 > x0 else -1
    pr = [(x0, r), (x1, r2)] if b <= 0 else [(x0, r - b), (x0 + s * b * .3, r - b * .3), (x0 + s * b, r), (x1 - s * b, r2), (x1 - s * b * .3, r2 - b * .3), (x1, r2 - b)]
    return lathe(pr, n, **k)


def tube(x0, x1, r, ri, b=.5, n=48, **k):
    """Hollow tube, closed as a solid with a real wall."""
    bm = bmesh.new()
    pr = [(x0, ri + b), (x0, r - b), (x0 + b * .3, r - b * .3), (x0 + b, r), (x1 - b, r), (x1 - b * .3, r - b * .3), (x1, r - b), (x1, ri + b), (x1 - b * .3, ri + b * .3), (x1 - b, ri), (x0 + b, ri), (x0 + b * .3, ri + b * .3)]
    f = AX[k.get('ax', 'x')]
    rings = [[bm.verts.new(f(q * math.cos(2 * math.pi * i / n), q * math.sin(2 * math.pi * i / n), t)) for i in range(n)] for t, q in pr]
    for a, c in zip(rings, rings[1:] + rings[:1]):
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((a[i], a[j], c[j], c[i]))
    at = k.get('at', (0, 0, 0))
    return move(obj(bm), at[0], at[1] + k.get('y', 0), at[2] + k.get('z', 0))


def loft(rings, cap=True):
    """Skin rings of 3D points that all have the same count."""
    bm = bmesh.new()
    vs = [[bm.verts.new(p) for p in r] for r in rings]
    n = len(vs[0])
    for a, b in zip(vs, vs[1:]):
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((a[i], a[j], b[j], b[i]))
    if cap:
        bm.faces.new(vs[0]); bm.faces.new(vs[-1])
    return obj(bm)


def along(path, shape, cap=True, up=(0, 1, 0), scale=None, closed=False):
    """Carry a 2D outline [(side, up)] along a 3D path. 'up' is the axis that stays fixed (default: Y)."""
    P = [Vector(p) for p in path]
    up = Vector(up)
    rings = []
    m = len(P)
    for i, p in enumerate(P):
        a = P[(i - 1) % m] if (closed or i) else p
        b = P[(i + 1) % m] if (closed or i < m - 1) else p
        t = (b - a).normalized()
        s = t.cross(up).normalized()
        u = s.cross(t).normalized()
        k = scale[i] if scale else 1
        k = k if isinstance(k, tuple) else (k, k)
        rings.append([tuple(p + s * (q[0] * k[0]) + u * (q[1] * k[1])) for q in shape])
    if closed:
        rings.append(rings[0])
        o = loft(rings, False)
        return weld(o)
    return loft(rings, cap)


def arc(cx, cz, r, a0, a1, n=12, y=0):
    """Side-view arc (X/Z), angles in degrees."""
    return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), y, cz + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


def spline(pts, n=8):
    """Catmull-Rom through 3D points."""
    P = [Vector(p) for p in pts]
    out = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
        for j in range(n):
            t = j / n
            out.append(tuple(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)))
    out.append(tuple(P[-1]))
    return out


# ---------------------------------------------------------------- moving things about

def move(o, x=0, y=0, z=0):
    o.data.transform(Matrix.Translation((x, y, z)))
    return o


def turn(o, deg, axis='Y', at=(0, 0, 0)):
    a = Vector(at)
    o.data.transform(Matrix.Translation(a) @ Matrix.Rotation(math.radians(deg), 4, axis) @ Matrix.Translation(-a))
    return o


def warp(o, fn):
    for v in o.data.vertices:
        v.co = fn(v.co.x, v.co.y, v.co.z)
    o.data.update()
    return o


def copy(o):
    c = bpy.data.objects.new(o.name, o.data.copy())
    bpy.context.scene.collection.objects.link(c)
    return c


def mirror(o):
    """A copy on the other side of the gun."""
    c = copy(o)
    c.data.transform(Matrix.Scale(-1, 4, (0, 1, 0)))
    c.data.flip_normals()
    return c


def weld(o, d=.01):
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=d)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data); bm.free()
    return o


def join(*os):
    """Merge meshes into one object without a boolean."""
    os = flat(os)
    bm = bmesh.new()
    for o in os: bm.from_mesh(o.data)
    me = bpy.data.meshes.new('j')
    bm.to_mesh(me); bm.free()
    for o in os: drop(o)
    n = bpy.data.objects.new('j', me)
    bpy.context.scene.collection.objects.link(n)
    return n


def flat(a):
    out = []
    for i in a:
        if i is None: continue
        if isinstance(i, (list, tuple)): out += flat(i)
        else: out.append(i)
    return out


# ---------------------------------------------------------------- booleans and edges

def boolean(a, tools, op):
    for t in flat([tools]):
        for solver in ('MANIFOLD', 'EXACT'):
            m = a.modifiers.new('b', 'BOOLEAN')
            m.object = t; m.operation = op; m.solver = solver
            dg = bpy.context.evaluated_depsgraph_get()
            me = bpy.data.meshes.new_from_object(a.evaluated_get(dg), depsgraph=dg)
            a.modifiers.clear()
            if len(me.polygons) and not (solver == 'MANIFOLD' and len(me.polygons) == len(a.data.polygons) and op == 'DIFFERENCE' and not apart(a, t)):
                break
            if solver == 'EXACT': break
            bpy.data.meshes.remove(me)
        old = a.data
        a.data = me
        bpy.data.meshes.remove(old)
        drop(t)
    return a


def apart(a, b):
    def bb(o):
        c = np.empty(len(o.data.vertices) * 3); o.data.vertices.foreach_get('co', c); c = c.reshape(-1, 3)
        return c.min(0), c.max(0)
    (a0, a1), (b0, b1) = bb(a), bb(b)
    return bool((a1 < b0).any() or (b1 < a0).any())


def cut(a, *t): return boolean(a, t, 'DIFFERENCE')
def add(a, *t): return boolean(a, t, 'UNION')
def keep(a, *t): return boolean(a, t, 'INTERSECT')


def edge(o, w=.3, seg=1, ang=32):
    """Round every hard edge that is left, the way a machined or moulded edge is broken."""
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.012)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=.01)
    bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(.6), verts=bm.verts, edges=bm.edges, use_dissolve_boundaries=False)
    lim = math.radians(ang)
    ed = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > lim and e.calc_length() > w * .6]
    if ed:
        bmesh.ops.bevel(bm, geom=ed, offset=w, offset_type='OFFSET', segments=seg, profile=.5, affect='EDGES', clamp_overlap=False, miter_outer='SHARP', miter_inner='SHARP', loop_slide=True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.006)
    bm.to_mesh(o.data); bm.free()
    return o


# ---------------------------------------------------------------- stock parts

def rail(x0, x1, z, w=21.2, tooth=5.23, pitch=10.008, h=9.4, first=None, b=.35):
    """Accessory rail along the top; z is the top surface."""
    t = w / 2
    pr = [(-t + 2.2, z), (t - 2.2, z), (t, z - 2.2), (t, z - 3.3), (t - 2.8, z - 6), (t - 2.8, z - h), (-t + 2.8, z - h), (-t + 2.8, z - 6), (-t, z - 3.3), (-t, z - 2.2)]
    o = ext(pr, x0, x1, 'x', b=.4)
    x = (x0 + 3.2) if first is None else first
    g = []
    while x + tooth < x1 - 1.5:
        g.append(box(x, x + tooth, -t - 2, t + 2, z - 3, z + 2, b=0))
        x += pitch
    if g: cut(o, join(g))
    return edge(o, b)


def rod(a, b, r, n=20, bev=.3):
    """Cylinder between two points."""
    a, b = Vector(a), Vector(b)
    L = (b - a).length
    o = cyl(0, L, r, bev, n)
    o.data.transform(Matrix.Translation(a) @ Vector((1, 0, 0)).rotation_difference(b - a).to_matrix().to_4x4())
    return o


def screw(x, y, z, r=2.6, side=1, kind='hex', h=1.1, ax='y', spin=17):
    """Screw head that sits proud of a surface by h, facing +Y (side 1), -Y (side -1), or +Z/-Z with ax 'z'."""
    o = lathe([(-1.5, r), (h * .55, r), (h, r - h * .45), (h, 0)], 24, ax='x')
    if kind == 'hex':
        cut(o, turn(lathe([(h - .95 * r, r * .52), (h + 1, r * .52)], 6), spin, 'X'))
    elif kind == 'torx':
        star = [(r * (.56 if i % 2 else .36) * math.cos(i * math.pi / 6), r * (.56 if i % 2 else .36) * math.sin(i * math.pi / 6)) for i in range(12)]
        cut(o, turn(ext(star, h - .8 * r, h + 1, 'x', b=0), spin, 'X'))
    else:
        cut(o, turn(box(h - .5 * r, h + 1, -r * 1.2, r * 1.2, -r * .15, r * .15, b=0), spin, 'X'))
    edge(o, .12, 1)
    o.data.transform((Matrix.Rotation(math.radians(90 * side), 4, 'Z') if ax == 'y' else Matrix.Rotation(math.radians(-90 * side), 4, 'Y')))
    return move(o, x, y, z)


def pin(x, z, r, half, dimple=True, n=24):
    """Cross pin through the gun, slightly proud on both sides."""
    o = cyl(-half, half, r, min(.45, r * .3), n, ax='y')
    if dimple:
        cut(o, cyl(half - .5, half + 2, r * .5, 0, 16, ax='y'), cyl(-half - 2, -half + .5, r * .5, 0, 16, ax='y'))
        edge(o, .1, 1)
    return move(o, x, 0, z)


def text(s, size, x, y, z, side=1, h=.06, align='LEFT', spin=0, bold=0, space=1.0, face=None):
    """Raised lettering on a side wall: side 1 reads from the gun's left, -1 from its right, 0 from above."""
    cu = bpy.data.curves.new('t', 'FONT')
    cu.body = s; cu.size = size * 1.4; cu.extrude = h / 2; cu.align_x = align; cu.offset = bold
    cu.resolution_u = 1; cu.space_character = space
    if face: cu.font = bpy.data.fonts.load(face, check_existing=True)
    o = bpy.data.objects.new('t', cu)
    bpy.context.scene.collection.objects.link(o)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), depsgraph=dg)
    drop(o)
    n = bpy.data.objects.new('t', me)
    bpy.context.scene.collection.objects.link(n)
    R = Matrix.Rotation(math.radians(spin), 4, 'Z')
    if side == 0: M = Matrix.Rotation(math.radians(180), 4, 'Z')
    else:
        M = Matrix.Rotation(math.radians(90), 4, 'X')            # text upright, facing -Y
        if side == 1: M = Matrix.Rotation(math.radians(180), 4, 'Z') @ M
    me.transform(Matrix.Translation((x, y, z)) @ M @ R)
    return n


def spring(x0, x1, r, wire, turns, n=10, y=0, z=0):
    k = int(turns * n)
    path = [(x0 + (x1 - x0) * i / k, y + r * math.cos(2 * math.pi * i / n), z + r * math.sin(2 * math.pi * i / n)) for i in range(k + 1)]
    return along(path, ell(wire, wire, 6), up=(1, 0, 0))


def cartridge(L, r, neck, shoulder, bullet, rb, tip=.25, at=(0, 0, 0), n=24):
    """Brass case plus bullet along +X, base at 'at'. Returns (case, bullet)."""
    c = lathe([(0, 0), (0, r - .5), (.25, r - .1), (1.1, r - .1), (1.3, r - .8), (2.1, r - .8), (2.6, r - .05), (shoulder, r - .25), (shoulder + (r - neck) * 1.6, neck), (L, neck), (L, rb - .2)], n)
    k = [(L - 1, 0), (L - 1, rb)]
    for i in range(1, 8):
        t = i / 7
        k.append((L + bullet * (.22 + .78 * t), max(0 if t == 1 else .1, rb * math.sqrt(max(0, 1 - t ** 2)) * (1 - tip * t) if t < 1 else 0)))
    b = lathe(k, n)
    return move(c, *at), move(b, *at)


def grip(g, secs, n=44, p=2.5, lean=.31, panel=None, kind=POLY, tint=.95, tail=None, part='body', w=.5, top=None, cutters=None):
    """Pistol grip skinned through (x, z, half length, half width) sections. 'panel' (z0, z1, reach) lays raised
    stippled panels over it. lean tilts the sections to follow the rake."""
    def skin(k):
        r = []
        for s in secs:
            x, z, rx, ry = s[:4]
            q = s[4] if len(s) > 4 else p
            r.append([(x + a * k, b * k, z - a * lean) for a, b in ell(rx, ry, n, q)])
        return loft(r)
    o = skin(1)
    if tail: add(o, tail)
    if panel:
        z0, z1, inset = panel
        zs = sorted((s[1], s[0], s[2]) for s in secs)
        at = lambda z: (np.interp(z, [q[0] for q in zs], [q[1] for q in zs]), np.interp(z, [q[0] for q in zs], [q[2] for q in zs]))
        a, b = at(z0), at(z1); m = at((z0 + z1) / 2)
        for s in (1, -1):
            pr = ext([(a[0] + a[1] + 9, z0 - 6, 6), (a[0] - a[1] + inset, z0 + 2, 6), (m[0] - m[1] + inset, (z0 + z1) / 2, 40), (b[0] - b[1] + inset, z1 + 2, 6), (b[0] + b[1] + 9, z1 - 6, 6)], s * .4, s * 60, b=0)
            q = keep(skin(1.035), pr)
            g.put(edge(q, .3), GRIP, tint * .9, part)
    if cutters: cut(o, *cutters)
    g.put(edge(o, w), kind, tint, part)
    return o


# ---------------------------------------------------------------- the gun

class Gun:
    """Collects finished meshes into named moving parts, each face carrying a surface kind and a tint."""

    def __init__(self, name):
        self.name = name
        self.parts = {}
        self.pivot = {}
        self.info = {}

    def put(self, o, kind, tint=1.0, part='body'):
        for q in flat([o]):
            n = len(q.data.polygons)
            a = q.data.attributes.new('kind', 'INT', 'FACE')
            a.data.foreach_set('value', [int(kind(*p.center, *p.normal)) for p in q.data.polygons] if callable(kind) else [int(kind)] * n)
            t = q.data.attributes.new('tint', 'FLOAT_COLOR', 'FACE')
            c = tint if isinstance(tint, tuple) else (tint, tint, tint)
            t.data.foreach_set('color', list((*c, 1.0)) * n)
            self.parts.setdefault(part, []).append(q)
        return o

    def done(self):
        """One object per part."""
        out = {}
        for k, os in self.parts.items():
            bpy.ops.object.select_all(action='DESELECT')
            for o in os: o.select_set(True)
            bpy.context.view_layer.objects.active = os[0]
            if len(os) > 1: bpy.ops.object.join()
            o = os[0]; o.name = k
            self.parts[k] = [o]
            out[k] = o
        return out
