// What you hold: a boxy rail lantern. Its back plate has one light per breaker, so your progress is in your hand.
import * as THREE from 'three';
import { Kit, K } from './kit.js';
import { mesh } from './render.js';
const { PI, sin, cos, max, min } = Math;
const GLOVE = 0x2b231c, SLEEVE = 0x1d232b;

function arm(k, a, b) {
  k.paint(0x2a211b, K.cloth, 0.8).bar(a, [a[0] + (b[0] - a[0]) * 0.16, a[1] + (b[1] - a[1]) * 0.16, a[2] + (b[2] - a[2]) * 0.16], 0.034, 12, 0.041);
  const q = (t) => a.map((v, i) => v + (b[i] - v) * t);
  k.paint(SLEEVE, K.cloth, 0.95).bar(q(0.13), q(0.2), 0.05, 14, 0.048).bar(q(0.17), q(1), 0.045, 14, 0.07).paint(0xb9bcb8, K.cloth, 0.35).bar(q(0.34), q(0.4), 0.0545, 14, 0.056);
}
function lantern() {
  const k = new Kit(), Y = -0.16;
  k.paint(0x2e3233, K.paint, 0.5, 0.25).cbox(0, Y - 0.075, 0, 0.14, 0.15, 0.17, 0.014).paint(0x121416, K.rubber, 0.85);
  for (const x of [-1, 1]) for (const y of [-1, 1]) k.cbox(x * 0.066, Y + y * 0.07 - 0.014, 0, 0.026, 0.028, 0.184, 0.008);
  k.paint(0x15181a, K.rubber, 0.7).cbox(0, Y - 0.05, 0.084, 0.104, 0.1, 0.008, 0.003);
  for (let i = 0; i < 3; i++) { const x = (i - 1) * 0.031; k.paint(0x4b5152, K.paint, 0.35, 0.8).push(x, Y + 0.022, 0.087, 0, PI / 2).cyl(0, 0, 0, 0.0125, 0.005, 16).pop().paint(0xffffff, K.glow, 0.3, 0, 15 + i).push(x, Y + 0.022, 0.0915, 0, PI / 2).cyl(0, 0, 0, 0.0092, 0.003, 16).pop(); }
  k.paint(0x6b6f6c, K.paint, 0.4, 0.5); for (let i = 0; i < 4; i++) k.box(0, Y - 0.038 + i * 0.011, 0.089, 0.07, 0.004, 0.003);
  k.paint(0x5a5f5e, K.paint, 0.35, 0.8).push(0, Y, -0.084, 0, -PI / 2).cyl(0, 0, 0, 0.062, 0.03, 24).pop().paint(0xffffff, K.glow, 0.3, 0, 14).push(0, Y, -0.1145, 0, -PI / 2).disc(0, 0, 0, 0.055, 24).pop();
  k.paint(0x5a5f5e, K.paint, 0.35, 0.8); for (const z of [-0.07, 0.07]) k.bar([0, Y + 0.07, z], [0, -0.012, z], 0.0075, 8); k.paint(0x17191b, K.rubber, 0.8).bar([0, 0, -0.078], [0, 0, 0.078], 0.0135, 12);
  k.paint(GLOVE, K.cloth, 0.85).cbox(0.046, -0.042, 0.004, 0.032, 0.072, 0.116, 0.014); for (let i = 0; i < 4; i++) { const z = -0.047 + i * 0.031; k.path([[0.052, 0.01, z], [0.04, 0.026, z], [0.022, 0.035, z], [0.002, 0.035, z], [-0.016, 0.026, z], [-0.027, 0.01, z], [-0.025, -0.008, z], [-0.012, -0.019, z]], 0.0142 - (i === 3 ? 0.0015 : 0), 12).ball(0.05, 0.012, z, 0.0165, 12); }
  k.path([[0.052, -0.03, 0.066], [0.03, -0.022, 0.078], [-0.004, -0.02, 0.07]], 0.015, 9); arm(k, [0.06, -0.045, 0.055], [0.3, -0.34, 0.42]);
  return k;
}
function reach() {
  const k = new Kit(); k.paint(GLOVE, K.cloth, 0.85).cbox(0, -0.04, 0, 0.088, 0.085, 0.034, 0.014);
  for (let i = 0; i < 4; i++) { const x = -0.033 + i * 0.022, l = [0.05, 0.058, 0.056, 0.044][i]; k.path([[x, 0.04, 0], [x, 0.04 + l * 0.6, -0.018], [x, 0.04 + l * 0.72, -0.05]], 0.0112, 8).ball(x, 0.04, 0, 0.0128, 8); }
  k.path([[0.04, -0.02, -0.005], [0.064, 0.012, -0.022], [0.056, 0.03, -0.046]], 0.0125, 8); arm(k, [0, -0.045, 0.004], [-0.17, -0.5, 0.26]); return k;
}

export class Hands {
  constructor(rend) {
    this.root = new THREE.Group(); this.lamp = mesh(lantern(), rend.hand); this.left = mesh(reach(), rend.hand); this.lamp.frustumCulled = this.left.frustumCulled = false; this.root.add(this.lamp, this.left); rend.hands.add(this.root);
    this.sx = this.sy = 0; this.t = 9; this.drop = 0; this.kick = 0;
  }
  use() { this.t = 0; }
  // dx, dy: how far the view turned this frame. The lantern lags a little, inside fixed limits, so it never crosses the middle.
  update(dt, cam, o) {
    const k = 1 - Math.exp(-dt * 9), c = (v, m) => max(-m, min(m, v)); this.sx += (c(o.dx * 1.6, 0.045) - this.sx) * k; this.sy += (c(o.dy * 1.4, 0.03) - this.sy) * k; this.drop += ((o.on ? 0 : 0.055) + (o.run ? 0.03 : 0) - this.drop) * k;
    const a = o.step * PI, m = o.move * (o.steady ? 0.35 : 1), W = cam.aspect < 1 ? 0.105 : min(0.335, 0.188 * cam.aspect); this.root.position.copy(cam.position); this.root.quaternion.copy(cam.quaternion);
    this.lamp.position.set(W + this.sx + sin(a) * 0.007 * m, -0.142 - this.drop + this.sy - Math.abs(cos(a)) * 0.008 * m + sin(o.time * 1.3) * 0.0016, -0.72); this.lamp.scale.setScalar(0.88 * max(0.62, min(1, cam.aspect / 1.35))); this.lamp.rotation.set(0.4 + this.sy * 1.2 + (o.run ? -0.1 * o.move : 0), 0.2 + this.sx * 1.5, sin(a) * 0.02 * m - this.sx * 0.9);
    this.t += dt; const t = this.t / 0.62, e = t >= 1 ? 0 : sin(min(1, t * 2.6) * PI / 2) * (t < 0.55 ? 1 : 0.5 + 0.5 * cos(((t - 0.55) / 0.45) * PI)), p = t > 0.3 && t < 1 ? min(1, (t - 0.3) * 5) : 0; this.left.visible = t < 1;
    this.left.position.set(-0.4 + 0.33 * e, -0.5 + 0.44 * e - p * 0.1, -0.42 - 0.22 * e); this.left.rotation.set(-0.5 + 0.2 * e - p * 0.35, -0.2, -0.3 + 0.25 * e);
  }
}
