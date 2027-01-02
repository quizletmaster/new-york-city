// Where a body can stand, step, climb and fall. Every solid is a box; some have a sloping top (ramp: 'x+', 'x-',
// 'z+' or 'z-' names the side that is high). Solids sit in two-metre buckets so a dozen people can ask at once.
const { min, max, floor, hypot, sqrt, abs } = Math;
export const STEP = 0.42;
export class Space {
  constructor(solids, base = 0) {
    this.solids = solids; this.base = base; this.s = 2; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const { b } of solids) { x0 = min(x0, b[0]); z0 = min(z0, b[2]); x1 = max(x1, b[3]); z1 = max(z1, b[5]); }
    this.x = floor(x0) - 2; this.z = floor(z0) - 2; this.w = Math.ceil((x1 - this.x) / 2) + 2; this.h = Math.ceil((z1 - this.z) / 2) + 2; this.c = Array.from({ length: this.w * this.h }, () => []); this.tag = 0;
    for (const s of solids) this.put(s);
  }
  put(s) { s.t = 0; const b = s.b; for (let j = this.J(b[2] - 0.5); j <= this.J(b[5] + 0.5); j++) for (let i = this.I(b[0] - 0.5); i <= this.I(b[3] + 0.5); i++) this.c[j * this.w + i].push(s); }
  I(x) { return max(0, min(this.w - 1, floor((x - this.x) / 2))); }
  J(z) { return max(0, min(this.h - 1, floor((z - this.z) / 2))); }
  at(x, z) { return this.c[this.J(z) * this.w + this.I(x)]; }
  // how high the top of a solid is at this spot
  top(s, x, z) {
    const b = s.b, r = s.ramp; if (!r) return b[4]; const k = r[0] === 'x' ? 0 : 2; let t = ((k ? z : x) - b[k]) / (b[k + 3] - b[k]); t = max(0, min(1, t)); if (r[1] === '-') t = 1 - t; return b[1] + (s.lo || 0) + (b[4] - b[1] - (s.lo || 0)) * t;
  }
  // Push an upright cylinder out of everything it cannot step onto. p is {x, y, z}; y is where the feet are.
  push(p, r, h, step = STEP) {
    const y = p.y || 0; let hit = false;
    for (let pass = 0; pass < 3; pass++) { let any = false; for (const s of this.at(p.x, p.z)) {
      if (!s.on) continue; const b = s.b; if (b[1] >= y + h || b[4] <= y + step) continue;
      const cx = max(b[0], min(p.x, b[3])), cz = max(b[2], min(p.z, b[5])); let dx = p.x - cx, dz = p.z - cz; const d2 = dx * dx + dz * dz; if (d2 >= r * r) continue;
      if (s.ramp && this.top(s, cx, cz) <= y + step) continue; any = hit = true;
      if (d2 > 1e-9) { const d = sqrt(d2); p.x = cx + (dx / d) * r; p.z = cz + (dz / d) * r; }
      else { const o = [p.x - b[0], b[3] - p.x, p.z - b[2], b[5] - p.z], m = min(...o), i = o.indexOf(m); if (i === 0) p.x = b[0] - r; else if (i === 1) p.x = b[3] + r; else if (i === 2) p.z = b[2] - r; else p.z = b[5] + r; }
    } if (!any) break; }
    return hit;
  }
  // The highest thing under these feet that is no higher than y
  floor(x, z, y, r = 0.14) {
    let g = this.base; for (const s of this.at(x, z)) { if (!s.on) continue; const b = s.b; if (x + r < b[0] || x - r > b[3] || z + r < b[2] || z - r > b[5]) continue; const t = s.ramp ? this.top(s, x, z) : b[4]; if (t <= y && t > g) g = t; } return g;
  }
  // The lowest thing above this height
  roof(x, z, y, r = 0.2) { let g = 1e9; for (const s of this.at(x, z)) { if (!s.on) continue; const b = s.b; if (x + r <= b[0] || x - r >= b[3] || z + r <= b[2] || z - r >= b[5]) continue; if (b[1] >= y && b[1] < g) g = b[1]; } return g; }
  low(x, z, r, h, y = 0) { return this.roof(x, z, y + 0.5, r) < y + h; }
}

// Every place a person can walk, on every floor, joined up. Cells are half a metre; one column can hold several floors.
export class Nav {
  constructor(space, box, o = {}) {
    const S = this.S = space, s = this.s = 0.5, w = this.w = Math.round((box[2] - box[0]) / s), h = this.h = Math.round((box[3] - box[1]) / s); this.x0 = box[0]; this.z0 = box[1]; const col = this.col = Array.from({ length: w * h }, () => null), X = [], Y = [], Z = [], r = 0.27;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = box[0] + (i + 0.5) * s, z = box[1] + (j + 0.5) * s, list = S.at(x, z).filter((q) => q.on), tops = S.base > -50 ? [S.base] : [];
      for (const q of list) { const b = q.b; if (x < b[0] - 0.02 || x > b[3] + 0.02 || z < b[2] - 0.02 || z > b[5] + 0.02 || q.no) continue; tops.push(S.top(q, x, z)); }
      const ok = []; for (const y of tops) { let free = y < (o.top ?? 1e9) && (!o.inside || o.inside(x, y, z)); if (free) for (const q of list) { const b = q.b; if (x > b[0] && x < b[3] && z > b[2] && z < b[5] && b[1] < y + 0.5 && S.top(q, x, z) > y + 0.03) { free = false; break; } if (b[1] >= y + 1.72 || b[4] <= y + STEP) continue; if (x + r <= b[0] || x - r >= b[3] || z + r <= b[2] || z - r >= b[5]) continue; if (q.ramp) { const cx = max(b[0], min(x, b[3])), cz = max(b[2], min(z, b[5])); if (S.top(q, cx, cz) <= y + STEP) continue; } free = false; break; } if (free && !ok.some((u) => abs(u - y) < 0.3)) ok.push(y); else if (free) { const k = ok.findIndex((u) => abs(u - y) < 0.3); ok[k] = max(ok[k], y); } }
      if (ok.length) { col[j * w + i] = ok.map((y) => { X.push(x); Y.push(y); Z.push(z); return X.length - 1; }); }
    }
    const n = this.n = X.length; this.X = new Float32Array(X); this.Y = new Float32Array(Y); this.Z = new Float32Array(Z); const L = this.L = new Int32Array(n * 8).fill(-1), C = this.C = new Float32Array(n).fill(1);
    const D = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]]; this.D = D;
    for (let k = 0; k < n; k++) { const i = Math.round((X[k] - box[0]) / s - 0.5), j = Math.round((Z[k] - box[1]) / s - 0.5); for (let d = 0; d < 4; d++) { const a = i + D[d][0], b = j + D[d][1]; if (a < 0 || b < 0 || a >= w || b >= h) continue; for (const q of col[b * w + a] || []) if (abs(Y[q] - Y[k]) <= STEP) { L[k * 8 + d] = q; break; } } }
    for (let k = 0; k < n; k++) { for (let d = 0; d < 4; d++) { const a = L[k * 8 + d], e = L[k * 8 + ((d + 1) % 4)]; if (a < 0 || e < 0) continue; const q = L[a * 8 + ((d + 1) % 4)], u = L[e * 8 + d]; if (q >= 0 && q === u) L[k * 8 + 4 + d] = q; } let m = 0; for (let d = 0; d < 8; d++) if (L[k * 8 + d] < 0) m++; C[k] = 1 + m * 0.11; }
    // places to drop down from: an edge with a floor not too far below it
    this.drop = new Map(); for (let k = 0; k < n; k++) for (let d = 0; d < 4; d++) { if (L[k * 8 + d] >= 0) continue; const x = X[k] + D[d][0], z = Z[k] + D[d][1], i = Math.round((x - box[0]) / s - 0.5), j = Math.round((z - box[1]) / s - 0.5); if (i < 0 || j < 0 || i >= w || j >= h) continue; const mx = X[k] + D[d][0] * 0.5, mz = Z[k] + D[d][1] * 0.5; if (S.at(mx, mz).some((q) => { const b = q.b; return q.on && b[4] > Y[k] + STEP && b[1] < Y[k] + 1.7 && mx + r > b[0] && mx - r < b[3] && mz + r > b[2] && mz - r < b[5]; })) continue; const g = S.floor(mx, mz, Y[k] + 0.1, 0.2); let best = -1; for (const q of col[j * w + i] || []) if (Y[q] < Y[k] - STEP && Y[q] > Y[k] - 3.7 && Y[q] <= g + 0.5 && (best < 0 || Y[q] > Y[best]) && S.floor(x, z, Y[k] + 0.1, 0.2) <= Y[q] + 0.3) best = q; if (best >= 0) { const l = this.drop.get(k) || []; l.push(best); this.drop.set(k, l); } }
    // which places can be reached from each other
    const part = this.part = new Int32Array(n).fill(-1); this.parts = []; const st = []; for (let k = 0; k < n; k++) { if (part[k] >= 0) continue; const id = this.parts.length; let m = 0; part[k] = id; st.push(k); while (st.length) { const a = st.pop(); m++; for (let d = 0; d < 8; d++) { const q = L[a * 8 + d]; if (q >= 0 && part[q] < 0) { part[q] = id; st.push(q); } } } this.parts.push(m); } this.main = this.parts.indexOf(max(...this.parts));
    this.cost = new Float32Array(n); this.from = new Int32Array(n); this.seen = new Int32Array(n); this.run = 0; this.heat = new Float32Array(n);
  }
  near(p, any) {
    const i0 = floor((p.x - this.x0) / this.s), j0 = floor((p.z - this.z0) / this.s), y = p.y || 0; let best = -1, bd = 1e9;
    for (let q = -3; q <= 3; q++) for (let e = -3; e <= 3; e++) { const i = i0 + e, j = j0 + q; if (i < 0 || j < 0 || i >= this.w || j >= this.h) continue; for (const k of this.col[j * this.w + i] || []) { if (!any && this.part[k] !== this.main) continue; const d = hypot(this.X[k] - p.x, this.Z[k] - p.z) + abs(this.Y[k] - y) * 2.5; if (d < bd) { bd = d; best = k; } } }
    return best;
  }
  pos(k) { return { x: this.X[k], y: this.Y[k], z: this.Z[k] }; }
  // Shortest way from a to b (places, not cells). heat: how much to keep clear of cells others find dangerous.
  path(a, b, heat = 0) {
    const s = typeof a === 'number' ? a : this.near(a, true), e = typeof b === 'number' ? b : this.near(b); if (s < 0 || e < 0) return null; const { X, Y, Z, L, C, cost, from, seen, drop } = this, run = ++this.run, H = [], F = []; let n = 0;
    const put = (k, f) => { let i = n++; while (i) { const p = (i - 1) >> 1; if (F[p] <= f) break; F[i] = F[p]; H[i] = H[p]; i = p; } F[i] = f; H[i] = k; }, pull = () => { const t = H[0], f = F[--n], k = H[n]; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && F[c + 1] < F[c]) c++; if (f <= F[c]) break; F[i] = F[c]; H[i] = H[c]; i = c; } F[i] = f; H[i] = k; return t; };
    const far = (k) => hypot(X[k] - X[e], Z[k] - Z[e]) + abs(Y[k] - Y[e]) * 0.8; seen[s] = run; cost[s] = 0; from[s] = -1; put(s, far(s)); let found = s === e, left = 26000;
    while (n && !found && left--) { const c = pull(); if (c === e) { found = true; break; } const g = cost[c]; const go = (q, w) => { const v = g + w * C[q] * (1 + heat * this.heat[q]); if (seen[q] !== run || v < cost[q] - 1e-5) { seen[q] = run; cost[q] = v; from[q] = c; put(q, v + far(q)); } }; for (let d = 0; d < 8; d++) { const q = L[c * 8 + d]; if (q >= 0) go(q, (d > 3 ? 0.707 : 0.5) + abs(Y[q] - Y[c]) * 0.5); } const dr = drop.get(c); if (dr) for (const q of dr) go(q, 3); }
    if (!found) return null; const raw = []; for (let c = e; c >= 0; c = from[c]) raw.push(c); raw.reverse(); return this.pull(raw, cost[e]);
  }
  // Take out the corners that are not needed
  pull(raw, len) { const o = [this.pos(raw[0])]; let i = 0; while (i < raw.length - 1) { let j = min(raw.length - 1, i + 14); while (j > i + 1 && !this.straight(raw[i], raw[j])) j--; o.push(this.pos(raw[j])); i = j; } o.len = len; return o; }
  straight(a, b) { const ax = this.X[a], az = this.Z[a], bx = this.X[b], bz = this.Z[b], l = hypot(bx - ax, bz - az), n = Math.ceil(l / 0.2); if (this.drop.get(a)?.includes(b)) return true; let y = this.Y[a]; for (let i = 1; i <= n; i++) { const t = i / n, k = this.cellAt(ax + (bx - ax) * t, az + (bz - az) * t, y); if (k < 0) return false; if (this.C[k] > 1.6 && i < n - 1 && l > 1.5) return false; y = this.Y[k]; } return abs(y - this.Y[b]) < 0.3; }
  cellAt(x, z, y) { const i = floor((x - this.x0) / this.s), j = floor((z - this.z0) / this.s); if (i < 0 || j < 0 || i >= this.w || j >= this.h) return -1; for (const k of this.col[j * this.w + i] || []) if (abs(this.Y[k] - y) <= STEP) return k; return -1; }
  // Cells within reach of p, nearest first
  around(p, reach, most = 400) { const s = typeof p === 'number' ? p : this.near(p, true); if (s < 0) return []; const run = ++this.run, { seen, cost, L } = this, q = [s]; seen[s] = run; cost[s] = 0; for (let i = 0; i < q.length && q.length < most; i++) { const c = q[i]; for (let d = 0; d < 8; d++) { const k = L[c * 8 + d]; if (k >= 0 && seen[k] !== run) { seen[k] = run; cost[k] = cost[c] + (d > 3 ? 0.707 : 0.5); if (cost[k] < reach) q.push(k); } } } return q; }
  cool(dt) { const f = Math.exp(-dt * 0.08), H = this.heat; for (let i = 0; i < H.length; i++) H[i] *= f; }
  danger(p, r, k) { for (const c of this.around(p, r, 160)) this.heat[c] = min(4, this.heat[c] + k); }
}
