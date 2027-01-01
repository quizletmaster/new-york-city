// Checks that the route works: every breaker can be reached in order, nothing can be reached early,
// robots can walk their beats, and the way home is open only at the end.   node dead-stock/tests/route.mjs
import { buildLevel, BREAKERS, STARTS, DOCKS, BEATS, ROWS, rowX } from '../level.js';
import { Space } from '../space.js';
const L = buildLevel(), S = new Space(L.solids), d = L.dyn; let bad = 0;
const ok = (c, m) => { console.log((c ? 'ok    ' : 'WRONG ') + m); if (!c) bad++; };
const rows = (g) => { for (let i = 0; i < ROWS.n; i++) { const b = d['row' + i].solid.b; b[0] = rowX(i, g); b[3] = b[0] + ROWS.w; } };
const stage = (n, g = ROWS.start) => { d.d2.solid.on = n < 1; d.d3.solid.on = n < 2; d.gate.solid.on = n < 3; d.shutter.solid.on = n < 3; d.lattice.solid.on = n < 3; rows(g); };
const at = (i) => ({ x: BREAKERS[i].x, z: BREAKERS[i].z + 0.8 });
// The player can crouch: 1.0 m tall, 0.3 m round
const walk = (a, b, h = 1.0) => S.path(a, b, S.grid(0.3, h));
const exit = { x: 6.25, z: -0.25 };
// The cell in the exit itself, not the nearest free one
const out = () => { const g = S.grid(0.3, 1.0); return !g.g[Math.floor((exit.z - g.z) / g.s) * g.w + Math.floor((exit.x - g.x) / g.s)]; };

stage(0);
let p = walk(STARTS[0], at(0)); ok(p, `breaker 1 can be reached from the start (${p && p.len.toFixed(0)} m)`);
ok(!walk(STARTS[0], at(0), 1.75), 'breaker 1 needs a crouch: no way there standing up');
ok(!walk(STARTS[0], at(1)) && !walk(STARTS[0], at(2)), 'breakers 2 and 3 are shut off at the start');
ok(!out(), 'the exit is shut at the start');
stage(1);
p = walk(at(0), { x: -1.2, z: -28.8 }); ok(p, `store 2 opens after breaker 1 (${p && p.len.toFixed(0)} m)`);
for (let g = 0; g <= ROWS.n; g++) { rows(g); const q = walk({ x: -1.2, z: -28.8 }, at(1)); ok(!!q === (g === ROWS.open), `aisle ${g}: breaker 2 ${q ? 'open' : 'blocked'}`); }
ok(!walk(at(0), at(2)), 'breaker 3 is still shut off');
stage(2, ROWS.open); p = walk(at(1), at(2)); ok(p, `breaker 3 can be reached (${p && p.len.toFixed(0)} m)`);
ok(!out(), 'the exit is still shut');
stage(3, ROWS.open); p = walk(at(2), exit); ok(p && out(), `the way home is open (${p && p.len.toFixed(0)} m)`);
STARTS.forEach((s, i) => { stage(i, i > 1 ? ROWS.open : ROWS.start); const q = S.push({ x: s.x, z: s.z }, 0.3, 1.75); ok(Math.hypot(q.x - s.x, q.z - s.z) < 0.02, `start ${i} is clear`); });
BEATS.forEach((list, b) => list.forEach((beat, n) => {
  if (!beat) return; stage(n, n > 1 ? ROWS.open : ROWS.start); S.refresh(); const pts = beat.map(([x, z]) => ({ x, z }));
  const from = n === b + 1 ? DOCKS[b] : pts[0]; ok(S.path(from, pts[0]), `robot ${b + 1} can join its beat at ${n}`);
  pts.forEach((q, i) => { const r = S.path(q, pts[(i + 1) % pts.length]), g = S.nav, c = g.g[Math.floor((q.z - g.z) / g.s) * g.w + Math.floor((q.x - g.x) / g.s)]; if (!r || c) ok(false, `robot ${b + 1} beat ${n} point ${i} (${q.x}, ${q.z}) ${c ? 'is inside something' : 'has no way on'}`); });
}));
console.log(bad ? `${bad} wrong` : 'all good'); process.exit(bad ? 1 : 0);
