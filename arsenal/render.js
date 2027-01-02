// The picture, in passes: shadows (only when something moved), room, haze, the gun and gloves, glow, grade.
import * as THREE from 'three';
import * as G from './shaders.js';
import { noiseMaps } from './textures.js';
const V3 = THREE.Vector3;
export const QUALITY = {
  low: { ratio: 1, max: 1440, msaa: 0, sky: 2048, door: 1024, man: 1536, steps: 26, haze: 3, taps: 4, dust: 700 },
  high: { ratio: 1.5, max: 2200, msaa: 4, sky: 4096, door: 2048, man: 3072, steps: 40, haze: 2, taps: 8, dust: 1800 },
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

// The same, by squares of a grid and by whether a piece is above or below ground
export function byGrid(m, size, floor = -1.02) {
  const p = m.geometry.attributes.position.array, ix = m.geometry.index.array, lists = new Map(); for (let i = 0; i < ix.length; i += 3) { const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3, x = (p[a] + p[b] + p[c]) / 3, z = (p[a + 2] + p[b + 2] + p[c + 2]) / 3, lo = Math.max(p[a + 1], p[b + 1], p[c + 1]) < floor, k = `${Math.floor(x / size)} ${Math.floor(z / size)} ${lo}`; let l = lists.get(k); if (!l) lists.set(k, (l = [])); l.push(ix[i], ix[i + 1], ix[i + 2]); }
  return [...lists].map(([k, l]) => { const q = new THREE.BufferGeometry(); for (const n in m.geometry.attributes) q.setAttribute(n, m.geometry.attributes[n]); q.setIndex(new THREE.BufferAttribute(new Uint32Array(l), 1)); const b = new THREE.Box3(), v = new V3(); for (const i of l) b.expandByPoint(v.fromArray(p, i * 3)); q.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); const o = new THREE.Mesh(q, m.material); o.userData.deep = k.endsWith('true'); return o; });
}

export class Render {
  constructor(canvas) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, powerPreference: 'high-performance' });
    const r = this.r; r.autoClear = false; r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.info.autoReset = false;
    this.scene = new THREE.Scene(); this.hands = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(62, 1, 0.06, 90); this.handCam = new THREE.PerspectiveCamera(50, 1, 0.02, 4);
    this.cam.rotation.order = 'YXZ'; this.focus = new V3(); this.span = 0.5; this.q = QUALITY.low; this.dirty = true; this.scale = 1;
    const v = (value) => ({ value }); this.world = null; this.men = new THREE.Group(); this.scene.add(this.men);
    this.u = {
      uSkyMap: v(null), uDoorMap: v(null), uManMap: v(null), uMen: v(0), uOpen: v(0), uDoorOn: v(1), uLampB: v(new V3()), uHemi: v(0), uSkyM: v(new THREE.Matrix4()), uDoorM: v(new THREE.Matrix4()), uSkyL: v(new V3(0, 1, 0)), uDoorL: v(new V3(0, 1, 0)),
      uSkyC: v(new V3(1, 0.985, 0.95).multiplyScalar(24)), uDoorC: v(new V3(1, 0.93, 0.8).multiplyScalar(21)),
      uField: v(null), uFMin: v(new V3()), uFInv: v(new V3()), uSkyA: v(new V3(0.92, 0.94, 0.84).multiplyScalar(4.2)), uDoorA: v(new V3(1, 0.9, 0.72).multiplyScalar(1.25)), uLampA: v(new V3(1, 0.985, 0.83).multiplyScalar(6.2)), uDoorW: v(1),
      uFan: v(new THREE.Vector4(0, 9, 0, 0)), uFanA: v(0), uTime: v(0), uCap: v(new THREE.Vector4()), uCapY: v(0),
      uNoise: v(null), uBump: v(null), uSigns: v(null), uGlow: v(Array.from({ length: 44 }, () => new V3())), uScale: v(1), uExit: v(0), uTorchP: v(new V3()), uTorchD: v(new V3(0, 0, -1)), uTorch: v(0),
      uFlash: v(new THREE.Vector4()), uFlashC: v(new V3(1, 0.62, 0.3)), uEye: v(new V3()), uSize: v(8),
    };
    // the gun has its own lights: a soft overhead key and a warm edge light, both tied to how bright the room is
    this.gu = {
      uEnvA: v(null), uEnvB: v(null), uEnvMix: v(0), uAmb: v(1), uMap: v(null), uSelf: v(null), uSelfM: v(new THREE.Matrix4()), uKeyL: v(new V3(0, 1, 0)), uKeyC: v(new V3(1, 1, 1)), uRimL: v(new V3(0, 1, 0)), uRimC: v(new V3(1, 1, 1)), uRight: v(new V3(1, 0, 0)), uUp: v(new V3(0, 1, 0)), uStage: v(0),
    };
    this.mats = []; const mk = (o, def = {}) => { const m = new THREE.ShaderMaterial({ uniforms: { ...this.u, ...o.u }, vertexShader: G.SURFACE_V, fragmentShader: G.SURFACE_F, defines: { TAPS: 4, ...def }, side: o.side ?? THREE.FrontSide }); this.mats.push(m); return m; };
    this.solid = mk({}); this.cut = mk({}, { CUT: 1 }); this.cut.polygonOffset = true; this.cut.polygonOffsetFactor = -1; this.cut.polygonOffsetUnits = -2; this.brass = mk({ u: { uScale: v(9) } });
    this.skyMat = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: G.SKY_V, fragmentShader: G.SKY_F, side: THREE.BackSide, depthWrite: false }); this.farMat = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: G.FAR_V, fragmentShader: G.FAR_F });
    this.dome = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), this.skyMat); this.dome.frustumCulled = false; this.dome.userData.noShadow = true; this.dome.renderOrder = 5; this.dome.visible = false; this.scene.add(this.dome);
    this.depthMat = new THREE.ShaderMaterial({ vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(1.);}', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.6, polygonOffsetUnits: 2 }); this.depthMat.colorWrite = false;

    this.selfMat = new THREE.ShaderMaterial({ vertexShader: 'uniform vec3 uMin, uSize; void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position*uSize+uMin,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(1.);}', side: THREE.DoubleSide, uniforms: { uMin: v(new V3()), uSize: v(new V3(1, 1, 1)) }, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2 }); this.selfMat.colorWrite = false;
    this.selfCam = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0.05, 3); this.selfRT = new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: true }); this.selfRT.depthTexture = new THREE.DepthTexture(1024, 1024, THREE.UnsignedIntType); this.selfRT.depthTexture.compareFunction = THREE.LessEqualCompare; this.selfRT.depthTexture.minFilter = this.selfRT.depthTexture.magFilter = THREE.LinearFilter; this.gu.uSelf.value = this.selfRT.depthTexture; this.probes = []; this.stage = false;

    this.bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

    // full-screen passes
    const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); this.quad = new THREE.Mesh(tri, null); this.quad.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.quad);
    const pass = (fs, u, defines = {}) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: G.QUAD_V, fragmentShader: fs, defines, depthTest: false, depthWrite: false });
    this.d = { uDepth: v(null), uNF: v(new THREE.Vector2()), uRX: v(new V3()), uRY: v(new V3()), uRZ: v(new V3()) };
    this.haze = pass(G.HAZE_F, { ...this.u, ...this.d, uDense: v(0.042), uPuff: v([0, 1, 2, 3, 4].map(() => new THREE.Vector4())), uPuffR: v([1, 1, 1, 1, 1]), uGain: v(0.36), uFar: v(46) }, { STEPS: 22 });
    this.blur = pass(G.BLUR_F, { ...this.d, uTex: v(null), uPx: v(new THREE.Vector2()) }); this.join = pass(G.JOIN_F, { ...this.d, uTex: v(null), uHaze: v(null), uPx: v(new THREE.Vector2()), uSoft: v(0), uVeil: v(0), uSmall: v(null) });
    this.down = pass(G.DOWN_F, { uTex: v(null), uPx: v(new THREE.Vector2()), uCutoff: v(0) }); this.up = pass(G.UP_F, { uTex: v(null), uAdd: v(null), uPx: v(new THREE.Vector2()), uMix: v(0.85) });
    this.final = pass(G.FINAL_F, { uTex: v(null), uBloom: v(null), uPx: v(new THREE.Vector2()), uExpo: v(1), uTime: this.u.uTime, uAlert: v(0), uDark: v(0), uWhite: v(0), uAspect: v(1), uGrade: v(0), uHurt: v(0), uHurtD: v(new THREE.Vector4()) }, { SMOOTH: 1 });
  }
  async load() { const [n, b] = noiseMaps(); this.u.uNoise.value = n; this.u.uBump.value = b; }
  // Point the lights and the haze at a map. e is the map's own description of its light.
  setWorld(e) {
    const u = this.u, sky = new V3(...e.sun).normalize(), door = new V3(...(e.door || [0, -1, 0.01])).normalize(), set = (k, c, m = 1) => u[k].value.set(...c).multiplyScalar(m); this.env = e; u.uSkyL.value.copy(sky).negate(); u.uDoorL.value.copy(door).negate(); set('uSkyC', ...e.sunC); set('uDoorC', ...(e.doorC || [[0, 0, 0]])); set('uSkyA', ...e.skyA); set('uDoorA', ...e.doorA); set('uLampA', ...e.lampA); set('uLampB', ...e.lampB); u.uDoorOn.value = e.door ? 1 : 0; u.uOpen.value = e.open ? 1 : 0; u.uHemi.value = e.hemi || 0; u.uFan.value.set(...(e.fan || [0, 9, 0, 0])); u.uExit.value = e.exit || 0; u.uSigns.value = e.signs;
    const B = e.box; u.uFMin.value.set(...B.min); u.uFInv.value.set(...B.n.map((n) => 1 / (n * B.s))); if (this.field) { this.field.dispose(); this.field = null; } const H = this.haze.uniforms; H.uDense.value = e.dense; H.uGain.value = e.gain; H.uFar.value = e.far || 46; this.cam.far = e.open ? 260 : 90; for (const p of this.probes) p.t.dispose(); this.probes = []; this.gu.uEnvA.value = this.gu.uEnvB.value = null; const G = this.final.uniforms; G.uGrade.value = e.open ? 1 : 0; this.dome.visible = !!e.open;
    // light cameras, fitted to the map
    const fit = (dir, lo, hi) => { lo = new V3(...lo); hi = new V3(...hi); const c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), mid = new V3().addVectors(lo, hi).multiplyScalar(0.5); c.up.set(0, Math.abs(dir.y) > 0.8 ? 0 : 1, Math.abs(dir.y) > 0.8 ? -1 : 0); c.position.copy(mid).addScaledVector(dir, -50); c.lookAt(mid); c.updateMatrixWorld(); const b = new THREE.Box3(); for (let i = 0; i < 8; i++) b.expandByPoint(new V3(i & 1 ? hi.x : lo.x, i & 2 ? hi.y : lo.y, i & 4 ? hi.z : lo.z).applyMatrix4(c.matrixWorldInverse)); c.left = b.min.x; c.right = b.max.x; c.bottom = b.min.y; c.top = b.max.y; c.near = -b.max.z - 1; c.far = -b.min.z + 1; c.updateProjectionMatrix(); return c; };
    this.skyCam = fit(sky, ...e.skyFit); this.doorCam = fit(door, ...(e.doorFit || e.skyFit)); for (const [c, m] of [[this.skyCam, u.uSkyM], [this.doorCam, u.uDoorM]]) m.value.multiplyMatrices(this.bias, c.projectionMatrix).multiply(c.matrixWorldInverse); this.dirty = true; this.lens();
  }
  // Swap what stands in the scene
  show(group) { if (this.world) { this.scene.remove(this.world); this.world.traverse((o) => o.geometry?.dispose()); } this.world = group; this.scene.add(group); this.dirty = true; }

  // Put the settled light on the card: open sky, sun or door, warm lamps, cold lamps
  setField(E) {
    const n = E.sky.length, half = THREE.DataUtils.toHalfFloat, d = new Uint16Array(n * 4); for (let i = 0; i < n; i++) { const o = i * 4; d[o] = half(E.sky[i]); d[o + 1] = half(E.exit[i]); d[o + 2] = half(E.warm[i]); d[o + 3] = half(E.cold[i]); }
    this.field?.dispose(); const t = this.field = new THREE.Data3DTexture(d, ...E.box.n); t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; this.u.uField.value = t;
  }
  addDust(n) {
    this.dust?.geometry.dispose(); if (this.dust) this.scene.remove(this.dust); const g = new THREE.BufferGeometry(), a = new Float32Array(n * 3).map(() => Math.random()); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('aR', new THREE.BufferAttribute(a, 3));
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
    this.dustMat ||= new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: G.DUST_V, fragmentShader: G.DUST_F, ...add }); this.dust = new THREE.Points(g, this.dustMat); this.dust.frustumCulled = false; this.dust.userData.noShadow = true; this.scene.add(this.dust);
  }
  setQuality(name) {
    const q = this.q = QUALITY[name]; this.name = name; for (const m of this.mats) { m.defines.TAPS = q.taps; m.needsUpdate = true; } this.haze.defines.STEPS = q.steps; this.haze.needsUpdate = true; if (q.msaa) delete this.final.defines.SMOOTH; else this.final.defines.SMOOTH = 1; this.final.needsUpdate = true;
    for (const [k, w, h] of [['sky', q.sky, q.sky], ['door', q.door * 2, q.door], ['man', q.man, q.man]]) { const o = this[k + 'RT']; if (o) { o.depthTexture.dispose(); o.dispose(); } const t = new THREE.WebGLRenderTarget(w, h, { depthBuffer: true }); t.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); t.depthTexture.compareFunction = THREE.LessEqualCompare; t.depthTexture.minFilter = t.depthTexture.magFilter = THREE.LinearFilter; this[k + 'RT'] = t; this.u[k === 'sky' ? 'uSkyMap' : k === 'man' ? 'uManMap' : 'uDoorMap'].value = t.depthTexture; }
    this.r.setRenderTarget(this.manRT); this.r.clear(); this.r.setRenderTarget(this.doorRT); this.r.clear(); this.addDust(q.dust); this.dirty = true; this.resize(true);
  }
  resize(force) {
    const c = this.r.domElement, w = innerWidth, h = innerHeight, q = this.q; let k = Math.min(devicePixelRatio || 1, q.ratio) * this.scale; k = Math.min(k, q.max / Math.max(w, h)); const W = Math.max(2, Math.round(w * k)), H = Math.max(2, Math.round(h * k)); if (!force && W === this.W && H === this.H) return;
    this.W = W; this.H = H; this.r.setPixelRatio(1); this.r.setSize(W, H, false); c.style.width = '100%'; c.style.height = '100%';
    for (const t of this.rts || []) { t.depthTexture?.dispose(); t.dispose(); } this.rts = [];
    const rt = (a, b, o = {}) => { const t = new THREE.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...o }); this.rts.push(t); return t; };
    this.main = rt(W, H, { depthBuffer: true, samples: q.msaa }); this.main.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); this.out = rt(W, H, { depthBuffer: true, samples: 4 });
    this.hz = rt(W / q.haze, H / q.haze); this.hz2 = rt(W / q.haze, H / q.haze); this.mips = []; for (let i = 1; i < 7; i++) this.mips.push(rt(W >> i, H >> i)); this.ups = this.mips.slice(0, -1).map((m) => rt(m.width, m.height));
    this.lens(w / h); this.u.uSize.value = H / 130; this.final.uniforms.uAspect.value = w / h;
  }
  lens(a = innerWidth / innerHeight) {
    for (const [m, f] of [[this.cam, this.fov || 66], [this.handCam, this.hfov || 50]]) { m.aspect = a; const hf = 2 * Math.atan(Math.tan((f * Math.PI) / 360) * a); m.fov = a < 1.2 ? Math.min(f + 14, (2 * Math.atan(Math.tan(Math.max(hf, 1.0) / 2) / a) * 180) / Math.PI) : f; m.updateProjectionMatrix(); }
  }
  pass(mat, to) { this.quad.material = mat; this.r.setRenderTarget(to); this.r.render(this.qs, this.cam); }

  shadows() {
    const r = this.r, hide = [this.men], men = this.men.visible; this.men.visible = false; this.scene.traverse((o) => { if (o.userData.noShadow && o.visible) { hide.push(o); o.visible = false; } }); this.scene.overrideMaterial = this.depthMat;
    for (const [t, c] of [[this.skyRT, this.skyCam], [this.doorRT, this.doorCam]]) { r.setRenderTarget(t); r.clear(); if (t === this.skyRT || this.env.door) r.render(this.scene, c); } this.scene.overrideMaterial = null; for (const o of hide) o.visible = true; this.men.visible = men; this.dirty = false;
  }
  // People move, so their shadows are drawn again every frame, on a picture of their own
  menShadows() {
    const r = this.r, on = this.men.visible && this.men.children.length > 0; this.u.uMen.value = on ? 1 : 0; if (!on) return; const swap = [], hide = []; this.men.traverse((o) => { if (!o.isMesh) return; if (o.userData.depth) { swap.push([o, o.material]); o.material = o.userData.depth; } else if (o.visible) { hide.push(o); o.visible = false; } }); const w = this.world.visible; this.world.visible = false; const d = this.dust?.visible; if (this.dust) this.dust.visible = false; const x = [this.dome]; for (const o of x) { if (o.visible) { hide.push(o); o.visible = false; } }
    r.setRenderTarget(this.manRT); r.clear(); r.render(this.scene, this.skyCam); for (const [o, m] of swap) o.material = m; for (const o of hide) o.visible = true; this.world.visible = w; if (this.dust) this.dust.visible = d;
  }
  // Photograph the rooms from a few spots. The metal on the guns mirrors these pictures.
  capture(spots) {
    const r = this.r, c = this.cam.position.clone(), hide = [], men = this.men.visible; this.men.visible = false; if (this.dirty) this.shadows(); this.scene.traverse((o) => { if (o.userData.noShadow && o.isPoints) { hide.push(o); o.visible = false; } });
    for (const [x, y, z] of spots) { const t = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }), k = new THREE.CubeCamera(0.05, this.cam.far, t); k.position.set(x, y, z); r.setClearColor(0, 1); r.autoClear = true; k.update(r, this.scene); r.autoClear = false; this.probes.push({ t, p: new V3(x, y, z) }); }
    for (const o of hide) o.visible = true; this.men.visible = men; this.cam.position.copy(c);
  }
  // Blend between the two nearest pictures as you walk
  reflect(p, dt) {
    const s = this.probes.map((q) => ({ q, d: q.p.distanceTo(p) })).sort((a, b) => a.d - b.d), g = this.gu, a = s[0].q.t.texture, b = s[1].q.t.texture, k = s[0].d / (s[0].d + s[1].d); let to = k;
    if (g.uEnvA.value === a && g.uEnvB.value === b) to = k; else if (g.uEnvA.value === b && g.uEnvB.value === a) to = 1 - k; else { const keep = g.uEnvA.value === a || g.uEnvB.value === a; if (!keep || !g.uEnvA.value) { g.uEnvA.value = a; g.uEnvB.value = b; g.uEnvMix.value = k; } else if (g.uEnvA.value === a) { g.uEnvB.value = b; to = k; g.uEnvMix.value = Math.min(g.uEnvMix.value, 0.5); } else { g.uEnvA.value = b; to = 1 - k; g.uEnvMix.value = Math.max(g.uEnvMix.value, 0.5); } }
    g.uEnvMix.value += (to - g.uEnvMix.value) * Math.min(1, dt * 5);
  }
  // The gun and gloves cast shadows on themselves from the key light
  selfShadow(at, span) {
    const c = this.selfCam, L = this.gu.uKeyL.value, r = this.r; c.left = c.bottom = -span; c.right = c.top = span; c.up.copy(this.gu.uRight.value); c.position.copy(at).addScaledVector(L, 1.5); c.lookAt(at); c.updateProjectionMatrix(); c.updateMatrixWorld(); this.gu.uSelfM.value.copy(this.bias).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const hide = [], swap = []; this.hands.traverse((o) => { if (!o.isMesh && !o.isPoints) return; if (o.userData.noSelf || o.isPoints) { if (o.visible) { hide.push(o); o.visible = false; } } else if (o.userData.depth) { swap.push([o, o.material]); o.material = o.userData.depth; } });
    r.setRenderTarget(this.selfRT); r.clear(); r.render(this.hands, c); for (const [o, m] of swap) o.material = m; for (const o of hide) o.visible = true;
  }
  draw() {
    const r = this.r, c = this.cam, px = (m, t) => m.uniforms.uPx.value.set(1 / t.width, 1 / t.height); r.info.reset(); this.resize(); c.updateMatrixWorld(); this.u.uEye.value.copy(c.position);
    if (this.dirty) this.shadows(); this.menShadows();
    r.setRenderTarget(this.main); r.setClearColor(0, 1); r.clear(); r.render(this.scene, c);
    const ty = Math.tan((c.fov * Math.PI) / 360), e = c.matrixWorld.elements, d = this.d; d.uDepth.value = this.main.depthTexture; d.uNF.value.set(c.near, c.far); d.uRX.value.set(e[0], e[1], e[2]).multiplyScalar(ty * c.aspect); d.uRY.value.set(e[4], e[5], e[6]).multiplyScalar(ty); d.uRZ.value.set(-e[8], -e[9], -e[10]);
    this.pass(this.haze, this.hz); this.blur.uniforms.uTex.value = this.hz.texture; px(this.blur, this.hz); this.pass(this.blur, this.hz2);
    if (this.join.uniforms.uSoft.value > 0) { let s = this.main; for (let i = 0; i < 3; i++) { const u = this.down.uniforms, m = this.mips[i]; u.uTex.value = s.texture; u.uPx.value.set(0.5 / m.width, 0.5 / m.height); u.uCutoff.value = 0; this.pass(this.down, m); s = m; } this.join.uniforms.uSmall.value = s.texture; }
    this.join.uniforms.uTex.value = this.main.texture; this.join.uniforms.uHaze.value = this.hz2.texture; px(this.join, this.hz2); r.setRenderTarget(this.out); r.clear(); this.pass(this.join, this.out);
    // the hands go on after the haze, so they always stand clear of the room behind them
    if (this.hands.visible) { this.handCam.position.copy(c.position); this.handCam.quaternion.copy(c.quaternion); this.handCam.updateMatrixWorld(); this.selfShadow(this.focus, this.span); r.setRenderTarget(this.out); r.render(this.hands, this.handCam); }
    let src = this.out; this.mips.forEach((m, i) => { const u = this.down.uniforms; u.uTex.value = src.texture; u.uPx.value.set(0.5 / m.width, 0.5 / m.height); u.uCutoff.value = i ? 0 : 0.9; this.pass(this.down, m); src = m; });
    for (let i = this.ups.length - 1; i >= 0; i--) { const u = this.up.uniforms; u.uTex.value = src.texture; u.uAdd.value = this.mips[i].texture; u.uPx.value.set(1 / src.width, 1 / src.height); this.pass(this.up, this.ups[i]); src = this.ups[i]; }
    const f = this.final.uniforms; f.uTex.value = this.out.texture; f.uBloom.value = src.texture; f.uPx.value.set(1 / this.W, 1 / this.H); this.pass(this.final, null);
  }
}
