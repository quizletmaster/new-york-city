// Everything solid at flying height. The city keeps two lists: `colliders` (what a walker bumps into, which stop at the
// first setback of a tower) and `buildings` (every tier of every building, up to the roof). Flying needs both, and also
// the things on top of them: water towers, cornices, glass roofs. Those are found by taking one picture of the heights
// from straight above and turning whatever the two lists miss into boxes of their own.
import * as THREE from 'three';
const {min, max, floor, ceil, hypot} = Math;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const CELL = 16;

export class Air {
  constructor(city, renderer) {
    this.edge = city.edge;
    this.grid = new Map();
    this.boxes = [];
    for (const b of city.buildings) this.add(b[0], b[1], b[2], b[3], b[4], b[5]);
    for (const c of city.colliders) if (c.maxY > 9) this.add(c.minX, c.minY, c.minZ, c.maxX, c.maxY, c.maxZ);
    this.turn = 0;
    this.stamp = new Uint32Array(this.boxes.length);
    this.walls = this.boxes.length; // everything after this number is clutter: it can be bumped into, but does not block the view
    if (renderer) for (const b of roofClutter(city, renderer, this)) this.add(...b);
    this.stamp = new Uint32Array(this.boxes.length);
  }

  add(x0, y0, z0, x1, y1, z1) {
    const id = this.boxes.push({x0, y0, z0, x1, y1, z1}) - 1;
    for (let i = floor(x0 / CELL); i <= floor(x1 / CELL); i++)
      for (let j = floor(z0 / CELL); j <= floor(z1 / CELL); j++) {
        const k = i * 4096 + j, l = this.grid.get(k);
        if (l) l.push(id); else this.grid.set(k, [id]);
      }
  }

  // calls f once for every box whose ground squares touch the rectangle
  each(x0, z0, x1, z1, f, last = this.boxes.length) {
    const t = ++this.turn;
    for (let i = floor(x0 / CELL); i <= floor(x1 / CELL); i++)
      for (let j = floor(z0 / CELL); j <= floor(z1 / CELL); j++) {
        const l = this.grid.get(i * 4096 + j);
        if (l) for (const id of l) if (id < last && this.stamp[id] !== t) { this.stamp[id] = t; f(this.boxes[id]); }
      }
  }

  // how far a ball of radius r gets on the straight way from a to b: 1 = all the way
  clip(a, b, r = 0, last) {
    const d = [b.x - a.x || 1e-9, b.y - a.y || 1e-9, b.z - a.z || 1e-9];
    let t = 1;
    this.each(min(a.x, b.x) - r, min(a.z, b.z) - r, max(a.x, b.x) + r, max(a.z, b.z) + r, s => {
      let lo = 0, hi = t, p, q;
      p = (s.x0 - r - a.x) / d[0]; q = (s.x1 + r - a.x) / d[0]; lo = max(lo, min(p, q)); hi = min(hi, max(p, q)); if (lo >= hi) return;
      p = (s.z0 - r - a.z) / d[2]; q = (s.z1 + r - a.z) / d[2]; lo = max(lo, min(p, q)); hi = min(hi, max(p, q)); if (lo >= hi) return;
      p = (s.y0 - r - a.y) / d[1]; q = (s.y1 + r - a.y) / d[1]; lo = max(lo, min(p, q)); hi = min(hi, max(p, q)); if (lo >= hi) return;
      t = lo;
    }, last);
    return t;
  }

  // can b be seen from a?
  sees(a, b) { return this.clip(a, b, 0, this.walls) >= 1; }

  // is there a solid within r of the point?
  inside(x, y, z, r = 0) {
    let hit = false;
    this.each(x - r, z - r, x + r, z + r, s => {
      if (y > s.y0 - r && y < s.y1 + r && hypot(x - clamp(x, s.x0, s.x1), z - clamp(z, s.z0, s.z1)) < (r || 1e-6) && (r || (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1))) hit = true;
    });
    return hit;
  }

  // highest surface under the round spot of radius r, no higher than y
  floor(x, z, r, y) {
    let h = -.15;
    this.each(x - r, z - r, x + r, z + r, s => {
      if (s.y1 <= y && s.y1 > h && hypot(x - clamp(x, s.x0, s.x1), z - clamp(z, s.z0, s.z1)) < r) h = s.y1;
    });
    return h;
  }

  // moves an upright can (radius r, from y - down to y + up) out of every box. Returns the summed push, or null if it was free
  push(p, r, down, up) {
    let ox = p.x, oy = p.y, oz = p.z, any = false;
    for (let n = 0; n < 8; n++) {
      let best = null, bd = 0;
      this.each(p.x - r, p.z - r, p.x + r, p.z + r, s => {
        if (p.y + up <= s.y0 || p.y - down >= s.y1) return;
        const cx = clamp(p.x, s.x0, s.x1), cz = clamp(p.z, s.z0, s.z1), dx = p.x - cx, dz = p.z - cz, d = hypot(dx, dz);
        if (d >= r) return;
        let m;
        if (d > 1e-6) m = [dx / d * (r - d), 0, dz / d * (r - d), r - d];
        else { // the middle is inside: leave through the nearest wall
          const w = [[p.x - s.x0, -1, 0], [s.x1 - p.x, 1, 0], [p.z - s.z0, 0, -1], [s.z1 - p.z, 0, 1]].sort((a, b) => a[0] - b[0])[0], k = w[0] + r;
          m = [w[1] * k, 0, w[2] * k, k];
        }
        const lift = s.y1 - (p.y - down); // or over the edge of the roof, if that is the shorter way
        if (lift < m[3] && lift < 2.5) m = [0, lift, 0, lift];
        if (m[3] > bd) { bd = m[3]; best = m; }
      });
      if (!best || bd < 1e-4) break;
      any = true; const k = 1 + 1e-3;
      p.x += best[0] * k; p.y += best[1] * k; p.z += best[2] * k;
    }
    return any ? {x: p.x - ox, y: p.y - oy, z: p.z - oz} : null;
  }
}

// ---- heights of the finished city, half a metre to a cell, compared with the boxes already known
function roofClutter(city, renderer, air) {
  const E = city.edge, STEP = .5, LOW = 11.5, W = ceil((E.x1 - E.x0) / STEP), H = ceil((E.z1 - E.z0) / STEP);
  const mat = new THREE.ShaderMaterial({side: THREE.DoubleSide,
    vertexShader: 'varying float h;void main(){vec4 p=modelMatrix*vec4(position,1.);h=p.y;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: 'varying float h;void main(){float y=clamp(h,0.,255.);gl_FragColor=vec4(floor(y)/255.,fract(y),0.,1.);}'});
  const stage = new THREE.Scene, kinds = new Set(Object.values(city.materials));
  city.group.updateMatrixWorld(true);
  city.group.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.geometry.isInstancedBufferGeometry || !kinds.has(o.material) || o.material === city.materials.over) return;
    const m = new THREE.Mesh(o.geometry, mat);
    m.matrixAutoUpdate = false; m.matrix.copy(o.matrixWorld); m.frustumCulled = false; stage.add(m);
  });
  const cam = new THREE.OrthographicCamera(-W * STEP / 2, W * STEP / 2, H * STEP / 2, -H * STEP / 2, 1, 500);
  cam.position.set(E.x0 + W * STEP / 2, 400, E.z0 + H * STEP / 2); cam.up.set(0, 0, -1); cam.lookAt(cam.position.x, 0, cam.position.z); cam.updateMatrixWorld(true);
  const rt = new THREE.WebGLRenderTarget(W, H, {minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter}), px = new Uint8Array(W * H * 4);
  const was = renderer.getRenderTarget(), col = renderer.getClearColor(new THREE.Color), al = renderer.getClearAlpha(), sh = renderer.shadowMap.enabled;
  renderer.shadowMap.enabled = false; renderer.setRenderTarget(rt); renderer.setClearColor(0, 1); renderer.clear(); renderer.render(stage, cam);
  renderer.readRenderTargetPixels(rt, 0, 0, W, H, px);
  renderer.setRenderTarget(was); renderer.setClearColor(col, al); renderer.shadowMap.enabled = sh; rt.dispose(); mat.dispose();
  // top of the clutter in whole metres and the bottom of its box, per cell; 0 where the known boxes are enough
  const top = new Uint8Array(W * H), low = new Int16Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const o = ((H - 1 - j) * W + i) * 4, h = px[o] + px[o + 1] / 255; if (h < LOW) continue;
    const f = air.floor(E.x0 + (i + .5) * STEP, E.z0 + (j + .5) * STEP, .01, 1e9); if (h < f + .7) continue;
    const q = j * W + i; top[q] = min(255, ceil(h)); low[q] = h - f < 9 ? floor(f) : top[q] - 3; // hanging over a street: only as thick as it looks
  }
  const out = [];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const q = j * W + i, t = top[q], b = low[q]; if (!t) continue;
    let n = 1, m = 1; while (i + n < W && top[q + n] === t && low[q + n] === b) n++;
    grow: while (j + m < H) { for (let k = 0; k < n; k++) if (top[q + m * W + k] !== t || low[q + m * W + k] !== b) break grow; m++; }
    for (let a = 0; a < m; a++) top.fill(0, q + a * W, q + a * W + n);
    out.push([E.x0 + i * STEP, b, E.z0 + j * STEP, E.x0 + (i + n) * STEP, t, E.z0 + (j + m) * STEP]);
  }
  return out;
}
