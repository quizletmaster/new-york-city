// The stock counter: a slow machine on wheels that sees only what its own lamp lights up.
import * as THREE from 'three';
import { Kit, K } from './kit.js';
import { mesh } from './render.js';
const { PI, sin, cos, hypot, atan2, max, min, abs } = Math, turn = (a) => atan2(sin(a), cos(a));
export const HALF = 0.5, RANGE = 9;

function body() {
  const k = new Kit(); k.paint(0x3b4346, K.paint, 0.45, 0.35).cbox(0, 0.1, 0, 0.58, 0.26, 0.82, 0.05).paint(0xb98a1a, K.paint, 0.5, 0.15).cbox(0, 0.34, -0.06, 0.5, 0.08, 0.62, 0.025);
  k.paint(0x131517, K.rubber, 0.9).cbox(0, 0.1, 0.4, 0.6, 0.1, 0.07, 0.03).cbox(0, 0.1, -0.4, 0.6, 0.1, 0.07, 0.03); for (const x of [-1, 1]) for (const z of [-1, 1]) k.push(x * 0.28, 0.1, z * 0.27, 0, 0, PI / 2).cyl(0, -0.035, 0, 0.1, 0.07, 16).pop();
  k.paint(0x50595b, K.paint, 0.4, 0.5).cbox(0, 0.4, -0.12, 0.13, 0.86, 0.1, 0.015).box(-0.1, 0.42, -0.12, 0.02, 0.8, 0.02).box(0.1, 0.42, -0.12, 0.02, 0.8, 0.02); k.paint(0x1c2022, K.paint, 0.5, 0.3).cbox(0, 0.42, 0.12, 0.34, 0.16, 0.26, 0.03);
  k.paint(0x8a8f8c, K.paint, 0.5, 0.4).path([[0.1, 0.5, -0.1], [0.19, 0.72, -0.1], [0.13, 1.0, -0.1]], 0.01, 6); return k;
}
function head(i) {
  const k = new Kit(); k.paint(0x3b4346, K.paint, 0.45, 0.35).cbox(0, 0, 0, 0.42, 0.17, 0.2, 0.035).paint(0xb98a1a, K.paint, 0.5, 0.15).box(0, 0.168, -0.01, 0.3, 0.012, 0.12).paint(0x14171a, K.rubber, 0.5).cbox(0, 0.03, 0.1, 0.38, 0.11, 0.03, 0.01);
  k.paint(0xffffff, K.glow, 0.3, 0, 11 + i).cbox(0, 0.05, 0.115, 0.33, 0.065, 0.02, 0.008).cyl(0.14, 0.18, -0.03, 0.022, 0.05, 10); return k.paint(0x2a2f31, K.paint, 0.5, 0.4).bar([-0.15, 0.17, -0.03], [-0.17, 0.44, -0.07], 0.005, 5);
}

export class Robot {
  constructor(i, rend, space) { this.i = i; this.rend = rend; this.space = space; this.g = new THREE.Group(); this.body = mesh(body(), rend.solid); this.head = mesh(head(i), rend.solid); this.head.position.set(0, 1.24, -0.12); this.g.add(this.body, this.head); this.g.userData.noShadow = true; rend.scene.add(this.g); }
  reset(dock, beat, awake) { Object.assign(this, { x: dock.x, z: dock.z, h: dock.h, yaw: 0, beat: beat?.map(([x, z]) => ({ x, z })), n: 0, path: null, state: awake ? 'beat' : 'off', meter: 0, t: 0, v: 0, lost: 0, wait: 0, glow: 0, quick: false }); this.place(); }
  setBeat(beat, quick) { this.beat = beat.map(([x, z]) => ({ x, z })); let b = 0, d = 1e9; this.beat.forEach((p, i) => { const q = hypot(p.x - this.x, p.z - this.z); if (q < d) { d = q; b = i; } }); this.n = b; this.path = null; this.quick = quick; }
  wake() { if (this.state === 'off') { this.state = 'wake'; this.t = 0; } }
  get lamp() { return [this.x + sin(this.h) * 0.02, 1.33, this.z + cos(this.h) * 0.02]; }
  place() { this.g.position.set(this.x, 0, this.z); this.g.rotation.y = this.h; this.head.rotation.y = this.yaw; }

  go(to, speed, dt) { // returns true on arrival
    this.re = (this.re || 0) - dt; if (!this.path || this.re <= 0 && hypot(to.x - this.goal.x, to.z - this.goal.z) > 0.6) { this.path = this.space.path(this, to) || [{ ...to }]; this.goal = { ...to }; this.at = min(1, this.path.length - 1); this.re = 0.35; }
    let p = this.path[this.at]; while (p && hypot(p.x - this.x, p.z - this.z) < 0.35) p = this.path[++this.at]; if (!p) { this.path = null; return true; }
    const q = this.path[min(this.at + 1, this.path.length - 1)], want = atan2((p.x + q.x) / 2 - this.x, (p.z + q.z) / 2 - this.z), d = turn(want - this.h), fast = speed > 3, rate = fast ? 6 : 2.3; this.h += max(-rate * dt, min(rate * dt, d)); this.v += (speed * max(0.05, 1 - abs(d) * (fast ? 0.7 : 1.15)) - this.v) * min(1, dt * 5); this.x += sin(this.h) * this.v * dt; this.z += cos(this.h) * this.v * dt; this.space.push(this, 0.33, 1.4); return false;
  }
  // me: {x, z, h (height), dead}. Returns 'seen', 'caught' or nothing.
  update(dt, me, time) {
    const u = this.rend.u, i = this.i; this.t += dt; let out = null;
    if (this.state === 'off') { u.uBotP.value[i].w = 0; u.uGlow.value[11 + i].setScalar(0.02); u.uCap.value[i + 1].set(this.x, this.z, 0.24, 1.35); return null; }
    const dx = me.x - this.x, dz = me.z - this.z, d = hypot(dx, dz), to = atan2(dx, dz), o = this.lamp, look = this.h + this.yaw;
    const inside = d < RANGE && abs(turn(to - look)) < HALF * 0.94, near = d < 1.05, sees = !me.safe && (inside || near) && [0.9, 0.5].some((f) => this.space.sees(o, [me.x, me.h * f, me.z]));
    if (this.state === 'wake') { this.glow = min(1, this.t / 1.6) * (sin(this.t * 40) > -0.3 || this.t > 1 ? 1 : 0.2); this.yaw = sin(this.t * 3) * 0.6; if (this.t > 2) { this.state = 'beat'; this.yaw = 0; } }
    else {
      this.glow = 1; this.meter = max(0, min(1, this.meter + dt * (sees ? 1 / (0.28 + d * 0.085) : -0.45))); const s = this.state;
      const face = (a, r) => { const e = turn(a - this.h); this.h += max(-r * dt, min(r * dt, e)); this.yaw += (max(-0.9, min(0.9, turn(a - this.h))) - this.yaw) * min(1, dt * 6); };
      if (s === 'beat') { if (this.beat && (this.wait -= dt) <= 0 && this.go(this.beat[this.n], this.quick ? 2.1 : 1.45, dt)) { this.n = (this.n + 1) % this.beat.length; this.wait = this.quick ? 0 : 0.7; } this.yaw += (sin(time * 0.9 + i * 2) * 0.42 - this.yaw) * min(1, dt * 3); if (this.meter > 0.12 && sees) { this.state = 'notice'; this.t = 0; this.path = null; out = 'noticed'; } }
      else if (s === 'notice') { this.v = 0; if (sees) this.last = { x: me.x, z: me.z }; face(atan2(this.last.x - this.x, this.last.z - this.z), 2.6); if (this.meter >= 1) { this.state = 'chase'; this.path = null; this.lost = 0; out = 'seen'; } else if (this.meter <= 0 && this.t > 1.2) { this.state = 'search'; this.t = 0; } }
      else if (s === 'chase') { if (sees) { this.last = { x: me.x, z: me.z }; this.lost = 0; } else this.lost += dt; const a = this.go(this.last, 4.15, dt); this.yaw += (max(-0.7, min(0.7, turn(to - this.h))) * (sees ? 1 : 0) - this.yaw) * min(1, dt * 7); this.meter = max(this.meter, 0.4); if (d < 0.95 && sees) out = 'caught'; if (!sees && (a || this.lost > 4)) { this.state = 'search'; this.t = 0; this.path = null; out = 'lost'; } }
      else if (s === 'search') { this.v = 0; this.yaw = sin(this.t * 1.9) * 0.95; if (sees && this.meter > 0.2) { this.state = 'notice'; this.t = 0; } else if (this.t > 3.4) { this.state = 'beat'; this.path = null; } }
    }
    this.place(); this.bob = (this.bob || 0) + this.v * dt; this.body.position.y = sin(this.bob * 22) * 0.003;
    // measure the lamp's reach ray by ray, once over low cover and once under it
    const a0 = this.h + this.yaw, r = this.rend.beam.image.data, half = THREE.DataUtils.toHalfFloat; for (const [row, y] of [[0, 0.5], [1, 1.25]]) for (let n = 0; n < 64; n++) { const a = a0 + ((n + 0.5) / 64 * 2 - 1) * HALF; r[(i * 2 + row) * 64 + n] = half(this.space.ray([o[0], y, o[2]], [sin(a), 0, cos(a)], RANGE)); } this.rend.beam.needsUpdate = true;
    const hot = this.state === 'chase' ? 1 : this.state === 'notice' ? 0.35 + 0.65 * this.meter : 0, f = this.glow * (hot > 0.9 ? 1 + 0.25 * sin(time * 26) : 1), c = u.uBotC.value[i].set(1, 0.74 - hot * 0.64, 0.4 - hot * 0.37).multiplyScalar(1.1 * f);
    u.uBotP.value[i].set(...o, 1); u.uBotD.value[i].set(sin(a0), cos(a0), HALF, RANGE); u.uGlow.value[11 + i].copy(c).multiplyScalar(11); u.uCap.value[i + 1].set(this.x, this.z, 0.24, 1.35); return out;
  }
}
