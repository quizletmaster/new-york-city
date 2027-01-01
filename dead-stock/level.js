// The building. x runs west to east, z runs north (minus) to south; the lit exit is in the south wall at z = 0.
//
//   STORE 2 (rolling rows) |  | STORE 3
//   -----------------------+--+  (long racks,
//   STORE 1 (racks) | HALL    |   drums)
//   ----------------+----+----+-------
//            LOADING BAY  [lit exit]
import { Kit, K, rng } from './kit.js';
import { sheet } from './textures-map.js';
import * as P from './props.js';
const { PI } = Math;

export const SKY = [0.42, -1, -0.28];    // which way skylight travels
export const DOOR = [-0.27, -0.2, -1];   // which way light from the exit travels
export const EXIT = { x0: 3.5, x1: 9, top: 4.5 };
export const LIFT = [0.55, 1.75, 3.05, 4.5]; // how high the exit door stands after 0, 1, 2 and 3 breakers
export const FAN = { x: -0.5, z: -18, y: 7, r: 1.15 };
export const ROWS = { n: 7, x0: -9, pitch: 1.45, w: 1.4, gap: 1.7, z0: -37, z1: -30.2, start: 6, open: 3, h: 2.95 };
export const rowX = (i, g) => ROWS.x0 + i * ROWS.pitch + (i >= g ? ROWS.gap : 0);
export const ROOMS = [
  { id: 'bay', x0: -12, x1: 14, z0: -12.5, z1: 0, H: 7 }, { id: 'hall', x0: -4, x1: 8, z0: -27, z1: -13, H: 7 },
  { id: 'store1', x0: -21, x1: -4.5, z0: -27, z1: -13, H: 5.5 }, { id: 'store2', x0: -10, x1: 4, z0: -39, z1: -27.5, H: 6 }, { id: 'store3', x0: 8.5, x1: 23, z0: -39, z1: -13, H: 7 },
];
export const BREAKERS = [{ x: -18, z: -27 }, { x: -3.8, z: -39 }, { x: 20.1, z: -39 }];
export const STARTS = [{ x: 5.4, z: -4.9, yaw: PI }, { x: -18, z: -25.5, yaw: PI }, { x: -3.8, z: -37.9, yaw: PI }, { x: 20.1, z: -37.6, yaw: PI }];
export const DOCKS = [{ x: 6.9, z: -14.4, h: -PI / 2 }, { x: 10.3, z: -37.4, h: 0 }];
// Patrol loops for each robot, by number of breakers on
export const BEATS = [
  [null, [[5.5, -16.5], [5.6, -24.8], [-2.4, -24.6], [-2.6, -16], [-9, -15.9], [-17, -15.9], [-9, -15.9], [-2.6, -16], [2.2, -15]],
    [[5.2, -17], [6, -24.5], [-1.2, -25.2], [-1.2, -28.8], [-6.5, -28.8], [-1.2, -28.8], [-1.2, -25.2], [-2.8, -17.5], [2.2, -15.2]],
    [[2.5, -15], [2.4, -9.5], [-0.6, -5], [3, -8.4], [2.5, -15], [2.5, -18]]],
  [null, null, [[10.5, -36.5], [10.5, -19.6], [15.5, -19.6], [15.5, -29], [20.1, -29], [20.1, -36.6], [15.5, -38], [10.5, -38]],
    [[15.5, -29], [10.5, -29.5], [10.5, -19.6], [15.5, -19.6], [20.1, -21.8], [20.1, -29]]],
];

const SLOTS = [ // skylight holes: x0, x1, z0, z1
  ['bay', -9.1, -8.75, -9.5, -3.2], ['bay', -4.7, -4.25, -9.9, -9.4], ['bay', -4.7, -4.25, -5.6, -5.1], ['bay', 7.7, 8.05, -7.2, -3.6], ['bay', 0.5, 1.6, -11.75, -11.4], ['bay', -0.6, -0.3, -6.6, -3.4],
  ['hall', FAN.x - 1.25, FAN.x + 1.25, FAN.z - 1.25, FAN.z + 1.25], ['hall', -3.85, -3.45, -26.1, -24.5], ['hall', 5.5, 5.9, -23.7, -21.6], ['hall', 3.9, 4.25, -17.4, -14.2],
  ['store1', -15.5, -14.5, -16.05, -15.65], ['store1', -9.2, -8.8, -15.7, -14], ['store1', -18.9, -18.5, -19.9, -18.7], ['store1', -11.6, -11.2, -20.3, -18.6], ['store1', -20.2, -19.35, -26.3, -25.2], ['store1', -12.4, -12, -24.6, -22.6], ['store1', -20.4, -20.1, -15.4, -13.8],
  ['store2', -6.1, -5.35, -38.2, -36.9], ['store2', -5.45, -5.05, -35.4, -32.2], ['store2', -1.9, -1.55, -34.6, -31.4], ['store2', -3.5, -3.1, -28.5, -27.9], ['store2', -8.9, -8.5, -29, -28.2], ['store2', 0.6, 0.95, -36.4, -35.2],
  ['store3', 17.35, 18.25, -38, -36.9], ['store3', 9.1, 9.5, -36.6, -32.8], ['store3', 12.9, 13.3, -31.4, -28.2], ['store3', 17.4, 17.75, -29.6, -26.2], ['store3', 8.9, 9.25, -25, -22.6], ['store3', 13.6, 14, -22.4, -18.6], ['store3', 18.4, 18.8, -18.4, -15], ['store3', 9.2, 9.6, -16.6, -14.4],
];

export function buildLevel() {
  const L = { W: new Kit(), C: new Kit(), r: rng(20417), solids: [], vox: [], slots: [], lamps: [], dyn: {} };
  const { W, C, r } = L;
  L.solid = (x0, y0, z0, x1, y1, z1, see = false) => { const s = { b: [x0, y0, z0, x1, y1, z1], on: true, see }; L.solids.push(s); return s; };
  const block = (b) => { L.solid(...b); L.vox.push(b); };

  // ---- shell -------------------------------------------------------------------------------
  const wall = (axis, t0, t1, u0, u1, H, holes = [], sheetCol = 0x4d5552) => {
    const out = [], low = 1.2;
    W.paint(0x6e6b64, K.wall, 0.9).slab(axis, t0, t1, u0, u1, 0, low, holes, out);
    W.paint(sheetCol, K.corr, 0.55, 0.35).slab(axis, t0 + 0.04, t1 - 0.04, u0, u1, low, H, holes, out);
    for (const b of out) { const q = b.slice(); if (axis === 'x') { q[0] = t0; q[3] = t1; } else { q[2] = t0; q[5] = t1; } block(q); }
  };
  const slits = [[-7.5, -7.18, 0.3, 4.6], [11.4, 11.72, 0.3, 4.6]];
  wall('z', 0, 0.5, -12.5, 14.5, 7, [[EXIT.x0, EXIT.x1, 0, EXIT.top], ...slits], 0x555c55);
  wall('x', -12.5, -12, -12.5, 0, 7); wall('x', 14, 14.5, -12.5, 0, 7);
  wall('z', -13, -12.5, -21.5, 23.5, 7, [[1, 4, 0, 3.5], [10.5, 13, 0, 3]], 0x4a5553);
  wall('x', -21.5, -21, -27, -13, 7, [], 0x53504a);
  wall('x', -4.5, -4, -27, -13, 7, [[-17, -15, 0, 2.5]], 0x4c5350);
  wall('z', -27.5, -27, -21.5, 8.5, 7, [[-2.5, 0, 0, 3]], 0x4a504f);
  wall('x', 8, 8.5, -27, -13, 7, [[-25.5, -23, 0, 3]], 0x4f5450);
  wall('x', -10.5, -10, -39, -27.5, 7, [], 0x4a5352); wall('x', 4, 4.5, -39, -27.5, 7, [], 0x4a5352);
  wall('z', -39.5, -39, -10.5, 4.5, 7, [], 0x4f5654); wall('z', -39.5, -39, 8, 23.5, 7, [], 0x4f5654);
  wall('x', 8, 8.5, -39, -27.5, 7, [], 0x4f5450); wall('x', 23, 23.5, -39, -13, 7, [], 0x4f5450);

  for (const R of ROOMS) {
    const holes = SLOTS.filter((s) => s[0] === R.id).map((s) => s.slice(1)), out = [];
    for (const h of holes) L.slots.push({ x0: h[0], x1: h[1], z0: h[2], z1: h[3], y: R.H });
    W.paint(0x3c423f, K.corr, 0.6, 0.3).slab('y', R.H, R.H + 0.3, R.x0 - 0.5, R.x1 + 0.5, R.z0 - 0.5, R.z1 + 0.5, holes, out);
    for (const b of out) L.vox.push([b[0], R.H, b[2], b[3], R.H + 0.5, b[5]]);
    W.paint(0x6a675f, K.floor, 0.85).ab(R.x0 - 0.5, -0.1, R.z0 - 0.5, R.x1 + 0.5, 0, R.z1 + 0.5);
    for (const h of holes) { // frames round the skylights
      W.paint(0x2c3232, K.paint, 0.6, 0.4); const y = R.H - 0.1; W.ab(h[0] - 0.07, y, h[2] - 0.07, h[0], R.H, h[3] + 0.07).ab(h[1], y, h[2] - 0.07, h[1] + 0.07, R.H, h[3] + 0.07).ab(h[0], y, h[2] - 0.07, h[1], R.H, h[2]).ab(h[0], y, h[3], h[1], R.H, h[3] + 0.07);
      if (h[3] - h[2] > 1.4 && h[1] - h[0] < 1) for (let z = h[2] + 0.85; z < h[3] - 0.3; z += 0.85) W.ab(h[0], R.H + 0.05, z - 0.03, h[1], R.H + 0.12, z + 0.03);
    }
  }
  // door frames: steel jambs that stand proud of the wall and frame what is behind them
  const frame = (axis, t, a, b, h) => {
    W.paint(0x2d3334, K.paint, 0.55, 0.45);
    for (const s of [-1, 1]) {
      const q = (u0, y0, u1, y1) => { const p0 = t + s * 0.25, p1 = t + s * 0.33, lo = Math.min(p0, p1), hi = Math.max(p0, p1); axis === 'z' ? W.ab(u0, y0, lo, u1, y1, hi) : W.ab(lo, y0, u0, hi, y1, u1); };
      q(a - 0.16, 0, a, h + 0.16); q(b, 0, b + 0.16, h + 0.16); q(a, h, b, h + 0.16);
      C.paint(0xffffff, K.decal, 0.6); for (const u of [a - 0.08, b + 0.08]) axis === 'z' ? C.sign(u, 0.68, t + s * 0.335, 1.3, 0.15, sheet('hazard'), s > 0 ? 0 : PI, 0, PI / 2) : C.sign(t + s * 0.335, 0.68, u, 1.3, 0.15, sheet('hazard'), (s * PI) / 2, 0, PI / 2);
    }
  };
  frame('z', -12.75, 1, 4, 3.5); frame('z', -12.75, 10.5, 13, 3); frame('x', -4.25, -17, -15, 2.5); frame('z', -27.25, -2.5, 0, 3); frame('x', 8.25, -25.5, -23, 3); frame('z', 0.25, EXIT.x0, EXIT.x1, EXIT.top);

  // roof steel
  for (const x of [-7.2, -2.2, 2.9, 10.2]) P.truss(W, x, -12.5, x, 0, 6.1);
  for (const z of [-15.2, -22.4, -25.6]) P.truss(W, -4, z, 8, z, 6.1);
  for (const x of [-17.4, -13.1, -7.3]) P.truss(W, x, -27, x, -13, 4.75, 0.55);
  for (const z of [-36.2, -31.6]) P.truss(W, -10, z, 4, z, 5.2, 0.6);
  for (const z of [-34.9, -30.8, -25.8, -21, -16.9]) P.truss(W, 8.5, z, 23, z, 6.1);

  // ---- loading bay --------------------------------------------------------------------------
  P.rack(L, { x: -11.4, z: -6.9, len: 9.2, ry: PI / 2, bays: 4, fill: 0.95 });
  P.rack(L, { x: -2.9, z: -6.6, len: 6.9, ry: PI / 2, bays: 3, fill: 0.97, tag: 'a' });
  P.forklift(W, 11.9, -9.2, -2.5); L.solid(10.9, 0, -10.5, 12.9, 2.1, -7.9); L.vox.push([11.3, 0, -10, 12.5, 1, -8.5]);
  P.ibc(W, 8.3, -7.6, 0.12); L.solid(7.65, 0, -8.2, 8.95, 1.12, -7); L.vox.push([7.8, 0, -8.1, 8.8, 1.1, -7.1]);
  P.ibc(W, 9.7, -7.9, -0.06); L.solid(9.1, 0, -8.5, 10.4, 1.12, -7.3); L.vox.push([9.2, 0, -8.4, 10.3, 1.1, -7.4]);
  for (const [x, z, c] of [[0.35, -2.2, 0x6d1f18], [0.95, -1.75, 0x6d1f18], [0.3, -1.45, 0x2c4450]]) { P.drum(W, x, 0, z, c); L.solid(x - 0.28, 0, z - 0.28, x + 0.28, 0.9, z + 0.28); }
  for (let i = 0; i < 9; i++) P.pallet(W, 12.9 + r.in(-0.04, 0.04), i * 0.128, -1.5 + r.in(-0.04, 0.04), 1.15, 0.95, r.in(-0.05, 0.05)); L.solid(12.3, 0, -2.05, 13.5, 1.16, -1); L.vox.push([12.3, 0, -2, 13.5, 1.1, -1]);
  P.crate(W, -7.2, 0, -10.9, 1.1, 0.95, 1.1, 0.1); P.crate(W, -7.15, 0.95, -10.85, 0.8, 0.7, 0.8, -0.2); P.crate(W, -5.9, 0, -11.4, 0.9, 0.8, 0.9, 0.3); L.solid(-7.8, 0, -11.9, -5.4, 1.6, -10.3); L.vox.push([-7.7, 0, -11.5, -6.6, 1.5, -10.4]);
  P.cartons(W, C, r, -7.6, 0, -1.4, 1.2, 1.1, 1); L.solid(-8.2, 0, -1.9, -7, 1.15, -0.9);
  // ---- hall ---------------------------------------------------------------------------------
  P.conveyor(L, -1.5, 5.4, -20.5); P.cartons(W, C, r, 0.1, 0.76, -20.5, 0.55, 0.36, 0.5); P.tote(W, 1.7, 0.76, -20.5, 0x3f5560); P.cartons(W, C, r, 3.9, 0.76, -20.45, 1, 0.34, 0.5);
  P.column(L, 0.1, -23.6, 7); P.column(L, 5.1, -14.3, 7);
  P.crate(W, 7.2, 0, -19.6, 1.1, 1.05, 1.2); P.crate(W, 7.25, 1.05, -19.55, 0.8, 0.6, 0.8, 0.3); P.crate(W, 7.25, 0, -18.3, 1, 0.85, 1, 0.1); block([6.6, 0, -20.3, 8, 1.55, -17.7]);
  P.drum(W, -3.6, 0, -13.5, 0x27424f); P.drum(W, -3, 0, -13.5, 0x27424f); L.solid(-4, 0, -13.9, -2.7, 0.9, -13);
  P.pallet(W, -3.3, 0, -20.3); P.cartons(W, C, r, -3.3, 0.128, -20.3, 1.05, 1.25, 0.9); block([-4, 0, -20.85, -2.7, 1.4, -19.75]);
  W.paint(0x2c3236, K.paint, 0.5, 0.3).cbox(7.75, 0, -14.4, 0.4, 1.3, 0.9, 0.04).paint(0xffffff, K.glow, 0.3, 0, 23).box(7.54, 1.12, -14.4, 0.02, 0.03, 0.5); L.solid(7.5, 0, -14.9, 8, 1.3, -13.9);
  // ---- store 1: three long rows, a blocked end and two gaps to crawl through ------------------
  P.rack(L, { x: -13.9, z: -13.6, len: 13.2, bays: 6, levels: [0.15, 1.35, 2.72], fill: 0.95 });
  P.rack(L, { x: -11.55, z: -18.25, len: 13.9, bays: 6, levels: [0.15, 1.35, 2.72, 3.95], gap: [2], fill: 1, tag: 'n1' });
  P.rack(L, { x: -14.5, z: -22.1, len: 13, bays: 6, levels: [0.15, 1.35, 2.72, 3.95], gap: [2], fill: 1 });
  P.rack(L, { x: -10, z: -26.4, len: 10, bays: 4, levels: [0.15, 1.35, 2.72, 3.95], fill: 0.95 });
  W.push(-19.8, 0.1, -18.1, 0.08, 0, 0.5); P.crate(W, 0, 0, 0, 1.3, 1.1, 1.2); W.pop(); P.crate(W, -20.4, 0, -18.6, 1.1, 1.3, 1.1, 0.2); P.crate(W, -19.3, 1.05, -18.5, 1, 0.9, 1, 0.5); P.crate(W, -20.3, 1.3, -18.4, 1, 1, 1, -0.2);
  W.paint(0xb8481c, K.paint, 0.5, 0.25).bar([-20.9, 0.3, -17.3], [-18.7, 2.9, -18.3], 0.05).bar([-20.7, 2.6, -17.6], [-18.5, 0.2, -17.2], 0.05).paint(0x39464d, K.paint, 0.5, 0.45).bar([-20.2, 0, -17.1], [-19.6, 3.1, -18.6], 0.045);
  P.cartons(W, C, r, -19.2, 0, -17.5, 0.9, 0.5, 0.6); block([-21, 0, -19.1, -18.4, 3, -17.3]);
  P.cartons(W, C, r, -5.1, 0, -24.6, 0.9, 1.1, 1.4); block([-5.6, 0, -25.4, -4.5, 1.1, -23.9]);
  P.drum(W, -20.6, 0, -24.9, 0x54452f); P.drum(W, -20.6, 0, -24.25, 0x54452f); L.solid(-21, 0, -25.2, -20.3, 0.9, -23.9);
  // ---- store 2: rolling rows; the rows themselves are moving parts -----------------------------
  P.rack(L, { x: -9.5, z: -33.6, len: 6.8, ry: PI / 2, bays: 3, depth: 0.95, levels: [0.1, 1.05, 2, 2.9], fill: 1 });
  P.rack(L, { x: 3.45, z: -33.6, len: 6.8, ry: PI / 2, bays: 3, depth: 1.05, levels: [0.1, 1.05, 2, 2.9], fill: 1 });
  W.paint(0x80827c, K.paint, 0.35, 0.8); for (const z of [-36.2, -33.6, -31]) for (const s of [-0.05, 0.05]) W.ab(-9, 0, z + s - 0.015, 2.85, 0.018, z + s + 0.015);
  const fy = 2.5, fz = -37.15; W.paint(0x4d5657, K.paint, 0.5, 0.5); for (const x of [-9.95, -7.8, -6.2, -4.75, -2.85, -0.9, 1.1, 2.6, 3.95]) W.box(x, 0, fz, 0.06, fy, 0.06);
  for (const [a, b] of [[-10, -4.75], [-2.85, 4]]) { W.ab(a, fy - 0.05, fz - 0.025, b, fy, fz + 0.025).ab(a, 0.05, fz - 0.025, b, 0.1, fz + 0.025); C.paint(0x7d8585, K.mesh, 0.4, 0.8).quad([a, 0.1, fz], [b, 0.1, fz], [b, fy, fz], [a, fy, fz]).quad([b, 0.1, fz - 0.004], [a, 0.1, fz - 0.004], [a, fy, fz - 0.004], [b, fy, fz - 0.004]); L.solid(a, 0, fz - 0.06, b, 6, fz + 0.06, true); }
  C.paint(0xffffff, K.decal, 0.6).sign(1.4, 1.65, -27.512, 1.15, 0.86, sheet('plan'), PI).sign(-4.2, 1.65, -27.512, 1.15, 0.86, sheet('plan'), PI);
  P.crate(W, 3.3, 0, -28.2, 1, 0.9, 1, 0.1); block([2.8, 0, -28.7, 4, 0.9, -27.5]); P.cartons(W, C, r, -9.3, 0, -28.2, 1, 1.2, 1); block([-10, 0, -28.8, -8.8, 1.2, -27.5]);
  // ---- store 3: long rows, low cover, a shortcut back to the bay -------------------------------
  const lv = [0.15, 1.5, 2.95, 4.4];
  for (const [x, a, b, n, t] of [[13.15, -37, -31.2, 3, 'n3'], [13.15, -28, -20.9, 3], [13.15, -18.3, -15.2, 1], [17.75, -36.4, -30.2, 3], [17.75, -27.4, -23, 2], [17.75, -20.4, -14, 3]]) P.rack(L, { x, z: (a + b) / 2, len: b - a, ry: PI / 2, bays: n, levels: lv, fill: 0.95, tag: t });
  P.rack(L, { x: 22.4, z: -23.6, len: 20.4, ry: PI / 2, bays: 9, levels: lv, fill: 0.9 });
  for (const [x, z, c] of [[9, -20.1, 0x6d1f18], [9.55, -20.35, 0x6d1f18], [9.05, -20.75, 0x54452f], [9.6, -21, 0x6d1f18], [20.9, -32.2, 0x27424f], [20.4, -32.4, 0x27424f], [20.85, -32.8, 0x27424f]]) { P.drum(W, x, 0, z, c); L.solid(x - 0.3, 0, z - 0.3, x + 0.3, 0.9, z + 0.3); }
  P.drum(W, 9.3, 0.9, -20.5, 0x54452f); P.ibc(W, 15.9, -25.3, PI / 2); L.solid(15.3, 0, -25.95, 16.5, 1.12, -24.7); L.vox.push([15.3, 0, -25.9, 16.5, 1.1, -24.7]);
  P.crate(W, 9.2, 0, -30.4, 1.1, 1.1, 1.1, 0.06); P.crate(W, 9.1, 0, -31.7, 1, 0.95, 1, -0.1); block([8.5, 0, -32.3, 9.8, 1.1, -29.8]);
  P.crate(W, 19, 0, -24.6, 1.1, 1, 1.1, 0.1); block([18.4, 0, -25.2, 19.6, 1, -24]); P.ibc(W, 14.5, -16.2, 0.1); L.solid(13.9, 0, -16.8, 15.2, 1.12, -15.6);
  P.cartons(W, C, r, 9.1, 0, -14, 1.1, 1.3, 1); block([8.5, 0, -14.6, 9.7, 1.3, -13]);

  // services: pipes, a duct, cable trays
  W.paint(0x555e5c, K.paint, 0.5, 0.6).push(-12, 5.35, -12, 0, 0, -PI / 2).cyl(0, 0, 0, 0.3, 26, 18).pop(); for (let x = -10.5; x < 14; x += 2.2) W.push(x, 5.35, -12, 0, 0, -PI / 2).cyl(0, 0, 0, 0.33, 0.06, 18).pop();
  W.paint(0x6a4a2c, K.paint, 0.6, 0.4).path([[-3.75, 0.1, -14.4], [-3.75, 4.6, -14.4], [-3.75, 4.6, -26.7], [7.6, 4.6, -26.7]], 0.05, 7).path([[-3.75, 0.1, -14.62], [-3.75, 4.85, -14.62], [-3.75, 4.85, -26.7], [7.7, 4.85, -26.7]], 0.035, 6);
  W.path([[22.7, 5.2, -13.2], [22.7, 5.2, -38.7], [8.8, 5.2, -38.7]], 0.06, 7).path([[13.7, 4.9, -0.3], [13.7, 4.9, -12.3]], 0.06, 7).path([[-20.8, 4.5, -13.2], [-20.8, 4.5, -26.8], [-4.8, 4.5, -26.8]], 0.05, 7);
  W.paint(0x40474a, K.paint, 0.5, 0.6).ab(-4, 5.2, -13.4, 8, 5.28, -13.05).ab(8.5, 4.6, -38.9, 23, 4.68, -38.55);

  // ---- lamps: power groups 0 (battery), 1, 2, 3 -------------------------------------------------
  const lamp = (x, y, z, H, g, along) => { P.strip(W, x, y, z, H, g, along); L.lamps.push({ x, y: y - 0.3, z, g }); };
  lamp(-18, 4, -24.6, 5.5, 1, 'x'); lamp(-9.5, 4, -24.3, 5.5, 1); lamp(-12.5, 4, -20.1, 5.5, 1); lamp(-7.5, 4, -15.9, 5.5, 1); lamp(-16.5, 4, -15.9, 5.5, 1); lamp(-1.25, 4.2, -25.3, 7, 1); lamp(0.8, 4.3, -15.2, 7, 1);
  lamp(-3.8, 4.1, -38, 6, 2); lamp(-6, 4.1, -28.9, 6, 2); lamp(0.6, 4.1, -28.9, 6, 2); lamp(5.9, 4.3, -24.2, 7, 2, 'z');
  lamp(20.1, 4.8, -37.4, 7, 3); lamp(20.1, 4.8, -29, 7, 3, 'z'); lamp(10.6, 4.8, -24.2, 7, 3, 'z'); lamp(15.5, 4.8, -19.6, 7, 3); lamp(11.6, 4.4, -14.9, 7, 3); lamp(11.7, 4.8, -10.6, 7, 3); lamp(2.5, 4.8, -9.9, 7, 3);
  for (const [x, y, z, ry] of [[-3.96, 2.95, -16, PI / 2], [2.5, 3.95, -13.02, PI], [-1.25, 3.5, -26.98, 0], [7.98, 3.45, -24.25, -PI / 2], [11.75, 3.45, -13.02, PI], [11.75, 3.45, -12.48, 0]]) {
    W.push(x, y, z, ry).paint(0x2a2f30, K.paint, 0.6, 0.4).cbox(0, 0, 0.05, 0.34, 0.14, 0.1, 0.02).paint(0xffffff, K.glow, 0.3, 0, 10).cbox(0, 0.025, 0.1, 0.28, 0.09, 0.04, 0.015).pop();
    L.lamps.push({ x: x + Math.sin(ry) * 0.5, y: y - 0.3, z: z + Math.cos(ry) * 0.5, g: 0 });
  }
  BREAKERS.forEach((b, i) => P.breakerBox(L, b.x, b.z, i + 1));

  // ---- signs and painted floor --------------------------------------------------------------------
  const D = () => C.paint(0xffffff, K.decal, 0.6), flat = (x, z, w, k, ry = 0) => D().sign(x, 0.012, z, w, w, sheet(k), ry, -PI / 2);
  D().sign(-3.985, 3.35, -16, 1.5, 0.375, sheet('store1'), PI / 2).sign(-1.25, 3.95, -26.985, 1.5, 0.375, sheet('store2')).sign(7.985, 3.9, -24.25, 1.5, 0.375, sheet('store3'), -PI / 2);
  D().sign(11.75, 3.95, -13.02, 1.3, 0.43, sheet('way'), PI).sign(2.5, 4.35, -13.02, 1.3, 0.43, sheet('way'), PI);
  D().sign(6.25, 5.75, -0.012, 4.4, 1.1, sheet('firm'), PI).sign(-11.95, 4.9, -8, 4.4, 1.1, sheet('firm'), PI / 2).sign(7.3, 2.1, -12.488, 3, 0.75, sheet('keep')).sign(22.95, 5.4, -37.3, 2.6, 0.65, sheet('firm'), -PI / 2);
  const line = (x0, z0, x1, z1, w = 0.11) => { C.paint(0xc79a22, K.line, 0.75); const y = 0.008; if (Math.abs(x1 - x0) > Math.abs(z1 - z0)) { const [a, b] = [Math.min(x0, x1), Math.max(x0, x1)]; C.quad([a, y, z0 + w / 2], [b, y, z0 + w / 2], [b, y, z0 - w / 2], [a, y, z0 - w / 2]); } else { const [a, b] = [Math.max(z0, z1), Math.min(z0, z1)]; C.quad([x0 - w / 2, y, a], [x0 + w / 2, y, a], [x0 + w / 2, y, b], [x0 - w / 2, y, b]); } };
  line(1.15, -0.6, 1.15, -12.5); line(3.85, -4, 3.85, -12.5); line(3.85, -4, 9.6, -4); line(1.15, -13, 1.15, -15.1); line(3.85, -13, 3.85, -19.4); line(1.15, -15.1, -4, -15.1); line(-4, -16.9, 1.15, -16.9); line(1.15, -16.9, 1.15, -19.4); line(-2.4, -21.6, -2.4, -27); line(-0.1, -22, -0.1, -27); line(-0.1, -22, 6.4, -22); line(6.4, -22, 6.4, -23.1); line(6.4, -23.1, 8, -23.1); line(8, -25.4, 6, -25.4); line(-4.5, -15.05, -19, -15.05); line(-4.5, -16.95, -15, -16.95);
  line(8.6, -22.9, 10, -22.9); line(12.3, -14.9, 12.3, -36.8); line(10.6, -13, 10.6, -19); line(14.05, -14, 14.05, -36.8); line(18.7, -15, 18.7, -36.8); line(21.5, -14, 21.5, -36.8);
  flat(2.5, -11.2, 0.9, 'arrow'); flat(-0.2, -16, 1, 'n1', PI / 2); flat(-1.5, -16, 0.8, 'arrow', PI / 2); flat(-1.25, -23.4, 0.95, 'n2'); flat(-1.25, -24.7, 0.8, 'arrow'); flat(4.3, -24.25, 0.95, 'n3', -PI / 2); flat(5.5, -24.25, 0.8, 'arrow', -PI / 2); flat(-7, -16, 0.9, 'n1', PI / 2);
  C.paint(0x12110f, K.spill, 0.3); for (let i = 0; i < 26; i++) { const R = r.pick(ROOMS), s = r.in(0.5, 1.7); C.sign(r.in(R.x0 + 1, R.x1 - 1), 0.005, r.in(R.z0 + 1, R.z1 - 1), s, s * r.in(0.6, 1), [0, 0, 1, 1], r() * 6, -PI / 2); }
  // litter: flattened cartons, strapping, scraps
  for (let i = 0; i < 46; i++) { const R = r.pick(ROOMS); W.paint(r.pick([0x7f603d, 0x8c7a5c, 0xa39b86, 0x5d4c33]), K.card, 0.9).box(r.in(R.x0 + 0.6, R.x1 - 0.6), 0.004, r.in(R.z0 + 0.6, R.z1 - 0.6), r.in(0.08, 0.34), 0.006, r.in(0.06, 0.26), r() * 6); }

  // ---- moving parts ----------------------------------------------------------------------------------
  const ribbed = (w, h, axis, col = 0x5d6462) => { // stands at the origin, w wide
    const k = new Kit(), c = new Kit(); if (axis === 'x') { k.push(0, 0, 0, PI / 2); c.push(0, 0, 0, PI / 2); }
    k.paint(col, K.paint, 0.45, 0.45).box(0, 0, 0, w, h, 0.07); for (let y = 0.24; y < h; y += 0.24) k.box(0, y, 0, w, 0.05, 0.105); k.paint(0x26292b, K.rubber, 0.8).box(0, 0, 0, w, 0.09, 0.13);
    c.paint(0xffffff, K.decal, 0.6); for (const s of [-1, 1]) for (let q = 0; q < w; q += 1.44) c.sign(-w / 2 + q + Math.min(1.44, w - q) / 2, 0.19, s * 0.06, Math.min(1.44, w - q), 0.16, sheet('hazard'), s > 0 ? 0 : PI);
    return { k, c };
  };
  const door = (id, axis, t, a, b, h, up, extra) => {
    const m = (a + b) / 2, { k, c } = ribbed(b - a, h, axis); extra?.(c);
    const box = axis === 'z' ? [a, 0, t - 0.08, b, h, t + 0.08] : [t - 0.08, 0, a, t + 0.08, h, b];
    L.dyn[id] = { k, c, x: axis === 'z' ? m : t, y: 0, z: axis === 'z' ? t : m, up, solid: L.solid(...box) };
  };
  const mark = (key, turn) => (c) => { c.paint(0xffffff, K.decal, 0.6); for (const s of [-1, 1]) c.sign(0, 1.75, s * 0.06, 0.95, 0.95, sheet(key), s > 0 ? 0 : PI); };
  door('d2', 'z', -27.25, -2.5, 0, 3, 2.95, mark('n2')); door('d3', 'x', 8.25, -25.5, -23, 3, 2.95, mark('n3')); door('gate', 'z', -12.75, 10.5, 13, 3, 2.95);
  { const { k, c } = ribbed(EXIT.x1 - EXIT.x0 + 0.1, EXIT.top + 0.05, 'z', 0x6a6f6a); L.dyn.shutter = { k, c, x: (EXIT.x0 + EXIT.x1) / 2, y: 0, z: 0.25, up: 0, solid: L.solid(EXIT.x0, 0, 0.1, EXIT.x1, 7, 0.4) }; }
  { // folding gate across the exit: thin bars, so the light comes through but you do not
    const k = new Kit(), w = EXIT.x1 - EXIT.x0, n = 14, h = 3; k.paint(0x3d4446, K.paint, 0.45, 0.6);
    for (let i = 0; i <= n; i++) k.box(-(i * w) / n, 0.04, 0, 0.035, h, 0.035);
    for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const x = -(i * w) / n, y = 0.1 + j * (h / 3); k.bar([x, y, 0.02], [x - w / n, y + h / 3 - 0.06, 0.02], 0.011).bar([x - w / n, y, -0.02], [x, y + h / 3 - 0.06, -0.02], 0.011); }
    L.dyn.lattice = { k, x: EXIT.x1, y: 0, z: -0.12, solid: L.solid(EXIT.x0, 0, -0.25, EXIT.x1, 7, 0.1, true) };
  }
  for (let i = 0; i < ROWS.n; i++) { // rolling rows
    const k = new Kit(), c = new Kit(), q = { ...L, W: k, C: c, solids: [], vox: [], solid() {} }, len = ROWS.z1 - ROWS.z0, cz = len / 2;
    for (const s of [-1, 1]) P.rack(q, { x: s * 0.36, z: cz, len: len - 0.3, ry: PI / 2, bays: 4, depth: 0.62, levels: [0.16, 1.06, 1.96, 2.6], fill: 0.93, top: 0.3 });
    k.paint(0x49575a, K.paint, 0.45, 0.35).ab(-0.7, 0.05, 0, 0.7, 0.16, len).cbox(0, 0.1, len - 0.05, 1.4, 2.85, 0.09, 0.02).cbox(0, 0.1, 0.05, 1.4, 2.85, 0.07, 0.02).paint(0x2b3133, K.paint, 0.5, 0.5).cbox(0, 0.9, len, 0.62, 0.62, 0.05, 0.02);
    c.paint(0xffffff, K.decal, 0.6).sign(0, 2.25, len + 0.006, 0.62, 0.62, sheet('abcdefg'[i])).sign(0.48, 1.2, len + 0.006, 0.22, 0.22, sheet('turn')).sign(0, 0.22, len + 0.006, 1.38, 0.17, sheet('hazard'));
    L.dyn['row' + i] = { k, c, x: 0, y: 0, z: ROWS.z0, solid: L.solid(0, 0, ROWS.z0, 1, ROWS.h, ROWS.z1) };
    L.dyn['wheel' + i] = { k: P.wheelKit(), x: 0, y: 1.21, z: ROWS.z1 + 0.02 };
  }
  for (let i = 0; i < 3; i++) L.dyn['lever' + i] = { k: P.leverKit(), x: BREAKERS[i].x, y: 1.48, z: BREAKERS[i].z + 0.27 };
  { const k = new Kit(); k.paint(0x23282a, K.paint, 0.5, 0.5).cyl(0, -0.08, 0, 0.17, 0.16, 14); for (let i = 0; i < 5; i++) k.push(0, 0, 0, (i / 5) * 2 * PI).quad([-0.1, -0.03, 0.12], [0.1, 0.05, 0.12], [0.24, 0.07, 1.1], [-0.2, -0.05, 1.1]).quad([0.1, 0.05, 0.12], [-0.1, -0.03, 0.12], [-0.2, -0.05, 1.1], [0.24, 0.07, 1.1]).pop(); L.dyn.fan = { k, x: FAN.x, y: FAN.y - 0.08, z: FAN.z, still: true }; }
  // what is outside: a yard so bright that it reads as plain white light
  { const k = new Kit(); k.paint(0xffffff, K.glow, 1, 0, 13).quad([-30, -1, 9], [40, -1, 9], [40, 16, 9], [-30, 16, 9]).quad([-30, -0.02, 9], [-30, -0.02, 0.5], [40, -0.02, 0.5], [40, -0.02, 9]); L.dyn.yard = { k, x: 0, y: 0, z: 0, still: true }; }
  return L;
}
