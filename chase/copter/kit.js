// Tools for modelling machines in code: smooth curved skins with real cut-outs, tubes, turned parts, wing shapes, plates, bolts.
// A Kit collects triangles with a colour, a roughness, a metalness and a glow for every point, and turns them into one mesh.
import * as THREE from 'three';
const {min, max, abs, floor, round, sin, cos, sqrt, hypot, atan2, exp, PI, sign} = Math;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = a => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const vec = {sub, cross, dot, unit, add};

// a smooth curve through points [x, y], made by a gentle blur so that reflections run over it without kinks. `root`: round at the start, like a nose
export function curve(P, blur = .02, root = false) {
  const x0 = P[0][0], L = P[P.length - 1][0] - x0, N = 600, to = x => { const t = clamp((x - x0) / L, 0, 1); return root ? sqrt(t) : t; };
  const X = P.map(p => to(p[0])), Y = P.map(p => p[1]), n = P.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((Y[i + 1] - Y[i]) / (X[i + 1] - X[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]);
  let T = new Float64Array(N + 1); for (let k = 0, i = 0; k <= N; k++) { const t = k / N; while (i < n - 2 && t > X[i + 1]) i++; const h = X[i + 1] - X[i], s = (t - X[i]) / h, a = s * s * (3 - 2 * s); T[k] = Y[i] * (1 - a) + Y[i + 1] * a + h * s * (1 - s) * (m[i] * (1 - s) - m[i + 1] * s); }
  const R = round(blur * N); for (let pass = 0; pass < 3 && R > 0; pass++) { const U = new Float64Array(N + 1); for (let k = 0; k <= N; k++) { const r = min(R, k, N - k); let s = 0; for (let j = -r; j <= r; j++) s += T[k + j]; U[k] = s / (2 * r + 1); } T = U; }
  return x => { const t = to(x) * N, i = min(N - 1, floor(t)), f = t - i, a = T[max(0, i - 1)], b = T[i], c = T[i + 1], e = T[min(N, i + 2)]; return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - e + f * (3 * (b - c) + e - a))); };
}

// a closed outline with rounded corners [x, y, radius], and how far a point lies outside it (negative inside)
export function outline(P, steps = 7) {
  const o = [], n = P.length;
  for (let i = 0; i < n; i++) {
    const a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n], u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]], lu = hypot(...u), lv = hypot(...v), r = b[2] || 0;
    const q = clamp((u[0] * v[0] + u[1] * v[1]) / lu / lv, -1, 1), half = Math.acos(q) / 2, t = min(r / Math.tan(half), lu * .49, lv * .49); if (!(t > 1e-5)) { o.push([b[0], b[1]]); continue; }
    const p = [b[0] + u[0] / lu * t, b[1] + u[1] / lu * t], e = [b[0] + v[0] / lv * t, b[1] + v[1] / lv * t]; // rounded with a conic that is close to an arc and eases in and out
    const w = sin(half); for (let k = 0; k <= steps; k++) { const s = k / steps, A = (1 - s) * (1 - s), B = 2 * s * (1 - s) * w, C = s * s, W = A + B + C; o.push([(A * p[0] + B * b[0] + C * e[0]) / W, (A * p[1] + B * b[1] + C * e[1]) / W]); }
  }
  return o;
}
export function outside(O) {
  const n = O.length; return (x, y) => {
    let d = 1e9, inn = false; for (let i = 0, j = n - 1; i < n; j = i++) { const a = O[i], b = O[j], ex = b[0] - a[0], ey = b[1] - a[1], wx = x - a[0], wy = y - a[1], t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1), dx = wx - ex * t, dy = wy - ey * t; d = min(d, dx * dx + dy * dy); if ((a[1] > y) !== (b[1] > y) && x < ex * (y - a[1]) / ey + a[0]) inn = !inn; }
    return inn ? -sqrt(d) : sqrt(d);
  };
}

export class Kit {
  constructor(q = 1) { this.q = q; this.P = []; this.N = []; this.T = []; this.C = []; this.K = []; this.I = []; this.M = new THREE.Matrix4; this.stack = []; this.paint('#ffffff'); }
  get n() { return this.P.length / 3; } get tris() { return this.I.length / 3; }
  seg(n, lo = 5) { return max(lo, round(n * this.q)); } // how many pieces a curve gets at this level of detail
  // ---- what it is made of, and where it goes
  paint(c, rough = .5, metal = 0, glow = 0) { const k = new THREE.Color(c); this.c = [k.r, k.g, k.b]; this.k = [rough, metal, glow]; return this; }
  push(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) { this.stack.push(this.M.clone()); const S = Array.isArray(s) ? s : [s, s, s]; this.M.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(...S))); return this; }
  // stand something on a spot so that its own y axis points along d
  face(p, d, spin = 0) { this.stack.push(this.M.clone()); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...unit(d))); if (spin) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), spin)); this.M.multiply(new THREE.Matrix4().compose(new THREE.Vector3(...p), q, new THREE.Vector3(1, 1, 1))); return this; }
  pop() { this.M = this.stack.pop(); return this; }
  both(f) { for (const s of [1, -1]) f(s); return this; }
  v(p, n, t = [0, 0]) { const e = this.M.elements, [x, y, z] = p, [a, b, c] = n; this.P.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
    // normals under uneven scale: divide by the squared scale of each axis
    const sx = e[0] ** 2 + e[1] ** 2 + e[2] ** 2, sy = e[4] ** 2 + e[5] ** 2 + e[6] ** 2, sz = e[8] ** 2 + e[9] ** 2 + e[10] ** 2, A = a / sx, B = b / sy, C = c / sz; this.N.push(...unit([e[0] * A + e[4] * B + e[8] * C, e[1] * A + e[5] * B + e[9] * C, e[2] * A + e[6] * B + e[10] * C]));
    this.T.push(t[0], t[1]); this.C.push(...this.c); this.K.push(...this.k); return this.n - 1; }
  tri(a, b, c) { this.I.push(a, b, c); }
  quad(a, b, c, d) { this.I.push(a, b, c, a, c, d); }
  poly(pts, n) { const i = pts.map(p => this.v(p, n)); for (let k = 2; k < i.length; k++) this.tri(i[0], i[k - 1], i[k]); }

  // ---- a skin: fn(u, v) gives a point, us and vs are the lines of the grid. Looking from outside, u runs right and v runs up.
  // cuts: [{f: p => distance outside an edge, skins: [{to, kit, off, paint}, ...]}]; what lies beyond the last `to` stays in this kit
  skin(fn, us, vs, o = {}) {
    const E = 1e-4, grid = us.map(u => vs.map(v => ({u, v}))), at = q => q.p || (q.p = fn(q.u, q.v));
    const span = [[us[0], us[us.length - 1]], [vs[0], vs[vs.length - 1]]];
    const slopes = q => { if (q.a) return; const u0 = max(span[0][0], q.u - E), u1 = min(span[0][1], q.u + E), v0 = o.round ? q.v - E : max(span[1][0], q.v - E), v1 = o.round ? q.v + E : min(span[1][1], q.v + E); q.a = sub(fn(u1, q.v), fn(u0, q.v)); q.b = sub(fn(q.u, v1), fn(q.u, v0)); let n = cross(q.a, q.b); if (hypot(...n) < 1e-13) { const k = q.u + (q.u - span[0][0] < span[0][1] - q.u ? .004 : -.004); n = cross(sub(fn(k + E, q.v), fn(k - E, q.v)), sub(fn(k, q.v + E), fn(k, q.v - E))); } q.n = unit(n); if (o.flip) q.n = q.n.map(t => -t); };
    let T = []; for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < vs.length - 1; j++) { const a = grid[i][j], b = grid[i + 1][j], c = grid[i + 1][j + 1], d = grid[i][j + 1]; if (o.keep && !o.keep(at(a), at(c))) continue; (i + j) % 2 ? T.push([a, b, c], [a, c, d]) : T.push([a, b, d], [b, c, d]); }
    const put = (kit, tris, off = 0, paint) => { if (paint) kit.paint(...paint); const ids = new Map, id = q => { let i = ids.get(q); if (i === undefined) { slopes(q); const d = typeof off === 'function' ? off(q) : off, p = d ? add(at(q), q.n, d) : at(q); ids.set(q, i = kit.v(p, q.n, o.uv ? o.uv(p, q.n, q) : [q.u, q.v])); } return i; }; for (const [a, b, c] of tris) { const A = id(a), B = id(b), C = id(c); if (A === B || B === C || A === C) continue; o.flip ? kit.tri(A, C, B) : kit.tri(A, B, C); } };
    for (const c of o.cuts || []) {
      // the edge function is measured along the skin, so that a seal has the same width everywhere
      const key = new Map, f = q => { let d = key.get(q); if (d !== undefined) return d; const p = at(q); d = c.f(p); if (abs(d) < .35 && !c.flat) { slopes(q); const a = unit(abs(q.n[1]) < .9 ? cross(q.n, [0, 1, 0]) : cross(q.n, [1, 0, 0])), b = cross(q.n, a), h = .002, gx = (c.f(add(p, a, h)) - c.f(add(p, a, -h))) / (2 * h), gy = (c.f(add(p, b, h)) - c.f(add(p, b, -h))) / (2 * h); d /= max(.12, hypot(gx, gy)); } key.set(q, d); return d; };
      const split = (tris, level) => { const inn = [], out = [], mid = new Map; const join = (a, b) => { const [p, q] = f(a) <= level ? [a, b] : [b, a]; let m = mid.get(p); if (!m) mid.set(p, m = new Map); if (m.has(q)) return m.get(q); let lo = 0, hi = 1, r; for (let k = 0; k < 11; k++) { const t = (lo + hi) / 2; r = {u: lerp(p.u, q.u, t), v: lerp(p.v, q.v, t)}; if (f(r) <= level) lo = t; else hi = t; } key.set(r, level); m.set(q, r); return r; };
        for (const t of tris) { const s = t.map(q => f(q) <= level), k = s[0] + s[1] + s[2]; if (k === 3) inn.push(t); else if (k === 0) out.push(t); else { const i = k === 1 ? s.indexOf(true) : s.indexOf(false), a = t[i], b = t[(i + 1) % 3], c2 = t[(i + 2) % 3], x = join(a, b), y = join(a, c2); const one = k === 1 ? inn : out, two = k === 1 ? out : inn; one.push([a, x, y]); two.push([x, b, c2], [x, c2, y]); } } return [inn, out]; };
      for (const s of c.skins) { const [inn, out] = split(T, s.to); if (s.kit) put(s.kit, inn, s.off, s.paint); T = out; }
    }
    put(this, T, o.off, o.paint); return this;
  }

  // ---- a tube along a smooth line. r: radius or t => radius; flat: squash along the frame's second axis
  tube(pts, r, o = {}) {
    const C = o.straight ? null : new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), !!o.loop, 'centripetal'), n = o.straight ? pts.length - 1 : this.seg(o.n || pts.length * 5, 2), m = this.seg(o.m || 12, 5), R = typeof r === 'function' ? r : () => r;
    const A = []; for (let i = 0; i <= n; i++) A.push(C ? C.getPoint(i / n).toArray() : pts[i]);
    const t = A.map((p, i) => unit(sub(A[min(n, i + 1)], A[max(0, i - 1)]))); if (o.loop) t[0] = t[n] = unit(sub(A[1], A[n - 1]));
    let x = o.up ? unit(cross(o.up, t[0])) : unit(cross(abs(t[0][1]) < .9 ? [0, 1, 0] : [1, 0, 0], t[0])), base = [];
    for (let i = 0; i <= n; i++) { x = unit(sub(x, t[i].map(k => k * dot(x, t[i])))); const y = cross(t[i], x), ro = R(i / n), fl = o.flat ? (typeof o.flat === 'function' ? o.flat(i / n) : o.flat) : 1, row = []; for (let j = 0; j <= m; j++) { const a = j / m * 2 * PI, c = cos(a), s = sin(a) * fl; row.push(this.v(add(add(A[i], x, c * ro), y, s * ro), unit(add(x.map(k => k * c), y, sin(a) / max(.05, fl))), [i / n, j / m])); } base.push(row); }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) this.quad(base[i][j], base[i][j + 1], base[i + 1][j + 1], base[i + 1][j]);
    if (!o.loop && o.caps !== false) for (const e of [0, n]) { const N = t[e].map(k => e ? k : -k), c = this.v(add(A[e], N, o.dome ? R(e / n) * .5 : 0), N), ring = []; for (let j = 0; j <= m; j++) { const k = base[e][j] * 3, M = this.M; ring.push(this.copy(base[e][j], o.dome ? null : N)); } for (let j = 0; j < m; j++) e ? this.tri(c, ring[j], ring[j + 1]) : this.tri(c, ring[j + 1], ring[j]); }
    return this;
  }
  copy(i, n) { const k = this.n; this.P.push(this.P[i * 3], this.P[i * 3 + 1], this.P[i * 3 + 2]); if (n) { const e = this.M.elements; this.N.push(...unit([e[0] * n[0] + e[4] * n[1] + e[8] * n[2], e[1] * n[0] + e[5] * n[1] + e[9] * n[2], e[2] * n[0] + e[6] * n[1] + e[10] * n[2]])); } else this.N.push(this.N[i * 3], this.N[i * 3 + 1], this.N[i * 3 + 2]); this.T.push(0, 0); this.C.push(...this.c); this.K.push(...this.k); return k; }

  // ---- turned on a lathe round the y axis: profile [[radius, y], ...] from bottom to top; corners sharper than 32 degrees stay sharp
  lathe(P, m = 20, o = {}) {
    m = this.seg(m, 6); const a0 = o.from || 0, a1 = o.to ?? 2 * PI, n = P.length, D = []; for (let i = 0; i < n - 1; i++) { const x = P[i + 1][0] - P[i][0], y = P[i + 1][1] - P[i][1], l = hypot(x, y) || 1; D.push([y / l, -x / l]); }
    const ring = (p, N) => { const r = []; for (let j = 0; j <= m; j++) { const a = a0 + (a1 - a0) * j / m, s = sin(a), c = cos(a); r.push(this.v([p[0] * s, p[1], p[0] * c], [N[0] * s, N[1], N[0] * c], [j / m, p[1]])); } return r; };
    let low = null; for (let i = 0; i < n - 1; i++) { if (hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]) < 1e-7) continue; if (!low) low = ring(P[i], D[i]); const q = D[i + 1], soft = q && !P[i + 1][2] && D[i][0] * q[0] + D[i][1] * q[1] > .85, N = soft ? [(D[i][0] + q[0]) / 2, (D[i][1] + q[1]) / 2] : D[i], up = ring(P[i + 1], N); for (let j = 0; j < m; j++) { if (P[i][0] > 1e-6) this.tri(low[j], low[j + 1], up[j + 1]); if (P[i + 1][0] > 1e-6) this.tri(low[j], up[j + 1], up[j]); } low = soft ? up : null; }
    return this;
  }
  rod(a, b, r, r2 = r, m = 10) { const l = hypot(...sub(b, a)); this.face(a, sub(b, a)); this.lathe([[0, 0], [r, 0], [r2, l], [0, l]], m); return this.pop(); }
  ball(x, y, z, r, m = 16, o = {}) { const S = Array.isArray(r) ? r : [r, r, r], h = this.seg(m * .6, 4), P = [], a = o.a ?? -PI / 2, b = o.b ?? PI / 2; for (let i = 0; i <= h; i++) { const t = lerp(a, b, i / h); P.push([max(0, cos(t)), sin(t)]); } this.push(x, y, z, o.rx, o.ry, o.rz, S); this.lathe(P, m, o); return this.pop(); }
  bolt(p, d, r = .012, h = r * .8) { if (this.q < .8) return this; this.face(p, d, p[2] * 40); const P = [[r * 1.35, 0], [r * 1.35, h * .2], [r, h * .2, 1], [r, h * .9], [r * .8, h], [0, h]], q = this.q; this.q = 1; this.lathe(P, 6); this.q = q; return this.pop(); }

  // ---- a block with bevelled edges
  box(x, y, z, w, h, d, b = .01, o = {}) {
    this.push(x, y, z, o.rx, o.ry, o.rz); b = min(b, w / 2 - 1e-5, h / 2 - 1e-5, d / 2 - 1e-5); const W = [w / 2, h / 2, d / 2], r2 = Math.SQRT1_2;
    for (let a = 0; a < 3; a++) for (const s of [-1, 1]) { const u = (a + 1) % 3, v = (a + 2) % 3, pt = (i, j) => { const p = []; p[a] = s * W[a]; p[u] = i * (W[u] - b); p[v] = j * (W[v] - b); return p; }, N = [0, 0, 0]; N[a] = s; const q = [pt(-1, -1), pt(1, -1), pt(1, 1), pt(-1, 1)].map(p => this.v(p, N)); s > 0 ? this.quad(...q) : this.quad(q[0], q[3], q[2], q[1]); }
    if (b > 1e-4) { for (let a = 0; a < 3; a++) for (const s of [-1, 1]) for (const t of [-1, 1]) { const u = (a + 1) % 3, v = (a + 2) % 3, e = (k, on) => { const p = []; p[a] = k * (W[a] - b); p[u] = s * (on ? W[u] : W[u] - b); p[v] = t * (on ? W[v] - b : W[v]); return p; }, Nu = [0, 0, 0], Nv = [0, 0, 0]; Nu[u] = s; Nv[v] = t; const q = [this.v(e(-1, 1), Nu), this.v(e(1, 1), Nu), this.v(e(1, 0), Nv), this.v(e(-1, 0), Nv)]; s * t > 0 ? this.quad(q[0], q[3], q[2], q[1]) : this.quad(...q); }
      for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) { const N = [[i, 0, 0], [0, j, 0], [0, 0, k]], p = [[i * W[0], j * (W[1] - b), k * (W[2] - b)], [i * (W[0] - b), j * W[1], k * (W[2] - b)], [i * (W[0] - b), j * (W[1] - b), k * W[2]]].map((p, n) => this.v(p, N[n])); i * j * k > 0 ? this.tri(...p) : this.tri(p[0], p[2], p[1]); } }
    return this.pop();
  }

  // ---- a flat plate cut to an outline [[x, y], ...] (in its own x and y), thick along z, with a small bevel; holes are outlines too
  plate(O, t, b = .004, holes = []) {
    const V = p => new THREE.Vector2(p[0], p[1]), area = P => P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0); O = area(O) < 0 ? [...O].reverse() : O; holes = holes.map(h => area(h) > 0 ? [...h].reverse() : h);
    const inset = (P, d) => P.map((p, i) => { const n = P.length, a = P[(i + n - 1) % n], c = P[(i + 1) % n], u = unit([p[0] - a[0], p[1] - a[1], 0]), v = unit([c[0] - p[0], c[1] - p[1], 0]), m = unit([-(u[1] + v[1]), u[0] + v[0], 0]), k = d / max(.35, m[0] * -u[1] + m[1] * u[0]); return [p[0] + m[0] * k, p[1] + m[1] * k]; });
    const rings = [O, ...holes], small = rings.map(r => inset(r, b)), f = THREE.ShapeUtils.triangulateShape(small[0].map(V), small.slice(1).map(h => h.map(V))), all = small.flat(), h = t / 2;
    for (const s of [1, -1]) { const i = all.map(p => this.v([p[0], p[1], s * h], [0, 0, s])); for (const [a, c, e] of f) s > 0 ? this.tri(i[a], i[c], i[e]) : this.tri(i[a], i[e], i[c]); }
    rings.forEach((R, k) => { const S = small[k], n = R.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n, e = unit([R[j][1] - R[i][1], R[i][0] - R[j][0], 0]), N = i => { const a = R[(i + n - 1) % n], p = R[i], c = R[(i + 1) % n], A = unit([p[1] - a[1], a[0] - p[0], 0]), B = unit([c[1] - p[1], p[0] - c[0], 0]); return dot(A, B) > .8 ? unit(add(A, B)) : e; }, n0 = N(i), n1 = N(j), z = h - b;
      const a = this.v([...R[i], -z], n0), c = this.v([...R[j], -z], n1), d = this.v([...R[j], z], n1), g = this.v([...R[i], z], n0); this.quad(a, c, d, g); if (b > 1e-4) for (const s of [1, -1]) { const m0 = unit(add(n0, [0, 0, s])), m1 = unit(add(n1, [0, 0, s])), q = [this.v([...R[i], s * z], m0), this.v([...R[j], s * z], m1), this.v([...S[j], s * h], m1), this.v([...S[i], s * h], m0)]; s > 0 ? this.quad(...q) : this.quad(q[0], q[3], q[2], q[1]); } } });
    return this;
  }

  // ---- a wing, fin or blade: sections from root to tip, each {p: leading edge, c: chord, t: thickness ratio, tw: twist}; chord runs along `along`, thickness along `up`
  wing(S, along, up, o = {}) {
    const m = this.seg(o.m || 14, 4), X = []; for (let i = 0; i <= m; i++) X.push((1 - cos(PI * i / m)) / 2);
    const prof = x => 5 * (.2969 * sqrt(x) - .126 * x - .3516 * x * x + .2843 * x ** 3 - .1036 * x ** 4) + (o.blunt || .012) * x, slope = x => 5 * (.14845 / sqrt(max(x, 2e-3)) - .126 - .7032 * x + .8529 * x * x - .4144 * x ** 3) + (o.blunt || .012), span = unit(cross(along, up)), rows = [];
    const loop = [...X.map((x, i) => [x, 1, i]).reverse(), ...X.slice(1).map(x => [x, -1])];
    for (const s of S) { const ct = cos(s.tw || 0), st = sin(s.tw || 0), A = along.map((k, i) => k * ct - up[i] * st), U = up.map((k, i) => k * ct + along[i] * st); const pt = s.pivot || 0, base = add(add(s.p, along, pt * s.c), A, -pt * s.c); rows.push(loop.map(([x, side]) => { const y = prof(x) * s.t * side + (o.camber || 0) * 4 * x * (1 - x), N = unit(add(A.map(k => -k * (slope(x) * s.t + 0) * (side > 0 ? 1 : 1)), U, side)); return this.v(add(add(base, A, x * s.c), U, y * s.c), N, [x, 0]); })); }
    const way = dot(cross(sub(S[S.length - 1].p, S[0].p), along), up) > 0; for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < loop.length - 1; j++) { const a = rows[i][j], b = rows[i + 1][j], c = rows[i + 1][j + 1], d = rows[i][j + 1]; way ? this.quad(a, d, c, b) : this.quad(a, b, c, d); }
    for (const e of o.caps === false ? [] : [0, rows.length - 1]) { const N = unit(sub(S[e].p, S[e ? e - 1 : 1].p)), r = rows[e].map(i => this.copy(i, N)), L = loop.length; for (let j = 0; j < (L - 1) / 2; j++) { const a = r[j], b = r[j + 1], c = r[L - 2 - j], d = r[L - 1 - j]; (e ? way : !way) ? this.quad(a, d, c, b) : this.quad(a, b, c, d); } }
    return this;
  }

  geometry() {
    const g = new THREE.BufferGeometry, F = (n, a, k) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), k)); F('position', this.P, 3); F('normal', this.N, 3); F('uv', this.T, 2); F('color', this.C, 3);
    g.setAttribute('aK', new THREE.BufferAttribute(new Uint8Array(this.K.map(k => round(clamp(k, 0, 4) * 63))), 3, true)); // rough, metal, glow: 0 to 4 in steps of 1/63
    g.setAttribute('aO', new THREE.BufferAttribute(new Uint8Array(this.n * 4).fill(255), 4, true)); g.setIndex(new THREE.BufferAttribute(this.n > 65535 ? new Uint32Array(this.I) : new Uint16Array(this.I), 1)); g.computeBoundingSphere(); return g;
  }
}
