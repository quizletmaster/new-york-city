"""Gloved hands that really hold the guns.   python hands.py right.glb ../guns [preview-dir]

Takes the rigged WebXR generic hand (MIT, Amazon 2019), turns it into a glove, and for every gun finds a pose by
placing the palm and then closing each finger joint until it touches the gun. Writes hands.txt and poses.json.
The left hand is the right hand mirrored, so it is solved against a mirrored gun.
"""
import sys, os, json, math, gzip, base64, struct, importlib
import bpy, bmesh
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
import gunlib as G
from export import normals, octa

F5 = ['thumb', 'index-finger', 'middle-finger', 'ring-finger', 'pinky-finger']
J = ['wrist'] + [f'{f}-{s}' for f in F5 for s in (['metacarpal', 'phalanx-proximal', 'phalanx-distal', 'tip'] if f == 'thumb' else ['metacarpal', 'phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip'])]
PAR = [-1] + [0 if j.endswith('metacarpal') else i for i, j in enumerate(J[1:])]
SC = 1070.0      # metres to millimetres, and a slightly larger hand
unit = lambda v: v / np.linalg.norm(v)


def rot(a, t):
    a = unit(a); c, s = math.cos(t), math.sin(t); x, y, z = a
    return np.array([[c + x * x * (1 - c), x * y * (1 - c) - z * s, x * z * (1 - c) + y * s], [y * x * (1 - c) + z * s, c + y * y * (1 - c), y * z * (1 - c) - x * s], [z * x * (1 - c) - y * s, z * y * (1 - c) + x * s, c + z * z * (1 - c)]])


class Hand:
    """Rest space: +X along the fingers, +Z towards the index side, +Y out of the palm; the origin is the wrist. Millimetres."""
    def __init__(self, glb):
        G.reset(); bpy.ops.import_scene.gltf(filepath=glb)
        arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); ob = next(o for o in bpy.data.objects if o.type == 'MESH' and 'hand' in o.name)
        jp = np.array([list(arm.matrix_world @ arm.data.bones[j].head_local) for j in J]) * SC
        sub = ob.modifiers.new('s', 'SUBSURF'); sub.levels = 1
        for m in [m for m in ob.modifiers if m.type == 'ARMATURE']: ob.modifiers.remove(m)
        dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); me.transform(ob.matrix_world)
        bm = bmesh.new(); bm.from_mesh(me); dl = bm.verts.layers.deform.verify()
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bm.verts.ensure_lookup_table(); bm.normal_update()
        v = np.array([list(x.co) for x in bm.verts]) * SC; W = np.zeros((len(v), len(J))); ix = {g.index: J.index(g.name) for g in ob.vertex_groups if g.name in J}
        for i, x in enumerate(bm.verts):
            for g, w in x[dl].items():
                if g in ix: W[i, ix[g]] += w
        W /= np.maximum(W.sum(1, keepdims=True), 1e-6)
        self.faces = [[q.index for q in f.verts] for f in bm.faces]
        k = {j: i for i, j in enumerate(J)}
        X = unit(jp[k['middle-finger-phalanx-proximal']] - jp[0]); Z = jp[k['index-finger-phalanx-proximal']] - jp[k['pinky-finger-phalanx-proximal']]; Z = unit(Z - X * (Z @ X)); Y = np.cross(Z, X)
        tip, mid = jp[k['middle-finger-tip']], jp[k['middle-finger-phalanx-proximal']]
        # the relaxed fingers bend towards the palm, which tells us which side it is on
        d = np.mean([jp[k[f'{f}-tip']] - jp[k[f'{f}-phalanx-proximal']] for f in F5[1:]], 0); thumb = jp[k['thumb-tip']] - jp[0]
        M = np.stack([X, Y, Z]); self.jp = (jp - jp[0]) @ M.T; self.v = (v - jp[0]) @ M.T
        if (self.jp[k['thumb-tip']][1]) < 0: self.flip = True; self.jp[:, 1] *= -1; self.v[:, 1] *= -1; self.faces = [f[::-1] for f in self.faces]
        self.W = W; self.k = k
        # work out each finger's hinge: across the finger, in the plane of the palm
        self.ax = {}
        for f in F5[1:]:
            a, b = self.jp[k[f + '-phalanx-proximal']], self.jp[k[f + '-tip']]; self.ax[f] = unit(np.cross(unit(b - a), [0, 1, 0]))
        a, b, c = (self.jp[k['thumb-' + s]] for s in ('metacarpal', 'phalanx-proximal', 'tip')); self.ax['thumb'] = unit(np.cross(unit(c - b), unit(np.array([.25, .55, -1.0]))))
        self.rad = {}
        for f in F5:
            for j in [j for j in J if j.startswith(f)]:
                i = k[j]; s = W[:, i] > .6
                if s.sum() < 5 or i + 1 >= len(J): self.rad[i] = 7.5; continue
                p, q = self.jp[i], self.jp[i + 1] if not j.endswith('tip') else self.jp[i]; d = q - p; L = max(d @ d, 1e-6); t = np.clip(((self.v[s] - p) @ d) / L, 0, 1)
                self.rad[i] = float(np.median(np.linalg.norm(self.v[s] - p - t[:, None] * d, axis=1)))
        self.normals()

    def normals(self, v=None):
        v = self.v if v is None else v; n = np.zeros_like(v)
        for f in self.faces:
            p = v[f]; q = np.cross(p[1] - p[0], p[2] - p[0]) + (np.cross(p[2] - p[0], p[3] - p[0]) if len(f) > 3 else 0); n[f] += q
        self.n = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); return self.n

    def fk(self, pose):
        """pose: {finger: [spread, a0, a1, a2]}; thumb: [swing, a0, a1, a2]. Returns a 3x4 skin matrix for each joint."""
        R = [np.eye(3)] * len(J); P = [None] * len(J); P[0] = np.zeros(3); R[0] = np.eye(3)
        for i, j in enumerate(J):
            if i == 0: continue
            f = next(f for f in F5 if j.startswith(f)); s = j[len(f) + 1:]; a = pose[f]; pr, pp = R[PAR[i]], P[PAR[i]]; P[i] = pr @ (self.jp[i] - self.jp[PAR[i]]) + pp; L = np.eye(3); h = self.ax[f]
            if f == 'thumb':
                if s == 'metacarpal': L = rot(np.array([1., 0, 0]), a[0]) @ rot(h, a[1])
                elif s == 'phalanx-proximal': L = rot(h, a[2])
                elif s == 'phalanx-distal': L = rot(h, a[3])
            elif s == 'phalanx-proximal': L = rot(np.array([0., 1, 0]), a[0]) @ rot(h, a[1])
            elif s == 'phalanx-intermediate': L = rot(h, a[2])
            elif s == 'phalanx-distal': L = rot(h, a[3])
            R[i] = pr @ L
        return R, P

    def skin(self, pose, v=None):
        R, P = self.fk(pose); v = self.v if v is None else v; out = np.zeros_like(v)
        for i in range(len(J)):
            w = self.W[:, i]; s = w > 1e-4; out[s] += w[s, None] * ((v[s] - self.jp[i]) @ R[i].T + P[i])
        return out


class Grip:
    """Finds a pose for one hand on one solid."""
    def __init__(self, hand, trees):
        self.h, self.t = hand, trees if isinstance(trees, list) else [trees]
    def dist(self, p):
        b = 1e9
        for t in self.t:
            loc, n, _, d = t.find_nearest(Vector(p), 60)
            if loc is None: continue
            s = (Vector(p) - loc).dot(n); d = -d if s < 0 and d < 14 else d
            if d < b: b = d
        return b
    def clear(self, pose, f, M, o, seg, pad):
        R, P = self.h.fk(pose); k = self.h.k; names = [j for j in J if j.startswith(f)]; lo = 1e9
        for a in range(seg, len(names) - 1):
            i, e = k[names[a]], k[names[a + 1]]; r = self.h.rad.get(i, 8) + pad
            for t in (.15, .4, .65, .9): lo = min(lo, self.dist(M @ (P[i] + (P[e] - P[i]) * t) + o) - r)
        return lo
    def close(self, pose, f, M, o, pad=.6, lim=(1.55, 1.75, 1.15), keep=0):
        """Curl from the knuckle outwards; each joint stops when something past it touches."""
        a = pose[f]; first = 1 if f != 'thumb' else 0
        for q in range(3):
            if q < keep: continue
            st = .035; 
            while a[q + 1] < lim[q]:
                a[q + 1] += st
                if self.clear(pose, f, M, o, q + 1, pad) < 0: a[q + 1] -= st; break
        return pose
    def settle(self, pose, M, o, way, sink=2.2, span=40, only=None):
        """Slide the hand along 'way' until the palm skin just presses into the surface."""
        v = self.h.skin(pose); palm = (self.h.W[:, [self.h.k[j] for j in J if j.endswith('metacarpal') or j == 'wrist']].sum(1) > .5) & (self.h.n[:, 1] > .25) & (self.h.v[:, 0] > 22)
        if only is not None: palm &= only(self.h.v)
        p = v[palm][::3] @ M.T + o; lo, hi = -span, span; way = unit(np.array(way, float))
        dep = lambda s: min(self.dist(q + way * s) for q in p)
        s = -span
        while s < span and dep(s) > -sink: s += 1.0
        return o + way * s


OPEN = lambda: {'thumb': [0, 0, 0, 0], 'index-finger': [.06, 0.05, .1, .05], 'middle-finger': [.0, .05, .1, .05], 'ring-finger': [-.05, .05, .1, .05], 'pinky-finger': [-.1, .05, .1, .05]}


def frame(F, U):
    """Rotation that puts the fingers along F with the index side towards U."""
    F = unit(np.array(F, float)); U = np.array(U, float); U = unit(U - F * (U @ F)); return np.stack([F, np.cross(U, F), U], 1)


def tree_of(parts, flip=False, skip=()):
    vs, fs = [], []
    for k, o in parts.items():
        if k in skip or k.endswith('glass'): continue
        b = len(vs); s = -1 if flip else 1
        vs += [(v.co.x, v.co.y * s, v.co.z) for v in o.data.vertices]; fs += [[b + i for i in (reversed(p.vertices) if flip else p.vertices)] for p in o.data.polygons]
    return BVHTree.FromPolygons(vs, fs, all_triangles=False, epsilon=0)


def ik(grip, pose, f, M, o, target, n=60):
    """Bend one finger so that its pad comes to a point."""
    h = grip.h; k = h.k; a = pose[f]; best = (1e9, list(a))
    def err(a):
        pose[f] = a; R, P = h.fk(pose); i = k[f + '-phalanx-distal']; e = k[f + '-tip']; p = M @ (P[i] * .45 + P[e] * .55 + R[i] @ np.array([0, 5.5, 0])) + o
        return np.linalg.norm(p - target) + 6 * max(0, a[2] * .35 - a[3]) + 2.5 * abs(a[3] - a[2] * .55) + .8 * abs(a[0])
    x = np.array(a, float); st = .25; cur = err(list(x))
    for _ in range(n):
        moved = False
        for q in range(4):
            for s in (1, -1):
                y = x.copy(); y[q] += s * st * (.5 if q == 0 else 1); y = np.clip(y, [-.45, -.35, 0, 0], [.45, 1.5, 1.7, 1.2]); e = err(list(y))
                if e < cur - 1e-4: x, cur, moved = y, e, True
        if not moved: st *= .5
        if st < .004: break
    pose[f] = [float(v) for v in x]; return cur


def point(grip, pose, M, o, target, n=70):
    """Lay the thumb so its pad reaches a point on the far side, without going through anything."""
    h = grip.h; k = h.k; f = 'thumb'; lo, hi = [-1.5, -1.0, -.25, -.3], [1.3, 1.1, .9, 1.1]; best = None
    def err(a):
        pose[f] = a; R, P = h.fk(pose); i, e = k['thumb-phalanx-distal'], k['thumb-tip']; p = M @ (P[i] * .4 + P[e] * .6) + o; c = grip.clear(pose, f, M, o, 1, .3)
        return np.linalg.norm(p - target) + 7 * max(0, -c) + 3 * abs(a[2] - .2) + 3 * abs(a[3] - .25) + 2 * abs(a[0])
    rng = np.random.default_rng(5); tries = [rng.uniform(lo, hi) for _ in range(260)]; tries.sort(key=lambda a: err(list(a)))
    for s0 in tries[:7]:
        x = np.array(s0, float); cur = err(list(x)); st = .3
        for _ in range(n):
            mv = False
            for q in range(4):
                for s in (1, -1):
                    y = x.copy(); y[q] = min(hi[q], max(lo[q], y[q] + s * st)); e = err(list(y))
                    if e < cur - 1e-4: x, cur, mv = y, e, True
            if not mv: st *= .5
            if st < .006: break
        if best is None or cur < best[0]: best = (cur, x.copy())
    pose[f] = [float(v) for v in best[1]]; return best[0]


# ------------------------------------------------ where each hand goes. All in gun space, mm.
# fire: point at the top of the back strap where the web of the hand sits, plus the rake of the grip.
# hold: how the left hand carries the gun. mag: the left hand on the magazine.
SPEC = {
    'vk4': dict(web=(-199, -2, -41), rake=9, hold=dict(x=70, z=0, around=262, fwd=.62), mag=dict(z=-150), trig=(-117.5, 0, -49)),
    'kr74': dict(web=(-217, -2, -52), rake=9, hold=dict(x=72, z=-14, around=262, fwd=.62), mag=dict(z=-120), trig=(-142, 0, -56)),
    'hx9': dict(web=(-206, -2, -36), rake=9, hold=dict(x=66, z=-8, around=262, fwd=.62), mag=dict(z=-130), trig=(-108, 0, -41)),
    'mv45': dict(web=(-187, -2, -36), rake=9, hold=dict(block=(14, -50), fwd=1), mag=dict(z=-140), trig=(-84.5, 0, -47)),
    'nyx9': dict(web=(-113, -2, -33), rake=8, hold=dict(pistol=1), mag=dict(z=-112), trig=(-15.5, 0, -41)),
    'rv50': dict(web=(-129, -2, -42), rake=8, hold=dict(pistol=1), mag=dict(z=-112), trig=(-17, 0, -52)),
}


def solve(h, name, parts, log=print):
    sp = SPEC[name]; out = {}
    body = tree_of(parts, skip=('trigger', 'glass')); flip = tree_of(parts, True)
    # ---- firing hand
    g = Grip(h, body); p = OPEN(); rk = math.radians(sp['rake']); yaw = math.radians(sp.get('yaw', 26))
    up = np.array([math.sin(rk), 0, math.cos(rk)]); fwd = np.array([math.cos(rk) * math.cos(yaw), math.sin(yaw), -math.sin(rk) * math.cos(yaw)]); M = frame(fwd, up)
    k = h.k; web = np.array([66., 22, 37])      # the skin between thumb and index finger
    way = unit(np.array([.42, .9, 0])); o = np.array(sp['web'], float) - M @ web
    p['thumb'] = [-.25, -.35, -.1, 0]; o = g.settle(p, M, o - way * 4, way, 3.5, span=9)
    for f in F5[2:]: g.close(p, f, M, o)
    e = ik(g, p, 'index-finger', M, o, np.array(sp['trig'], float)); log(name, 'trigger finger off by', round(e, 1), 'mm')
    e = point(g, p, M, o, np.array(sp['web'], float) + np.array(sp.get('thumb', (36, 25, -3)), float)); log(name, 'thumb off by', round(e, 1), 'mm')
    out['fire'] = dict(M=M, o=o, pose=p)
    # ---- support hand (mirrored world)
    hd = sp['hold']; q = OPEN(); trees = [flip]
    if 'pistol' in hd:
        rv = h.skin(p) @ M.T + o; rv[:, 1] *= -1; trees.append(BVHTree.FromPolygons([tuple(v) for v in rv], [f[::-1] for f in h.faces], epsilon=0))
        g2 = Grip(h, trees); r2 = math.radians(sp['rake'] + 18); y2 = math.radians(24); M2 = frame([math.cos(r2) * math.cos(y2), math.sin(y2), -math.sin(r2) * math.cos(y2)], [math.sin(r2), .12, math.cos(r2)])
        o2 = np.array(sp['web'], float) + np.array([8, -46, -14]) - M2 @ np.array([58., 0, 26]); q['thumb'] = [-.5, -.45, -.1, 0]; o2 = g2.settle(q, M2, o2, [.25, 1, 0], 2.0)
        for f in F5[1:]: g2.close(q, f, M2, o2)
        point(g2, q, M2, o2, np.array(sp['web'], float) + np.array([82, -24, 11]))
    elif 'block' in hd:
        g2 = Grip(h, trees); x, z = hd['block']; M2 = frame([1, .12, -.12], [.1, 0, 1]); o2 = np.array([x, -60, z]) - M2 @ np.array([70., 0, 0]); q['thumb'] = [-.5, -.4, 0, 0]; o2 = g2.settle(q, M2, o2, [0, 1, 0], 2.0)
        for f in F5[1:]: g2.close(q, f, M2, o2)
        point(g2, q, M2, o2, np.array([x + 8, -27., z + 44]))
    else:
        g2 = Grip(h, trees); a = math.radians(hd['around'])      # palm direction round the bore, measured from the far side
        c = np.array([0, math.cos(a), math.sin(a)]); pn = -c
        F = unit(np.array([hd['fwd'], -c[2], c[1]])); M2 = frame(F, np.array([1., 0, 0]) - F * F[0])
        # roll the hand about its own fingers so the palm faces the gun
        o2 = np.array([hd['x'], 0, hd['z']]) + c * 62 - M2 @ np.array([80., 0, -4]); q['thumb'] = [-.3, -.35, 0, 0]; o2 = g2.settle(q, M2, o2, pn, 2.2)
        for f in F5[1:]: g2.close(q, f, M2, o2)
        point(g2, q, M2, o2, np.array([hd['x'] + 42, -30., hd['z'] + 12]))
    out['hold'] = dict(M=M2, o=o2, pose=q)
    # ---- left hand on the magazine
    mt = tree_of({'mag': parts['mag']}, True); g3 = Grip(h, mt); z = sp['mag']['z']; co = np.array([list(v.co) for v in parts['mag'].data.vertices]); near = co[abs(co[:, 2] - z) < 14]; cx = (near[:, 0].min() + near[:, 0].max()) / 2
    w = OPEN(); tilt = math.radians(28); M3 = frame([math.cos(tilt), .1, math.sin(tilt)], [-math.sin(tilt), 0, math.cos(tilt)]); o3 = np.array([cx, -50, z]) - M3 @ np.array([78., 0, 4]); w['thumb'] = [-.3, -.35, 0, 0]; o3 = g3.settle(w, M3, o3, [0, 1, 0], 2.0)
    for f in F5[1:]: g3.close(w, f, M3, o3)
    hw = near[:, 1].max(); point(g3, w, M3, o3, np.array([cx - 6, -hw - 8., z + 46]))
    out['mag'] = dict(M=M3, o=o3, pose=w)
    return out


# three.js space: (x right, y up, z back) from Blender (x forward, y left, z up). Hand rest space is converted the same way.
C = np.array([[0, -1, 0], [0, 0, 1], [-1, 0, 0]], float)


def glove(h):
    """Thickens the skin into a glove, adds armour over the knuckles, a wrist strap and a jacket sleeve."""
    v, n, W, k = h.v.copy(), h.n, h.W, h.k; seg = np.array([J[i] for i in W.argmax(1)])
    v += n * 1.15
    palm = np.clip(n[:, 1] * 1.3 + .5, 0, 1); tip = np.array([1.0 if s.endswith('distal') or s.endswith('tip') else 0 for s in seg])
    rec = [dict(v=v, f=h.faces, W=W, kind=0, a=np.stack([palm, tip, np.zeros(len(v))], 1), n=None)]
    def add(pts, faces, joint, kind, a=(0, 0, 0)):
        w = np.zeros((len(pts), len(J))); w[:, k[joint]] = 1; rec.append(dict(v=np.array(pts), f=faces, W=w, kind=kind, a=np.tile(a, (len(pts), 1)), n=None))
    def shell(c, d, s, up, L, wd, ht, joint, kind, p=2.6):
        """A domed plate: d along the finger, s across it, up out of the back of the hand."""
        P, Fc = [], []; R, S = 7, 22; prof = [(1.0, -.9), (1.0, .5), (.97, .68), (.88, .84), (.72, .93), (.36, 1.0), (.0, 1.02)]
        for r, (q, z) in enumerate(prof):
            for i in range(S):
                t = 2 * math.pi * i / S; cc, ss = math.cos(t), math.sin(t); x = math.copysign(abs(cc) ** (2 / p), cc) * q; y = math.copysign(abs(ss) ** (2 / p), ss) * q
                P.append(c + d * x * L + s * y * wd + up * (z * ht - (y * y) * ht * .55))
        for r in range(R - 1):
            for i in range(S): a_, b_ = r * S + i, r * S + (i + 1) % S; Fc.append([a_, b_, b_ + S, a_ + S])
        add(P, Fc, joint, kind)
    for i, f in enumerate(F5[1:]):
        a, b, c = (h.jp[k[f'{f}-{s}']] for s in ('metacarpal', 'phalanx-proximal', 'phalanx-intermediate')); d = unit(c - b); up = unit(np.array([0, -1., 0]) + d * d[1]); s = np.cross(d, up); r = [8.8, 9, 8.6, 7.6][i]
        shell(b - d * 1 + up * (r + 2.6), unit(unit(b - a) + d), s, up, 12.5, 9.0, 5.2, f'{f}-metacarpal', 1)
        shell((b + c) / 2 + d * 4 + up * (r + .7), d, s, up, 10.5, 6.2, 2.8, f'{f}-phalanx-proximal', 1)
    # back-of-hand plate
    bk = (h.jp[k['middle-finger-metacarpal']] + h.jp[k['middle-finger-phalanx-proximal']]) / 2 + np.array([2, -17.2, 1]); shell(bk, np.array([1., 0, 0]), np.array([0, 0, 1.]), np.array([0, -1., 0]), 17, 20, 4.2, 'middle-finger-metacarpal', 1, 3.5)
    rng = np.random.default_rng(3)
    def tube(x0, x1, rings, prof, kind, joint='wrist', wr=0, seed=0):
        S = 48; P, Fc = [], []; cy, cz = -1.5, 0
        ph = rng.uniform(0, 6.28, (7, 3))
        for r in range(rings):
            t = r / (rings - 1); x = x0 + (x1 - x0) * t; ry, rz = prof(t)
            for i in range(S):
                a = 2 * math.pi * i / S; w = 0
                for q in range(7): w += math.sin(x * (.05 + .028 * q) + a * (q % 4) + ph[q, 0]) * math.cos(a * (1 + q % 3) + ph[q, 1]) / (1 + q * .35)
                w *= wr * min(1, t * 6 + .2); P.append([x, cy + (ry + w) * math.cos(a), cz + (rz + w) * math.sin(a)])
        for r in range(rings - 1):
            for i in range(S): a_, b_ = r * S + i, r * S + (i + 1) % S; Fc.append([a_, a_ + S, b_ + S, b_])
        add(P, Fc, joint, kind, (0, 0, 0))
    L = lambda a, b: (lambda t: (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
    tube(14, -26, 14, lambda t: (22.5 + 1.2 * math.sin(t * 9), 30.5 + 1.2 * math.sin(t * 9)), 2)               # glove cuff
    tube(4, -12, 7, lambda t: (24.9 - 1.6 * abs(t - .5) ** 3 * 8, 33 - 1.6 * abs(t - .5) ** 3 * 8), 3)         # strap
    return rec


def sleeve():
    """Forearm in its own space: the cuff at the origin, running back along +Z."""
    S, R = 52, 46; rng = np.random.default_rng(8); ph = rng.uniform(0, 6.28, (9, 3)); P, Fc = [], []
    for r in range(R):
        t = r / (R - 1); z = -6 + t * 400 if r else -4; hem = 1.5 if r in (1, 2) else -3 if r == 0 else 0
        a0, b0 = 30 + 22 * min(1, t * 1.25) ** .8, 36 + 20 * min(1, t * 1.25) ** .8
        for i in range(S):
            a = 2 * math.pi * i / S; w = 0
            for q in range(9): w += math.sin(z * (.035 + .021 * q) + a * (q % 3) + 1.4 * math.sin(a * 2 + ph[q, 2]) + ph[q, 0]) * (.55 + .45 * math.cos(a * (1 + q % 2) + ph[q, 1])) / (1 + q * .3)
            sh = 1 - abs(w) * .55; w = (w * .9 + sh) * 1.5 * min(1, t * 9); P.append([(a0 + w + hem) * math.cos(a), (b0 + w + hem) * math.sin(a), z])
    for r in range(R - 1):
        for i in range(S): a_, b_ = r * S + i, r * S + (i + 1) % S; Fc.append([a_, b_, b_ + S, a_ + S])
    return np.array(P), Fc


def write(h, path):
    """One vertex: position f32x3, normal i16x2, joints u8x4, weights u8x4, kind u8, palm u8, tip u8, shade u8 = 28 bytes."""
    rec = glove(h); V, N, JI, JW, K, IX = [], [], [], [], [], []; base = 0
    def shade(v, n, faces):
        t = BVHTree.FromPolygons([tuple(p) for p in v], faces, epsilon=0); rnd = np.random.default_rng(1).normal(size=(48, 3)); rnd /= np.linalg.norm(rnd, axis=1)[:, None]; out = []
        for p, m in zip(v, n):
            hit = 0
            for d in rnd:
                d = d if d @ m > 0 else -d
                if t.ray_cast(Vector(p + m * .4), Vector(d), 26)[0] is not None: hit += 1
            out.append(1 - hit / 48)
        return np.array(out)
    allv, allf = [], []; 
    for r in rec: allf += [[i + len(allv) for i in f] for f in r['f']]; allv += [tuple(p) for p in r['v']]
    def vn(v, faces):
        n = np.zeros_like(v)
        for f in faces:
            p = v[f]; q = np.cross(p[1] - p[0], p[2] - p[0]) + (np.cross(p[2] - p[0], p[3] - p[0]) if len(f) > 3 else 0); n[f] += q
        return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    for r in rec:
        v = r['v']; n = vn(v, r['f']); c = v.mean(0)
        if r['kind'] and ((v - c) * n).sum() < 0: n = -n; r['f'] = [f[::-1] for f in r['f']]
        r['nn'] = n
    A = shade(np.array(allv), np.concatenate([r['nn'] for r in rec]), allf); at = 0
    for r in rec:
        v, W = r['v'], r['W']; o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); w /= w.sum(1, keepdims=True); m = len(v)
        V.append(v @ C.T / 1000); N.append(octa(r['nn'] @ C.T)); JI.append(o.astype(np.uint8)); JW.append(np.round(w * 255).astype(np.uint8)); K.append(np.column_stack([np.full(m, r['kind']), np.round(r['a'][:, 0] * 255), np.round(r['a'][:, 1] * 255), np.round(A[at:at + m] * 255)]).astype(np.uint8)); at += m
        for f in r['f']: IX += [f[0] + base, f[1] + base, f[2] + base] + ([f[0] + base, f[2] + base, f[3] + base] if len(f) > 3 else [])
        base += m
    sv, sf = sleeve(); sn = vn(sv, sf); SI = []
    if ((sv[:, :2]) * sn[:, :2]).sum() < 0: sn = -sn; sf = [f[::-1] for f in sf]
    for f in sf: SI += [f[0], f[1], f[2], f[0], f[2], f[3]]
    buf = [np.concatenate(V).astype('<f4').tobytes(), np.concatenate(N).astype('<i2').tobytes(), np.concatenate(JI).tobytes(), np.concatenate(JW).tobytes(), np.concatenate(K).tobytes(), np.array(IX, '<u2').tobytes(), (sv / 1000).astype('<f4').tobytes(), octa(sn).astype('<i2').tobytes(), np.array(SI, '<u2').tobytes()]
    head = dict(verts=base, index=len(IX), sverts=len(sv), sindex=len(SI), joints=(h.jp @ C.T / 1000).round(6).tolist(), parent=PAR, names=J, axes={f: (C @ h.ax[f]).round(6).tolist() for f in F5}, spread=(C @ np.array([0., 1, 0])).tolist(), swing=(C @ np.array([1., 0, 0])).tolist())
    hb = json.dumps(head, separators=(',', ':')).encode(); hb += b' ' * ((4 - (len(hb) % 4)) % 4); z = gzip.compress(struct.pack('<I', len(hb)) + hb + b''.join(b + b'\0' * ((4 - len(b) % 4) % 4) for b in buf), 9); open(path, 'wb').write(base64.b64encode(z)); print('hands', base, 'verts', len(IX) // 3, 'triangles', len(z) // 1024, 'KB')


def put(h, s, mirror=False):
    """Posed glove as Blender meshes, for a preview."""
    rec = glove(h); R, P = h.fk(s['pose']); os = []
    for r in rec:
        out = np.zeros_like(r['v'])
        for i in range(len(J)):
            w = r['W'][:, i]; q = w > 1e-4; out[q] += w[q, None] * ((r['v'][q] - h.jp[i]) @ R[i].T + P[i])
        out = out @ s['M'].T + s['o']
        if mirror: out[:, 1] *= -1
        me = bpy.data.meshes.new('h'); me.from_pydata([tuple(p) for p in out], [], r['f']); o = bpy.data.objects.new('h', me); bpy.context.scene.collection.objects.link(o); os.append((o, r['kind']))
    return os


if __name__ == '__main__':
    glb, outdir = sys.argv[1], sys.argv[2]; prev = sys.argv[3] if len(sys.argv) > 3 else None; names = sys.argv[4].split(',') if len(sys.argv) > 4 else list(SPEC)
    h = Hand(glb); print('palm side ok', h.jp[h.k['thumb-tip']].round(1), 'radii', {J[i]: round(r, 1) for i, r in h.rad.items() if 'index' in J[i]})
    if len(names) == len(SPEC): write(h, os.path.join(outdir, 'hands.txt'))
    res = {}
    for n in names:
        G.reset(); g = importlib.import_module(n).build(); parts = g.done(); s = solve(h, n, parts); pv = g.pivot.get('mag', (0, 0, 0)); res[n] = {}
        for k, q in s.items():
            m = C @ q['M'] @ C.T; o = C @ q['o'] / 1000
            res[n][k] = dict(m=[round(float(x), 5) for x in m.T.ravel()], o=[round(float(x), 5) for x in o], **{'pose': {f: [round(float(x), 4) for x in a] for f, a in q['pose'].items()}})
        if prev:
            import preview
            preview.look(parts); mats = []
            for kind, (c, r) in enumerate((((.03, .032, .035), .8), ((.02, .02, .022), .45), ((.03, .03, .03), .9), ((.05, .05, .05), .7))): m = bpy.data.materials.new(f'g{kind}'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (c[0] * 3, c[1] * 3, c[2] * 3, 1); b.inputs['Roughness'].default_value = r; mats.append(m)
            for key, mir in (('fire', False), ('hold', True)):
                for o, kind in put(h, s[key], mir): o.data.materials.append(mats[kind]); o.data.shade_smooth()
            for view in ('left', 'rright'): preview.shoot(os.path.join(prev, f'hand_{n}_{view}.png'), view, 1100, 620, zoom=1.0 if n in ('nyx9', 'rv50') else 1.35, cx=-20 if n in ('nyx9', 'rv50') else -40, cz=-40, spp=10)
    if len(names) == len(SPEC): json.dump(res, open(os.path.join(outdir, 'poses.json'), 'w'), separators=(',', ':'))
