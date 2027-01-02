// How a gun behaves in your hands: aiming, recoil, the working action, reloads, and the turntable in the arsenal.
import * as THREE from 'three';
import { Gun, GUNS } from './guns.js';
import { Arm, loadHands, pose, aim, HOOK, FLAT } from './arms.js';
const V3 = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4, E = THREE.Euler, ONE = new V3(1, 1, 1), { sin, cos, PI, min, max, abs, exp, random, tan, hypot } = Math;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), ease = (t) => t * t * (3 - 2 * t), Z = [0, 0, 0, 0, 0, 0];

// keyed movement: [[time, [values]], ...]
const track = (k, t) => { if (!k || !k.length) return null; if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t < k[i][0]) { const a = k[i - 1], b = k[i], u = ease((t - a[0]) / (b[0] - a[0])); return a[1].map((v, j) => lerp(v, b[1][j], u)); } return k[k.length - 1][1]; };
class Spring { constructor(w, z = 0.8) { this.x = this.v = 0; this.w = w; this.z = z; } hit(p) { this.v += p * this.w * 2.2; } step(dt, to = 0) { const n = max(1, Math.ceil(dt / 0.006)), h = dt / n; for (let i = 0; i < n; i++) { this.v += (-this.w * this.w * (this.x - to) - 2 * this.z * this.w * this.v) * h; this.x += this.v * h; } return this.x; } }

// ---- reloads -------------------------------------------------------------------------------------------
// Each gun has its own way of being fed. Times are in seconds before the gun's speed is applied.
function plan(d, I, empty) {
  const p = d.pistol, D = new V3(...(I.magdir || [0, -1, 0])).normalize(), free = empty && !d.rock, out = p ? 0.17 : 0.13, s = D.clone().multiplyScalar(out), away = p ? [-0.12, -0.40, 0.16] : [-0.16, -0.46, 0.14], rk = d.rock ? 0.5 * d.rock : 0;
  const T = p ? [-0.015, 0.055, -0.03, 0.26, 0.42, -0.34] : d.rock === 1 ? [-0.055, 0.118, -0.13, 0.10, 0.34, -0.36] : [-0.055, 0.112, -0.11, 0.12, 0.34, -0.42], j = (g, dx) => g.map((v, i) => v + (dx[i] || 0));
  const P = { gun: [[0, Z]], hand: [], mag: [], ev: [], bolt: null, charge: null }; let t = 0;
  if (empty && d.load === 'slap') { P.hand.push([0.02, 0.28, 'cock']); P.charge = [[0.30, [0]], [0.46, [1]]]; P.ev.push([0.34, 'back']); P.gun.push([0.28, j(T, [0, -0.01, 0, -0.1, -0.05, 0.12])], [0.47, j(T, [0, -0.01, 0.02, -0.02, -0.05, 0.1])]); t = 0.42; }
  const a = t + (p ? 0.24 : 0.30), b = a + 0.05;
  P.gun.push([t + 0.30, T]); if (free) P.ev.push([a - 0.06, 'release']); else P.ev.push([a + 0.02, 'release'], [b + 0.05, 'out']);
  // the old magazine goes: dropped if it is empty, pulled out and kept if it is not
  const seat = [0, 0, 0, 0, 0, 0]; P.mag.push([a - 0.06, seat]); let n;
  if (free) { P.mag.push([a + 0.05, [s.x, s.y * 0.7, s.z * 0.7, 0, 0, 0]], [a + 0.22, [0.0, -0.75, 0.1, 0.4, 0, 0.3]], [a + 0.23, [...away, 0.5, 0, 0.4]]); P.hand.push([t + 0.02, t + 0.34, 'off'], [a + 0.24, a + 0.40, 'mag']); P.drop = a + 0.02; n = a + 0.34; }
  else { P.hand.push([t + 0.02, a - 0.01, 'mag']); if (rk) P.mag.push([b, seat], [b + 0.13, [0, -0.004, -0.004, rk, 0, 0]], [b + 0.24, [-0.02, -0.10, -0.03, rk, 0, 0]]); else P.mag.push([b, seat], [b + 0.16, [s.x, s.y, s.z, 0, 0, 0]]); P.mag.push([b + 0.44, [...away, 0.5, 0, 0.4]], [b + 0.60, [...away, 0.5, 0, 0.4]]); P.gun.push([b + 0.02, T], [b + 0.16, j(T, [0, -0.014, 0.004, 0.04, 0, 0])]); n = b + 0.58; }
  const near = rk ? [-0.03, -0.12, -0.04, rk + 0.1, 0, 0.1] : [s.x - 0.012, s.y * 1.12, s.z * 1.12 + 0.012, 0.08, 0, 0.1], e = n + (p ? 0.50 : 0.56);
  P.mag.push([n + 0.30, near]); if (rk) P.mag.push([e - 0.13, [0, -0.005, -0.004, rk, 0, 0]], [e, seat]); else P.mag.push([e - 0.12, [s.x * 0.62, s.y * 0.62, s.z * 0.62, 0, 0, 0]], [e, seat]);
  P.ev.push([e - 0.12, 'guide'], [e - 0.01, 'seat']); P.gun.push([n + 0.24, j(T, [0, -0.006, 0, 0.05, 0.02, 0])], [e - 0.03, T], [e + 0.035, j(T, [0, p ? 0.02 : 0.016, 0.004, 0.05, 0, 0.02])], [e + 0.15, T]); P.full = e;
  let q = e + 0.06;
  if (empty) switch (d.load) {
    case 'catch': P.hand.push([q, q + 0.17, 'catch']); P.bolt = [[q + 0.19, [1]], [q + 0.225, [0]]]; P.ev.push([q + 0.19, 'close']); P.gun.push([q + 0.17, T], [q + 0.23, j(T, [0.006, 0, -0.004, -0.02, -0.04, 0.03])], [q + 0.34, T]); q += 0.30; break;
    case 'rack': P.hand.push([q, q + 0.30, 'under']); { const U = [-0.07, 0.080, -0.09, 0.10, 0.10, 0.44]; P.gun.push([q + 0.28, U], [q + 0.44, j(U, [0, 0, 0.03, 0.03, -0.03, 0])], [q + 0.52, j(U, [0, 0, -0.012, -0.02, 0, 0])], [q + 0.62, U]); } P.bolt = [[q + 0.30, [0]], [q + 0.44, [1]], [q + 0.47, [1]], [q + 0.51, [0]]]; P.ev.push([q + 0.33, 'back'], [q + 0.49, 'close']); q += 0.58; break;
    case 'slap': P.hand.push([q, q + 0.26, 'over'], [q + 0.30, q + 0.37, 'slap']); P.charge.push([q + 0.335, [1]], [q + 0.39, [0]]); P.bolt = [[q + 0.335, [1]], [q + 0.39, [0]]]; P.ev.push([q + 0.35, 'close']); P.gun.push([q + 0.30, j(T, [0, 0, 0, -0.1, -0.05, 0.15])], [q + 0.39, j(T, [0, -0.022, -0.01, -0.16, -0.05, 0.13])], [q + 0.54, j(T, [0, 0, 0, -0.08, -0.04, 0.12])]); q += 0.46; break;
    case 'pull': P.hand.push([q, q + 0.24, 'cock']); P.charge = [[q + 0.26, [0]], [q + 0.42, [1]], [q + 0.45, [1]], [q + 0.50, [0]]]; P.bolt = [[q + 0.45, [1]], [q + 0.49, [0]]]; P.ev.push([q + 0.28, 'back'], [q + 0.46, 'close']); P.gun.push([q + 0.24, j(T, [0, -0.01, 0, -0.08, 0, 0.14])], [q + 0.42, j(T, [0, -0.01, 0.022, -0.04, 0, 0.14])], [q + 0.51, j(T, [0, -0.01, -0.01, -0.1, 0, 0.14])]); q += 0.54; break;
    case 'drop': P.bolt = [[q + 0.10, [0.94]], [q + 0.135, [0]]]; P.ev.push([q + 0.10, 'close']); P.gun.push([q + 0.10, j(T, [0, 0, 0, -0.05, -0.1, 0.16])], [q + 0.15, j(T, [0, -0.004, -0.014, -0.11, -0.1, 0.16])]); q += 0.02; break;
    case 'over': P.hand.push([q, q + 0.28, 'slide']); { const U = [0.015, 0.035, -0.06, 0.08, 0.40, 0.10]; P.gun.push([q + 0.28, U], [q + 0.38, j(U, [0, 0, 0.02, 0.03, 0, 0])], [q + 0.46, j(U, [0, -0.005, -0.03, -0.10, 0, 0])], [q + 0.58, U]); } P.bolt = [[q + 0.28, [0.94]], [q + 0.37, [1]], [q + 0.39, [1]], [q + 0.43, [0]]]; P.ev.push([q + 0.31, 'back'], [q + 0.40, 'close']); q += 0.48; break;
  }
  P.hand.push([q + 0.02, q + 0.30, 'hold']); P.len = q + 0.46; P.gun.push([P.len, Z]); P.gun.sort((x, y) => x[0] - y[0]); P.ready = P.len - 0.14; return P;
}
// Turn it in the light: left side, then right side
const look = (d) => { const p = d.pistol, A = p ? [0.0, 0.055, 0.12, 0.12, 1.25, -0.18] : [-0.02, 0.055, -0.17, 0.10, 1.12, -0.22], B = p ? [-0.05, 0.05, 0.11, 0.16, -1.15, 0.22] : [-0.075, 0.045, -0.10, 0.24, -0.92, 0.34]; return { gun: [[0, Z], [0.55, A], [1.25, [A[0] - 0.01, A[1] + 0.004, A[2], A[3] - 0.10, A[4] - 0.14, A[5] + 0.30]], [2.2, [A[0], A[1], A[2], A[3] + 0.06, A[4] + 0.16, A[5] - 0.12]], [2.95, B], [3.7, [B[0], B[1], B[2], B[3] - 0.16, B[4] - 0.16, B[5] - 0.20]], [4.6, [B[0], B[1], B[2], B[3] + 0.05, B[4] + 0.18, B[5] + 0.10]], [5.25, Z]], hand: [[0.02, 0.4, 'off'], [4.75, 5.2, 'hold']], ev: [[0.15, 'cloth'], [2.45, 'cloth'], [4.8, 'cloth']], len: 5.25, ready: 5.0, soft: true }; };

export class Weapons {
  constructor(R, on) {
    this.R = R; this.on = on; this.list = GUNS; this.rig = new THREE.Group(); R.hands.add(this.rig); this.s = { z: new Spring(26, 0.72), up: new Spring(21, 0.66), yaw: new Spring(23, 0.6), roll: new Spring(25, 0.55), sx: new Spring(11, 0.75), sy: new Spring(11, 0.75), tilt: new Spring(9, 0.8), bump: new Spring(20, 0.6) };
    this.a = 0; this.run = 0; this.cd = 0; this.pull = 0; this.cyc = 9; this.heat = 0; this.spread = 0; this.queue = 0; this.act = null; this.time = 0; this.up = 0; this.sel = 0; this.cam = new V3(); this.view = new THREE.Vector2(); this.back = new THREE.Vector2(); this.stage = null; this.mz = new V3(); this.dir = new V3(0, 0, -1); this.flash = 0; this.hammer = 0;
  }
  async load(step) { this.kit = await loadHands(this.R); this.right = new Arm(this.R, this.kit, false); this.left = new Arm(this.R, this.kit, true); for (const a of [this.right, this.left]) { this.R.hands.add(a.node, a.sleeve); } let n = 0; this.guns = await Promise.all(GUNS.map(async (d) => { const g = await new Gun(d).load(this.R); step(++n); return g; })); for (const g of this.guns) { g.n = g.def.rounds + 1; g.mode = 0; g.root.visible = false; this.rig.add(g.root); this.hands(g); } this.pick(0, true); }

  // where the left hand goes, in the gun's own space
  hands(g) {
    const P = this.kit.poses[g.def.id], I = g.info, h = g.hp = {}; for (const k of ['fire', 'hold', 'mag']) h[k] = pose(P[k].m, P[k].o, P[k].pose); h.mag.on = 'mag'; h.mag.arc = 0.05;
    h.off = aim([0.35, 0.55, -0.75], [0, 0.6, 0.6], [-0.15, -0.46, 0.05], [0, 0, -0.1], FLAT); h.catch = aim([0.30, 0.72, -0.62], [0.05, 0.60, 0.72], [-0.021, -0.022, 0.078], [-0.022, 0.006, -0.125], FLAT); h.catch.arc = 0.03;
    if (g.def.load === 'rack') { h.under = aim([0.9, 0.45, -0.05], [-0.1, 0.1, -1], [0.045, -0.010, 0.028], [-0.030, 0.0, -0.128], HOOK); h.under.on = 'bolt'; h.under.arc = 0.10; }
    if (g.def.load === 'slap') { h.cock = aim([0.15, 0.25, -1], [-0.35, 1, 0.1], [-0.044, 0.022, -0.118], [-0.030, 0.002, -0.118], HOOK); h.cock.on = 'charge'; h.cock.arc = 0.03; h.over = aim([0.35, 0.05, -1], [0.95, 0.35, 0.2], [-0.055, 0.056, -0.085], [-0.02, 0.0, -0.10], FLAT); h.slap = aim([0.35, -0.12, -1], [0.95, 0.35, 0.2], [-0.045, 0.020, -0.062], [-0.02, 0.0, -0.10], FLAT); }
    if (g.def.load === 'pull') { h.cock = aim([0.30, 0.35, -1], [0.05, 1, 0.35], [-0.036, 0.036, 0.024], [-0.032, 0.002, -0.118], HOOK); h.cock.on = 'charge'; h.cock.arc = 0.02; }
    if (g.def.load === 'over') { h.slide = aim([0.97, -0.25, -0.15], [0.1, 0.25, 1], [0.004, 0.030, 0.088], [-0.020, 0.0, -0.085], [[-0.1, 0.2, 0.3, 0.3], [0.04, 0.85, 0.85, 0.4], [0, 0.9, 0.85, 0.4], [-0.03, 0.92, 0.9, 0.4], [-0.06, 0.95, 0.9, 0.4]]); h.slide.on = 'bolt'; h.slide.arc = -0.05; }
  }
  get g() { return this.guns[this.i]; }
  get d() { return this.g.def; }
  get busy() { return !!this.act && this.act.t < this.act.p.ready; }
  pick(i, now) { if (i === this.i && !this.next) return; if (now) { if (this.i !== undefined) this.g.root.visible = false; this.i = i; this.g.root.visible = true; this.act = null; this.next = null; this.up = now === 'up' ? 0 : 1; this.cyc = 9; this.heat = this.g.heat || 0; this.queue = 0; this.pull = 0; this.sel = this.d.sel[this.g.mode]; this.on.change(); } else { this.next = { i }; this.act = null; this.on.say('cloth'); } }
  reload() { const g = this.g; if (this.next || this.act && !this.act.p.soft || g.n > g.def.rounds || this.up < 0.7) return false; const empty = g.n === 0; this.act = { t: 0, p: plan(g.def, g.info, empty), empty, kind: 'reload', e: 0 }; this.on.say('cloth'); return true; }
  inspect() { if (this.act || this.next) return; this.act = { t: 0, p: look(this.d), kind: 'look', e: 0 }; }
  toggle() { const g = this.g; if (g.def.modes.length < 2) return false; g.mode = 1 - g.mode; this.on.say('select'); this.s.roll.hit(0.03); this.on.change(); return true; }

  shoot() {
    const g = this.g, d = g.def, k = d.kick, a = 1 - this.a * 0.52, r = () => random() * 2 - 1; g.n--; this.cyc = 0; this.heat = min(1.4, this.heat + 0.035 + d.view * 3); this.fired = 1; const two = d.pistol ? 1 : lerp(1, 0.55, this.a);
    this.s.z.hit(k[0] * (1 - this.a * 0.25)); this.s.up.hit(k[1] * a * (0.9 + random() * 0.25)); this.s.roll.hit(r() * k[2] * a); this.s.yaw.hit(r() * k[3] * two);
    const c = this.crouch ? 0.72 : 1, v = d.view * c * (1 - this.a * 0.15); this.view.y += v * (0.85 + random() * 0.3); this.view.x += v * r() * 0.55; this.spread = min(1, this.spread + 0.22 + d.view * 8); this.flash = 1; this.on.shot(g, this.a);
    if (g.n === 0) this.on.say('last');
  }

  // dt; o: what you are asking for and how the body is moving
  update(dt, o) {
    const g = this.g, d = g.def, I = g.info, S = this.s, cam = this.R.cam; this.time += dt; this.crouch = o.crouch; this.cd -= dt; this.cyc += dt; this.queue -= dt; this.heat = max(0, this.heat - dt * 0.22); this.spread = max(0, this.spread - dt * 3.2); this.flash = max(0, this.flash - dt * 26); g.heat = this.heat;
    if (this.stage) return this.show(dt);
    // put one away, bring the next one up
    if (this.next) { this.up -= dt * 5.2; if (this.up <= 0) { const n = this.next.i; this.next = null; this.pick(n, 'up'); this.on.say('draw'); return this.update(0, o); } } else this.up = min(1, this.up + dt * (d.pistol ? 3.0 : 2.3));
    const A = this.act; if (A) { const t0 = A.t; A.t += dt * (A.kind === 'reload' ? d.speed * 1.02 : 1); for (const [t, n] of A.p.ev) if (t0 < t && A.t >= t) { this.on.say(n); if (n === 'seat') { S.bump.hit(0.010); } if (n === 'close') S.bump.hit(-0.006); } if (A.kind === 'reload' && !A.fed && A.t >= A.p.full) { A.fed = true; g.n = d.rounds + (A.empty ? 0 : 1); this.hammer = 0; this.on.change(); } if (A.p.drop && t0 < A.p.drop && A.t >= A.p.drop) this.on.drop?.(g); if (A.kind === 'look' && (o.fire || o.aim)) { this.act = null; } else if (A.t >= A.p.len) this.act = null; }
    const act = this.act, busy = this.busy, can = !this.next && !busy && this.up > 0.8 && !(this.run > 0.35);
    // trigger
    if (o.press) this.queue = 0.14; const auto = d.modes[g.mode] === 'Auto', want = this.queue > 0 || (auto && o.fire);
    if (want && can && !o.sprint) { if (g.n > 0) { let n = 0; if (this.cd < -0.05) this.cd = 0; while (this.cd <= 0 && g.n > 0 && n++ < 3) { this.shoot(); this.cd += 60 / d.rpm; this.queue = 0; if (!auto || !o.fire) break; } } else if (o.press) { this.on.say('dry'); this.hammer = 1; this.queue = 0; this.cd = 0.15; setTimeout(() => { if (this.g === g && g.n === 0 && !this.act && !this.next) this.reload(); }, 170); } }
    this.pull += (((o.fire || this.cyc < 0.05) && can ? 1 : 0) - this.pull) * min(1, dt * 34);
    const aimTo = o.aim && !busy && !this.next && !act && this.up > 0.6 && !o.sprint ? 1 : 0, sp = d.pistol ? 9.5 : 7.6 - (d.rounds > 29 && d.cat === 0 ? 0.6 : 0); this.a = clamp(this.a + Math.sign(aimTo - this.a) * min(abs(aimTo - this.a), dt * sp * 0.72)); const a = ease(this.a);
    this.run += ((o.sprint && !busy && !o.fire ? 1 : 0) - this.run) * (1 - exp(-dt * 9)); const ad = 1 - a, run = this.run * ad;

    // ---- where the gun is, as seen from the eye
    const T = this.time, still = o.steady ? 0.35 : 1, mv = o.move * still, ph = o.step * PI, bob = ad * 0.85 + 0.07, br = (1 - mv) * still; S.sx.step(dt, clamp(o.dx / max(dt, 0.004), -5, 5) * 0.010 * still); S.sy.step(dt, clamp(o.dy / max(dt, 0.004), -5, 5) * 0.008 * still); S.tilt.step(dt, clamp(o.strafe || 0, -1, 1) * 0.05 * still);
    const z = S.z.step(dt), up = S.up.step(dt), yw = S.yaw.step(dt), rl = S.roll.step(dt), bm = S.bump.step(dt), H = d.hip, tr = d.turn, si = I.sight, k = track(act?.p.gun, act?.t) || Z, kk = act?.kind === 'look' ? 1 : 1, lo = 1 - ease(clamp(this.up)), pr = d.pistol;
    const narrow = clamp((1.15 - cam.aspect) * 1.6) * ad; // on tall screens, bring the gun in and push it away
    const px = lerp(H[0] - narrow * 0.045, 0, a), py = lerp(H[1] + (this.crouch ? 0.008 : 0) - narrow * 0.01, -si[1], a), pz = lerp(H[2] - narrow * 0.07, -d.relief - si[2], a);
    const P = new V3(px + cos(ph) * 0.0085 * mv * bob - S.sx.x * 0.34 * (ad * 0.8 + 0.2) + sin(T * 0.9) * 0.0011 * br * ad + k[0] * kk + run * (pr ? -0.02 : -0.045), py - abs(sin(ph)) * 0.0095 * mv * bob - S.sy.x * 0.30 * (ad * 0.8 + 0.2) + sin(T * 1.55) * 0.0016 * br * ad + bm + k[1] * kk - lo * 0.30 + run * (pr ? -0.03 : -0.045), pz + z * lerp(1, 0.8, a) + k[2] * kk + lo * 0.06 + run * 0.05);
    const rx = tr[0] * ad + S.sy.x * 0.9 * ad + k[3] - lo * 0.75 + run * (pr ? 0.20 : -0.20) + cos(ph * 2) * 0.006 * mv * bob + sin(T * 1.55 + 0.6) * 0.0016 * br * ad, ry = tr[1] * ad + S.sx.x * 1.1 * ad + k[4] + lo * 0.25 + run * (pr ? 0.35 : 0.62) + sin(T * 0.9 + 1) * 0.0018 * br * ad, rz = (tr[2] - S.tilt.x - S.sx.x * 1.3) * (ad * 0.85 + 0.15) + k[5] + lo * 0.3 + run * (pr ? 0.1 : -0.12) + cos(ph) * 0.012 * mv * bob;
    const grip = new V3(0, -0.045, pr ? 0.09 : 0.11), heel = new V3(0, pr ? -0.07 : -0.03, pr ? 0.13 : 0.30), m = new M4().makeTranslation(P.x, P.y, P.z), R = new M4().makeRotationFromEuler(new E(rx, ry, rz, 'YXZ')), at = (v, q) => new M4().makeTranslation(v.x, v.y, v.z).multiply(q).multiply(new M4().makeTranslation(-v.x, -v.y, -v.z));
    m.multiply(at(grip, R)).multiply(at(heel, new M4().makeRotationFromEuler(new E(up * lerp(1, pr ? 0.62 : 0.30, a), yw * lerp(1, 0.5, a), rl, 'YXZ')))); cam.updateMatrixWorld(); m.premultiply(cam.matrixWorld); this.rig.matrixAutoUpdate = false; this.rig.matrix.copy(m); this.rig.matrixWorldNeedsUpdate = true; this.rig.updateMatrixWorld(true);

    // ---- moving parts
    const cy = min(0.085, (60 / d.rpm) * 0.92), u = this.cyc / cy, open = g.n === 0 && d.hold ? (pr ? 0.94 : 1) : 0; let bolt = u < 0.34 ? u / 0.34 : u < 1 ? max(open, 1 - (u - 0.34) / 0.66) : open, charge = 0; if (act?.kind === 'reload') { if (act.p.bolt) bolt = act.t < act.p.bolt[0][0] ? (act.empty && d.hold ? open || (pr ? 0.94 : 1) : d.load === 'slap' ? (track(act.p.charge, act.t) || [0])[0] : 0) : track(act.p.bolt, act.t)[0]; if (act.p.charge) charge = track(act.p.charge, act.t)[0]; }
    this.sel += (d.sel[g.mode] - this.sel) * min(1, dt * 22); const q = act?.p.mag?.length ? track(act.p.mag, act.t) : Z; g.set({ bolt, charge, pull: this.pull, sel: this.sel, hammer: this.hammer, mag: { p: new V3(q[0], q[1], q[2]), r: new V3(q[3], q[4], q[5]) } }); g.tick(this.heat > 0.55 ? (this.heat - 0.55) * (d.quiet ? 1.2 : 0.35) : 0, o.light && I.lamp ? 1 : 0);

    // ---- hands
    const G = this.rig.matrixWorld, el = (x, y, zz) => new V3(x, y, zz).applyMatrix4(cam.matrixWorld), ons = (h) => { if (!h.on) return h; const mm = new M4(), I4 = new M4(); if (h.on === 'mag' || h.om === 'mag') { const n = g.part.mag, ho = n.userData.home; mm.compose(n.position, n.quaternion, ONE).multiply(I4.makeTranslation(-ho.x, -ho.y, -ho.z)); } else { const n = g.part[h.om || h.on]; mm.makeTranslation(0, 0, n.position.z - n.userData.home.z); } return { ...h, om: h.om || h.on, on: mm }; };
    this.right.place(G, g.hp.fire, g.hp.fire, 0, el(0.24 + 0.03 * ad, -0.36, 0.16 - (pr ? 0.04 : 0)), this.pull); let from = 'hold', to = 'hold', t = 0; if (act) for (const [t0, t1, n] of act.p.hand) { if (act.t >= t1) { from = to = n; t = 0; } else if (act.t > t0) { to = n; t = ease((act.t - t0) / (t1 - t0)); break; } else break; }
    this.left.place(G, ons(g.hp[from]), ons(g.hp[to]), t, el(-0.27, -0.40, pr ? 0.06 : -0.02)); for (const x of [this.right, this.left]) x.node.visible = x.sleeve.visible = true;

    // ---- where the muzzle is, where it points, and what the eye does
    const mz = this.mz.set(...I.muzzle).applyMatrix4(G); this.dir.set(0, 0, -1).transformDirection(G); this.R.focus.set(0, -0.03, 0).applyMatrix4(G); this.R.span = 0.5; void mz;
    this.R.fov = lerp(66, pr ? 56 : 50, a); this.R.hfov = lerp(50, pr ? 40 : 37, a); this.R.lens(); this.R.soft = 0;
  }

  // ---- the arsenal: one gun, alone, turned by hand
  show(dt) {
    const g = this.g, I = g.info, st = this.stage, R = this.R, cam = R.cam; if (!st.held) { st.vy *= exp(-dt * 2.2); st.vx *= exp(-dt * 5); if (st.auto) st.vy += (0.28 - st.vy) * min(1, dt * 0.8); } st.y += st.vy * dt; st.x = clamp(st.x + st.vx * dt, -1.1, 1.1); if (!st.held && st.auto) st.x += (st.x0 - st.x) * min(1, dt * 0.8); st.z += (st.zoom - st.z) * min(1, dt * 7); st.in = min(1, st.in + dt * 2.6);
    for (const x of [this.right, this.left]) x.node.visible = x.sleeve.visible = false; R.hfov = 26; R.fov = 66; R.lens(); cam.updateMatrixWorld(); const th = tan((R.handCam.fov * PI) / 360), asp = cam.aspect, wide = asp > 1, W = wide ? st.w ?? 0.60 : 0.92, half = I.length / 2 + 0.02, mid = (I.muzzle[2] - 0.01) + I.length / 2, tall = (g.high - g.low) / 2 + 0.012, D = max(half / (th * asp * W), st.h ? tall / (th * st.h) : wide ? 0.17 / th : 0.2 / th) * lerp(1, 0.42, st.z), e = 1 - (1 - st.in) ** 3;
    const m = new M4().makeTranslation((st.cx ?? (wide ? 0.34 : 0)) * th * asp * D * lerp(1, 0.55, st.z), (st.cy ?? (wide ? 0.06 : 0.34)) * th * D - (1 - e) * 0.04, -D), r = new M4().makeRotationFromEuler(new E(st.x, st.y - (1 - e) * 0.5, st.roll || 0, 'XYZ')); m.multiply(r).multiply(new M4().makeTranslation(0, st.h ? -(g.high + g.low) / 2 : 0.035, -mid)).premultiply(cam.matrixWorld);
    this.rig.matrixAutoUpdate = false; this.rig.matrix.copy(m); this.rig.matrixWorldNeedsUpdate = true; this.rig.updateMatrixWorld(true); g.set({ bolt: 0, charge: 0, pull: 0, sel: this.d.sel[g.mode], hammer: 0, mag: { p: new V3(), r: new V3() } }); g.tick(0, 0); R.focus.set(0, -0.03, mid).applyMatrix4(this.rig.matrixWorld); R.span = 0.5;
  }
  // The same point on screen, but in the room's wider lens
  toRoom(p, out = new V3()) { const c = this.R.cam, k = tan((c.fov * PI) / 360) / tan((this.R.handCam.fov * PI) / 360); out.copy(p).applyMatrix4(c.matrixWorldInverse); out.x *= k; out.y *= k; return out.applyMatrix4(c.matrixWorld); }
  // Which way a round goes: where you look from the hip, where the sight points when you aim
  line(out, spread) {
    const c = this.R.cam, k = tan((c.fov * PI) / 360) / tan((this.R.handCam.fov * PI) / 360), q = c.quaternion.clone().invert(), d = this.dir.clone().applyQuaternion(q), a = ease(this.a); let x = (d.x / -d.z) * k * a, y = (d.y / -d.z) * k * a; const r = Math.sqrt(random()) * spread, t = random() * 6.283; x += cos(t) * r; y += sin(t) * r; return out.set(x, y, -1).normalize().applyQuaternion(c.quaternion);
  }
}
