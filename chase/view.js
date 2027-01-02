// What the camera in the air can see, and how finely it is drawn.
// The city decides both for somebody who walks: a street behind a house is hidden, however high the eye is, and things
// straight below count as near. This file decides again after every `city.update`, with the real heights of the houses
// and the real distance. Nothing in the city is changed for it, only which of its pieces are switched on.
import * as THREE from 'three';
const {min, max, abs, floor, ceil, hypot, atan2, cos, sin, sqrt, PI} = Math, TAU = PI * 2;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// ---------------------------------------------------------------- the line of roofs in every direction
// Around the camera lies a wheel of directions. Each one keeps, for every distance, the steepest line of sight that still
// ends on a roof closer by. A point below that line is hidden. So one question costs next to nothing.
const ND = 1440, NR = 58, RS = 9;
class Roofs {
  constructor(buildings) {
    const B = buildings, known = new Map;
    const ground = (i, deep = 0) => { // does this box stand on the ground, or on others that do? One that hangs in the air hides nothing
      if (known.has(i)) return known.get(i); const b = B[i]; let ok = b[1] < 1;
      if (!ok && deep < 6) for (let j = 0; j < B.length && !ok; j++) { const c = B[j]; if (j !== i && c[1] < b[1] && c[4] > b[1] - 1 && c[0] < b[0] + .7 && c[2] < b[2] + .7 && c[3] > b[3] - .7 && c[5] > b[5] - .7) ok = ground(j, deep + 1); }
      known.set(i, ok); return ok;
    };
    this.cols = B.map((b, i) => [b[0] + .6, b[2] + .6, b[3] - .6, b[5] - .6, b[4] - .3, i]).filter(c => c[2] > c[0] && c[3] > c[1] && c[4] > 4 && ground(c[5]));
    this.H = new Float32Array(ND * NR); this.x = this.y = this.z = 1e9;
  }
  from(p) {
    const H = this.H, x = this.x = p.x, y = this.y = p.y, z = this.z = p.z, K = ND / TAU; H.fill(-1e9);
    for (const c of this.cols) {
      if (x > c[0] && x < c[2] && z > c[1] && z < c[3]) continue;
      const mx = (c[0] + c[2]) / 2 - x, mz = (c[1] + c[3]) / 2 - z, am = atan2(mz, mx); let lo = 0, hi = 0;
      for (let q = 0; q < 4; q++) { let a = atan2(c[q & 1 ? 3 : 1] - z, c[q & 2 ? 2 : 0] - x) - am; if (a > PI) a -= TAU; if (a < -PI) a += TAU; if (a < lo) lo = a; if (a > hi) hi = a; }
      for (let i = ceil((am + lo) * K); i < floor((am + hi) * K); i++) {
        const a = (i + .5) / K, dx = cos(a), dz = sin(a); let t0 = (c[0] - x) / dx, t1 = (c[2] - x) / dx, u0 = (c[1] - z) / dz, u1 = (c[3] - z) / dz, s;
        if (t0 > t1) { s = t0; t0 = t1; t1 = s; } if (u0 > u1) { s = u0; u0 = u1; u1 = s; } if (u0 > t0) t0 = u0; if (u1 < t1) t1 = u1; if (t0 >= t1 || t0 <= 0) continue;
        const bin = ceil(t1 / RS); if (bin >= NR) continue; const k = (((i % ND) + ND) % ND) * NR + bin, h = (c[4] - y) / (c[4] > y ? t0 : t1); if (h > H[k]) H[k] = h;
      }
    }
    for (let i = 0; i < ND; i++) { let m = -1e9; for (let k = i * NR, e = k + NR; k < e; k++) { if (H[k] > m) m = H[k]; else H[k] = m; } }
  }
  hides(x, y, z) {
    const dx = x - this.x, dz = z - this.z, d = sqrt(dx * dx + dz * dz); if (d < RS) return false; let k = floor(atan2(dz, dx) * ND / TAU); if (k < 0) k += ND;
    return (y - this.y) / d < this.H[k * NR + min(NR - 1, floor(d / RS))] - .003;
  }
}

// ---------------------------------------------------------------- coarser copies of things that have none
// Points that share a small cell become one. The copy uses the same points, only with fewer triangles between them
function coarse(g, cell, move) {
  const P = g.attributes.position.array, I = g.index.array, N = g.attributes.normal, M = g.attributes.aMat, n = P.length / 3, rep = new Map, to = new Uint32Array(n), pos = new Map, Q = move ? new Float32Array(P) : P;
  for (let i = 0; i < n; i++) {
    const c = `${floor(P[i * 3] / cell)},${floor(P[i * 3 + 1] / cell)},${floor(P[i * 3 + 2] / cell)}`; let side = '';
    if (!move) { const x = N.getX(i), y = N.getY(i), z = N.getZ(i), a = max(abs(x), abs(y), abs(z)); side = (a === abs(y) ? (y > 0 ? 1 : 2) : a === abs(x) ? (x > 0 ? 3 : 4) : z > 0 ? 5 : 6) + '/' + (M ? M.getX(i) : ''); }
    const k = c + side; if (!rep.has(k)) rep.set(k, i); to[i] = move ? i : rep.get(k); if (move) { const e = pos.get(c); if (e) { e[0] += P[i * 3]; e[1] += P[i * 3 + 1]; e[2] += P[i * 3 + 2]; e[3]++; e[4].push(i); } else pos.set(c, [P[i * 3], P[i * 3 + 1], P[i * 3 + 2], 1, [i]]); }
  }
  const id = new Uint32Array(n); if (move) { let q = 0; for (const e of pos.values()) { for (const i of e[4]) { Q[i * 3] = e[0] / e[3]; Q[i * 3 + 1] = e[1] / e[3]; Q[i * 3 + 2] = e[2] / e[3]; id[i] = q; } q++; } } else id.set(to);
  const O = [], seen = new Set; for (let t = 0; t < I.length; t += 3) { const a = to[I[t]], b = to[I[t + 1]], c = to[I[t + 2]], x = id[a], y = id[b], z = id[c]; if (x === y || y === z || x === z) continue; const k = [x, y, z].sort((p, q) => p - q).join(); if (seen.has(k)) continue; seen.add(k); O.push(a, b, c); }
  const o = new THREE.BufferGeometry; for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); if (move) o.setAttribute('position', new THREE.BufferAttribute(Q, 3)); o.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(O) : new Uint16Array(O), 1)); o.boundingBox = g.boundingBox; o.boundingSphere = g.boundingSphere; return o;
}

// Many pieces joined into one mesh, so that they cost one draw call
const KEYS = ['position', 'normal', 'uv', 'aCol', 'aMat'];
export class Heap {
  constructor() { this.a = KEYS.map(() => []); this.i = []; this.n = 0; }
  add(m, tris, turn, ox, oz, x, z) {
    const A = m.geometry.attributes, I = m.geometry.index.array, P = A.position.array, N = A.normal.array, U = A.uv.array, C = A.aCol.array, M = A.aMat.array, to = new Map, s = turn ? -1 : 1, [p, n, u, c, t] = this.a;
    for (const q of tris) for (let k = 0; k < 3; k++) { const v = I[q + k]; let e = to.get(v); if (e === undefined) { e = this.n++; to.set(v, e); p.push((P[v * 3] + m.position.x - ox) * s + x, P[v * 3 + 1] + m.position.y, (P[v * 3 + 2] + m.position.z - oz) * s + z); n.push(N[v * 4] * s, N[v * 4 + 1], N[v * 4 + 2] * s, N[v * 4 + 3]); u.push(U[v * 2], U[v * 2 + 1]); for (let j = 0; j < 4; j++) { c.push(C[v * 4 + j]); t.push(M[v * 4 + j]); } } this.i.push(e); }
  }
  mesh(mat, name) {
    const g = new THREE.BufferGeometry, [p, n, u, c, t] = this.a; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(n), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(u), 2)); g.setAttribute('aCol', new THREE.BufferAttribute(new Uint8Array(c), 4, true)); g.setAttribute('aMat', new THREE.BufferAttribute(new Uint8Array(t), 4, false));
    g.setIndex(new THREE.BufferAttribute(this.n > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1)); g.computeBoundingBox(); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.name = name; m.matrixAutoUpdate = false; m.receiveShadow = true; return m;
  }
}

// Which triangles make up one thing? Those that share corners, and on roofs also what stands on the same spot: the legs, the barrel
// and the lid of a water tower. Gives every triangle the number of its thing, and for each number its area, triangles and width
export function things(g, n = g.index.count / 3) {
  const P = g.attributes.position.array, I = g.index.array, N = P.length / 3, at = new Map, id = new Int32Array(N).fill(-1); let m = 0;
  for (let i = 0, e = n * 3; i < e; i++) { const v = I[i]; if (id[v] >= 0) continue; const k = (floor(P[v * 3] * 20) + 32768) * 4294967296 + (floor(P[v * 3 + 1] * 20) + 2048) * 65536 + floor(P[v * 3 + 2] * 20) + 32768; let q = at.get(k); if (q === undefined) at.set(k, q = m++); id[v] = q; }
  const up = new Int32Array(m).map((_, i) => i), root = a => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; }, join = (a, b) => { a = root(a); b = root(b); if (a !== b) up[a] = b; };
  for (let t = 0; t < n; t++) { const a = id[I[t * 3]]; join(a, id[I[t * 3 + 1]]); join(a, id[I[t * 3 + 2]]); }
  const of = new Int32Array(n), all = new Map; for (let t = 0; t < n; t++) {
    const r = of[t] = root(id[I[t * 3]]), a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3; let e = all.get(r); if (!e) all.set(r, e = {n: 0, a: 0, x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, z0: 1e9, z1: -1e9, to: r}); e.n++; e.a += hypot((P[b + 1] - P[a + 1]) * (P[c + 2] - P[a + 2]) - (P[b + 2] - P[a + 2]) * (P[c + 1] - P[a + 1]), (P[b + 2] - P[a + 2]) * (P[c] - P[a]) - (P[b] - P[a]) * (P[c + 2] - P[a + 2]), (P[b] - P[a]) * (P[c + 1] - P[a + 1]) - (P[b + 1] - P[a + 1]) * (P[c] - P[a])) / 2;
    for (const v of [a, b, c]) { e.x0 = min(e.x0, P[v]); e.x1 = max(e.x1, P[v]); e.y0 = min(e.y0, P[v + 1]); e.y1 = max(e.y1, P[v + 1]); e.z0 = min(e.z0, P[v + 2]); e.z1 = max(e.z1, P[v + 2]); }
  }
  const spot = new Map; for (const [r, e] of [...all].sort((a, b) => a[1].y0 - b[1].y0)) { // from the ground up
    e.small = max(e.x1 - e.x0, e.y1 - e.y0, e.z1 - e.z0) < 7; if (!e.small || e.y0 < 12) continue; const x = (e.x0 + e.x1) / 2, z = (e.z0 + e.z1) / 2, cx = floor(x / 2), cz = floor(z / 2); let o = null; for (let i = -1; i < 2 && !o; i++) for (let j = -1; j < 2 && !o; j++) o = (spot.get((cx + i) * 65536 + cz + j) || []).find(q => hypot(q.x - x, q.z - z) < 1.7 && q.e.y0 < e.y1 + 2.5 && q.e.y1 > e.y0 - 2.5); if (o) { e.to = o.r; o.e.n += e.n; o.e.a += e.a; o.e.y1 = max(o.e.y1, e.y1); } else { const k = cx * 65536 + cz; if (!spot.has(k)) spot.set(k, []); spot.get(k).push({x, z, r, e}); } }
  for (let t = 0; t < n; t++) of[t] = all.get(of[t]).to; return {of, all};
}

// The pieces of the city are sorted by size in four steps. Seen from afar two more are worth having, for the large triangles that are
// left. In a block with houses a thing keeps all of its triangles or loses all of them (whole), so no water tower stands there in halves
const STEPS = [.24, .5, .95];
function sortLarge(g, whole) {
  const L = g.userData.lod; if (!L) return; const all = g.index.count / 3, n = whole ? all : L[3] / 3, P = g.attributes.position.array, I = g.index.array, S = new Float32Array(n), id = new Uint32Array(n), W = whole && things(g);
  for (let t = 0; t < n; t++) { const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], wx = ux - vx, wy = uy - vy, wz = uz - vz, l = sqrt(max(ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz, wx * wx + wy * wy + wz * wz)), h = hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / (l || 1); S[t] = min(l * .42, h * 2.6); id[t] = t;
    if (W) { const e = W.all.get(W.of[t]); if (e.small) S[t] = sqrt(e.a / e.n) * .95 + (W.of[t] % 997) * 1e-6; } }
  id.sort((a, b) => S[b] - S[a] || (W ? W.of[a] - W.of[b] : 0)); const o = I.slice(0, n * 3); let m1 = 0, m2 = 0; for (let t = 0; t < n; t++) { const k = id[t]; I[t * 3] = o[k * 3]; I[t * 3 + 1] = o[k * 3 + 1]; I[t * 3 + 2] = o[k * 3 + 2]; if (S[k] >= STEPS[1]) m1 = t + 1; if (S[k] >= STEPS[2]) m2 = t + 1; }
  if (W) { const cut = g.userData.cut = new Uint32Array(n + 1); for (let t = 1; t <= n; t++) { const a = t < n && W.of[id[t]] === W.of[id[t - 1]] && W.all.get(W.of[id[t]]).small; cut[t] = a ? cut[t - 1] : t; } } // the last place before t where no thing is cut in two
  g.userData.air = [g.index.count, L[0], L[1], L[2], L[3], min(m1 * 3, L[3]), min(m2 * 3, L[3])]; g.index.needsUpdate = true;
}
// how many triangles at which distance. In between the number glides, so that small things come and go one at a time
const AT = [22, 42, 76, 135, 215, 340, 620];
function count(g, d) { const L = g.userData.air; if (!L) return g.index.count; let n; if (d <= AT[0]) n = L[0]; else if (d >= AT[6]) n = L[6]; else { let i = 1; while (d > AT[i]) i++; n = lerp(L[i - 1], L[i], (d - AT[i - 1]) / (AT[i] - AT[i - 1])); } n = floor(n / 3); return n * 3 >= L[0] ? g.index.count : (g.userData.cut ? g.userData.cut[n] : n) * 3; }
// the very small things of a street fade away piece by piece before they are switched off
function small(g, d) { const L = g.userData.air, near = clamp((34 - d) / 16, 0, 1); return near <= 0 ? 0 : !L ? g.index.count : near < 1 ? floor(min(count(g, d), L[0]) * near / 3) * 3 : count(g, d); }

const grade = d => d < 75 ? 0 : d < 220 ? 1 : 2, LIMIT = 472000, ball = new THREE.Sphere;
const within = (fr, m) => fr.intersectsSphere(ball.copy(m.geometry.boundingSphere).translate(m.position));

export class View {
  constructor(city, cam, {high = false} = {}) {
    this.city = city; this.cam = cam; this.high = high; this.keen = high ? 1.6 : 1; this.fit = 1; this.roofs = new Roofs(city.buildings); this.outer = [];
    // ---- pieces of 25 m: streets, trees, shops
    this.cells = city.chunks.map(k => { let top = 0; for (const n of ['base', 'cut', 'scr', 'wat']) { const m = k.m[n]; if (m) top = max(top, m.geometry.boundingBox.max.y + m.position.y); } return {k, top, show: true, d: 0}; });
    for (const {k} of this.cells) { for (const n of ['base', 'fine']) if (k.m[n]) sortLarge(k.m[n].geometry); }
    // the large fountain is one piece with a great many triangles: two coarser copies for a look from farther away
    this.models = []; for (const c of this.cells) for (const n of ['base', 'wat', 'pool', 'fine', 'scr']) { const m = c.k.m[n]; if (m && !m.geometry.userData.lod && m.geometry.index.count > 12000) this.models.push({m, c, g: [m.geometry, coarse(m.geometry, .32), coarse(m.geometry, .75)]}); }
    // leaves, shop windows and paint on the road are many small meshes: four neighbours share one
    this.groups = []; for (const n of ['cut', 'glass', 'over']) {
      const by = new Map; for (const c of this.cells) { const m = c.k.m[n]; if (!m) continue; const k = [floor(c.k.x / 50), floor(c.k.z / 50), m.material.uuid, m.renderOrder].join(); if (!by.has(k)) by.set(k, {n, cells: [], from: []}); const e = by.get(k); e.cells.push(c); e.from.push(m); }
      for (const e of by.values()) { const h = new Heap, a = e.from[0]; for (const m of e.from) { const t = []; for (let i = 0; i < m.geometry.index.count; i += 3) t.push(i); h.add(m, t, false, 0, 0, 0, 0); m.parent.remove(m); m.geometry.dispose(); } const m = e.m = h.mesh(a.material, 'joined ' + n); m.renderOrder = a.renderOrder; m.castShadow = a.castShadow; m.receiveShadow = a.receiveShadow; if (a.customDepthMaterial) m.customDepthMaterial = a.customDepthMaterial; m.layers.mask = a.layers.mask; city.group.add(m); this.groups.push(e); }
    }
    this.heavy = new Set(this.models.map(q => q.m));
    // ---- whole blocks: walls, roofs and what hangs on them. The distance counts to the nearest house of the block
    this.blocks = city.blocks.filter(b => b.t).map(b => { sortLarge(b.t.geometry, true); const s = b.box; return {b, in: city.buildings.filter(h => h[0] > s[0] - 2 && h[3] < s[2] + 2 && h[2] > s[1] - 2 && h[5] < s[3] + 2)}; });
    // ---- cars: two more, very plain shapes for far away
    const S = city.fleet.sets, all = city.fleet.showAll; this.sets = {}; for (const t in S) { const far = [.42, .8].map(q => { const m = new THREE.InstancedMesh(coarse(S[t].xf.geometry, q, true), S[t].xf.material, S[t].list.length + 200); m.setColorAt(0, new THREE.Color); m.frustumCulled = false; m.receiveShadow = true; m.renderOrder = 1; m.matrixAutoUpdate = false; m.count = 0; city.group.add(m); return m; }); this.sets[t] = {list: S[t].list, add: [], gone: [], m: [S[t].hi, S[t].lo, S[t].xf, ...far], key: ['', '', '', '', '']}; }
    city.fleet.update = () => {}; city.fleet.showAll = () => { all(); for (const t in this.sets) { this.sets[t].key = ['?', '?', '?', '?', '?']; this.sets[t].m[3].count = this.sets[t].m[4].count = 0; } };
    this.fr = new THREE.Frustum; this.pm = new THREE.Matrix4;
  }
  // the copies in memory are no longer needed once they are on the graphics card
  release(renderer, scene) {
    const was = [], T = new THREE.WebGLRenderTarget(4, 4), old = renderer.getRenderTarget(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), one = []; this.city.group.traverse(o => { const g = o.geometry; if (!g || o.isInstancedMesh || g.isInstancedBufferGeometry || !g.attributes.aMat) return; was.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; one.push(g); });
    const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(T); renderer.render(scene, cam); renderer.setRenderTarget(old); renderer.shadowMap.autoUpdate = auto; T.dispose(); for (const [o, v, c] of was) { o.visible = v; o.frustumCulled = c; } for (const g of one) for (const a of [...Object.values(g.attributes), g.index]) if (a) a.array = null; renderer.info.reset();
  }
  // a parked car past the edge of the city proper
  addCar(type, x, z, ry, color) { const O = new THREE.Object3D; O.position.set(x, this.sets[type].list[0].y, z); O.rotation.y = ry; O.updateMatrix(); this.sets[type].add.push({x, z, y: 0, ex: sin(ry) * 2.1, ez: cos(ry) * 2.1, m: O.matrix, c: new THREE.Color(color), sphere: new THREE.Sphere(new THREE.Vector3(x, .8, z), 2.9)}); }

  drawn(triangles) { if (this.sum) this.rest = clamp(triangles - this.sum, 30000, 250000); } // helicopter, cars, shadows: as many as in the last picture
  update(dt) {
    const p = this.cam.position, R = this.roofs; this.fr.setFromProjectionMatrix(this.pm.multiplyMatrices(this.cam.projectionMatrix, this.pm.copy(this.cam.matrixWorld).invert()));
    if (hypot(R.x - p.x, R.y - p.y, R.z - p.z) > 1) { R.from(p); this.decide(); }
    if (!this.high) this.budget(dt);
    this.apply(); this.follow(dt); this.cars();
  }
  // Counts what the next picture will cost, before it is drawn. If it is too much, everything is drawn as if it were a little farther away
  budget(dt) {
    const L = [];
    for (const c of this.cells) if (c.show) { const m = c.k.m; if (m.base && !this.heavy.has(m.base) && within(this.fr, m.base)) L.push([0, m.base.geometry, c]); if (m.fine && !this.heavy.has(m.fine) && c.d < 34 && within(this.fr, m.fine)) L.push([1, m.fine.geometry, c]); }
    for (const b of this.blocks) if (within(this.fr, b.b.t)) L.push([0, b.b.t.geometry, b]);
    let sure = 0; for (const e of this.groups) if (within(this.fr, e.m) && e.cells.some(c => c.show)) sure += e.m.geometry.index.count; for (const m of this.outer) if (within(this.fr, m)) sure += m.geometry.index.count;
    if (!this.moving) { // merry-go-round, birds, signs and the like
      const known = new Set([...this.heavy, ...this.outer, ...this.groups.map(e => e.m), ...this.blocks.map(b => b.b.t)]); for (const c of this.cells) for (const n of ['base', 'fine']) if (c.k.m[n]) known.add(c.k.m[n]); for (const t in this.sets) for (const m of this.sets[t].m) known.add(m);
      this.moving = []; this.city.group.traverse(m => { if (m.isMesh && !known.has(m) && m.geometry.index) this.moving.push(m); });
    }
    for (const m of this.moving) { let v = m.visible; for (let q = m.parent; v && q; q = q.parent) v = q.visible; if (!v) continue; const g = m.geometry, k = min(g.index.count, g.drawRange.count) * (m.isInstancedMesh ? m.count : 1); if (!k) continue; if (m.frustumCulled) { const s = m.boundingSphere || g.boundingSphere; if (s && !this.fr.intersectsSphere(ball.copy(s).applyMatrix4(m.matrixWorld))) continue; } sure += k; }
    const M = this.models.filter(q => q.c.show && within(this.fr, q.m)), cost = f => { let n = sure; for (const e of L) n += e[0] ? small(e[1], e[2].d * f) : count(e[1], e[2].d * f); for (const q of M) { const d = q.c.d * f; if (d < 34 || q.m !== q.c.k.m.fine) n += q.g[grade(d)].index.count; } return n / 3; };
    const most = LIMIT - (this.rest || 75000); let f = max(1, this.fit - .3 * dt), n = cost(f); if (n > most) { let a = f, b = 3; for (let i = 0; i < 7; i++) { const c = (a + b) / 2; if (cost(c) > most) a = c; else b = c; } f = b; n = cost(f); } this.fit = f; this.sum = n;
  }
  decide() {
    const p = this.cam.position, R = this.roofs;
    for (const c of this.cells) {
      const k = c.k, dx = max(abs(p.x - k.x) - k.ext, 0), dz = max(abs(p.z - k.z) - k.ext, 0), flat = hypot(dx, dz); c.d = hypot(flat, max(0, p.y - min(c.top, 9)));
      let v = flat < 4; for (let i = 0; i < k.pts.length && !v; i += 2) v = !R.hides(k.pts[i], c.top, k.pts[i + 1]); c.show = v;
    }
    for (const b of this.blocks) { let d = 1e9; for (const h of b.in) d = min(d, hypot(max(h[0] - p.x, p.x - h[3], 0), max(h[1] - p.y, p.y - h[4], 0), max(h[2] - p.z, p.z - h[5], 0))); b.d = d < 1e9 ? d : hypot(max(b.b.box[0] - p.x, p.x - b.b.box[2], 0), max(b.b.box[1] - p.z, p.z - b.b.box[3], 0)); }
  }
  apply() {
    const f = this.fit / this.keen;
    for (const c of this.cells) {
      const m = c.k.m, v = c.show, d = c.d * f; if (m.base) { m.base.visible = v; if (v) m.base.geometry.setDrawRange(0, count(m.base.geometry, d)); }
      if (m.fine) { const n = v ? small(m.fine.geometry, d) : 0; m.fine.visible = n > 0; m.fine.geometry.setDrawRange(0, n); }
      for (const n of ['scr', 'wat', 'pool']) if (m[n]) m[n].visible = v;
    }
    for (const e of this.groups) { const far = e.n === 'glass' ? 260 : 1e9; e.m.visible = e.cells.some(c => c.show && c.d < far); }
    for (const q of this.models) q.m.geometry = q.g[grade(q.c.d * f)];
    for (const b of this.blocks) b.b.t.geometry.setDrawRange(0, count(b.b.t.geometry, b.d * f));
  }
  // Traffic ends some way outside the city and starts again elsewhere. Seen from a street nobody notices. From the air a car that
  // leaves has to drive on into the haze, and one that comes has to come out of it
  follow(dt) {
    for (const t in this.sets) {
      const s = this.sets[t]; for (const c of s.list) {
        if (!c.mv) continue; const o = c.was || (c.was = {x: c.x, z: c.z, hx: 0, hz: 0, v: 0, late: 0}), dx = c.x - o.x, dz = c.z - o.z, l = hypot(dx, dz);
        if (l > 6) { if (o.hx || o.hz) s.gone.push({mv: true, x: o.x, z: o.z, ex: c.ex, ez: c.ez, hx: o.hx, hz: o.hz, v: max(o.v, 7), run: 0, m: o.m.clone(), c: c.c.clone(), sphere: new THREE.Sphere(new THREE.Vector3(o.x, .8, o.z), 2.9)}); o.late = 190; o.hx = o.hz = 0; }
        else if (l > .001) { o.hx = dx / l; o.hz = dz / l; if (dt > 0) o.v = l / dt; if (o.late > 0) o.late = max(0, o.late - 17 * dt); }
        o.x = c.x; o.z = c.z; (o.m || (o.m = new THREE.Matrix4)).copy(c.m);
      }
      for (const q of s.gone) { const l = q.v * dt; q.run += l; q.x += q.hx * l; q.z += q.hz * l; q.sphere.center.set(q.x, .8, q.z); q.m.elements[12] += q.hx * l; q.m.elements[14] += q.hz * l; } s.gone = s.gone.filter(q => q.run < 330);
    }
  }
  cars() {
    const p = this.cam.position, R = this.roofs, f = this.fit / this.keen;
    for (const t in this.sets) {
      const s = this.sets[t], to = [[], [], [], [], []], key = ['', '', '', '', '']; let n = 0;
      for (const l of [s.list, s.add, s.gone]) for (let c of l) {
        n++; if (c.was && c.was.late > 0) { const o = c.was, k = o.late; if (!o.hx && !o.hz) continue; if (!o.ghost) o.ghost = {mv: true, m: new THREE.Matrix4, sphere: new THREE.Sphere(new THREE.Vector3, 2.9)}; const q = o.ghost; q.x = c.x - o.hx * k; q.z = c.z - o.hz * k; q.ex = c.ex; q.ez = c.ez; q.c = c.c; q.m.copy(c.m); q.m.elements[12] -= o.hx * k; q.m.elements[14] -= o.hz * k; q.sphere.center.set(q.x, .8, q.z); c = q; }
        const flat = hypot(p.x - c.x, p.z - c.z); if (!this.fr.intersectsSphere(c.sphere) && flat > 9) continue;
        if (flat > 12 && R.hides(c.x, 1.4, c.z) && R.hides(c.x + c.ex, 1.4, c.z + c.ez) && R.hides(c.x - c.ex, 1.4, c.z - c.ez)) continue;
        const d = hypot(flat, p.y) * f, q = d < 17 ? 0 : d < 42 ? 1 : d < 78 ? 2 : d < 150 ? 3 : 4; to[q].push(c); key[q] += c.mv ? n + c.x.toFixed(2) + c.z.toFixed(2) : n + ',';
      }
      for (let q = 0; q < 5; q++) { if (key[q] === s.key[q]) continue; s.key[q] = key[q]; const m = s.m[q], a = to[q], k = min(a.length, m.instanceMatrix.count); for (let i = 0; i < k; i++) { m.setMatrixAt(i, a[i].m); m.setColorAt(i, a[i].c); } m.count = k; m.visible = k > 0; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
    }
  }
}
