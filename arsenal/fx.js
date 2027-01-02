// What a shot leaves behind: fire, smoke, brass on the floor, sparks, chips and holes.
import * as THREE from 'three';
import { GUN_V, GUN_F, FLASH_V, FLASH_F, BITS_V, BITS_F } from './gunshader.js';
const V3 = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4, { random, sin, cos, PI, min, max, abs, exp, hypot, tan } = Math, r = (a = -1, b = 1) => a + random() * (b - a), v = (value) => ({ value });

// A fixed pool of soft points. size in metres; seed below 0 = glowing, above 90 = a hard chip, between = smoke.
class Bits {
  constructor(scene, R, n) {
    this.n = n; this.list = []; const g = this.geo = new THREE.BufferGeometry(); this.p = new Float32Array(n * 3); this.a = new Float32Array(n * 4); this.b = new Float32Array(n * 4); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('aA', new THREE.BufferAttribute(this.a, 4)); g.setAttribute('aBc', new THREE.BufferAttribute(this.b, 4));
    this.u = { uNoise: R.u.uNoise, uPix: v(600) }; const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: BITS_V, fragmentShader: BITS_F, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); m.frustumCulled = false; m.userData.noShadow = true; m.renderOrder = 9; scene.add(m); this.m = m;
  }
  add(o) { if (this.list.length >= this.n) this.list.shift(); this.list.push({ t: 0, g: 0, drag: 0, grow: 0, in: 0.02, ...o }); }
  step(dt, hit) {
    const { p, a, b } = this, L = this.list; let k = 0; for (let i = 0; i < L.length; i++) { const q = L[i]; q.t += dt; if (q.t >= q.life) continue; const f = exp(-q.drag * dt); q.v.y -= q.g * dt; q.v.multiplyScalar(f); const ox = q.p.x, oy = q.p.y, oz = q.p.z; q.p.addScaledVector(q.v, dt); if (q.hard && hit) { const l = q.v.length() * dt; if (l > 1e-4) { const h = hit.ray(ox, oy, oz, (q.p.x - ox) / l, (q.p.y - oy) / l, (q.p.z - oz) / l, l); if (h) { q.p.set(ox + h.n[0] * 0.01, oy + h.n[1] * 0.01, oz + h.n[2] * 0.01); const d = q.v.x * h.n[0] + q.v.y * h.n[1] + q.v.z * h.n[2]; q.v.x = (q.v.x - 2 * d * h.n[0]) * 0.4; q.v.y = (q.v.y - 2 * d * h.n[1]) * 0.35; q.v.z = (q.v.z - 2 * d * h.n[2]) * 0.4; } } } L[k++] = q; } L.length = k;
    for (let i = 0; i < k; i++) { const q = L[i], s = q.t / q.life, al = q.al * min(1, q.t / q.in) * (1 - s) ** (q.fade || 1); p.set([q.p.x, q.p.y, q.p.z], i * 3); a.set([q.c[0], q.c[1], q.c[2], al], i * 4); b.set([q.s + q.grow * Math.sqrt(q.t), q.seed, 0, 0], i * 4); } for (const n in this.geo.attributes) this.geo.attributes[n].needsUpdate = true; this.geo.setDrawRange(0, k); this.m.visible = k > 0;
  }
}

export class Fx {
  constructor(R, trace, W) {
    this.R = R; this.T = trace; this.W = W; this.room = new Bits(R.scene, R, 420); this.near = new Bits(R.hands, R, 90); this.flashT = 0; this.puffs = []; this.shots = 0; this.wisp = 0;
    // muzzle fire: a star facing you and four tongues along the barrel
    const P = [], U = [], C = [], I = [], quad = (a, b, c, d, k) => { const n = P.length / 3; P.push(...a, ...b, ...c, ...d); U.push(0, 0, 1, 0, 1, 1, 0, 1); for (let i = 0; i < 4; i++) C.push(k, 0, 0); I.push(n, n + 1, n + 2, n, n + 2, n + 3); }; quad([-1, -1, -0.10], [1, -1, -0.10], [1, 1, -0.10], [-1, 1, -0.10], 0); for (let i = 0; i < 3; i++) { const t = (i * PI) / 3, x = cos(t) * 0.62, y = sin(t) * 0.62; quad([-x, -y, 0.05], [-x, -y, -2.4], [x, y, -2.4], [x, y, 0.05], 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); this.fu = { uNoise: R.u.uNoise, uSeed: v(0), uK: v(0), uArms: v(5) };
    this.fire = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.fu, vertexShader: FLASH_V, fragmentShader: FLASH_F, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); this.fire.frustumCulled = false; this.fire.userData.noSelf = true; this.fire.renderOrder = 8; this.fire.visible = false; R.hands.add(this.fire);
    this.holes(); this.brass();
  }
  // ---- bullet holes ------------------------------------------------------------------------------------
  holes() { const N = this.hn = 160, g = this.hg = new THREE.BufferGeometry(), at = (n, s) => { const a = new THREE.BufferAttribute(new Float32Array(N * 4 * s), s); g.setAttribute(n, a); return a; }; this.h = { p: at('position', 3), n: at('normal', 3), c: at('aC', 3), m: at('aM', 4), u: at('aU', 2), s: at('aS', 2) }; const I = []; for (let i = 0; i < N; i++) I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); g.setIndex(I); const m = new THREE.Mesh(g, this.R.cut); m.frustumCulled = false; m.userData.noShadow = true; this.R.scene.add(m); this.hi = 0; }
  hole(p, n, type, size) {
    const N = new V3(...n), a = abs(n[1]) > 0.9 ? new V3(1, 0, 0) : new V3(0, 1, 0), t = new V3().crossVectors(a, N).normalize(), b = new V3().crossVectors(N, t), w = r(0, 6.28), c = cos(w), s = sin(w), i = (this.hi++ % this.hn) * 4, sd = random() * 7, H = this.h; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, y], k) => { const X = (x * c - y * s) * size, Y = (x * s + y * c) * size, j = i + k; H.p.setXYZ(j, p.x + t.x * X + b.x * Y + n[0] * 0.002, p.y + t.y * X + b.y * Y + n[1] * 0.002, p.z + t.z * X + b.z * Y + n[2] * 0.002); H.n.setXYZ(j, ...n); H.c.setXYZ(j, 0.2, 0.2, 0.2); H.m.setXYZW(j, 24, 0.6, 0, 0); H.u.setXY(j, x, y); H.s.setXY(j, sd, type); }); for (const k in H) H[k].needsUpdate = true;
  }
  // ---- brass --------------------------------------------------------------------------------------------
  brass() {
    const ring = (pts) => { // a turned shape, 1 long, radius 1, mouth towards -z
      const S = 12, p = [], nn = [], ix = []; for (let j = 0; j < pts.length - 1; j++) { const [r0, z0] = pts[j], [r1, z1] = pts[j + 1], l = hypot(z1 - z0, r1 - r0) || 1, nr = -(z1 - z0) / l, nz = (r1 - r0) / l, o = p.length / 3; for (let i = 0; i <= S; i++) { const t = (i / S) * 2 * PI; p.push(cos(t) * r0, sin(t) * r0, z0, cos(t) * r1, sin(t) * r1, z1); nn.push(cos(t) * nr, sin(t) * nr, nz, cos(t) * nr, sin(t) * nr, nz); if (i < S) { const a = o + i * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } } } return { p, nn, ix }; };
    const oct = (x, y, z) => { const l = abs(x) + abs(y) + abs(z) || 1; x /= l; y /= l; if (z < 0) { const a = (1 - abs(y)) * (x >= 0 ? 1 : -1), b = (1 - abs(x)) * (y >= 0 ? 1 : -1); return [a, b]; } return [x, y]; };
    const rim = [[0, 0.5], [0.42, 0.5], [0.46, 0.485], [0.94, 0.5], [1, 0.49], [1, 0.465], [0.86, 0.455], [0.86, 0.43], [0.98, 0.41]], shapes = [[...rim, [0.94, -0.5], [0.86, -0.5], [0.84, 0.3], [0, 0.3]], [...rim, [0.93, -0.18], [0.64, -0.28], [0.63, -0.5], [0.56, -0.5], [0.55, 0.0], [0, 0.0]]];
    const mk = (s) => { const { p, nn, ix } = ring(s), g = new THREE.BufferGeometry(), n = p.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const o = new Int16Array(n * 2), k = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const e = oct(nn[i * 3], nn[i * 3 + 1], nn[i * 3 + 2]); o[i * 2] = e[0] * 32767; o[i * 2 + 1] = e[1] * 32767; k[i * 4] = 7; } g.setAttribute('aN', new THREE.BufferAttribute(o, 2, true)); g.setAttribute('aK', new THREE.BufferAttribute(k, 4, true)); g.setAttribute('aT', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2)); g.setIndex(ix); return g; };
    const blank = new THREE.DataTexture(new Uint8Array([255, 0, 0, 255]), 1, 1); blank.needsUpdate = true; const U = (t) => ({ ...this.R.u, ...this.R.gu, uMap: v(blank), uTint: v(Array.from({ length: 40 }, () => new V3(...t))), uRoot: v(new M4()), uHeat: v(new THREE.Vector4()), uLens: v(new THREE.Vector4()), uWear: v(1), uMin: v(new V3()), uSize: v(new V3(1, 1, 1)) });
    const mats = [[1, 1, 1], [0.34, 0.42, 0.72]].map((t) => new THREE.ShaderMaterial({ uniforms: U(t), vertexShader: GUN_V, fragmentShader: GUN_F, side: THREE.DoubleSide })); this.inst = [0, 1, 2].map((k) => { const g = mk(shapes[k ? 1 : 0]), m = mats[k === 2 ? 1 : 0]; return [this.R.scene, this.R.hands].map((s) => { const q = new THREE.InstancedMesh(g, m, 64); q.frustumCulled = false; q.userData.noShadow = true; q.userData.noSelf = true; q.count = 0; s.add(q); return q; }); }); this.shells = [];
  }
  eject(g, cam) {
    const d = g.def, W = this.W, m = W.rig.matrixWorld, p = new V3(...g.info.eject).applyMatrix4(m), right = new V3(1, 0, 0).transformDirection(m), up = new V3(0, 1, 0).transformDirection(m), back = new V3(0, 0, 1).transformDirection(m), q = new Q().setFromRotationMatrix(m), pw = d.pistol ? 0.85 : 1;
    const vel = right.multiplyScalar(r(1.5, 2.3) * pw).addScaledVector(up, r(0.9, 1.7)).addScaledVector(back, r(-0.2, 0.7)); this.shells.push({ p, q, v: vel, w: new V3(r(-9, 9), r(8, 26), r(-22, 22)), t: 0, near: true, s: d.shell, k: d.shell[1] > 0.035 ? (d.shell[2] ? 2 : 1) : 0, hits: 0 }); if (this.shells.length > 60) this.shells.shift();
  }
  roll(dt) {
    const c = [0, 1, 2].map(() => [0, 0]), M = new M4(), S = new V3(), cam = this.R.cam, a = new Q(); let moving = false;
    for (const s of this.shells) {
      if (!s.rest) {
        moving = true; s.t += dt; s.v.y -= 9.8 * dt; const l = s.v.length() * dt, o = s.p.clone(); s.p.addScaledVector(s.v, dt); const w = s.w.length(); if (w > 0.01) s.q.premultiply(a.setFromAxisAngle(S.copy(s.w).divideScalar(w), w * dt));
        if (s.near && s.t > 0.16) { s.near = false; this.W.toRoom(s.p, s.p); }
        if (!s.near && l > 1e-5) { const d = s.v.clone().normalize(), h = this.T.ray(o.x, o.y, o.z, d.x, d.y, d.z, l + s.s[0]); if (h) { const n = new V3(...h.n), vn = s.v.dot(n); s.p.set(o.x, o.y, o.z).addScaledVector(d, max(0, h.t - s.s[0])).addScaledVector(n, 0.001); s.v.addScaledVector(n, -vn * 1.42).multiplyScalar(0.62); s.w.set(r(-20, 20), r(-12, 12), r(-20, 20)).multiplyScalar(min(1, abs(vn) * 0.5)); s.hits++; if (abs(vn) > 0.5) this.onTink?.(s.p, min(1, abs(vn) / 4), s.s[1]); if (n.y > 0.6 && (abs(vn) < 0.35 || s.hits > 7)) { s.rest = true; const f = new V3(0, 0, 1).applyQuaternion(s.q); f.y = 0; if (f.lengthSq() < 0.01) f.set(1, 0, 0); s.q.setFromUnitVectors(new V3(0, 0, 1), f.normalize()); } } }
        if (s.p.y < -1 || s.t > 6) s.rest = true;
      }
      const i = s.near ? 1 : 0, n = c[s.k][i]++; M.compose(s.p, s.q, S.set(s.s[0], s.s[0], s.s[1])); this.inst[s.k][i].setMatrixAt(n, M);
    }
    void cam; if (moving || this.was) for (let k = 0; k < 3; k++) for (const i of [0, 1]) { const q = this.inst[k][i]; q.count = c[k][i]; q.instanceMatrix.needsUpdate = true; } this.was = moving;
  }
  // ---- a shot ----------------------------------------------------------------------------------------------
  shot(g, dir, from) {
    const d = g.def, m = this.W.rig.matrixWorld, mz = new V3(...g.info.muzzle).applyMatrix4(m), q = d.quiet, big = d.id === 'rv50' ? 2 : d.id === 'kr74' ? 1.35 : 1; this.flashT = 1; this.fk = q ? 0.10 : big; this.hold = 0.045; this.fire.userData.s = (q ? 0.030 : d.pistol ? 0.062 : 0.070) * big ** 0.6 * r(0.85, 1.2); this.fu.uSeed.value = random() * 5; this.fu.uArms.value = d.id === 'kr74' ? 4 : d.id === 'nyx9' ? 3 : d.id === 'rv50' ? 2 : 5; this.spin = r(0, 6.28); this.shots++; this.wisp = min(2.2, this.wisp + (q ? 0.10 : 0.16) * big);
    const f = new V3(0, 0, -1).transformDirection(m), side = new V3(1, 0, 0).transformDirection(m), up = new V3(0, 1, 0).transformDirection(m), k = q ? 2 : 3; for (let i = 0; i < k; i++) this.near.add({ p: mz.clone().addScaledVector(f, r(0, 0.06)), v: f.clone().multiplyScalar(r(0.5, 2.6)).addScaledVector(side, r(-0.25, 0.25)).addScaledVector(up, r(0, 0.35)), c: [0.30, 0.30, 0.31], al: (q ? 0.05 : 0.085) * big, s: 0.03, grow: r(0.14, 0.26), life: r(0.5, 1.1), seed: r(0, 9), drag: 4.5, g: -0.25, fade: 1.6 });
    if (!q) for (let i = 0; i < 5 * big; i++) this.near.add({ p: mz.clone(), v: f.clone().multiplyScalar(r(2, 9)).addScaledVector(side, r(-1.6, 1.6)).addScaledVector(up, r(-1.1, 1.6)), c: [9, 4.2, 1.2], al: 1, s: 0.0022, life: r(0.03, 0.13), seed: -1, drag: 5, in: 0.001 });
    this.eject(g); this.puff(mz.x + f.x * 0.5, mz.y + f.y * 0.5, mz.z + f.z * 0.5, (q ? 0.03 : 0.07) * big, 1.5, true);
    const h = this.T.ray(from.x, from.y, from.z, dir.x, dir.y, dir.z, 80); if (!h) return null; const p = new V3().copy(from).addScaledVector(dir, h.t); this.strike(p, h, dir, big, d); return { p, h };
  }
  strike(p, h, dir, big, d) {
    const n = new V3(...h.n), K = h.kind, metal = K === 1 || (K === 0 && h.metal > 0.25) || K === 21 || K === 22, stone = K === 2 || K === 5 || K === 23 || K === 20, soft = !metal && !stone, lum = [0, 1, 2].map((i) => 0.25 + h.col[i] * 0.55), B = this.room, refl = dir.clone().addScaledVector(n, -2 * dir.dot(n)), R = (s) => new V3(r(-s, s), r(-s, s), r(-s, s)), at = p.clone().addScaledVector(n, 0.02), sz = (d.cat === 0 ? 0.019 : d.cat === 1 ? 0.021 : 0.023) * big ** 0.45;
    if (K !== 7 && K !== 21) this.hole(p, h.n, metal ? 0 : stone ? 1 : 2, sz * (metal ? 2.3 : stone ? 3.0 : 2.3));
    if (metal) { for (let i = 0; i < 13 * big; i++) B.add({ p: at.clone(), v: refl.clone().multiplyScalar(r(1, 7)).addScaledVector(n, r(0.5, 3.5)).add(R(2.2)), c: [14, r(5, 8), r(1, 2.4)], al: 1, s: r(0.006, 0.013), life: r(0.12, 0.55), seed: -1, g: 9, drag: 1.6, hard: 1, in: 0.001 }); B.add({ p: at.clone(), v: n.clone().multiplyScalar(0.5), c: [20, 11, 4], al: 0.8, s: 0.11, life: 0.06, seed: -1, in: 0.001 }); }
    if (stone || soft) { const c = stone ? [0.34, 0.325, 0.30] : lum.map((x) => x * 0.6); for (let i = 0; i < (stone ? 9 : 6) * big; i++) B.add({ p: at.clone(), v: n.clone().multiplyScalar(r(0.8, 4)).addScaledVector(refl, r(0, 1.8)).add(R(1.3)), c: c.map((x) => x * r(0.4, 1)), al: 1, s: r(0.006, 0.02), life: r(0.35, 0.9), seed: 99, g: 9.8, drag: 0.8, hard: 1, fade: 0.25, in: 0.001 }); }
    const sc = metal ? [0.16, 0.16, 0.165] : stone ? [0.24, 0.23, 0.215] : lum.map((x) => x * 0.34); for (let i = 0; i < (metal ? 2 : 4); i++) B.add({ p: at.clone(), v: n.clone().multiplyScalar(r(0.3, 1.9)).add(R(0.35)), c: sc, al: (metal ? 0.18 : 0.42) * min(1.3, big), s: 0.05, grow: r(0.22, 0.5), life: r(0.5, 1.5), seed: r(0, 9), drag: 3.2, g: -0.06, fade: 1.5 }); this.puff(at.x, at.y, at.z, metal ? 0.05 : 0.16, 1.9);
    p.type = metal ? 'metal' : stone ? 'stone' : 'soft';
  }
  puff(x, y, z, k, rad = 1, own) { const P = this.puffs, q = P.find((o) => hypot(o.x - x, o.y - y, o.z - z) < 0.7 && o.t < 1.5); if (q) { q.k = min(0.5, q.k + k * 0.6); q.t = min(q.t, 0.25); return; } void own; P.push({ x, y, z, k, rad, t: 0 }); if (P.length > 5) P.shift(); }

  update(dt, o) {
    const R = this.R, W = this.W, g = W.g; this.hold -= dt; if (this.hold <= 0) this.flashT = max(0, this.flashT - dt * 30); const F = this.fire, on = this.flashT > 0 && !W.stage; F.visible = on; const fl = R.u.uFlash.value;
    if (on) { const m = W.rig.matrixWorld, p = new V3(...g.info.muzzle).applyMatrix4(m); F.matrixAutoUpdate = false; const s = F.userData.s; F.matrix.copy(m).multiply(new M4().makeTranslation(...g.info.muzzle)).multiply(new M4().makeRotationZ(this.spin)).multiply(new M4().makeScale(s, s, s * (g.def.quiet ? 0.5 : 1))); F.matrixWorldNeedsUpdate = true; this.fu.uK.value = (0.35 + 0.65 * this.flashT) * (g.def.quiet ? 0.5 : 1); const f = new V3(0, 0, -1).transformDirection(m); fl.set(p.x + f.x * 0.12, p.y + f.y * 0.12, p.z + f.z * 0.12, this.flashT * this.fk * 10); } else fl.w = 0;
    // a hot barrel keeps smoking after you stop
    this.wisp = max(0, this.wisp - dt * 0.55); this.wt = (this.wt || 0) - dt; if (this.wisp > 0.35 && W.cyc > 0.14 && this.wt < 0 && !W.stage && W.up > 0.9 && !W.next) { this.wt = 0.045; const m = W.rig.matrixWorld, p = new V3(...g.info.muzzle).applyMatrix4(m); this.near.add({ p, v: new V3(r(-0.02, 0.02), r(0.10, 0.18), r(-0.02, 0.02)), c: [0.32, 0.32, 0.33], al: min(0.11, 0.055 * this.wisp), s: 0.006, grow: 0.055, life: r(0.9, 1.5), seed: r(0, 9), drag: 0.6, g: -0.05, in: 0.12, fade: 1.3 }); }
    this.room.u.uPix.value = R.H / 2 / tan((R.cam.fov * PI) / 360); this.near.u.uPix.value = R.H / 2 / tan((R.handCam.fov * PI) / 360); this.room.step(dt, this.T); this.near.step(dt); this.near.m.visible = this.near.m.visible && !W.stage; this.roll(dt);
    const pf = R.haze.uniforms.uPuff.value, pr = R.haze.uniforms.uPuffR.value; for (let i = 0; i < 5; i++) { const p = this.puffs[i]; if (!p) { pf[i].w = 0; continue; } p.t += dt; pf[i].set(p.x, p.y + p.t * 0.10, p.z, p.k * min(1, p.t * 9) * exp(-p.t * 0.62)); pr[i] = p.rad / (1 + p.t * 0.5); } this.puffs = this.puffs.filter((p) => p.t < 7); void o;
  }
  clear() { this.hi = 0; this.h.p.array.fill(0); this.h.p.needsUpdate = true; this.shells.length = 0; this.was = true; }
}
