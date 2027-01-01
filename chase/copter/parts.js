// Every part of the helicopter. Kits: body (paint with the livery), fine (everything else that does not move), glass,
// head (the turning rotor head), blades, tail (the turning tail rotor), light (the searchlight on its gimbal).
import {Kit, outline, outside, lerp, ss, clamp, vec} from './kit.js';
import {hull, hullAt, onHull, outHull, cowl, cowlAt, onCowl, WIN, Z0, Z1, CZ0, CZ1, HUB, TAIL, ROTOR, STAB} from './shape.js';
import {uvSide, NAVY, WHITE} from './skin.js';
const {PI, sin, cos, abs, max, min, hypot, atan2, sqrt} = Math;

// materials: colour, roughness, metalness
const RUBBER = ['#141517', .82, 0], BLACK = ['#1a1c20', .5, 0], GREY = ['#4b5058', .55, .1], STEEL = ['#b4b9c0', .32, 1], DARK = ['#3a3d42', .42, .9], ALU = ['#8f959c', .45, .85], TITAN = ['#7c746b', .38, .95], SEAT = ['#23262c', .9, 0], LINER = ['#54585f', .85, 0], PANEL = ['#17191c', .7, 0];
const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => lerp(a, b, i / n));
const swatch = c => () => uvSide.swatch(c);

// q: how fine the large shapes are; small: the same for everything small. Extras like screws and switches come with q above .8
export function build(q = 1, small = q) {
  const K = {}; for (const k of ['body', 'fine', 'glass', 'head', 'blades', 'tail', 'light']) K[k] = new Kit(k === 'body' || k === 'glass' ? q : small);
  K.glass.paint('#0d1a22', .04, 0);
  fuselage(K, q); deck(K, q); inside(K, q); skids(K, q); empennage(K, q); kitOut(K, q); head(K.head, q); blades(K.blades, q); tailRotor(K.tail, q); searchlight(K.light, q); return K;
}

// ---------------------------------------------------------------- fuselage and its windows, one skin from nose to tail
// a dark opening with a rim on the side of the hull, and slats in it if wanted: [front, back, bottom, top]
function opening(K, s, [z0, z1, y0, y1], slats = 0) {
  const F = K.fine, at = (z, y, d = 0) => { const a = outHull(z, y, s); return vec.add(a.p, a.n, d); }, n = 5, m = 3, id = []; F.paint('#07080a', .9, 0); for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const e = (i === 0 || i === n) && (j === 0 || j === m) ? .009 : 0, a = outHull(lerp(z0, z1, i / n) + (i ? -e : e), lerp(y0, y1, j / m) + (j ? -e : e), s); id.push(F.v(vec.add(a.p, a.n, .0025), a.n)); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, q = [id[a], id[a + m + 1], id[a + m + 2], id[a + 1]]; s < 0 ? F.quad(...q) : F.quad(...q.reverse()); }
  const r = .018, rim = [[z0 + r, y0], [(z0 + z1) / 2, y0], [z1 - r, y0], [z1, y0 + r], [z1, y1 - r], [z1 - r, y1], [(z0 + z1) / 2, y1], [z0 + r, y1], [z0, y1 - r], [z0, y0 + r]]; F.paint(...DARK).tube(rim.map(p => at(p[0], p[1], .002)).concat([at(z0 + r, y0, .002)]), .0055, {m: 6, n: 30});
  for (let i = 0; i < slats; i++) { const z = lerp(z0, z1, (i + .5) / slats); F.paint('#dfe3e8', .4, 0).tube([at(z, y0 + .01, .004), at(z, (y0 + y1) / 2, .007), at(z, y1 - .01, .004)], .0125, {m: 7, n: 3, caps: false}); }
}
function fuselage(K, q) {
  const n1 = Math.round(13 * q), us = [...range(0, 1, n1).map(t => Z0 + .5 * t * t + 1e-5), ...range(Z0 + .5, .3, Math.round(42 * q)).slice(1), ...range(.3, 1.7, Math.round(15 * q)).slice(1), ...range(1.7, Z1 - .02, Math.round(13 * q)).slice(1)], half = Math.round(38 * q);
  const side = k => { const f = outside(outline(WIN[k], q > .8 ? 9 : 5)); return p => f(p[2], p[1]); }, sh = side('shield');
  const pane = (f, w = .02) => ({f, skins: [{to: 0, kit: K.glass, off: -.003}, {to: w * .5, kit: K.fine, off: .0035, paint: RUBBER}, {to: w, kit: K.fine, off: .001, paint: RUBBER}]});
  const roof = outside(outline([[-2, .25, .13], [-1.47, .21, .1], [-1.42, .6, .17], [-1.86, .67, .15]], 6));
  const cuts = [pane(p => max(sh(p), .032 - abs(p[0])), .024), pane(side('chin')), pane(side('upper')), pane(side('lower')), pane(side('narrow')), pane(p => p[1] < 1.9 ? 1 : roof(p[2], abs(p[0])))];
  for (const s of [1, -1]) K.body.skin(hull, us, s > 0 ? range(0, PI, half) : range(-PI, 0, half), {round: true, cuts, uv: p => uvSide(p, s)});
  const F = K.fine;
  opening(K, 1, [.04, .5, 1.34, 1.55], 5); for (const k of [1, -1]) { opening(K, k, [.36, .6, 1.69, 1.755]); opening(K, k, [.79, .9, k < 0 ? 1.37 : 1.44, k < 0 ? 1.47 : 1.53]); }
  // screws around the windscreen
  if (q > .8) { const O = outline(WIN.shield, 4).filter(p => p[0] > -2.95); F.both(s => { F.paint(...STEEL); let d = 0; for (let i = 1; i < O.length; i++) { const a = O[i - 1], b = O[i], l = hypot(a[0] - b[0], a[1] - b[1]); for (; d < l; d += .085) { const t = d / l, m = [lerp(a[0], b[0], t), lerp(a[1], b[1], t)], c = [-2.45, 1.62], e = vec.unit([m[0] - c[0], m[1] - c[1], 0]), h = outHull(m[0] + e[0] * .013, m[1] + e[1] * .013, s); if (abs(h.p[0]) > .1) F.bolt(vec.add(h.p, h.n, .003), h.n, .006, .003); } d -= l; } }); }

  // door furniture: handles, hinges, a grab handle, latches of the lower covers
  const on = (z, y, s, f, lift = 0) => { const a = outHull(z, y, s); F.face(vec.add(a.p, a.n, lift), a.n); f(a); F.pop(); };
  F.both(s => {
    for (const [z, y] of [[-1.53, 1.275], [-.72, 1.27]]) { const a = outHull(z, y, s); F.paint(...BLACK).push(...vec.add(a.p, a.n, .005), 0, s * atan2(-a.n[2], abs(a.n[0]))).box(0, 0, 0, .012, .05, .15, .005); F.paint(...STEEL).box(s * .016, 0, .01, .012, .022, .115, .005).pop(); }
    for (const [z, y] of [[-2.475, 1.02], [-2.16, 1.83], [-.66, 1.72], [-.755, 1.02]]) { const a = outHull(z, y, s); F.paint(...ALU).push(...a.p, 0, s * atan2(-a.n[2], abs(a.n[0]))).box(s * .006, 0, 0, .024, .075, .04, .007).pop(); }
    for (let i = 0; i < 9; i++) { const z = lerp(-2.2, .7, i / 8), a = outHull(z, .755 + .04 * ss(.1, .8, z), s); F.paint(...BLACK).push(...vec.add(a.p, a.n, .004), 0, s * atan2(-a.n[2], abs(a.n[0])), s * -.5).box(0, 0, 0, .014, .075, .018, .004).pop(); }
    for (const [z, y] of [[-.4, 1.66], [.02, 1.655], [.62, 1.63]]) { const a = outHull(z, y, s); F.paint(...BLACK).push(...vec.add(a.p, a.n, .004), 0, 0, s * .5).box(0, 0, 0, .012, .085, .022, .004).pop(); }
    const g = [1.45, 1.49, 1.72, 1.76].map((y, i) => { const a = outHull(-1.2 + .1 * (y - 1.45) / .31, y, s); return vec.add(a.p, a.n, i % 3 ? .045 : -.004); }); F.paint(...BLACK).tube(g, .009, {m: 7, n: 14});
  });
  // fuel cap and power socket on the left, oil sight glass on the right
  { const a = outHull(.52, 1.5, -1); F.paint(...ALU).face(a.p, a.n).lathe([[.062, 0], [.062, .008, 1], [.05, .01], [.046, .006, 1], [0, .008]], 22); F.paint(...DARK).box(0, .012, 0, .07, .01, .014, .003).pop(); }
}
// give everything a kit received since `from` one colour of the livery
function flat(kit, from, c) { const t = uvSide.swatch(c); for (let i = from; i < kit.n; i++) { kit.T[i * 2] = t[0]; kit.T[i * 2 + 1] = t[1]; } }

// ---------------------------------------------------------------- engine housing, intakes, exhaust, mast
function deck(K, q) {
  const F = K.fine, us = [...range(0, 1, Math.round(11 * q)).map(t => CZ0 + .42 * t * t + 1e-5), ...range(-.5, 1.08, Math.round(11 * q)).slice(1), ...range(1.08, 1.5, Math.round(14 * q)).slice(1), ...range(1.5, 1.75, Math.round(5 * q)).slice(1), ...range(1.75, CZ1, Math.round(5 * q)).slice(1)], half = Math.round(26 * q);
  const P = outline([[.1, 2.27, .04], [.35, 2.25, .05], [.33, 2.48, .06], [.13, 2.51, .05]], 5), fr = outside(P), mouth = p => p[2] > -.35 ? 1 : fr(abs(p[0]), p[1]);
  const cuts = [{f: mouth, skins: [{to: 0, kit: F, off: -.05, paint: ['#08090a', .9, 0]}, {to: .012, kit: F, off: .003, paint: RUBBER}]}];
  for (const s of [1, -1]) K.body.skin(cowl, us, s > 0 ? range(0, PI * .66, half) : range(-PI * .66, 0, half), {round: true, cuts, uv: p => uvSide(p, s)});
  // mesh of the intakes
  const at = (x, y) => { let lo = CZ0, hi = -.3; for (let k = 0; k < 20; k++) { const m = (lo + hi) / 2; let a0 = 0, a1 = PI * .6; for (let j = 0; j < 16; j++) { const a = (a0 + a1) / 2; if (cowl(m, a)[1] > y) a0 = a; else a1 = a; } if (cowl(m, a0)[0] > x) hi = m; else lo = m; } return lo; };
  F.both(s => { F.paint('#33373d', .5, .8); for (let i = 1; i < 7; i++) { const y = lerp(2.27, 2.5, i / 7); F.tube(range(.11, .335, 4).map(x => [s * x, y, at(x, y) + .012]), .004, {m: 5, n: 5, caps: false}); } for (let i = 1; i < 7; i++) { const x = lerp(.11, .335, i / 7); F.tube(range(2.27, 2.49, 3).map(y => [s * x, y, at(x, y) + .014]), .0035, {m: 5, n: 4, caps: false}); } });

  // exhaust: a steel pipe that leaves the rear of the housing, flares and ends in a slanted cut; browned by heat, hollow
  const pipe = (r0, off, flip) => { const m = F.seg(30, 12), n = F.seg(12, 7), rows = []; for (let i = 0; i <= n; i++) { const t = i / n, r = lerp(.15, .183, ss(.12, .5, t)) + .008 * ss(.9, 1, t) + off, row = []; for (let j = 0; j <= m; j++) { const a = j / m * 2 * PI, x = cos(a) * r, y = sin(a) * r, L = 1.28 + t * (.8 + .09 * sin(a)), c = .22 * ss(.1, .9, t), N = [cos(a), sin(a) * cos(c), -sin(a) * sin(c)]; row.push(F.v([x, 2.045 + .17 * ss(0, 1, t) * 1.1 + y * cos(c), L - y * sin(c) * .5], flip ? N.map(k => -k) : N)); } rows.push(row); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) flip ? F.quad(rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]) : F.quad(rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]); return rows[n]; };
  F.paint('#857a72', .36, .95); const e1 = pipe(0, 0, false); F.paint('#0c0a09', .95, .1); const e2 = pipe(0, -.009, true); F.paint('#94897f', .32, .95); { const p = i => F.P.slice(i * 3, i * 3 + 3), A = e1.map(i => F.v(p(i), [0, .25, 1])), B = e2.map(i => F.v(p(i), [0, .25, 1])); for (let j = 0; j + 1 < A.length; j++) F.quad(A[j], A[j + 1], B[j + 1], B[j]); }
  F.paint('#14110f', .9, .2).face([0, 2.1, 1.5], [0, .15, 1]).lathe([[0, 0], [.16, 0]], 20).pop(); F.paint(...STEEL).push(0, 2.06, 1.53, PI / 2 - .12).lathe([[.164, -.012], [.17, -.01], [.17, .01], [.164, .012]], 30).pop();

  // mast: dark well in the roof, gearbox top, fixed swashplate on three jacks, rubber bellows
  const t = cowlAt(0).top; F.paint('#0c0d0f', .9, 0).push(0, t + .002, 0).lathe([[0, .001], [.25, .001], [.262, .006], [.27, .0]].reverse(), 30).pop();
  F.paint(...DARK).push(0, t - .01, 0).lathe([[.17, 0], [.165, .035], [.12, .05], [.115, .07]], 26).pop(); F.paint(...ALU).push(0, t + .075, 0).lathe([[.1, 0], [.19, 0], [.2, .01], [.2, .028], [.19, .038], [.1, .038]], 30).pop();
  for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3 + .5, x = sin(a) * .2, z = cos(a) * .2; F.paint(...STEEL).rod([x, t - .02, z], [x * .97, t + .09, z * .97], .016, .012, 8); F.paint(...DARK).ball(x * .97, t + .092, z * .97, .02, 8); }
  F.paint(...STEEL).tube([[.2, t + .01, .12], [.22, t + .05, .1], [.2, t + .09, .06]], .012, {m: 6, n: 6});
  // hatch on top, lifting eyes, oil cooler outlet behind the mast
  F.paint('#15171a', .8, .2).push(0, t + .001, .74, 0).box(0, .002, 0, .5, .006, .46, .003); F.paint(...DARK); for (let i = 0; i < 9; i++) F.box(0, .008, -.2 + i * .05, .46, .01, .008, .002); F.pop();
}

// ---------------------------------------------------------------- inside: floor, seats, instruments, two crew
function cabin(K, q) {
  const F = K.fine, Y = .8, half = z => max(.05, onHull(z, Y, 1)[0] - .03), zs = range(-2.95, -.35, 14); F.paint(...PANEL);
  for (let i = 0; i < 14; i++) { const a = half(zs[i]), b = half(zs[i + 1]), n = [0, 1, 0], v = [[-a, Y, zs[i]], [a, Y, zs[i]], [b, Y, zs[i + 1]], [-b, Y, zs[i + 1]]].map(p => F.v(p, n)); F.quad(v[3], v[2], v[1], v[0]); }
  F.paint(...LINER); { const z = -.35, c = F.v([0, 1.45, z], [0, 0, -1]), r = range(-PI, PI, 32).map(a => { const p = hull(z, a); return F.v([p[0] * .97, 1.4 + (p[1] - 1.4) * .96, z], [0, 0, -1]); }); for (let i = 0; i < 32; i++) F.tri(c, r[i], r[i + 1]); }
  const seat = (x, z, w = .46) => { F.push(x, Y, z).paint(...DARK); F.both(s => F.tube([[s * .16, .02, .2], [s * .16, .02, -.22]], .016, {m: 6, n: 2})); F.box(0, .14, 0, w * .8, .2, .4, .03); F.paint(...SEAT).box(0, .28, -.02, w, .11, .48, .045); F.push(0, .32, .22, .16).box(0, .32, 0, w, .64, .1, .045).box(0, .75, .01, w * .55, .18, .09, .04); F.paint('#8a2d25', .8, 0).both(s => F.box(s * .1, .34, -.056, .045, .54, .008, .003)); F.pop().pop(); };
  seat(.4, -1.52); seat(-.4, -1.52); for (const x of [-.57, -.19, .19, .57]) seat(x, -.66, .36);
  // instrument panel, glare shield, centre pedestal, screens that glow
  F.paint(...BLACK).push(0, 1.12, -2.5, .22).box(0, 0, 0, .8, .42, .17, .05).pop(); F.paint(...SEAT).push(0, 1.345, -2.47, .1).box(0, 0, 0, .9, .035, .34, .016).pop(); F.paint(...BLACK).push(0, .93, -2.05).box(0, 0, 0, .2, .26, .78, .03).pop();
  for (const [x, w, c] of [[.25, .27, '#2f79b8'], [-.05, .27, '#3c8f5a'], [-.29, .15, '#6c7a86']]) { F.push(x, 1.14, -2.415, .22); F.paint('#0c0e11', .3, 0).box(0, 0, .004, w, .22, .02, .008); F.paint(c, .3, 0, 1.3).box(0, 0, .013, w - .05, .165, .008, .002); F.paint('#e8f4ff', .4, 0, 1.5); if (q > .8) { for (let i = 0; i < 4; i++) F.box(-w * .25 + i * w * .16, -.05 + i % 2 * .05, .0185, .03, .006, .002, .0005); F.box(0, 0, .0185, w * .5, .004, .002, .0005); } F.pop(); }
  if (q > .8) for (let i = 0; i < 24; i++) F.paint(i % 7 === 0 ? '#c8402c' : '#9ba3ad', .5, .2).box(-.06 + i % 4 * .04, 1.066, -1.75 - (i >> 2) * .09, .018, .014, .03, .004);
  // sticks and pedals
  F.both(s => { const x = s * .4; F.paint(...BLACK).tube([[x, Y, -1.98], [x, Y + .2, -1.98], [x, Y + .38, -1.86]], .014, {m: 7, n: 8}).ball(x, Y + .42, -1.84, [.024, .05, .026], 10); F.tube([[x - .28, Y + .02, -1.35], [x - .28, Y + .2, -1.72]], .014, {m: 7, n: 3}); F.box(x - .28, Y + .22, -1.76, .035, .035, .12, .012, {rx: .45}); for (const k of [-.09, .09]) F.box(x + k, Y + .14, -2.5, .09, .14, .02, .008, {rx: -.5}); });
  // crew: navy suits, white helmets with dark visors
  F.both(s => { F.push(s * .4, Y, -1.5); F.paint('#1b2747', .9, 0); F.ball(0, .62, .04, [.19, .29, .13], 16); F.ball(0, .8, .05, [.215, .12, .115], 16); F.ball(0, .38, 0, [.18, .12, .17], 14);
    F.both(k => { F.tube([[k * .09, .38, -.02], [k * .11, .42, -.3], [k * .11, .4, -.46]], t => lerp(.085, .065, t), {m: 10, n: 8, dome: 1}).tube([[k * .11, .4, -.44], [k * .1, .16, -.62], [k * .09, .07, -.8]], t => lerp(.062, .045, t), {m: 9, n: 7, dome: 1}).tube([[k * .2, .82, .05], [k * .27, .6, -.02], [k * .22 + (k < 0 ? -.03 : 0), .48, k < 0 ? -.2 : -.1]], t => lerp(.062, .05, t), {m: 9, n: 8, dome: 1}).tube([[k * .25, .48, -.12], [k > 0 ? .1 : -.27, .45, -.28], [k > 0 ? .01 : -.28, .43, k > 0 ? -.33 : -.3]], t => lerp(.048, .036, t), {m: 8, n: 8, dome: 1}); });
    F.paint('#15171b', .7, 0).ball(0, .44, -.34, .042, 10).ball(-.28, .42, -.32, .042, 10).box(0, .58, -.095, .2, .24, .06, .025);
    F.paint('#c99878', .7, 0).ball(0, 1.02, 0, [.088, .11, .1], 12).tube([[0, .84, .05], [0, .98, .03]], .058, {m: 10, n: 2}); F.paint('#e9ecef', .28, 0).ball(0, 1.085, .035, [.138, .135, .158], 22, {a: -.55}); F.both(k => F.ball(k * .125, 1.03, .03, [.032, .058, .055], 12)); F.paint('#0b0d12', .06, .7).ball(0, 1.085, .035, [.1445, .1415, .1645], 26, {a: -.62, b: .2, from: PI - 1.32, to: PI + 1.32}); F.paint(...BLACK).tube([[.13, 1, 0], [.1, .95, -.1], [.02, .94, -.125]], .007, {m: 5, n: 8}); F.pop(); });
}
// people and seats behind dark glass need fewer pieces
function inside(K, q) { const was = K.fine.q; K.fine.q = was * .75; cabin(K, q); K.fine.q = was; }

// ---------------------------------------------------------------- skids
function skids(K, q) {
  const F = K.fine, X = 1.1, legs = [-.74, .66];
  for (const z of legs) { const y = hullAt(z).low + .03, arch = [[-X, .07, z], [-X + .02, .2, z], [-1.045, .36, z], [-.955, .5, z], [-.81, lerp(.5, y, .78), z], [-.6, y - .012, z], [-.3, y, z], [0, y, z]]; F.paint(...BLACK).tube([...arch, ...arch.slice(0, -1).reverse().map(p => [-p[0], p[1], p[2]])], .037, {m: 14, n: 56, caps: false});
    F.both(s => { F.paint(...ALU).box(s * .42, y - .01, z, .07, .1, .15, .012); for (const k of [-.055, .055]) F.paint(...STEEL).bolt([s * .42 + s * .036, y - .02, z + k], [s, 0, 0], .011); }); }
  F.both(s => {
    const x = s * X; F.paint(...BLACK).tube([[x, .315, -2.08], [x, .255, -1.98], [x, .135, -1.76], [x, .062, -1.54], [x, .042, -1.36], [x, .04, -.95], [x, .04, 0], [x, .04, .83]], .036, {m: 16, n: 48, dome: 1});
    // cast feet of the legs, steel shoes below, spring blade at the heel
    for (const z of legs) { F.paint(...BLACK).push(x, .04, z, PI / 2).lathe([[.038, -.125], [.045, -.115], [.045, .115], [.038, .125]], 16).pop(); F.push(x - s * .004, .06, z, 0, 0, s * .1).push(0, 0, 0, 0, 0, 0, [.8, 1, 1.35]).lathe([[.07, 0], [.058, .03], [.048, .075], [.041, .14], [.038, .2]], 16).pop().pop(); for (const k of [-.09, .09]) F.paint(...STEEL).bolt([x + s * .044, .04, z + k], [s, 0, 0], .01); }
    for (const [a, b] of [[-1.3, -.9], [-.5, .5]]) F.paint(...STEEL).box(x, .008, (a + b) / 2, .045, .014, b - a, .005); F.paint(...DARK).push(x, .038, .99, -.03).box(0, 0, 0, .05, .01, .46, .004).pop();
    // the long step: flat bar with a rough tread, clamped to both legs; a plate with two holes joins it to the front of the skid
    F.paint(...BLACK).box(x + s * .012, .365, -.73, .085, .034, 2.94, .012); F.paint('#2b2d30', .95, 0).box(x + s * .012, .385, -.69, .075, .008, 2.82, .002);
    for (const z of legs) { F.paint(...BLACK).push(x - s * .03, .36, z).lathe([[.04, -.05], [.053, -.045], [.053, .045], [.04, .05]], 14).pop(); }
    F.paint(...BLACK).push(x, 0, 0, 0, -PI / 2).plate([[-2.21, .378], [-1.8, .378], [-1.84, .345], [-1.91, .245], [-2.03, .2], [-2.1, .27]], .022, .004, [outline([[-2.1, .345, .02], [-2.03, .345, .02], [-2.04, .29, .02]], 3), outline([[-1.98, .345, .02], [-1.91, .345, .02], [-1.95, .275, .02]], 3)]).pop();
  });
}

// ---------------------------------------------------------------- tail: stabiliser, fins, gearbox, covers, guard
function empennage(K, q) {
  const B = K.body, F = K.fine, L = [0, 0, 1], U = [0, -1, 0]; let at = B.n; const {y: h, z: sz, half: sh} = STAB;
  B.both(s => B.wing([{p: [s * .08, h, sz], c: .49, t: .14}, {p: [s * (sh - .05), h, sz], c: .49, t: .14}, {p: [s * (sh - .012), h, sz + .01], c: .47, t: .12}, {p: [s * sh, h, sz + .03], c: .43, t: .07}], L, U, {m: 18, camber: .018})); flat(B, at, WHITE);
  // the boom carries the tailplane in a collar
  F.both(s => { const c = hullAt(4.85); F.paint(...BLACK).push(s * (c.w - .012), h, 4.845, 0, 0, s * -PI / 2).push(0, 0, 0, 0, 0, 0, [.42, 1, 1]).lathe([[.285, 0], [.28, .012], [.262, .016]], 24).pop().pop(); });
  const fin = S => { const i = B.n; B.wing(S, L, [1, 0, 0], {m: 18}); for (let k = i; k < B.n; k++) { const p = [B.P[k * 3], B.P[k * 3 + 1], B.P[k * 3 + 2]], t = uvSide(p, B.N[k * 3] >= 0 ? 1 : -1); B.T[k * 2] = t[0]; B.T[k * 2 + 1] = t[1]; } };
  fin([{p: [0, 1.69, 6.3], c: .73, t: .11}, {p: [0, 1.92, 6.465], c: .62, t: .115}, {p: [0, 3.08, 7.305], c: .345, t: .125}, {p: [0, 3.125, 7.345], c: .32, t: .11}, {p: [0, 3.14, 7.385], c: .25, t: .06}]);
  fin([{p: [0, 1.66, 6.215], c: .73, t: .11}, {p: [0, 1.49, 6.3], c: .64, t: .115}, {p: [0, .95, 6.58], c: .385, t: .12}, {p: [0, .9, 6.62], c: .345, t: .1}, {p: [0, .88, 6.67], c: .28, t: .06}]);
  // gearbox on the right of the boom with the shaft of the tail rotor, and its fairing on top
  F.paint(...GREY).push(.08, TAIL.y, TAIL.z, 0, 0, -PI / 2).lathe([[.1, -.08], [.118, -.02], [.112, .05], [.085, .09], [.06, .105], [.055, .17]], 24).pop(); F.paint(...STEEL).push(.1, TAIL.y, TAIL.z, 0, 0, -PI / 2).lathe([[.028, .1], [.028, .3]], 12).pop(); F.paint(...STEEL).tube([[.2, TAIL.y - .1, TAIL.z - .05], [.3, TAIL.y - .04, TAIL.z]], .01, {m: 6, n: 2});
  // covers of the drive shaft along the top of the boom: a wide box over the cooler, a low one behind it, the fairing of the gearbox
  const lid = (z0, z1, w, hi, n, soft = .03) => { const e = z => ss(z0, z0 + soft, z) * (1 - ss(z1 - soft, z1, z)); for (const s of [1, -1]) B.skin((z, a) => { const c = hullAt(z), k = e(z), W = w * (.15 + .85 * k), S = sin(a), Cc = cos(a), r = pow(pow(abs(S), n) + pow(abs(Cc), n), -1 / n); return [W * S * r, c.top - .1 + (.095 + hi * k) * Cc * r, z]; }, [z0, z0 + soft * .5, z0 + soft, ...range(z0 + soft, z1 - soft, Math.max(1, Math.round((z1 - z0) * 2 * q))).slice(1), z1 - soft * .5, z1], s > 0 ? range(0, PI / 2, Math.round(9 * q) + 1) : range(-PI / 2, 0, Math.round(9 * q) + 1), {round: true, uv: p => uvSide(p, s)}); };
  const pow = Math.pow; lid(2.2, 3.92, .155, .115, 4); lid(3.9, 5.95, .085, .062, 3.4); lid(5.84, 6.72, .1, .145, 2.6, .1);
  F.paint(...ALU); for (const z of [2.4, 3.05, 3.7]) { const c = hullAt(z); F.both(s => F.box(s * .156, c.top + .0, z, .01, .035, .06, .003)); } for (const z of [4.4, 5.1, 5.7]) { const c = hullAt(z); F.both(s => F.box(s * .085, c.top - .02, z, .01, .03, .05, .003)); }
  // tail guard: one thin curved rod from the boom under the lower fin
  F.paint(...BLACK).tube([[0, 1.43, 5.3], [0, 1.27, 5.36], [0, 1.08, 5.52], [0, .9, 5.8], [0, .82, 6.12], [0, .835, 6.45], [0, .87, 6.72], [0, .8, 7.02], [0, .73, 7.26]], .0125, {m: 8, n: 40, dome: 1}); F.box(0, .87, 6.73, .04, .05, .07, .01);
  // handles to push it on the ground, left and right
  F.both(s => { const P = [[1.62, 1.53], [1.68, 1.56], [1.95, 1.545], [2.01, 1.51]].map(([z, y], i) => { const a = outHull(z, y, s); return vec.add(a.p, a.n, i % 3 ? .05 : -.004); }); F.paint(...STEEL).tube(P, .009, {m: 7, n: 12}); });
}

// ---------------------------------------------------------------- police and flight equipment that does not move
function kitOut(K, q) {
  const F = K.fine, low = z => hullAt(z).low;
  // camera ball under the nose, on a short frame
  { const z = -2.36, y = low(z); F.push(0, y - .03, z); F.paint(...BLACK).box(0, 0, 0, .3, .05, .4, .015); F.both(s => F.tube([[s * .12, .05, .1], [s * .12, -.03, .1]], .02, {m: 6, n: 2})); F.paint(...GREY).push(0, -.03, 0, PI).lathe([[.14, -.01], [.15, 0], [.15, .035], [.13, .045]], 28).pop(); F.paint('#2b2f35', .4, .2).both(s => F.box(s * .14, -.12, 0, .035, .2, .11, .017)); F.paint('#1d2126', .35, .1).ball(0, -.18, 0, [.13, .15, .15], 30);
    F.push(0, -.18, 0, .3); for (const [x, Y, r] of [[-.045, .035, .05], [.058, .04, .032], [.05, -.045, .036], [-.042, -.062, .022]]) { F.push(x, Y, -.15 * sqrt(max(0, 1 - (x / .13) ** 2 - (Y / .15) ** 2)) + .004, -PI / 2); F.paint(...DARK).lathe([[r, -.01], [r, .012], [r * .86, .012], [r * .82, .002]], 18); F.paint('#131c3a', .03, .9).lathe([[r * .84, .001], [r * .5, .006], [0, .009]], 18).pop(); } F.pop(); F.pop(); }
  // landing lights in the belly, wire cutters above and below
  for (const x of [-.3, .3]) { const z = -1.95, y = onHull(z, 0, 1)[1]; const b = low(z) + .012; F.paint(...ALU).push(x, b, z, PI).lathe([[.09, 0], [.09, .012], [.077, .016], [.072, .006]], 20).pop(); F.paint('#fff6dc', .1, 0, .9).push(x, b - .002, z, PI).lathe([[.074, .002], [0, .012]], 18).pop(); }
  F.paint(...BLACK).push(0, 0, 0, 0, -PI / 2).plate([[-2.68, .71], [-2.79, .71], [-2.93, .56], [-3.05, .455], [-3.03, .44], [-2.87, .52], [-2.73, .62]], .014, .003).pop();
  F.push(0, 0, 0, 0, -PI / 2).plate([[-1.95, 2.14], [-2.24, 2.05], [-2.3, 2.085], [-2.47, 2.345], [-2.45, 2.36], [-2.2, 2.165], [-1.98, 2.165]], .014, .003).pop();
  // the post between the windscreens, with the wiper lying along it and its motor below
  { const P = range(0, 1, 8).map(t => { const z = lerp(-3.06, -2.4, t); return [0, hullAt(z).top + .004, z]; }); F.paint('#dfe3e8', .4, 0).tube(P, .034, {m: 8, n: 12, flat: .35, up: [1, 0, 0]}); F.both(s => { F.paint(...BLACK).tube(P.map(p => [s * .052, p[1] + .016, p[2]]), .0065, {m: 6, n: 8}); F.paint(...RUBBER).tube([0, 3, 7].map(i => [s * (.075 + i * .004), P[i][1] + .012, P[i][2] + .02]), .008, {m: 5, n: 6}); }); F.paint(...BLACK).box(.0, hullAt(-3.08).top + .012, -3.08, .13, .025, .07, .008, {rx: .75}); }
  // pitot tube on the nose, a small mirror, door mirror of the pilot
  F.paint(...STEEL).tube([[-.27, hullAt(-3.0).top - .06, -3.0], [-.28, hullAt(-3.0).top + .03, -3.05], [-.28, hullAt(-3.0).top + .04, -3.25]], .0085, {m: 8, n: 12}); F.tube([[.0, .8, -3.16], [0, .74, -3.2], [0, .7, -3.34]], .008, {m: 7, n: 8});
  F.paint(...BLACK).tube([[.4, .84, -2.98], [.56, .78, -3.14], [.6, .84, -3.22]], .009, {m: 6, n: 8}).push(.6, .88, -3.23, 0, -.35).ball(0, 0, 0, [.07, .055, .028], 16).pop(); F.paint('#c9d6e0', .05, 1).push(.6, .88, -3.212, 0, -.35).ball(0, 0, 0, [.063, .048, .018], 14).pop();
  // aerials: blades on the roof and below, a tall whip by the housing, thin rods under the boom, a flat puck, a dome
  const blade = (x, y, z, h, c, d = 1) => F.paint('#eceff2', .35, 0).wing([{p: [x, y, z], c, t: .16}, {p: [x, y + d * h * .8, z + c * .5], c: c * .62, t: .16}, {p: [x, y + d * h, z + c * .72], c: c * .38, t: .1}], [0, 0, 1], [1, 0, 0], {m: 10});
  blade(.1, hullAt(-1.55).top - .01, -1.62, .16, .13); blade(-.28, hullAt(-1.25).top - .025, -1.3, .13, .11); blade(.26, low(-.2) + .02, -.25, .2, .15, -1); blade(-.26, low(.2) + .02, .1, .2, .15, -1);
  F.paint('#eceff2', .35, 0).tube([[-.3, hullAt(-1.05).top - .03, -1.05], [-.31, hullAt(-1.05).top + .03, -1.03], [-.34, 2.72, -.72]], t => lerp(.016, .004, t), {m: 7, n: 8}); F.push(.12, hullAt(-1.1).top - .006, -1.12).lathe([[.06, 0], [.06, .014], [.045, .028], [0, .032]], 18).pop();
  for (const [z, x] of [[1.95, .1], [2.5, -.08]]) F.paint(...STEEL).tube([[x, low(z) + .02, z], [x * 1.3, low(z) - .03, z + .01], [x * 2, low(z) - .36, z + .2]], t => lerp(.008, .003, t), {m: 5, n: 6});
  // loudspeaker horns on the right between the legs
  F.push(.56, low(-.1) - .07, .05); for (const k of [-.075, .075]) { F.push(k, 0, 0, -PI / 2); F.paint('#e2e5e8', .4, 0).lathe([[.035, -.2], [.04, -.12], [.05, -.04], [.072, .05], [.075, .06], [.067, .06], [.045, -.02], [0, -.05]], 20).pop(); } F.paint(...BLACK).box(0, .07, -.02, .2, .03, .1, .008).box(0, .11, -.02, .05, .07, .06, .008); F.pop();
  // frame and cables of the searchlight under the front of the boom, drain pipes
  F.paint(...BLACK).tube([[-.14, 1.0, 1.34], [-.12, .88, 1.5], [0, .84, 1.56], [.12, .88, 1.5], [.14, 1.0, 1.34]], .017, {m: 8, n: 18}).tube([[0, .84, 1.56], [0, .93, 1.72], [0, 1.02, 1.8]], .015, {m: 8, n: 6}).push(0, .825, 1.56).lathe([[.05, -.03], [.055, -.02], [.055, .02], [.03, .035]], 16).pop(); F.tube([[.05, .97, 1.5], [.14, .8, 1.68], [.1, .7, 1.72], [.03, .72, 1.66]], .007, {m: 5, n: 12}).tube([[-.05, .97, 1.5], [-.15, .84, 1.74], [-.1, .74, 1.76], [-.03, .76, 1.66]], .006, {m: 5, n: 12});
  F.paint(...STEEL); for (const [x, z] of [[.2, .42], [-.18, .5], [.1, .9]]) F.tube([[x, low(z) + .05, z], [x, low(z) - .05, z + .02]], .011, {m: 7, n: 2});
  const lamp = (p, d, c, r = .03) => { F.paint(...BLACK).face(p, d).lathe([[r * 1.25, -.01], [r * 1.25, .012], [r, .014]], 14).pop(); F.paint(c, .12, 0, .8).face(p, d).lathe([[r, .012], [r * .96, .03], [r * .7, .05], [0, .06]], 14).pop(); };
  for (const [p, d, c, r] of LAMPS) lamp(p, d, c, r);
  // rows of fasteners where the boom is bolted on
  if (q > .8) { F.paint(...STEEL); for (const z of [1.27, 1.34]) for (let i = 0; i < 26; i++) { const a = i / 26 * 2 * PI, p = hull(z, a); if (p[1] < 1.72) F.bolt(p, [p[0], p[1] - 1.39, 0], .008, .004); } }
}
// where the lights sit: place, direction, glass colour, size. The glow itself is drawn by index.js
export const LAMPS = [[[-STAB.half, STAB.y, STAB.z + .2], [-1, 0, 0], '#ff2a22'], [[STAB.half, STAB.y, STAB.z + .2], [1, 0, 0], '#1fdc5c'], [[0, 1.71, Z1 - .01], [0, 0, 1], '#f4f6ff', .022], [[0, 3.14, 7.49], [0, 1, 0], '#ff2018', .032], [[0, hullAt(-.35).low + .01, -.35], [0, -1, 0], '#ff2018', .045], [[.2, cowlAt(1.02).top - .01, 1.06], [0, 1, 0], '#ff2018', .04]];

// ---------------------------------------------------------------- the three-armed rotor head
export function head(H, q) {
  const star = []; for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3, at = (r, w) => [cos(a) * r - sin(a) * w, sin(a) * r + cos(a) * w]; star.push(at(.14, -.1), at(.24, -.068), at(.46, -.058), at(.52, -.085), at(.6, -.07), at(.6, .07), at(.52, .085), at(.46, .058), at(.24, .068), at(.14, .1)); }
  H.push(0, HUB, 0).paint(...STEEL); H.push(0, -.52, 0).lathe([[.05, 0], [.05, .36], [.07, .38], [.09, .43], [.1, .47]], 20).pop(); H.paint(...RUBBER).push(0, -.345, 0).lathe([...Array(7)].flatMap((_, i) => { const r = lerp(.135, .075, i / 6), y = i * .022; return [[r, y], [r + .012, y + .008], [r, y + .016]]; }), 22).pop();
  H.paint('#3f5d45', .5, .1).push(0, 0, 0, -PI / 2).plate(star, .046, .01).pop(); H.paint(...ALU).lathe([[.1, -.06], [.115, -.05], [.115, .035], [.1, .05], [.1, .06], [.07, .075], [.07, .12]], 26); H.paint(...GREY).push(0, .12, 0).lathe([[.1, 0], [.175, .004, 1], [.205, .05], [.275, .083], [.312, .09, 1], [.316, .1], [.308, .108, 1], [.27, .112], [.11, .126], [.1, .14, 1], [0, .142]], 40).pop(); for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; H.paint(...STEEL).bolt([cos(a) * .088, .05, sin(a) * .088], [0, 1, 0], .0085, .014); }
  // the turning half of the swashplate and the scissors
  H.paint(...STEEL).push(0, -.2, 0).lathe([[.06, 0], [.17, 0], [.185, .01], [.185, .035], [.17, .045], [.06, .045]], 30).pop();
  for (let i = 0; i < 3; i++) { H.push(0, 0, 0, 0, i * 2 * PI / 3);
    // sleeve: two flanges above and below the star arm, from the bearing to the blade bolts
    for (const s of [1, -1]) { H.paint('#2e3238', .45, .2).push(0, s * .062, 0, -PI / 2).plate([[.2, -.06], [.3, -.075], [.52, -.07], [.78, -.1], [.98, -.1], [1, -.07], [1, .07], [.98, .1], [.78, .1], [.52, .07], [.3, .075], [.2, .06]], .024, .005).pop(); }
    H.paint(...RUBBER).push(.255, 0, 0).lathe([[.05, -.05], [.068, -.03], [.068, .03], [.05, .05]], 18).pop(); H.paint(...DARK); for (const y of [-.018, 0, .018]) H.push(.255, y, 0).lathe([[.07, -.003], [.073, 0], [.07, .003]], 18).pop();
    for (const s of [1, -1]) { H.paint(...RUBBER).box(.56, s * .036, 0, .1, .024, .13, .006); }
    H.paint(...STEEL); for (const r of [.86, .95]) for (const s of [1, -1]) { H.push(r, 0, s * .045).lathe([[0, -.085], [.016, -.085], [.016, .085], [0, .085]], 10).pop(); H.bolt([r, .076, s * .045], [0, 1, 0], .017, .016); }
    // pitch horn and link
    H.paint(...ALU).push(.34, -.03, .1).box(0, 0, 0, .09, .05, .12, .01).pop(); H.paint(...STEEL).tube([[.3, -.035, .165], [.19, -.36, .09]], .0115, {m: 8, n: 2}); H.ball(.3, -.035, .165, .02, 10).ball(.19, -.36, .09, .02, 10);
    H.paint(...ALU).tube([[.05, -.16, -.03], [.16, -.2, -.06], [.17, -.34, -.03]], .012, {m: 7, n: 8}); H.pop(); }
  H.pop();
}
// three blades with twist, a steel leading edge, a trim tab, yellow and white tips
export function blades(B, q) {
  const CH = .35, cone = .034, y = r => HUB + cone * r - .0011 * r * r, tw = r => lerp(.17, -.045, (r - .7) / (ROTOR - .7));
  for (let i = 0; i < 3; i++) { B.push(0, 0, 0, 0, i * 2 * PI / 3);
    const S = (r, c = CH, t = .12) => ({p: [r, y(r), -c * .27], c, t, tw: tw(r), pivot: .27}), part = (a, b, n, col, rough = .55) => B.paint(col, rough, 0).wing(range(a, b, n).map(r => S(r, r < 1.55 ? lerp(.15, CH, ss(.85, 1.55, r)) : r > 5.27 ? CH * .9 : CH, r < 1.55 ? lerp(.32, .12, ss(.8, 1.5, r)) : .12)), [0, 0, 1], [0, 1, 0], {m: 14, caps: true, camber: .008});
    part(.78, 1.55, 7, '#2d3035'); part(1.55, 4.72, 11, '#34383e'); part(4.72, 4.9, 1, '#f1f3f5', .4); part(4.9, 5.12, 1, '#f2b90f', .4); part(5.12, 5.345, 3, '#34383e');
    // erosion strip: a thin steel skin over the first tenth of the blade
    B.paint('#aeb4bb', .3, 1); const rs = range(1.55, 5.33, 10), m = 6, rows = rs.map(r => { const a = tw(r), ca = cos(a), sa = sin(a), R = []; for (let j = -m; j <= m; j++) { const x = (j / m) ** 2 * .1, th = 5 * .12 * (.2969 * sqrt(x) - .126 * x - .3516 * x * x) * CH * Math.sign(j) * 1.03, cx = (x - .27) * CH - .002, dz = ca * cx + sa * th, dy = th * ca - cx * sa; const N = vec.unit([0, j / m + .001, -(1 - abs(j / m)) * .9 - .05]); R.push(B.v([r, y(r) + dy, dz - .27 * CH * 0], N)); } return R; }); for (let a = 0; a < rows.length - 1; a++) for (let j = 0; j < 2 * m; j++) B.quad(rows[a][j], rows[a][j + 1], rows[a + 1][j + 1], rows[a + 1][j]);
    B.paint('#34383e', .55, 0).box(3.9, y(3.9) + .002, CH * .75, .5, .005, .05, .0015); B.pop(); }
}
// two-bladed tail rotor: turns round x at TAIL
export function tailRotor(T, q) {
  T.paint(...DARK).push(0, 0, 0, 0, 0, -PI / 2).lathe([[.05, -.05], [.06, -.03], [.06, .03], [.045, .05], [.03, .06], [.03, .1], [0, .105]], 18).pop(); T.paint(...STEEL).box(.0, 0, 0, .035, .42, .07, .008);
  for (const s of [1, -1]) { T.push(0, 0, 0, s > 0 ? 0 : PI); const S = (r, c) => ({p: [0, r, -c * .3], c, t: .11, tw: lerp(.2, .06, r / TAIL.r), pivot: .3}), part = (a, b, col, n = 1) => T.paint(col, .5, 0).wing(range(a, b, n).map(r => S(r, r < .3 ? lerp(.1, .185, ss(.18, .3, r)) : .185)), [0, 0, 1], [1, 0, 0], {m: 11}); part(.18, .32, '#2d3035', 3); part(.32, .56, '#e9ecef'); part(.56, .68, '#c3261d'); part(.68, .8, '#e9ecef'); part(.8, .93, '#c3261d');
    T.paint(...ALU).box(.045, .13, .06, .03, .05, .05, .006); T.paint(...STEEL).tube([[.085, .03, .04], [.05, .13, .085]], .008, {m: 6, n: 2}); for (const r of [.2, .26]) T.bolt([.022, r, 0], [1, 0, 0], .012, .012); T.pop(); }
}
// the searchlight: origin at the gimbal, shining along -z
export function searchlight(L, q) {
  L.paint(...BLACK).push(0, 0, 0, -PI / 2).lathe([[0, -.27], [.06, -.27], [.1, -.25], [.125, -.21], [.13, -.12], [.15, -.1], [.15, -.08], [.155, .0], [.175, .12], [.18, .2], [.187, .205], [.187, .235], [.172, .235], [.165, .2]], 32).pop();
  L.paint(...GREY); for (let i = 0; i < 7; i++) L.push(0, 0, 0, -PI / 2).push(0, -.235 + i * .018, 0).lathe([[.126, 0], [.14, .002], [.14, .006], [.126, .008]], 28).pop().pop();
  L.paint('#d8dde2', .12, 1).push(0, 0, 0, -PI / 2).lathe([[.165, .2], [.15, .12], [.11, .04], [.05, .0], [0, -.005]].reverse().map(p => p), 28).pop(); L.paint('#fff3cf', .05, 0, 4).push(0, 0, -.1).ball(0, 0, 0, .035, 12).pop(); L.push(0, 0, 0, -PI / 2); [[.168, .15, '#cfd6dd'], [.146, .5, '#fff3d6'], [.120, .25, '#e6e8ea'], [.096, .9, '#fff3d6'], [.068, 1.6, '#fff6e0'], [.04, 4, '#fffaf0']].forEach(([r, k, c], i, A) => { const r2 = A[i + 1] ? A[i + 1][0] : 0; L.paint(c, .05, .3, k).lathe([[r, .206 + .01 * (1 - (r / .168) ** 2)], [r2, .206 + .01 * (1 - (r2 / .168) ** 2)]], 30); }); L.pop();
  L.both(s => { L.paint(...GREY).push(s * .19, 0, .03, 0, 0, s * -PI / 2).lathe([[.05, -.04], [.05, .0], [.035, .012], [0, .012]], 16).pop(); });
}
