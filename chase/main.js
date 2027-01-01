// Sky Unit: a police helicopter chase through the city of Croc About Town.
// Step 1 of 6: flying, one getaway car, the spotlight, winning and losing.
import * as THREE from 'three';
import {createCity} from '../city.js';
import {Air} from './air.js';
import {Getaway, starts} from './car.js';
import {Heli, Eye} from './heli.js';
import {AV, ST} from './roads.js';
import {hud} from './hud.js';
const {min, max, abs, hypot, atan2, random} = Math, $ = s => document.querySelector(s), qs = new URLSearchParams(location.search);

const FILL = 25, DRAIN = 60, LOSE = 10, REACH = 70, FAR = 130; // seconds to fill and to drain the bar, seconds out of sight, metres of the light, metres you can see
const g = window.S = {state: 'load', level: 1, capture: 0, lost: 0, time: 0, lit: false, seen: false, dist: 0, hurt: 0, end: '', last: {x: 0, z: 0}, LOSE};

// ---------------------------------------------------------------- picture, with the same fallback as the other game when frames stay slow
const cv = $('#c'), renderer = new THREE.WebGLRenderer({canvas: cv, antialias: true, powerPreference: 'high-performance'});
renderer.toneMapping = THREE.NeutralToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.info.autoReset = false;
const scene = new THREE.Scene, cam = new THREE.PerspectiveCamera(60, 1, .4, 1500), STEP = [1, .85, .72, .6], tier = qs.get('quality') === 'high' ? 'high' : 'low'; let st = 0;
function size() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(max(.6, min(devicePixelRatio || 1, tier === 'high' ? 2 : 1.25) * STEP[st])); renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 74 : 60; cam.updateProjectionMatrix(); }
addEventListener('resize', size);

// ---------------------------------------------------------------- keys and mouse
const keys = new Set, on = (...k) => k.some(c => keys.has(c)) ? 1 : 0;
const FLYKEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'Space', 'ShiftLeft', 'ShiftRight', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.code, flying = g.state === 'play' || g.state === 'won' || g.state === 'landing';
  if (FLYKEYS.has(k) && (flying || (k === 'Space' && g.state === 'over'))) e.preventDefault(); // Space may still be held when the result comes up
  if (e.repeat) return; keys.add(k);
  if (k === 'Escape') { if (flying) pause(); else if (g.state === 'paused') resume(); }
  else if (k === 'KeyR' && (flying || g.state === 'paused' || g.state === 'over')) begin();
  else if (k === 'KeyP') hud.fps(hud.fpsOn ? '' : 'Measuring'); // frame rate, draw calls, triangles
});
addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'Space' && g.state === 'over') e.preventDefault(); });
addEventListener('blur', () => { keys.clear(); if (g.state === 'play' && !qs.get('manual')) pause(); });
let ptr = null; cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptr = [e.pointerId, e.clientX, e.clientY]; });
cv.addEventListener('pointermove', e => { if (!ptr || ptr[0] !== e.pointerId || !g.eye) return; const k = 3.2 / innerHeight; g.eye.drag((e.clientX - ptr[1]) * k, (e.clientY - ptr[2]) * k); ptr[1] = e.clientX; ptr[2] = e.clientY; });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => ptr = null);
const input = () => ({go: on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown'), turn: on('KeyA', 'ArrowLeft') - on('KeyD', 'ArrowRight'), side: on('KeyE') - on('KeyQ'), lift: on('Space') - on('ShiftLeft', 'ShiftRight')});
const STILL = {go: 0, turn: 0, side: 0, lift: 0};

// ---------------------------------------------------------------- a chase from start to end
const speed = l => min(20, 12 + l); // 13 m/s in the first chase, 1 m/s more in each one after it
// car and helicopter on the same road, the car in sight but out of reach of the light, both with free room around them
function place() {
  const all = starts(), {heli, car, air, city} = g;
  for (let n = 0; n < 200; n++) {
    const a = all[random() * all.length | 0], [hx, hz] = [[0, -1], [1, 0], [0, 1], [-1, 0]][a.d], h = {x: a.x - hx * 45, y: 35, z: a.z - hz * 45}, c = {x: a.x + hx * 50, y: .9, z: a.z + hz * 50};
    if (n < 150 && (air.inside(h.x, h.y, h.z, 8) || air.clip(h, c, 1) < 1 || city.traffic.cars.some(t => hypot(t.x - c.x, t.z - c.z) < 13))) continue;
    car.start(a.n, a.d, 47, speed(g.level)); heli.put(h.x, h.y, h.z, atan2(-hx, -hz)); return;
  }
}
function begin() {
  place(); Object.assign(g, {state: 'play', capture: 0, lost: 0, time: 0, hurt: 0, end: '', wait: 0}); g.last = {x: g.car.x, z: g.car.z}; keys.clear();
  g.eye.snap(); hud.page(''); hud.show(true); hud.keysDim(false); watch(0); cv.focus({preventScroll: true});
}
function pause() { g.back = g.state; g.state = 'paused'; hud.show(false); hud.paused(resume, begin); }
function resume() { g.state = g.back; keys.clear(); hud.page(''); hud.show(true); cv.focus({preventScroll: true}); }
function finish(end) { g.end = end; g.state = 'over'; hud.show(false); hud.result(g, () => { if (end === 'won') g.level++; begin(); }); }

// can the light reach the car, and can the crew see it at all?
const eyeTo = {x: 0, y: .9, z: 0};
function watch() {
  const L = g.heli.lamp, c = g.car; eyeTo.x = c.x; eyeTo.z = c.z; g.dist = hypot(L.x - c.x, L.y - .9, L.z - c.z);
  g.seen = g.dist < FAR && g.air.sees(L, eyeTo); g.lit = g.seen && g.dist <= REACH; if (g.seen) { g.last.x = c.x; g.last.z = c.z; }
}
function rules(dt) {
  const {heli, car} = g; g.hurt = max(0, g.hurt - dt * 1.6); if (heli.bumped) { g.hurt = heli.bumped > 10 ? .95 : .6; g.eye.shake = heli.bumped > 10 ? .7 : .4; }
  if (g.state === 'landing') { if (heli.down && (g.wait += dt) > 1.1) finish('damage'); return; }
  if (g.state === 'won') { if (car.v === 0 && (g.wait += dt) > 1.6) finish('won'); return; }
  g.time += dt; if (g.time > 14) hud.keysDim(true); watch();
  g.capture = g.lit ? min(1, g.capture + dt / FILL) : max(0, g.capture - dt / DRAIN); g.lost = g.seen ? 0 : g.lost + dt;
  if (heli.health <= 0) { g.state = 'landing'; g.lit = false; heli.startLanding(g.pads); g.city.traffic.extra.push(g.parked); }
  else if (g.capture >= 1) { g.state = 'won'; g.lost = 0; car.pullOver(); }
  else if (g.lost >= LOSE) finish('escape');
}

// ---------------------------------------------------------------- room for the helicopter: what nobody can see is not drawn (normal quality)
// Small things in far streets: from low down houses stand before them, from high up they are specks in the haze. In very full views the distance shrinks.
const low = []; let lk = 1, tight = 1, box = null;
function save(dt) {
  if ((lk += dt) < .2) return; lk = 0; const p = cam.position, n = renderer.info.render.triangles; tight = min(1, max(.5, tight + (n > 480000 ? -.12 : n > 465000 ? -.05 : n < 440000 ? .03 : 0)));
  const R = (160 + 2.2 * max(0, p.y - 20)) * tight; for (const o of low) o.m.layers.mask = hypot(o.x - p.x, o.z - p.z) - o.r > R ? 0 : 1;
  if (box && hypot(box.x - focus.x, box.z - focus.z) > 8) shadowBoxes();
}
// The city throws the shadows of houses with plain boxes. Only boxes whose shadow can reach the car are needed, and only in the shadow picture
function shadowBoxes() {
  const s = g.city.sun, dx = s.position.x - s.target.position.x, dy = s.position.y - s.target.position.y, dz = s.position.z - s.target.position.z, h = hypot(dx, dz), far = h / max(.05 * h, dy), I = box.g.index.array, F = [0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 4, 5, 0, 5, 1, 1, 5, 6, 1, 6, 2, 2, 6, 7, 2, 7, 3, 3, 7, 4, 3, 4, 0]; let n = 0; box.x = focus.x; box.z = focus.z;
  g.city.buildings.forEach((b, i) => { const x = max(b[0] - focus.x, focus.x - b[3], 0), z = max(b[2] - focus.z, focus.z - b[5], 0); if (hypot(x, z) < 34 + b[4] * far) for (const k of F) I[n++] = i * 8 + k; }); box.n = n; box.g.index.needsUpdate = true;
}
function thin(city) {
  const b = new THREE.Box3; city.group.traverse(m => { if (!m.isMesh || !m.frustumCulled || m.material.transparent) return; b.setFromObject(m); const r = hypot(b.max.x - b.min.x, b.max.z - b.min.z) / 2; if (b.max.y < 13 && r > .5 && r < 32) low.push({m, x: (b.max.x + b.min.x) / 2, z: (b.max.z + b.min.z) / 2, r}); });
  const old = city.group.getObjectByName('shadow proxy'); if (!old) return;
  const P = []; for (const q of city.buildings) { const [x0, y0, z0, x1, y1, z1] = [q[0] + .35, q[1] - .1, q[2] + .35, q[3] - .35, q[4] - .05, q[5] - .35]; P.push(x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1, x0, y1, z0, x1, y1, z0, x1, y1, z1, x0, y1, z1); }
  const G = new THREE.BufferGeometry; G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); G.setIndex(new THREE.BufferAttribute(new Uint16Array(city.buildings.length * 36), 1).setUsage(THREE.DynamicDrawUsage)); G.setDrawRange(0, 0);
  const m = new THREE.Mesh(G, new THREE.MeshBasicMaterial({colorWrite: false, depthWrite: false})); m.castShadow = true; m.frustumCulled = false; m.onBeforeShadow = () => G.setDrawRange(0, box.n); m.onAfterShadow = () => G.setDrawRange(0, 0); box = {g: G, n: 0, x: 1e9, z: 0}; old.castShadow = old.visible = false; scene.add(m);
}

let mk = 0; const V = new THREE.Vector3, focus = {x: 0, y: 40, z: 0};
export function step(dt) {
  const {city, heli, car, eye} = g, s = g.state; if (s === 'paused' || s === 'load') return;
  heli.copter.detail(s === 'title' ? 0 : 1); if (s === 'title') { const a = heli.time * .16 + 1.1; heli.update(dt, STILL); car.update(dt); const mx = heli.pos.x + Math.sin(heli.yaw) * 1.9, mz = heli.pos.z + Math.cos(heli.yaw) * 1.9, r = cam.aspect > 1 ? 13.5 : 17; cam.position.set(mx + Math.sin(a) * r, heli.pos.y + 1.7, mz + Math.cos(a) * r); cam.rotation.set(cam.aspect > 1 ? -.1 : -.3, a + (cam.aspect > 1 ? .31 : 0), 0, 'YXZ'); cam.updateMatrixWorld(); watch(); }
  else { heli.update(dt, s === 'play' || s === 'won' ? input() : STILL); car.update(dt); if (s !== 'over') rules(dt); else if (g.end === 'won') watch(); }
  if (heli.land) Object.assign(g.parked, {x: heli.pos.x, z: heli.pos.z, fx: -Math.sin(heli.yaw), fz: -Math.cos(heli.yaw)}); else { const l = city.traffic.extra, i = l.indexOf(g.parked); if (i >= 0) l.splice(i, 1); }
  if (s !== 'title') eye.update(dt, heli, heli.land ? null : g.lost < 3 ? g.last : null);
  heli.shine(dt, car, g.lit); car.mark.material.color.set(g.lit ? '#ffe45c' : '#ff1f8f'); car.mark.visible = g.state !== 'over' || g.end === 'won';
  focus.x = car.x; focus.z = car.z; city.update(dt, cam, focus); if (tier === 'low') save(dt);
  if (g.state !== 'title') { hud.play(g); hud.arrow(g, cam, V); if ((mk += dt) > .05) { mk = 0; hud.mini(g); } }
}
export function draw() { renderer.info.reset(); renderer.render(scene, cam); }

let last = 0, fa = 0, fn = 0, slow = 0, warm = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = last ? (now - last) / 1000 : 0; last = now; if (dt <= 0 || dt > 1.5) return; step(min(dt, .05)); draw(); fa += dt; fn++; warm += dt;
  if (fa > 1) { const f = fn / fa, i = renderer.info.render; if (hud.fpsOn) hud.fps(`${f.toFixed(0)} fps\n${i.calls} draw calls\n${i.triangles / 1000 | 0}k triangles`); if (warm > 6 && !document.hidden) { slow = f < 38 ? slow + 1 : 0; if (slow > 2 && st < 3) { slow = 0; st++; size(); } } fa = fn = 0; }
}

(async () => {
  size(); createCity.smallArt = matchMedia('(pointer:coarse)').matches && min(screen.width, screen.height) < 900;
  const city = g.city = await createCity(scene, renderer, tier, (p, l) => hud.progress(p * .97, l === 'Ready' ? 'Starting the rotor' : l)); cam.far = city.recommended.far; cam.updateProjectionMatrix(); city.liveShadows = 'always';
  if (tier === 'low') thin(city);
  const air = g.air = new Air(city, renderer); g.heli = new Heli(air, scene, renderer, tier === 'high'); g.car = new Getaway(city, scene); g.eye = new Eye(cam, air); hud.plan(city);
  // places for an emergency landing: the middle of every avenue and street, well away from the junctions
  g.pads = []; const clear = (x, z) => !AV.some(a => ST.some(s => abs(x - a) < 17 && abs(z - s) < 17)) && hypot(x - 115, z + 109) > 46; for (const a of AV) for (let z = -285; z < 90; z += 4) if (clear(a, z)) g.pads.push({x: a, z}); for (const s of ST) for (let x = -88; x < 320; x += 4) if (clear(x, s) && !(s === 0 && x > 115 && x < 230)) g.pads.push({x, z: s});
  g.parked = {hl: 5.5, hw: 2.4, v: 0, x: 0, z: 0, fx: 0, fz: 1, id: -2, path: null};
  place(); g.state = 'title'; Object.assign(g, {THREE, renderer, scene, cam, step, draw, begin, keys, hud}); step(.016); step(.016); draw(); hud.title(begin);
  if (!qs.get('manual')) requestAnimationFrame(frame); window.ready = true;
})().catch(e => { console.error(e); hud.progress(0, 'Could not start: ' + e.message); });
