// Bounced light. Light is traced in through the skylights and the exit, then spread through the open
// air of the building until it settles. The result is a small 3D picture that walls and haze both read.
import { SKY, DOOR, EXIT, FAN } from './level.js';
const S = 0.5;
export const HALL = { min: [-22, 0, -40], n: [92, 16, 82], s: S }, OUT = { min: [-32, -5, -28], n: [128, 34, 112], s: S };
let BOX = HALL, NX, NY, NZ, N; const use = (b) => { BOX = b; [NX, NY, NZ] = b.n; N = NX * NY * NZ; }; use(HALL); const at = (x, y, z) => x + NX * (y + NY * z);
const norm = (v) => { const l = Math.hypot(...v); return v.map((a) => a / l); };

export function solid(L) {
  const g = new Uint8Array(N).fill(0), lo = BOX.min;
  for (const b of L.vox) {
    const r = [0, 1, 2].map((k) => [Math.max(0, Math.ceil((b[k] - lo[k]) / S - 0.5 - 1e-6)), Math.min(BOX.n[k] - 1, Math.floor((b[k + 3] - lo[k]) / S - 0.5 - 1e-6))]);
    for (let z = r[2][0]; z <= r[2][1]; z++) for (let y = r[1][0]; y <= r[1][1]; y++) for (let x = r[0][0]; x <= r[0][1]; x++) g[at(x, y, z)] = 1;
  }
  return g;
}
const cell = (x, y, z) => { const a = Math.floor((x - BOX.min[0]) / S), b = Math.floor((y - BOX.min[1]) / S), c = Math.floor((z - BOX.min[2]) / S); return a < 0 || b < 0 || c < 0 || a >= NX || b >= NY || c >= NZ ? -1 : at(a, b, c); };

function trace(g, out, p, d, e) {
  let last = -1, [x, y, z] = p;
  for (let i = 0; i < 400; i++) { x += d[0] * 0.12; y += d[1] * 0.12; z += d[2] * 0.12; const c = y < 0 ? -2 : cell(x, y, z); if (c < 0 || g[c]) break; last = c; out[c] += e * 0.004; }
  if (last >= 0) out[last] += e;
}
function spread(g, src, sweeps) {
  const E = new Float32Array(N), a = 0.9965 / 6, r = 0.52 / 6, step = [1, NX, NX * NY];
  for (let s = 0; s < sweeps; s++) {
    const back = s & 1;
    for (let q = 0; q < N; q++) {
      const i = back ? N - 1 - q : q; if (g[i]) continue;
      const x = i % NX, y = ((i / NX) | 0) % NY, z = (i / (NX * NY)) | 0; let t = 0, k = 0;
      if (x > 0 && !g[i - 1]) t += E[i - 1]; else k++; if (x < NX - 1 && !g[i + 1]) t += E[i + 1]; else k++;
      if (y > 0 && !g[i - step[1]]) t += E[i - step[1]]; else k++; if (y < NY - 1 && !g[i + step[1]]) t += E[i + step[1]]; else k++;
      if (z > 0 && !g[i - step[2]]) t += E[i - step[2]]; else k++; if (z < NZ - 1 && !g[i + step[2]]) t += E[i + step[2]]; else k++;
      E[i] = (src[i] + a * t) / (1 - r * k);
    }
  }
  return E;
}
// Channels: sky, exit, then one per power group
export function solveLight(L) {
  use(HALL); const g = solid(L), sky = new Float32Array(N), exit = new Float32Array(N), lamps = [0, 1, 2, 3].map(() => new Float32Array(N)), d = norm(SKY), e = norm(DOOR), q = 0.16;
  // the air outside the walls counts as solid, or light would creep round the building
  const open = new Uint8Array(N), stack = []; for (const s of [[0, 1, -5], [2, 1, -20], [-16, 1, -24], [-3.5, 1, -28.5], [20, 1, -37.7]]) { const c = cell(...s); open[c] = 1; stack.push(c); }
  while (stack.length) { const c = stack.pop(), x = c % NX, y = ((c / NX) | 0) % NY, z = (c / (NX * NY)) | 0; for (const [a, b, f] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const X = x + a, Y = y + b, Z = z + f; if (X < 0 || Y < 0 || Z < 0 || X >= NX || Y >= NY || Z >= NZ) continue; if (BOX.min[2] + (Z + 0.5) * S > 0.5 || BOX.min[1] + (Y + 0.5) * S > 7) continue; const n = at(X, Y, Z); if (!open[n] && !g[n]) { open[n] = 1; stack.push(n); } } }
  for (const s of L.slots) for (let x = s.x0 + q / 2; x < s.x1; x += q) for (let z = s.z0 + q / 2; z < s.z1; z += q) { const fan = Math.hypot(x - FAN.x, z - FAN.z), inFan = s.x1 - s.x0 > 2; if (inFan && fan > FAN.r) continue; trace(g, sky, [x, s.y - 0.05, z], d, q * q * (inFan ? 0.5 : 1)); }
  for (let i = 0; i < N; i++) if (!open[i]) g[i] = 1;
  for (let x = EXIT.x0 + 0.1; x < EXIT.x1; x += 0.2) for (let y = 0.1; y < EXIT.top; y += 0.2) trace(g, exit, [x, y, -0.1], e, 0.04);
  for (let x = EXIT.x0 + 0.1; x < EXIT.x1; x += 0.2) for (let y = 0.1; y < EXIT.top; y += 0.2) { const c = cell(x, y, -0.2); if (c >= 0) exit[c] += 0.02; }
  for (const l of L.lamps) { const c = cell(l.x, l.y, l.z); if (c >= 0 && !g[c]) lamps[l.g][c] += 1; }
  return { sky: spread(g, sky, 44), exit: spread(g, exit, 44), lamps: lamps.map((l) => spread(g, l, 30)), g, box: HALL };
}
// Read the settled light at a point, for the hands and the exposure
export const onBox = (b) => use(b);
export function sample(E, x, y, z) { const c = cell(x, y, z); return c < 0 ? 0 : E[c]; }

// Out of doors. sky: how much open sky a place sees, plus what comes off lit walls. exit: sunlight thrown back by what it
// hits. lamps: warm ones, then cold ones.
export function solveOpen(L, sun) {
  use(OUT); const g = solid(L), see = new Float32Array(N), bounce = new Float32Array(N), D = [[0, 0, 1.4]], R = NX * NY; for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; D.push([Math.cos(a) * 0.75, Math.sin(a) * 0.75, 1]); } for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + 0.3; D.push([Math.cos(a) * 2, Math.sin(a) * 2, 0.55]); }
  // walk down through the air layer by layer, carrying how much of the sky in one direction is still in view
  const down = (dx, dz, f) => { let a = new Float32Array(NX * NZ).fill(1), b = new Float32Array(NX * NZ); const ix = Math.floor(dx), iz = Math.floor(dz), fx = dx - ix, fz = dz - iz, get = (x, z) => (x < 0 || z < 0 || x >= NX || z >= NZ ? 1 : a[z * NX + x]); for (let y = NY - 1; y >= 0; y--) { for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) { const c = at(x, y, z), X = x + ix, Z = z + iz, v = (get(X, Z) * (1 - fx) + get(X + 1, Z) * fx) * (1 - fz) + (get(X, Z + 1) * (1 - fx) + get(X + 1, Z + 1) * fx) * fz; b[z * NX + x] = g[c] ? 0 : v; f(c, v, g[c]); } [a, b] = [b, a]; } };
  let W = 0; for (const [x, z, w] of D) W += w; for (const [dx, dz, w] of D) { const k = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 1.2)); void k; down(dx, dz, (c, v, s) => { if (!s) see[c] += (v * w) / W; }); }
  const d = norm(sun), hit = new Float32Array(N); down(-d[0] / -d[1], -d[2] / -d[1], (c, v, s) => { if (s && v > 0.02) hit[c] = v; }); const step = [1, NX, R]; for (let z = 1; z < NZ - 1; z++) for (let y = 1; y < NY - 1; y++) for (let x = 1; x < NX - 1; x++) { const c = at(x, y, z), h = hit[c]; if (!h) continue; for (let k = 0; k < 3; k++) { const n = d[k] > 0 ? c - step[k] : c + step[k]; if (!g[n]) bounce[n] += h * Math.abs(d[k]) * 0.20; } }
  const src = new Float32Array(N); for (let i = 0; i < N; i++) if (!g[i]) src[i] = see[i] * 0.022; const lamps = [new Float32Array(N), new Float32Array(N)]; for (const l of L.lamps) { const c = cell(l.x, l.y, l.z); if (c >= 0 && !g[c]) lamps[l.g === 1 ? 1 : 0][c] += (l.k || 1) * (l.g === 2 ? 0.45 : 1); }
  const sky = spread(g, src, 22), ex = spread(g, bounce, 22); for (let i = 0; i < N; i++) sky[i] = see[i] * 0.72 + Math.min(0.5, sky[i]) * 0.42; return { sky, exit: ex, lamps: lamps.map((l) => spread(g, l, 20)), g, box: OUT };
}
