// The far view: clearer air over the near streets, and a city that goes on past the last street of the map.
// Both belong to the chase only. The city itself is read, never changed.
import * as THREE from 'three';
import {Heap, things} from './view.js';
const {min, max, abs, floor, hypot, atan2, sin, PI} = Math;

// ---------------------------------------------------------------- haze
// On the street haze may start right away. From the air that turns everything grey, so here it starts late and closes fully
// where the city ends: about 6 % at 100 m, 20 % at 200 m, 60 % at 400 m, 90 % at 650 m. Call this before the city is built.
const THICK = 1.13;
export function clearAir() {
  const swap = (s, a, b) => s.includes(a) ? s.replace(a, b) : s;
  THREE.ShaderMaterial.prototype.onBeforeCompile = function (s) {
    s.fragmentShader = swap(s.fragmentShader, 'float f=1.-exp(-pow(l*uFog,1.25));', `float f=1.-exp(-pow(l*uFog*${THICK},2.));`);
    // roofs are made to be seen from the street, where nobody sees them. From above the same three metres come back again and again:
    // turn and stretch part of it, lay it in strips of roofing felt, add large stains, and calm it down with distance
    const page = s.fragmentShader.match(/if\(lay<(\d+)\.\) t=texture/), noise = s.fragmentShader.match(/texture\(tT,vec3\(vUv\*\.35,float\((\d+)\)\)\)/), d = s.defines || {};
    if (page && noise && !('CUT' in d) && !('GLASS' in d) && !('GROUND' in d) && !('OVER' in d)) s.fragmentShader = swap(s.fragmentShader, 'vec3 alb=t.rgb*vCol.rgb;', `
  vec2 rx=dFdx(vUv),ry=dFdy(vUv),sx=dFdx(vW.xz),sy=dFdy(vW.xz);
  if(lay>=16.&&lay<17.&&N.y>.9&&vW.y>3.5){
    mat2 M=mat2(.83,.56,-.56,.83)*.57; vec3 t2=textureGrad(tT,vec3(M*vUv+.37,16.),M*rx,M*ry).rgb,av=textureLod(tT,vec3(vUv,16.),9.).rgb;
    vec4 a=textureGrad(tT,vec3(vW.xz*.017,float(${noise[1]})),sx*.017,sy*.017),b=textureGrad(tT,vec3(vW.zx*.071+.4,float(${noise[1]})),sx.yx*.071,sy.yx*.071);
    vec3 r=mix(t.rgb,t2,smoothstep(.40,.60,a.r)); r=mix(r,av,.48+.37*smoothstep(20.,110.,vd));
    float q=vW.x/2.4,f=fract(q),h=fract(sin(floor(q)*12.9898)*43758.5453),w=max(fwidth(q),.012); r*=.94+.12*h; r*=1.-.22*(1.-smoothstep(w,w*2.2,min(f,1.-f)))*min(1.,.03/w);
    t.rgb=r*(.74+.34*a.g+.20*b.r);
  }
  vec3 alb=t.rgb*vCol.rgb;`);
    // the painted skyline no longer stops in mid-air, it sinks into the haze
    s.fragmentShader = swap(s.fragmentShader, '*step(-.02,d.y);vec3 sk=mix(uHaze,uSil,.34)', '*smoothstep(-.03,.03,d.y);vec3 sk=mix(uHaze,uSil,.2)');
  };
}
export const sameAir = (scene, city) => { if (scene.fog) scene.fog.density = city.uniforms.uFog.value * THICK; }; // helicopter and getaway car use the haze of three.js, which has the same curve

// ---------------------------------------------------------------- the outer city
// Houses from the far rows of the map are copied onto a grid of blocks all around it, out to where the haze closes.
const rnd = seed => { let s = seed; return () => (s = s * 16807 % 2147483647) / 2147483647; };
const off = (e, x, y, z) => abs(y - e.h) * .2 + 3 * max(e.x0 - x, x - e.x1, e.z0 - z, z - e.z1, -.01);
// one house: its walls, and what is on them sorted from large to small
function houses(city) {
  const all = {small: [], deep: []};
  for (const b of city.blocks) {
    if (!/^far [nsew]\d$/.test(b.n)) continue; const s = b.box, L = [];
    for (const h of city.buildings) { if (h[0] < s[0] - 1 || h[3] > s[2] + 1 || h[2] < s[1] - 1 || h[5] > s[3] + 1) continue; const e = L.find(e => h[0] >= e.x0 - 1 && h[3] <= e.x1 + 1 && h[2] >= e.z0 - 1 && h[5] <= e.z1 + 1); if (e) e.h = max(e.h, h[4]); else L.push({x0: h[0], z0: h[2], x1: h[3], z1: h[5], h: h[4], w: [], t: []}); }
    for (const [k, m] of [['w', b.w], ['t', b.t]]) {
      const P = m.geometry.attributes.position.array, I = m.geometry.index.array, n = k === 't' ? m.geometry.userData.air[3] : I.length, o = m.position;
      for (let i = 0; i < n; i += 3) { const x = (P[I[i] * 3] + P[I[i + 1] * 3] + P[I[i + 2] * 3]) / 3 + o.x, z = (P[I[i] * 3 + 2] + P[I[i + 1] * 3 + 2] + P[I[i + 2] * 3 + 2]) / 3 + o.z; const y0 = P[I[i] * 3 + 1] + o.y, y1 = P[I[i + 1] * 3 + 1] + o.y, y2 = P[I[i + 2] * 3 + 1] + o.y, y = max(y0, y1, y2); let at = null; // what hangs over from the house next door belongs to the house of its own height, and higher than the roof only what stands well inside it
        for (const e of L) if (x > e.x0 - 1.6 && x < e.x1 + 1.6 && z > e.z0 - 1.6 && z < e.z1 + 1.6 && y < e.h + (k === 'w' ? 1 : 16) && (y < e.h + 1.3 || (x > e.x0 + 1 && x < e.x1 - 1 && z > e.z0 + 1 && z < e.z1 - 1)) && (!at || off(e, x, y, z) < off(at, x, y, z))) at = e; if (at) at[k].push(i); }
    }
    const street = /[ew]/.test(b.n[4]) ? [0, -109, -207][+b.n[5]] : null;
    const g = {w: b.w, t: b.t}; for (const e of L) { e.g = g; e.wide = e.x1 - e.x0; e.long = e.z1 - e.z0; e.south = street === null ? 0 : (e.z0 + e.z1) / 2 < street ? 1 : -1; if (e.w.length && e.t.length && e.h < 125) { if (street !== null && e.long < 30) all.small.push(e); else if (e.long > 70) all.deep.push(e); } }
  }
  return all;
}
// The roof and the things on it, each thing whole or not at all, the largest first
function pieces(h) { const W = h.g.part || (h.g.part = things(h.g.t.geometry)), by = new Map, out = []; for (const i of h.t) { const k = W.of[i / 3]; if (!W.all.get(k).small) out.push([i]); else { if (!by.has(k)) { const l = []; by.set(k, l); out.push(l); } by.get(k).push(i); } } return out; }
const best = (h, n) => { const o = []; for (const t of h.parts || (h.parts = pieces(h))) if (!o.length || o.length + t.length <= n) o.push(...t); return o; };
const SECTORS = 8, MID = [115, -98];
// trees and parked cars along the streets past the edge, in the same places as inside it. Returns the trees, the cars go to the view
function street(city, view, R, E, beyond) {
  const spots = city.colliders.filter(c => c.kind === 'treeguard').map(c => [(c.minX + c.maxX) / 2, (c.minZ + c.maxZ) / 2]), kinds = {ave: [], st: []};
  const mid = (m, i) => { const P = m.geometry.attributes.position.array, I = m.geometry.index.array, o = m.position, a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3; return [(P[a] + P[b] + P[c]) / 3 + o.x, (P[a + 1] + P[b + 1] + P[c + 1]) / 3 + o.y, (P[a + 2] + P[b + 2] + P[c + 2]) / 3 + o.z]; };
  for (const [x, z] of spots) { // four trees of each kind are enough
    const ave = [0, 115, 230].some(a => abs(abs(x - a) - 10) < .6), L = ave ? kinds.ave : kinds.st; if (L.length > 3 || spots.some(s => s[0] !== x && hypot(s[0] - x, s[1] - z) < 7.4)) continue;
    const k = city.chunks.find(k => abs(k.x - x) <= 12.5 && abs(k.z - z) <= 12.5), cut = k && k.m.cut, base = k && k.m.base; if (!cut || !base || hypot(k.x - x, k.z - z) > 11) continue; const leaves = [], trunk = [];
    for (let i = 0; i < cut.geometry.index.count; i += 3) { const c = mid(cut, i); if (c[1] > 1.5 && hypot(c[0] - x, c[2] - z) < 3.6) leaves.push(i); }
    for (let i = 0; i < base.geometry.index.count && trunk.length < 40; i += 3) { const c = mid(base, i); if (c[1] > .05 && c[1] < 3.3 && hypot(c[0] - x, c[2] - z) < .42) trunk.push(i); }
    if (leaves.length > 60 && leaves.length < 130 && trunk.length > 8) L.push({x, z, cut, base, leaves, trunk});
  }
  const out = [], types = ['sedan', 'taxi', 'suv', 'sedan', 'hatch', 'suv', 'taxi', 'van'], paint = ['#33475e', '#1d2024', '#8c9196', '#c9ccce', '#e9e9e6', '#4a4d52', '#8a1f1f', '#2f3a33', '#1f5a4a', '#b84a1f', '#2a6a9a'];
  const plant = (L, x, z) => { const d = beyond(x, z); if (L.length && d < 420 && R() < (d < 200 ? .85 : .6)) out.push({t: L[floor(R() * L.length)], x, z, d, turn: R() < .5}); };
  const park = (x, z, ry) => { const d = beyond(x, z); if (d > 300 || R() > (d < 140 ? .5 : .3)) return; const t = types[floor(R() * types.length)]; view.addCar(t, x, z, ry, t === 'taxi' ? '#f2b008' : t === 'van' ? '#eeeeea' : paint[floor(R() * paint.length)]); };
  for (const a of [0, 115, 230]) for (const k of [-1, 1]) for (let i = 0; i < 24; i++) { plant(kinds.ave, a + k * 10, 161 + i * 17); plant(kinds.ave, a + k * 10, -357 - i * 17); }
  for (const s of [0, -109, -207]) for (const k of [-1, 1]) for (let i = 0; i < 26; i++) { plant(kinds.st, E.x0 - 22 - i * 14.5 - (k > 0 ? 7 : 0), s + k * 6.1); plant(kinds.st, E.x1 + 32 + i * 14.5 + (k > 0 ? 7 : 0), s + k * 6.1); }
  for (const a of [0, 115, 230]) for (const k of [-1, 1]) for (let z = 0; z < 300; z += 6.4) for (const at of [E.z1 + 96 + z, E.z0 - 100 - z]) if (!(at > 297 && at < 312) && !(at < -493 && at > -508)) park(a + k * 7.9, at, PI);
  for (const s of [0, -109, -207]) for (const k of [-1, 1]) for (let x = 0; x < 300; x += 6.4) { park(E.x0 - 62 - x, s + k * 3.9, -PI / 2); park(E.x1 + 62 + x, s + k * 3.9, -PI / 2); }
  return out;
}
export function outskirts(city, view) {
  const R = rnd(77), lib = houses(city), E = city.edge, taken = city.buildings.filter(b => b[1] < 1).map(b => [b[0], b[2], b[3], b[5]]), put = [];
  const free = (x0, z0, x1, z1) => !taken.some(t => t[0] < x1 - .5 && t[2] > x0 + .5 && t[1] < z1 - .5 && t[3] > z0 + .5);
  const beyond = (x, z) => hypot(max(E.x0 - x, x - E.x1, 0), max(E.z0 - z, z - E.z1, 0));
  // a row of houses from x0 to x1 with its front on the line z, facing south (1) or north (-1)
  const row = (L, x0, x1, z, face) => {
    for (let x = x0, n = 0; x < x1 - 9 && n < 60; n++) { const h = L[floor(R() * L.length)]; if (x + h.wide > x1 + 1) { if (n > 50 || x1 - x < 14) break; continue; }
      const a = face > 0 ? z - h.long : z, b = a + h.long, cx = x + h.wide / 2, cz = (a + b) / 2, d = beyond(cx, cz);
      if (free(x, a, x + h.wide, b) && d < 860 && (h.h < 75 || R() < .5)) { put.push([h, cx, cz, h.south ? h.south !== face : R() < .5, d]); taken.push([x, a, x + h.wide, b]); } x += h.wide + (R() < .12 ? 5 : .1); }
  };
  // the blocks between two cross streets, cut by avenues
  const WEST = [-1000, -945, -832, -717, -602, -470], EAST = [710, 825, 940, 1055, 1170, 1230], HALF = 10;
  const cuts = (x0, x1, more) => { const X = [...WEST, ...EAST, ...more].filter(x => x > x0 && x < x1).sort((a, b) => a - b), o = []; let a = x0; for (const x of X) { o.push([a, x - HALF]); a = x + HALF; } o.push([a, x1]); return o.filter(c => c[1] - c[0] > 20); };
  const DEEP = [[-1079, -901], [-883, -705], [-687, -509], [-491, -313], [117, 295], [313, 491], [509, 687], [705, 883]];
  for (const [z0, z1] of DEEP) for (const [a, b] of cuts(-990, 1220, [-335, -200, -7, 115, 230, 430, 570].map(x => x === -7 ? 0 : x))) { row(lib.deep, a, b, z0, -1); row(lib.deep, a, b, z1, 1); }
  for (const [z, face] of [[-297, -1], [101, 1], [-216, 1], [-198, -1], [-118, 1], [-100, -1], [-9, 1], [9, -1]]) for (const [x0, x1] of [[-990, E.x0 - 2], [E.x1 + 2, 1220]]) for (const [a, b] of cuts(x0, x1, [])) row(lib.small, a, b, z, face);
  // the yards between the rows along the three streets: low houses at the back
  const low = n => lib.small.filter(h => h.long < n && h.h < 34), lowA = low(26), lowB = low(21.6); for (const [x0, x1] of [[-462, E.x0 - 2], [E.x1 + 2, 700]]) { row(lowA, x0, x1, -42, 1); row(lowB, x0, x1, -147, 1); }
  // one set of meshes for every eighth of the circle
  const W = [], T = []; for (let i = 0; i < SECTORS; i++) { W.push(new Heap); T.push(new Heap); }
  const sector = (x, z) => floor((atan2(z - MID[1], x - MID[0]) / PI + 1) * SECTORS / 2) % SECTORS;
  for (const [h, x, z, turn, d] of put) { const s = sector(x, z), ox = (h.x0 + h.x1) / 2, oz = (h.z0 + h.z1) / 2; W[s].add(h.g.w, h.w, turn, ox, oz, x, z); T[s].add(h.g.t, best(h, d < 110 ? 330 : d < 170 ? 190 : d < 380 ? 48 : 18), turn, ox, oz, x, z); }
  const green = street(city, view, R, E, beyond), L = []; for (let i = 0; i < SECTORS; i++) L.push([new Heap, new Heap]);
  for (const q of green) { const s = sector(q.x, q.z); L[s][0].add(q.t.cut, q.d < 120 ? q.t.leaves : q.t.leaves.filter((_, i) => i % 4 < 2), q.turn, q.t.x, q.t.z, q.x, q.z); T[s].add(q.t.base, q.t.trunk, q.turn, q.t.x, q.t.z, q.x, q.z); }
  // the far blocks of the map itself join in: all their walls, and the roofs of the small ones
  const every = m => Array.from({length: m.geometry.index.count / 3}, (_, i) => i * 3), take = (h, m) => { h.add(m, every(m), false, 0, 0, 0, 0); m.parent.remove(m); m.geometry.dispose(); };
  for (const b of city.blocks) { if (!/^(far|ring)/.test(b.n)) continue; const s = sector((b.box[0] + b.box[2]) / 2, (b.box[1] + b.box[3]) / 2); if (b.w) take(W[s], b.w); if (b.t && b.t.geometry.index.count < 1800) { take(T[s], b.t); view.blocks = view.blocks.filter(q => q.b !== b); } }
  const leaf = green[0] && green[0].t.cut;
  const w = city.blocks.find(b => b.w).w.material, t = city.blocks.find(b => b.t).t.material, M = []; for (let i = 0; i < SECTORS; i++) { if (W[i].n) M.push(W[i].mesh(w, 'outer walls')); if (T[i].n) M.push(T[i].mesh(t, 'outer roofs')); if (L[i][0].n) { const m = L[i][0].mesh(leaf.material, 'outer trees'); m.renderOrder = leaf.renderOrder; M.push(m); } }
  for (const m of M) city.group.add(m); view.outer = M; return {meshes: M, houses: put.length, tris: M.reduce((n, m) => n + m.geometry.index.count / 3, 0), put};
}
