// A match: two sides, who is where, what a round does when it lands, and who is winning.
import * as THREE from 'three';
import { GUNS } from './guns.js';
import { Bot, LEVELS, HURT } from './bots.js';
import { Person, LOOKS, loadPeople } from './people.js';
const V3 = THREE.Vector3, { PI, sin, cos, min, max, abs, hypot, exp, atan2, random } = Math, r = (a = -1, b = 1) => a + random() * (b - a), pick = (l) => l[(random() * l.length) | 0], mix = (l) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = (random() * (i + 1)) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };

export const SIDES = { lamp: { name: 'Lamplighters', note: 'Town militia. They keep the lights on.', names: ['Wick', 'Pell', 'Marlow', 'Juno', 'Tallow', 'Ember', 'Sexton', 'Dot'] }, crow: { name: 'Rust Crows', note: 'Scrap raiders. They want the lights off.', names: ['Rook', 'Gristle', 'Magpie', 'Scab', 'Diesel', 'Nettle', 'Husk', 'Splint'] } };
export const ARMS = { mixed: ['Mixed', [0, 1, 2, 3, 0, 1, 2, 3, 4, 5]], rifles: ['Rifles', [0, 1]], smgs: ['SMGs', [2, 3]], pistols: ['Pistols', [4, 5]] };
export const PARTS = { head: 3, body: 1, arm: 0.75, leg: 0.8 };

export class Match {
  static need(cfg) { const o = cfg.side === 'lamp' ? 'crow' : 'lamp', f = (s, n) => LOOKS[s].slice(0, min(LOOKS[s].length, n)); return [...f(cfg.side, cfg.mates), ...f(o, cfg.foes)]; }
  static load(R, cfg) { return loadPeople(R, Match.need(cfg), R.name === 'high'); }
  constructor(G, cfg) {
    this.G = G; this.cfg = cfg; this.map = G.map; this.nav = G.map.nav; this.space = G.map.S; this.T = G.map.T; this.n = 0; this.foeSide = cfg.side === 'lamp' ? 'crow' : 'lamp'; this.score = [0, 0]; this.round_ = 0; this.time = 0; this.live = false; this.over = false; this.feed = []; this.budget = 2; this.spots = spawns(G.map); this.fired = new Map();
    const me = (this.me = { you: true, name: 'You', team: 0, kills: 0, deaths: 0, shots: 0, hits: 0, heads: 0, hp: 100, alive: false, m: G.me, eye: (o) => o.copy(G.R.cam.position), chest: (o) => o.set(G.me.x, G.me.y + G.me.h * 0.68, G.me.z), get x() { return this.m.x; }, get y() { return this.m.y; }, get z() { return this.m.z; }, get vx() { return this.m.vx; }, get vz() { return this.m.vz; }, get duck() { return this.m.duck; }, hurtT: 9 }); this.all = [me];
    const add = (team, n, side, arms) => { const names = mix(SIDES[side].names), looks = LOOKS[side], guns = mix(ARMS[arms][1]); for (let i = 0; i < n; i++) { const man = new Person(G.R, looks[i % looks.length]); man.onDrop = (p) => this.G.snd.body(hypot(p.x - G.me.x, p.z - G.me.z) + 1, G.pan(p)); this.all.push(new Bot(this, { team, name: names[i], gun: guns[i % guns.length], man })); } }; add(0, cfg.mates, cfg.side, cfg.mateArms); add(1, cfg.foes, this.foeSide, cfg.foeArms); this.teams = [this.all.filter((f) => f.team === 0), this.all.filter((f) => f.team === 1)]; this.bots = this.all.filter((f) => !f.you); G.fx.who = (from, dir, far, d) => this.mine(from, dir, far, d); this.begin();
  }
  end() { for (const b of this.bots) b.man.free(); this.G.fx.who = null; this.over = true; }
  foes(f) { return this.teams[1 - f.team]; }

  // ---- rounds ------------------------------------------------------------------------------------------------------------
  begin() {
    this.round_++; this.live = false; this.wait = 3.2; this.hurry = false; this.roundT = 0; this.nav.heat.fill(0); const flip = this.cfg.mode === 'last' && this.round_ % 2 === 0; this.flip = flip; for (const t of [0, 1]) { const own = mix(this.spots[flip ? 1 - t : t]).slice(); this.teams[t].forEach((f, i) => this.place(f, own[i % own.length])); } this.G.ready?.(this.round_);
  }
  place(f, s) { if (f.you) { f.hp = 100; f.alive = true; f.hurtT = 9; f.by = null; this.G.arrive(s); } else f.spawn(s); f.safe = 1.2; }
  // somewhere to come back: on your own side if that is clear, and never in front of an enemy
  spot(f) { const foes = this.foes(f).filter((e) => e.alive), own = this.flip ? 1 - f.team : f.team; let best = null, bs = -1e9; for (const t of [0, 1]) for (const s of this.spots[t]) { let d = 60; for (const e of foes) { const q = hypot(e.x - s.x, e.z - s.z) + abs(e.y - s.y) * 2; d = min(d, q); if (q < 34 && this.clear(P.set(s.x, s.y + 1.5, s.z), e.chest(Q))) d -= 26; } for (const a of this.all) if (a !== f && a.alive && hypot(a.x - s.x, a.z - s.z) < 1) d -= 30; const v = min(d, 30) + (t === own ? 9 : 0) + random() * 7; if (v > bs) { bs = v; best = s; } } return best; }

  // ---- what bots ask --------------------------------------------------------------------------------------------------------
  clear(a, b) { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l = hypot(dx, dy, dz) || 1e-6; return !this.T.ray(a.x, a.y, a.z, dx / l, dy / l, dz / l, l - 0.05); }
  spend() { if (this.budget <= 0) return false; this.budget--; return true; }
  held(c, b) { const N = this.nav; return this.bots.some((o) => o !== b && o.alive && hypot(o.x - N.X[c], o.z - N.Z[c]) < 0.9); }
  tell(b, foe) { if (b.team === 0 && this.me.alive && this.live) this.G.call(b, foe); for (const a of this.teams[b.team]) if (!a.you && a !== b && a.alive && !a.sees && hypot(a.x - b.x, a.z - b.z) < 10 + 7 * this.cfg.level) { if (random() < 0.10 + 0.07 * this.cfg.level) a.learn(foe.x, foe.y, foe.z, 1.2, foe); } }
  // only so many shoot at the same person at once; the others hold until it is their turn
  turn(b, foe) { if (!foe.you) return true; const now = this.time; let n = 0; for (const [o, t] of this.fired) { if (now - t > 1.1 || !o.alive) this.fired.delete(o); else if (o !== b) n++; } if (n >= b.L.crowd) return false; this.fired.set(b, now); return true; }
  // a friend stands in the way
  blocked(b, o, d) { for (const a of this.teams[b.team]) { if (a === b || !a.alive) continue; const dx = a.x - o.x, dz = a.z - o.z, t = dx * d.x + dz * d.z; if (t < 0.3 || t > 30) continue; if (hypot(dx - d.x * t, dz - d.z * t) < 0.42 && abs(o.y + d.y * t - a.y - 0.9) < 1.1) return true; } return false; }
  // where to go when nothing is happening: stay with the player, or push towards the other side
  errand(b) {
    const N = this.nav, me = this.me; if (b.team === 0 && me.alive && b.id % 3 !== 0 && !this.hurry) { const c = N.around(me, 9, 300), m = this.G.me, fx = -sin(m.yaw), fz = -cos(m.yaw); for (let i = 0; i < 10 && c.length > 20; i++) { const q = N.pos(c[(c.length * r(0.2, 1)) | 0]), dx = q.x - m.x, dz = q.z - m.z, d = hypot(dx, dz); if (d > 2 && (dx * fx + dz * fz) / d < 0.86) return q; } } const foes = this.foes(b).filter((e) => e.alive); if (foes.length && (this.hurry || random() < 0.35 + 0.1 * this.cfg.level)) { const f = pick(foes); const c = N.around(f, 12, 420); if (c.length) return N.pos(pick(c)); }
    for (let i = 0; i < 12; i++) { const c = (random() * N.n) | 0; if (N.part[c] !== N.main) continue; const p = N.pos(c); if (hypot(p.x - b.x, p.z - b.z) < 8) continue; return p; } return null;
  }
  step(f, k) { const m = this.G.me, d = hypot(f.x - m.x, f.z - m.z) + abs(f.y - m.y) * 1.5; if (d < 18) this.G.snd.foot(k, d, this.G.pan(f)); if (k > 0.9) for (const e of this.foes(f)) if (!e.you) e.hear(f.x, f.y, f.z, 9, f); }
  noise(f, d) { const loud = d.quiet ? 15 : 46; for (const e of this.foes(f)) if (!e.you) e.hear(f.x, f.y, f.z, loud, f); }

  // ---- rounds in the air ------------------------------------------------------------------------------------------------------
  // the first person a line meets. {t, part, who}
  meets(from, dir, far, by, friends) { let best = null; for (const f of this.all) { if (f === by || !f.alive || (!friends && f.team === by.team)) continue; const h = f.you ? this.self(from, dir, far) : f.man.hit(from, dir, far); if (h && (!best || h.t < best.t)) { h.who = f; best = h; far = h.t; } } return best; }
  self(o, d, far) { const m = this.G.me, y = m.y, h = m.h, tr = (rr, lo, hi) => { const dx = o.x - m.x, dz = o.z - m.z, a = d.x * d.x + d.z * d.z, b = dx * d.x + dz * d.z, c = dx * dx + dz * dz - rr * rr, q = b * b - a * c; if (q < 0 || a < 1e-9) return null; const t = (-b - Math.sqrt(q)) / a, yy = o.y + d.y * t; return t > 0 && t < far && yy > lo && yy < hi ? t : null; }; const a = tr(0.12, y + h - 0.24, y + h + 0.02), b = tr(0.24, y + 0.75 * (h / 1.75), y + h - 0.24), c = tr(0.20, y, y + 0.75 * (h / 1.75)); if (a !== null && (b === null || a <= b)) return { t: a, part: 'head' }; if (b !== null) return { t: b, part: 'body' }; return c !== null ? { t: c, part: 'leg' } : null; }
  // a bot fires
  round(b, e, dir, d) {
    const G = this.G, h = this.T.ray(e.x, e.y, e.z, dir.x, dir.y, dir.z, 90), w = h ? h.t : 90, hit = this.meets(e, dir, w, b, this.cfg.ff), cam = G.R.cam.position, mz = b.man.muzzle(M), dist = mz.distanceTo(cam), end = hit ? hit.t : w, seen = dist < 45; G.fx.burst(mz, dir, d, dist < 16); if (!d.quiet || random() < 0.4) G.fx.streak(mz, P.copy(e).addScaledVector(dir, end), d.quiet ? 0.45 : 1); G.snd.away(d, dist, G.pan(b), this.clear(cam, mz)); this.noise(b, d); b.shots = (b.shots || 0) + 1;
    if (hit) { const at = P.copy(e).addScaledVector(dir, hit.t).clone(); if (!hit.who.you) G.fx.flesh(at, dir, hit.part, false); this.wound(hit.who, b, hit.part, d, dir, at); } else if (h && seen) { const at = P.copy(e).addScaledVector(dir, h.t).clone(); G.fx.strike(at, h, dir, d.id === 'rv50' ? 2 : d.id === 'kr74' ? 1.35 : 1, d); if (at.distanceTo(cam) < 14) G.snd.hit(at.type, at.distanceTo(cam) + 2, G.pan(at)); }
    // a near miss goes past your ear
    if (b.team === 1 && this.me.alive && !(hit && hit.who.you)) { const ox = cam.x - e.x, oy = cam.y - e.y, oz = cam.z - e.z, t = ox * dir.x + oy * dir.y + oz * dir.z; if (t > 2 && t < end && hypot(ox - dir.x * t, oy - dir.y * t, oz - dir.z * t) < 1.1) { G.snd.whiz(r(-0.8, 0.8)); G.shake(0.12); } }
  }
  // you fire
  mine(from, dir, far, d) { const me = this.me; me.shots++; this.noise(me, d); if (!this.live) return null; const h = this.meets(from, dir, far, me, this.cfg.ff); if (!h) return null; const at = P.copy(from).addScaledVector(dir, h.t).clone(), man = h.who.man; this.G.fx.flesh(at, dir, h.part, /^(crow3)$/.test(man.name) && h.part === 'head'); me.hits++; if (h.part === 'head') me.heads++; this.G.snd.hit('soft', h.t, 0); const dead = this.wound(h.who, me, h.part, d, dir, at); this.G.mark(dead, h.part === 'head', h.who.team === 0); return h; }
  wound(f, by, part, d, dir, at) {
    if (!f.alive || (f.safe > 0 && f.you)) return false; let k = HURT[d.id] * (part === 'head' && d.id === 'rv50' ? 2 : PARTS[part]); if (by.you || by.team === 0) k *= by.you ? 1 : 0.7; else k *= f.you ? LEVELS[this.cfg.level].hurt : 0.7; if (f.you && part === 'head') k *= 0.66; f.hp -= k; f.hurtT = 0; if (f.you) this.G.struck(dir, k, by); else { f.hit(by); f.man.hurt(dir.x, dir.z, min(1, 0.3 + k / 60)); } if (f.hp > 0) return false; this.fall(f, by, part, d, dir, at, k); return true;
  }
  fall(f, by, part, d, dir, at, k) {
    f.alive = false; f.hp = 0; f.deaths++; f.back = f.you ? 4 : 4.6 + random(); if (by !== f) { if (by.team !== f.team) { by.kills++; if (this.cfg.mode === 'team') this.score[by.team]++; } else by.kills--; } this.nav.danger(f, 5, 1.2); if (f.you) { f.by = by; this.G.died(by, d); } else { const imp = new V3().copy(dir).multiplyScalar(min(5.5, 1.8 + k * 0.035) * (d.id === 'rv50' ? 1.5 : 1)); imp.y += 0.5; f.man.fall(imp, at, new V3(f.vx, 0, f.vz)); } this.G.note(by, f, d, part === 'head'); this.check();
  }
  check() {
    if (!this.live || this.over) return; const c = this.cfg; if (c.mode === 'team') { const w = c.limit && this.score.findIndex((s) => s >= c.limit); if (c.limit && w >= 0) this.finish(w); return; } const left = this.teams.map((t) => t.filter((f) => f.alive).length); if (left[0] && left[1]) return; const w = left[0] ? 0 : left[1] ? 1 : -1; this.live = false; if (w >= 0) this.score[w]++; if (w >= 0 && this.score[w] >= c.rounds) { this.finish(w); return; } this.gap = 4.5; this.G.roundOver(w);
  }
  finish(w) { this.live = false; this.over = true; this.won = w; this.gap = 2.6; this.G.finish(w); }

  // ---- every frame --------------------------------------------------------------------------------------------------------------
  update(dt) {
    const G = this.G, c = this.cfg, me = this.me; this.budget = min(3, this.budget + dt * 70); if (this.wait > 0) { const a = Math.ceil(this.wait); this.wait -= dt; if (this.wait <= 0) { this.live = true; G.go(); } else if (Math.ceil(this.wait) !== a) G.count(a - 1); } if (this.live) { this.time += dt; this.roundT += dt; } if (this.live && c.mode === 'last' && this.roundT > 75) this.hurry = true; this.coolT = (this.coolT || 0) + dt; if (this.coolT > 1) { this.nav.cool(this.coolT); this.coolT = 0; }
    me.hurtT += dt; if (me.alive && me.hurtT > 5 && me.hp < 100) me.hp = min(100, me.hp + dt * 14); for (const f of this.all) { if (f.safe > 0) f.safe -= dt; if (!f.alive && c.mode === 'team' && !this.over && (f.back -= dt) <= 0 && !f.you) this.place(f, this.spot(f)); }
    for (const b of this.bots) { if (b.alive) b.update(dt); else { b.man.ragdoll(dt, this.space); if (c.mode === 'team') b.man.u.uFade.value = min(1, max(0, b.back / 0.7)); } }
    // leave room for you to walk, and do not draw in detail what you cannot see
    if (me.alive) for (const b of this.bots) if (b.alive && abs(b.y - me.y) < 1.3) { const m = G.me, dx = m.x - b.x, dz = m.z - b.z, d = hypot(dx, dz); if (d < 0.55 && d > 1e-4) { const f = ((0.55 - d) / d) * 0.5; m.x += dx * f; m.z += dz * f; } } const cam = G.R.cam; FM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); FR.setFromProjectionMatrix(FM); for (const b of this.bots) { const man = b.man, d = man.ball.center.distanceTo(cam.position); man.lod(d); man.seen(FR.intersectsSphere(man.ball)); }
    if (this.gap > 0) { this.gap -= dt; if (this.gap <= 0) { if (this.over) G.results(); else this.begin(); } } if (this.live && c.mode === 'team' && c.minutes && this.time >= c.minutes * 60) this.finish(this.score[0] === this.score[1] ? -1 : this.score[0] > this.score[1] ? 0 : 1); if (this.live && c.mode === 'last' && this.roundT > 240) { const q = this.teams.map((t) => t.filter((f) => f.alive).length); this.live = false; const w = q[0] === q[1] ? -1 : q[0] > q[1] ? 0 : 1; if (w >= 0) this.score[w]++; if (w >= 0 && this.score[w] >= c.rounds) this.finish(w); else { this.gap = 4.5; G.roundOver(w); } }
  }
  left() { const c = this.cfg; return c.mode === 'team' ? (c.minutes ? max(0, c.minutes * 60 - this.time) : this.time) : max(0, 240 - this.roundT); }
}
const P = new V3(), Q = new V3(), M = new V3(), FM = new THREE.Matrix4(), FR = new THREE.Frustum();

// Where each side starts. Maps can name places; otherwise take ones well spread over the two ends.
export function spawns(map) {
  if (map.spots) return map.spots; const N = map.nav, T = map.T, face = (x, y, z) => { let a = 0, b = -1; const cx = (map.box[0] + map.box[2]) / 2, cz = (map.box[1] + map.box[3]) / 2, to = atan2(-(cx - x), -(cz - z)); for (let i = 0; i < 16; i++) { const w = (i / 16) * 2 * PI, h = T.ray(x, y + 1.5, z, -sin(w), 0, -cos(w), 24), s = (h ? h.t : 24) * (1.25 + cos(w - to)); if (s > b) { b = s; a = w; } } return a; };
  let sets; if (map.spawns) sets = map.spawns.map((l) => l.map(([x, y, z]) => N.near({ x, y, z })).filter((c) => c >= 0)); else { const cells = []; for (let c = 0; c < N.n; c++) if (N.part[c] === N.main && N.C[c] < 1.2) cells.push(c); cells.sort((a, b) => N.Z[a] - N.Z[b]); const k = (cells.length * 0.24) | 0; sets = [cells.slice(-k), cells.slice(0, k)].map((l) => { const o = [l[(l.length / 2) | 0]]; while (o.length < 9) { let b = -1, bd = -1; for (let i = 0; i < l.length; i += 3) { let d = 1e9; for (const q of o) d = min(d, hypot(N.X[l[i]] - N.X[q], N.Z[l[i]] - N.Z[q])); if (d > bd) { bd = d; b = l[i]; } } o.push(b); } return o; }); }
  return (map.spots = sets.map((l) => l.map((c) => { const p = N.pos(c); p.yaw = face(p.x, p.y, p.z); return p; })));
}
