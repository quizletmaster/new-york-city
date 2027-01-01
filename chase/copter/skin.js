// The painted skin: navy and white livery, lettering, badge, door and panel lines, rivets. Drawn on a canvas as seen from each side.
import * as THREE from 'three';
import {outline, lerp} from './kit.js';
import {DOORS} from './shape.js';
const {PI, sin, cos, min, max} = Math;
export const NAVY = '#15295a', WHITE = '#eef1f4', SKY = '#4aa3e0';
// the sheet, in points: left side, right side, then a strip of plain colours and lettering for surfaces seen from above
const W = 2048, H = 1152, S = 182, ZA = -3.5, ZB = 7.75, TOP = 3.2, BAND = 482, LOW = 972, COL = {[NAVY]: 24, [WHITE]: 72, [SKY]: 120};
export function uvSide(p, s) { const x = s < 0 ? (p[2] - ZA) * S : (ZB - p[2]) * S, y = min(BAND - 2, max(1, (TOP - p[1]) * S)) + (s < 0 ? 0 : BAND); return [x / W, 1 - y / H]; }
uvSide.swatch = c => [COL[c] / W, 1 - (LOW + 90) / H];
// the strip for the two halves of the tailplane, seen from above with the nose up
const PX = x => 200 + (x + 1.3) * 260, PZ = z => LOW + 20 + (z - 4.55) * 260;
export const uvPlane = (x, z) => [PX(x) / W, 1 - PZ(z) / H];

// own block lettering with cut corners, drawn with strokes on a grid 4 wide and 6 high
const GLYPH = {P: [[0, 6, 0, 0, 3, 0, 4, 1, 4, 2.6, 3, 3.6, 0, 3.6]], O: [[1, 0, 3, 0, 4, 1, 4, 5, 3, 6, 1, 6, 0, 5, 0, 1, 1, 0, 3, 0]], L: [[0, 0, 0, 6, 4, 6]], I: [[0, 0, 0, 6]], C: [[4, 1.5, 4, 1, 3, 0, 1, 0, 0, 1, 0, 5, 1, 6, 3, 6, 4, 5, 4, 4.5]], E: [[4, 0, 0, 0, 0, 6, 4, 6], [0, 3, 3.3, 3]], S: [[4, 1.4, 4, 1, 3, 0, 1, 0, 0, 1, 0, 2, 1, 3, 3, 3, 4, 4, 4, 5, 3, 6, 1, 6, 0, 5, 0, 4.6]], K: [[0, 0, 0, 6], [4, 0, .6, 3, 4, 6]], Y: [[0, 0, 2, 3, 2, 6], [4, 0, 2, 3]], U: [[0, 0, 0, 5, 1, 6, 3, 6, 4, 5, 4, 0]], N: [[0, 6, 0, 0, 4, 6, 4, 0]], T: [[0, 0, 4, 0], [2, 0, 2, 6]], '0': [[1, 0, 3, 0, 4, 1, 4, 5, 3, 6, 1, 6, 0, 5, 0, 1, 1, 0, 3, 0]], '7': [[0, 0, 4, 0, 4, 1, 1.6, 6]]};
export function letters(c, text, x, y, h, {weight = 1.15, slant = .14, gap = 1.75, mid = true} = {}) {
  const k = h / 6, w = ch => ch === ' ' ? 2 : ch === 'I' ? 0 : 4; let L = -gap; for (const ch of text) L += w(ch) + gap; let at = mid ? -L / 2 : 0; c.save(); c.translate(x, y); c.transform(k, 0, -slant * k, k, 0, 0); c.lineWidth = weight; c.lineJoin = 'miter'; c.miterLimit = 3; c.lineCap = 'square';
  for (const ch of text) { for (const q of GLYPH[ch] || []) { c.beginPath(); for (let i = 0; i < q.length; i += 2) c.lineTo(at + q[i], q[i + 1] - 3); c.stroke(); } at += w(ch) + gap; } c.restore();
}
// the badge of the Sky Unit: a shield with a three-bladed rotor over a skyline
function badge(c, x, y, r) {
  c.save(); c.translate(x, y); c.scale(r, r); const shield = k => { c.beginPath(); c.moveTo(0, -1.05 * k); c.lineTo(.5 * k, -.86 * k); c.lineTo(.86 * k, -.92 * k); c.quadraticCurveTo(.98 * k, .5 * k, 0, 1.12 * k); c.quadraticCurveTo(-.98 * k, .5 * k, -.86 * k, -.92 * k); c.lineTo(-.5 * k, -.86 * k); c.closePath(); };
  c.fillStyle = '#c9ced6'; shield(1); c.fill(); c.fillStyle = NAVY; shield(.9); c.fill(); c.save(); shield(.84); c.clip(); c.fillStyle = SKY; c.fillRect(-1, .2, 2, .14); c.fillStyle = WHITE; for (const [a, w, h] of [[-.7, .2, .3], [-.47, .16, .52], [-.28, .22, .38], [-.03, .14, .68], [.14, .2, .44], [.37, .18, .56], [.58, .2, .32]]) c.fillRect(a, .9 - h, w, h + .2); c.restore();
  c.translate(0, -.28); for (let i = 0; i < 3; i++) { c.rotate(2 * PI / 3); c.fillStyle = WHITE; c.beginPath(); c.moveTo(-.035, 0); c.lineTo(-.07, -.46); c.lineTo(.07, -.46); c.lineTo(.035, 0); c.fill(); } c.fillStyle = SKY; c.beginPath(); c.arc(0, 0, .11, 0, 7); c.fill(); c.restore();
}

export function makeSkin(size = 1, aniso = 8) {
  const mk = () => { const d = document.createElement('canvas'); d.width = W * size; d.height = H * size; const c = d.getContext('2d'); c.scale(size, size); return [d, c]; }, [d, c] = mk(), [e, b] = mk();
  b.fillStyle = '#808080'; b.fillRect(0, 0, W, H); c.fillStyle = NAVY; c.fillRect(0, 0, W, H);
  for (const s of [-1, 1]) {
    const oy = s < 0 ? 0 : BAND, X = z => s < 0 ? (z - ZA) * S : (ZB - z) * S, Y = y => oy + (TOP - y) * S;
    for (const q of [c, b]) { q.save(); q.beginPath(); q.rect(0, oy, W, BAND); q.clip(); }
    const path = (q, P, close) => { q.beginPath(); P.forEach((p, i) => i ? q.lineTo(X(p[0]), Y(p[1])) : q.moveTo(X(p[0]), Y(p[1]))); if (close) q.closePath(); };
    const smooth = P => { const v = new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(p[0], p[1], 0)), false, 'centripetal').getPoints(70); return v.map(p => [p.x, p.y]); };
    // ---- white: a line from the nose that widens under the doors, runs up behind them and takes in the whole engine housing. Two stripes follow it
    const edge = [[-3.7, .965], [-2.9, .83], [-2, .735], [-1.1, .715], [-.2, .76], [.45, .93], [.92, 1.27], [1.2, 1.66], [1.36, 2.02], [1.5, 2.3], [1.62, 2.62]], up = smooth([[-3.7, 1.0], [-2.8, .905], [-1.9, .845], [-1.25, .9], [-.82, 1.12], [-.6, 1.5], [-.56, 1.85], [-.72, 2.1], [-1.02, 2.3], [-1.5, 2.6]]), dn = k => smooth(edge.map((p, i) => { const a = edge[max(0, i - 1)], b = edge[min(edge.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), w = k * min(1, .25 + i * .15); return [p[0] + (b[1] - a[1]) / l * w, p[1] - (b[0] - a[0]) / l * w]; }));
    const band = (a, z, col) => { c.fillStyle = col; path(c, [...a, ...[...z].reverse()], 1); c.fill(); }; band([...up, [-1.5, 3.2], [1.9, 3.2]], dn(0), WHITE); band(dn(.035), dn(.1), SKY); band(dn(.135), dn(.155), WHITE);
    // ---- the fins: white with a navy tip and a sky-blue bar, the number of the machine
    c.fillStyle = WHITE; path(c, [[6.3, 1.93], [7.75, 1.93], [7.75, 3.2], [6.3, 3.2]], 1); c.fill(); c.fillStyle = NAVY; path(c, [[6, 2.93], [7.75, 2.93], [7.75, 3.2], [6, 3.2]], 1); c.fill(); c.fillStyle = SKY; path(c, [[6, 2.865], [7.75, 2.865], [7.75, 2.91], [6, 2.91]], 1); c.fill();
    c.fillStyle = WHITE; path(c, [[6, 1.1], [7.75, 1.1], [7.75, .8], [6, .8]], 1); c.fill(); c.fillStyle = SKY; path(c, [[6, 1.12], [7.75, 1.12], [7.75, 1.15], [6, 1.15]], 1); c.fill(); c.strokeStyle = NAVY; letters(c, '07', X(7.06), Y(2.4), .2 * S, {weight: 1.3, slant: s * -.25});
    // ---- lettering
    c.strokeStyle = NAVY; letters(c, 'POLICE', X(.34), Y(2.37), .215 * S, {weight: 1.35, gap: 2.1}); c.strokeStyle = WHITE; letters(c, 'SKY UNIT', X(2.95), Y(1.47), .235 * S, {weight: 1.25, gap: 2.1}); badge(c, X(s < 0 ? 0 : -.34), Y(s < 0 ? 1.22 : 1.24), .215 * S);
    // ---- doors, hatches, covers, seams: a dark gap in the paint and a groove in the surface
    const line = (P, close, w = 1.6, dark = .62) => { for (const [q, col, lw] of [[c, `rgba(8,10,16,${dark})`, w], [b, '#2c2c2c', w * 1.5]]) { q.strokeStyle = col; q.lineWidth = lw; q.lineJoin = 'round'; path(q, P, close); q.stroke(); } };
    const rivets = (P, step = .055, r = 1) => { for (let i = 1; i < P.length; i++) { const [a, z] = [P[i - 1], P[i]], l = Math.hypot(a[0] - z[0], a[1] - z[1]), n = max(1, Math.round(l / step)); for (let k = 0; k < n; k++) { const x = X(lerp(a[0], z[0], k / n)), y = Y(lerp(a[1], z[1], k / n)); b.fillStyle = '#b4b4b4'; b.beginPath(); b.arc(x, y, r * 1.25, 0, 7); b.fill(); c.fillStyle = 'rgba(8,10,16,.2)'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } } };
    for (const k of ['front', 'rear']) line(outline(DOORS[k], 10), 1, 2.1, .78); line(outline(DOORS.hold, 6), 1); rivets(outline(DOORS.hold.map(([z, y, r]) => [z + (z > 0 ? -.035 : .035), y + (y > 1.2 ? -.035 : .035), r]), 3), .09);
    line([[-2.75, .76], [-2, .745], [-.8, .74], [.1, .765], [.75, .85], [1.1, 1.0]]); line([[-.56, 1.66], [.2, 1.655], [.75, 1.63], [1.12, 1.58]], 0, 1.6); line([[-.58, 2.04], [0, 2.02], [.6, 1.93], [1.1, 1.84]], 0, 1.4, .5); // lower covers, shoulder
    for (const o of [[[.76, 1.56, .03], [1.06, 1.52, .03], [1.0, 1.02, .03], [.78, .92, .03]], [[.06, 1.86, .02], [.26, 1.84, .02], [.26, 1.73, .02], [.06, 1.74, .02]]]) { line(outline(o, 4), 1, 1.3, .5); rivets(outline(o, 1), .09, .9); }
    line([[1.2, 1.95], [1.14, 1.5], [1.12, .7]], 0, 2, .7); rivets([[1.07, 1.8], [1.05, 1.0]], .05); line([[1.3, 2], [1.3, .8]], 0, 1.8, .6); // where cabin, rear body and boom are joined
    for (const z of [1.72, 2.45, 3.3, 4.15, 4.58, 5.1, 5.9]) { line([[z, 1.9], [z, .9]], 0, 1.2, .38); rivets([[z - .035, 1.85], [z - .035, .95]], .045, .9); rivets([[z + .035, 1.85], [z + .035, .95]], .045, .9); } rivets([[1.4, 1.62], [6.3, 1.72]], .045, .9); rivets([[1.4, 1.2], [6.2, 1.62]], .045, .9);
    // engine housing: covers with latches, screws along the foot
    for (const P of [[[-.42, 2.7], [-.42, 2.15]], [[1.0, 2.7], [1.0, 1.95]]]) { line(P); rivets(P.map(p => [p[0] + .03, p[1]]), .06); } line([[-.42, 2.235], [1.0, 2.09]], 0, 1.3, .5); rivets([[-.5, 2.19], [1.05, 2.03]], .08); for (const z of [-.2, .2, .6]) { c.fillStyle = '#9aa2ac'; c.fillRect(X(z) - 5, Y(2.215 - z * .09) - 2.5, 10, 5); b.fillStyle = '#d0d0d0'; b.fillRect(X(z) - 5, Y(2.215 - z * .09) - 2.5, 10, 5); }
    // fins: pressed ribs across the rear part of the skin
    for (let y = 1.98; y < 3.1; y += .052) { const z0 = 6.465 + (y - 1.92) * .724 + lerp(.24, .11, (y - 1.92) / 1.2), z1 = 7.06 + (y - 1.92) * .49; b.strokeStyle = '#5a5a5a'; b.lineWidth = 2.2; path(b, [[z0, y], [z1, y + .012]]); b.stroke(); c.strokeStyle = 'rgba(8,10,16,.16)'; c.lineWidth = 1.2; path(c, [[z0, y], [z1, y + .012]]); c.stroke(); }
    for (let y = 1.44; y > .93; y -= .052) { const z0 = 6.3 + (1.49 - y) * .52 + .2, z1 = 6.93 + (1.49 - y) * .05; b.strokeStyle = '#5a5a5a'; b.lineWidth = 2.2; path(b, [[z0, y], [z1, y]]); b.stroke(); c.strokeStyle = 'rgba(8,10,16,.16)'; c.lineWidth = 1.2; path(c, [[z0, y], [z1, y]]); c.stroke(); }
    // ---- small notices, and a warning before the tail rotor
    const say = (t, z, y, col, px = 7) => { c.fillStyle = col; c.font = `bold ${px}px Arial, Helvetica, sans-serif`; c.textAlign = 'center'; c.fillText(t, X(z), Y(y)); }; say('NO STEP', .2, 2.13, '#7a8494', 6); say('RESCUE  PULL', -1.75, .86, '#c8281e', 6); say('OPEN', -.58 - .3, 1.24, '#dfe5ee', 5); if (s < 0) say('JET A-1', .52, 1.39, NAVY, 6); say('VENT', .9, 1.34, '#8a93a3', 5); say('BAGGAGE 100 KG MAX', .2, .87, '#8a93a3', 5);
    { const x = X(5.55), y = Y(1.64), t = -s; c.fillStyle = '#d23a2c'; c.beginPath(); for (const [a, e] of [[-44, -7], [26, -7], [26, -12], [44, 0], [26, 12], [26, 7], [-44, 7]]) c.lineTo(x + a * t, y + e); c.closePath(); c.fill(); c.fillStyle = '#fff'; c.font = 'bold 12px Arial, Helvetica, sans-serif'; c.textAlign = 'center'; c.fillText('DANGER', x - 7 * t, y + 4.5); }
    // ---- wear: soot behind the exhaust, a little dust below, faint streaks
    let g; for (const [z, y, l, h, a] of [[3.0, 1.9, 1.35, .2, .3], [2.3, 1.93, .6, .16, .25]]) { c.save(); c.translate(X(z), Y(y)); c.scale(l * S, h * S); g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(12,11,10,${a})`); g.addColorStop(.5, `rgba(12,11,10,${a * .45})`); g.addColorStop(1, 'rgba(12,11,10,0)'); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); } g = c.createLinearGradient(0, Y(.8), 0, Y(.56)); g.addColorStop(0, 'rgba(70,62,50,0)'); g.addColorStop(1, 'rgba(70,62,50,.25)'); c.fillStyle = g; c.fillRect(0, Y(.8), W, .3 * S);
    let r = 7 + s; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 12; i++) rnd(); for (let i = 0; i < 90; i++) { const x = rnd() * W, y = oy + rnd() * BAND, l = 12 + rnd() * 50; c.fillStyle = `rgba(${rnd() < .5 ? '255,255,255' : '0,0,0'},${.012 + rnd() * .02})`; c.fillRect(x, y, l, 1 + rnd() * 2); }
    c.restore(); b.restore();
  }
  // ---- plain colours, and the tailplane from above: white with navy ends, letters readable from behind
  c.fillStyle = NAVY; c.fillRect(0, LOW - 6, W, H); for (const [col, x] of Object.entries(COL)) { c.fillStyle = col; c.fillRect(x - 24, LOW, 48, H - LOW); }
  c.fillStyle = WHITE; c.fillRect(160, LOW, 760, H - LOW); for (const k of [-1, 1]) { c.fillStyle = NAVY; c.fillRect(k > 0 ? PX(1.03) : 160, LOW, k > 0 ? 100 : PX(-1.03) - 160, H); c.fillStyle = SKY; c.fillRect(PX(k * 1) - 4, LOW, 8, H); }
  c.strokeStyle = NAVY; letters(c, 'SU', PX(-.58), PZ(4.84), 56, {weight: 1.3, slant: 0}); letters(c, '07', PX(.58), PZ(4.84), 56, {weight: 1.3, slant: 0});
  for (const q of [c, b]) { q.strokeStyle = q === c ? 'rgba(8,10,16,.4)' : '#444'; q.lineWidth = 1.5; q.beginPath(); q.moveTo(PX(-1.3), PZ(4.99)); q.lineTo(PX(1.3), PZ(4.99)); q.stroke(); }
  const map = new THREE.CanvasTexture(d), bump = new THREE.CanvasTexture(e); map.colorSpace = THREE.SRGBColorSpace; for (const t of [map, bump]) { t.anisotropy = aniso; t.generateMipmaps = true; } return {map, bump};
}
