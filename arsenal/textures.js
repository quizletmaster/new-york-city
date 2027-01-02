// Surface noise and the sheet of signs and stencils, all drawn in code.
import * as THREE from 'three';
import { rng } from './kit.js';
import { SHEET, R } from './textures-map.js';

function tile(n, period, seed) {
  const r = rng(seed), g = new Float32Array(period * period).map(() => r()), out = new Float32Array(n * n);
  const s = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < n; y++) {
    const fy = (y / n) * period, y0 = fy | 0, ty = s(fy - y0), a = y0 * period, b = ((y0 + 1) % period) * period;
    for (let x = 0; x < n; x++) {
      const fx = (x / n) * period, x0 = fx | 0, tx = s(fx - x0), x1 = (x0 + 1) % period;
      const p = g[a + x0] + (g[a + x1] - g[a + x0]) * tx, q = g[b + x0] + (g[b + x1] - g[b + x0]) * tx;
      out[y * n + x] = p + (q - p) * ty;
    }
  }
  return out;
}
function fbm(n, period, oct, seed, fall = 0.55) {
  const out = new Float32Array(n * n); let a = 1, t = 0;
  for (let o = 0; o < oct; o++) { const l = tile(n, period << o, seed + o * 17); for (let i = 0; i < out.length; i++) out[i] += l[i] * a; t += a; a *= fall; }
  let lo = 9, hi = -9; for (const v of out) { if (v < lo) lo = v; if (v > hi) hi = v; }
  for (let i = 0; i < out.length; i++) out[i] = (out[i] - lo) / (hi - lo);
  return out;
}

// r: fine grain, g: large stains, b: cracks and scratches, a: speckle. Second picture: bumps for r and g.
export function noiseMaps(n = 512) {
  const fine = fbm(n, 16, 5, 3, 0.7), big = fbm(n, 4, 6, 41), warp = fbm(n, 4, 4, 77), spk = fbm(n, 64, 3, 99, 0.8), ridge = fbm(n, 5, 5, 123, 0.5);
  const d = new Uint8Array(n * n * 4), m = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const c = 1 - Math.min(1, Math.abs(ridge[i] - 0.5 + (warp[i] - 0.5) * 0.15) * 22);
    d[i * 4] = fine[i] * 255; d[i * 4 + 1] = big[i] * 255; d[i * 4 + 2] = c * 255; d[i * 4 + 3] = spk[i] * 255;
  }
  const g = (f, x, y) => f[((y + n) % n) * n + ((x + n) % n)];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = (y * n + x) * 4, k = (f, s) => [g(f, x - 1, y) - g(f, x + 1, y), g(f, x, y - 1) - g(f, x, y + 1)].map((v) => Math.max(0, Math.min(255, 127.5 + v * s)));
    const [a, b] = k(fine, 700), [c, e] = k(big, 2200); m[i] = a; m[i + 1] = b; m[i + 2] = c; m[i + 3] = e;
  }
  return [d, m].map((px) => {
    const t = new THREE.DataTexture(px, n, n, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
  });
}

export async function signSheet() {
  const face = '"Barlow Condensed","Arial Narrow","Helvetica Neue",Arial,sans-serif';
  try { await Promise.race([document.fonts.load(`700 90px ${face}`), new Promise((r) => setTimeout(r, 1200))]); } catch (e) { /* the fallback face is fine */ }
  const c = document.createElement('canvas'); c.width = c.height = SHEET;
  const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle';
  const area = (k, f) => { const [x, y, w, h] = R[k]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); f(w, h); g.restore(); };
  // text shrinks to fit its sign, whichever face the browser has
  const text = (s, x, y, size, col, room = 2 * Math.min(x, 1e3)) => { g.font = `700 ${size}px ${face}`; const k = Math.min(1, (room * 0.94) / g.measureText(s).width); if (k < 1) g.font = `700 ${Math.floor(size * k)}px ${face}`; g.fillStyle = col; g.fillText(s, x, y); };
  const white = '#d9d6cc', ink = '#15161a', yel = '#d9a520', red = '#a8261c';
  for (const i of [1, 2, 3]) area('n' + i, (w, h) => text(String(i), w / 2, h * 0.54, 270, yel));
  const arrow = (w, h, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(w * 0.5, h * 0.1); g.lineTo(w * 0.88, h * 0.5); g.lineTo(w * 0.64, h * 0.5); g.lineTo(w * 0.64, h * 0.9); g.lineTo(w * 0.36, h * 0.9); g.lineTo(w * 0.36, h * 0.5); g.lineTo(w * 0.12, h * 0.5); g.fill(); };
  area('arrow', (w, h) => arrow(w, h, yel));
  for (const i of [1, 2, 3]) area('store' + i, (w, h) => { g.fillStyle = ink; g.fillRect(0, 0, w, h); g.fillStyle = yel; g.fillRect(0, 0, 128, h); text(String(i), 64, h * 0.55, 128, ink); text('STORE', 320, h * 0.56, 108, white, 360); });
  area('exit', (w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); text('EXIT', w / 2, h * 0.56, 116, '#111'); });
  area('low', (w, h) => { g.fillStyle = yel; g.fillRect(0, 0, w, h); text('CROUCH', w / 2, h * 0.34, 62, ink); text('LOW GAP', w / 2, h * 0.76, 46, ink); });
  area('hazard', (w, h) => { g.fillStyle = yel; g.fillRect(0, 0, w, h); g.fillStyle = ink; for (let x = -h; x < w; x += 64) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 32, h); g.lineTo(x + 32 + h, 0); g.lineTo(x + h, 0); g.fill(); } });
  area('firm', (w, h) => text('ORRIN VALE', w / 2, h * 0.55, 112, white));
  area('keep', (w, h) => text('KEEP CLEAR', w / 2, h * 0.55, 108, yel));
  area('plan', (w, h) => {
    g.fillStyle = white; g.fillRect(0, 0, w, h); text('BREAKER 2', w / 2, 30, 38, ink); text('BEHIND ROW D', w / 2, 166, 38, red);
    for (let i = 0; i < 7; i++) { g.fillStyle = i === 3 ? red : ink; g.fillRect(18 + i * 32, 56, 24, 78); text('ABCDEFG'[i], 30 + i * 32, 96, 28, white, 40); }
  });
  const label = (w, h, r) => { g.fillStyle = '#cfcabb'; g.fillRect(4, 4, w - 8, h - 8); g.fillStyle = ink; for (let x = 12; x < w - 14;) { const b = 1 + r() * 4; g.fillRect(x, 12, b, 30); x += b + 1 + r() * 4; } for (let i = 0; i < 3; i++) g.fillRect(12, 52 + i * 11, 40 + r() * 55, 4); };
  area('label', (w, h) => label(w, h, rng(5))); area('label2', (w, h) => { label(w, h, rng(9)); g.fillStyle = red; g.fillRect(w - 38, 50, 26, 34); });
  area('up', (w, h) => { g.fillStyle = '#2b2118'; for (const x of [12, 70]) { g.beginPath(); g.moveTo(x + 23, 14); g.lineTo(x + 46, 48); g.lineTo(x + 30, 48); g.lineTo(x + 30, 100); g.lineTo(x + 16, 100); g.lineTo(x + 16, 48); g.lineTo(x, 48); g.fill(); } g.fillRect(8, 108, 112, 8); });
  for (let i = 0; i < 7; i++) area('abcdefg'[i], (w, h) => { g.fillStyle = i === 3 ? yel : white; g.fillRect(6, 6, w - 12, h - 12); text('ABCDEFG'[i], w / 2, h * 0.55, 112, ink); });
  area('volt', (w, h) => { g.fillStyle = yel; g.beginPath(); g.moveTo(w / 2, 8); g.lineTo(w - 6, h - 12); g.lineTo(6, h - 12); g.fill(); g.fillStyle = ink; g.beginPath(); g.moveTo(70, 40); g.lineTo(46, 80); g.lineTo(62, 80); g.lineTo(54, 108); g.lineTo(84, 68); g.lineTo(66, 68); g.fill(); });
  for (const i of [1, 2, 3]) area('b' + i, (w, h) => { g.fillStyle = white; g.fillRect(0, 0, w, h); text(String(i), w / 2, h * 0.55, 122, ink); });
  area('turn', (w, h) => { g.strokeStyle = white; g.lineWidth = 12; g.beginPath(); g.arc(64, 64, 40, -2.4, 2.2); g.stroke(); g.fillStyle = white; g.beginPath(); g.moveTo(18, 44); g.lineTo(52, 22); g.lineTo(54, 58); g.fill(); });
  area('way', (w, h) => { g.fillStyle = ink; g.fillRect(0, 0, w, h); text('WAY OUT', w / 2, h * 0.56, 104, white); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
