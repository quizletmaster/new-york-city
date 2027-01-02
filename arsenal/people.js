// The people: how they are drawn, how they move, hold a gun, get hit and fall. Bodies come from tools/people.py.
import * as THREE from 'three';
import { unpack } from './guns.js';
import { COMMON, BRDF } from './shaders.js';
const V3 = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4, v = (value) => ({ value }), { sin, cos, PI, min, max, abs, hypot, sqrt, exp, acos, atan2, random } = Math, clamp = (x, a, b) => max(a, min(b, x)), lerp = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t), r = (a = -1, b = 1) => a + random() * (b - a);
const NB = 24, X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1);

const MAN_V = /* glsl */`
attribute vec4 aK, aB, aW; attribute vec2 aN, aT; uniform vec3 uMin, uSize;
#ifdef SKIN
uniform mat4 uBones[24];
#endif
varying vec3 vP, vN, vL, vG; varying vec2 vT; varying vec2 vO; flat varying ivec2 vK;
vec3 octa(vec2 e) { vec3 q = vec3(e, 1. - abs(e.x) - abs(e.y)); if (q.z < 0.) q.xy = (1. - abs(q.yx)) * vec2(q.x >= 0. ? 1. : -1., q.y >= 0. ? 1. : -1.); return normalize(q); }
void main() {
  vec3 p = position * uSize + uMin, n = octa(aN); vL = p; vG = n; vT = aT; vK = ivec2(int(aK.x * 255. + .5), int(aK.y * 255. + .5)); vO = aK.zw;
  #ifdef SKIN
  mat4 m = uBones[int(aB.x)] * aW.x + uBones[int(aB.y)] * aW.y + uBones[int(aB.z)] * aW.z + uBones[int(aB.w)] * aW.w; p = (m * vec4(p, 1.)).xyz; n = mat3(m) * n;
  #endif
  vec4 w = modelMatrix * vec4(p, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * n); gl_Position = projectionMatrix * viewMatrix * w;
}`;
const MAN_F = COMMON + /* glsl */`
uniform sampler2D uNoise, uBump, uSkin, uSkinN; uniform vec3 uTint[72]; uniform float uGrime, uSeed, uFade, uHot; uniform vec3 uVary;
varying vec3 vP, vN, vL, vG; varying vec2 vT; varying vec2 vO; flat varying ivec2 vK;
` + BRDF + /* glsl */`
void main() {
  vec3 N = normalize(vN), E = cameraPosition - vP; float dist = length(E); vec3 V = E / dist; int k = vK.x; if (!gl_FrontFacing) N = -N; vec3 G = N, tint = uTint[vK.y]; float ig = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); if (uFade < 1. && ig > uFade) discard;
  // a flat pattern laid on whichever side of the rest pose faces out, so it stays with the body
  vec3 a = abs(vG); vec2 q; vec3 T, B; q = a.y > a.x && a.y > a.z ? vL.xz : a.x > a.z ? vL.zy : vL.xy; vec3 dx = dFdx(vP), dy = dFdy(vP); vec2 qx = dFdx(q), qy = dFdy(q); float dt = qx.x * qy.y - qy.x * qx.y; dt = abs(dt) < 1e-12 ? 1e-12 : dt; T = normalize((dx * qy.y - dy * qx.y) / dt); B = normalize((dy * qx.x - dx * qy.x) / dt); T = normalize(T - N * dot(T, N)); B = normalize(B - N * dot(B, N));
  vec4 A = texture2D(uNoise, q * 1.9 + uSeed), D = texture2D(uNoise, q * 9. + uSeed), F = texture2D(uNoise, q * 31.); vec4 bm = texture2D(uBump, q * 11.) * 2. - 1.; float near = clamp(1.4 - dist * .16, 0., 1.), ao = mix(.16, 1., vO.x), edge = clamp((vO.y - .5) * 2.4, 0., 1.), crease = clamp((.5 - vO.y) * 2., 0., 1.);
  vec3 al = tint, em = vec3(0.); if (k == 0 || k == 3) al *= uVary; float ro = .8, me = 0., sss = 0.; vec2 b = vec2(0.); vec4 t = texture2D(uSkin, vT); vec3 tx = t.rgb * t.rgb;
  if (k <= 2) {
    vec3 nm = texture2D(uSkinN, vT).xyz * 2. - 1.; vec2 ux = dFdx(vT), uy = dFdy(vT); float du = ux.x * uy.y - uy.x * ux.y; if (abs(du) > 1e-12 && k != 2) { vec3 t1 = normalize((dx * uy.y - dy * ux.y) / du), b1 = normalize((dy * ux.x - dx * uy.x) / du); N = normalize(N * max(nm.z, .2) + (t1 - N * dot(t1, N)) * nm.x * 1.1 + (b1 - N * dot(b1, N)) * nm.y * 1.1); }
    if (k == 0) { float l = dot(tx, vec3(.3, .6, .1)); al = mix(tx * .5, vec3(l), .75) * 2.1; al = tint * uVary * clamp(.28 + al * 2.6, .25, 1.35) * (.72 + .5 * A.r); float wv = sin(q.x * 2600.) * sin(q.y * 2600.); al *= 1. + .12 * wv * near * clamp(1.2 - fwidth(q.x) * 1400., 0., 1.); b = bm.xy * .14; ro = .92; }
    else if (k == 1) { al = tx * vec3(.94, .86, .80); al *= .86 + .2 * A.g; sss = 1.; ro = .50 + .14 * D.r; float gr = smoothstep(.45, .75, A.r * .6 + D.g * .45); al = mix(al, al * vec3(.42, .36, .30), gr * .75 * uGrime); ro = mix(ro, .75, gr * .6); }
    else { if (t.a < .38 + .2 * (ig - .5)) discard; al = tx * .75; ro = .5; }
  } else if (k == 3) { vec2 w = q * 1500.; float fd = near * clamp(1.3 - fwidth(w.x) * .6, 0., 1.), wv = sin(w.x) * sin(w.y); al *= (.74 + .48 * A.r) * (1. + .22 * wv * fd); al = mix(al, al * 1.5 + .012, edge * .5 * D.r); b = bm.xy * .22 + bm.zw * .1; ro = .93; }
  else if (k == 4) { al *= .62 + .7 * A.r; al = mix(al, al * 2.3 + vec3(.02, .013, .008), edge * (.3 + .6 * D.g)); al *= 1. - .3 * smoothstep(.45, .7, F.r); b = bm.zw * .2 + bm.xy * .1; ro = .48 + .28 * D.r; }
  else if (k == 5) { float ch = smoothstep(.60, .70, edge * .62 + D.r * .35 + A.g * .22 + F.r * .08); al *= .72 + .42 * A.r; vec3 ru = mix(vec3(.05, .022, .012), vec3(.21, .085, .032), D.a), st = vec3(.26, .25, .235); al = mix(al, mix(ru, st, step(.5, F.g) * .5), ch); ro = mix(.46 + .25 * A.g, .7, ch); me = ch * .5; b = bm.xy * .07 + ch * bm.zw * .22; }
  else if (k == 6) { float n = A.r * .5 + D.g * .4 + F.r * .12, rs = smoothstep(.40, .58, n + crease * .4 - edge * .22); vec3 st = mix(vec3(.17, .165, .155), tint * 1.5 + .02, .5) * (.6 + .5 * D.r), ru = mix(vec3(.045, .019, .010), mix(tint * 1.5, vec3(.24, .10, .038), .5), D.a); al = mix(st, ru, rs); al = mix(al, vec3(.36, .35, .33), edge * smoothstep(.45, .75, D.r) * .6); me = mix(.85, .12, rs); ro = mix(.38 + .2 * F.r, .88, rs); b = bm.xy * .12 + bm.zw * .28 * rs; }
  else if (k == 7) { al = tint * 1.1 * (.8 + .5 * A.r); ro = .78 - .15 * edge; al += edge * .012; b = bm.zw * .12; }
  else if (k == 8) { al = max(tint * .028, tint * .9 * step(.3, max(tint.r, tint.b)) * .03) + .004; al = min(al, vec3(.06)) + edge * .01; ro = .52; b = bm.zw * .05; }
  else if (k == 9) { al = tint * .25; ro = .07; me = 0.; em = tint * .25 * pow(max(dot(N, V), 0.), 2.); }
  else if (k == 10) { al = tint * vec3(1.25, 1.1, .9) * (.75 + .4 * D.r); me = .95; ro = .34 + .25 * A.r; al = mix(al, al * .25, crease * .8); }
  else if (k == 11) { em = tint * 7. * (.9 + .1 * sin(uTime * 17. + uSeed * 9.)); al = vec3(.1); }
  else if (k == 12) { float gr = texture2D(uNoise, vec2(vL.z * 3., vL.y * 40.)).r; al = mix(vec3(.045, .014, .006), vec3(.17, .065, .022), gr) * tint; ro = .45; }
  else if (k == 13) { al = mix(tint * .055, vec3(.42), edge * smoothstep(.4, .75, D.r) * .7); me = .85; ro = .42 + .15 * D.g; }
  else { al = tint * vec3(.52, .51, .49); me = .95; ro = .30 + .2 * D.r; }
  // the road gets onto everybody: thick at the boots, in folds and on shoulders
  if (k != 9 && k != 11) { float g = smoothstep(.95, .05, vL.y) * .55 + crease * .5 + (1. - vO.x) * .25 + max(0., N.y) * .22; g *= smoothstep(.28, .72, A.g * .55 + D.r * .4 + .12) * uGrime * (k == 1 ? .25 : 1.); al = mix(al, vec3(.235, .185, .115) * (.55 + .6 * D.a), clamp(g, 0., .8)); ro = mix(ro, .95, clamp(g, 0., 1.)); me *= 1. - clamp(g, 0., 1.); }
  N = normalize(N + T * b.x + B * b.y); ro = clamp(ro, .06, 1.); vec3 F0 = mix(vec3(.04), al, me), di = al * (1. - me), c = vec3(0.);
  // ---- light ----
  vec3 P = vP + G * .05; vec3 amb = fieldN(vP + G * .30, N), fr = pow(1. - max(dot(N, V), 0.), 4.) * vec3(1.); c += di * amb * ao * 1.12; vec3 R = reflect(-V, N), Fe = F0 + (max(vec3(1. - ro), F0) - F0) * fr; c += Fe * mix(field(vP + R * 1.6 + G * .3), field(vP + R * .7 + G * .3), ro) * ao * .9; if (k == 0 || k == 3) c += di * amb * fr * ao * .8;
  float nl = dot(N, uSkyL); if (nl > -.25 * sss && dot(G, uSkyL) > -.3) { float s = soft(uSkyMap, uSkyM, P, .03) * walkers(P, uSkyL); if (s > 0.) { float m = men(vP + G * .035 + uSkyL * .05); s *= mix(1., m, smoothstep(-.05, .25, dot(G, uSkyL))) * step(.0, dot(G, uSkyL) + .3 * sss) * min(1., vO.x * 2.2); c += shade(N, V, uSkyL, di, ro, F0) * uSkyC * s; if (sss > 0.) c += di * vec3(.32, .07, .03) * uSkyC * s * smoothstep(-.25, .12, nl) * smoothstep(.55, .1, nl) * .5; } }
  if (uDoorOn > .5 && dot(N, uDoorL) > 0.) { float s = soft(uDoorMap, uDoorM, P, .02); if (s > 0.) c += shade(N, V, uDoorL, di, ro, F0) * uDoorC * s * min(1., vO.x * 2.2); }
  if (uTorch > 0.) { vec3 tl = uTorchP - vP; float d = length(tl); tl /= d; c += shade(N, V, tl, di, ro, F0) * vec3(.93, .97, 1.) * cone(dot(-tl, uTorchD)) * uTorch / (1.6 + d * d * .07) * (.3 + .7 * vO.x); }
  if (uFlash.w > 0.) { vec3 tl = uFlash.xyz - vP; float d = length(tl); tl /= d; c += (shade(N, V, tl, di, ro, F0) * 1.7 + di * .05) * uFlashC * uFlash.w / (.35 + d * d); }
  if (uHot > 0.) { vec3 tl = normalize(vec3(0., .4, 0.) + V * .6 + vec3(N.x, 0., N.z)); c += di * uFlashC * uHot; }
  gl_FragColor = vec4(c + em, 1.);
}`;
const DEPTH_V = MAN_V, DEPTH_F = 'varying vec2 vT; flat varying ivec2 vK; uniform sampler2D uSkin; void main() { if (vK.x == 2 && texture2D(uSkin, vT).a < .4) discard; gl_FragColor = vec4(1.); }';

// ---- files ------------------------------------------------------------------------------------------------------
const pics = new Map(); let small = true;
async function pic(url, scale) { const res = await fetch(url); if (!res.ok) throw new Error('could not load ' + url); const im = await createImageBitmap(await res.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...(scale ? { resizeWidth: 1024, resizeHeight: 768, resizeQuality: 'high' } : {}) }), t = new THREE.Texture(im); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t; }
async function file(url) {
  const { head, buf, at } = await unpack(url), raw = new Uint8Array(buf); let o = at; head.geo = head.lods.map(({ verts: n, index: m }) => {
    const ab = new ArrayBuffer(n * 28), u8 = new Uint8Array(ab); for (let c = 0; c < 26; c++) { const w = c < 6 ? c : c + 2, s = o + c * n; for (let i = 0; i < n; i++) u8[i * 28 + w] = raw[s + i]; } o += n * 26; const ix = n > 65535 ? new Uint32Array(m) : new Uint16Array(m); let a = 0; for (let i = 0; i < m; i++) { a = (a + (raw[o + i] | (raw[o + m + i] << 8) | (raw[o + 2 * m + i] << 16) | (raw[o + 3 * m + i] << 24))) | 0; ix[i] = a; } o += m * 4;
    const g = new THREE.BufferGeometry(), I8 = new THREE.InterleavedBuffer(u8, 28), I16 = new THREE.InterleavedBuffer(new Uint16Array(ab), 14), S16 = new THREE.InterleavedBuffer(new Int16Array(ab), 14), A = (k, b, s, off, nrm) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(b, s, off, nrm)); A('position', I16, 3, 0, true); A('aK', I8, 4, 8, true); A('aN', S16, 2, 6, true); A('aT', I16, 2, 8, true); A('aB', I8, 4, 20, false); A('aW', I8, 4, 24, true); g.setIndex(new THREE.BufferAttribute(ix, 1)); return g;
  }); return head;
}
export const LOOKS = { crow: ['crow1', 'crow3', 'crow4', 'crow2'], lamp: ['lamp1', 'lamp4', 'lamp2', 'lamp3'] };
const kits = new Map(); let arms = null;
export async function loadPeople(R, names, sharp) {
  arms ||= await file('people/guns.txt').then((h) => { h.by = Object.fromEntries(h.guns.map((g, i) => [g.id, { ...g, geo: h.geo[i] }])); return h; });
  await Promise.all(names.map(async (n) => { const old = kits.get(n); if (old && (old.sharp || !sharp)) return; const h = old || await file(`people/${n}.txt`), skin = h.skin, key = skin + (sharp ? '+' : ''); if (!pics.has(key)) pics.set(key, Promise.all([pic(`people/${skin}.webp`, !sharp), pic(`people/${skin}_n.webp`, !sharp)])); const [a, b] = await pics.get(key); if (old) { old.maps = [a, b]; old.sharp = true; } else { const k = setup(R, h, a, b); k.sharp = !!sharp; kits.set(n, k); } }));
}
const tints = (p) => { const t = p.map((c) => new V3(...c)); while (t.length < 72) t.push(new V3(1, 1, 1)); return t; };
let gunMat = null, gunDepth = null;
function setup(R, h, skin, skinN) {
  const rest = h.bones.map((b) => new V3(...b.h)), tail = h.bones.map((b) => new V3(...b.t)), id = Object.fromEntries(h.bones.map((b, i) => [b.n, i])); h.rest = rest; h.tail = tail; h.id = id; h.tint = tints(h.palette); h.maps = [skin, skinN]; h.eyeV = new V3(...h.eye); h.eyeV.x = -abs(h.eyeV.x); // the right eye does the aiming
  h.hand = {}; for (const s of ['l', 'r']) { const q = h.hands[s], f = new V3(...q.f).normalize(), u = new V3(...q.ac); u.addScaledVector(f, -u.dot(f)).normalize(); h.hand[s] = new Q().setFromRotationMatrix(new M4().makeBasis(new V3().crossVectors(u, f.clone().negate()), u, f.clone().negate())).invert(); }
  return h;
}

// ---- small helpers for the skeleton ---------------------------------------------------------------------------------
const t1 = new V3(), t2 = new V3(), t3 = new V3(), q1 = new Q(), q2 = new Q(), m1 = new M4(), m2 = new M4();
const basis = (d, n, out) => { // turn whose y runs along d and whose x is as close to n as it can be
  t1.copy(d).normalize(); t2.copy(n).addScaledVector(t1, -n.dot(t1)).normalize(); t3.crossVectors(t2, t1); return out.setFromRotationMatrix(m1.makeBasis(t2, t1, t3)); };
const yaw = (a, out = new Q()) => out.setFromAxisAngle(Y, a);
const P = { pelvis: 0, s1: 1, s2: 2, s3: 3, neck: 4, head: 5, clavL: 6, upL: 7, loL: 8, twL: 9, haL: 10, clavR: 11, upR: 12, loR: 13, twR: 14, haR: 15, thL: 16, caL: 17, foL: 18, baL: 19, thR: 20, caR: 21, foR: 22, baR: 23 };
const UP = { 1: 0, 2: 1, 3: 2, 4: 3, 5: 4, 6: 3, 7: 6, 8: 7, 9: 7, 10: 8, 11: 3, 12: 11, 13: 12, 14: 12, 15: 13, 16: 0, 17: 16, 18: 17, 19: 18, 20: 0, 21: 20, 22: 21, 23: 22 };

export class Person {
  constructor(R, name) {
    const h = this.h = kits.get(name); this.R = R; this.name = name; this.q = Array.from({ length: NB }, () => new Q()); this.p = Array.from({ length: NB }, () => new V3()); this.m = Array.from({ length: NB }, () => new M4()); this.root = new M4(); this.seed = random() * 7;
    const box = { uMin: v(new V3(...h.min)), uSize: v(new V3(h.max[0] - h.min[0], h.max[1] - h.min[1], h.max[2] - h.min[2])) }; this.u = { uSkin: v(h.maps[0]), uSkinN: v(h.maps[1]), uTint: v(h.tint), uBones: v(this.m), uGrime: v(0.9), uSeed: v(this.seed), uVary: v(new V3(r(0.82, 1.18), r(0.84, 1.14), r(0.82, 1.16)).multiplyScalar(r(0.85, 1.15))), uFade: v(1), uHot: v(0), ...box };
    const mat = new THREE.ShaderMaterial({ uniforms: { ...R.u, ...this.u }, vertexShader: MAN_V, fragmentShader: MAN_F, defines: { SKIN: 1, TAPS: 2 }, side: THREE.DoubleSide }), dep = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: DEPTH_V, fragmentShader: DEPTH_F, defines: { SKIN: 1 }, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2 }); dep.colorWrite = false;
    this.g = new THREE.Group(); this.g.matrixAutoUpdate = false; this.mesh = new THREE.Mesh(h.geo[0], mat); this.mesh.frustumCulled = false; this.mesh.userData.depth = dep; this.g.add(this.mesh); this.ball = new THREE.Sphere(new V3(), 1.3);
    const gb = { uMin: v(new V3(...arms.min)), uSize: v(new V3(...arms.max).sub(new V3(...arms.min))) }; gunMat ||= new THREE.ShaderMaterial({ uniforms: { ...R.u, uSkin: v(h.maps[0]), uSkinN: v(h.maps[1]), uTint: v(tints(arms.palette)), uGrime: v(0.35), uSeed: v(0.3), uVary: v(new V3(1, 1, 1)), uFade: v(1), uHot: v(0), ...gb }, vertexShader: MAN_V, fragmentShader: MAN_F, defines: { TAPS: 2 }, side: THREE.DoubleSide }); gunDepth ||= new THREE.ShaderMaterial({ uniforms: gunMat.uniforms, vertexShader: DEPTH_V, fragmentShader: DEPTH_F, side: THREE.DoubleSide }); gunDepth.colorWrite = false;
    this.gun = new THREE.Mesh(arms.by.vk4.geo, gunMat); this.gun.matrixAutoUpdate = false; this.gun.frustumCulled = false; this.gun.userData.depth = gunDepth; this.g2 = new THREE.Group(); this.g2.add(this.g, this.gun); R.men.add(this.g2); this.reset();
  }
  reset() { Object.assign(this, { ph: random(), move: 0, hip: 0, lx: 0, lz: 0, crouch: 0, ready: 0, run: 0, kick: 0, kickA: 0, flinch: 0, fx: 0, fz: 0, reload: 0, turn: 0, lastYaw: null, rag: null, lodT: 0, air: 0, throwT: 0, steps: 0 }); this.u.uFade.value = 1; this.g2.visible = true; }
  arm(id) { if (this.id === id) return; this.id = id; this.def = arms.by[id]; this.gun.geometry = this.def.geo; this.pistol = id === 'nyx9' || id === 'rv50'; const mk = (d) => new Q().setFromRotationMatrix(new M4().makeBasis(new V3(d.m[0], d.m[1], d.m[2]), new V3(d.m[3], d.m[4], d.m[5]), new V3(d.m[6], d.m[7], d.m[8]))); const f = this.def.fire, l = this.def.hold; this.gr = { q: mk(f), p: new V3(...f.o) }; this.gl = { q: mk(l), p: new V3(...l.o) }; }
  free() { this.R.men.remove(this.g2); this.mesh.material.dispose(); this.mesh.userData.depth.dispose(); }
  // place a bone: its turn is set, its joint follows from the bone above
  put(i) { const u = UP[i], h = this.h.rest; this.p[i].copy(h[i]).sub(h[u]).applyQuaternion(this.q[u]).add(this.p[u]); }
  // bend a two-part limb so its end reaches 'to'. side: which way the joint points. keep: how the end bone is turned
  limb(a, b, c, to, side) {
    const h = this.h.rest, A = this.p[a], l1 = h[b].distanceTo(h[a]), l2 = h[c].distanceTo(h[b]), D = new V3().subVectors(to, A); let d = D.length(); D.divideScalar(d || 1); d = clamp(d, abs(l1 - l2) + 0.02, l1 + l2 - 0.006); const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), y = sqrt(max(0, l1 * l1 - x * x)), n = new V3().copy(side).addScaledVector(D, -side.dot(D)).normalize(), knee = this.p[b].copy(A).addScaledVector(D, x).addScaledVector(n, y), end = new V3().copy(A).addScaledVector(D, d), ax = new V3().crossVectors(n, D);
    const key = a; this.rb ||= {}; const R0 = (this.rb[key] ||= (() => { const u = new V3().subVectors(h[b], h[a]), w = new V3().subVectors(h[c], h[b]), leg = a === P.thL || a === P.thR, e = leg ? X.clone() : new V3().crossVectors(u, w).normalize(); return [basis(u, e, new Q()).invert(), basis(w, e, new Q()).invert()]; })()); basis(new V3().subVectors(knee, A), ax, this.q[a]).multiply(R0[0]); basis(new V3().subVectors(end, knee), ax, this.q[b]).multiply(R0[1]); this.p[c].copy(end); return end;
  }
  // o: {x,y,z, yaw (way the eyes face), pitch, vx,vz, crouch, aim 0..1, gun, far}
  pose(dt, o) {
    const h = this.h, q = this.q, p = this.p, k = (s) => 1 - exp(-dt * s); if (o.gun !== this.id) this.arm(o.gun); if (this.lastYaw === null) { this.lastYaw = o.yaw; this.body = o.yaw; } const sp = hypot(o.vx, o.vz), c0 = cos(o.yaw), s0 = sin(o.yaw);
    // speed as this person feels it: x to their left, z ahead
    const fz = -(o.vx * s0 + o.vz * c0), fx = -(o.vx * c0 - o.vz * s0); this.lx += (fx - this.lx) * k(10); this.lz += (fz - this.lz) * k(10); const sm = hypot(this.lx, this.lz); this.move += (clamp(sm / 1.1, 0, 1) - this.move) * k(9); this.run += (clamp((sm - 2.6) / 1.8, 0, 1) - this.run) * k(6); this.crouch += ((o.crouch ? 1 : 0) - this.crouch) * k(8); this.ready += ((o.aim ?? 1) - this.ready) * k(o.aim ? 9 : 4); this.kick *= exp(-dt * 16); this.kickA *= exp(-dt * 11); this.flinch *= exp(-dt * 7); const C = this.crouch, M = this.move, Rn = this.run, rd = ease(clamp(this.ready * (1 - Rn * 0.9), 0, 1));
    // hips turn part of the way into the walk, or away from it when walking backwards
    let a = atan2(this.lx, this.lz), back = 1; if (abs(a) > 1.95) { a -= Math.sign(a) * PI; back = -1; } const want = M * clamp(a, -0.95, 0.95) * 0.8; let dh = want - this.hip; this.hip += dh * k(8); const ty = ((o.yaw - this.lastYaw + PI * 3) % (PI * 2)) - PI; this.lastYaw = o.yaw; this.turn += (clamp(abs(ty) / max(dt, 1e-3) / 2.5, 0, 1) * (1 - M) - this.turn) * k(7);
    const L = lerp(1.25, 2.55, Rn) * (1 - C * 0.3), ph0 = this.ph; this.ph = (this.ph + dt * (sm / L * (M > 0.05 ? 1 : 0) + this.turn * 1.5)) % 1; const ph = this.ph; if (((ph0 * 2) | 0) !== ((ph * 2) | 0) && sm > 0.8) this.steps++; const duty = lerp(0.62, 0.36, Rn), dx = sm > 0.05 ? this.lx / sm : 0, dz = sm > 0.05 ? this.lz / sm : 1, T = (this.t = (this.t || this.seed * 9) + dt), br = sin(T * 1.5) * 0.004;
    // pelvis
    const bob = (cos(ph * 4 * PI) * lerp(-0.018, 0.034, Rn)) * M, low = C * 0.36 + lerp(0.03, 0.055, Rn) * M + 0.025 * rd * (1 - M) + this.turn * 0.01; p[0].set(h.rest[0].x + sin(ph * 2 * PI) * 0.022 * M * (1 - Rn * 0.5), h.rest[0].y - low + bob + br * 0.5, h.rest[0].z - C * 0.05 - 0.02); const stance = lerp(-0.42, -0.10, M) * (this.pistol ? 0.45 : 1) * rd, hy = this.hip + stance * 0.6 + sin(ph * 2 * PI) * 0.10 * M; yaw(hy, q[0]).multiply(q1.setFromAxisAngle(X, 0.05 + 0.10 * Rn * back + C * 0.22)).multiply(q2.setFromAxisAngle(Z, cos(ph * 2 * PI) * 0.045 * M));
    // chest: leans into the run, turns side-on behind the gun, follows the aim up and down
    const fl = this.flinch, cy = lerp(-0.06 - sin(ph * 2 * PI) * 0.16 * M, this.pistol ? -0.14 : -0.50, rd) + this.fx * fl * 0.5, cp = 0.10 + Rn * 0.26 * back + C * 0.10 - o.pitch * (0.35 + 0.35 * rd) + this.fz * fl * 0.35 - this.kick * 0.06, chest = yaw(cy, new Q()).multiply(q1.setFromAxisAngle(X, cp)).multiply(q2.setFromAxisAngle(Z, -0.03 * rd + cos(ph * 2 * PI) * -0.03 * M)); for (const [i, w] of [[1, 0.3], [2, 0.62], [3, 1]]) { q[i].slerpQuaternions(q[0], chest, w); this.put(i); }
    // head stays on the target, cheek down on the stock
    const look = yaw(0.02, new Q()).multiply(q1.setFromAxisAngle(X, -o.pitch * 0.9 + 0.05 * rd + this.kick * 0.03 - fl * 0.25)).multiply(q2.setFromAxisAngle(Z, this.pistol ? 0.02 * rd : 0.16 * rd)); q[4].slerpQuaternions(q[3], look, 0.45); this.put(4); q[5].copy(look); this.put(5);
    // the gun, in the frame of the aim: x right, y up, z back
    const aimQ = yaw(PI, new Q()).multiply(q1.setFromAxisAngle(X, o.pitch)), eye = t1.copy(h.eyeV).sub(h.rest[5]).applyQuaternion(q[5]).add(p[5]).clone(), d = this.def, rel = this.pistol ? 0.47 : d.id === 'mv45' ? 0.17 : 0.20, sg = d.sight, gA = new V3(-sg[0], -sg[1] - 0.004, -rel - sg[2] + this.kick * 0.045).applyQuaternion(aimQ).add(eye), gqA = aimQ.clone().multiply(q1.setFromAxisAngle(X, this.kickA * 0.10));
    const ch = t1.copy(h.rest[4]).sub(h.rest[3]).applyQuaternion(q[3]).add(p[3]), sway = sin(ph * 2 * PI) * M, gL = new V3(this.pistol ? 0.06 : 0.10, this.pistol ? -0.34 : -0.33 - 0.05 * Rn, this.pistol ? -0.34 : -0.20).add(t2.set(sway * 0.02, abs(sway) * 0.015 + br, 0)).applyQuaternion(yaw(PI + cy * 0.4, new Q())).add(ch), gqL = yaw(PI + (this.pistol ? 0.15 : 0.62) + Rn * 0.25 + sway * 0.05, new Q()).multiply(q1.setFromAxisAngle(X, (this.pistol ? -0.75 : -0.48) + Rn * 0.75)).multiply(q2.setFromAxisAngle(Z, this.pistol ? 0 : 0.25));
    // reload: tip the gun in, and the left hand goes down to the belt and back
    let rl = 0, lh = 0; if (this.reload > 0) { this.reload = max(0, this.reload - dt); const u = 1 - this.reload / this.reloadT; rl = sin(PI * clamp(u * 1.05, 0, 1)) ** 0.5; lh = sin(PI * clamp((u - 0.15) / 0.6, 0, 1)) ** 2; } const gp = gL.lerp(gA, rd), gq = gqL.slerp(gqA, rd); if (rl) { gq.multiply(q1.setFromAxisAngle(Z, 0.5 * rl)).multiply(q2.setFromAxisAngle(X, 0.28 * rl)); gp.y -= 0.07 * rl; }
    this.gunP = gp; this.gunQ = gq;
    // arms
    for (const [s, cl, up, lo, tw, ha, g, pole] of [['r', P.clavR, P.upR, P.loR, P.twR, P.haR, this.gr, t3.set(-0.62, -1, -0.15 - 0.3 * rd)], ['l', P.clavL, P.upL, P.loL, P.twL, P.haL, this.gl, new V3(0.5, -1, 0.05)]]) {
      const sd = s === 'r' ? -1 : 1, pl = pole.clone().applyQuaternion(yaw(cy * 0.6, q1)), w = new V3(...[g.p.x, g.p.y, g.p.z]).applyQuaternion(gq).add(gp), hq = gq.clone().multiply(g.q).multiply(h.hand[s]); if (s === 'l' && lh) { const bl = t1.set(0.20, h.rest[0].y - low + 0.08, 0.16); w.lerp(bl, lh * 0.9); }
      q[cl].copy(q[3]); this.put(cl); t1.copy(w).sub(p[cl]).normalize(); q[cl].premultiply(q1.setFromUnitVectors(t2.copy(h.rest[up]).sub(h.rest[cl]).applyQuaternion(q[3]).normalize(), t1).slerp(q2.identity(), 0.80)); this.put(up); this.limb(up, lo, ha, w, pl); p[tw].copy(p[lo]); q[ha].copy(hq); const rf = q1.copy(q[lo]).invert().multiply(hq), ax = t1.copy(h.rest[ha]).sub(h.rest[lo]).normalize(), pr = ax.x * rf.x + ax.y * rf.y + ax.z * rf.z; let an = 2 * atan2(pr, rf.w); an = ((an + PI * 3) % (2 * PI)) - PI; q[tw].copy(q[lo]).multiply(q2.setFromAxisAngle(ax, clamp(an, -2.2, 2.2) * 0.55)); void sd; }
    // legs
    const gy = o.feet || null; for (const [s, th, ca, fo, ba, off] of [[1, P.thL, P.caL, P.foL, P.baL, 0], [-1, P.thR, P.caR, P.foR, P.baR, 0.5]]) {
      const f = (ph + off) % 1, st = L * duty * 0.5; let u, lift = 0, tip = 0; if (f < duty) { u = 1 - 2 * (f / duty); tip = f < 0.08 ? 0.28 * (1 - f / 0.08) : f > duty - 0.16 ? -0.55 * ((f - duty + 0.16) / 0.16) : 0; } else { const g = (f - duty) / (1 - duty); u = -1 + 2 * ease(g); lift = sin(PI * g); tip = lerp(-0.75, 0.28, ease(g)); } tip *= back; const pw = 0.118 + C * 0.05 + (1 - M) * 0.03;
      const sx = s * pw + (1 - M) * (this.pistol ? 0 : 0.02 * s), sz = (1 - M) * (s > 0 ? 0.15 + C * 0.16 : -0.15 - C * 0.14) * lerp(0.4, 1, max(rd, C)), A = new V3(sx * cos(hy * (1 - M)) + dx * u * st * M, 0.093 + lift * (lerp(0.07, 0.19, Rn) * M + this.turn * 0.05) + max(0, -tip) * 0.10 * M, sz + dz * u * st * M - 0.01); this.put(th); const fy = hy * 0.9 + s * (0.16 + 0.12 * (1 - M)) + (s < 0 ? -0.30 * (1 - M) * rd : 0), fd = new V3(sin(fy), 0.1, cos(fy)); if (gy) A.y += gy[s > 0 ? 0 : 1]; this.limb(th, ca, fo, A, fd); q[fo].copy(yaw(fy - s * 0.02, q1)).multiply(q2.setFromAxisAngle(X, -tip * M)); q[ba].copy(q[fo]); if (tip < 0) q[ba].multiply(q2.setFromAxisAngle(X, -min(0.6, -tip) * M * 0.9)); this.put(ba); }
    this.root.makeRotationY(o.yaw + PI).setPosition(o.x, o.y, o.z); this.at = o; this.build(); this.gun.matrix.compose(gp, gq, ONE).premultiply(this.root); this.gun.matrixWorldNeedsUpdate = true; this.g.matrix.copy(this.root); this.g.matrixWorldNeedsUpdate = true; this.ball.center.set(o.x, o.y + 0.95, o.z);
  }
  build() { const h = this.h.rest; for (let i = 0; i < NB; i++) { this.m[i].makeRotationFromQuaternion(this.q[i]); t1.copy(h[i]).applyQuaternion(this.q[i]); this.m[i].setPosition(this.p[i].x - t1.x, this.p[i].y - t1.y, this.p[i].z - t1.z); } }
  shot(k = 1) { this.kick = min(1.6, this.kick + 0.75 * k); this.kickA = min(1.5, this.kickA + 0.5 * k); }
  load(t) { this.reload = this.reloadT = t; }
  hurt(dx, dz, k) { const y = this.at ? this.at.yaw : 0, c = cos(y), s = sin(y); this.fx = -(dx * c - dz * s); this.fz = -(-dx * s - dz * c); this.flinch = min(1, this.flinch + k); }
  world(i, out = new V3()) { return out.copy(this.p[i]).applyMatrix4(this.root); }
  muzzle(out = new V3()) { return out.set(...this.def.muzzle).applyMatrix4(this.gun.matrix); }
  face(out = new V3()) { return out.copy(this.h.eyeV).applyMatrix4(this.m[5]).applyMatrix4(this.root); }
  // which part of the body a line meets first: {t, part}
  hit(o, d, far) {
    t1.subVectors(this.ball.center, o); const s = t1.dot(d); if (t1.lengthSq() - s * s > 1.3 || s < -1.2 || s > far + 1.3) return null; let best = null; const cap = (a, b, rr, part) => { const t = capsule(o, d, a, b, rr); if (t !== null && t < far && (!best || t < best.t)) best = { t, part }; }, W = (i) => this.world(i), hd = new V3().copy(this.h.rest[5]).add(t2.set(0, 0.075, 0.015)).applyMatrix4(this.m[5]).applyMatrix4(this.root), nk = W(4), pv = W(0), ch = W(3);
    cap(hd, hd.clone().add(t3.set(0, 0.03, 0)), 0.118, 'head'); cap(pv, ch.clone().lerp(nk, 0.72), 0.175, 'body'); for (const [a, b, c] of [[P.upL, P.loL, P.haL], [P.upR, P.loR, P.haR]]) { const A = W(a), B = W(b), C = W(c); cap(A, B, 0.068, 'arm'); cap(B, C, 0.055, 'arm'); } for (const [a, b, c] of [[P.thL, P.caL, P.foL], [P.thR, P.caR, P.foR]]) { const A = W(a), B = W(b), C = W(c); cap(A, B, 0.095, 'leg'); cap(B, C, 0.072, 'leg'); } return best;
  }
  // ---- falling down --------------------------------------------------------------------------------------------------
  fall(imp, at, vel) {
    const ids = [0, 3, 4, 5, P.upL, P.upR, P.loL, P.loR, P.haL, P.haR, P.thL, P.thR, P.caL, P.caR, P.foL, P.foR], pts = ids.map((i) => this.world(i)); pts[3].copy(this.h.rest[5]).add(t2.set(0, 0.10, 0.02)).applyMatrix4(this.m[5]).applyMatrix4(this.root); const old = pts.map((p) => p.clone()), dt = 1 / 60; pts.forEach((p, i) => { const k = exp(-(at ? p.distanceToSquared(at) : 0.2) * 9); old[i].addScaledVector(vel, -dt).addScaledVector(imp, -dt * (0.22 + 0.9 * k)); old[i].x += r() * 0.004; old[i].z += r() * 0.004; });
    const C = [], j = (a, b, k = 1) => C.push([a, b, pts[a].distanceTo(pts[b]), k]); for (const [a, b] of [[0, 1], [1, 2], [2, 3], [4, 6], [6, 8], [5, 7], [7, 9], [10, 12], [12, 14], [11, 13], [13, 15], [4, 5], [10, 11], [0, 10], [0, 11], [1, 4], [1, 5], [2, 4], [2, 5], [1, 10], [1, 11], [4, 10], [5, 11], [4, 11], [5, 10], [2, 0], [3, 1], [3, 4], [3, 5]]) j(a, b); const far = (a, b, m) => C.push([a, b, m, 2]); far(10, 14, 0.50); far(11, 15, 0.50); far(12, 13, 0.14); far(14, 15, 0.16); far(4, 8, 0.28); far(5, 9, 0.28); far(8, 0, 0.18); far(9, 0, 0.18); far(6, 1, 0.20); far(7, 1, 0.20);
    const rq = new Q().setFromRotationMatrix(this.root); this.rag = { ids, pts, old, C, t: 0, still: 0, q: this.q.map((q) => rq.clone().multiply(q)), acc: 0 }; this.root.identity(); this.g.matrix.identity(); this.g.matrixWorldNeedsUpdate = true;
    const gm = this.gun.matrix, gp = new V3(), gq = new Q(), gs = new V3(); gm.decompose(gp, gq, gs); this.loose = { p: gp, q: gq, v: vel.clone().multiplyScalar(0.7).add(new V3(r(-0.7, 0.7), r(0.6, 1.5), r(-0.7, 0.7))).addScaledVector(imp, 0.10), w: new V3(r(-5, 5), r(-3, 3), r(-5, 5)), rest: false };
  }
  ragdoll(dt, S) {
    const G = this.rag; if (G.still > 1.2) return; G.t += dt; G.acc = min(0.05, G.acc + dt); const h = 1 / 90, rad = [0.13, 0.15, 0.08, 0.11, 0.09, 0.09, 0.05, 0.05, 0.05, 0.05, 0.11, 0.11, 0.07, 0.07, 0.05, 0.05]; let mv = 0;
    while (G.acc >= h) { G.acc -= h; mv = 0; G.pts.forEach((p, i) => { const o = G.old[i], x = p.x, y = p.y, z = p.z, d = 0.994; let vx = (p.x - o.x) * d, vy = (p.y - o.y) * d, vz = (p.z - o.z) * d; const s = hypot(vx, vy, vz); if (s > 0.12) { vx *= 0.12 / s; vy *= 0.12 / s; vz *= 0.12 / s; } p.x += vx; p.y += vy - 9.8 * h * h; p.z += vz; o.set(x, y, z); mv = max(mv, s); });
      for (let n = 0; n < 7; n++) { for (const [a, b, l, k] of G.C) { const A = G.pts[a], B = G.pts[b], dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z, d = hypot(dx, dy, dz) || 1e-6; if (k === 2 && d > l) continue; const f = ((d - l) / d) * 0.5; A.x += dx * f; A.y += dy * f; A.z += dz * f; B.x -= dx * f; B.y -= dy * f; B.z -= dz * f; } if (n & 1) G.pts.forEach((p, i) => { const g = S.floor(p.x, p.z, p.y + 0.22, 0.02) + rad[i] * 0.75; if (p.y < g) { const o = G.old[i]; p.y = g; o.x += (p.x - o.x) * 0.30; o.z += (p.z - o.z) * 0.30; } }); }
      G.pts.forEach((p, i) => { const b = { x: p.x, y: p.y - 0.06, z: p.z }; if (S.push(b, rad[i] * 0.8, 0.12, 0.05)) { p.x = b.x; p.z = b.z; } }); } G.still = mv < 0.0011 && G.t > 0.8 ? G.still + dt : G.t > 7 ? 2 : 0;
    // turn the points back into bones
    const { pts, q: R0 } = G, p = this.p, q = this.q, H = this.h.rest, pt = (i) => pts[i], dir = (a, b) => new V3().subVectors(pt(b), pt(a)), turn = (i, a, b) => { const u = new V3().subVectors(H[b], H[a]).applyQuaternion(R0[i]).normalize(), w = dir(G.ids.indexOf(a), G.ids.indexOf(b)).normalize(); R0[i].premultiply(q1.setFromUnitVectors(u, w)); q[i].copy(R0[i]); }, two = (x0, y0, x1, y1) => { const A = new Q(), B = new Q(); basis(y0, x0, A); basis(y1, x1, B); return B.multiply(A.invert()); };
    q[0].copy(two(new V3().subVectors(H[P.thL], H[P.thR]), new V3().subVectors(H[3], H[0]), dir(11, 10), dir(0, 1))); p[0].copy(pt(0)); q[3].copy(two(new V3().subVectors(H[P.upL], H[P.upR]), new V3().subVectors(H[4], H[3]), dir(5, 4), dir(1, 2))); for (const [i, w] of [[1, 0.33], [2, 0.66]]) { q[i].slerpQuaternions(q[0], q[3], w); this.put(i); } p[3].copy(pt(1)); p[4].copy(pt(2)); q[4].copy(q[3]); const hu = t1.set(0, 0.10, 0.02).applyQuaternion(R0[5]).normalize(), hd = new V3().subVectors(pt(3), pt(2)).normalize(); void hu; const hq = new Q().setFromUnitVectors(new V3(0, 1, 0.2).normalize().applyQuaternion(q[3]), hd).multiply(q[3]); q[5].copy(hq); q[4].slerp(hq, 0.5); this.put(5);
    for (const i of [P.clavL, P.clavR]) { q[i].copy(q[3]); this.put(i); } for (const [a, b, c, tw, ha] of [[P.upL, P.loL, P.haL, P.twL, P.haL], [P.upR, P.loR, P.haR, P.twR, P.haR]]) { p[a].copy(pt(G.ids.indexOf(a))); turn(a, a, b); this.put(b); turn(b, b, c); p[tw].copy(p[b]); q[tw].copy(q[b]); this.put(ha); R0[ha].slerp(q1.copy(q[b]), 0.06); q[ha].copy(R0[ha]); }
    for (const [a, b, c, ba] of [[P.thL, P.caL, P.foL, P.baL], [P.thR, P.caR, P.foR, P.baR]]) { p[a].copy(pt(G.ids.indexOf(a))); turn(a, a, b); this.put(b); turn(b, b, c); this.put(c); R0[c].slerp(q1.copy(q[b]), 0.08); q[c].copy(R0[c]); q[ba].copy(q[c]); this.put(ba); } this.build(); this.ball.center.copy(pt(1));
    const g = this.loose; if (!g.rest) { g.v.y -= 9.8 * dt; g.p.addScaledVector(g.v, dt); const w = g.w.length(); if (w > 0.01) g.q.premultiply(q1.setFromAxisAngle(t1.copy(g.w).divideScalar(w), w * dt)); const f = S.floor(g.p.x, g.p.z, g.p.y + 0.3, 0.02) + 0.025; if (g.p.y < f) { g.p.y = f; if (abs(g.v.y) > 1.2) this.onDrop?.(g.p); g.v.y *= -0.25; g.v.x *= 0.55; g.v.z *= 0.55; g.w.multiplyScalar(0.4); g.n = (g.n || 0) + 1; } if (g.n) { const e = new V3(1, 0, 0).applyQuaternion(g.q), to = new V3(0, e.y >= 0 ? 1 : -1, 0); g.q.premultiply(q1.setFromUnitVectors(e, to).slerp(q2.identity(), exp(-dt * 14))); } if (g.n > 3 || G.t > 4) g.rest = true; this.gun.matrix.compose(g.p, g.q, ONE); this.gun.matrixWorldNeedsUpdate = true; }
  }
  // out of sight: keep the shadow, skip the rest
  seen(on) { this.mesh.userData.off = !on; this.gun.userData.off = !on; this.mesh.userData.low = this.h.geo[1]; }
  // finer body up close, coarse one further off
  lod(d) { const g = this.h.geo[d < (this.R.name === 'high' ? 13 : 7.5) ? 0 : 1]; if (this.mesh.geometry !== g) this.mesh.geometry = g; }
}
const ONE = new V3(1, 1, 1);
function capsule(o, d, a, b, rr) {
  const bx = b.x - a.x, by = b.y - a.y, bz = b.z - a.z, ox = o.x - a.x, oy = o.y - a.y, oz = o.z - a.z, bb = bx * bx + by * by + bz * bz, bd = bx * d.x + by * d.y + bz * d.z, bo = bx * ox + by * oy + bz * oz, rd = d.x * ox + d.y * oy + d.z * oz, oo = ox * ox + oy * oy + oz * oz, A = bb - bd * bd, B = bb * rd - bo * bd, C = bb * oo - bo * bo - rr * rr * bb, h = B * B - A * C;
  if (h >= 0 && A > 1e-9) { const t = (-B - sqrt(h)) / A, y = bo + t * bd; if (y > 0 && y < bb) return t > 0 ? t : null; } let best = null; for (const [cx, cy, cz] of [[ox, oy, oz], [o.x - b.x, o.y - b.y, o.z - b.z]]) { const e = d.x * cx + d.y * cy + d.z * cz, f = cx * cx + cy * cy + cz * cz - rr * rr, g = e * e - f; if (g < 0) continue; const t = -e - sqrt(g); if (t > 0 && (best === null || t < best)) best = t; } return best;
}
