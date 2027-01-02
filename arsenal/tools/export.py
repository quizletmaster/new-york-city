"""Build one gun, unwrap it, bake its surface map and pack the mesh.   python export.py vk4 ../guns [size]

Writes <name>.txt (base64 of gzip: JSON header + vertex and index buffers) and <name>.jpg
(red = broad ambient shadow, green = edge wear, blue = grime in tight corners).
"""
import sys, os, json, gzip, base64, struct, importlib, math, time
import bpy, bmesh
import numpy as np
import gunlib as G

SKIP = (G.MARK, G.GLASS, G.GLOW, G.DARK)      # flat-looking kinds that need no map


def cull(o, rays=40):
    """Drop faces buried inside other solids of the same part: no ray from them ever gets out."""
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector
    bm = bmesh.new(); bm.from_mesh(o.data)
    tree = BVHTree.FromBMesh(bm, epsilon=0)
    rnd = np.random.default_rng(4).normal(size=(256, 3)); rnd /= np.linalg.norm(rnd, axis=1)[:, None]
    dirs = [Vector(d) for d in rnd]
    dead = []
    for i, f in enumerate(bm.faces):
        n = f.normal
        if n.length < .5: dead.append(f); continue
        vs = [v.co for v in f.verts]; c = f.calc_center_median()
        pts = [c] + [c.lerp(v, .92) for v in (vs if len(vs) < 7 else vs[::max(1, len(vs) // 6)])]
        # a long face can have both ends buried and its middle in the open, so look all along it
        far = max((v - c).length for v in vs)
        if far > 9:
            k = len(vs)
            for t in np.linspace(.04, .96, min(28, int(far / 3) + 3)):
                for q in range(0, k, max(1, k // 4)):
                    a, b = vs[q].lerp(vs[(q + 1) % k], t), c
                    pts.append(a.lerp(b, .06))
        ok = False
        for j in range(max(rays * (2 if len(vs) > 6 else 1), len(pts) * 5)):
            d = dirs[(i * 7 + j) % 256]
            k = d.dot(n)
            if abs(k) < .03: continue
            if k < 0: d = -d
            if tree.ray_cast(pts[j % len(pts)] + n * .012, d)[0] is None: ok = True; break
        if not ok: dead.append(f)
    k = len(dead)
    bmesh.ops.delete(bm, geom=dead, context='FACES')
    bm.to_mesh(o.data); bm.free()
    return k


def thin(o):
    """Mark faces with almost nothing behind them, so a thin plate is not taken for one big worn edge."""
    from mathutils.bvhtree import BVHTree
    bm = bmesh.new(); bm.from_mesh(o.data); tree = BVHTree.FromBMesh(bm, epsilon=0); out = []
    for f in bm.faces:
        c = f.calc_center_median(); h = tree.ray_cast(c - f.normal * .01, -f.normal)
        ext = f.calc_area() / max(1e-6, f.calc_perimeter() / 2)
        out.append(1.0 if h[0] is not None and h[3] < 3.2 and ext > 1.6 else 0.0)
    bm.free(); a = o.data.attributes.new('thin', 'FLOAT', 'FACE'); a.data.foreach_set('value', out)


def unwrap(parts):
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts.values():
        me = o.data
        if not me.uv_layers: me.uv_layers.new(name='uv')
        k = np.empty(len(me.polygons), np.int32); me.attributes['kind'].data.foreach_get('value', k)
        me.polygons.foreach_set('select', ~np.isin(k, SKIP)); me.update()
        o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_mode(type='FACE')
    bpy.ops.uv.smart_project(angle_limit=math.radians(70), island_margin=.0012, area_weight=.3, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    for o in parts.values():      # park everything unmapped in one corner
        me = o.data
        k = np.empty(len(me.polygons), np.int32); me.attributes['kind'].data.foreach_get('value', k)
        uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers.active.data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
        for p in np.nonzero(np.isin(k, SKIP))[0]:
            q = me.polygons[int(p)]; uv[q.loop_start:q.loop_start + q.loop_total] = -1
        me.uv_layers.active.data.foreach_set('uv', uv.ravel())


def bake(parts, out, size, spp):
    s = bpy.context.scene
    s.render.engine = 'CYCLES'; s.cycles.samples = spp; s.cycles.use_denoising = False
    img = bpy.data.images.new('bake', size, size, float_buffer=True); img.generated_color = (1, 0, 0, 1)
    m = bpy.data.materials.new('bake'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    N = nt.nodes.new
    def ao(dist, inside, n):
        a = N('ShaderNodeAmbientOcclusion'); a.inside = inside; a.samples = n; a.inputs['Distance'].default_value = dist; a.only_local = inside
        return a.outputs['AO']
    c = N('ShaderNodeCombineColor')
    
    # worn edges: where the metal is thin enough for light to reach through, or for plates, only along the rim
    bv = N('ShaderNodeBevel'); bv.samples = 12; bv.inputs['Radius'].default_value = .9
    ge = N('ShaderNodeNewGeometry'); dt = N('ShaderNodeVectorMath'); dt.operation = 'DOT_PRODUCT'; nt.links.new(bv.outputs[0], dt.inputs[0]); nt.links.new(ge.outputs['True Normal'], dt.inputs[1])
    rim = N('ShaderNodeMapRange'); rim.inputs['From Min'].default_value = .72; rim.inputs['From Max'].default_value = .99; nt.links.new(dt.outputs['Value'], rim.inputs['Value'])
    at = N('ShaderNodeAttribute'); at.attribute_name = 'thin'; mx = N('ShaderNodeMix'); mx.data_type = 'FLOAT'; nt.links.new(at.outputs['Fac'], mx.inputs['Factor']); nt.links.new(ao(2.4, True, 12), mx.inputs['A']); nt.links.new(rim.outputs[0], mx.inputs['B']); nt.links.new(mx.outputs['Result'], c.inputs[1])
    nt.links.new(ao(42, False, 16), c.inputs[0]); nt.links.new(ao(5, False, 10), c.inputs[2])
    e = N('ShaderNodeEmission'); nt.links.new(c.outputs[0], e.inputs[0])
    o = N('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], o.inputs[0])
    t = N('ShaderNodeTexImage'); t.image = img; nt.nodes.active = t
    for p in parts.values():
        p.data.materials.clear(); p.data.materials.append(m)
        p.data.polygons.foreach_set('material_index', [0] * len(p.data.polygons))
    ALONE = {'mag', 'barrel', 'charge'} | ({'bolt'} if 'barrel' not in parts and 'hammer' not in parts else set())
    for k, p in parts.items():
        if k.endswith('glass'): continue
        for q, r in parts.items(): r.hide_render = (k in ALONE and q != k) or q.endswith('glass') or (q == 'mag' and k != 'mag' and k != 'body')
        bpy.ops.object.select_all(action='DESELECT'); p.select_set(True); bpy.context.view_layer.objects.active = p
        s.render.bake.margin = 6; s.render.bake.use_clear = False
        bpy.ops.object.bake(type='EMIT', margin=6, use_clear=False)
    a = np.array(img.pixels[:], np.float32).reshape(size, size, 4)[::-1, :, :3]
    a[..., 1] = np.clip((1 - a[..., 1]) * 1.0, 0, 1)
    a[..., 2] = 1 - a[..., 2]
    from PIL import Image
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
    im.save(out, quality=86, subsampling=0, optimize=True)


def normals(me, lim=50):
    """Area-weighted corner normals, so flats stay flat and the broken edges roll between them."""
    c = math.cos(math.radians(lim))
    nf = len(me.polygons)
    fn = np.empty(nf * 3, np.float64); me.polygons.foreach_get('normal', fn); fn = fn.reshape(-1, 3)
    fa = np.empty(nf, np.float64); me.polygons.foreach_get('area', fa)
    ls = np.empty(nf, np.int32); me.polygons.foreach_get('loop_start', ls)
    lt = np.empty(nf, np.int32); me.polygons.foreach_get('loop_total', lt)
    lv = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', lv)
    lf = np.repeat(np.arange(nf), lt)[np.argsort(np.concatenate([np.arange(a, a + b) for a, b in zip(ls, lt)]))] if nf else []
    order = np.argsort(lv, kind='stable'); sv = lv[order]
    st = np.searchsorted(sv, np.arange(len(me.vertices) + 1))
    out = np.empty((len(lv), 3))
    for v in range(len(me.vertices)):
        L = order[st[v]:st[v + 1]]
        if not len(L): continue
        F = lf[L]; n = fn[F]; d = n @ n.T > c
        r = d @ (n * (fa[F] + 1e-7)[:, None])
        out[L] = r / np.maximum(1e-12, np.linalg.norm(r, axis=1))[:, None]
    return out


def octa(n):
    n = n / np.abs(n).sum(1, keepdims=True)
    xy = n[:, :2].copy(); neg = n[:, 2] < 0
    s = np.where(xy >= 0, 1, -1)
    xy[neg] = ((1 - np.abs(xy[:, ::-1])) * s)[neg]
    return np.round(xy * 32767).astype(np.int16)


def pack(g, parts, path):
    pal, buf, head = [], b'', []
    # Blender (x fwd, y left, z up) in mm -> three.js (x right, y up, z back) in metres
    conv = lambda a: np.stack([-a[:, 1], a[:, 2], -a[:, 0]], 1)
    tris = 0
    for name, o in parts.items():
        me = o.data; me.calc_loop_triangles()
        co = np.empty(len(me.vertices) * 3, np.float64); me.vertices.foreach_get('co', co); co = conv(co.reshape(-1, 3)) / 1000
        nr = conv(normals(me))
        lt = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('loops', lt)
        pi = np.empty(len(me.loop_triangles), np.int32); me.loop_triangles.foreach_get('polygon_index', pi)
        lv = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', lv)
        kd = np.empty(len(me.polygons), np.int32); me.attributes['kind'].data.foreach_get('value', kd)
        tc = np.empty(len(me.polygons) * 4, np.float32); me.attributes['tint'].data.foreach_get('color', tc); tc = np.round(tc.reshape(-1, 4)[:, :3], 3)
        uq, ti = np.unique(tc, axis=0, return_inverse=True); ti = ti.ravel()
        remap = []
        for u in uq:
            u = [round(float(x), 3) for x in u]
            if u not in pal: pal.append(u)
            remap.append(pal.index(u))
        ti = np.array(remap)[ti]
        uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers.active.data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
        lo, hi = co.min(0), co.max(0); sp = np.maximum(hi - lo, 1e-6)
        rec = np.zeros(len(lt), dtype=[('p', '<u2', 3), ('k', 'u1'), ('t', 'u1'), ('n', '<i2', 2), ('u', '<u2', 2)])
        rec['p'] = np.round((co[lv[lt]] - lo) / sp * 65535); f = np.repeat(pi, 3)
        rec['k'] = kd[f]; rec['t'] = ti[f]; rec['n'] = octa(nr[lt])
        u2 = uv[lt].copy(); u2[:, 1] = 1 - u2[:, 1]; rec['u'] = np.round(np.clip(u2, 0, 1) * 65535); rec['u'][uv[lt][:, 0] < 0] = 0
        raw = rec.view(np.dtype((np.void, rec.dtype.itemsize))).ravel()
        _, first, inv = np.unique(raw, return_index=True, return_inverse=True)
        # keep first-use order: better for the GPU cache and for gzip
        rank = np.empty(len(first), np.int64); so = np.argsort(first); rank[so] = np.arange(len(first))
        idx = rank[inv.ravel()].reshape(-1, 3); vb = rec[first[so]]
        deg = (idx[:, 0] == idx[:, 1]) | (idx[:, 1] == idx[:, 2]) | (idx[:, 0] == idx[:, 2]); idx = idx[~deg]
        planes = vb.tobytes(); planes = np.frombuffer(planes, np.uint8).reshape(-1, 16).T.tobytes()          # byte planes gzip far better
        ix = idx.ravel().astype(np.int64); d = np.diff(ix, prepend=0).astype('<i4'); ib = np.frombuffer(d.tobytes(), np.uint8).reshape(-1, 4).T.tobytes()
        pv = g.pivot.get(name, (0, 0, 0))
        head.append(dict(name=name, verts=len(vb), index=len(ix), min=[round(float(x), 6) for x in lo], size=[round(float(x), 6) for x in sp], pivot=[round(-pv[1] / 1000, 5), round(pv[2] / 1000, 5), round(-pv[0] / 1000, 5)]))
        buf += planes + ib; tris += len(idx)
    info = {}
    for k, v in g.info.items():
        info[k] = [round(-v[1] / (1 if k == 'magdir' else 1000), 5), round(v[2] / (1 if k == 'magdir' else 1000), 5), round(-v[0] / (1 if k == 'magdir' else 1000), 5)] if isinstance(v, (list, tuple)) else v / 1000
    h = json.dumps(dict(name=g.name, palette=pal, parts=head, info=info), separators=(',', ':')).encode()
    z = gzip.compress(struct.pack('<I', len(h)) + h + buf, 9)
    open(path, 'wb').write(base64.b64encode(z))
    return tris, len(z)


if __name__ == '__main__':
    name, out = sys.argv[1], sys.argv[2]; size = int(sys.argv[3]) if len(sys.argv) > 3 else 1536; spp = int(sys.argv[4]) if len(sys.argv) > 4 else 6
    t = time.time(); G.reset(); g = importlib.import_module(name).build(); parts = g.done()
    print('culled', {k: cull(o) for k, o in parts.items()})
    for o in parts.values(): thin(o)
    unwrap(parts); t1 = time.time()
    tris, n = pack(g, parts, os.path.join(out, name + '.txt')); t2 = time.time()
    if size: bake(parts, os.path.join(out, name + '.jpg'), size, spp)
    print(name, tris, 'triangles', n // 1024, 'KB gzip | unwrap', round(t1 - t, 1), 'pack', round(t2 - t1, 1), 'bake', round(time.time() - t2, 1), os.path.getsize(os.path.join(out, name + '.jpg')) // 1024 if size else '', 'KB jpg')
