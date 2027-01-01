// The picture, in passes: shadows (only when something moved), room, haze, hands, glow, grade.
import * as THREE from 'three';
import * as G from './shaders.js';
import { noiseMaps, signSheet } from './textures.js';
import { BOX } from './field.js';
import { SKY, DOOR, FAN } from './level.js';
const V3 = THREE.Vector3;
export const QUALITY = {
  low: { ratio: 1, max: 1440, msaa: 0, sky: 2048, door: 1024, steps: 26, haze: 3, taps: 4, dust: 700 },
  high: { ratio: 1.5, max: 2200, msaa: 4, sky: 4096, door: 2048, steps: 40, haze: 2, taps: 8, dust: 1800 },
};
export const mesh = (kit, mat) => {
  const g = new THREE.BufferGeometry(), f = (n, a, s) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), s));
  f('position', kit.p, 3); f('normal', kit.n, 3); f('aC', kit.c, 3); f('aM', kit.m, 4); f('aU', kit.u, 2); f('aS', kit.s, 2); g.setIndex(kit.i); g.computeBoundingSphere(); return new THREE.Mesh(g, mat);
};

// Cut one big mesh into a piece per room, sharing its corners, so rooms out of view are skipped
export function byRoom(m, rooms) {
  const g = m.geometry, p = g.attributes.position.array, ix = g.index.array, lists = rooms.map(() => []); lists.push([]);
  for (let i = 0; i < ix.length; i += 3) { const a = ix[i] * 3, x = p[a], z = p[a + 2], r = rooms.findIndex((q) => x >= q.x0 - 0.3 && x <= q.x1 + 0.3 && z >= q.z0 - 0.3 && z <= q.z1 + 0.3); lists[r < 0 ? rooms.length : r].push(ix[i], ix[i + 1], ix[i + 2]); }
  return lists.filter((l) => l.length).map((l) => { const q = new THREE.BufferGeometry(); for (const n in g.attributes) q.setAttribute(n, g.attributes[n]); q.setIndex(new THREE.BufferAttribute(new Uint32Array(l), 1)); const b = new THREE.Box3(), v = new V3(); for (const i of l) b.expandByPoint(v.fromArray(p, i * 3)); q.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); return new THREE.Mesh(q, m.material); });
}

export class Render {
  constructor(canvas) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, powerPreference: 'high-performance' });
    const r = this.r; r.autoClear = false; r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.info.autoReset = false;
    this.scene = new THREE.Scene(); this.hands = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(62, 1, 0.06, 90); this.handCam = new THREE.PerspectiveCamera(50, 1, 0.02, 4);
    this.cam.rotation.order = 'YXZ'; this.q = QUALITY.low; this.dirty = true; this.scale = 1;
    const sky = new V3(...SKY).normalize(), door = new V3(...DOOR).normalize(), v = (value) => ({ value });
    this.u = {
      uSkyMap: v(null), uDoorMap: v(null), uSkyM: v(new THREE.Matrix4()), uDoorM: v(new THREE.Matrix4()), uSkyL: v(sky.clone().negate()), uDoorL: v(door.clone().negate()),
      uSkyC: v(new V3(1, 0.985, 0.95).multiplyScalar(24)), uDoorC: v(new V3(1, 0.93, 0.8).multiplyScalar(21)),
      uField: v(null), uFMin: v(new V3(...BOX.min)), uFInv: v(new V3(...BOX.n.map((n) => 1 / (n * BOX.s)))), uSkyA: v(new V3(0.92, 0.94, 0.84).multiplyScalar(4.2)), uDoorA: v(new V3(1, 0.9, 0.72).multiplyScalar(1.25)), uLampA: v(new V3(1, 0.985, 0.83).multiplyScalar(6.2)), uWarm: v(0), uDoorW: v(1),
      uFan: v(new THREE.Vector4(FAN.x, FAN.y, FAN.z, FAN.r)), uFanA: v(0), uTime: v(0), uCap: v([0, 1, 2].map(() => new THREE.Vector4())), uBotP: v([0, 1].map(() => new THREE.Vector4())), uBotD: v([0, 1].map(() => new THREE.Vector4(0, 1, 0.5, 9))), uBotC: v([0, 1].map(() => new V3(1, 0.7, 0.3))), uBotTex: v(null),
      uNoise: v(null), uBump: v(null), uSigns: v(null), uGlow: v(Array.from({ length: 26 }, () => new V3())), uScale: v(1), uExit: v(0), uTorchP: v(new V3()), uTorchD: v(new V3(0, 0, -1)), uTorch: v(0), uPulse: v(new THREE.Vector4()), uPulseK: v(0), uHot: v(new THREE.Vector4()),
      uEye: v(new V3()), uSize: v(8),
    };
    this.beam = new THREE.DataTexture(new Uint16Array(256), 64, 4, THREE.RedFormat, THREE.HalfFloatType); this.beam.minFilter = this.beam.magFilter = THREE.LinearFilter; this.u.uBotTex.value = this.beam;
    this.mats = []; const mk = (o, def = {}) => { const m = new THREE.ShaderMaterial({ uniforms: { ...this.u, ...o.u }, vertexShader: G.SURFACE_V, fragmentShader: G.SURFACE_F, defines: { TAPS: 4, ...def }, side: o.side ?? THREE.FrontSide }); this.mats.push(m); return m; };
    this.solid = mk({}); this.cut = mk({}, { CUT: 1 }); this.cut.polygonOffset = true; this.cut.polygonOffsetFactor = -1; this.cut.polygonOffsetUnits = -2; this.hand = mk({ u: { uScale: v(3.2) } });
    this.depthMat = new THREE.ShaderMaterial({ vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(1.);}', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.6, polygonOffsetUnits: 2 }); this.depthMat.colorWrite = false;

    // light cameras, fitted to the building
    const fit = (dir, lo, hi) => { const c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), mid = new V3().addVectors(lo, hi).multiplyScalar(0.5); c.up.set(0, Math.abs(dir.y) > 0.8 ? 0 : 1, Math.abs(dir.y) > 0.8 ? -1 : 0); c.position.copy(mid).addScaledVector(dir, -50); c.lookAt(mid); c.updateMatrixWorld(); const b = new THREE.Box3(); for (let i = 0; i < 8; i++) b.expandByPoint(new V3(i & 1 ? hi.x : lo.x, i & 2 ? hi.y : lo.y, i & 4 ? hi.z : lo.z).applyMatrix4(c.matrixWorldInverse)); c.left = b.min.x; c.right = b.max.x; c.bottom = b.min.y; c.top = b.max.y; c.near = -b.max.z - 1; c.far = -b.min.z + 1; c.updateProjectionMatrix(); return c; };
    this.skyCam = fit(sky, new V3(-21.6, -0.2, -39.6), new V3(23.6, 7.4, 0.6)); this.doorCam = fit(door, new V3(-12.4, -0.2, -27.4), new V3(14.4, 5.4, 0.6));
    const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1); for (const [c, m] of [[this.skyCam, this.u.uSkyM], [this.doorCam, this.u.uDoorM]]) m.value.multiplyMatrices(bias, c.projectionMatrix).multiply(c.matrixWorldInverse);

    // full-screen passes
    const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); this.quad = new THREE.Mesh(tri, null); this.quad.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.quad);
    const pass = (fs, u, defines = {}) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: G.QUAD_V, fragmentShader: fs, defines, depthTest: false, depthWrite: false });
    this.d = { uDepth: v(null), uNF: v(new THREE.Vector2()), uRX: v(new V3()), uRY: v(new V3()), uRZ: v(new V3()) };
    this.haze = pass(G.HAZE_F, { ...this.u, ...this.d, uDense: v(0.042), uPuff: v([0, 1, 2, 3].map(() => new THREE.Vector4())), uGain: v(0.36) }, { STEPS: 22 });
    this.blur = pass(G.BLUR_F, { ...this.d, uTex: v(null), uPx: v(new THREE.Vector2()) }); this.join = pass(G.JOIN_F, { ...this.d, uTex: v(null), uHaze: v(null), uPx: v(new THREE.Vector2()) });
    this.down = pass(G.DOWN_F, { uTex: v(null), uPx: v(new THREE.Vector2()), uCutoff: v(0) }); this.up = pass(G.UP_F, { uTex: v(null), uAdd: v(null), uPx: v(new THREE.Vector2()), uMix: v(0.85) });
    this.final = pass(G.FINAL_F, { uTex: v(null), uBloom: v(null), uPx: v(new THREE.Vector2()), uExpo: v(1), uTime: this.u.uTime, uAlert: v(0), uDark: v(0), uWhite: v(0), uAspect: v(1) }, { SMOOTH: 1 });
  }
  async load() { const [n, b] = noiseMaps(); this.u.uNoise.value = n; this.u.uBump.value = b; this.u.uSigns.value = await signSheet(); }

  // Put the settled light on the card. now: lamps already on; next: the group that is coming on.
  setField(E, now, next) {
    const n = E.sky.length, half = THREE.DataUtils.toHalfFloat; this.px ||= new Uint16Array(n * 4); const d = this.px;
    for (let i = 0; i < n; i++) { const o = i * 4; if (!this.field) { d[o] = half(E.sky[i]); d[o + 1] = half(E.exit[i]); } let s = E.lamps[0][i]; for (let g = 1; g <= now; g++) s += E.lamps[g][i]; d[o + 2] = half(s); d[o + 3] = next ? half(E.lamps[next][i]) : 0; }
    if (!this.field) { const t = this.field = new THREE.Data3DTexture(d, ...BOX.n); t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; this.u.uField.value = t; }
    this.field.needsUpdate = true;
  }
  addDust(n) {
    this.dust?.geometry.dispose(); if (this.dust) this.scene.remove(this.dust); const g = new THREE.BufferGeometry(), a = new Float32Array(n * 3).map(() => Math.random()); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('aR', new THREE.BufferAttribute(a, 3));
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
    this.dustMat ||= new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: G.DUST_V, fragmentShader: G.DUST_F, ...add }); this.dust = new THREE.Points(g, this.dustMat); this.dust.frustumCulled = false; this.dust.userData.noShadow = true; this.scene.add(this.dust);
    if (!this.sparks) { const h = new THREE.BufferGeometry(), b = new Float32Array(170 * 3).map(() => Math.random()); h.setAttribute('position', new THREE.BufferAttribute(b, 3)); h.setAttribute('aR', new THREE.BufferAttribute(b, 3)); this.sparkU = { uAt: { value: new V3() }, uAge: { value: 9 }, uSize: { value: 20 } }; this.sparks = new THREE.Points(h, new THREE.ShaderMaterial({ uniforms: this.sparkU, vertexShader: G.SPARK_V, fragmentShader: G.SPARK_F, ...add })); this.sparks.frustumCulled = false; this.sparks.visible = false; this.sparks.userData.noShadow = true; this.scene.add(this.sparks); }
  }
  setQuality(name) {
    const q = this.q = QUALITY[name]; this.name = name; for (const m of this.mats) { m.defines.TAPS = q.taps; m.needsUpdate = true; } this.haze.defines.STEPS = q.steps; this.haze.needsUpdate = true; if (q.msaa) delete this.final.defines.SMOOTH; else this.final.defines.SMOOTH = 1; this.final.needsUpdate = true;
    for (const [k, w, h] of [['sky', q.sky, q.sky], ['door', q.door * 2, q.door]]) { const o = this[k + 'RT']; if (o) { o.depthTexture.dispose(); o.dispose(); } const t = new THREE.WebGLRenderTarget(w, h, { depthBuffer: true }); t.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); t.depthTexture.compareFunction = THREE.LessEqualCompare; t.depthTexture.minFilter = t.depthTexture.magFilter = THREE.LinearFilter; this[k + 'RT'] = t; this.u[k === 'sky' ? 'uSkyMap' : 'uDoorMap'].value = t.depthTexture; }
    this.addDust(q.dust); this.dirty = true; this.resize(true);
  }
  resize(force) {
    const c = this.r.domElement, w = innerWidth, h = innerHeight, q = this.q; let k = Math.min(devicePixelRatio || 1, q.ratio) * this.scale; k = Math.min(k, q.max / Math.max(w, h)); const W = Math.max(2, Math.round(w * k)), H = Math.max(2, Math.round(h * k)); if (!force && W === this.W && H === this.H) return;
    this.W = W; this.H = H; this.r.setPixelRatio(1); this.r.setSize(W, H, false); c.style.width = '100%'; c.style.height = '100%';
    for (const t of this.rts || []) { t.depthTexture?.dispose(); t.dispose(); } this.rts = [];
    const rt = (a, b, o = {}) => { const t = new THREE.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...o }); this.rts.push(t); return t; };
    this.main = rt(W, H, { depthBuffer: true, samples: q.msaa }); this.main.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); this.out = rt(W, H, { depthBuffer: true, samples: q.msaa });
    this.hz = rt(W / q.haze, H / q.haze); this.hz2 = rt(W / q.haze, H / q.haze); this.mips = []; for (let i = 1; i < 7; i++) this.mips.push(rt(W >> i, H >> i)); this.ups = this.mips.slice(0, -1).map((m) => rt(m.width, m.height));
    const a = w / h; for (const [m, f] of [[this.cam, 62], [this.handCam, 50]]) { m.aspect = a; const hf = 2 * Math.atan(Math.tan((f * Math.PI) / 360) * a); m.fov = a < 1.2 ? Math.min(f + 14, (2 * Math.atan(Math.tan(Math.max(hf, 1.0) / 2) / a) * 180) / Math.PI) : f; m.updateProjectionMatrix(); } this.u.uSize.value = H / 130; if (this.sparkU) this.sparkU.uSize.value = H / 105; this.final.uniforms.uAspect.value = a;
  }
  pass(mat, to) { this.quad.material = mat; this.r.setRenderTarget(to); this.r.render(this.qs, this.cam); }

  shadows() {
    const r = this.r, hide = []; this.scene.traverse((o) => { if (o.userData.noShadow && o.visible) { hide.push(o); o.visible = false; } }); this.scene.overrideMaterial = this.depthMat;
    for (const [t, c] of [[this.skyRT, this.skyCam], [this.doorRT, this.doorCam]]) { r.setRenderTarget(t); r.clear(); r.render(this.scene, c); } this.scene.overrideMaterial = null; for (const o of hide) o.visible = true; this.dirty = false;
  }
  draw() {
    const r = this.r, c = this.cam, px = (m, t) => m.uniforms.uPx.value.set(1 / t.width, 1 / t.height); r.info.reset(); this.resize(); c.updateMatrixWorld(); this.u.uEye.value.copy(c.position);
    if (this.dirty) this.shadows();
    r.setRenderTarget(this.main); r.setClearColor(0, 1); r.clear(); r.render(this.scene, c);
    const ty = Math.tan((c.fov * Math.PI) / 360), e = c.matrixWorld.elements, d = this.d; d.uDepth.value = this.main.depthTexture; d.uNF.value.set(c.near, c.far); d.uRX.value.set(e[0], e[1], e[2]).multiplyScalar(ty * c.aspect); d.uRY.value.set(e[4], e[5], e[6]).multiplyScalar(ty); d.uRZ.value.set(-e[8], -e[9], -e[10]);
    this.pass(this.haze, this.hz); this.blur.uniforms.uTex.value = this.hz.texture; px(this.blur, this.hz); this.pass(this.blur, this.hz2);
    this.join.uniforms.uTex.value = this.main.texture; this.join.uniforms.uHaze.value = this.hz2.texture; px(this.join, this.hz2); r.setRenderTarget(this.out); r.clear(); this.pass(this.join, this.out);
    // the hands go on after the haze, so they always stand clear of the room behind them
    if (this.hands.visible) { this.handCam.position.copy(c.position); this.handCam.quaternion.copy(c.quaternion); this.handCam.updateMatrixWorld(); r.render(this.hands, this.handCam); }
    let src = this.out; this.mips.forEach((m, i) => { const u = this.down.uniforms; u.uTex.value = src.texture; u.uPx.value.set(0.5 / m.width, 0.5 / m.height); u.uCutoff.value = i ? 0 : 0.9; this.pass(this.down, m); src = m; });
    for (let i = this.ups.length - 1; i >= 0; i--) { const u = this.up.uniforms; u.uTex.value = src.texture; u.uAdd.value = this.mips[i].texture; u.uPx.value.set(1 / src.width, 1 / src.height); this.pass(this.up, this.ups[i]); src = this.ups[i]; }
    const f = this.final.uniforms; f.uTex.value = this.out.texture; f.uBloom.value = src.texture; f.uPx.value.set(1 / this.W, 1 / this.H); this.pass(this.final, null);
  }
}
