// Where you can stand, what blocks a look, and how the robots find their way.
export class Space {
  constructor(solids) { this.solids = solids; this.nav = null; }

  // Push an upright cylinder out of everything it touches. p is {x, z}.
  push(p, r, h, y0 = 0.06) {
    for (let pass = 0; pass < 3; pass++) for (const s of this.solids) {
      if (!s.on) continue; const b = s.b; if (b[1] >= h || b[4] <= y0) continue;
      const cx = Math.max(b[0], Math.min(p.x, b[3])), cz = Math.max(b[2], Math.min(p.z, b[5])); let dx = p.x - cx, dz = p.z - cz; const d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      if (d2 > 1e-9) { const d = Math.sqrt(d2); p.x = cx + (dx / d) * r; p.z = cz + (dz / d) * r; }
      else { const o = [p.x - b[0], b[3] - p.x, p.z - b[2], b[5] - p.z], m = Math.min(...o), i = o.indexOf(m); if (i === 0) p.x = b[0] - r; else if (i === 1) p.x = b[3] + r; else if (i === 2) p.z = b[2] - r; else p.z = b[5] + r; }
    }
    return p;
  }
  // Is there a ceiling lower than h above this spot?
  low(x, z, r, h) { return this.solids.some((s) => s.on && s.b[1] > 0.5 && s.b[1] < h && x + r > s.b[0] && x - r < s.b[3] && z + r > s.b[2] && z - r < s.b[5]); }

  // How far a ray gets before it is stopped. Wire mesh can be seen through.
  ray(o, d, far) {
    let t = far;
    for (const s of this.solids) {
      if (!s.on || s.see) continue; const b = s.b; let a = 0, e = t;
      for (let k = 0; k < 3 && a <= e; k++) { if (Math.abs(d[k]) < 1e-8) { if (o[k] < b[k] || o[k] > b[k + 3]) a = 1e9; continue; } let p = (b[k] - o[k]) / d[k], q = (b[k + 3] - o[k]) / d[k]; if (p > q) [p, q] = [q, p]; if (p > a) a = p; if (q < e) e = q; }
      if (a <= e && a < t) t = a;
    }
    return t;
  }
  sees(a, b) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); return this.ray(a, d.map((v) => v / l), l) >= l - 0.02; }

  // Half-metre grid of places a body of this size fits
  grid(r, h) {
    const G = { x: -22, z: -40, w: 92, h: 82, s: 0.5, g: new Uint8Array(92 * 82) };
    for (let j = 0; j < G.h; j++) for (let i = 0; i < G.w; i++) {
      const x = G.x + (i + 0.5) * G.s, z = G.z + (j + 0.5) * G.s;
      for (const s of this.solids) { if (!s.on) continue; const b = s.b; if (b[1] >= h || b[4] <= 0.06) continue; if (x + r > b[0] && x - r < b[3] && z + r > b[2] && z - r < b[5]) { G.g[j * G.w + i] = 1; break; } }
      if (z > 0) G.g[j * G.w + i] = 1;
    }
    return G;
  }
  refresh() { this.nav = this.grid(0.42, 1.7); }

  path(a, b, G = this.nav) {
    const near = (p) => { const i0 = Math.floor((p.x - G.x) / G.s), j0 = Math.floor((p.z - G.z) / G.s); let best = -1, bd = 1e9; for (let q = -3; q <= 3; q++) for (let w = -3; w <= 3; w++) { const i = i0 + w, j = j0 + q; if (i < 0 || j < 0 || i >= G.w || j >= G.h || G.g[j * G.w + i]) continue; const d = Math.hypot(G.x + (i + 0.5) * G.s - p.x, G.z + (j + 0.5) * G.s - p.z); if (d < bd) { bd = d; best = j * G.w + i; } } return best; };
    const s = near(a), e = near(b); if (s < 0 || e < 0) return null;
    const n = G.w * G.h, cost = new Float32Array(n).fill(1e9), from = new Int32Array(n).fill(-1), done = new Uint8Array(n), ex = e % G.w, ey = (e / G.w) | 0;
    const heap = [[0, s]]; cost[s] = 0;
    const up = (v) => { heap.push(v); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pull = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return t; };
    while (heap.length) {
      const c = pull()[1]; if (done[c]) continue; done[c] = 1; if (c === e) break; const x = c % G.w, y = (c / G.w) | 0;
      for (let q = -1; q <= 1; q++) for (let w = -1; w <= 1; w++) {
        if (!q && !w) continue; const X = x + w, Y = y + q; if (X < 0 || Y < 0 || X >= G.w || Y >= G.h) continue; const k = Y * G.w + X; if (G.g[k] || (q && w && (G.g[y * G.w + X] || G.g[Y * G.w + x]))) continue;
        const v = cost[c] + (q && w ? 1.414 : 1); if (v < cost[k]) { cost[k] = v; from[k] = c; up([v + Math.hypot(X - ex, Y - ey), k]); }
      }
    }
    if (from[e] < 0 && s !== e) return null;
    const out = []; for (let c = e; c >= 0; c = from[c]) { out.push({ x: G.x + ((c % G.w) + 0.5) * G.s, z: G.z + (((c / G.w) | 0) + 0.5) * G.s }); if (c === s) break; }
    out.reverse(); out.len = cost[e] * G.s; return out;
  }
}
