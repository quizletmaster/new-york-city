// The outer shape of the helicopter, in metres. x: right, y: height above the ground, z: back (the mast stands at 0).
// Measured from photographs of the real aircraft type (a light single-engine machine flown by many police forces):
// nose 3.34 m ahead of the mast, fin tip 7.6 m behind it, rotor 10.69 m across, cabin 1.87 m wide.
import {curve, clamp, lerp, ss} from './kit.js';
const {sin, cos, abs, pow, PI, sign, max, min} = Math;
export const Z0 = -3.315, Z1 = 7.34, HUB = 3.08, TAIL = {x: .37, y: 1.85, z: 6.27, r: .93}, ROTOR = 5.345, STAB = {y: 1.62, z: 4.68, half: 1.265};

const C = (P, b, r = true) => curve(P, b, r);
// one cross-section: rounded box with its own shoulders and belly. a runs from -PI (bottom) over the left side to 0 (top) and over the right side to PI
const ring = (w, top, mid, low, nt, nb, a) => { const s = sin(a), c = cos(a), n = c > 0 ? nt : nb, r = pow(pow(abs(s), n) + pow(abs(c), n), -1 / n); return [w * s * r, mid + (c > 0 ? top - mid : mid - low) * c * r]; };

const F = {
  top: C([[Z0, 1.05], [-3.27, 1.23], [-3.1, 1.41], [-2.885, 1.59], [-2.63, 1.81], [-2.34, 2.01], [-2.06, 2.125], [-1.58, 2.2], [-1, 2.215], [-.5, 2.165], [.3, 2.03], [.9, 1.895], [1.3, 1.825], [2.1, 1.81], [4, 1.795], [6.4, 1.775], [7.1, 1.76], [Z1, 1.725]], .010),
  low: C([[Z0, 1.05], [-3.29, .935], [-3.2, .862], [-3.05, .79], [-2.7, .695], [-2.3, .638], [-1.5, .6], [-.5, .6], [.1, .628], [.6, .7], [1, .815], [1.3, .945], [1.55, .99], [2.17, 1.055], [3.97, 1.255], [5.17, 1.395], [6.37, 1.53], [7.1, 1.635], [Z1, 1.695]], .010),
  mid: C([[Z0, 1.05], [-3, 1.06], [-2.4, 1.12], [-1.6, 1.17], [0, 1.2], [.7, 1.27], [1.3, 1.39], [2.17, 1.432], [3.97, 1.525], [5.17, 1.595], [6.37, 1.652], [Z1, 1.71]], .015),
  w: C([[Z0, 0], [-3.27, .3], [-3.1, .485], [-2.85, .65], [-2.5, .795], [-2.1, .88], [-1.6, .925], [-1, .935], [-.3, .93], [.2, .885], [.65, .765], [1, .6], [1.3, .445], [1.55, .41], [2.17, .376], [3.97, .269], [5.17, .199], [6.37, .124], [7.1, .063], [Z1, .016]], .010),
  nt: C([[Z0, 2], [-3, 2.05], [-2.3, 2.25], [-1.5, 2.55], [-.2, 2.55], [.7, 2.25], [1.3, 2], [Z1, 2]], .03),
  nb: C([[Z0, 2], [-3, 2.15], [-2.3, 2.45], [-1.5, 2.75], [0, 2.7], [.8, 2.35], [1.35, 2], [Z1, 2]], .03),
};
export const hull = (z, a) => { const [x, y] = ring(F.w(z), F.top(z), F.mid(z), F.low(z), F.nt(z), F.nb(z), a); return [x, y, z]; };
export const hullAt = z => ({top: F.top(z), low: F.low(z), w: F.w(z), mid: F.mid(z)});
// the point of the skin at a given place seen from the side: s = 1 right, -1 left
export function onHull(z, y, s = 1) { let lo = 0, hi = PI; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (hull(z, m)[1] > y) lo = m; else hi = m; } return hull(z, s * lo); }
// the same with the direction that points straight away from the skin
export function outHull(z, y, s = 1) { const p = onHull(z, y, s), a = onHull(z, y + .004, s), b = onHull(z + .004, y, s), u = [a[0] - p[0], a[1] - p[1], a[2] - p[2]], v = [b[0] - p[0], b[1] - p[1], b[2] - p[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) * (n[0] * s < 0 ? -1 : 1); return {p, n: n.map(k => k / l)}; }

// the tall engine housing: steep front with two air intakes, flat sides and top, a rear that falls away under the exhaust and runs out on the boom
export const CZ0 = -.92, CZ1 = 2.3;
const E = {
  top: C([[CZ0, 2.15], [-.86, 2.27], [-.76, 2.4], [-.62, 2.53], [-.45, 2.605], [-.2, 2.635], [.6, 2.645], [1.16, 2.64], [1.28, 2.605], [1.37, 2.46], [1.47, 2.24], [1.57, 2.07], [1.75, 1.96], [2, 1.9], [CZ1, 1.8]], .006),
  w: C([[CZ0, .22], [-.86, .33], [-.74, .415], [-.5, .465], [0, .485], [.6, .475], [1, .445], [1.28, .4], [1.5, .315], [1.72, .25], [2, .2], [CZ1, .12]], .012),
  n: C([[CZ0, 2.3], [-.7, 3], [-.4, 4.2], [1, 4.2], [1.3, 3.2], [1.65, 2.3], [CZ1, 2]], .02),
};
const housing = (z, a) => { const top = E.top(z), low = F.top(z) - .2, w = E.w(z), n = E.n(z), s = sin(a), c = cos(a), r = pow(pow(abs(s), n) + pow(abs(c), n), -1 / n), h = c * r, q = clamp(1 - h * 1.35, 0, 1.6); return [w * s * r * (1 + .26 * q * q * ss(CZ0, -.55, z) * (1 - ss(.8, 1.25, z))), low + (top - low) * h, z]; };
// towards the rear the housing does not cut into the boom: it lays itself on it with a soft fillet and ends as a thin edge
export const cowl = (z, a) => {
  const p = housing(z, a), t = ss(.95, 1.15, z); if (z < .3) return p; const m = F.mid(z), x = p[0], y = p[1] - m, f = (1.6 - m) / max(.2, F.w(z) * .95); let d = Math.hypot(x, y) || 1e-6, u = x / d, v = y / d; const under = t > 0 && v < f; if (under) { v = f + .03 * (v - f); u = sign(x) * Math.sqrt(1 - v * v); } const n = v > 0 ? F.nt(z) : F.nb(z), R = pow(pow(abs(u) / F.w(z), n) + pow(abs(v) / (v > 0 ? F.top(z) - m : m - F.low(z)), n), -1 / n) + .003; if (under) d = R - .05; else d = lerp(d, min(d, R - .05), 1 - ss(1.6, 1.85, p[1]));
  const k = .09 * (1 - ss(1.7, 2.2, z)) + .004, r = lerp(d, (d + R + Math.sqrt((d - R) * (d - R) + k * k)) / 2, t); return [u * r, m + v * r, z];
};
export const cowlAt = z => ({top: E.top(z), w: E.w(z)});
export function onCowl(z, a) { const p = cowl(z, a), e = 1e-3, q = cowl(z, a + e), r = cowl(z + e, a), u = [r[0] - p[0], r[1] - p[1], r[2] - p[2]], v = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n); return {p, n: n.map(k => k / l)}; }

// windows and openings, seen from the side: [z, height, corner radius]
export const WIN = {
  shield: [[-3.6, 1.44, 0], [-3, 1.40, 0], [-2.53, 1.285, .07], [-2.115, 1.945, .08], [-2.36, 2.035, 0], [-3.6, 2.3, 0]],
  chin: [[-3.13, 1.03, .11], [-2.98, 1.235, .11], [-2.62, 1.265, .09], [-2.56, 1.08, .14], [-2.79, .785, .13], [-3.02, .84, .13]],
  upper: [[-2.285, 1.325, .09], [-1.995, 1.925, .14], [-1.285, 1.925, .12], [-1.445, 1.325, .11]],
  lower: [[-2.415, .925, .1], [-2.31, 1.235, .07], [-1.49, 1.235, .08], [-1.58, .925, .12]],
  narrow: [[-1.155, 1.35, .09], [-.975, 1.905, .1], [-.69, 1.905, .1], [-.83, 1.35, .09]],
};
export const DOORS = {front: [[-2.56, .8, .14], [-2.1, 2.02, .16], [-1.085, 2.02, .07], [-1.385, .8, .05]], rear: [[-1.355, .8, .05], [-1.055, 2.02, .07], [-.6, 2.01, .12], [-.79, .8, .07]], hold: [[-.56, 1.625, .05], [.68, 1.6, .05], [.72, .84, .05], [-.765, .8, .05]]};
