// The getaway car, and how the city's traffic makes way for it.
import * as THREE from 'three';
import {Rail, Ground, next, spot, exits, isFalls, against} from './roads.js';
const {min, max, abs, floor, sin, cos, sqrt, hypot, atan2, exp, random} = Math;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, near = (a, b, d) => a + clamp(b - a, -d, d);
export const PINK = '#ff1f8f', ROAD = -.15;
const HL = 2.43, HW = .92; // half length and half width of the car

// how deep two cars stand in each other, 0 when they do not touch
export function touching(a, b) {
  const dx = b.x - a.x, dz = b.z - a.z; if (dx * dx + dz * dz > (a.hl + b.hl + 2) ** 2) return 0;
  const c = abs(a.fx * b.fx + a.fz * b.fz), s = sqrt(max(0, 1 - c * c));
  return max(0, min(a.hl + b.hl * c + b.hw * s - abs(dx * a.fx + dz * a.fz), a.hw + b.hl * s + b.hw * c - abs(dx * a.fz - dz * a.fx),
    b.hl + a.hl * c + a.hw * s - abs(dx * b.fx + dz * b.fz), b.hw + a.hl * s + a.hw * c - abs(dx * b.fz - dz * b.fx)));
}

export class Getaway {
  constructor(city, scene) {
    this.city = city; this.traffic = city.traffic; this.ground = new Ground(city);
    // the city's own sedan, drawn by us so that it is never left out
    const set = city.fleet.sets.sedan, m = this.mesh = new THREE.InstancedMesh(set.hi.geometry, city.materials.solid, 1);
    m.setColorAt(0, new THREE.Color(PINK)); m.setMatrixAt(0, new THREE.Matrix4); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true;
    this.body = new THREE.Group; this.body.rotation.order = 'YXZ'; this.body.add(m); scene.add(this.body);
    this.mark = new THREE.Mesh(new THREE.ConeGeometry(1.25, 2.1, 4), new THREE.MeshBasicMaterial({color: PINK, fog: false, toneMapped: false}));
    this.mark.rotation.x = Math.PI; scene.add(this.mark);
    // how the traffic sees it: one more car that it must not hit
    Object.assign(this, {x: 0, z: 0, ry: 0, fx: 0, fz: 1, hl: HL, hw: HW, id: -1, type: 'getaway', path: null, t: 0});
    this.traffic.extra.push(this);
    const plain = this.traffic.update.bind(this.traffic);
    this.traffic.update = (dt, clock, f, sig) => { const busy = plain(dt, clock, f, sig); this.makeWay(min(dt, .1)); return busy; };
    this.O = new THREE.Object3D;
  }

  // a fresh car on a straight road, `at` metres after junction n in direction d
  start(n, d, at, top) {
    this.rail = new Rail(n, d, at, (n, d, ways) => this.choose(n, d, ways), this.ground);
    Object.assign(this, {s: 3, v: top * .6, top, off: 0, want: 0, lean: 0, roll: 0, still: 0, back: 0, bold: 0, over: false, halt: 0, rescued: 0, turns: 0, jam: 0, wait: 99, close: [], stuckX: 1e9, stuckZ: 0, think: 0, hit: 99, hitV: 0});
    this.place(0);
  }
  choose(n, d, ways) { // straight on is a little less likely than a turn, the wrong way down a one-way street less again, the dead end is rare
    this.turns++;
    const w = ways.map(e => (e === d ? .8 : 1) * (against(n, e) ? .4 : 1) * (exits(next(n, e)).length === 1 ? .35 : 1));
    let r = random() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < ways.length; i++) if ((r -= w[i]) <= 0) return ways[i];
    return ways[0];
  }
  pullOver() { this.over = true; }

  update(dt) {
    this.t += dt; const R = this.rail;
    while (R.p.length - this.s < 46) R.grow();
    this.s -= R.trim(this.s);
    if ((this.think -= dt) <= 0) { this.think = .08; this.plan(); }
    const q = R.at(this.s + 1);
    let goal = min(this.top, q.v, this.wait);
    if (this.over) { goal = 0; this.want = q.hi; }
    else if (this.hit < 60) goal = min(goal, max(0, this.hitV) + sqrt(2 * 7 * max(0, this.hit - 1.2 - min(5, abs(this.want - this.off) * 1.6))));
    // stuck for two seconds: back up a little, then squeeze past
    if (!this.over) {
      this.still = this.v < .8 && this.back <= 0 ? this.still + dt : 0;
      if (this.still > 2) { this.still = 0; this.back = this.clearBehind() ? 1.1 : .01; this.bold = 4; this.rescued++;
        // stuck again in the same place: the queue ahead backs up
        if (hypot(this.x - this.stuckX, this.z - this.stuckZ) < 14) this.jam = 7; this.stuckX = this.x; this.stuckZ = this.z; }
      this.bold -= dt; this.jam -= dt;
    }
    if (this.back > 0) { this.back -= dt; this.v = near(this.v, -3.4, 9 * dt); }
    else this.v = goal > this.v ? min(goal, this.v + (5.2 + (this.v < 6 ? 2.5 : 0)) * dt) : max(goal, this.v - (this.over && this.hit > 12 ? 5 : 9.5) * dt);
    if (abs(this.v) < .02 && goal === 0) this.v = 0;
    this.s = max(0, this.s + this.v * dt);
    const rate = clamp(abs(this.v) * .34, this.still > .3 ? .7 : 0, 4.6), o = this.off, t = clamp(this.want, q.lo, q.hi);
    this.off = near(o, t, max(rate, o < q.lo || o > q.hi ? 2 : 0) * dt);
    // never steer into a car that is beside us
    if (this.off !== o && o >= q.lo - .1 && o <= q.hi + .1) {
      const at = f => ({x: q.x - q.hz * f, z: q.z + q.hx * f, fx: this.fx, fz: this.fz, hl: HL + .1, hw: HW + .1}), a = at(o), b = at(this.off);
      for (const c of this.close) if (touching(b, c) > touching(a, c) + .001) { this.off = o; break; }
    }
    this.side = dt ? (this.off - o) / dt : 0;
    this.place(dt);
  }
  place(dt) {
    const q = this.rail.at(this.s), nx = -q.hz, nz = q.hx, k = dt ? 1 - exp(-9 * dt) : 1;
    const x = q.x + nx * this.off, z = q.z + nz * this.off, slip = this.v > 1 ? atan2(this.side || 0, this.v) : 0;
    this.lean += (slip - this.lean) * k;
    const ry = atan2(q.hx, q.hz) - this.lean, turn = dt ? Math.atan2(sin(ry - this.ry), cos(ry - this.ry)) / dt : 0;
    this.roll += (clamp(turn * this.v * .006, -.07, .07) - this.roll) * k;
    this.x = x; this.z = z; this.ry = ry; this.fx = sin(ry); this.fz = cos(ry);
    this.body.position.set(x, ROAD, z); this.body.rotation.set(0, ry, this.roll);
    this.mark.position.set(x, 5.4 + .35 * sin(this.t * 5), z); this.mark.rotation.y = this.t * 2.4;
  }

  // ---- looking ahead: which line past the other cars stays free the longest?
  plan() {
    const R = this.rail, v = max(this.v, 3), reach = floor(clamp(8 + v * 1.9, 14, 42)), m = this.bold > 0 ? .06 : .32;
    const q0 = R.p[this.s | 0], q1 = R.p[min(R.p.length - 1, (this.s | 0) + 13)], bend = q0.hx * q1.hz - q0.hz * q1.hx; this.wait = 99; this.close.length = 0;
    const cars = []; for (const c of this.traffic.cars) if (abs(c.x - this.x) < 56 && abs(c.z - this.z) < 56) {
      const dx = c.x - this.x, dz = c.z - this.z, k = abs(c.fx * this.fx + c.fz * this.fz); cars.push(c); if (dx * dx + dz * dz < 130) this.close.push(c);
      // a moving car beside us on the inside of the bend goes first
      const al = dx * this.fx + dz * this.fz, la = dz * this.fx - dx * this.fz;
      if (abs(bend) > .25 && c.v > 1.5 && al > -7.5 && al < 6 && la * bend > 0 && abs(la) < 6 && c.fx * this.fx + c.fz * this.fz > .75) this.wait = min(this.wait, max(1.5, c.v - 3.5));
      c.tail = k > .75 && al < -2 && abs(la) < c.hw + HW - .2; // right behind us: driving on makes room
    }
    const walls = []; // per metre ahead: [from, to, speed of that car along our way]
    for (let u = 0; u <= reach; u++) {
      const q = R.p[min(R.p.length - 1, (this.s | 0) + u)], w = [q.lo, q.hi], t = u / v; walls.push(w);
      for (const c of cars) {
        const k = min(t, 1.6) * c.v, rx = c.x + c.fx * k - q.x, rz = c.z + c.fz * k - q.z; if (abs(rx) > 9 || abs(rz) > 9) continue;
        const al = rx * q.hx + rz * q.hz, c1 = abs(c.fx * q.hx + c.fz * q.hz), s1 = sqrt(max(0, 1 - c1 * c1));
        if (abs(al) > c.hl * c1 + c.hw * s1 + HL * (u ? 1 : .92) + (u ? .5 : 0)) continue;
        const la = -rx * q.hz + rz * q.hx, e0 = c.hl * s1 + c.hw * c1 + HW, e = e0 + m, far = abs(this.off - la);
        let a = la - e, b = la + e;
        // a car that is already close beside us does not stop us: slide along it
        if (u < 7 && c.tail) continue;
        if (u < 7 && far < e && far > e0 - .5) if (this.off > la) b = this.off - .01; else a = this.off + .01;
        w.push(a, b, c.v * (c.fx * q.hx + c.fz * q.hz));
      }
    }
    let best = null; const soon = R.p[min(R.p.length - 1, (this.s | 0) + 20)], now = R.p[this.s | 0], lane = now.pull ? now : soon, pref = lane.home;
    for (let o = -5.6; o <= 5.61; o += .35) {
      let y = this.off, hit = 99, hv = 0, open = reach; // open: how far this lane is free once we are in it
      for (let u = 0; u <= reach && hit === 99; u++) {
        const w = walls[u], g = clamp(o, w[0], w[1]); if (u) y = near(y, g, .32);
        for (let i = 2; i < w.length; i += 3) if (y > w[i] && y < w[i + 1]) { hit = max(0, u); hv = w[i + 2]; break; }
      }
      if (hit < 99) for (let u = 0; u < open; u++) { const w = walls[u], g = clamp(o, w[0], w[1]); for (let i = 2; i < w.length; i += 3) if (g > w[i] && g < w[i + 1]) { open = u; break; } }
      const cost = (reach - open) * .8 + (hit < 99 ? (reach - hit) * 1.5 + 6 - clamp(hv, -6, 10) * .5 : 0) + abs(o - this.want) * .5 + abs(o - pref) * (this.bold > 0 ? .9 : lane.pull || .12); // once stuck, go back to the side that is usually free
      if (!best || cost < best.cost) best = {cost, o, hit, hv};
    }
    this.want = best.o; this.hit = best.hit; this.hitV = best.hv;
  }
  clearBehind() { for (const c of this.traffic.cars) { const dx = c.x - this.x, dz = c.z - this.z, al = dx * this.fx + dz * this.fz; if (al < 0 && al > -HL - c.hl - 4.5 && abs(dx * this.fz - dz * this.fx) < 2.2) return false; } return true; }

  // ---- other cars notice it: they slow down on the narrow streets and steer to the side that leaves it a way through
  makeWay(dt) {
    const O = this.O, R = this.rail;
    if (this.jam > 0) this.backUp(dt);
    for (const c of this.traffic.cars) {
      c.aside = c.aside || 0; c.room = c.room || 0;
      const d = hypot(c.x - this.x, c.z - this.z);
      if (d > 74 || !R) c.room = 0;
      else if ((c.looks = (c.looks || 0) - dt) <= 0) { c.looks = .15 + random() * .1; c.room = this.roomFor(c, R); }
      if (c.room && c.v > 5 && d < 50) c.v = max(5, c.v - 6 * dt);
      const was = c.aside; c.aside = near(was, c.room, max(1.5, c.v * .3) * dt);
      if (!c.aside && !was) continue;
      if (d < 9 && c.aside !== was) { // never move over into the getaway car itself
        const at = a => touching({x: c.x - c.fz * a, z: c.z + c.fx * a, fx: c.fx, fz: c.fz, hl: c.hl + .1, hw: c.hw + .15}, this);
        if (at(c.aside) > at(was)) c.aside = was;
      }
      const turn = c.v > .5 && dt ? clamp((c.aside - was) / dt / max(c.v, 3), -.2, .2) : 0;
      c.x -= c.fz * c.aside; c.z += c.fx * c.aside;
      O.position.set(c.x, ROAD, c.z); O.rotation.set(0, c.ry - turn, 0); O.updateMatrix(); c.m.copy(O.matrix); c.sphere.center.set(c.x, 1, c.z);
    }
  }
  // every car that stands nose to nose with the getaway car, and the queue behind it, rolls back a little
  backUp(dt) {
    const all = this.traffic.cars, go = c => { const dx = c.x - this.x, dz = c.z - this.z, a = dx * this.fx + dz * this.fz; return c.v < .4 && a > 0 && a < 34 && abs(dx * this.fz - dz * this.fx) < 7 && c.fx * this.fx + c.fz * this.fz < -.2; };
    const back = all.filter(go); for (const c of back) {
      const t = {x: c.x - c.fx * .8, z: c.z - c.fz * .8, fx: c.fx, fz: c.fz, hl: c.hl, hw: c.hw};
      if (all.some(o => !back.includes(o) && touching(t, o) > 0)) continue;
      c.v = 0; c.s = (c.s - 1.8 * dt + c.path.n) % c.path.n;
    }
  }
  // how far a car has to move over (right is positive) so that the getaway car fits past it; c.x and c.z are on its own lane here
  roomFor(c, R) {
    let q = null, D = 64, at = 0; const s = this.s | 0;
    for (let i = max(0, s - 5), e = min(R.p.length, s + 66); i < e; i += 2) { const p = R.p[i], k = (c.x - p.x) ** 2 + (c.z - p.z) ** 2; if (k < D) { D = k; q = p; at = i; } }
    if (!q) return 0;
    let lo = q.lo, hi = q.hi; for (let i = max(0, at - 6), e = min(R.p.length - 1, at + 6); i <= e; i++) { lo = max(lo, R.p[i].lo); hi = min(hi, R.p[i].hi); } // the narrowest spot beside it counts
    const la = (c.z - q.z) * q.hx - (c.x - q.x) * q.hz, dot = c.fx * q.hx + c.fz * q.hz, c1 = abs(dot), s1 = sqrt(max(0, 1 - c1 * c1)), e = c.hl * s1 + c.hw * c1 + HW + .4;
    // on a street everybody keeps to their own right, so that a whole queue opens on the same side
    const one = q.cap < 2 ? (dot < -.5 ? 1 : dot > .5 ? -1 : 0) : 0, left = a => la + a * dot - e - lo, right = a => hi - la - a * dot - e;
    const gap = a => one > 0 ? right(a) : one < 0 ? left(a) : max(left(a), right(a)), test = {fx: c.fx, fz: c.fz, hl: c.hl + .2, hw: c.hw + .05};
    let best = 0, top = min(0, gap(0)) * 3; if (top === 0) return 0;
    for (let a = -3; a <= 3.01; a += .3) {
      const v = min(0, gap(a)) * 3 - abs(a) * .1 - abs(a - c.aside) * .1 + (a > 0 ? .15 : 0); if (v <= top) continue;
      test.x = c.x - c.fz * a; test.z = c.z + c.fx * a;
      if (!this.ground.free(test.x, test.z, c.fx, c.fz, c.hl, c.hw + .06)) continue;
      let hit = false; for (const o of this.traffic.cars) if (o !== c && touching(test, o) > 0) { hit = true; break; }
      if (!hit) { top = v; best = a; }
    }
    return best;
  }
}

// roads where a chase can begin: a straight piece that does not lead into the dead end
export function starts() {
  const o = [];
  for (let n = 0; n < 9; n++) for (const d of exits(n)) { const m = next(n, d); if (exits(m).length > 1 && !isFalls(n)) o.push({n, d, ...spot(n)}); }
  return o;
}

