// A small mesh builder. Everything in a room ends up in one batch, and each corner carries
// its colour, its material and its place on the face, so one shader can draw the whole building.
// No Three.js in here: the route tests load this file in Node.
const { sin, cos, PI, hypot, min, max, abs, sqrt } = Math;

// Material kinds the shader knows about
export const K = {
  paint: 0, corr: 1, floor: 2, card: 3, wood: 4, wall: 5, wrap: 6, glow: 7, rubber: 8, cloth: 9,
  brick: 10, plaster: 11, ground: 12, rust: 13, tile: 14, hull: 15,
  decal: 20, mesh: 21, line: 22, spill: 23, weed: 25, glass: 26, flame: 27,
};

const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
export const rgb = (hex) => [lin(((hex >> 16) & 255) / 255), lin(((hex >> 8) & 255) / 255), lin((hex & 255) / 255)];

export function rng(seed) {
  let a = seed >>> 0;
  const r = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.in = (lo, hi) => lo + (hi - lo) * r();
  r.pick = (list) => list[(r() * list.length) | 0];
  return r;
}

export class Kit {
  constructor() {
    this.p = []; this.n = []; this.c = []; this.m = []; this.u = []; this.s = []; this.i = [];
    this.R = [1, 0, 0, 0, 1, 0, 0, 0, 1]; this.T = [0, 0, 0]; this.stack = [];
    this.col = [1, 1, 1]; this.mat = [0, 0.7, 0, 0];
  }

  paint(hex, kind = K.paint, rough = 0.7, metal = 0, emit = 0) {
    this.col = rgb(hex); this.mat = [kind, rough, metal, emit]; return this;
  }

  // Everything drawn between push and pop is moved and turned
  push(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    this.stack.push([this.R, this.T]);
    const [a, b, c] = [cos(ry), sin(ry), cos(rx)], [d, e, f] = [sin(rx), cos(rz), sin(rz)];
    const L = [a * e + b * d * f, -a * f + b * d * e, b * c, c * f, c * e, -d, -b * e + a * d * f, b * f + a * d * e, a * c];
    const R = this.R, M = new Array(9);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) M[i * 3 + j] = R[i * 3] * L[j] + R[i * 3 + 1] * L[3 + j] + R[i * 3 + 2] * L[6 + j];
    this.T = this.at(x, y, z); this.R = M; return this;
  }
  pop() { [this.R, this.T] = this.stack.pop(); return this; }
  at(x, y, z) { const R = this.R, T = this.T; return [R[0] * x + R[1] * y + R[2] * z + T[0], R[3] * x + R[4] * y + R[5] * z + T[1], R[6] * x + R[7] * y + R[8] * z + T[2]]; }

  v(x, y, z, nx, ny, nz, u, v, su, sv) {
    const R = this.R, q = this.at(x, y, z), id = this.p.length / 3;
    this.p.push(q[0], q[1], q[2]);
    const a = R[0] * nx + R[1] * ny + R[2] * nz, b = R[3] * nx + R[4] * ny + R[5] * nz, c = R[6] * nx + R[7] * ny + R[8] * nz, l = hypot(a, b, c) || 1;
    this.n.push(a / l, b / l, c / l); this.c.push(...this.col); this.m.push(...this.mat); this.u.push(u, v); this.s.push(su, sv);
    return id;
  }

  // Four corners, anticlockwise from outside. uv is in metres, so wear sits on real edges.
  quad(a, b, c, d, su, sv, uv) {
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    su ??= hypot(...e); sv ??= hypot(...f);
    const U = uv || [0, 0, su, sv];
    const q = [this.v(...a, ...n, U[0], U[1], su, sv), this.v(...b, ...n, U[2], U[1], su, sv), this.v(...c, ...n, U[2], U[3], su, sv), this.v(...d, ...n, U[0], U[3], su, sv)];
    this.i.push(q[0], q[1], q[2], q[0], q[2], q[3]); return this;
  }

  // Box standing on y, centred on x and z
  box(x, y, z, w, h, d, ry = 0) {
    if (ry) { this.push(x, y, z, ry); this.box(0, 0, 0, w, h, d); return this.pop(); }
    return this.ab(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2);
  }
  ab(x0, y0, z0, x1, y1, z1) {
    const A = [x0, y0, z1], B = [x1, y0, z1], C = [x1, y1, z1], D = [x0, y1, z1], E = [x0, y0, z0], F = [x1, y0, z0], G = [x1, y1, z0], H = [x0, y1, z0];
    this.quad(A, B, C, D); this.quad(F, E, H, G); this.quad(B, F, G, C); this.quad(E, A, D, H); this.quad(D, C, G, H); return this.quad(E, F, B, A);
  }

  // Box with cut corners, for things that are seen up close and should catch the light
  cbox(x, y, z, w, h, d, b = 0.02, ry = 0) {
    if (ry) { this.push(x, y, z, ry); this.cbox(0, 0, 0, w, h, d, b); return this.pop(); }
    const H = [w / 2, h / 2, d / 2], c = [x, y + h / 2, z]; b = min(b, H[0] * 0.9, H[1] * 0.9, H[2] * 0.9);
    const P = (s, ax) => [0, 1, 2].map((k) => c[k] + s[k] * (H[k] - (k === ax ? 0 : b)));
    const face = (pts) => {
      const [p, q, r] = pts, e = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], f = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
      const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
      const m = pts.reduce((t, g) => [t[0] + g[0], t[1] + g[1], t[2] + g[2]], [0, 0, 0]).map((g, k) => g / pts.length - c[k]);
      if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) pts.reverse();
      if (pts.length === 4) this.quad(...pts); else this.tri(...pts);
    };
    for (let ax = 0; ax < 3; ax++) {
      const u = (ax + 1) % 3, v = (ax + 2) % 3;
      for (const s of [-1, 1]) {
        const S = (a, e) => { const t = [0, 0, 0]; t[ax] = s; t[u] = a; t[v] = e; return t; };
        face([P(S(-1, -1), ax), P(S(1, -1), ax), P(S(1, 1), ax), P(S(-1, 1), ax)]);
        for (const t of [-1, 1]) {
          const q = (e) => { const g = [0, 0, 0]; g[ax] = s; g[u] = t; g[v] = e; return g; };
          face([P(q(-1), ax), P(q(1), ax), P(q(1), u), P(q(-1), u)]);
        }
      }
    }
    for (const a of [-1, 1]) for (const e of [-1, 1]) for (const g of [-1, 1]) face([P([a, e, g], 0), P([a, e, g], 1), P([a, e, g], 2)]);
    return this;
  }
  tri(a, b, c) {
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    this.i.push(this.v(...a, ...n, 0, 0, 0.01, 0.01), this.v(...b, ...n, 0, 0, 0.01, 0.01), this.v(...c, ...n, 0, 0, 0.01, 0.01)); return this;
  }

  // Outline [radius, height] turned around the upright axis
  lathe(x, y, z, prof, seg = 16) {
    const o = this.p.length / 3, m = prof.length;
    for (let i = 0; i < m; i++) {
      const a = prof[max(0, i - 1)], b = prof[min(m - 1, i + 1)], dr = b[0] - a[0], dy = b[1] - a[1], l = hypot(dr, dy) || 1;
      for (let k = 0; k <= seg; k++) {
        const t = (k / seg) * 2 * PI, s = sin(t), c = cos(t);
        this.v(x + s * prof[i][0], y + prof[i][1], z + c * prof[i][0], (s * dy) / l, -dr / l, (c * dy) / l, (k / seg) * 6.3 * max(prof[i][0], 0.05), prof[i][1], -1, -1);
      }
    }
    for (let i = 0; i < m - 1; i++) for (let k = 0; k < seg; k++) { const A = o + i * (seg + 1) + k, B = A + 1, D = A + seg + 1, E = D + 1; this.i.push(A, B, E, A, E, D); }
    return this;
  }
  disc(x, y, z, r, seg = 16, up = 1) {
    const c = this.v(x, y, z, 0, up, 0, 0, 0, -1, -1), e = [];
    for (let k = 0; k <= seg; k++) { const t = (k / seg) * 2 * PI; e.push(this.v(x + sin(t) * r, y, z + cos(t) * r, 0, up, 0, sin(t) * r, cos(t) * r, -1, -1)); }
    for (let k = 0; k < seg; k++) up > 0 ? this.i.push(c, e[k], e[k + 1]) : this.i.push(c, e[k + 1], e[k]);
    return this;
  }
  cyl(x, y, z, r, h, seg = 16, r2 = r) { this.lathe(x, y, z, [[r, 0], [r2, h]], seg); this.disc(x, y + h, z, r2, seg, 1); return this.disc(x, y, z, r, seg, -1); }
  ball(x, y, z, r, seg = 12, sy = 1) { const P = []; for (let i = 0; i <= seg / 2; i++) { const t = (i / (seg / 2)) * PI; P.push([sin(t) * r, -cos(t) * r * sy]); } return this.lathe(x, y, z, P, seg); }

  // Rod from a to b: round if seg is 5 or more, square otherwise
  bar(a, b, r, seg = 4, r2 = r) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(...d), ry = Math.atan2(d[0], d[2]), rx = Math.acos(max(-1, min(1, d[1] / l)));
    this.push(a[0], a[1], a[2], ry, rx);
    if (seg < 5) this.ab(-r, 0, -r, r, l, r); else this.cyl(0, 0, 0, r, l, seg, r2);
    return this.pop();
  }
  path(pts, r, seg = 6) { for (let i = 0; i < pts.length - 1; i++) { this.bar(pts[i], pts[i + 1], r, seg); if (i) this.ball(...pts[i], r * 1.03, seg & 1 ? seg + 1 : seg); } return this; }

  // A wall or a roof with holes in it. axis is the direction the slab is thin in.
  slab(axis, t0, t1, u0, u1, v0, v1, holes = [], out) {
    holes = holes.map((h) => [max(h[0], u0), min(h[1], u1), max(h[2], v0), min(h[3], v1)]).filter((h) => h[0] < h[1] && h[2] < h[3]);
    const vs = [...new Set([v0, v1, ...holes.flatMap((h) => [h[2], h[3]])])].sort((a, b) => a - b);
    for (let j = 0; j < vs.length - 1; j++) {
      const a = vs[j], b = vs[j + 1], m = (a + b) / 2;
      const cut = holes.filter((h) => h[2] < m && h[3] > m).sort((p, q) => p[0] - q[0]);
      let u = u0;
      for (const h of [...cut, [u1, u1]]) {
        if (h[0] > u + 1e-4) {
          const q = axis === 'x' ? [t0, a, u, t1, b, h[0]] : axis === 'z' ? [u, a, t0, h[0], b, t1] : [u, t0, a, h[0], t1, b];
          this.ab(...q); out?.push(q);
        }
        u = max(u, h[1]);
      }
    }
    return this;
  }

  // Flat picture from the sign sheet; rect is [u0, v0, u1, v1]. Faces +z before it is turned.
  sign(x, y, z, w, h, rect, ry = 0, rx = 0, rz = 0) {
    this.push(x, y, z, ry, rx, rz);
    this.quad([-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0], w, h, rect);
    return this.pop();
  }
  // A smooth sheet through a grid of points: P[row][column] = [x, y, z]. Used for cars, cloth, mounds and anything bent.
  // two: draw the back as well. uv runs in metres along the sheet.
  sheet(P, two = false, flip = false) {
    const n = P.length, m = P[0].length, o = this.p.length / 3, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], V = []; let v = 0; for (let j = 0; j < n; j++) { V.push(v); if (j < n - 1) { const q = sub(P[j + 1][m >> 1], P[j][m >> 1]); v += hypot(...q); } }
    for (const s of two ? [1, -1] : [1]) for (let j = 0; j < n; j++) { let u = 0; for (let i = 0; i < m; i++) { const a = sub(P[j][min(m - 1, i + 1)], P[j][max(0, i - 1)]), b = sub(P[min(n - 1, j + 1)][i], P[max(0, j - 1)][i]); let c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; if (hypot(...c) < 1e-9) c = [0, 1, 0]; const k = s * (flip ? -1 : 1); if (i) u += hypot(...sub(P[j][i], P[j][i - 1])); this.v(...P[j][i], c[0] * k, c[1] * k, c[2] * k, u, V[j], -1, -1); } }
    for (let s = 0; s < (two ? 2 : 1); s++) for (let j = 0; j < n - 1; j++) for (let i = 0; i < m - 1; i++) { const A = o + s * n * m + j * m + i, B = A + 1, D = A + m, E = D + 1; if ((s === 1) !== flip) this.i.push(A, D, B, B, D, E); else this.i.push(A, B, D, B, E, D); }
    return this;
  }
  // A flat outline given thickness, for broken walls, torn sheet and slabs. pts: [[u, v], ...] anticlockwise seen from +axis.
  // axis 'z': u is x, v is y. axis 'x': u is z, v is y. axis 'y': u is x, v is z.
  prism(axis, t0, t1, pts) {
    let area = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; area += a[0] * b[1] - b[0] * a[1]; } if (area < 0) pts = pts.slice().reverse();
    const P = (q, t) => (axis === 'z' ? [q[0], q[1], t] : axis === 'x' ? [t, q[1], q[0]] : [q[0], t, q[1]]), ids = pts.map((_, i) => i), T = [], cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); let guard = 400;
    while (ids.length > 3 && guard--) { let cut = false; for (let i = 0; i < ids.length; i++) { const a = ids[(i + ids.length - 1) % ids.length], b = ids[i], c = ids[(i + 1) % ids.length]; if (cr(pts[a], pts[b], pts[c]) <= 1e-9) continue; if (ids.some((q) => q !== a && q !== b && q !== c && cr(pts[a], pts[b], pts[q]) >= 0 && cr(pts[b], pts[c], pts[q]) >= 0 && cr(pts[c], pts[a], pts[q]) >= 0)) continue; T.push([a, b, c]); ids.splice(i, 1); cut = true; break; } if (!cut) break; } if (ids.length === 3) T.push(ids.slice());
    const face = axis === 'z' ? [0, 0, 1] : axis === 'x' ? [1, 0, 0] : [0, 1, 0], flipT = axis !== 'z';
    for (const s of [1, -1]) { const o = this.p.length / 3; for (const q of pts) this.v(...P(q, s > 0 ? t1 : t0), face[0] * s, face[1] * s, face[2] * s, q[0], q[1], -1, -1); for (const [a, b, c] of T) (s > 0) !== flipT ? this.i.push(o + a, o + b, o + c) : this.i.push(o + a, o + c, o + b); }
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if (flipT) this.quad(P(a, t0), P(a, t1), P(b, t1), P(b, t0)); else this.quad(P(a, t1), P(a, t0), P(b, t0), P(b, t1)); }
    return this;
  }
  get verts() { return this.p.length / 3; }
}
