// The police helicopter: how it flies, bumps, lands, and its light. The machine itself is in copter/.
import * as THREE from 'three';
import {Copter} from './copter/index.js';
const {min, max, abs, sin, cos, hypot, atan2, exp, PI} = Math;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, near = (a, b, d) => a + clamp(b - a, -d, d), damp = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt));
export const wrap = a => atan2(sin(a), cos(a));
export const FLY = {top: 24, back: 12, side: 14, climb: 9, low: 12, high: 75, r: 5, down: 1.55, up: 1.7, tail: 6.5, reach: 70, hard: 6, soft: 26};

const SH = {n: 10, half: 7.4, mid: 1.6}; // the shadow: squares per side, half its size, its middle behind the mast

export class Heli {
  constructor(air, scene, renderer, hi = false) {
    this.air = air; this.group = new THREE.Group; this.group.rotation.order = 'YXZ'; scene.add(this.group);
    this.v = new THREE.Vector3; this.pos = new THREE.Vector3; this.safe = new THREE.Vector3; this.lamp = new THREE.Vector3;
    this.build(scene, renderer, hi); this.buildLight(scene);
  }

  build(scene, renderer, hi) {
    const C = this.copter = new Copter(renderer, {hi}); C.group.position.y = -FLY.down; this.group.add(C.group); // the model stands on its skids; flying works with a point in the middle of the cabin, under the mast
    // the shadow below: its own outline from above, in small squares that each lie on whatever is under them. Shows how high you are and what you are over
    const n = SH.n, g = new THREE.BufferGeometry, uv = [], id = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const k = uv.length / 2; for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) uv.push((i + a) / n, 1 - (j + b) / n); id.push(k, k + 2, k + 1, k, k + 3, k + 2); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * n * 12), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(id);
    this.shade = new THREE.Mesh(g, new THREE.ShaderMaterial({transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, uniforms: {t: {value: C.shadow}, k: {value: .4}, soft: {value: 1}}, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform sampler2D t;uniform float k,soft;void main(){float r=length((v-vec2(.5,.608))*vec2(14.8)),rotor=.16*(1.-smoothstep(4.6,5.6,r));gl_FragColor=vec4(0.,0.,0.,k*max(texture2D(t,v,soft).r,rotor));}'}));
    this.shade.frustumCulled = false; this.shade.renderOrder = 39; scene.add(this.shade);
  }
  drape(f) { // f: height of the ground right below
    const n = SH.n, P = this.shade.geometry.attributes.position, A = P.array, s = sin(this.yaw), c = cos(this.yaw), w = SH.half * 2 / n, p = this.pos; let k = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = -SH.half + i * w, b = SH.mid - SH.half + j * w, x0 = a + w / 2, z0 = b + w / 2, y = this.air.floor(p.x + x0 * c + z0 * s, p.z - x0 * s + z0 * c, .05, p.y) + .05; for (const [u, v] of [[a, b], [a + w, b], [a + w, b + w], [a, b + w]]) { A[k++] = p.x + u * c + v * s; A[k++] = y; A[k++] = p.z - u * s + v * c; } }
    P.needsUpdate = true; const h = clamp((p.y - f) / 60, 0, 1), U = this.shade.material.uniforms; U.soft.value = .5 + 2.6 * h; U.k.value = .5 - .24 * h;
  }
  buildLight(scene) {
    const fade = `varying float h;void main(){h=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
    const cone = new THREE.CylinderGeometry(1, .045, 1, 40, 1, true); cone.translate(0, .5, 0); // from the lamp (0) to the ground (1)
    this.beam = new THREE.Mesh(cone, new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: {k: {value: .2}}, vertexShader: fade, fragmentShader: 'varying float h;uniform float k;void main(){gl_FragColor=vec4(vec3(1.,.93,.7)*k*(1.-.8*h),1.);}'}));
    const d = document.createElement('canvas'); d.width = d.height = 128; const g = d.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(.62, '#d8d8d8'); r.addColorStop(.86, '#5a5a5a'); r.addColorStop(1, '#000'); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    this.pool = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(d), color: '#ffe9a8', transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -10}));
    this.pool.rotation.x = -PI / 2; this.beam.frustumCulled = false; this.beam.renderOrder = 42; this.pool.renderOrder = 40;
    scene.add(this.beam, this.pool); this.aim = new THREE.Vector3;
  }

  put(x, y, z, yaw) {
    this.pos.set(x, y, z); this.safe.copy(this.pos); this.v.set(0, 0, 0); this.yaw = this.safeYaw = yaw; this.spin = 0;
    Object.assign(this, {health: 100, tiltX: 0, tiltZ: 0, cool: 0, daze: 0, bumped: 0, bumps: 0, near: 0, land: null, down: false, time: this.time || 0, rpm: 1}); this.pose(0);
  }
  get speed() { return hypot(this.v.x, this.v.z); }

  // i: {go, side, turn, lift} each from -1 to 1
  update(dt, i) {
    this.time += dt; this.cool -= dt; this.daze -= dt; this.bumped = 0;
    if (this.land) this.landing(dt); else this.fly(dt, i);
    this.pose(dt);
  }
  fly(dt, i) {
    const F = FLY, p = this.pos, v = this.v, E = this.air.edge;
    this.spin = damp(this.spin, i.turn * 1.75, 6, dt); this.yaw = wrap(this.yaw + this.spin * dt);
    const fx = -sin(this.yaw), fz = -cos(this.yaw); let f = i.go * (i.go > 0 ? F.top : F.back), s = i.side * F.side; const l = hypot(f, s); if (l > F.top) { f *= F.top / l; s *= F.top / l; }
    const tx = fx * f - fz * s, tz = fz * f + fx * s, free = this.daze > 0 ? .15 : 1;
    let ax = (tx - v.x) * 1.5, az = (tz - v.z) * 1.5; const a = hypot(ax, az), lim = (l > .1 ? 12.5 : 14) * free; if (a > lim) { ax *= lim / a; az *= lim / a; }
    // the edge of the city: first a warning, then a push that grows until nobody gets further
    const pen = [E.x0 + F.hard + F.soft - p.x, p.x - (E.x1 - F.hard - F.soft), E.z0 + F.hard + F.soft - p.z, p.z - (E.z1 - F.hard - F.soft)].map(q => clamp(q / F.soft, 0, 1)), push = q => q * q * 30;
    ax += push(pen[0]) - push(pen[1]); az += push(pen[2]) - push(pen[3]); this.near = max(...pen);
    v.x += ax * dt; v.z += az * dt;
    const room = q => (1 - q) * F.soft * 1.3; v.x = clamp(v.x, -room(pen[0]), room(pen[1])); v.z = clamp(v.z, -room(pen[2]), room(pen[3]));
    v.y = near(v.y, i.lift * F.climb * free, 13 * dt); v.y = clamp(v.y, min(0, (F.low - p.y) * 1.8), max(0, (F.high - p.y) * 1.8));
    this.ax = ax * fx + az * fz; this.as = ax * -fz + az * fx;
    const n = max(1, Math.ceil(dt * 60)); for (let k = 0; k < n; k++) { p.addScaledVector(v, dt / n); this.touch(); }
    p.x = clamp(p.x, E.x0 + F.hard, E.x1 - F.hard); p.z = clamp(p.z, E.z0 + F.hard, E.z1 - F.hard);
  }
  // solid things: pushed out, thrown back a little, hurt if it was quick. Two shapes: a disc as wide as the rotor, and the end of the tail
  solid(p, yaw, slack = 0) {
    const F = FLY, a = this.air.push(p, F.r - slack, F.down - slack, F.up - slack), sx = sin(yaw) * F.tail, sz = cos(yaw) * F.tail, q = {x: p.x + sx, y: p.y + .5, z: p.z + sz}, b = this.air.push(q, .9 - slack, .9 - slack, 1 - slack);
    if (b) { p.x = q.x - sx; p.y = q.y - .5; p.z = q.z - sz; } return a && b ? {x: a.x + b.x, y: a.y + b.y, z: a.z + b.z} : a || b;
  }
  touch() {
    const p = this.pos, v = this.v, m = this.solid(p, this.yaw);
    if (!m) { this.safe.copy(p); this.safeYaw = this.yaw; return; }
    const l = hypot(m.x, m.y, m.z); if (l > 1e-6) {
      const nx = m.x / l, ny = m.y / l, nz = m.z / l, into = -(v.x * nx + v.y * ny + v.z * nz);
      if (into > 0) { const k = into * 1.35 + (into > 1.5 ? 2 : 0); v.x += nx * k; v.y += ny * k; v.z += nz * k; }
      if (into > 1.5 && this.cool <= 0) { const hurt = into > 11 ? 30 : 10; this.health = max(0, this.health - hurt); this.cool = .9; this.daze = .3; this.bumped = hurt; this.bumps++; }
    }
    // squeezed between two boxes: back to the last free spot
    const q = {x: p.x, y: p.y, z: p.z}; if (this.solid(q, this.yaw, .05)) { p.copy(this.safe); this.yaw = this.safeYaw; this.spin *= -.3; v.multiplyScalar(-.3); }
  }

  // ---- out of health: straight down on a roof, or down to the middle of the nearest road
  startLanding(roads) {
    const p = this.pos, F = FLY; let best = null, bd = 34;
    for (const q of roads) { const d = hypot(q.x - p.x, q.z - p.z); if (d < bd && this.air.clip(p, {x: q.x, y: p.y, z: q.z}, F.r - .2) >= 1) { bd = d; best = q; } }
    const x = best ? best.x : p.x, z = best ? best.z : p.z; this.land = {x, z, y: this.air.floor(x, z, 1.5, p.y) + F.down, road: !!best};
  }
  landing(dt) {
    const p = this.pos, v = this.v, L = this.land, dx = L.x - p.x, dz = L.z - p.z, d = hypot(dx, dz), h = p.y - L.y;
    const s = min(7, d * .9); v.x = damp(v.x, d > .05 ? dx / d * s : 0, 3, dt); v.z = damp(v.z, d > .05 ? dz / d * s : 0, 3, dt);
    v.y = damp(v.y, -(d > 3 ? min(3, h * .3) : clamp(h * .75, .5, 8)), 2.5, dt); this.spin = damp(this.spin, 0, 2, dt); this.yaw += this.spin * dt; this.ax = this.as = 0;
    p.addScaledVector(v, dt); this.health = 0;
    if (p.y <= L.y) { p.y = L.y; v.set(0, 0, 0); this.down = true; } if (this.down) this.rpm = damp(this.rpm, .12, .8, dt);
  }

  pose(dt) {
    const G = this.group, p = this.pos, v = this.v, fx = -sin(this.yaw), fz = -cos(this.yaw), vf = v.x * fx + v.z * fz, vs = v.x * -fz + v.z * fx, g = this.down ? 0 : 1;
    this.tiltX = damp(this.tiltX, g * clamp(-vf / 24 * .2 - (this.ax || 0) * .013, -.42, .36), 5, dt); // nose down to go, up to stop
    this.tiltZ = damp(this.tiltZ, g * clamp(-vs / 14 * .18 - (this.as || 0) * .012 + this.spin * vf * .0075, -.5, .5), 5, dt);
    G.position.set(p.x, p.y + g * .12 * sin(this.time * 1.7), p.z); G.rotation.set(this.tiltX, this.yaw, this.tiltZ);
    this.copter.update(dt, this.rpm, this.time, innerHeight); this.drape(this.air.floor(p.x, p.z, .6, p.y));
    G.updateMatrixWorld(); this.copter.lamp.getWorldPosition(this.lamp);
  }
  // the light turns to the car when it can reach it, otherwise it sweeps the ground ahead
  shine(dt, car, lit) {
    const L = this.lamp, t = new THREE.Vector3;
    if (lit) t.set(car.x, -.1, car.z);
    else { const a = this.yaw + .35 * sin(this.time * .9), q = {x: L.x - sin(a) * 90, y: L.y - 90, z: L.z - cos(a) * 90}, k = this.air.clip(L, q, 0); t.set(L.x + (q.x - L.x) * k, max(-.1, L.y + (q.y - L.y) * k), L.z + (q.z - L.z) * k); if (L.y - 90 * k < 0) { const e = (L.y + .1) / 90; t.set(L.x + (q.x - L.x) * e, -.1, L.z + (q.z - L.z) * e); } }
    if (!this.aimed) { this.aim.copy(t); this.aimed = 1; } this.aim.lerp(t, 1 - exp(-(lit ? 16 : 5) * dt));
    const A = this.aim, d = max(1, L.distanceTo(A)), r = lit ? 4.4 : 3.2, on = this.land ? 0 : 1;
    this.copter.aim(this.copter.group.worldToLocal(t.copy(A))); this.copter.lamp.updateMatrixWorld();
    this.beam.position.copy(L).addScaledVector(t.copy(A).sub(L).normalize(), .2); this.beam.scale.set(r, d, r); this.beam.quaternion.setFromUnitVectors(UP, t.copy(A).sub(L).normalize());
    this.beam.material.uniforms.k.value = (lit ? .30 : .13) * on; this.pool.position.set(A.x, A.y + .06, A.z); this.pool.scale.setScalar(r * 1.15); this.pool.material.opacity = (lit ? .85 : .3) * on;
  }
}
const UP = new THREE.Vector3(0, 1, 0);

// ---- the camera: behind and above, leaning towards the car, and never inside a building.
// The helicopter sits above the line from the camera to the car, so it does not cover what you are chasing.
const ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export class Eye {
  constructor(cam, air) { this.cam = cam; this.air = air; cam.rotation.order = 'YXZ'; this.snap(); }
  snap() { this.first = true; this.part = 1; this.free = 0; this.look = [0, 0]; this.shake = 0; }
  drag(dx, dy) { this.free = 1.6; this.look[0] = wrap(this.look[0] - dx); this.look[1] = clamp(this.look[1] + dy, -.5, 1.1); }
  spotFor(h, yaw, rise, d) { const c = cos(rise); return {x: h.x + sin(yaw) * c * d, y: h.y + sin(rise) * d, z: h.z + cos(yaw) * c * d}; }
  update(dt, heli, car) { // car: the spot on the road to lean towards, or null
    const h = heli.pos, one = this.first, to = (k, v, r) => this[k] = one ? v : damp(this[k], v, r, dt);
    if ((this.free -= dt) <= 0) { this.look[0] = damp(this.look[0], 0, 2.6, dt); this.look[1] = damp(this.look[1], 0, 2.6, dt); }
    let lean = 0, steep = 0, l = 0;
    if (car) { const dx = car.x - h.x, dz = car.z - h.z, a = wrap(atan2(-dx, -dz) - heli.yaw); l = hypot(dx, dz); const down = atan2(h.y, l), k = clamp((3 - abs(a)) / 1.1, 0, 1) * clamp(l / 14, 0, 1);
      steep = ss(.75, 1.4, down); if (a * this.part < -.25) this.part = -this.part; // flying low the car is straight behind the helicopter: step a little to the side
      lean = (clamp(a * .55, -.7, .7) - this.part * .34 * (1 - ss(.45, .68, down))) * k; }
    this.yaw = one ? heli.yaw : wrap(this.yaw + wrap(heli.yaw - this.yaw) * (1 - exp(-4.5 * dt)));
    const yaw = this.yaw + to('lean', lean, 2.2) + this.look[0], rise = clamp(to('rise', .24 + .36 * steep, 2) + this.look[1], -.3, 1.4), D = 16.5;
    // a wall behind: look from higher up, in the worst case from straight above
    let up = 0, got = -1; for (const e of [0, .2, .42, .7, 1, 1.25]) { const t = this.air.clip(h, this.spotFor(h, yaw, min(1.48, rise + e), D), .7); if (t > got + .02) { got = t; up = e; } if (t * D > 11.5) break; }
    const high = min(1.48, rise + to('up', up, up > (this.up || 0) ? 9 : 2.2)), q = this.spotFor(h, yaw, high, D), t = this.air.clip(h, q, .7); this.t = one ? t : min(t, damp(this.t, t, 3, dt));
    const P = this.cam.position; P.set(h.x + (q.x - h.x) * this.t, h.y + (q.y - h.y) * this.t, h.z + (q.z - h.z) * this.t);
    // look between the helicopter and the car
    const mid = car ? high + (atan2(P.y, hypot(car.x - P.x, car.z - P.z)) - high) * .55 : high + .1; to('pitch', clamp(mid, max(.1, high - .3), high + .42), 3.5);
    this.shake = max(0, this.shake - dt); const w = this.shake * .09; this.cam.rotation.set(-clamp(this.pitch, high - .5, high + .45) + w * sin(heli.time * 71), yaw + w * sin(heli.time * 53), 0); this.cam.updateMatrixWorld(); this.first = false;
  }
}
