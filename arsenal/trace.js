// Finds exactly which triangle of the building a line meets, and what that surface is made of.
export class Trace {
  constructor() { this.p = []; this.m = []; this.c = []; }
  // kit: a mesh from kit.js. at: where it stands. see: kinds to leave out.
  add(k, x = 0, y = 0, z = 0) { const { p, m, i: ix, c } = k; for (let i = 0; i < ix.length; i++) { const v = ix[i] * 3; this.p.push(p[v] + x, p[v + 1] + y, p[v + 2] + z); if (i % 3 === 0) { const q = ix[i] * 4; this.m.push(m[q], m[q + 2]); this.c.push(c[v], c[v + 1], c[v + 2]); } } }
  build() {
    const P = this.p = new Float32Array(this.p), n = P.length / 9, C = new Float32Array(n * 3), ord = this.o = new Uint32Array(n); this.m = new Float32Array(this.m); this.c = new Float32Array(this.c); for (let i = 0; i < n; i++) { ord[i] = i; for (let k = 0; k < 3; k++) C[i * 3 + k] = (P[i * 9 + k] + P[i * 9 + 3 + k] + P[i * 9 + 6 + k]) / 3; }
    const B = this.b = new Float32Array(n * 6), N = this.n = new Int32Array(n * 2); let used = 1; const todo = [[0, 0, n]];
    while (todo.length) {
      const [id, s, e] = todo.pop(), b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], cb = b.slice(); for (let i = s; i < e; i++) { const t = ord[i]; for (let k = 0; k < 3; k++) { const a = P[t * 9 + k], q = P[t * 9 + 3 + k], w = P[t * 9 + 6 + k], lo = a < q ? (a < w ? a : w) : q < w ? q : w, hi = a > q ? (a > w ? a : w) : q > w ? q : w, c = C[t * 3 + k]; if (lo < b[k]) b[k] = lo; if (hi > b[k + 3]) b[k + 3] = hi; if (c < cb[k]) cb[k] = c; if (c > cb[k + 3]) cb[k + 3] = c; } } B.set(b, id * 6);
      const ex = [cb[3] - cb[0], cb[4] - cb[1], cb[5] - cb[2]], ax = ex[0] > ex[1] ? (ex[0] > ex[2] ? 0 : 2) : ex[1] > ex[2] ? 1 : 2; if (e - s <= 6 || ex[ax] < 1e-5) { N[id * 2] = s; N[id * 2 + 1] = -(e - s); continue; }
      const mid = (cb[ax] + cb[ax + 3]) / 2; let i = s, j = e - 1; while (i <= j) { if (C[ord[i] * 3 + ax] < mid) i++; else { const t = ord[i]; ord[i] = ord[j]; ord[j] = t; j--; } } if (i === s || i === e) i = (s + e) >> 1; const l = used; used += 2; N[id * 2] = l; N[id * 2 + 1] = 1; todo.push([l, s, i], [l + 1, i, e]);
    }
    this.count = n; this.st = new Int32Array(128); return this;
  }
  ray(ox, oy, oz, dx, dy, dz, far) {
    const { b: B, n: N, o: O, p: P, st } = this, ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9); let best = far, hit = -1, sp = 0; st[sp++] = 0;
    while (sp) {
      const id = st[--sp], q = id * 6; let a = (B[q] - ox) * ix, b = (B[q + 3] - ox) * ix, t0 = a < b ? a : b, t1 = a < b ? b : a; a = (B[q + 1] - oy) * iy; b = (B[q + 4] - oy) * iy; t0 = Math.max(t0, a < b ? a : b); t1 = Math.min(t1, a < b ? b : a); a = (B[q + 2] - oz) * iz; b = (B[q + 5] - oz) * iz; t0 = Math.max(t0, a < b ? a : b); t1 = Math.min(t1, a < b ? b : a); if (t1 < 0 || t0 > t1 + 1e-5 || t0 > best) continue;
      const s = N[id * 2], c = N[id * 2 + 1]; if (c > 0) { st[sp++] = s; st[sp++] = s + 1; continue; }
      for (let i = s; i < s - c; i++) { const t = O[i], k = t * 9, ax = P[k], ay = P[k + 1], az = P[k + 2], ex = P[k + 3] - ax, ey = P[k + 4] - ay, ez = P[k + 5] - az, fx = P[k + 6] - ax, fy = P[k + 7] - ay, fz = P[k + 8] - az, hx = dy * fz - dz * fy, hy = dz * fx - dx * fz, hz = dx * fy - dy * fx, det = ex * hx + ey * hy + ez * hz; if (det > -1e-9 && det < 1e-9) continue; const f = 1 / det, sx = ox - ax, sy = oy - ay, sz = oz - az, u = f * (sx * hx + sy * hy + sz * hz); if (u < 0 || u > 1) continue; const qx = sy * ez - sz * ey, qy = sz * ex - sx * ez, qz = sx * ey - sy * ex, v = f * (dx * qx + dy * qy + dz * qz); if (v < 0 || u + v > 1) continue; const w = f * (fx * qx + fy * qy + fz * qz); if (w > 1e-4 && w < best) { best = w; hit = t; } }
    }
    if (hit < 0) return null; const k = hit * 9, ex = P[k + 3] - P[k], ey = P[k + 4] - P[k + 1], ez = P[k + 5] - P[k + 2], fx = P[k + 6] - P[k], fy = P[k + 7] - P[k + 1], fz = P[k + 8] - P[k + 2]; let nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx; const l = Math.hypot(nx, ny, nz) * (nx * dx + ny * dy + nz * dz > 0 ? -1 : 1) || 1; return { t: best, n: [nx / l, ny / l, nz / l], kind: this.m[hit * 2], metal: this.m[hit * 2 + 1], col: [this.c[hit * 3], this.c[hit * 3 + 1], this.c[hit * 3 + 2]] };
  }
}
