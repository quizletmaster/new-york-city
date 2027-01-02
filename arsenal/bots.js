// How the others think: what they notice, where they go, when they hide and how well they shoot.
import * as THREE from 'three';
import { GUNS } from './guns.js';
const V3 = THREE.Vector3, { PI, sin, cos, min, max, abs, hypot, exp, atan2, random, sqrt } = Math, r = (a = -1, b = 1) => a + random() * (b - a), clamp = (x, a, b) => max(a, min(b, x)), turnTo = (a, b) => ((((b - a) % (2 * PI)) + 3 * PI) % (2 * PI)) - PI, gauss = () => sqrt(-2 * Math.log(1 - random() * 0.9999)) * cos(6.283 * random()), pick = (l) => l[(random() * l.length) | 0];

// react: seconds before they act on what they see. err: how many degrees off the first shots are. settle: how fast that shrinks, and to what part of it.
// crowd: how many of them will shoot at one person at once. cover, flank: how often they think of it. hurt: how hard their rounds hit.
export const LEVELS = [
  { name: 'Greenhorn', note: 'Slow to notice you, and they miss a lot.', react: 1.0, err: 6.5, settle: 1.5, keep: 0.42, turn: 3.4, burst: [2, 4], rest: [0.75, 1.4], hurt: 0.34, fov: 48, hear: 0.55, head: 0.02, crowd: 1, cover: 0.25, flank: 0, run: 0.84, lead: 0 },
  { name: 'Drifter', note: 'They take cover, reload behind it and come looking.', react: 0.7, err: 5.0, settle: 1.15, keep: 0.38, turn: 5.0, burst: [3, 6], rest: [0.55, 1.1], hurt: 0.42, fov: 56, hear: 0.8, head: 0.08, crowd: 2, cover: 0.6, flank: 0.2, run: 0.94, lead: 0.5 },
  { name: 'Veteran', note: 'Quick and careful. They flank, and they cover each other.', react: 0.38, err: 3.0, settle: 0.85, keep: 0.34, turn: 7.5, burst: [4, 8], rest: [0.3, 0.7], hurt: 0.62, fov: 62, hear: 1, head: 0.2, crowd: 3, cover: 0.85, flank: 0.45, run: 1, lead: 0.8 },
  { name: 'Deadeye', note: 'One mistake is enough.', react: 0.22, err: 1.6, settle: 0.5, keep: 0.30, turn: 11, burst: [5, 11], rest: [0.18, 0.45], hurt: 0.86, fov: 70, hear: 1.25, head: 0.38, crowd: 9, cover: 1, flank: 0.6, run: 1.06, lead: 1 },
];
export const HURT = { vk4: 24, kr74: 32, hx9: 19, mv45: 18, nyx9: 26, rv50: 65 }, RELOAD = { vk4: 2.3, kr74: 2.7, hx9: 2.2, mv45: 2.1, nyx9: 1.6, rv50: 1.9 };
const REACH = { 0: [7, 26], 1: [4, 15], 2: [5, 16] }; // how close each kind of gun likes to be

export class Bot {
  constructor(M, o) { Object.assign(this, { M, you: false, kills: 0, deaths: 0, hp: 100, alive: false, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, h: 1.75, vx: 0, vz: 0, vy: 0, air: 0 }, o); this.L = LEVELS[M.cfg.level]; this.id = M.n++; this.beat = random() * 0.16; this.see = new Map(); this.nerve = r(0.75, 1.25); this.side = random() < 0.5 ? -1 : 1; }
  spawn(s) {
    Object.assign(this, { x: s.x, y: s.y, z: s.z, yaw: s.yaw, pitch: 0, hp: 100, alive: true, vx: 0, vz: 0, vy: 0, air: 0, h: 1.75, duck: false, mag: GUNS[this.gun].rounds, load: 0, cd: 0, burst: 0, rest: r(0.2, 0.6), foe: null, foeT: 0, sees: false, know: null, path: null, goal: null, plan: 'roam', planT: 0, err: 1, ex: gauss(), ey: gauss(), hurtT: 9, lastHit: null, stuck: 0, want: 0, look: null, lookT: 0, shotT: 9, hold: 0, tries: 0, tired: 0 }); this.see.clear(); this.d = GUNS[this.gun]; this.man.reset(); this.man.u.uFade.value = 1; this.steps = 0; this.pose(0.016);
  }
  eye(o) { o.set(this.x, this.y + (this.duck ? 1.02 : 1.60) - 0.02, this.z); return o; }
  chest(o) { o.set(this.x, this.y + (this.duck ? 0.72 : 1.22), this.z); return o; }
  get fighting() { return this.sees || (this.know && this.know.t < 3); }

  // ---- what they know ------------------------------------------------------------------------------------------------
  sense(dt) {
    const L = this.L, e = this.eye(A), fx = -sin(this.yaw), fz = -cos(this.yaw); let best = null, bs = 1e9; this.sees = false;
    for (const f of this.M.foes(this)) {
      let q = this.see.get(f); if (!q) this.see.set(f, (q = { k: 0, on: false, t: 99 })); q.t += dt; q.on = false; if (!f.alive) { q.k = 0; q.t = 99; continue; } f.chest(B); const dx = B.x - e.x, dy = B.y - e.y, dz = B.z - e.z, d = hypot(dx, dy, dz), flat = hypot(dx, dz) || 1, c = (dx * fx + dz * fz) / flat, known = q.k >= 1 && q.t < 2.5; if (c < (known ? -0.3 : cos((L.fov * PI) / 180)) && d > 2.2) { q.k = max(0, q.k - dt * 0.4); continue; }
      let clear = this.M.clear(e, B); if (!clear) { f.eye(C); clear = this.M.clear(e, C); q.high = clear; } else q.high = false; if (!clear) { q.k = max(0, q.k - dt * 0.35); continue; }
      // near and dead ahead is quick to notice; far off, crouched and still is slow
      q.on = true; const ease = (d < 6 ? 1.9 : d < 16 ? 1.25 : d < 30 ? 0.85 : 0.55) * (0.55 + 0.45 * max(0, c)) * (f.duck ? 0.7 : 1) * (hypot(f.vx, f.vz) > 1.5 ? 1.25 : 1) * (this.know && this.know.t < 4 ? 1.7 : 1); q.k = min(1.3, q.k + (dt / L.react) * ease); if (q.k < 1) continue; q.t = 0; const s = d * (f === this.foe ? 0.7 : 1) * (f === this.lastHit ? 0.75 : 1); if (s < bs) { bs = s; best = f; }
    }
    if (best) { if (this.foe !== best) { this.foeT = 0; this.err = 1; this.ex = gauss(); this.ey = gauss(); this.rest = max(this.rest, 0.05); } this.foe = best; this.sees = true; this.learn(best.x, best.y, best.z, 0, best); this.M.tell(this, best); }
  }
  // somebody is there: seen, heard, or passed on by a friend
  learn(x, y, z, fuzz = 0, who = null) { if (fuzz && this.know && this.know.t < 1.2) return; if (!this.know || this.know.t > 2) this.planT = min(this.planT, 0.12); this.know = { x: x + r() * fuzz, y, z: z + r() * fuzz, t: 0, who, sure: !fuzz }; }
  hear(x, y, z, loud, who) { if (!this.alive || this.sees) return; const d = hypot(x - this.x, z - this.z) + abs(y - this.y) * 2.5, L = this.L; if (d < loud * L.hear) this.learn(x, y, z, 0.6 + d * 0.10, who); }
  hit(from) { this.hurtT = 0; if (from && from !== this) { this.lastHit = from; if (!this.sees) { this.learn(from.x, from.y, from.z, 1.5, from); this.look = null; } this.planT = min(this.planT, 0.10); } }

  // ---- what they decide ------------------------------------------------------------------------------------------------
  decide() {
    const L = this.L, M = this.M, k = this.know, low = this.hp < 42 / this.nerve, empty = this.mag < 1, half = this.mag < this.d.rounds * 0.45, foe = this.foe;
    if (this.sees && foe) {
      const d = hypot(foe.x - this.x, foe.z - this.z), R = REACH[this.d.cat]; if (this.plan !== 'cover' && (empty || low) && random() < L.cover && this.hide(foe)) return; if (this.plan === 'cover' && this.path && !(d < 4)) return;
      if (this.hurtT < 0.5 && random() < L.cover * 0.35 && this.hide(foe)) return; this.plan = 'fight'; this.planT = r(0.7, 1.7); const far = d > R[1] * 1.15, near = d < R[0] * 0.6; if (far && random() < 0.7) { if (this.to(foe.x, foe.y, foe.z, 1)) { this.pace = 'walk'; return; } } this.shift(foe, near ? -1 : far ? 1 : 0); this.duckWish = !near && d > 9 && random() < 0.30 * L.cover && M.clear(D.set(this.x, this.y + 1.0, this.z), foe.chest(B)); return;
    }
    if (k && k.t < 14) {
      if (this.plan === 'cover' && (this.load > 0 || (this.hp < 65 && this.hurtT < 5 && random() < L.cover))) { this.planT = 0.6; this.look = k; return; } if ((empty || half) && this.load <= 0 && k.t > 0.8) this.reload(); if (low && this.hurtT < 4 && this.plan !== 'cover' && random() < L.cover && this.hide(k)) return;
      if (this.plan !== 'hunt' || !this.path) { if (this.plan === 'hunt' && hypot(k.x - this.x, k.z - this.z) < 2.5 && abs(k.y - this.y) < 1.5) { this.know = null; this.plan = 'sweep'; this.planT = r(1.2, 2.4); this.path = null; this.look = null; return; } const wide = random() < L.flank; this.plan = 'hunt'; this.planT = r(1.5, 3); this.duckWish = false; if (!this.to(k.x, k.y, k.z, wide ? 3 : 0, wide ? k : null)) { this.know = null; this.plan = 'roam'; } } else { this.planT = r(1, 2); if (k.sure && k.t < 1) this.to(k.x, k.y, k.z); } return;
    }
    this.know = null; this.duckWish = false; if (half && this.load <= 0) this.reload(); if (this.plan === 'roam' && this.path) { this.planT = 1; return; } if (this.plan === 'roam' && random() < 0.35 && !this.M.hurry) { this.plan = 'sweep'; this.planT = r(0.8, 2.2); this.path = null; return; } this.plan = 'roam'; this.planT = 1; const g = M.errand(this); if (g) this.to(g.x, g.y, g.z, 0.6);
  }
  // somewhere close the enemy cannot see, best if stepping out gives a shot
  hide(f) {
    const N = this.M.nav, e = f.eye ? f.eye(C) : C.set(f.x, f.y + 1.6, f.z), cells = N.around(this, 9, 260); let best = -1, bs = 1e9; if (!cells.length) return false; const step = max(1, (cells.length / 46) | 0);
    for (let i = (random() * step) | 0; i < cells.length; i += step) { const c = cells[i], x = N.X[c], y = N.Y[c], z = N.Z[c], away = hypot(x - e.x, z - e.z), cost = N.cost[c] + (away < 5 ? 6 : 0) + N.heat[c] * 2 + random() * 1.5; if (cost >= bs) continue; if (this.M.clear(e, D.set(x, y + 1.0, z))) continue; if (this.M.held(c, this)) continue; best = c; bs = cost; } if (best < 0) return false;
    this.plan = 'cover'; this.planT = r(1.6, 3.2); this.pace = 'run'; this.duckWish = false; return this.to(N.X[best], N.Y[best], N.Z[best]);
  }
  // a few steps to the side while the shooting goes on
  shift(f, way) {
    const N = this.M.nav, cells = N.around(this, 3.6, 90), dx = f.x - this.x, dz = f.z - this.z, l = hypot(dx, dz) || 1; if (random() < 0.4) this.side *= -1; let best = -1, bs = -1e9; for (let n = 0; n < 9 && cells.length; n++) { const c = pick(cells), x = N.X[c] - this.x, z = N.Z[c] - this.z, s = (x * dz - z * dx) / l * this.side * 0.7 + ((x * dx + z * dz) / l) * way + random(); if (s < bs) continue; if (!this.M.clear(D.set(N.X[c], N.Y[c] + 1.45, N.Z[c]), f.chest(B))) continue; best = c; bs = s; } this.pace = 'walk'; if (best >= 0) this.to(N.X[best], N.Y[best], N.Z[best]); else this.path = null;
  }
  to(x, y, z, heat = 0, avoid = null) { const N = this.M.nav; if (!this.M.spend()) return !!this.path; if (avoid) for (const c of N.around(avoid, 7, 120)) N.heat[c] += 0.8; const p = N.path(this, { x, y, z }, heat); if (avoid) for (const c of N.around(avoid, 7, 120)) N.heat[c] = max(0, N.heat[c] - 0.8); this.path = p && p.length > 1 ? p : null; this.at = 1; this.stuck = 0; if (this.plan !== 'fight' && this.plan !== 'cover') this.pace = 'run'; return !!p; }
  reload() { if (this.load > 0 || this.mag >= this.d.rounds) return; this.load = RELOAD[this.d.id] * (1.25 - 0.1 * this.M.cfg.level); this.man.load(this.load); this.burst = 0; }

  // ---- what they do ------------------------------------------------------------------------------------------------------
  update(dt) {
    const L = this.L, M = this.M; this.hurtT += dt; this.shotT += dt; this.cd -= dt; this.rest -= dt; if (this.know) this.know.t += dt; if (this.hurtT > 5 && this.hp < 100) this.hp = min(100, this.hp + dt * 12); if (this.load > 0 && (this.load -= dt) <= 0) { this.load = 0; this.mag = this.d.rounds; }
    this.beat -= dt; if (this.beat <= 0) { const q = M.cfg.level > 1 ? 0.12 : 0.16; this.sense(q + (this.late || 0)); this.late = 0; this.beat += q; } this.planT -= dt; if (this.planT <= 0) { this.planT = 0.4; if (M.live) this.decide(); } if (this.mag < 1 && this.load <= 0) this.reload(); if (this.foe && !this.foe.alive) { this.foe = null; this.sees = false; this.know = null; this.burst = 0; this.rest = r(0.3, 0.9); this.planT = min(this.planT, r(0.3, 0.8)); }
    // ---- feet
    let tx = 0, tz = 0, face = null; const P = this.path, aimAt = this.sees || (this.know && this.know.t < 1.6 && this.foe), near = this.know && hypot(this.know.x - this.x, this.know.z - this.z) < 11; if (P && M.live) { let q = P[this.at]; while (q && hypot(q.x - this.x, q.z - this.z) < 0.30 && abs(q.y - this.y) < 1.2) { this.at++; q = P[this.at]; } if (!q) { this.path = null; this.planT = min(this.planT, this.plan === 'cover' ? r(0.3, 1) : 0.1); if (this.plan === 'cover') { this.duckWish = random() < 0.6; if (this.mag < this.d.rounds * 0.7) this.reload(); } } else { const dx = q.x - this.x, dz = q.z - this.z, d = hypot(dx, dz) || 1, run = this.pace === 'run' && !(aimAt && this.plan !== 'cover') && !(this.plan === 'hunt' && near), sp = (this.duck ? 1.5 : run ? 4.5 : this.sees ? 2.1 : 2.4) * L.run; tx = (dx / d) * sp; tz = (dz / d) * sp; const ahead = P[min(P.length - 1, this.at + (d < 1.2 ? 1 : 0))]; if (hypot(ahead.x - this.x, ahead.z - this.z) > 0.4) face = ahead; } }
    this.duck = this.duck ? this.duckWish && !tx : !!this.duckWish && !tx && !tz; if (!this.duck && this.h < 1.5 && M.space.low(this.x, this.z, 0.24, 1.75, this.y)) this.duck = true; const k = 1 - exp(-dt * 8); this.vx += (tx - this.vx) * k; this.vz += (tz - this.vz) * k; this.h += ((this.duck ? 1.05 : 1.75) - this.h) * (1 - exp(-dt * 9)); const x0 = this.x, z0 = this.z; for (const o of M.all) { if (o === this || !o.alive || abs(o.y - this.y) > 1.3) continue; const dx = this.x - o.x, dz = this.z - o.z, d = hypot(dx, dz); if (d < 0.62 && d > 1e-4) { const f = ((0.62 - d) / d) * 0.5; this.x += dx * f; this.z += dz * f; this.x += (-dz / d) * f * 0.4; this.z += (dx / d) * f * 0.4; } }
    const n = max(1, Math.ceil((hypot(this.vx, this.vz) * dt) / 0.12)); for (let i = 0; i < n; i++) { this.x += (this.vx * dt) / n; this.z += (this.vz * dt) / n; M.space.push(this, 0.27, this.h, this.air > 0.05 ? 0.3 : undefined); } const g = M.space.floor(this.x, this.z, this.y + 0.43); if (g < this.y - (this.air > 0 ? 0.001 : 0.45)) { this.vy -= 13.5 * dt; this.air += dt; this.y = max(g, this.y + this.vy * dt); if (this.y <= g) { this.vy = 0; this.air = 0; M.step(this, 1.4); } } else { this.y += (g - this.y) * (1 - exp(-dt * 16)); this.vy = 0; this.air = 0; }
    if (tx || tz) { const v = hypot(this.x - x0, this.z - z0) / max(dt, 1e-3); this.stuck += v < 0.35 ? dt : -dt * 2; this.stuck = max(0, this.stuck); if (this.stuck > 0.7) { this.stuck = 0; this.tries++; this.path = null; this.planT = 0; if (this.tries > 1) { this.know = this.sees ? this.know : null; this.plan = 'sweep'; this.tries = 0; this.x += r() * 0.05; this.z += r() * 0.05; } } } else this.stuck = 0;
    // ---- eyes and hands: where they want to look, and how far off the sights still are
    const e = this.eye(A); let yw = this.yaw, pt = 0, off = 9; this.foeT += this.sees ? dt : 0; if (aimAt) {
      const f = this.foe; if (this.sees) { const q = this.see.get(f); (q?.high || this.headWish) ? f.eye(B) : f.chest(B); this.ax = B.x; this.ay = B.y; this.az = B.z; } else B.set(this.ax, this.ay, this.az); const dx = B.x - e.x, dy = B.y - e.y, dz = B.z - e.z, d = hypot(dx, dz), busy = min(1, hypot(f.vx, f.vz) / 5) * (1.3 - L.lead * 0.7) + min(1, hypot(this.vx, this.vz) / 3) * 0.5; this.err += (L.keep * (1 + busy) - this.err) * (1 - exp((-dt / L.settle) * 1.6)); this.ex += (gauss() * 1.0 - this.ex) * min(1, dt * 1.8); this.ey += (gauss() * 0.8 - this.ey) * min(1, dt * 1.8); const E = (L.err * this.err * PI) / 180; yw = atan2(-dx, -dz) + this.ex * E; pt = atan2(dy, d) + this.ey * E * 0.7; off = abs(turnTo(this.yaw, atan2(-dx, -dz)));
    } else if (face) { yw = atan2(-(face.x - this.x), -(face.z - this.z)); if (near && this.know) { const a = atan2(-(this.know.x - this.x), -(this.know.z - this.z)); if (abs(turnTo(yw, a)) < 1.2) yw = a; } } else if (this.know && this.know.t < 6) yw = atan2(-(this.know.x - this.x), -(this.know.z - this.z)); else { this.lookT -= dt; if (this.lookT <= 0) { this.lookT = r(0.7, 1.8); this.lookA = this.yaw + r(-1.7, 1.7); } yw = this.lookA ?? this.yaw; }
    const t = turnTo(this.yaw, yw), mv = L.turn * (aimAt ? 1 : 0.62) * dt; this.yaw += clamp(t * (1 - exp(-dt * L.turn * 2)), -mv, mv); this.pitch += (pt - this.pitch) * (1 - exp(-dt * L.turn * 1.6));
    // ---- trigger
    const d = this.d; if (M.live && this.cd <= 0 && this.load <= 0 && this.mag > 0 && aimAt && this.foe?.alive && off < 0.16 && (this.sees || L.lead > 0.7) && this.man.ready > 0.8) { if (this.burst <= 0 && this.rest <= 0) { const dist = hypot(this.foe.x - this.x, this.foe.z - this.z), turnUp = this.sees && M.turn(this, this.foe); if (turnUp) { this.burst = Math.round(r(...L.burst) * (dist < 7 ? 1.7 : dist > 24 ? 0.55 : 1)) + 1; this.headWish = random() < L.head; } else this.rest = 0.25; } if (this.burst > 0) { const fd = D.set(-sin(this.yaw) * cos(this.pitch), sin(this.pitch), -cos(this.yaw) * cos(this.pitch)); if (M.blocked(this, e, fd)) { this.rest = 0.3; this.burst = 0; if (!this.path) this.planT = 0; } else { this.fire(e, fd); this.burst--; if (this.burst <= 0) this.rest = r(...L.rest) * (d.pistol ? 0.5 : 1); } } } else if (!aimAt) this.burst = 0;
    // running off or standing by, the gun comes down
    this.aim = aimAt || (this.know && near) || this.plan === 'sweep' ? 1 : this.know ? 0.6 : 0; this.pose(dt);
  }
  fire(e, dir) {
    const d = this.d, M = this.M, sp = (d.pistol ? 0.008 : 0.006) + min(0.016, d.view * 0.6), a = random() * 6.28, q = sqrt(random()) * sp; C.set(cos(this.yaw), 0, -sin(this.yaw)); const ux = dir.x + C.x * cos(a) * q, uy = dir.y + sin(a) * q, uz = dir.z + C.z * cos(a) * q; dir.set(ux, uy, uz).normalize(); this.mag--; this.cd = (60 / d.rpm) * (d.pistol ? r(1.1, 1.9) : 1); this.shotT = 0; this.man.shot(d.id === 'rv50' ? 2 : 1); M.round(this, e, dir, d);
  }
  pose(dt) { const o = (this.o ||= {}); o.x = this.x; o.y = this.y; o.z = this.z; o.yaw = this.yaw; o.pitch = clamp(this.pitch, -1.1, 1.1); o.vx = this.vx; o.vz = this.vz; o.crouch = this.duck; o.aim = this.aim ?? 0; o.gun = this.d.id; this.man.pose(dt, o); if (this.man.steps !== this.steps) { this.steps = this.man.steps; this.M.step(this, hypot(this.vx, this.vz) > 3.2 ? 1.25 : this.duck ? 0.3 : 0.7); } }
}
const A = new V3(), B = new V3(), C = new V3(), D = new V3();
