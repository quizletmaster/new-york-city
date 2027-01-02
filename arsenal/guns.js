// The arsenal: what each gun is, and how its mesh is unpacked into moving parts.
import * as THREE from 'three';
import { GUN_V, GUN_F, GLASS_F } from './gunshader.js';
const V3 = THREE.Vector3;

// hip: where the gun sits in view (right, up, forward, in metres) and how it is turned. relief: eye to sight when aiming.
// kick: push back, climb, twist, sideways. bolt: how the action behaves. All names and makers are invented.
export const GUNS = [
  { id: 'vk4', cat: 0, name: 'VK-4', maker: 'Haldane Arms', cal: '5.56 mm', note: 'Short carbine with a fluted suppressor, sealed holographic sight and a windowed magazine.', rounds: 30, rpm: 780, modes: ['Auto', 'Semi'], sel: [0, 1.57], quiet: 1, hip: [0.098, -0.128, -0.30], turn: [0.012, 0.035, -0.015], relief: 0.20, kick: [0.020, 0.030, 0.030, 0.012], view: 0.0052, hold: 1, load: 'catch', speed: 1, dot: 2, dotC: [1, 0.09, 0.03], voice: { body: 130, crack: 0.35, low: 0.75, len: 0.16, tail: 0.5 }, shell: [0.0049, 0.0445, 0], },
  { id: 'kr74', cat: 0, name: 'KR-74', maker: 'Volkov Works', cal: '7.62 mm', note: 'Stamped and riveted, with oiled laminate furniture and a deep curved steel magazine.', rounds: 30, rpm: 620, modes: ['Auto', 'Semi'], sel: [0, -0.18], hip: [0.100, -0.122, -0.30], turn: [0.012, 0.035, -0.015], relief: 0.25, kick: [0.030, 0.046, 0.045, 0.022], view: 0.0088, load: 'rack', speed: 0.94, dot: 1, dotC: [1, 0.09, 0.03], rock: 1, voice: { body: 105, crack: 1.1, low: 1.15, len: 0.24, tail: 1 }, shell: [0.0056, 0.0387, 1], },
  { id: 'hx9', cat: 1, name: 'HX-9', maker: 'Lenz & Sohn', cal: '9 mm', note: 'Roller-locked and smooth. Ribbed forearm, hooded front sight, sliding stock.', rounds: 30, rpm: 820, modes: ['Auto', 'Semi'], sel: [0, 0.55], hip: [0.096, -0.118, -0.31], turn: [0.012, 0.03, -0.012], relief: 0.26, kick: [0.013, 0.018, 0.024, 0.010], view: 0.0036, load: 'slap', speed: 1.02, dot: 1, dotC: [1, 0.09, 0.03], rock: 0.4, voice: { body: 165, crack: 0.75, low: 0.8, len: 0.15, tail: 0.7 }, shell: [0.0049, 0.0191, 0], },
  { id: 'mv45', cat: 1, name: 'MV-45', maker: 'Morrow Defense', cal: '.45', note: 'Slab-sided body with the bore set low in line with the hand, so it barely climbs.', rounds: 25, rpm: 1080, modes: ['Auto', 'Semi'], sel: [0, 0.8], hip: [0.098, -0.136, -0.29], turn: [0.012, 0.03, -0.012], relief: 0.20, kick: [0.017, 0.013, 0.022, 0.009], view: 0.0031, hold: 1, load: 'pull', speed: 1, dot: 2, dotC: [1, 0.09, 0.03], voice: { body: 120, crack: 0.55, low: 1, len: 0.17, tail: 0.65 }, shell: [0.006, 0.0228, 0], },
  { id: 'nyx9', cat: 2, name: 'NYX 9', maker: 'Sable Arms', cal: '9 mm', note: 'Cut slide, bronze barrel, three-port compensator and a closed dot sight.', rounds: 17, rpm: 460, modes: ['Semi'], sel: [0], pistol: 1, hip: [0.070, -0.088, -0.37], turn: [0.01, 0.035, -0.01], relief: 0.31, kick: [0.020, 0.085, 0.05, 0.02], view: 0.0066, hold: 1, load: 'drop', speed: 1.08, dot: 1, dotC: [0.25, 1, 0.3], voice: { body: 175, crack: 0.9, low: 0.75, len: 0.15, tail: 0.75 }, shell: [0.0049, 0.0191, 0], },
  { id: 'rv50', cat: 2, name: 'RV-50', maker: 'Irongate', cal: '.50', note: 'A hand cannon in dark stainless. Fixed faceted barrel, open action, walnut laminate.', rounds: 7, rpm: 240, modes: ['Semi'], sel: [0], pistol: 1, hip: [0.074, -0.094, -0.38], turn: [0.01, 0.035, -0.01], relief: 0.33, kick: [0.045, 0.200, 0.10, 0.04], view: 0.021, hold: 1, load: 'over', speed: 0.92, voice: { body: 85, crack: 1.25, low: 1.6, len: 0.30, tail: 1.25 }, shell: [0.0069, 0.0326, 0], },
];
export const CATS = ['Assault rifles', 'SMGs', 'Pistols'];

// Files are base64 text so that any host will serve them; inside is gzip: a JSON header, then buffers.
export async function unpack(url) {
  const r = await fetch(url); if (!r.ok) throw new Error('could not load ' + url); const s = atob((await r.text()).trim()), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  const buf = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(buf).getUint32(0, true); return { head: JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), buf, at: 4 + n };
}
async function picture(url) {
  const r = await fetch(url); if (!r.ok) throw new Error('could not load ' + url); const im = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), t = new THREE.Texture(im); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t;
}
const v = (value) => ({ value });

export class Gun {
  constructor(def) { this.def = def; this.root = new THREE.Group(); this.part = {}; this.root.matrixAutoUpdate = true; }
  async load(R) {
    const [{ head, buf, at }, map] = await Promise.all([unpack(`guns/${this.def.id}.txt`), picture(`guns/${this.def.id}.jpg`)]), raw = new Uint8Array(buf); let o = at; this.info = head.info;
    const tints = head.palette.map((c) => new V3(...c)); while (tints.length < 40) tints.push(new V3(1, 1, 1));
    this.u = { uMap: v(map), uTint: v(tints), uRoot: v(new THREE.Matrix4()), uHeat: v(new THREE.Vector4(...this.at('muzzle'), 0)), uLens: v(new THREE.Vector4(...this.at('lamp'), 0)), uWear: v(1), uDot: v(this.def.dot || 0), uDotC: v(new V3(...(this.def.dotC || [0, 0, 0]))) };
    for (const p of head.parts) {
      const n = p.verts, pos = new Uint16Array(n * 4), k = new Uint8Array(n * 4), nor = new Uint8Array(n * 4), uv = new Uint8Array(n * 4), pb = new Uint8Array(pos.buffer), pl = (q, i) => raw[o + q * n + i];
      for (let i = 0; i < n; i++) { for (let q = 0; q < 6; q++) pb[i * 8 + q] = pl(q, i); k[i * 4] = pl(6, i); k[i * 4 + 1] = pl(7, i); for (let q = 0; q < 4; q++) { nor[i * 4 + q] = pl(8 + q, i); uv[i * 4 + q] = pl(12 + q, i); } } o += n * 16;
      const m = p.index, ix = n > 65535 ? new Uint32Array(m) : new Uint16Array(m); let a = 0; for (let i = 0; i < m; i++) { a = (a + (raw[o + i] | (raw[o + m + i] << 8) | (raw[o + 2 * m + i] << 16) | (raw[o + 3 * m + i] << 24))) | 0; ix[i] = a; } o += m * 4;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 4, true)); g.setAttribute('aN', new THREE.BufferAttribute(new Int16Array(nor.buffer), 2, true)); g.setAttribute('aK', new THREE.BufferAttribute(k, 4, true)); g.setAttribute('aT', new THREE.BufferAttribute(new Uint16Array(uv.buffer), 2, true)); g.setIndex(new THREE.BufferAttribute(ix, 1));
      const box = { uMin: v(new V3(...p.min)), uSize: v(new V3(...p.size)) }, glass = /glass$/.test(p.name), mat = new THREE.ShaderMaterial({ uniforms: { ...R.u, ...R.gu, ...this.u, ...box }, vertexShader: GUN_V, fragmentShader: glass ? GLASS_F : GUN_F, ...(glass ? { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } : {}) });
      const mesh = new THREE.Mesh(g, mat), node = new THREE.Group(); mesh.frustumCulled = false; if (glass) { mesh.userData.noSelf = true; mesh.renderOrder = 5; } else { const d = R.selfMat.clone(); d.uniforms.uMin = box.uMin; d.uniforms.uSize = box.uSize; d.colorWrite = false; mesh.userData.depth = d; }
      mesh.position.set(-p.pivot[0], -p.pivot[1], -p.pivot[2]); node.position.set(...p.pivot); node.userData.home = node.position.clone(); node.add(mesh); const up = p.name.includes('.') ? this.part[p.name.split('.')[0]] : null; if (up) { node.position.sub(up.userData.home); up.add(node); } else this.root.add(node); this.part[p.name] = node;
    }
    this.low = Math.min(...head.parts.map((p) => p.min[1])); this.high = Math.max(...head.parts.map((p) => p.min[1] + p.size[1]));
    this.tris = head.parts.reduce((s, p) => s + p.index / 3, 0); return this;
  }
  at(k) { return this.info[k] || [0, 0, 0]; }
  // Put the moving parts where they belong. bolt and charge run 0..1; pull is the trigger.
  set(o) {
    const P = this.part, I = this.info; if (P.bolt) P.bolt.position.z = P.bolt.userData.home.z + o.bolt * (I.bolt || 0); if (P.charge) P.charge.position.z = P.charge.userData.home.z + o.charge * (I.charge || (this.def.load === 'catch' ? I.bolt : 0));
    if (P.trigger) P.trigger.rotation.x = -o.pull * (this.def.pistol ? 0.16 : 0.26); if (P.selector) P.selector.rotation.x = o.sel; if (P.hammer) P.hammer.rotation.x = o.hammer * 0.75; if (P.barrel) P.barrel.rotation.x = Math.min(1, o.bolt * 4) * 0.018;
    if (P.mag) { const m = P.mag, q = o.mag; m.visible = !o.noMag; m.position.copy(m.userData.home).add(q.p); m.rotation.set(q.r.x, q.r.y, q.r.z); }
  }
  tick(heat, lamp) { this.root.updateMatrixWorld(true); this.u.uRoot.value.copy(this.root.matrixWorld).invert(); this.u.uHeat.value.w = heat; this.u.uLens.value.w = lamp; }
}
