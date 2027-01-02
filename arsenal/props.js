// Things that stand in the rooms. Each function draws into a kit at its current place.
import { K, Kit } from './kit.js';
import { sheet } from './textures-map.js';
const { PI, sin, cos } = Math;

const CARTON = [0x93714a, 0x7f603d, 0xa07f55, 0x6f573c, 0x86683f];
const STEEL = 0x39464d, ORANGE = 0xcf6526, WOOD = 0x7a6547;

export function pallet(k, x, y, z, w = 1.15, d = 0.95, ry = 0) {
  k.push(x, y, z, ry).paint(WOOD, K.wood, 0.85);
  for (let i = 0; i < 6; i++) k.box(-w / 2 + 0.06 + (i * (w - 0.12)) / 5, 0.1, 0, 0.11, 0.025, d);
  for (const i of [-1, 0, 1]) { k.box(0, 0.075, (i * (d - 0.1)) / 2, w, 0.022, 0.09); for (const j of [-1, 0, 1]) k.box((j * (w - 0.12)) / 2, 0, (i * (d - 0.1)) / 2, 0.11, 0.075, 0.09); }
  return k.pop();
}
// A pile of cartons filling about w by h by d. Returns its height.
export function cartons(k, c, r, x, y, z, w, h, d) {
  const nx = Math.max(1, Math.round(w / r.in(0.42, 0.62))), nz = Math.max(1, Math.round(d / 0.5)), ny = Math.max(1, Math.round(h / r.in(0.3, 0.44)));
  const bw = w / nx, bd = d / nz, bh = h / ny, tone = r.pick(CARTON); let top = 0;
  for (let j = 0; j < ny; j++) for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) {
    if (j === ny - 1 && r() < 0.3) continue;
    const t = r() < 0.75 ? tone : r.pick(CARTON), px = x - w / 2 + bw * (a + 0.5) + r.in(-0.012, 0.012), pz = z - d / 2 + bd * (b + 0.5) + r.in(-0.02, 0.02), ry = r.in(-0.035, 0.035);
    k.paint(t, K.card, 0.88).box(px, y + j * bh, pz, bw * 0.975, bh * 0.985, bd * 0.975, ry); top = Math.max(top, (j + 1) * bh);
    for (const s of [1, -1]) if (r() < 0.34) c.paint(0xffffff, K.decal, 0.7).sign(px + r.in(-0.06, 0.06), y + j * bh + bh * r.in(0.4, 0.62), pz + s * (bd * 0.4875 + 0.006), 0.17, 0.13, sheet(r.pick(['label', 'label2', 'up'])), s > 0 ? 0 : PI);
  }
  return top;
}
export function crate(k, x, y, z, w, h, d, ry = 0) {
  k.push(x, y, z, ry).paint(0x6f5a3e, K.wood, 0.85).box(0, 0.01, 0, w - 0.04, h - 0.02, d - 0.04).paint(0x85704f, K.wood, 0.8);
  for (const s of [-1, 1]) {
    for (const q of [0, h - 0.09]) { k.box(0, q, (s * (d - 0.02)) / 2, w, 0.09, 0.025); k.box((s * (w - 0.02)) / 2, q, 0, 0.025, 0.09, d); }
    for (const t of [-1, 1]) { k.box((t * (w - 0.09)) / 2, 0, (s * (d - 0.01)) / 2, 0.09, h, 0.03); k.box((s * (w - 0.01)) / 2, 0, (t * (d - 0.09)) / 2, 0.03, h, 0.09); }
    k.bar([-w / 2 + 0.06, 0.08, (s * (d - 0.02)) / 2], [w / 2 - 0.06, h - 0.08, (s * (d - 0.02)) / 2], 0.022);
  }
  return k.pop();
}
export function drum(k, x, y, z, col = 0x6d1f18, r = 0.29, h = 0.88) {
  k.paint(col, K.paint, 0.45, 0.35).lathe(x, y, z, [[r - 0.01, 0], [r + 0.008, 0.015], [r, 0.04], [r, h * 0.32], [r + 0.014, h * 0.335], [r, h * 0.35], [r, h * 0.65], [r + 0.014, h * 0.665], [r, h * 0.68], [r, h - 0.04], [r + 0.01, h - 0.02], [r + 0.004, h], [r - 0.02, h], [r - 0.025, h - 0.02]], 18).disc(x, y + h - 0.02, z, r - 0.025, 18);
  return k.cyl(x + r * 0.55, y + h - 0.02, z, 0.035, 0.015, 8);
}
export function tote(k, x, y, z, col, w = 0.58, h = 0.32, d = 0.4) {
  k.paint(col, K.wrap, 0.5).cbox(x, y, z, w - 0.05, h - 0.03, d - 0.05, 0.02).cbox(x, y + h - 0.05, z, w, 0.05, d, 0.012);
  return k.box(x, y + h * 0.35, z, w - 0.03, 0.025, d - 0.03);
}
export function ibc(k, x, y, z, ry = 0) {
  k.push(x, y, z, ry); pallet(k, 0, 0, 0, 1.2, 1.02);
  k.paint(0xa7aca4, K.wrap, 0.28).cbox(0, 0.14, 0, 1.08, 0.92, 0.92, 0.07).cyl(0.1, 1.05, 0.05, 0.11, 0.05, 14);
  k.paint(0x8b9296, K.paint, 0.35, 0.8);
  for (let i = 0; i <= 5; i++) for (const s of [-1, 1]) { k.box(-0.56 + i * 0.224, 0.14, s * 0.48, 0.02, 0.96, 0.02); if (i < 5) k.box(s * 0.56, 0.14, -0.4 + i * 0.2, 0.02, 0.96, 0.02); }
  for (let j = 0; j < 5; j++) for (const s of [-1, 1]) { k.box(0, 0.16 + j * 0.23, s * 0.495, 1.14, 0.022, 0.022); k.box(s * 0.575, 0.16 + j * 0.23, 0, 0.022, 0.022, 0.99); }
  return k.pop();
}
export function wrapped(k, r, x, y, z, w, h, d) { k.paint(r.pick([0x6a6f70, 0x505a5e, 0x7d7868]), K.wrap, 0.34).cbox(x, y, z, w, h, d, 0.05, r.in(-0.03, 0.03)); return h; }

// A pallet rack. Runs along local x, centred; gap lists the bays that are open at the bottom.
export function rack(L, o) {
  const { W, C, r } = L, { x, z, len, ry = 0, bays, depth = 1.05, levels = [0.15, 1.35, 2.72, 4.05], gap = [], top = 0.95, fill = 0.82, tag } = o;
  const bw = len / bays, H = levels[levels.length - 1] + 0.35, y90 = Math.abs(sin(ry)) > 0.5;
  const world = (lx, lz) => (y90 ? [x + lz * sin(ry), z - lx * sin(ry)] : [x + lx * cos(ry), z + lz * cos(ry)]);
  const solid = (x0, y0, x1, y1, d = depth, vox = false) => {
    const [ax, az] = world(x0, -d / 2), [bx, bz] = world(x1, d / 2), b = [Math.min(ax, bx), y0, Math.min(az, bz), Math.max(ax, bx), y1, Math.max(az, bz)];
    if (vox) L.vox.push(b); else L.solid(...b);
  };
  W.push(x, 0, z, ry); C.push(x, 0, z, ry);
  for (let i = 0; i <= bays; i++) {
    const px = -len / 2 + i * bw;
    W.paint(STEEL, K.paint, 0.5, 0.45);
    for (const s of [-1, 1]) { W.box(px, 0, s * (depth / 2 - 0.05), 0.085, H, 0.07); W.box(px, 0, s * (depth / 2 - 0.05), 0.15, 0.012, 0.13); }
    for (let y = 0.25, s = 1; y < H - 0.5; y += 0.62, s = -s) { W.bar([px, y, -s * (depth / 2 - 0.06)], [px, y + 0.6, s * (depth / 2 - 0.06)], 0.016); W.box(px, y, 0, 0.03, 0.03, depth - 0.14); }
    if (i === 0 || i === bays) for (const s of [-1, 1]) W.paint(0xc08a18, K.paint, 0.55).cbox(px, 0, s * (depth / 2 - 0.05), 0.17, 0.42, 0.15, 0.03);
  }
  for (let i = 0; i < bays; i++) {
    const cx = -len / 2 + (i + 0.5) * bw, open = gap.includes(i);
    solid(cx - bw / 2, open ? 1.24 : 0, cx + bw / 2, H);
    levels.forEach((y, j) => {
      if (j === 0) { if (open) return; } else {
        W.paint(ORANGE, K.paint, 0.5, 0.25); for (const s of [-1, 1]) W.box(cx, y - 0.12, s * (depth / 2 - 0.03), bw - 0.08, 0.12, 0.05);
      }
      const gy = j ? y + 0.03 : 0;
      if (j) { W.paint(WOOD, K.wood, 0.88); for (let q = 0; q < 5; q++) W.box(cx, y, -depth / 2 + 0.14 + (q * (depth - 0.28)) / 4, bw - 0.1, 0.028, (depth - 0.28) / 4 - 0.03); }
      const room = j < levels.length - 1 ? levels[j + 1] - gy - 0.3 : top;
      // what stands here
      if (r() > fill) return;
      const kind = r();
      for (const s of bw > 1.9 ? [-1, 1] : [0]) {
        const gx = cx + (s * bw) / 4, gw = (bw > 1.9 ? bw / 2 : bw) - 0.2, h = room * r.in(0.55, 1);
        if (r() < 0.1) continue;
        pallet(W, gx, gy, 0, gw, depth - 0.14); const y0 = gy + 0.128; let t = 0.4;
        if (kind < 0.62) t = cartons(W, C, r, gx, y0, 0, gw * r.in(0.84, 0.97), h, depth - r.in(0.16, 0.3));
        else if (kind < 0.76) t = wrapped(W, r, gx, y0, 0, gw * 0.94, h, depth - 0.2);
        else if (kind < 0.86) { crate(W, gx, y0, 0, gw * 0.95, (t = Math.min(h, 0.72)), depth - 0.22); }
        else if (kind < 0.94) { const c = r.pick([0x6d1f18, 0x27424f, 0x54452f]); for (const q of [-1, 1]) drum(W, gx + (q * gw) / 4, y0, r.in(-0.08, 0.08), c, 0.235, (t = Math.min(0.84, room))); }
        else { const c = r.pick([0x3f5560, 0x7c2b22, 0x59604d]); for (let q = 0; q < 2; q++) for (let g = 0; g < 3; g++) tote(W, gx - gw / 4 + (q * gw) / 2, y0 + g * 0.3, r.in(-0.03, 0.03), c, gw / 2 - 0.02, 0.31, depth - 0.3); t = 0.95; }
        solid(gx - gw / 2, gy, gx + gw / 2, y0 + t, depth - 0.15, true);
      }
    });
    if (open) { C.paint(0xffffff, K.decal, 0.6); for (const s of [-1, 1]) C.sign(cx, 1.295, s * (depth / 2 + 0.004), 0.62, 0.11, sheet('hazard'), s > 0 ? 0 : PI).sign(cx, 1.48, s * (depth / 2 + 0.03), 0.5, 0.25, sheet('low'), s > 0 ? 0 : PI); }
  }
  if (tag) { C.paint(0xffffff, K.decal, 0.6); for (const s of [-1, 1]) C.sign(s * (len / 2 + 0.05), 1.9, 0, 0.42, 0.42, sheet(tag), (s * PI) / 2); }
  W.pop(); C.pop();
}

export function forklift(k, x, z, ry) {
  k.push(x, 0, z, ry).paint(0xb07d12, K.paint, 0.5, 0.2);
  k.cbox(0, 0.28, -0.15, 1.05, 0.5, 1.5, 0.05).cbox(0, 0.3, -0.98, 1.08, 0.78, 0.5, 0.12).cbox(0, 0.78, -0.62, 0.86, 0.22, 0.6, 0.06);
  k.paint(0x15161a, K.rubber, 0.85).cbox(0, 1.0, -0.5, 0.5, 0.1, 0.48, 0.04).cbox(0, 1.06, -0.76, 0.5, 0.5, 0.12, 0.04).cbox(0, 0.78, 0.38, 0.9, 0.34, 0.14, 0.03);
  for (const s of [-1, 1]) {
    k.paint(0x121316, K.rubber, 0.9).push(s * 0.5, 0.29, 0.36, 0, 0, PI / 2).cyl(0, -0.11, 0, 0.29, 0.22, 20).pop().push(s * 0.48, 0.24, -0.82, 0, 0, PI / 2).cyl(0, -0.09, 0, 0.24, 0.18, 18).pop();
    k.paint(0xb8b2a0, K.paint, 0.5, 0.4).push(s * 0.615, 0.29, 0.36, 0, 0, PI / 2).cyl(0, -0.01, 0, 0.13, 0.02, 12).pop();
    k.paint(0x1c1e22, K.paint, 0.5, 0.5).bar([s * 0.46, 0.8, 0.42], [s * 0.43, 2.1, 0.2], 0.03).bar([s * 0.46, 1.05, -0.86], [s * 0.43, 2.1, -0.62], 0.03).bar([s * 0.43, 2.1, 0.22], [s * 0.43, 2.1, -0.64], 0.03);
    k.box(s * 0.33, 0.08, 0.68, 0.1, 2.15, 0.12).box(s * 0.25, 0.06, 1.28, 0.12, 0.045, 1.05).box(s * 0.25, 0.06, 0.79, 0.12, 0.6, 0.05);
    k.paint(0xffffff, K.glow, 0.3, 0, 22).push(s * 0.36, 1.95, 0.32, 0, PI / 2).cyl(0, 0, 0, 0.055, 0.03, 10).pop();
  }
  k.paint(0x1c1e22, K.paint, 0.5, 0.5); for (let i = 0; i < 5; i++) k.box(0, 2.09, -0.58 + i * 0.19, 0.86, 0.03, 0.04);
  k.box(0, 0.45, 0.76, 0.86, 0.07, 0.05).box(0, 0.62, 0.76, 0.86, 0.07, 0.05).box(0, 2.16, 0.68, 0.76, 0.08, 0.12).bar([0, 0.95, 0.3], [0, 1.28, 0.08], 0.02);
  k.push(0, 1.28, 0.08, 0, 0.6).lathe(0, 0, 0, [[0.16, -0.012], [0.175, 0], [0.16, 0.012], [0.145, 0], [0.16, -0.012]], 18).pop();
  return k.pop();
}
// Ceiling lamp: a strip in a shade, hung on two chains. emit is its power group.
export function strip(k, x, y, z, H, emit, along = 'x', len = 1.3) {
  k.push(x, y, z, along === 'x' ? 0 : PI / 2).paint(0x4b5354, K.paint, 0.6, 0.4);
  k.quad([-len / 2, 0, 0.14], [len / 2, 0, 0.14], [len / 2, 0.09, 0.04], [-len / 2, 0.09, 0.04]).quad([len / 2, 0, -0.14], [-len / 2, 0, -0.14], [-len / 2, 0.09, -0.04], [len / 2, 0.09, -0.04]);
  k.box(0, 0.05, 0, len, 0.05, 0.1); for (const s of [-1, 1]) { k.box(s * len / 2, 0, 0, 0.012, 0.09, 0.26); k.bar([s * len * 0.38, 0.1, 0], [s * len * 0.38, H - y, 0], 0.006); }
  k.paint(0xffffff, K.glow, 0.3, 0, emit); for (const s of [-1, 1]) k.box(0, 0.01, s * 0.05, len - 0.08, 0.035, 0.035);
  return k.pop();
}
export function column(L, x, z, H) {
  const k = L.W; k.paint(0x3a3f40, K.paint, 0.6, 0.4).box(x, 0, z, 0.3, H, 0.03).box(x, 0, z - 0.13, 0.3, H, 0.03).box(x, 0, z + 0.13, 0.3, H, 0.03).box(x, 0, z, 0.06, H, 0.26).box(x, 0, z, 0.46, 0.03, 0.46);
  L.C.paint(0xffffff, K.decal, 0.6); for (const s of [-1, 1]) L.C.sign(x, 1.3, z + s * 0.15, 2.2, 0.28, sheet('hazard'), s > 0 ? 0 : PI, 0, PI / 2);
  L.solid(x - 0.16, 0, z - 0.16, x + 0.16, H, z + 0.16); L.vox.push([x - 0.2, 0, z - 0.2, x + 0.2, H, z + 0.2]);
}
// Roof truss running along x or z
export function truss(k, x0, z0, x1, z1, y, h = 0.7) {
  k.paint(0x32383a, K.paint, 0.65, 0.4); const l = Math.hypot(x1 - x0, z1 - z0), n = Math.round(l / 1.1), P = (i, up) => [x0 + ((x1 - x0) * i) / n, up ? y + h : y, z0 + ((z1 - z0) * i) / n];
  k.bar(P(0, 0), P(n, 0), 0.05).bar(P(0, 1), P(n, 1), 0.05); for (let i = 0; i < n; i++) k.bar(P(i, i % 2), P(i + 1, (i + 1) % 2), 0.025);
}
export function conveyor(L, x0, x1, z, w = 0.85, y = 0.72) {
  const k = L.W; k.paint(0x3c4b55, K.paint, 0.5, 0.4); for (const s of [-1, 1]) k.ab(x0, y - 0.1, z + (s * w) / 2 - 0.03, x1, y + 0.05, z + (s * w) / 2 + 0.03);
  for (let x = x0 + 0.3; x < x1; x += 1.55) for (const s of [-1, 1]) { k.box(x, 0, z + (s * w) / 2, 0.07, y - 0.1, 0.07); k.box(x, 0.24, z, 0.04, 0.04, w); }
  k.paint(0x9aa0a0, K.paint, 0.3, 0.85); for (let x = x0 + 0.08; x < x1; x += 0.15) k.push(x, y, z, 0, PI / 2).cyl(0, -w / 2 + 0.03, 0, 0.032, w - 0.06, 7).pop();
  L.solid(x0, 0, z - w / 2 - 0.05, x1, y + 0.25, z + w / 2 + 0.05);
}
export function breakerBox(L, x, z, n) { // on a north wall, facing +z
  const { W, C } = L; W.paint(0x59605c, K.paint, 0.5, 0.45).cbox(x, 0.98, z + 0.11, 0.74, 1.06, 0.2, 0.02).paint(0x2b2f31, K.paint, 0.6, 0.4).cbox(x, 1.12, z + 0.205, 0.5, 0.72, 0.05, 0.015);
  W.paint(0x7a7d78, K.paint, 0.35, 0.8).box(x - 0.1, 1.46, z + 0.22, 0.05, 0.08, 0.08).box(x + 0.1, 1.46, z + 0.22, 0.05, 0.08, 0.08);
  for (const s of [-0.22, 0, 0.22]) W.paint(0x4a4f50, K.paint, 0.5, 0.6).bar([x + s, 2.02, z + 0.09], [x + s, 5.2, z + 0.09], 0.028, 7);
  W.paint(0xffffff, K.glow, 0.3, 0, 3 + n).cbox(x - 0.13, 1.885, z + 0.215, 0.14, 0.06, 0.03, 0.01).paint(0xffffff, K.glow, 0.3, 0, 6 + n).cbox(x + 0.13, 1.885, z + 0.215, 0.14, 0.06, 0.03, 0.01);
  C.paint(0xffffff, K.decal, 0.6).sign(x - 0.56, 1.5, z + 0.012, 0.3, 0.3, sheet('b' + n)).sign(x + 0.55, 1.5, z + 0.012, 0.27, 0.27, sheet('volt')).sign(x, 0.9, z + 0.22, 0.74, 0.09, sheet('hazard'));
}
export function leverKit() { // pivots at the origin, arm pointing +y
  const k = new Kit(); k.paint(0x8b8e88, K.paint, 0.3, 0.85); for (const s of [-1, 1]) k.box(s * 0.065, -0.02, 0, 0.028, 0.34, 0.035);
  return k.paint(0xa8261c, K.paint, 0.45, 0.1).push(0, 0.33, 0, 0, 0, PI / 2).cyl(0, -0.12, 0, 0.028, 0.24, 12).pop();
}
export function wheelKit() { // handwheel in the xy plane, facing +z
  const k = new Kit(), R = 0.21, n = 20; k.paint(0xc9c4b4, K.paint, 0.4, 0.3);
  for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, b = ((i + 1) / n) * 2 * PI; k.bar([cos(a) * R, sin(a) * R, 0.1], [cos(b) * R, sin(b) * R, 0.1], 0.017, 6); }
  for (let i = 0; i < 3; i++) { const a = (i / 3) * 2 * PI + 0.5; k.bar([0, 0, 0.08], [cos(a) * R, sin(a) * R, 0.1], 0.013, 5); }
  k.paint(0x3a3f40, K.paint, 0.5, 0.6).push(0, 0, 0, 0, PI / 2).cyl(0, 0, 0, 0.045, 0.1, 10).pop();
  return k.paint(0xa8261c, K.paint, 0.45).push(cos(0.5) * R, sin(0.5) * R, 0.1, 0, PI / 2).cyl(0, 0, 0, 0.02, 0.1, 8).pop();
}
