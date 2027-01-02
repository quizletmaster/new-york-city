# Dresses the repo's CC0 human bodies (made with MakeHuman) for the wasteland and packs them for the game.
# Every strap, plate and mask is shaped by casting rays at the body it sits on, so it fits whoever wears it.
# Run with Blender's Python module:  python people.py OUT_DIR [name ...]   (add --png FILE for a picture instead)
import bpy, bmesh, json, math, sys, os, gzip, base64, struct, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.join(HERE, '../../data/people/')
BONES = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head'] + [b + s for s in ('_l', '_r') for b in ('clavicle', 'upperarm', 'lowerarm', 'lowertwist', 'hand')] + [b + s for s in ('_l', '_r') for b in ('thigh', 'calf', 'foot', 'ball')]
CLOTH, SKIN, HAIR, CANVAS, LEATHER, PAINT, STEEL, RUBBER, POLY, GLASS, BRASS, GLOW, WOOD = range(13)
rs = np.random.RandomState(7)
norm = lambda v: np.asarray(v, float) / (np.linalg.norm(v) + 1e-12)
def lin(h): c = np.array([(h >> 16) & 255, (h >> 8) & 255, h & 255]) / 255.; return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def rot(ax, a):
    x, y, z = norm(ax); c, s = math.cos(a), math.sin(a); C = 1 - c
    return np.array([[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, c + z * z * C]])
def frame(n, up=(0, 1, 0)): n = norm(n); x = norm(np.cross(up, n)); return np.stack([x, np.cross(n, x), n], 1)  # columns: right, up, out

def read(name):
    J = json.load(open(SRC + name + '.json')); B = open(SRC + name + '.bin', 'rb').read(); out = {}
    for part, m in J['meshes'].items():
        g = lambda k: np.frombuffer(B, m[k][2], m[k][1], m[k][0]); out[part] = dict(P=g('pos').reshape(-1, 3) * 2.2 / 32767., uv=g('uv').reshape(-1, 2) / 65535., F=g('idx').reshape(-1, 3).astype(int), si=g('si').reshape(-1, 4).astype(int), sw=g('sw').reshape(-1, 4) / 255.)
    return J, out

class Body:
    def __init__(s, base, head=None):
        J, M = read(base); s.J = J; names = [b[0] for b in J['bones']]; s.b = {b[0]: (np.array(b[2]), np.array(b[3])) for b in J['bones']}; par = {b[0]: b[1] for b in J['bones']}
        def home(n):
            while n not in BONES: n = par.get(n) or 'pelvis'
            return BONES.index(n)
        for k, m in M.items():
            W = np.zeros((len(m['P']), len(names))); np.add.at(W, (np.arange(len(W))[:, None], m['si']), m['sw']); m['full'] = W / np.maximum(W.sum(1, keepdims=True), 1e-9)
        s.grip(M, names, par); mp = np.array([home(n) for n in names])
        for m in M.values(): w = np.zeros((len(m['P']), len(BONES))); [np.add.at(w, (slice(None), mp[i]), m['full'][:, i]) for i in range(len(names))]; m['W'] = w
        s.M = M; s.keep('cloth', lambda m, c: not (abs(c['mid'][0]) > .40 and c['mid'][1] < 1.09)); hb = [BONES.index(n) for n in ('head', 'neck_01')]; hands = [BONES.index('hand_l'), BONES.index('hand_r')]
        sk = M['skin']; isH = sk['W'][:, hb].sum(1) > .4; isA = sk['W'][:, hands + [BONES.index('lowerarm_l'), BONES.index('lowerarm_r'), BONES.index('lowertwist_l'), BONES.index('lowertwist_r')]].sum(1) > .5
        s.hands = s.cut(sk, isA); s.head = s.cut(sk, isH | (sk['P'][:, 1] > 1.46) & ~isA); s.hair = M['hair']; s.cloth = M['cloth']; s.src = {'cloth': base, 'skin': base, 'hair': base}
        if head:
            J2, H = read(head); n2 = [b[0] for b in J2['bones']]; b2 = {b[0]: np.array(b[2]) for b in J2['bones']}; par2 = {b[0]: b[1] for b in J2['bones']}
            def home2(n):
                while n not in BONES: n = par2.get(n) or 'pelvis'
                return BONES.index(n)
            mp2 = np.array([home2(n) for n in n2]); d = s.b['neck_01'][0] - b2['neck_01'] + np.array([0, .004, .004])
            for k in ('skin', 'hair'):
                m = H[k]; W = np.zeros((len(m['P']), len(BONES))); [np.add.at(W, (np.arange(len(W)), mp2[m['si'][:, i]]), m['sw'][:, i]) for i in range(4)]; m['W'] = W / np.maximum(W.sum(1, keepdims=True), 1e-9); m['P'] = m['P'] + d
            sk2 = H['skin']; s.head = s.cut(sk2, (sk2['W'][:, hb].sum(1) > .4) | (sk2['P'][:, 1] > 1.50) & (abs(sk2['P'][:, 0]) < .13)); s.hair = H['hair']; s.src['skin'] = s.src['hair'] = head
            h0 = s.b['head'][0]; s.eye = np.array(J2['info']['eye']) + d
        else: s.eye = np.array(J['info']['eye'])
        # bodies to cast at, one for each part of the person
        both = s.join([s.cloth, s.head, s.hands, s.hair]); cl = s.join([s.cloth, s.head, s.hands]); ix = lambda *n: [BONES.index(q) for q in n]; f = lambda m, w: BVHTree.FromPolygons(m['P'].tolist(), m['F'][w].tolist())
        W = cl['W'][cl['F']].mean(1); s.T = {'torso': f(cl, W[:, ix('pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'thigh_l', 'thigh_r', 'clavicle_l', 'clavicle_r', 'head')].sum(1) > .5), 'trunk': f(cl, W[:, ix('pelvis', 'spine_01', 'spine_02', 'spine_03', 'thigh_l', 'thigh_r', 'clavicle_l', 'clavicle_r')].sum(1) > .62), 'head': f(both, (both['W'][both['F']].mean(1)[:, ix('head', 'neck_01')].sum(1) > .5)), 'face': f(s.head, np.ones(len(s.head['F']), bool)), 'all': f(both, np.ones(len(both['F']), bool))}
        for a in 'lr': s.T['arm_' + a] = f(cl, W[:, ix('upperarm_' + a, 'lowerarm_' + a, 'lowertwist_' + a, 'hand_' + a, 'clavicle_' + a)].sum(1) > .5); s.T['leg_' + a] = f(cl, W[:, ix('thigh_' + a, 'calf_' + a, 'foot_' + a)].sum(1) > .5)
        s.near = KDTree(len(cl['P'])); [s.near.insert(p, i) for i, p in enumerate(cl['P'])]; s.near.balance(); s.nW = cl['W']
    def cut(s, m, keep): f = keep[m['F']].all(1); u, inv = np.unique(m['F'][f], return_inverse=True); return dict(P=m['P'][u], uv=m['uv'][u], W=m['W'][u], F=inv.reshape(-1, 3))
    def join(s, L): o = 0; P, F, W = [], [], []; [(P.append(m['P']), F.append(m['F'] + sum(len(q) for q in P[:-1])), W.append(m['W'])) for m in L]; return dict(P=np.concatenate(P), F=np.concatenate(F), W=np.concatenate(W))
    def parts(s, m):  # loose pieces, joined across seams
        key = np.round(m['P'] * 4000).astype(int); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel(); p = np.arange(inv.max() + 1)
        def find(a):
            while p[a] != a: p[a] = p[p[a]]; a = p[a]
            return a
        for a, b, c in inv[m['F']]: ra, rb, rc = find(a), find(b), find(c); p[rb] = ra; p[find(rc)] = ra
        return np.array([find(a) for a in inv])
    def keep(s, k, test): m = s.M[k]; L = s.parts(m); ok = np.zeros(len(L), bool); [ok.__setitem__(L == i, test(m, dict(mid=m['P'][L == i].mean(0), n=(L == i).sum(), lo=m['P'][L == i].min(0), hi=m['P'][L == i].max(0)))) for i in np.unique(L)]; W = m['W']; r = s.cut(m, ok); m.update(r)
    def grip(s, M, names, par):  # close the hands: right round a pistol grip, left under a handguard
        X = {n: np.eye(4) for n in names}; I = s.J['info']['hands']
        for h in 'lr':
            ac, f, n = (norm(I[h][k]) for k in ('ac', 'f', 'n')); sg = 1 if np.dot(np.cross(ac, f), n) > 0 else -1
            C = {'index': (28, 42, 20), 'middle': (62, 78, 42), 'ring': (66, 80, 44), 'pinky': (70, 80, 44)} if h == 'r' else {'index': (38, 48, 28), 'middle': (44, 52, 30), 'ring': (48, 54, 32), 'pinky': (52, 56, 34)}
            for fg, A in C.items():
                for i, a in enumerate(A): nm = f'{fg}_0{i+1}_{h}'; T = np.eye(4); R = rot(ac, sg * math.radians(a)); p = s.b[nm][0]; T[:3, :3] = R; T[:3, 3] = p - R @ p; X[nm] = X[par[nm]] @ T
            for i, a in enumerate((16, 24, 30) if h == 'r' else (4, 12, 14)): nm = f'thumb_0{i+1}_{h}'; T = np.eye(4); ax = norm(np.cross(s.b[nm][1] - s.b[nm][0], n * sg)); R = rot(norm(f * .55 + n * sg * .15), (1 if h == 'l' else -1) * math.radians(a * .8)) ; p = s.b[nm][0]; T[:3, :3] = R; T[:3, 3] = p - R @ p; X[nm] = X[par[nm]] @ T
        A = np.stack([X[n] for n in names])
        for m in M.values(): H = np.concatenate([m['P'], np.ones((len(m['P']), 1))], 1); m['P'] = np.einsum('vb,bij,vj->vi', m['full'], A, H)[:, :3]

class Gear:
    def __init__(s, B): s.B = B; s.L = []; s.pal = [(1, 1, 1)]
    def tint(s, h): c = tuple(lin(h)) if isinstance(h, int) else tuple(h); (c in s.pal) or s.pal.append(c); return s.pal.index(c)
    def add(s, P, F, kind, tint, bind): s.L.append(dict(P=np.asarray(P, float), F=F, k=kind, t=s.tint(tint), b=bind)); return s
    def hit(s, tree, O, D, far=.7): h = s.B.T[tree].ray_cast(Vector(O + D * far), Vector(-D), far); return far - h[3] if h[0] is not None else np.nan
    def fill(s, r, per=False):
        r = r.copy()
        for _ in range(60):
            bad = np.isnan(r)
            if not bad.any(): break
            if bad.all(): r[:] = .1; break
            q = np.pad(r, ((1, 1), (1, 1)), constant_values=np.nan); 
            if per: q[1:-1, 0] = r[:, -1]; q[1:-1, -1] = r[:, 0]
            n = np.nanmean(np.stack([q[:-2, 1:-1], q[2:, 1:-1], q[1:-1, :-2], q[1:-1, 2:], np.full(r.shape, np.nan)]), 0) if bad.any() else r; r[bad] = n[bad]
        return r
    def smooth(s, r, n, per=False):
        for _ in range(n): q = np.pad(r, 1, mode='edge'); q = q.copy(); (per and (q.__setitem__((slice(1, -1), 0), r[:, -1]), q.__setitem__((slice(1, -1), -1), r[:, 0]))); r = (r * 2 + q[:-2, 1:-1] + q[2:, 1:-1] + q[1:-1, :-2] + q[1:-1, 2:]) / 6
        return r
    # a plate, mask or cloth laid over the body. fn(u, v) -> (origin, outward direction), u and v in 0..1
    def shell(s, tree, fn, nu, nv, kind, tint, bind, off=.006, th=.006, sm=8, rnd=.35, per=False, roll=1., far=.7, back=True, cap=9):
        U = np.linspace(0, 1, nu, endpoint=not per); V = np.linspace(0, 1, nv); O = np.zeros((nv, nu, 3)); D = O.copy(); uv = np.zeros((nv, nu, 2))
        for j, v in enumerate(V):
            for i, u in enumerate(U):
                a, b = u, v
                if not per: x, y = u * 2 - 1, v * 2 - 1; cx, cy = x * math.sqrt(1 - y * y / 2), y * math.sqrt(1 - x * x / 2); a, b = (x + (cx - x) * rnd + 1) / 2, (y + (cy - y) * rnd + 1) / 2
                o, d = fn(a, b); O[j, i] = o; D[j, i] = norm(d); uv[j, i] = a, b
        r = np.array([[s.hit(tree, O[j, i], D[j, i], far) for i in range(nu)] for j in range(nv)]); r = np.where(r > cap, cap, r); r = s.fill(r, per); q = s.smooth(r, sm, per); q = s.smooth(np.maximum(q, r), 2, per); q = np.maximum(q, r - .002)
        o = np.array([[off(*uv[j, i]) if callable(off) else off for i in range(nu)] for j in range(nv)]); e = np.ones((nv, nu)); e[0] = e[-1] = .35 if roll else 1
        if not per: e[:, 0] = e[:, -1] = .35 if roll else 1
        out = O + D * (q + o + th * e)[..., None]; inn = O + D * (q + o * .4)[..., None]; P = np.concatenate([out.reshape(-1, 3), inn.reshape(-1, 3)]); n = nu * nv; F = []; I = lambda j, i: j * nu + i % nu
        for j in range(nv - 1):
            for i in range(nu if per else nu - 1): a, b, c, d = I(j, i), I(j, i + 1), I(j + 1, i + 1), I(j + 1, i); F.append((a, b, c, d)); back and F.append((d + n, c + n, b + n, a + n))
        rim = lambda a, b: F.append((b, a, a + n, b + n))
        for i in range(nu if per else nu - 1): rim(I(0, i), I(0, i + 1)); rim(I(nv - 1, i + 1), I(nv - 1, i))
        if not per: [(rim(I(j + 1, 0), I(j, 0)), rim(I(j, nu - 1), I(j + 1, nu - 1))) for j in range(nv - 1)]
        # wind every face outward
        c = out.reshape(-1, 3); a, b, d = F[0][:3]; g = np.cross(P[F[len(F) // 3][1]] - P[F[len(F) // 3][0]], P[F[len(F) // 3][2]] - P[F[len(F) // 3][0]]); k = F[0]; test = 0
        for f in F[:: 2 if back else 1][: (nv - 1) * (nu - 1) // 1]: test += np.dot(np.cross(P[f[1]] - P[f[0]], P[f[2]] - P[f[0]]), D.reshape(-1, 3)[f[0] % n])
        if test < 0: F = [f[::-1] for f in F]
        s.add(P, F, kind, tint, bind); return lambda u, v: s.at(O, D, q + o + th, uv, u, v)
    def at(s, O, D, r, uv, u, v): k = np.argmin(((uv - [u, v]) ** 2).sum(-1)); j, i = np.unravel_index(k, r.shape); return O[j, i] + D[j, i] * r[j, i], D[j, i]
    # a strap in a plane: it starts at angle a0 and runs round to a1
    def strap(s, tree, c, e1, e2, a0, a1, n, w, kind, tint, bind, off=.003, th=.004, sm=5, pull=0, far=.7):
        c = np.asarray(c, float); e1 = norm(e1); e2 = norm(np.asarray(e2, float) - e1 * np.dot(e1, e2)); A = np.radians(np.linspace(a0, a1, n)); D = np.cos(A)[:, None] * e1 + np.sin(A)[:, None] * e2; loop = abs(abs(a1 - a0) - 360) < 1e-6; m = np.cross(e1, e2); r = np.array([max([x for x in (s.hit(tree, c + m * q, d, far) for q in (-w * .4, 0, w * .4)) if x == x] or [np.nan]) for d in D]); r = s.fill(r[None], loop)[0]; q = r.copy()
        for _ in range(sm): p = np.pad(q, 1, mode='edge'); loop and (p.__setitem__(0, q[-2]), p.__setitem__(-1, q[1])); q = np.maximum((p[:-2] + 2 * p[1:-1] + p[2:]) / 4, r - .001)
        P = c + D * (q + off)[:, None]; T = np.gradient(P, axis=0); loop and (T.__setitem__(0, P[1] - P[-2]), T.__setitem__(-1, P[1] - P[-2])); T /= np.linalg.norm(T, axis=1, keepdims=True); N = D - T * (D * T).sum(1, keepdims=True); N /= np.linalg.norm(N, axis=1, keepdims=True); S = np.cross(T, N); sec = [(-.5, 0), (-.5, .7), (-.4, 1), (.4, 1), (.5, .7), (.5, 0)]; V = np.concatenate([[P[i] + S[i] * w * x + N[i] * th * y for x, y in sec] for i in range(n)]); F = []
        for i in range(n - 1): [F.append((i * 6 + k, i * 6 + k + 1, i * 6 + 7 + k, i * 6 + 6 + k)) for k in range(5)]
        f = F[0]; g = np.cross(V[F[2][1]] - V[F[2][0]], V[F[2][2]] - V[F[2][0]]); 
        if np.dot(g, N[0]) < 0: F = [f[::-1] for f in F]
        s.add(V, F, kind, tint, bind); return P + N * th, N, T
    def box(s, c, size, R, kind, tint, bind, bev=.006):
        h = np.array(size) / 2; b = min(bev, *(h * .9)); V = []; F = []; bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); 
        for v in bm.verts: v.co = Vector(np.array(v.co) * size)
        bmesh.ops.bevel(bm, geom=list(bm.edges) + list(bm.verts), offset=b, segments=2 if bev > .012 else 1, affect='EDGES', profile=.6); bm.verts.index_update(); V = np.array([v.co[:] for v in bm.verts]); F = [tuple(v.index for v in f.verts) for f in bm.faces]; bm.free(); return s.add(np.asarray(c) + V @ np.asarray(R).T, F, kind, tint, bind)
    def lathe(s, prof, c, ax, kind, tint, bind, seg=18, sq=(1, 1), up=(0, 1, 0)):
        R = frame(ax, up if abs(np.dot(norm(ax), up)) < .95 else (0, 0, 1)); V = []; F = []; m = len(prof)
        for r, h in prof: [V.append(np.asarray(c) + R @ np.array([math.cos(t) * r * sq[0], math.sin(t) * r * sq[1], h])) for t in np.linspace(0, 2 * math.pi, seg, endpoint=False)]
        for j in range(m - 1): [F.append((j * seg + i, j * seg + (i + 1) % seg, j * seg + seg + (i + 1) % seg, j * seg + seg + i)) for i in range(seg)]
        if prof[-1][0] > 1e-4: F.append(tuple((m - 1) * seg + i for i in range(seg)))
        if prof[0][0] > 1e-4: F.append(tuple(seg - 1 - i for i in range(seg)))
        return s.add(V, F, kind, tint, bind)
    def tube(s, pts, r, kind, tint, bind, seg=8):
        pts = np.asarray(pts, float); T = np.gradient(pts, axis=0); V = []; F = []; up = np.array([0, 1, 0.01])
        for p, t in zip(pts, T): R = frame(t, up if abs(np.dot(norm(t), norm(up))) < .95 else (1, 0, 0)); [V.append(p + R @ np.array([math.cos(a) * r, math.sin(a) * r, 0])) for a in np.linspace(0, 2 * math.pi, seg, endpoint=False)]
        for j in range(len(pts) - 1): [F.append((j * seg + i, j * seg + (i + 1) % seg, j * seg + seg + (i + 1) % seg, j * seg + seg + i)) for i in range(seg)]
        F.append(tuple(seg - 1 - i for i in range(seg))); F.append(tuple((len(pts) - 1) * seg + i for i in range(seg))); return s.add(V, F, kind, tint, bind)
    def bolt(s, p, n, bind, r=.007, tint=0x8a8378): return s.lathe([(r, -.003), (r, .002), (r * .6, .005), (0, .0055)], p, n, STEEL, tint, bind, 8)

# ---- what people wear -----------------------------------------------------------------------------------------
X, Y, Z = np.eye(3); rad = math.radians
class Kit(Gear):
    def round_(s, a0, a1, y0, y1, z=0.0): return lambda u, v: (np.array([0, y0 + (y1 - y0) * v, z]), np.array([math.sin(rad(a0 + (a1 - a0) * u)), 0, math.cos(rad(a0 + (a1 - a0) * u))]))
    def belt(s, y=1.02, tint=0x3b2a1c, pouches=(70, 105, -75), hol=True, col=0x5a5236):
        P, N, T = s.strap('torso', [0, y, 0], Z, X, 0, 360, 49, .042, LEATHER, tint, 'near', .004, .006, 4); s.box(P[0] + N[0] * .003, (.058, .05, .01), frame(N[0]), BRASS, 0x9a8a5a, 'near', .004); s.box(P[0] + N[0] * .008, (.036, .028, .006), frame(N[0]), STEEL, 0x2a2824, 'near', .003)
        for a in pouches: i = int(round((a % 360) / 360 * 48)); p, n = P[i], norm(N[i] * [1, 0, 1]); R = frame(n); s.box(p + n * .026 + Y * -.022, (.075, .105, .05), R, CANVAS, col, 'near', .014); s.box(p + n * .032 + Y * .012, (.08, .045, .052), R, CANVAS, tuple(lin(col) * .85), 'near', .014); s.box(p + n * .062 + Y * -.006, (.018, .02, .006), R, BRASS, 0x8d7d4c, 'near', .003)
        if hol: a = 292; i = int(a / 360 * 48); p, n = P[i], norm(N[i] * [1, 0, 1]); R = frame(n); q = p + n * .02 + Y * -.13; s.box(q, (.052, .19, .034), R, LEATHER, 0x2c2018, 'thigh_r', .012); s.box(q + Y * .105 + n * .004, (.06, .035, .04), R, LEATHER, 0x3a2b1f, 'thigh_r', .01); s.box(q + Y * .135 + R[:, 0] * .012, (.03, .07, .026), R, POLY, 0x17181a, 'thigh_r', .006); s.strap('leg_r', [s.B.b['thigh_r'][0][0] - .02, y - .20, 0], Z, X, 0, 360, 25, .026, CANVAS, 0x3a352a, 'thigh_r', .004, .004)
    def shoulder(s, side, tint, kind=STEEL, n=3, spikes=False, tread=False):
        h = 'l' if side > 0 else 'r'; J, E = s.B.b['upperarm_' + h]; a = norm(E - J); o = norm(Y * 1.0 + X * side * .35 - a * np.dot(Y * 1.0 + X * side * .35, a)); b = 'upperarm_' + h
        for i in range(n - 1, -1, -1):
            s0 = -.055 + i * .062; f = lambda u, v, s0=s0: (J + a * (s0 + v * (.085 if n > 1 else .16)), rot(a, rad(-88 + 176 * u)) @ o); g = s.shell('arm_' + h, f, 15, 6, kind, tint, b, lambda u, v, i=i: .016 + .006 * (n - 1 - i) + .010 * v, .005, 10, .25)
            if tread: [s.box(*(lambda p, d: (p + d * .003, (.034, .016, .014), frame(d, a)))(*g(u, v)), RUBBER, tuple(lin(0x1a1a1b)), b, .003) for u in np.linspace(.12, .88, 8) for v in (.3, .75)]
            else: [s.bolt(*g(u, .2), b) for u in (.14, .86)]
            if spikes and i < 2: [s.lathe([(.011, -.004), (.009, .012), (.001, .05)], *g(u, .5), STEEL, 0x77716a, b, 8) for u in (.35, .5, .65)]
        s.strap('trunk', [side * .05, 1.36, 0], norm(X * side + Y * .55), Z, -95, 95, 25, .024, LEATHER, 0x2f2219, 'near', .004, .004)
    def plate(s, tint, a=52, y=(1.13, 1.43), kind=STEEL, off=.014, bind='spine_03', back=False, rim=True):
        m = 180 if back else 0; g = s.shell('torso', s.round_(m - a, m + a, *y), 17, 12, kind, tint, bind, lambda u, v: off + .006 * math.sin(math.pi * u), .009, 26, .22); [s.bolt(*g(u, v), bind, .008) for u in (.1, .9) for v in (.1, .9)]; return g
    def vest(s, tint, pouch=0x4c4a33, n=4, steel=None):
        for m in (0, 180): g = s.shell('torso', s.round_(m - 64, m + 64, 1.09, 1.45), 19, 13, CANVAS, tint, 'near', lambda u, v: .012 + .010 * math.sin(math.pi * v) * math.sin(math.pi * u), .012, 14, .3)
        for m in (0, 180): 
            for v in (.40, .56, .72, .88): P, N, _ = s.strap('torso', [0, 1.09 + .36 * v, 0], Z, X, m - 42, m + 42, 13, .018, CANVAS, tuple(lin(tint) * .72), 'near', .030, .003)
        for x in (-.105, .105): P, N, T = s.strap('trunk', [x, 1.28, 0], Z, Y, 28, 152, 19, .052, CANVAS, tuple(lin(tint) * .85), 'near', .012, .01); s.box(P[3], (.034, .02, .008), frame(N[3]), POLY, 0x141414, 'near', .003)
        for y in (1.15, 1.25): [s.strap('torso', [0, y, 0], Z, X, m - 36, m + 36, 9, .034, CANVAS, tuple(lin(tint) * .6), 'near', .008, .005) for m in (90, 270)]
        for i in range(n): a = (i - (n - 1) / 2) * 25; d = np.array([math.sin(rad(a)), 0, math.cos(rad(a))]); o = np.array([0, 1.155, 0]); p = o + d * (s.hit('torso', o, d) + .040); R = frame(d); s.box(p, (.068, .135, .036), R, CANVAS, pouch, 'spine_01', .010); s.box(p + Y * .045 + d * .004, (.072, .05, .040), R, CANVAS, tuple(lin(pouch) * .82), 'spine_01', .010); s.box(p + Y * .074, (.05, .03, .022), R, POLY, 0x16171a, 'spine_01', .004)
        if steel: s.plate(steel, 34, (1.25, 1.44), PAINT, .030)
        p = np.array([.085, 1.40, 0]); z = s.hit('torso', p * [1, 1, 0], Z); s.box(p + Z * (z + .034), (.05, .085, .03), frame(Z), POLY, 0x1c1d1e, 'spine_03', .007); s.tube([p + [.016, .04, z + .034], p + [.018, .13, z + .03], p + [.022, .19, z + .02]], .0028, RUBBER, 0x0e0e0f, 'spine_03', 6)
    def bandolier(s, tint=0x3a291b, side=1, rounds=True):
        e2 = norm([side * .62, .78, 0]); P, N, T = s.strap('trunk', [0, 1.26, 0], Z, e2, -180, 180, 61, .05, LEATHER, tint, 'near', .010, .006, 8)
        if rounds: [(s.lathe([(.0062, -.024), (.0062, .012), (.0036, .020), (.0034, .027)], P[i] + N[i] * .005, norm(np.cross(T[i], N[i])), BRASS, 0xa9853f, 'near', 7), s.box(P[i] + N[i] * .004, (.014, .016, .012), frame(N[i], np.cross(T[i], N[i])), LEATHER, tuple(lin(tint) * .8), 'near', .003)) for i in range(18, 44)]
    def knee(s, side, tint, kind=PAINT):
        h = 'l' if side > 0 else 'r'; K = s.B.b['calf_' + h][0]; f = lambda u, v: (K + Y * (-.085 + .165 * v), np.array([math.sin(rad(-68 + 136 * u)), 0, math.cos(rad(-68 + 136 * u))])); g = s.shell('leg_' + h, f, 11, 10, kind, tint, 'calf_' + h, lambda u, v: .012 + .022 * math.sin(math.pi * v) * math.sin(math.pi * u), .007, 12, .5); [s.bolt(*g(u, .5), 'calf_' + h, .006) for u in (.12, .88)]
        for y in (-.055, .05): s.strap('leg_' + h, K + Y * y, Z, X, 50, 310, 19, .026, CANVAS, 0x26241f, 'calf_' + h if y < 0 else 'near', .004, .004)
    def bracer(s, side, tint, kind=LEATHER, lo=.07, hi=.20):
        h = 'l' if side > 0 else 'r'; A, W = s.B.b['lowerarm_' + h]; a = norm(W - A); L = np.linalg.norm(W - A); o = norm(X * side + Y * .5 - a * np.dot(X * side + Y * .5, a)); f = lambda u, v: (A + a * (lo + (hi - lo) * v), rot(a, rad(-105 + 210 * u)) @ o); g = s.shell('arm_' + h, f, 15, 7, kind, tint, 'lowerarm_' + h, .008, .006, 8, .18)
        for t in (lo + .025, hi - .025): s.strap('arm_' + h, A + a * t, o, np.cross(a, o), -98, 98, 15, .018, LEATHER, 0x211812, 'lowerarm_' + h, .016, .003)
    def wraps(s, side, tint, part='lowerarm', n=6, lo=.05, hi=.22):
        h = 'l' if side > 0 else 'r'; A, W = s.B.b[part + '_' + h]; a = norm(W - A); o = norm(Y - a * np.dot(Y, a))
        for i in range(n): t = lo + (hi - lo) * i / (n - 1); q = rs.uniform(-.28, .28); e1 = norm(o + a * q); s.strap('arm_' + h, A + a * t, e1, np.cross(a, o) + a * rs.uniform(-.25, .25), 0, 360, 19, (hi - lo) / n * 1.7, CANVAS, tuple(lin(tint) * rs.uniform(.75, 1.1)), 'near' if part == 'upperarm' else 'lowerarm_' + h, .004 + .002 * (i % 2), .004)
    def pack(s, tint=0x55503a, roll=0x6a5a44, lamp=False, radio=False):
        o = np.array([0, 1.30, 0]); z = -s.hit('torso', o, -Z); R = frame(-Z); c = o + Z * (z - .105); s.box(c, (.31, .37, .16), R, CANVAS, tint, 'spine_03', .045); s.box(c + [0, .10, -.02], (.32, .19, .165), R, CANVAS, tuple(lin(tint) * .82), 'spine_03', .045); s.box(c + [0, -.085, -.095], (.20, .15, .05), R, CANVAS, tuple(lin(tint) * .92), 'spine_03', .02)
        for x in (-.175, .175): s.box(c + [x, -.06, .0], (.06, .18, .11), R, CANVAS, tuple(lin(tint) * .88), 'spine_03', .022)
        for x in (-.085, .085): s.box(c + [x, .02, -.107], (.022, .25, .008), R, LEATHER, 0x32241a, 'spine_03', .003); s.box(c + [x, -.02, -.113], (.03, .026, .008), R, BRASS, 0x8d7d4c, 'spine_03', .003)
        if roll is not None:
            prof = [(.02, -.20), (.062, -.20), (.07, -.185), (.072, 0), (.07, .185), (.062, .20), (.02, .20)]; s.lathe(prof, c + [0, .235, -.01], X, CANVAS, roll, 'spine_03', 14); [s.lathe([(.0735, -.012), (.0755, -.010), (.0755, .010), (.0735, .012)], c + [x, .235, -.01], X, LEATHER, 0x2b2019, 'spine_03', 14) for x in (-.1, .1)]
        for x in (-.11, .11): s.strap('trunk', [x, 1.28, 0], Z, Y, -8, 165, 25, .042, CANVAS, tuple(lin(tint) * .7), 'near', .008, .008)
        if radio: s.box(c + [.02, .14, -.11], (.20, .13, .07), R, PAINT, 0x4f5a45, 'spine_03', .008); [s.lathe([(.012, 0), (.012, .012), (.005, .014)], c + [x, .15, -.145], -Z, POLY, 0x161616, 'spine_03', 10) for x in (-.04, 0, .04)]; s.tube([c + [.11, .18, -.1], c + [.12, .40, -.13], c + [.13, .66, -.19]], .003, RUBBER, 0x0e0e0f, 'spine_03', 6)
        if lamp: q = c + [-.235, -.05, -.02]; s.lathe([(.04, -.07), (.042, -.055), (.03, -.05)], q, Y, STEEL, 0x7b6a45, 'spine_03', 14); s.lathe([(.027, -.05), (.031, -.02), (.031, .02), (.026, .05)], q, Y, GLOW, 0xffb35c, 'spine_03', 12); s.lathe([(.036, .05), (.038, .056), (.02, .085), (.008, .09)], q, Y, STEEL, 0x7b6a45, 'spine_03', 14); [s.tube([q + [math.sin(a) * .037, -.055, math.cos(a) * .037], q + [math.sin(a) * .037, .055, math.cos(a) * .037]], .0025, STEEL, 0x7b6a45, 'spine_03', 5) for a in np.linspace(0, 2 * math.pi, 5)[:4]]; s.tube([q + [0, .09, 0], q + [.02, .125, .02], q + [.06, .13, .03]], .003, STEEL, 0x55504a, 'spine_03', 5)
    def scarf(s, tint, tail=True, y=(1.475, 1.585)):
        f = lambda u, v: (np.array([0, y[0] + (y[1] - y[0]) * v + .022 * math.cos(2 * math.pi * u) * -1 * (1 - v), .012]), np.array([math.sin(2 * math.pi * u), 0, math.cos(2 * math.pi * u)])); s.shell('torso', f, 34, 9, CANVAS, tint, 'near', lambda u, v: .016 + .020 * math.sin(math.pi * v) + .006 * math.sin(v * 15 + 3 * math.sin(u * 12.6)) + .003 * math.sin(u * 44 + v * 6), .006, 10, 0, True, cap=.098)
        if tail: s.shell('torso', lambda u, v: (np.array([.045 + (u - .5) * .10 * (1.1 - .2 * v), 1.30 + .20 * v, 0]), Z), 7, 10, CANVAS, tuple(lin(tint) * .88), 'near', lambda u, v: .022 + .005 * math.sin(u * 11 + v * 3), .005, 4, .1)
    # heads
    def sph(s, c, el0, az=(0, 360)): c = np.asarray(c, float); return lambda u, v: (c, (lambda a, e: np.array([math.sin(a) * math.cos(e), math.sin(e), math.cos(a) * math.cos(e)]))(rad(az[0] + (az[1] - az[0]) * u), rad(89 + (el0(rad(az[0] + (az[1] - az[0]) * u)) - 89) * v)))
    def helmet(s, tint, style='steel', lamp=False, kind=PAINT, band=None):
        c = s.B.eye * [0, 1, 0] + [0, .025, .03]
        if style == 'steel': el = lambda a: -4 + 14 * math.cos(a) - 14 * math.sin(a) ** 2; g = s.shell('head', s.sph(c, el), 32, 12, kind, tint, 'head', lambda u, v: .020 + .010 * max(0, v - .86) / .14, .006, 30, 0, True)
        else: el = lambda a: 8 + 4 * math.cos(a); g = s.shell('head', s.sph(c, el), 36, 13, kind, tint, 'head', lambda u, v: .024 + (.030 + .022 * max(0, math.cos(2 * math.pi * u))) * max(0, v - .90) / .10 + .009 * math.exp(-(math.sin(2 * math.pi * u) * math.cos(rad(89 - 81 * v)) / .09) ** 2) * (v < .9), .005, 34, 0, True)
        if band: P, N, T = s.strap('head', c + [0, .052, 0], Z, X, 0, 360, 33, .024, CANVAS, band, 'head', .029, .004, 20)
        for sd in (-1, 1): s.strap('head', c + [0, 0, 0], Y * -1, X * sd, 8, 78, 11, .014, LEATHER, 0x241b15, 'head', .004, .003)
        if lamp: p, d = g(0 if style != 'steel' else 0, .62); d = norm(d * [1, .25, 1]); s.lathe([(.026, -.012), (.030, .0), (.031, .026), (.027, .030), (.025, .024)], p, d, STEEL, 0x6c675c, 'head', 16); s.lathe([(.025, .0), (.024, .024), (.0, .027)], p, d, GLOW, 0xffd9a0, 'head', 14); s.strap('head', c + [0, .05, 0], Z, X, 15, 345, 29, .018, RUBBER, 0x171717, 'head', .030, .003, 20)
        return g
    def bucket(s, tint):  # cut from a water heater
        c = s.B.eye * [0, 1, 0] + [0, .01, .035]; n = 24; A = np.linspace(0, 2 * math.pi, n, endpoint=False); dent = lambda a, y: -.006 * math.exp(-((a - 4.2) / .35) ** 2 - ((y - .04) / .04) ** 2) - .005 * math.exp(-((a - 1.1) / .3) ** 2 - ((y + .05) / .05) ** 2); rows = []
        for r, y in ((.118, -.160), (.122, -.163), (.123, -.150), (.1225, -.149), (.1215, -.05), (.1215, .03), (.121, .098), (.124, .099), (.124, .112), (.120, .113), (.108, .138), (.078, .158), (.040, .168), (.001, .171)): rows.append(np.stack([np.sin(A) * (r * .93 + np.array([dent(q, y) for q in A])), y + (.030 * (np.cos(A) < -.2) * (-np.cos(A)) if y < -.14 else 0 * A), np.cos(A) * (r * 1.06 + np.array([dent(q, y) for q in A]))], 1) + c)
        V = np.concatenate(rows); F = [(j * n + i, j * n + (i + 1) % n, j * n + n + (i + 1) % n, j * n + n + i) for j in range(len(rows) - 1) for i in range(n)]; s.add(V, F, STEEL, tint, 'head'); z = .1215 * 1.06
        s.box(c + [0, .004, z - .004], (.140, .022, .020), frame(Z), GLASS, 0x0a0505, 'head', .004); [s.box(c + [0, .004 + q, z - .001], (.165, .012, .022), frame(Z), STEEL, tuple(lin(tint) * .6), 'head', .003) for q in (-.019, .019)]; s.box(c + [0, -.070, z + .001], (.022, .115, .016), frame(Z), STEEL, tuple(lin(tint) * .7), 'head', .004); s.box(c + [-.118, -.03, .0], (.012, .24, .035), np.eye(3), STEEL, 0x4a3a2c, 'head', .004)
        for i in range(12): a = i / 12 * 2 * math.pi + .13; [s.bolt(c + [math.sin(a) * .1245 * .93, y, math.cos(a) * .1245 * 1.06], [math.sin(a), 0, math.cos(a)], 'head', .006) for y in (.105, -.140)]
        for x in (-.05, -.03, .03, .05): [s.lathe([(.005, 0), (.005, .004)], c + [x, y, z * math.sqrt(1 - (x / .113) ** 2) - .002], norm([x * 1.2, 0, .12]), GLASS, 0x050505, 'head', 8) for y in (-.05, -.07, -.09)]
        s.box(c + [0, .165, -.01], (.012, .045, .20), np.eye(3), STEEL, 0x7a2a1c, 'head', .004)
    def hat(s, tint, band=0x2b1d14):
        c = s.B.eye * [0, 1, 0] + [0, .062, .018]; n = 36; A = np.linspace(0, 2 * math.pi, n, endpoint=False); d = np.stack([np.sin(A), 0 * A, np.cos(A)], 1); r = np.array([s.hit('head', c, q) for q in d]); r = np.where(np.isnan(r), .1, r); r = s.smooth(r[None], 12, True)[0] + .010; rings = []
        for k, h in ((1.0, .0), (1.0, .004), (.985, .045), (.94, .088), (.86, .108), (.70, .112), (.40, .102), (.02, .094)): rings.append(c + d * (r * k)[:, None] + Y * (h + .0)[..., None] if 0 else c + d * (r * k)[:, None] + np.stack([0 * A, h - .022 * np.exp(-(np.sin(A) * k / .30) ** 2) * (h > .08) * (1 - .3 * np.cos(A)) + .012 * (h > .08) * np.abs(np.sin(A)), 0 * A], 1))
        brim = lambda w, dy: c + d * (r + w)[:, None] + np.stack([0 * A, dy + (w / .085) ** 2 * (.030 * np.sin(A) ** 2 - .016 * np.cos(A) ** 2 * np.sign(np.cos(A) + .3)) + .004 * np.sin(A * 3 + 1), 0 * A], 1); rows = [brim(.0, -.004), brim(.03, -.004), brim(.06, -.003), brim(.084, .0), brim(.087, .003), brim(.084, .005), brim(.05, .002), brim(.0, .002)] + rings; V = np.concatenate(rows); F = [(j * n + i, j * n + (i + 1) % n, j * n + n + (i + 1) % n, j * n + n + i) for j in range(len(rows) - 1) for i in range(n)]; s.add(V, F, LEATHER, tint, 'head'); B = np.concatenate([c + d * (r * 1.0 + .004)[:, None] + Y * .004, c + d * (r * .995 + .005)[:, None] + Y * .03, c + d * (r * .98)[:, None] + Y * .032]); s.add(B, [(j * n + i, j * n + (i + 1) % n, j * n + n + (i + 1) % n, j * n + n + i) for j in range(2) for i in range(n)], LEATHER, band, 'head')
    def hood(s, tint):
        c = s.B.eye * [0, 1, 0] + [0, -.005, .025]; f = lambda u, v: (lambda ph, ps: (c + Y * (-.03) * max(0, abs(u - .5) * 2 - .55), np.array([math.sin(ps) * math.sin(ph), math.sin(ps) * math.cos(ph), math.cos(ps)])))(rad(-158 + 316 * u), rad(66 + 112 * v)); s.shell('all', f, 33, 15, CANVAS, tint, 'head', lambda u, v: .020 + .014 * math.exp(-(v / .09) ** 2) + .006 * math.sin(u * 23 + v * 5) * v + .010 * math.exp(-((u - .5) / .05) ** 2), .008, 16, 0, far=.34, cap=.150)
    def gasmask(s, tint=0x1d1f1f, can=0x5c5f49, two=True):
        e = s.B.eye; ey = e[1]; fc = np.array([0, 0, .045]); f = lambda u, v: (fc + Y * (ey - .125 + .168 * v), np.array([math.sin(rad(-72 + 144 * u)), 0, math.cos(rad(-72 + 144 * u))])); s.shell('face', f, 17, 14, RUBBER, tint, 'head', lambda u, v: .006 + .010 * math.exp(-((u - .5) / .16) ** 2 - ((v - .28) / .2) ** 2), .006, 14, .55)
        for sd in (-1, 1): p = np.array([sd * (abs(e[0]) + .003), ey + .001, 0]); z = s.hit('face', p, Z); p[2] = (z if z == z else .15) + .004; d = norm([sd * .24, .02, 1]); s.lathe([(.030, -.012), (.0345, -.004), (.0350, .008), (.0315, .013), (.0285, .010)], p, d, STEEL, 0x3a3a36, 'head', 20); s.lathe([(.029, .002), (.0285, .008), (.018, .0125), (0, .014)], p, d, GLASS, 0x1a0d06, 'head', 18)
        m = np.array([0, ey - .083, 0]); z = s.hit('face', m, Z); m[2] = (z if z == z else .15) + .012; s.lathe([(.036, -.02), (.034, .006), (.027, .020), (.020, .024)], m, norm([0, -.18, 1]), POLY, 0x161718, 'head', 18); s.lathe([(.016, .02), (.016, .028), (.012, .03)], m, norm([0, -.18, 1]), BRASS, 0x86754a, 'head', 14)
        for sd in ((-1, 1) if two else (1,)): d = norm([sd * .78, -.42, .52]); q = m + d * .030; s.lathe([(.020, -.01), (.022, .006), (.037, .010), (.040, .014), (.040, .026), (.0385, .028), (.0385, .032), (.040, .034), (.040, .048), (.036, .054), (.014, .055), (.014, .052)], q, d, PAINT, can, 'head', 20)
        for y, a in ((ey + .025, 62), (ey - .055, 66)): s.strap('head', [0, y, .03], Z, X, a, 360 - a, 25, .018, RUBBER, 0x141414, 'head', .004, .003, 8)
    def goggles(s, up=False, tint=0x3b2c20, lens=0x3a1606):
        e = s.B.eye; y = e[1] + (.072 if up else .002)
        for sd in (-1, 1): p = np.array([sd * (abs(e[0]) + .004), y, 0]); z = s.hit('head', p, Z); p[2] = (z if z == z else .13) + .003; d = norm([sd * .26, .30 if up else .02, 1]); s.lathe([(.033, -.014), (.036, -.002), (.0355, .016), (.032, .021), (.029, .018)], p, d, LEATHER, tint, 'head', 18); s.lathe([(.0325, .014), (.0335, .018), (.0315, .024), (.0285, .021)], p, d, BRASS, 0x8f7b48, 'head', 18); s.lathe([(.029, .012), (.028, .019), (.016, .023), (0, .0245)], p, d, GLASS, lens, 'head', 16)
        z = s.hit('head', np.array([0, y, 0]), Z); s.box([0, y, (z if z == z else .14) + .012], (.022, .012, .012), np.eye(3), BRASS, 0x8f7b48, 'head', .003); s.strap('head', [0, y, .03], Z, X, 38, 322, 29, .024, LEATHER, 0x241a13, 'head', .005, .004, 10)
    def bandana(s, tint):
        ey = s.B.eye[1]; f = lambda u, v: (np.array([0, ey - .03 - (1 - v) * (.115 + .07 * math.cos((u - .5) * math.pi) ** 2), .03]), np.array([math.sin(rad(-98 + 196 * u)), 0, math.cos(rad(-98 + 196 * u))])); s.shell('all', f, 27, 12, CANVAS, tint, 'head', lambda u, v: .008 + .004 * math.sin(v * 17 + 4 * abs(u - .5)) + .010 * (1 - v), .004, 7, .05, far=.3, cap=.118)
    def cap(s, tint, badge=None):
        c = s.B.eye * [0, 1, 0] + [0, .03, .028]; el = lambda a: 14 + 2 * math.cos(a); s.shell('head', s.sph(c, el), 32, 10, CANVAS, tint, 'head', lambda u, v: .012 + .010 * math.sin(math.pi * min(1, v * 1.1)), .005, 20, 0, True); f = lambda u, v: None
        n = 15; A = np.radians(np.linspace(-62, 62, n)); r = [s.hit('head', c + Y * .03, np.array([math.sin(a), 0, math.cos(a)])) for a in A]; r = np.nan_to_num(np.array(r), nan=.1) + .014; V = []; F = []
        for k, (w, dy) in enumerate(((0, .0), (.5, -.004), (1, -.016), (1.02, -.021), (.5, -.009), (0, -.005))): [V.append(c + Y * (.030 + dy - .012 * w * math.sin(a) ** 2) + np.array([math.sin(a), 0, math.cos(a)]) * (q + w * .062 * math.cos(a * 1.35) ** .5)) for a, q in zip(A, r)]
        [F.append((j * n + i, j * n + i + 1, j * n + n + i + 1, j * n + n + i)[::-1]) for j in range(5) for i in range(n - 1)]; s.add(V, F, CANVAS, tuple(lin(tint) * .8), 'head')
        if badge: z = s.hit('head', c + Y * .07, Z); s.lathe([(.013, 0), (.013, .003), (0, .005)], c + [0, .07, z + .024], norm([0, .3, 1]), BRASS, badge, 'head', 12)
    def armband(s, side, tint):
        h = 'l' if side > 0 else 'r'; A, W = s.B.b['upperarm_' + h]; a = norm(W - A); o = norm(Y - a * np.dot(Y, a)); s.strap('arm_' + h, A + a * .135, o, np.cross(a, o), 0, 360, 25, .085, CANVAS, tint, 'near', .005, .005, 3)
    def collar_tank(s): o = np.array([0, 1.24, 0]); z = -s.hit('torso', o, -Z); [s.lathe([(.02, -.17), (.05, -.16), (.056, -.14), (.056, .13), (.045, .155), (.016, .165), (.016, .185), (.024, .187), (.024, .20), (.01, .20)], [x, 1.27, z - .075], Y, PAINT, 0x8a7a2c if x > 0 else 0x6b3020, 'spine_03', 16) for x in (-.062, .062)]; [s.strap('trunk', [x, 1.28, 0], Z, Y, -8, 165, 25, .036, LEATHER, 0x2c2018, 'near', .008, .006) for x in (-.11, .11)]; s.box([0, 1.20, z - .03], (.22, .05, .05), np.eye(3), STEEL, 0x55504a, 'spine_03', .006); s.box([0, 1.33, z - .03], (.22, .05, .05), np.eye(3), STEEL, 0x55504a, 'spine_03', .006)

RED = 0x8e2217; TEAL = 0x2f5f5c
def crow1(B): k = Kit(B); k.hood(0x2b2a29); k.gasmask(0x1b1c1c, 0x6e3222); k.shoulder(1, 0x7a4426, spikes=True); k.armband(-1, RED); k.belt(pouches=(60, 95, 200)); k.bandolier(side=-1, rounds=False); k.plate(0x6b5a4a, 30, (1.24, 1.42)); k.knee(1, 0x5b3a26, STEEL); k.wraps(1, 0x6d6250); k.bracer(-1, 0x35261b); k.pack(0x3b382f, None); return k, dict(top=(0x34312e, .9), legs=(0x4b453c, .8), shoe=(0x2a211a, .5), glove=0x241b15)
def crow2(B): k = Kit(B); k.goggles(True); k.scarf(RED, False); k.plate(0x84745c, 54, (1.12, 1.42), PAINT, .024); k.plate(0x5d4a3a, 50, (1.14, 1.42), STEEL, back=True); [k.strap('trunk', [x, 1.28, 0], Z, Y, 22, 158, 19, .04, LEATHER, 0x2c2018, 'near', .012, .006) for x in (-.115, .115)]; [k.strap('torso', [0, y, 0], Z, X, m - 42, m + 42, 9, .03, LEATHER, 0x2c2018, 'near', .008, .005) for m in (90, 270) for y in (1.17, 1.33)]; k.shoulder(1, 0x1d1d1e, RUBBER, 2, tread=True); k.shoulder(-1, 0x6e4a30, n=3); k.belt(pouches=(65, 110)); k.knee(1, 0x77302a); k.knee(-1, 0x4f4a42, STEEL); k.bracer(1, 0x5a4c3c, STEEL); k.wraps(-1, 0x6a2a20); return k, dict(top=(0x4a3a2b, .95), legs=(0x3c3a33, .9), shoe=(0x2c1e14, .5), glove=0x2b1f17)
def crow3(B): k = Kit(B); k.bucket(0x6e6254); k.scarf(0x4b2a20, False, (1.47, 1.56)); k.shoulder(1, 0x1d1d1e, RUBBER, 3, tread=True); k.shoulder(-1, 0x1d1d1e, RUBBER, 3, tread=True); k.bandolier(side=1); k.belt(pouches=(80, 110, -80), hol=True); k.armband(1, RED); k.knee(-1, 0x6e4a30, STEEL); k.bracer(1, 0x3a2a1e); k.bracer(-1, 0x6b5a48, STEEL); k.collar_tank(); return k, dict(top=(0x3a3733, .9), legs=(0x34312e, .9), shoe=(0x1d1a18, .4), glove=0x1d1714)
def crow4(B): k = Kit(B); k.goggles(True, 0x2c211a, 0x451508); k.bandana(RED); k.shoulder(-1, 0x7a4426, spikes=True, n=2); k.vest(0x3b2c20, 0x4a3826, 3); k.belt(pouches=(75, 110)); k.knee(1, 0x6a2c22); k.knee(-1, 0x6a2c22); k.wraps(1, 0x5d5346); k.wraps(-1, 0x5d5346); k.wraps(-1, RED, 'upperarm', 4, .10, .19); return k, dict(top=(0x4b4438, .9), legs=(0x35353a, .8), shoe=(0x231c17, .5), glove=0x1f1814)
def lamp1(B): k = Kit(B); k.helmet(0x566049, 'steel', True); k.scarf(TEAL, False); k.vest(0x5e5a40, 0x6b6446, 4, steel=0x566049); k.belt(pouches=(70, 105, -70), col=0x6b6446); k.knee(1, 0x3d4438); k.knee(-1, 0x3d4438); k.pack(0x5f5a3f, 0x3f5a57, lamp=True); k.armband(1, TEAL); k.bracer(1, 0x3a2b1e); return k, dict(top=(0x6a6a4c, .95), legs=(0x5b5640, .9), shoe=(0x3a2a1c, .6), glove=0x3a2c20)
def lamp2(B): k = Kit(B); k.hat(0x4a3422); k.scarf(TEAL); k.bandolier(side=-1); k.belt(pouches=(60, 100, 200), col=0x6b6446); k.pack(0x6a5a3c, 0x3f5a57, lamp=True); k.bracer(1, 0x4a3524); k.bracer(-1, 0x4a3524); k.knee(1, 0x4a3524, LEATHER); return k, dict(top=(0x7a5d3a, .95), legs=(0x4a4a3c, .9), shoe=(0x4a2f1c, .8), glove=0x4a3423)
def lamp3(B): k = Kit(B); k.helmet(0xa8862e, 'hard', True); k.gasmask(0x23292a, 0x3f6a66, False); k.vest(0x35504f, 0x4b5a50, 4); k.belt(pouches=(70, 110), col=0x4b5a50); k.shoulder(1, 0x5c6a5c, PAINT, 2); k.armband(-1, TEAL); k.knee(1, 0x2f3a3a); k.knee(-1, 0x2f3a3a); k.pack(0x3c4a44, None, radio=True); return k, dict(top=(0x46584f, .95), legs=(0x3e4a44, .95), shoe=(0x22201c, .5), glove=0x2a2f2c)
def lamp4(B): k = Kit(B); k.cap(0x3f5a57, 0xc0923c); k.scarf(0x8c7448); k.vest(0x6b6446, 0x5a5238, 4); k.belt(pouches=(70, 105, -75), col=0x5a5238); k.pack(0x5f5a3f, 0x6d5f47, radio=True, lamp=True); k.knee(1, 0x4c4a38); k.knee(-1, 0x4c4a38); k.wraps(1, 0x8c8266, n=4); k.armband(-1, TEAL); return k, dict(top=(0x5b6a5a, .9), legs=(0x6a5c44, .85), shoe=(0x3a2a1c, .6), glove=0x3a2c20)
WHO = {'crow1': ('hoodie', None, crow1), 'crow2': ('blazer', None, crow2), 'crow3': ('suit', None, crow3), 'crow4': ('hoodie', 'office', crow4), 'lamp1': ('hoodie', None, lamp1), 'lamp2': ('blazer', None, lamp2), 'lamp3': ('suit', None, lamp3), 'lamp4': ('hoodie', 'office', lamp4)}

# ---- packing ----------------------------------------------------------------------------------------------------
def thin(m, tris, uv=True):  # fewer triangles, same outline, pictures and weights kept
    me = bpy.data.meshes.new('t'); me.from_pydata(m['P'].tolist(), [], m['F'].tolist()); l = me.uv_layers.new(name='u'); vi = np.zeros(len(me.loops), int); me.loops.foreach_get('vertex_index', vi); l.data.foreach_set('uv', m['uv'][vi].astype(np.float32).ravel()); o = bpy.data.objects.new('t', me); bpy.context.scene.collection.objects.link(o)
    for b, n in enumerate(BONES): g = o.vertex_groups.new(name=n); [g.add([int(i)], float(m['W'][i, b]), 'REPLACE') for i in np.nonzero(m['W'][:, b] > .01)[0]]
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-5); bm.to_mesh(me); bm.free(); n = len(me.polygons)
    if tris < n: d = o.modifiers.new('d', 'DECIMATE'); d.ratio = tris / n; d.use_collapse_triangulate = True
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); q = e.to_mesh(); q.calc_loop_triangles(); P = np.array([v.co[:] for v in q.vertices]); N = np.array([v.normal[:] for v in q.vertices]); T = np.array([t.vertices[:] for t in q.loop_triangles]); L = np.array([t.loops[:] for t in q.loop_triangles]); UV = np.zeros(len(q.loops) * 2, np.float32); q.uv_layers[0].data.foreach_get('uv', UV); UV = UV.reshape(-1, 2); W = np.zeros((len(P), len(BONES)))
    for v in q.vertices: 
        for g in v.groups: W[v.index, g.group] = g.weight
    e.to_mesh_clear(); bpy.data.objects.remove(o); return corners(P, T, N[T], UV[L], W)
def corners(P, T, N, UV, W):  # one vertex for each different corner
    key = np.concatenate([T.reshape(-1, 1), np.round(N.reshape(-1, 3) * 60), np.round(UV.reshape(-1, 2) * 20000)], 1).astype(np.int64); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); v = T.ravel()[first]; return dict(P=P[v], N=N.reshape(-1, 3)[first], uv=UV.reshape(-1, 2)[first], W=W[v], F=inv.reshape(-1, 3))
def hard(P, F, angle=40):  # gear: shaded smooth across soft edges only
    me = bpy.data.meshes.new('h'); me.from_pydata(np.asarray(P).tolist(), [], [tuple(map(int, f)) for f in F]); me.validate(); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-6); bmesh.ops.triangulate(bm, faces=bm.faces); bmesh.ops.split_edges(bm, edges=[e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(angle)]); bm.normal_update(); bm.verts.index_update(); P = np.array([v.co[:] for v in bm.verts]); N = np.array([v.normal[:] for v in bm.verts]); T = np.array([[v.index for v in f.verts] for f in bm.faces]).reshape(-1, 3); bm.free(); bpy.data.meshes.remove(me); return P, N, T
RECT = {'cloth': (0, 0, .5, 2 / 3), 'skin': (.5, 0, 1, 2 / 3), 'hair': (0, 2 / 3, .5, 1)}
def build(name, full=True):
    base, head, fn = WHO[name]; B = Body(base, head); k, col = fn(B); crop = {}; out = []
    for key, m in (('cloth', B.cloth), ('skin', B.head), ('hair', B.hair)): lo, hi = m['uv'].min(0) - .002, m['uv'].max(0) + .002; crop[key] = (lo, hi)
    def dress(level):
        q = (lambda a, b: a if level == 0 else b); S = []
        cl = thin(B.cloth, q(6200, 1500)); hd = thin(B.head, q(3600, 700)); hr = thin(B.hair, q(2400, 500)) if not hidden else None; ha = thin(B.hands, q(2400, 500))
        for key, m in (('cloth', cl), ('skin', hd), ('hair', hr)):
            if m is None: continue
            lo, hi = crop[key]; r = RECT[key]; m['T'] = np.stack([r[0] + (r[2] - r[0]) * np.clip((m['uv'][:, 0] - lo[0]) / (hi[0] - lo[0]), .002, .998), r[1] + (r[3] - r[1]) * np.clip((m['uv'][:, 1] - lo[1]) / (hi[1] - lo[1]), .002, .998)], 1); m['k'] = np.full(len(m['P']), {'cloth': CLOTH, 'skin': SKIN, 'hair': HAIR}[key]); m['t'] = np.zeros(len(m['P']), int)
            if key == 'cloth': leg = m['W'][:, [BONES.index(b + s) for b in ('thigh', 'calf') for s in ('_l', '_r')]].sum(1) + (m['P'][:, 1] < .98); ft = m['P'][:, 1] < .125; m['t'] = np.where(ft, k.tint(col['shoe'][0]), np.where(leg > .5, k.tint(col['legs'][0]), k.tint(col['top'][0])))
            S.append(m)
        ha['T'] = np.zeros((len(ha['P']), 2)); ha['k'] = np.full(len(ha['P']), LEATHER); ha['t'] = np.full(len(ha['P']), k.tint(col['glove'])); S.append(ha)
        for g in k.L:
            size = np.ptp(g['P'], axis=0).max()
            if level and size < .05: continue
            P, N, T = hard(g['P'], g['F']);
            if level and len(T) > 60: d = thin(dict(P=P, F=T, uv=np.zeros((len(P), 2)), W=np.zeros((len(P), len(BONES)))), max(24, int(len(T) * .22))); P, N, T = d['P'], d['N'], d['F']
            W = np.zeros((len(P), len(BONES)))
            if g['b'] == 'near':
                for i, p in enumerate(P):
                    for _, j, d in B.near.find_n(Vector(p), 5): W[i] += B.nW[j] / (d + .004)
            else: W[:, BONES.index(g['b'])] = 1
            S.append(dict(P=P, N=N, F=T, W=W / W.sum(1, keepdims=True), T=np.zeros((len(P), 2)), k=np.full(len(P), g['k']), t=np.full(len(P), g['t'])))
        o = 0; F = []
        for m in S: F.append(m['F'] + o); o += len(m['P'])
        M = {q: np.concatenate([m[q] for m in S]) for q in ('P', 'N', 'W', 'T', 'k', 't')}; M['F'] = np.concatenate(F); M['N'] /= np.linalg.norm(M['N'], axis=1, keepdims=True) + 1e-9; M['ao'], M['e'] = shade(M); return M
    hidden = name in ('crow1', 'crow3', 'lamp1') ; a = dress(0); b = dress(1) if full else None; return B, k, crop, a, b
def shade(M, rays=40, far=.30):  # how open each spot is, and how sharp
    P, N, F = M['P'], M['N'], M['F']; keep = M['k'][F[:, 0]] != HAIR; t = BVHTree.FromPolygons(P.tolist(), F[keep].tolist()); g = (1 + 5 ** .5) / 2; i = np.arange(rays) + .5; z = np.sqrt(1 - i / rays); ph = 2 * math.pi * i / g; H = np.stack([np.cos(ph) * np.sqrt(1 - z * z), np.sin(ph) * np.sqrt(1 - z * z), z], 1); ao = np.zeros(len(P)); key = np.round(np.concatenate([P * 700, N * 6], 1)).astype(int); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); val = np.zeros(len(first))
    for q, v in enumerate(first):
        n = N[v]; R = frame(n, (0, 1, 0) if abs(n[1]) < .9 else (1, 0, 0)); o = Vector(P[v] + n * .0025); s = 0
        for d in H: h = t.ray_cast(o, Vector(R @ d), far); s += 1 if h[0] is None else (h[3] / far) ** .7
        val[q] = s / rays
    ao = val[inv.ravel()]; e = np.zeros(len(P)); c = np.zeros(len(P))
    for a, b in ((0, 1), (1, 2), (2, 0), (1, 0), (2, 1), (0, 2)): d = P[F[:, a]] - P[F[:, b]]; l = np.linalg.norm(d, axis=1) + 1e-6; np.add.at(e, F[:, a], (d / l[:, None] * N[F[:, a]]).sum(1)); np.add.at(c, F[:, a], 1)
    return ao, np.clip(.5 + e / np.maximum(c, 1) * 1.4, 0, 1)
def octa(n): n = n / np.abs(n).sum(1, keepdims=True); x, y = n[:, 0].copy(), n[:, 1].copy(); m = n[:, 2] < 0; a, b = (1 - np.abs(y)) * np.where(x >= 0, 1, -1), (1 - np.abs(x)) * np.where(y >= 0, 1, -1); x[m], y[m] = a[m], b[m]; return np.stack([x, y], 1)
def pack(name, out):
    B, k, crop, *L = build(name); body = b''; lods = []
    for M in L:
        # drop edges of the index list that are empty, and put neighbours next to each other for the card's cache
        F = M['F']; o = np.argsort(F.min(1), kind='stable'); F = F[o]; lo, hi = np.array([-1.05, -.1, -.6]), np.array([1.05, 2.3, .6]); si = np.argsort(-M['W'], 1)[:, :4]; sw = np.take_along_axis(M['W'], si, 1); sw = np.round(sw / sw.sum(1, keepdims=True) * 255).astype(int); sw[:, 0] += 255 - sw.sum(1)
        cols = np.concatenate([np.round((M['P'] - lo) / (hi - lo) * 65535).astype('<u2').view('u1').reshape(len(si), 6), np.stack([M['k'], M['t'], np.round(M['ao'] * 255), np.round(M['e'] * 255)], 1).astype('u1'), np.round(octa(M['N']) * 32767).astype('<i2').view('u1').reshape(len(si), 4), np.round(M['T'] * 65535).astype('<u2').view('u1').reshape(len(si), 4), si.astype('u1'), sw.astype('u1')], 1); ix = np.diff(F.ravel(), prepend=0).astype('<i4').view('u1').reshape(-1, 4); body += cols.T.tobytes() + ix.T.tobytes(); lods.append(dict(verts=len(si), index=F.size))
    J = dict(name=name, bones=[dict(n=n, h=[round(float(x), 4) for x in B.b[n][0]], t=[round(float(x), 4) for x in B.b[n][1]]) for n in BONES], lods=lods, palette=[[round(float(c), 4) for c in p] for p in k.pal], eye=[round(float(x), 4) for x in B.eye], hands={h: {q: [round(float(x), 4) for x in B.J['info']['hands'][h][q]] for q in ('f', 'ac', 'n', 'pc')} for h in 'lr'}, skin=f"{B.src['cloth']}-{B.src['skin']}", min=[-1.05, -.1, -.6], max=[1.05, 2.3, .6]); h = json.dumps(J, separators=(',', ':')).encode(); raw = struct.pack('<I', len(h)) + h + body; open(f'{out}/{name}.txt', 'wb').write(base64.b64encode(gzip.compress(raw, 9, mtime=0))); pics(B, crop, f"{out}/{J['skin']}"); print(name, [(q['verts'], q['index'] // 3) for q in lods], os.path.getsize(f'{out}/{name}.txt') // 1024, 'KB')
def pics(B, crop, to):
    from PIL import Image
    if os.path.exists(to + '.webp'): return
    W, H = 2048, 1536; A = Image.new('RGBA', (W, H), (90, 90, 90, 255)); N = Image.new('RGB', (W, H), (128, 128, 255))
    for key in ('cloth', 'skin', 'hair'):
        lo, hi = crop[key]; r = RECT[key]; box = (round(r[0] * W), round(r[1] * H), round(r[2] * W), round(r[3] * H))
        for img, suf in ((A, ''), (N, 'n')):
            f = SRC + f'{B.src[key]}_{key}{suf}.webp'
            if not os.path.exists(f): continue
            im = Image.open(f); w, h = im.size; c = (lo[0] * w, (lo[1]) * h, hi[0] * w, hi[1] * h) if FLIP else (lo[0] * w, (1 - hi[1]) * h, hi[0] * w, (1 - lo[1]) * h); im = im.transform((box[2] - box[0], box[3] - box[1]), Image.EXTENT, c, Image.BICUBIC).convert('RGBA' if img is A else 'RGB'); im = im if FLIP else im.transpose(Image.FLIP_TOP_BOTTOM); img.paste(im, box[:2])
    A.save(to + '.webp', quality=84, method=6); N.save(to + '_n.webp', quality=82, method=6)
FLIP = False
if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); a = sys.argv[1:]; png = a[a.index('--png') + 1] if '--png' in a else None; view = float(a[a.index('--turn') + 1]) if '--turn' in a else 20; skip = {png, str(view), '--png', '--turn'} | ({a[a.index('--turn') + 1]} if '--turn' in a else set()); a = [x for x in a if x not in skip]
    if not png: os.makedirs(a[0], exist_ok=True); [pack(n, a[0]) for n in (a[1:] or WHO)]; sys.exit()
    S = bpy.context.scene; names = a or list(WHO)
    for i, n in enumerate(names):
        B, k, crop, M, _ = build(n, False); me = bpy.data.meshes.new(n); me.from_pydata(np.stack([M['P'][:, 0], -M['P'][:, 2], M['P'][:, 1]], 1).tolist(), [], M['F'].tolist()); c = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); pal = np.array(k.pal); al = pal[M['t']] * np.where(M['k'] == SKIN, .45, 1)[:, None]; al = np.where((M['k'] == HAIR)[:, None], .03, al) * (.25 + .75 * M['ao'][:, None] ** 1.3); c.data.foreach_set('color', np.concatenate([al, np.ones((len(al), 1))], 1).astype(np.float32).ravel()); m = me.color_attributes.new('m', 'FLOAT_COLOR', 'POINT'); me_ = np.isin(M['k'], (STEEL, BRASS)).astype(float); ro = np.select([M['k'] == GLASS, M['k'] == BRASS, M['k'] == STEEL, M['k'] == PAINT], [.05, .35, .5, .45], .8); m.data.foreach_set('color', np.stack([me_, ro, M['k'] == GLOW, 0 * ro], 1).astype(np.float32).ravel()); me.normals_split_custom_set_from_vertices(np.stack([M['N'][:, 0], -M['N'][:, 2], M['N'][:, 1]], 1).tolist()); o = bpy.data.objects.new(n, me); o.location.x = i * 1.15; o.rotation_euler[2] = math.radians(view); S.collection.objects.link(o)
        t = bpy.data.materials.new(n); t.use_nodes = True; N = t.node_tree; b = N.nodes['Principled BSDF']; v = N.nodes.new('ShaderNodeVertexColor'); v.layer_name = 'c'; w = N.nodes.new('ShaderNodeVertexColor'); w.layer_name = 'm'; s = N.nodes.new('ShaderNodeSeparateColor'); N.links.new(v.outputs[0], b.inputs['Base Color']); N.links.new(w.outputs[0], s.inputs[0]); N.links.new(s.outputs[0], b.inputs['Metallic']); N.links.new(s.outputs[1], b.inputs['Roughness']); me.materials.append(t); print(n, len(M['P']), len(M['F']))
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); w = (len(names) - 1) * 1.15; co.location = (w / 2, -7.5, 1.25); co.rotation_euler = (math.radians(87.5), 0, 0); cam.type = 'ORTHO'; cam.ortho_scale = max(w + 1.3, 2.2) if len(names) > 1 else 2.0; S.camera = co; l = bpy.data.lights.new('s', 'SUN'); l.energy = 4; l.angle = .1; lo = bpy.data.objects.new('s', l); lo.rotation_euler = (.8, .1, .5); S.collection.objects.link(lo); wd = bpy.data.worlds.new('w'); S.world = wd; wd.use_nodes = True; wd.node_tree.nodes['Background'].inputs[0].default_value = (.42, .48, .55, 1); wd.node_tree.nodes['Background'].inputs[1].default_value = .9; S.view_settings.view_transform = 'Standard'; S.render.engine = 'CYCLES'; S.cycles.samples = 16; S.cycles.use_denoising = False; asp = 2.05 / cam.ortho_scale; S.render.resolution_x = 1800 if len(names) > 1 else 900; S.render.resolution_y = int(S.render.resolution_x * asp); S.render.filepath = png; bpy.ops.render.render(write_still=True)
