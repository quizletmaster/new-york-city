// The two places there are to fight in. Each says what it is built from, how it is lit and where people start.
import * as THREE from 'three';
import { buildLevel, ROWS, rowX, EXIT, ROOMS, SKY, DOOR, FAN } from './level.js';
import { buildTown, SUN, AREA } from './town.js';
import { townSheet } from './town-signs.js';
import { signSheet } from './textures.js';
import { solveLight, solveOpen, HALL, OUT } from './field.js';
import { Space, Nav } from './space.js';
import { Trace } from './trace.js';
import { mesh, byRoom, byGrid } from './render.js';
// what people call each part of a map: name, x0, z0, x1, z1, lowest and highest floor
const TOWN = [['Shelter hall', -19.2, 10.8, -4.4, 21.2, -5, -1], ['Shelter door', -4.4, 6, 4.2, 19, -5, -1], ['Control room', -19.2, 2.8, -9.8, 10.8, -5, -1], ['North tunnel', -17.2, -11, -9, 2.8, -5, -1], ['Diner cellar', -28, -22, -14.8, -11, -5, -1], ['Pump room', 4.2, 7.8, 26, 21, -5, -1], ['Garage tunnel', 16.8, -18, 19.4, 7.8, -5, -1], ["Dot's roof", -29, -23.5, -13.5, -9, 3, 9], ["Dot's Diner", -27.2, -23.2, -13.8, -9.8, -1, 3], ['The Marlow, upstairs', -10.2, -24.2, 6.2, -7.8, 2.6, 9], ['The Marlow', -10.2, -24.2, 6.2, -8.8, -1, 2.6], ['Skylark gallery', 9.8, -23.2, 27.2, -9.8, 2.6, 9], ['Skylark Garage', 9.8, -23.2, 27.2, -9.8, -1, 2.6], ['Main Street', -30, -9.8, 30, 4, -1, 9], ['The Sump', -14.2, 5, -6.8, 11.4, -1, 2.4], ['Scrap market', -28, 4, -8.9, 24.6, -1, 9], ['Rocket Square', -8.9, 4, 9.6, 26, -1, 9], ['Scrapyard', 9.6, 4, 30, 26, -1, 9], ['Back lane', -30, -26, 30, 26, -5, 9]];
const HALLS = [['Loading bay', -12.5, -12.8, 14.5, 1, -1, 9], ['Main aisle', -4.2, -27.2, 8.2, -12.8, -1, 9], ['Store room 1', -21.5, -27.2, -4.2, -12.8, -1, 9], ['Store room 2', -10.5, -40, 4.5, -27.2, -1, 9], ['Store room 3', 8.2, -40, 23.5, -12.8, -1, 9]];
export const placeAt = (M, x, y, z) => M.places?.find((p) => x >= p[1] && z >= p[2] && x <= p[3] && z <= p[4] && y >= p[5] && y < p[6])?.[0] || '';
const pause = () => new Promise((r) => setTimeout(r, 15));

export const MAPS = {
  town: { name: 'Tinder Flats', note: 'A dead main street in the sun, with a shelter underneath it.' },
  hall: { name: 'The warehouse', note: 'Dim aisles and light shafts. Close and quiet.' },
};

export async function loadMap(id, R, say = () => {}) { const w = await (id === 'hall' ? hall : town)(R, say); w.id = id; return w; }

async function town(R, say) {
  say(0.05, 'Raising the town'); await pause(); const L = buildTown(), T = new Trace(), S = new Space(L.solids, L.base), g = new THREE.Group(); T.add(L.W); await pause(); T.build();
  say(0.35, 'Letting the sun in'); await pause(); const E = solveOpen(L, SUN); E.warm = E.lamps[0]; E.cold = E.lamps[1];
  say(0.6, 'Painting the signs'); await pause(); const signs = (sheets.town ||= await townSheet()), nav = new Nav(S, AREA, { top: 7 });
  for (const m of byGrid(mesh(L.W, R.solid), 15)) g.add(m); const cut = mesh(L.C, R.cut); cut.userData.noShadow = true; g.add(cut); const far = mesh(L.F, R.farMat); far.userData.noShadow = true; far.frustumCulled = false; g.add(far);
  const env = { open: true, sun: SUN, sunC: [[1, 0.77, 0.49], 8.2], skyA: [[0.62, 0.80, 0.92], 0.62], doorA: [[1, 0.70, 0.42], 1.35], lampA: [[1, 0.60, 0.27], 7.5], lampB: [[0.46, 1, 0.40], 3.6], hemi: 1, box: OUT, signs, dense: 0.0065, gain: 0.26, far: 60, skyFit: [[-33, -5, -29], [33, 13, 29]] };
  const glow = (G) => { const lit = (i, r, g2, b, k) => G[i].set(r * k, g2 * k, b * k); for (const q of G) q.set(0, 0, 0); lit(30, 1, 0.36, 0.06, 4); lit(31, 1, 0.66, 0.30, 9); lit(32, 0.30, 1, 0.34, 4.5); lit(33, 1, 0.10, 0.05, 5); lit(34, 1, 0.86, 0.62, 2.2); lit(35, 1, 0.42, 0.12, 5); lit(36, 0.06, 0.30, 0.10, 1); lit(37, 1, 0.30, 0.10, 4); lit(38, 0.28, 1, 0.07, 0.75); lit(10, 1, 0.5, 0.16, 1.5); };
  return { L, T, S, E, nav, env, group: g, glow, box: AREA, lowest: -4, probes: [[-12, 1.6, -4], [14, 1.6, -3], [-22, 1.5, -12.6], [-4, 1.5, -12.5], [-6, 4.9, -20], [20, 1.5, -13], [-17, 1.6, 15.5], [-10, 1.6, 7], [3, 1.6, 18], [20, 1.6, 12], [-11, -2.5, 15.8], [-13.5, -2.5, 6.5], [0, -2.5, 16.5], [22, -2.5, 9.6], [-16, -2.5, -7], [18, -2.5, -2], [-22, -2.5, -13]], view: { p: [-21.5, 1.75, -1.6], yaw: -1.50, pitch: 0.07 }, line: { p: [-16, 1.5, -2.4], yaw: -1.42, pitch: -0.02 }, places: TOWN,
    spawns: [[[-27, 0, -7], [-25.5, 0, 0.3], [-22, 0, 13.2], [-18, 0, 20], [-25, 0, 17.5], [-10, 0, 14.5], [-28.4, 0, -22], [-24, 0, 6.5], [-16, 0, -24.4]], [[26, 0, -7.6], [26.5, 0, -0.4], [24, 0, 12.4], [14.5, 0, 20.5], [20, 0, 16], [28.6, 0, -18], [23, 0, 3.4], [25.6, 0, 20.2], [12, 0, -24.6]]] };
}

async function hall(R, say) {
  say(0.05, 'Opening the building'); await pause(); const L = buildLevel(), T = new Trace(), g = new THREE.Group(); T.add(L.W); say(0.3, 'Letting the light in'); await pause(); const E = solveLight(L), n = E.sky.length, W = (E.warm = new Float32Array(n)); E.cold = new Float32Array(n); for (const l of E.lamps) for (let i = 0; i < n; i++) W[i] += l[i];
  say(0.6, 'Painting the walls'); await pause(); const signs = (sheets.hall ||= await signSheet()); for (const m of byRoom(mesh(L.W, R.solid), ROOMS)) g.add(m); const cut = mesh(L.C, R.cut); cut.userData.noShadow = true; g.add(cut);
  // the power is on and every door is up
  const where = { shutter: [0, EXIT.top, 0], d2: 'up', d3: 'up', gate: 'up' }; let fan = null;
  for (const id in L.dyn) { const q = L.dyn[id], m = new THREE.Group(), w = where[id]; let x = q.x, y = q.y; if (w === 'up') { y = q.up; q.solid.on = false; } else if (w) y = w[1]; const row = /^(row|wheel)(\d)/.exec(id); if (row) { x = rowX(+row[2], ROWS.open) + ROWS.w / 2; if (q.solid) { q.solid.b[0] = x - ROWS.w / 2; q.solid.b[3] = x + ROWS.w / 2; } } m.add(mesh(q.k, R.solid)); if (q.c?.verts) { const c = mesh(q.c, R.cut); c.userData.noShadow = true; m.add(c); } m.position.set(x, y, q.z); if (id === 'lattice') { m.scale.x = 0.1; m.position.x += 0.62; q.solid.on = false; } if (/^lever/.test(id)) m.rotation.x = 2.6; if (id === 'yard' || id === 'fan') m.userData.noShadow = true; else if (id !== 'lattice') T.add(q.k, x, y, q.z); g.add(m); if (id === 'fan') fan = m; }
  T.build(); await pause(); const S = new Space(L.solids.filter((s) => s.on), 0), nav = new Nav(S, [-21.5, -39.5, 23.5, -0.5], { top: 2.2 });
  const env = { sun: SKY, sunC: [[1, 0.985, 0.95], 24], door: DOOR, doorC: [[1, 0.93, 0.8], 21], skyA: [[0.92, 0.94, 0.84], 4.2], doorA: [[1, 0.9, 0.72], 1.25], lampA: [[1, 0.985, 0.83], 3.1], lampB: [[0, 0, 0]], fan: [FAN.x, FAN.y, FAN.z, FAN.r], exit: EXIT.top, box: HALL, signs, dense: 0.024, gain: 0.27, skyFit: [[-21.6, -0.2, -39.6], [23.6, 7.4, 0.6]], doorFit: [[-12.4, -0.2, -27.4], [14.4, 5.4, 0.6]] };
  const glow = (G) => { const lit = (i, r, g2, b, k) => G[i].set(r * k, g2 * k, b * k); for (const q of G) q.set(0, 0, 0); for (let i = 1; i < 4; i++) { lit(i, 1, 1.05, 0.9, 7.5); lit(3 + i, 1, 0.34, 0.03, 0.04); lit(6 + i, 0.9, 1, 0.95, 9); lit(14 + i, 1, 1, 0.95, 3.4); } lit(10, 1, 0.5, 0.16, 1.5); lit(13, 1, 0.96, 0.88, 17); lit(22, 1, 1, 1, 0.12); lit(23, 1, 0.5, 0.15, 3); };
  return { L, T, S, E, nav, env, group: g, glow, fan, box: [-21.5, -39.5, 23.5, -0.5], lowest: 0, probes: [[6.4, 1.5, -3.6], [-1.5, 1.5, -6.5], [-9, 1.5, -7], [2.2, 1.6, -15.5], [2.5, 1.5, -24], [-9, 1.5, -15.9], [-16.5, 1.5, -23.5], [-5, 1.5, -28.8], [11, 1.5, -15], [15.5, 1.5, -24], [11, 1.5, -35]], view: { p: [2.5, 1.5, -13.6], yaw: 0.05, pitch: 0.02 }, line: { p: [-9.5, 1.5, -5.6], yaw: -1.5, pitch: -0.02 }, places: HALLS, start: { x: 2.2, z: -14.6, yaw: 0.25 }, spawns: null };
}
const sheets = {};
