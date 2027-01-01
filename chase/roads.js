// The roads the getaway car can use: three avenues, three cross streets, nine junctions. The middle junction is the
// traffic circle round Halden Falls. E 46 St has no road between Bexley Av and Linden Av (Market Street, people only),
// so the corner of Linden Av and E 46 St is a dead end, and the car swings round there.
//
// A Rail is the line the car follows, one point per metre, made a piece at a time while the car drives. Every point
// knows its heading, how far left and right the road is free (lo, hi; right is positive) and how fast the bend allows.
// Ground is the map behind that: which quarter metres of road are free of kerbs, parked cars and other things.
const {min, max, sin, cos, sqrt, PI, acos} = Math;
export const AV = [0, 115, 230], ST = [0, -109, -207], FALLS = {x: 115, z: -109};
const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // north, east, south, west
// the city's traffic is one way: this is the way it drives on the cross streets (the avenues are wide enough for both ways)
const FLOW = [3, 1, 3];
export const against = (n, d) => d % 2 === 1 && FLOW[n / 3 | 0] !== d;
const FREE = [-4.8, 4.8, -4.8]; // metres east of the middle of each avenue where hardly anybody drives
// where the car likes to drive, right of the middle: the free lane of an avenue, or the right side of a street when it goes the wrong way
const home = (n, d) => d % 2 ? (against(n, d) ? 1.5 : 0) : -FREE[n % 3] * DIR[d][1];
const GRIP = 7, BRAKE = 6.5;
const RING = 29.6, FILLET = 12, TURN = 12, BEND = acos(FILLET / (RING + FILLET)), LEAD = sqrt((RING + FILLET) ** 2 - FILLET ** 2);

export const spot = n => ({x: AV[n % 3], z: ST[n / 3 | 0]});
export const isFalls = n => n === 4;
export function next(n, d) { // the junction you reach from n going in direction d, or -1
  const i = n % 3, j = n / 3 | 0, a = i + DIR[d][0], b = j - DIR[d][1];
  if (a < 0 || a > 2 || b < 0 || b > 2) return -1;
  if (j === 0 && d % 2 === 1 && min(i, a) === 1) return -1; // Market Street
  return b * 3 + a;
}
export const exits = n => [0, 1, 2, 3].filter(d => next(n, d) >= 0);
// how far before the middle of a junction its curve may begin
const before = n => isFalls(n) ? 40.2 : exits(n).length === 1 ? 30 : 14;

const X0 = -14, Z0 = -222, NX = 1040, NZ = 950, CELL = 4; // four cells to a metre
export class Ground {
  constructor(city) {
    this.city = city; this.g = new Uint8Array(NX * NZ); // 0 not looked at yet, 1 free, 2 taken
    for (const s of city.colliders) if (s.minY < .6 && s.maxY > 0) this.fill((s.minX + s.maxX) / 2, (s.minZ + s.maxZ) / 2, 0, 1, (s.maxZ - s.minZ) / 2, (s.maxX - s.minX) / 2);
    for (const k in city.fleet.sets) {
      const set = city.fleet.sets[k], g = set.hi.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox;
      for (const c of set.list) if (!c.mv) this.fill(c.x, c.z, sin(c.ry), cos(c.ry), max(b.max.z, -b.min.z), min(1.3, max(b.max.x, -b.min.x)));
    }
  }
  fill(x, z, fx, fz, hl, hw) {
    if (x < X0 - 9 || x > X0 + NX / CELL + 9 || z < Z0 - 9 || z > Z0 + NZ / CELL + 9 || hl > 30 || hw > 30) return;
    for (let a = -hl; a <= hl + .1; a += .2) for (let b = -hw; b <= hw + .1; b += .2) { const u = min(a, hl), w = min(b, hw), i = this.cell(x + fx * u - fz * w, z + fz * u + fx * w); if (i >= 0) this.g[i] = 2; }
  }
  cell(x, z) { const i = (x - X0) * CELL | 0, j = (z - Z0) * CELL | 0; return x < X0 || z < Z0 || i >= NX || j >= NZ ? -1 : j * NX + i; }
  ok(x, z) { const i = this.cell(x, z); if (i < 0) return false; return (this.g[i] || (this.g[i] = Math.abs(this.city.groundHeight(x, z) + .15) < .02 ? 1 : 2)) === 1; }
  // is there room for a car here?
  free(x, z, fx, fz, hl, hw) {
    for (let a = -1; a <= 1; a += .25) for (let b = -1; b <= 1; b += 2) if (!this.ok(x + fx * a * hl - fz * b * hw, z + fz * a * hl + fx * b * hw)) return false;
    return true;
  }
}

export class Rail {
  // starts on the road from junction n in direction d, `at` metres after the middle of n
  constructor(n, d, at, choose, ground) {
    const a = spot(n), [hx, hz] = DIR[d];
    this.choose = choose; this.ground = ground; this.p = []; this.left = 0;
    this.pose = {x: a.x + hx * at, z: a.z + hz * at, hx, hz};
    this.d = d; this.to = next(n, d);
    this.mark(); this.straightTo(this.to); this.widths(0);
  }
  straightTo(n) {
    const a = spot(n), P = this.pose, [hx, hz] = DIR[this.d], L = (a.x - P.x) * hx + (a.z - P.z) * hz - before(n);
    this.line(L, this.d % 2 ? 1.9 : 5.6, home(n, this.d)); this.part = 'road';
  }

  // one more piece: the way through the junction ahead, or the road after it
  grow() {
    const from = this.p.length;
    if (this.part === 'road') this.through(); else this.straightTo(this.to);
    this.limits(from); this.widths(from);
  }
  // measure how far the car can move over at each new point (up to its cap), and let the limits open and close gently
  widths(from) {
    const p = this.p, G = this.ground, n = p.length;
    for (let i = from; i < n; i++) {
      const q = p[i], at = (x, z, a) => G.free(x, z, q.hx - q.hz * a, q.hz + q.hx * a, 2.8, 1.04), go = side => { // also a little askew
        let o = 0; for (; o < q.cap; o += .2) { const x = q.x - q.hz * side * (o + .2), z = q.z + q.hx * side * (o + .2); if (!at(x, z, 0) || !at(x, z, .14) || !at(x, z, -.14)) break; } return o;
      };
      q.lo = -go(-1); q.hi = go(1);
    }
    for (let i = max(1, from); i < n; i++) { p[i].hi = min(p[i].hi, p[i - 1].hi + .3); p[i].lo = max(p[i].lo, p[i - 1].lo - .3); }
    for (let i = n - 2; i >= 0 && (i >= from || p[i].hi > p[i + 1].hi + .16 || p[i].lo < p[i + 1].lo - .16); i--) { p[i].hi = min(p[i].hi, p[i + 1].hi + .16); p[i].lo = max(p[i].lo, p[i + 1].lo - .16); }
  }
  through() {
    const n = this.to, d = this.d, ways = exits(n).filter(e => e !== (d + 2) % 4), b = before(n), a = spot(n);
    const e = ways.length ? this.choose(n, d, ways) : (d + 2) % 4, t = (e - d + 4) % 4; // 0 straight on, 1 right, 3 left, 2 back
    // get into the lane on the inside of the bend before an avenue corner
    if (d % 2 === 0 && !isFalls(n) && t % 2) for (let i = max(0, this.p.length - 38); i < this.p.length; i++) { this.p[i].home = t === 1 ? 4 : -4; this.p[i].pull = .3; }
    if (isFalls(n)) {
      // round the circle with the other cars, and sometimes the short way against them for a left turn
      const s = t === 3 && Math.random() < .5 ? -1 : 1, round = 2 * BEND + (t === 1 || s < 0 ? -PI / 2 : t === 3 ? PI / 2 : 0);
      this.line(b - LEAD); this.arc(FILLET, BEND, s, 1.8); this.arc(RING, round, -s, 1.8); this.arc(FILLET, BEND, s, 1.8); this.line(b - LEAD);
    } else if (t === 0) this.line(b * 2, d % 2 ? 3.6 : 5.6, home(n, d));
    else if (t === 2) { // the dead end: swing out 6 m to the right, round to the left, and back to the middle
      const k = acos(.75), L = b - 24 * sin(k) - 4, arc = (R, q, side) => this.arc(R, q, side); // two bends of 12 m move the car 6 m over
      this.line(L); arc(12, k, 1); arc(12, k, -1); arc(6, PI, -1); arc(12, k, -1); arc(12, k, 1); this.line(L);
    } else { this.line(b - TURN); this.arc(TURN, PI / 2, t === 1 ? 1 : -1); this.line(b - TURN); }
    this.d = e; this.to = next(n, e); this.part = 'junction';
    // start the next piece exactly on the middle of the road
    const [hx, hz] = DIR[e], P = this.pose; P.hx = hx; P.hz = hz; if (hx) P.z = a.z; else P.x = a.x;
  }

  // ---- pieces. `left` is what remains of the last metre, so that the points stay one metre apart across the joints
  mark(v = 99, cap = 3.6, home = 0) { const P = this.pose; this.p.push({x: P.x, z: P.z, hx: P.hx, hz: P.hz, lo: 0, hi: 0, v, cap, home}); }
  line(L, cap, home) {
    const P = this.pose, x = P.x, z = P.z; let u = 1 - this.left;
    for (; u <= L; u++) { P.x = x + P.hx * u; P.z = z + P.hz * u; this.mark(99, cap, home); }
    P.x = x + P.hx * L; P.z = z + P.hz * L; this.left = L - (u - 1);
  }
  arc(R, angle, side, cap = 3.6) { // side 1 bends right, -1 left
    const P = this.pose, {x, z, hx, hz} = P, nx = -hz * side, nz = hx * side, cx = x + nx * R, cz = z + nz * R, L = R * angle, v = sqrt(GRIP * R);
    const go = u => { const c = cos(u / R), s = sin(u / R); P.hx = hx * c + nx * s; P.hz = hz * c + nz * s; P.x = cx - (nx * c - hx * s) * R; P.z = cz - (nz * c - hz * s) * R; };
    let u = 1 - this.left; for (; u <= L; u++) { go(u); this.mark(v, cap); }
    go(L); this.left = L - (u - 1);
  }
  // nobody drives into a bend faster than the brakes allow
  limits(from) { const p = this.p; for (let i = p.length - 2; i >= 0 && (i >= from || p[i].v > sqrt(p[i + 1].v ** 2 + 2 * BRAKE)); i--) p[i].v = min(p[i].v, sqrt(p[i + 1].v ** 2 + 2 * BRAKE)); }

  at(s) { const i = max(0, min(this.p.length - 2, s | 0)), f = s - i, a = this.p[i], b = this.p[i + 1]; return {x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, hx: a.hx + (b.hx - a.hx) * f, hz: a.hz + (b.hz - a.hz) * f, lo: a.lo + (b.lo - a.lo) * f, hi: a.hi + (b.hi - a.hi) * f, v: min(a.v, b.v)}; }
  // forget what lies far behind; returns how many metres were cut
  trim(s) { if (s < 160) return 0; this.p.splice(0, 100); return 100; }
}
