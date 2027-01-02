// Gloved hands. The mesh is skinned here with our own small skeleton; poses were solved against each gun in Blender.
import * as THREE from 'three';
import { unpack } from './guns.js';
import { GUN_V, HAND_F } from './gunshader.js';
const V3 = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4, v = (value) => ({ value });
const FING = ['thumb', 'index-finger', 'middle-finger', 'ring-finger', 'pinky-finger'];

export async function loadHands(R) {
  const [{ head: h, buf, at }, poses] = await Promise.all([unpack('guns/hands.txt'), fetch('guns/poses.json').then((r) => r.json())]); let o = at; const bytes = new Uint8Array(buf), take = (T, n) => { const len = n * T.BYTES_PER_ELEMENT, a = new T(bytes.slice(o, o + len).buffer); o += Math.ceil(len / 4) * 4; return a; };
  const n = h.verts, g = new THREE.BufferGeometry(), A = (k, a, s, norm) => g.setAttribute(k, new THREE.BufferAttribute(a, s, norm)); A('position', take(Float32Array, n * 3), 3); A('aN', take(Int16Array, n * 2), 2, true); A('aB', take(Uint8Array, n * 4), 4); A('aW', take(Uint8Array, n * 4), 4, true); A('aK', take(Uint8Array, n * 4), 4, true); g.setIndex(new THREE.BufferAttribute(take(Uint16Array, h.index), 1));
  const sg = new THREE.BufferGeometry(), sn = h.sverts; sg.setAttribute('position', new THREE.BufferAttribute(take(Float32Array, sn * 3), 3)); sg.setAttribute('aN', new THREE.BufferAttribute(take(Int16Array, sn * 2), 2, true)); sg.setAttribute('aK', new THREE.BufferAttribute(new Uint8Array(sn * 4).map((_, i) => (i % 4 === 0 ? 4 : 255)), 4, true)); sg.setIndex(new THREE.BufferAttribute(take(Uint16Array, h.sindex), 1));
  return { h, g, sg, poses };
}

// A hand position: where the wrist is, which way the hand faces, and how each finger is bent
export const pose = (m, o, f) => ({ q: new Q().setFromRotationMatrix(new M4().makeBasis(new V3(m[0], m[1], m[2]), new V3(m[3], m[4], m[5]), new V3(m[6], m[7], m[8]))), p: new V3(...o), f: FING.map((k) => f[k]) });
// Build one from directions: fingers F, index side U, and the point 'at' that a spot on the hand should touch. Given for the left hand in gun space.
export function aim(F, U, at, spot, f) {
  const x = (a) => new V3(-a[0], a[1], a[2]), z = x(F).normalize(), y = x(U); y.addScaledVector(z, -y.dot(z)).normalize(); const p = new V3().crossVectors(y, z), q = new Q().setFromRotationMatrix(new M4().makeBasis(p.clone().negate(), y, z.clone().negate()));
  return { q, p: x(at).sub(new V3(...spot).applyQuaternion(q)), f };
}
export const HOOK = [[0.2, -0.1, 0.25, 0.3], [0.05, 0.75, 1.05, 0.6], [0, 0.8, 1.1, 0.6], [-0.03, 0.85, 1.1, 0.6], [-0.06, 0.9, 1.1, 0.6]], FLAT = [[-0.3, -0.25, 0.1, 0.1], [0.06, 0.22, 0.3, 0.2], [0, 0.25, 0.32, 0.2], [-0.05, 0.3, 0.34, 0.2], [-0.1, 0.34, 0.36, 0.2]];

export class Arm {
  constructor(R, kit, left) {
    this.h = kit.h; this.left = left; this.node = new THREE.Group(); this.node.matrixAutoUpdate = false; this.bones = Array.from({ length: 25 }, () => new M4()); const dummy = { uMin: v(new V3()), uSize: v(new V3(1, 1, 1)), uTint: v(Array.from({ length: 40 }, () => new V3())), uRoot: v(new M4()), uHeat: v(new THREE.Vector4()), uLens: v(new THREE.Vector4()), uWear: v(1) };
    const mk = (skin) => new THREE.ShaderMaterial({ uniforms: { ...R.u, ...R.gu, ...dummy, uBones: v(this.bones) }, vertexShader: GUN_V, fragmentShader: HAND_F, defines: skin ? { HAND: 1, SKIN: 1 } : { HAND: 1 }, side: THREE.DoubleSide });
    this.glove = new THREE.Mesh(kit.g, mk(true)); this.sleeve = new THREE.Mesh(kit.sg, mk(false)); this.glove.frustumCulled = this.sleeve.frustumCulled = false; this.node.add(this.glove); this.sleeve.matrixAutoUpdate = false;
    const dv = (skin) => { const m = R.selfMat.clone(); m.vertexShader = skin ? 'attribute vec4 aB, aW; uniform mat4 uBones[25]; void main(){mat4 m=uBones[int(aB.x)]*aW.x+uBones[int(aB.y)]*aW.y+uBones[int(aB.z)]*aW.z+uBones[int(aB.w)]*aW.w; gl_Position=projectionMatrix*modelViewMatrix*m*vec4(position,1.);}' : 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'; m.uniforms.uBones = v(this.bones); m.colorWrite = false; return m; }; this.glove.userData.depth = dv(true); this.sleeve.userData.depth = dv(false);
    this.J = this.h.joints.map((j) => new V3(...j)); this.ax = FING.map((f) => new V3(...this.h.axes[f])); this.sp = new V3(...this.h.spread); this.sw = new V3(...this.h.swing); this.jq = Array.from({ length: 25 }, () => new Q()); this.jp = Array.from({ length: 25 }, () => new V3()); this.a = new Q(); this.b = new Q(); this.now = null;
    this.info = this.h.names.map((n) => { const f = FING.findIndex((k) => n.startsWith(k)); return { f, s: f < 0 ? '' : n.slice(FING[f].length + 1) }; });
  }
  bend(f) {
    const { J, jq, jp, a, b, h } = this; jq[0].identity(); jp[0].set(0, 0, 0);
    for (let i = 1; i < 25; i++) {
      const { f: k, s } = this.info[i], p = h.parent[i], r = f[k], ax = this.ax[k]; jp[i].copy(J[i]).sub(J[p]).applyQuaternion(jq[p]).add(jp[p]); jq[i].copy(jq[p]);
      if (k === 0) { if (s === 'metacarpal') jq[i].multiply(a.setFromAxisAngle(this.sw, r[0])).multiply(b.setFromAxisAngle(ax, r[1])); else if (s === 'phalanx-proximal') jq[i].multiply(a.setFromAxisAngle(ax, r[2])); else if (s === 'phalanx-distal') jq[i].multiply(a.setFromAxisAngle(ax, r[3])); }
      else if (s === 'phalanx-proximal') jq[i].multiply(a.setFromAxisAngle(this.sp, r[0])).multiply(b.setFromAxisAngle(ax, r[1])); else if (s === 'phalanx-intermediate') jq[i].multiply(a.setFromAxisAngle(ax, r[2])); else if (s === 'phalanx-distal') jq[i].multiply(a.setFromAxisAngle(ax, r[3]));
      const m = this.bones[i]; m.makeRotationFromQuaternion(jq[i]); const t = new V3().copy(J[i]).applyQuaternion(jq[i]).negate().add(jp[i]); m.setPosition(t);
    }
    this.bones[0].identity();
  }
  // gun: matrix of the gun. a, b: hand positions (each with an optional matrix it rides on), t: blend between them.
  place(gun, A, B, t, elbow, curl = 0) {
    const mirror = this.left ? MIR : IDM, get = (k) => { const m = new M4().compose(k.p, k.q, ONE); m.premultiply(mirror); if (k.on) m.premultiply(k.on); const p = new V3(), q = new Q(), s = new V3(); m.multiply(mirror); m.decompose(p, q, s); return { p, q }; }, a = get(A), b = t > 0 ? get(B) : a;
    const p = a.p.lerp(b.p, t), q = a.q.slerp(b.q, t); if (t > 0 && t < 1 && B.arc) p.y -= Math.sin(t * Math.PI) * B.arc; const f = A.f.map((r, i) => r.map((x, j) => x + (B.f[i][j] - x) * t)); if (curl) f[1] = [f[1][0], f[1][1] + curl * 0.1, f[1][2] + curl * 0.22, f[1][3] + curl * 0.12]; this.bend(f);
    this.node.matrix.compose(p, q, ONE).multiply(mirror).premultiply(gun); this.node.matrixWorldNeedsUpdate = true;
    // the sleeve runs from the wrist back to an elbow that stays with the body
    const w = new V3(0, 0, 0.012).applyMatrix4(this.node.matrix), back = new V3(0, 0, 1).transformDirection(this.node.matrix), d = elbow.clone().sub(w).normalize(); d.lerp(back, 0.28).normalize(); const x = new V3(1, 0, 0).transformDirection(this.node.matrix); if (this.left) x.negate(); x.addScaledVector(d, -x.dot(d)).normalize(); const y = new V3().crossVectors(d, x); this.sleeve.matrix.makeBasis(x, y, d).setPosition(w); this.sleeve.matrixWorldNeedsUpdate = true;
  }
}
const ONE = new V3(1, 1, 1), MIR = new M4().makeScale(-1, 1, 1), IDM = new M4();
