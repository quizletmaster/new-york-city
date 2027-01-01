// Dead Stock: rules, progress and the frame loop.
import * as THREE from 'three';
import { buildLevel, BREAKERS, STARTS, DOCKS, BEATS, ROWS, rowX, LIFT, EXIT, ROOMS } from './level.js';
import { solveLight, sample } from './field.js';
import { Space } from './space.js';
import { Render, mesh, byRoom } from './render.js';
import { Hands } from './hands.js';
import { Robot } from './robots.js';
import { Sound } from './sound.js';
import { Input } from './input.js';
const $ = (i) => document.getElementById(i), { PI, sin, cos, min, max, abs, hypot, atan2 } = Math, lerp = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t), args = new URLSearchParams(location.search), dev = args.has('dev');
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('deadstock.' + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('deadstock.' + k, JSON.stringify(v)); } catch (e) { /* private window: nothing is kept */ } } };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, set = { quality: 'low', sound: true, steady: calm, sens: 100, ...store.get('set', {}) }; if (args.get('quality') in { low: 1, high: 1 }) set.quality = args.get('quality');

const GOAL = ['Switch on breaker 1 in Store 1', 'Switch on breaker 2 in Store 2', 'Switch on breaker 3 in Store 3', 'Return to the lit exit'];
const SAY = ['The power is out. Three breakers will lift the door.', 'The power woke the stock counter. Stay out of its lamp. Store 2 is open.', 'Another third. Store 3 is open, and so is a second counter\u2019s eye.', 'The door is up. The gate by Store 3 leads straight back to the light.'];
const HINT = ['Follow the yellow lines to Store 1, then look for a low gap under the shelves.', 'Breaker 2 is behind row D. Turn that row\u2019s wheel to open an aisle beside it.', 'Store 3 is east of the hall. Breaker 3 is at its far north end.', 'Head south through Store 3. The gate at the end opens onto the loading bay.'];

class Game {
  async start() {
    const bar = $('load').querySelector('b'), step = async (p, t) => { bar.style.width = p + '%'; $('loadT').textContent = t; await new Promise((r) => setTimeout(r, 20)); };
    await step(12, 'Stacking the shelves'); const L = this.L = buildLevel(); this.space = new Space(L.solids);
    await step(45, 'Letting the light in'); this.E = solveLight(L);
    await step(70, 'Painting the signs'); const R = this.R = new Render($('c')); await R.load(); this.u = R.u;
    for (const m of byRoom(mesh(L.W, R.solid), ROOMS)) R.scene.add(m); const cut = mesh(L.C, R.cut); cut.userData.noShadow = true; R.scene.add(cut); L.W = L.C = null; this.d = {};
    for (const id in L.dyn) { const q = L.dyn[id], g = new THREE.Group(); g.add(mesh(q.k, R.solid)); if (q.c?.verts) { const m = mesh(q.c, R.cut); m.userData.noShadow = true; g.add(m); } g.position.set(q.x, q.y, q.z); if (id === 'yard' || id === 'fan') g.userData.noShadow = true; R.scene.add(g); this.d[id] = { g, solid: q.solid, up: q.up, x: q.x, v: 0, to: 0 }; q.k = q.c = null; }
    this.hands = new Hands(R); this.bots = [0, 1].map((i) => new Robot(i, R, this.space)); this.snd = new Sound(); this.snd.on = set.sound;
    this.clock = this.seen = this.tries = 0; this.me = { x: 0, z: 0, yaw: 0, pitch: 0, h: 1.75, eye: 1.62, duck: false, lamp: true, vx: 0, vz: 0, step: 0, move: 0 }; this.puffs = []; this.time = 0; this.expo = 1; this.bar = 0; this.fx = { dark: 0, white: 0, alert: 0, flash: 0 }; this.slow = 0;
    this.in = new Input($('c'), { key: (c, e) => this.key(c, e), use: () => this.use(), duck: () => this.duck(), lamp: () => this.lamp(), pause: () => this.pause(), unlock: () => this.pause(), free: () => { if (this.mode === 'play') this.say('Click the view to look around with the mouse.', 4); } }); this.in.speed = set.sens / 100; this.wire();
    await step(88, 'Dusting everything'); R.setQuality(set.quality); this.mode = 'title'; this.reset(3, true); this.pose(); this.frame(0.016); R.draw(); await step(100, 'Ready'); window.__up = true; $('load').classList.add('gone'); this.last = performance.now(); if (!dev || args.has('run')) requestAnimationFrame((t) => this.tick(t));
  }

  // ---- progress ----------------------------------------------------------------------------------
  // Put the whole building in the state it has after n breakers. Retrying never needs a reload.
  reset(n, show) {
    const d = this.d; this.n = n; this.g = n >= 2 ? ROWS.open : ROWS.start; this.rolling = null; this.warm = 9; this.since = 0; this.hinted = 0;
    const put = (q, v) => { q.v = q.to = v; }; put(d.shutter, LIFT[n]); put(d.lattice, n >= 3 ? 1 : 0); put(d.d2, n >= 1 ? 1 : 0); put(d.d3, n >= 2 ? 1 : 0); put(d.gate, n >= 3 ? 1 : 0); for (let i = 0; i < 3; i++) put(d['lever' + i], i < n ? 1 : 0);
    for (let i = 0; i < ROWS.n; i++) { d['row' + i].v = rowX(i, this.g); d['wheel' + i].v = 0; } this.move(0, true); this.light(n, 0); this.space.refresh(); this.bots.forEach((b, i) => { const beat = BEATS[i][min(n, 3)]; b.reset(DOCKS[i], beat, n > i && !show); if (n > i + 1 && beat && !show) { const p = beat[(beat.length / 2) | 0]; b.x = p[0]; b.z = p[1]; b.setBeat(beat, n >= 3); } });
    const s = STARTS[show ? 0 : n]; Object.assign(this.me, { x: s.x, z: s.z, yaw: s.yaw, pitch: 0, h: 1.75, eye: 1.62, duck: false, vx: 0, vz: 0, move: 0 }); this.meter = 0; this.fx.dark = show ? 0 : 1; this.fx.white = this.fx.alert = 0; this.u.uPulseK.value = 0; this.R.sparkU && (this.R.sparkU.uAge.value = 9); this.puffs.length = 0; this.pips(); this.say('');
  }
  light(now, next) { this.R.setField(this.E, now, next); this.u.uWarm.value = 0; }
  begin() { // the door is open for a moment, then the power goes
    this.clock = 0; this.seen = 0; this.tries = 0; this.me.lamp = true; this.reset(0); this.fx.dark = 0; const d = this.d; d.shutter.v = EXIT.top; d.shutter.to = EXIT.top; d.lattice.v = 1; d.lattice.to = 1; this.cutIn = 0.75; this.light(3, 0); this.move(0, true); this.play(); this.goal(false);
  }
  retry() { this.tries++; if (this.n === 0) { const c = this.clock, t = this.tries, s = this.seen; this.begin(); Object.assign(this, { clock: c, tries: t, seen: s }); return; } this.reset(this.n); this.play(); this.say(HINT[this.n], 5); }
  play() { this.mode = 'play'; for (const i of ['title', 'pause', 'caught', 'done']) $(i).hidden = true; $('hud').classList.remove('off'); $('touch').hidden = false; this.in.live = true; this.in.dx = this.in.dy = 0; $('c').focus({ preventScroll: true }); this.in.lock(); this.snd.wake(); this.goal(); }
  show(id, mode) { this.mode = mode; this.in.live = false; this.in.k = {}; this.in.unlock(); $('hud').classList.add('off'); $('touch').hidden = true; $(id).hidden = false; $(id).querySelector('.go').focus({ preventScroll: true }); }
  pause() { if (this.mode === 'play') { $('pRetry').hidden = this.n === 0; this.show('pause', 'pause'); } }

  breaker(i) {
    const b = BREAKERS[i], u = this.u, d = this.d; this.n = i + 1; d['lever' + i].to = 1; this.snd.lever(); this.snd.lamps(); this.hands.use(); this.pulse(b.x, 1.5, b.z + 0.2, 1.5); this.fx.flash = 1; $('dot').classList.remove('hit'); void $('dot').offsetWidth; $('dot').classList.add('hit');
    this.R.sparkU.uAt.value.set(b.x, 1.5, b.z + 0.3); this.R.sparkU.uAge.value = 0; for (const l of this.L.lamps) if (l.g === this.n && hypot(l.x - b.x, l.z - b.z) < 12) this.puff(l.x, l.y, l.z, 0.16); this.light(i, this.n); this.warm = 0;
    d.shutter.to = LIFT[this.n]; if (this.n === 1) d.d2.to = 1; if (this.n === 2) d.d3.to = 1; if (this.n === 3) { d.gate.to = 1; d.lattice.to = 1; } this.bots.forEach((q, k) => { const beat = BEATS[k][this.n]; if (!beat) return; q.setBeat(beat, this.n === 3); q.wake(); });
    this.since = 0; this.hinted = 0; setTimeout(() => { if (this.n === i + 1 && this.mode === 'play') { this.goal(true); this.say(SAY[i + 1], 6.5); } }, 650); this.pips(i); this.later = 1.1;
  }
  wheel(i) { // the row you turn, and every row between it and the gap, rolls across
    const g = this.g, to = i < g ? i : i + 1; this.g = to; this.hands.use(); this.snd.wheel(); this.pulse(this.d['row' + i].g.position.x, 1.2, ROWS.z1, 0.7); this.rolling = { t: 0, from: Array.from({ length: ROWS.n }, (_, k) => this.d['row' + k].v), i }; this.since = max(0, this.since - 20);
  }
  pulse(x, y, z, k) { this.u.uPulse.value.set(x, y, z, 0); this.pk = k; this.u.uPulseK.value = k; }
  puff(x, y, z, k) { this.puffs.push({ x, y, z, k, t: 0 }); if (this.puffs.length > 4) this.puffs.shift(); }
  end() { this.show('done', 'done'); const t = this.clock, best = min(t, store.get('best', 1e9)), f = (s) => `${(s / 60) | 0}:${String((s % 60) | 0).padStart(2, '0')}`; store.set('best', best); $('dTime').textContent = f(t); $('dBest').textContent = f(best); $('dSeen').textContent = this.seen; $('dTry').textContent = this.tries; }
  caught(b) { this.snd.caught(); this.grab = b; this.fx.alert = 1; this.mode = 'grab'; this.in.live = false; this.t0 = 0; }

  // ---- screens --------------------------------------------------------------------------------------
  goal(fresh) { if (this.cutIn > 0) { $('goalT').textContent = ''; $('goal').style.opacity = 0; return; } $('goal').style.opacity = 1; $('goalT').textContent = GOAL[this.n]; if (fresh) { const g = $('goal'); g.classList.remove('new'); void g.offsetWidth; g.classList.add('new'); } }
  pips(pop) { [...$('pips').children].forEach((e, i) => { e.classList.toggle('on', i < this.n); e.classList.remove('pop'); if (i === pop) { void e.getBoundingClientRect(); e.classList.add('pop'); } }); }
  say(t, s = 5) { const e = $('say'); this.sayT = t ? s : 0; if (t) e.textContent = t; e.classList.toggle('on', !!t); }
  key(c) {
    if (this.mode === 'play') { if (c === 'KeyE' || c === 'Enter') this.use(); else if (c === 'KeyC') this.duck(); else if (c === 'KeyF') this.lamp(); else if (c === 'Escape' || c === 'KeyP') this.pause(); }
    else if (this.mode === 'pause') { if (c === 'KeyP') this.play(); if (c === 'KeyR' && this.n) this.retry(); } else if (this.mode === 'caught' && c === 'KeyR') this.retry(); else if (this.mode === 'done' && c === 'KeyR') this.begin();
    if (c === 'KeyM') this.mute(); if (c === 'Backquote') $('fps').hidden = !$('fps').hidden;
  }
  duck() { const m = this.me; if (this.mode !== 'play') return; if (m.duck && this.space.low(m.x, m.z, 0.26, 1.75)) { this.snd.nope(); this.say('There is no room to stand here.', 1.6); return; } m.duck = !m.duck; this.snd.crouch(m.duck); $('tDuck').classList.toggle('on', m.duck); }
  lamp() { this.me.lamp = !this.me.lamp; this.snd.click(); $('tLamp').classList.toggle('on', this.me.lamp); }
  mute() { set.sound = !set.sound; this.snd.mute(!set.sound); this.labels(); }
  labels() { const q = set.quality === 'high' ? 'Sharp' : 'Smooth'; $('qual').textContent = 'Picture: ' + q; $('pQual').textContent = q; $('pSnd').textContent = set.sound ? 'On' : 'Off'; $('pBob').textContent = set.steady ? 'Steady' : 'Normal'; $('sens').value = set.sens; store.set('set', set); }
  wire() {
    const q = () => { set.quality = set.quality === 'high' ? 'low' : 'high'; this.R.scale = 1; this.R.setQuality(set.quality); this.labels(); }; $('qual').onclick = q; $('pQual').onclick = q; $('pSnd').onclick = () => this.mute(); $('pBob').onclick = () => { set.steady = !set.steady; this.labels(); }; $('sens').oninput = (e) => { set.sens = +e.target.value; this.in.speed = set.sens / 100; store.set('set', set); };
    $('start').onclick = () => this.begin(); $('resume').onclick = () => this.play(); for (const i of ['retry', 'pRetry']) $(i).onclick = () => this.retry(); for (const i of ['over', 'pOver', 'again']) $(i).onclick = () => this.begin(); document.addEventListener('visibilitychange', () => { if (document.hidden) this.pause(); }); this.labels();
  }

  // ---- what you can reach --------------------------------------------------------------------------
  find() {
    const m = this.me, e = [m.x, m.eye, m.z], f = [-sin(m.yaw) * cos(m.pitch), sin(m.pitch), -cos(m.yaw) * cos(m.pitch)]; let best = null, bs = 0.72;
    const test = (x, y, z, r, o) => { const d = [x - e[0], y - e[1], z - e[2]], l = hypot(...d); if (l > r) return; const c = (d[0] * f[0] + d[1] * f[1] + d[2] * f[2]) / l; if (c > bs) { bs = c; best = { x, y, z, ...o }; } };
    if (this.n < 3) { const b = BREAKERS[this.n]; test(b.x, 1.55, b.z + 0.25, 2.3, { text: `Switch on breaker ${this.n + 1}`, run: () => this.breaker(this.n) }); }
    if (!this.rolling && this.n >= 1) for (let i = 0; i < ROWS.n; i++) test(this.d['row' + i].g.position.x, 1.25, ROWS.z1 + 0.1, 2.1, { text: `Roll row ${'ABCDEFG'[i]}`, run: () => this.wheel(i) });
    return best;
  }
  use() { if (this.mode !== 'play') return; const h = this.hot; if (h) { h.run(); this.hot = null; } else this.snd.click(); }

  // ---- moving parts -----------------------------------------------------------------------------------
  move(dt, force) {
    const d = this.d, go = (q, rate) => { if (q.v === q.to && !force) return false; const s = Math.sign(q.to - q.v) * rate * dt; q.v = abs(q.to - q.v) <= abs(s) ? q.to : q.v + s; return true; }; let any = false, nav = false;
    for (const id of ['d2', 'd3', 'gate']) { const q = d[id]; if (go(q, 0.62)) { q.g.position.y = ease(q.v) * q.up; const on = q.v < 0.72; if (q.solid.on !== on) { q.solid.on = on; nav = true; } any = true; if (q.v === q.to && !force) this.snd.thud(0.3); } }
    const s = d.shutter; if (go(s, s.to < s.v ? 7.5 : 0.75)) { s.g.position.y = s.v; s.solid.on = this.n < 3 || s.v < 2; any = true; if (s.v === s.to && !force) { if (this.fell) { this.snd.slam(); this.fell = false; this.shake = 1; for (const x of [4.2, 6.2, 8.2]) this.puff(x, 0.35, -0.7, 0.5); } else this.snd.thud(0.5); } }
    const l = d.lattice; if (go(l, l.to < l.v ? 2.6 : 0.55)) { l.g.scale.x = lerp(1, 0.1, ease(l.v)); l.g.position.x = l.x + 0.62 * ease(l.v); l.solid.on = l.v < 0.6; any = true; }
    for (let i = 0; i < 3; i++) { const q = d['lever' + i]; if (go(q, 7)) { q.g.rotation.x = lerp(0.3, 2.6, ease(q.v)); any = true; } }
    if (this.rolling || force) { const r = this.rolling, T = 1.7; if (r) r.t += dt; const e = r ? ease(min(1, r.t / T)) : 1; for (let i = 0; i < ROWS.n; i++) { const q = d['row' + i], to = rowX(i, this.g), a = r ? r.from[i] : to, x = lerp(a, to, e), dx = x - q.v; q.v = x; q.g.position.x = x + ROWS.w / 2; const b = q.solid.b; b[0] = x; b[3] = x + ROWS.w; const w = d['wheel' + i]; w.g.position.x = x + ROWS.w / 2; w.v += dx * 4.2; w.g.rotation.z = -w.v; } any = true; if (r && r.t >= T) { this.rolling = null; nav = true; this.snd.thud(0.8); this.shake = 0.35; this.puff(rowX(0, this.g) + this.g * ROWS.pitch + ROWS.gap / 2, 0.8, -32, 0.22); } }
    if (any) this.R.dirty = true; if (nav) this.space.refresh();
  }

  walk(dt) {
    const m = this.me, w = this.in.read(dt), lock = this.cutIn > 0; m.yaw -= w.dx; m.pitch = max(-1.35, min(1.35, m.pitch - w.dy)); this.turn = [w.dx, w.dy];
    const fast = w.run && !m.duck, sp = lock ? 0 : m.duck ? 1.55 : fast ? 4.7 : 2.9, s = sin(m.yaw), c = cos(m.yaw), tx = (w.x * c + w.z * s) * sp, tz = (-w.x * s + w.z * c) * sp, k = 1 - Math.exp(-dt * 11); m.vx += (tx - m.vx) * k; m.vz += (tz - m.vz) * k;
    const H = m.duck ? 1.0 : 1.75, x0 = m.x, z0 = m.z, n = max(1, Math.ceil((hypot(m.vx, m.vz) * dt) / 0.1)); for (let i = 0; i < n; i++) { m.x += (m.vx * dt) / n; m.z += (m.vz * dt) / n; this.space.push(m, 0.3, H); } const v = hypot(m.x - x0, m.z - z0) / max(dt, 1e-3);
    m.h += ((m.duck ? 1.0 : 1.75) - m.h) * (1 - Math.exp(-dt * 12)); m.eye += ((m.duck ? 0.84 : 1.62) - m.eye) * (1 - Math.exp(-dt * 11)); m.move += (min(1, v / 2.9) - m.move) * (1 - Math.exp(-dt * 8)); m.run = fast && v > 3.4; const a = m.step; m.step += v * dt * (m.duck ? 0.85 : fast ? 0.52 : 0.68); if (v > 0.4 && (a | 0) !== (m.step | 0)) this.snd.step(m.duck ? 0.35 : fast ? 1.3 : 0.8);
  }
  // The head moves a little with each step, and the eye turns the other way, so the point 7 m ahead stays put.
  pose() {
    const c = this.R.cam, m = this.me; if (this.mode === 'title') { const t = this.time * 0.12; c.position.set(8.9 + sin(t) * 0.3, 1.35 + sin(t * 1.7) * 0.05, -11.7 + sin(t * 0.8) * 0.2); if (c.aspect < 1) c.lookAt(6.9, -0.9, 0); else c.lookAt(13.2, 1.7, 0); return; }
    const a = m.step * PI, k = m.move * (set.steady ? 0 : 1) * (m.duck ? 0.6 : 1), bx = cos(a) * 0.018 * k, by = -abs(sin(a)) * 0.032 * k, q = this.shake > 0 && !set.steady ? this.shake * 0.006 : 0;
    c.position.set(m.x + cos(m.yaw) * bx, m.eye + by, m.z - sin(m.yaw) * bx); c.rotation.set(m.pitch - by / 7 + sin(this.time * 61) * q, m.yaw + bx / 7 + sin(this.time * 53) * q, 0);
  }

  frame(dt) {
    const u = this.u, R = this.R, m = this.me, live = this.mode === 'play', T = (this.time += dt); u.uTime.value = T; u.uFanA.value = T * 1.15; this.d.fan.g.rotation.y = u.uFanA.value;
    if (live) {
      this.clock += dt; this.since += dt;
      if (this.cutIn > 0 && (this.cutIn -= dt) <= 0) { this.n = 0; this.d.shutter.to = LIFT[0]; this.d.lattice.to = 0; this.fell = true; this.light(0, 0); this.snd.hiss(200, 0.7, 0.7, 0.5); this.goal(true); this.say(SAY[0], 6); }
      this.walk(dt); this.hot = this.cutIn > 0 ? null : this.find(); const near = this.hot, want = near ? 1 : 0; if (near) u.uHot.value.set(near.x, near.y, near.z, 0); this.hk = lerp(this.hk || 0, want, min(1, dt * 12)); u.uHot.value.w = this.hk * (0.16 + 0.06 * sin(T * 5)); $('ask').classList.toggle('on', !!near); $('dot').classList.toggle('hot', !!near); $('tUse').classList.toggle('on', !!near); if (near) $('askT').textContent = near.text;
      if (this.since > 45 && !this.hinted) { this.hinted = 1; this.say(HINT[this.n], 7); } if (this.since > 130 && this.hinted === 1) { this.hinted = 2; this.say(HINT[this.n], 9); }
      let top = 0; const who = { x: m.x, z: m.z, h: m.h }; for (const b of this.bots) { const r = b.update(dt, who, T); top = max(top, b.state === 'chase' ? 1 : b.meter); if (r === 'noticed') this.snd.notice(); if (r === 'seen') { this.seen++; this.snd.seen(); if (this.seen === 1) this.say('It has seen you. Break its line of sight, or crawl where it cannot fit.', 4.5); } if (r === 'lost') this.snd.lost(); if (r === 'caught') { this.caught(b); break; } }
      this.meter = top; const e = $('eye'); e.style.opacity = top > 0.03 ? 1 : 0; e.classList.toggle('seen', this.bots.some((b) => b.state === 'chase')); e.lastElementChild.style.strokeDasharray = `${top * 263.9} 400`;
      if (this.n === 3 && m.x > EXIT.x0 - 0.2 && m.x < EXIT.x1 + 0.2) { this.fx.white = max(0, min(1, (m.z + 2.6) / 2)); if (m.z > -0.55) { this.snd.out(); this.end(); } } else if (this.mode === 'play') this.fx.white = max(0, this.fx.white - dt * 2);
      this.fx.alert += ((this.bots.some((b) => b.state === 'chase') ? 0.55 : 0) - this.fx.alert) * min(1, dt * 4); this.fx.dark = max(0, this.fx.dark - dt * 2.2);
    } else if (this.mode === 'grab') { this.t0 += dt; const b = this.grab, e = Math.atan2(sin(atan2(-(b.x - m.x), -(b.z - m.z)) - m.yaw), cos(atan2(-(b.x - m.x), -(b.z - m.z)) - m.yaw)); m.yaw += e * min(1, dt * 7); m.pitch += (-0.12 - m.pitch) * min(1, dt * 7); this.fx.dark = min(0.72, max(0, this.t0 - 0.35) * 1.3); if (this.t0 > 1) { $('caughtT').textContent = this.n ? `You have ${this.n} of 3 breakers on, and they stay on.` : 'The counter found you.'; $('retry').textContent = this.n ? `Try again from breaker ${this.n}` : 'Try again'; this.show('caught', 'caught'); } }
    else if (this.mode === 'done') this.fx.white = 1;
    if (this.mode !== 'pause') this.move(dt);
    if (this.sayT > 0 && live && (this.sayT -= dt) <= 0) $('say').classList.remove('on');

    // lamps stutter on, then settle
    this.warm += dt; const w = this.warm, on = w >= 1.5 ? 1 : w < 0.2 ? 0 : (sin(w * 47) + sin(w * 31) > lerp(1.1, -1.9, w / 1.5) ? 1 : 0.06); if (this.u.uWarm.value !== on) u.uWarm.value = on;
    const G = u.uGlow.value, lit = (i, r, g, b, k) => G[i].set(r * k, g * k, b * k), base = this.cutIn > 0 || this.mode === 'title' ? 3 : this.n; for (let i = 1; i < 4; i++) { const k = i < base || (i === base && (w > 1.5 || this.warm >= 9)) ? 1 : i === base ? on : 0; lit(i, 1, 1.05, 0.9, 0.05 + 7.5 * k); const done = i <= this.n, p = 0.5 + 0.5 * sin(T * 4); lit(3 + i, 1, 0.34, 0.03, done ? 0.04 : i === this.n + 1 ? 0.7 + 2.2 * p : 0.3); lit(6 + i, 0.9, 1, 0.95, done ? 9 : 0.05); lit(14 + i, 1, done ? 1 : 0.42, done ? 0.95 : 0.06, done ? 3.4 * (i === this.n && w < 1.4 ? 1 + 1.6 * on : 1) : i === this.n + 1 ? 0.35 + 0.7 * p : 0.12); }
    lit(10, 1, 0.5, 0.16, 1.5); lit(13, 1, 0.96, 0.88, 17); lit(14, 1, 0.94, 0.82, m.lamp ? 10 : 0.05); lit(22, 1, 1, 1, 0.12); lit(23, 1, 0.5, 0.15, this.n >= 1 ? 3 : 0.5 + 0.4 * sin(T * 1.5));

    const pu = u.uPulse.value; if (u.uPulseK.value > 0) { pu.w += dt * 15; u.uPulseK.value = max(0, this.pk * (1 - pu.w / 26)); } this.R.sparkU.uAge.value += dt; this.R.sparks.visible = this.R.sparkU.uAge.value < 1.3; this.shake = max(0, (this.shake || 0) - dt * 2.4); this.fx.flash = max(0, this.fx.flash - dt * 3.2);
    const pf = R.haze.uniforms.uPuff.value; for (let i = 0; i < 4; i++) { const p = this.puffs[i]; if (!p) { pf[i].w = 0; continue; } p.t += dt; pf[i].set(p.x, p.y + p.t * 0.12, p.z, p.k * min(1, p.t * 6) * Math.exp(-p.t * 0.75)); } this.puffs = this.puffs.filter((p) => p.t < 7);
    const lift = this.d.shutter.v; u.uExit.value = lift; u.uDoorW.value = Math.pow(lift / EXIT.top, 1.25); this.pose(); const c = R.cam; c.updateMatrixWorld();
    u.uCap.value[0].set(m.x, m.z, 0.235, this.mode === 'title' ? 0 : m.h); const e = c.matrixWorld.elements; u.uTorchD.value.set(-e[8], -e[9], -e[10]).addScaledVector(new THREE.Vector3(e[0], e[1], e[2]), -0.02).normalize(); u.uTorchP.value.set(c.position.x + e[0] * 0.24 - e[4] * 0.2 - e[8] * 0.35, c.position.y + e[1] * 0.24 - e[5] * 0.2 - e[9] * 0.35, c.position.z + e[2] * 0.24 - e[6] * 0.2 - e[10] * 0.35); u.uTorch.value = this.mode !== 'title' && m.lamp ? 3.4 : 0;
    R.hands.visible = live || this.mode === 'pause' || this.mode === 'grab'; if (R.hands.visible && this.mode !== 'pause') this.hands.update(dt, c, { dx: live ? this.turn[0] : 0, dy: live ? this.turn[1] : 0, step: m.step, move: m.move, run: m.run, on: m.lamp, time: T, steady: set.steady });
    // the eye opens up in the dark and closes near the exit
    const L = sample(this.E.sky, c.position.x, c.position.y, c.position.z) * 2 + sample(this.E.exit, c.position.x, c.position.y, c.position.z) * 1.1 * u.uDoorW.value + 0.03 * this.n, want = max(0.72, min(1.5, 1.42 - 1.5 * L)); this.expo += (want - this.expo) * min(1, dt * 1.6); const F = R.final.uniforms; F.uExpo.value = this.expo * (1 + this.fx.flash * 0.45); F.uAlert.value = this.fx.alert; F.uDark.value = this.fx.dark; F.uWhite.value = this.fx.white;
    this.snd.update({ power: base, rolling: (this.rolling ? 0.6 : 0) + (abs(this.d.shutter.v - this.d.shutter.to) > 0.01 && !this.fell ? max(0.06, 0.5 - hypot(m.x - 6, m.z) / 50) : 0), meter: live ? this.meter : 0, bots: this.bots.map((b) => { if (b.state === 'off' || !live) return null; const dx = b.x - m.x, dz = b.z - m.z, d = hypot(dx, dz); return { v: b.v + 0.3, d, pan: (dx * cos(m.yaw) - dz * sin(m.yaw)) / max(d, 1), hot: b.state === 'chase' }; }) });
  }
  tick(t) {
    requestAnimationFrame((q) => this.tick(q)); const raw = (t - this.last) / 1000, dt = min(0.05, max(0.001, raw)); this.last = t; this.frame(dt); this.R.draw();
    // if frames stay slow, draw fewer pixels before the game starts to stutter
    if (this.mode === 'play' && raw < 0.4) { this.avg = lerp(this.avg || 0.016, raw, 0.04); if (this.avg > 0.026) this.slow += raw; else this.slow = max(0, this.slow - raw); if (this.slow > 3 && this.R.scale > 0.55) { this.R.scale *= 0.85; this.slow = 0; } }
    if (!$('fps').hidden) $('fps').textContent = `${(1 / (this.avg || 0.016)) | 0} frames a second\n${this.R.W} x ${this.R.H}\n${this.R.r.info.render.calls} batches\n${(this.R.r.info.render.triangles / 1000) | 0}k triangles`;
  }
}
const game = new Game(); if (dev) window.__game = game;
game.start().catch((e) => { console.error(e); $('loadT').textContent = /webgl|context/i.test(e.message) ? 'This game needs WebGL 2, which this browser has turned off or does not have.' : 'The game could not start: ' + e.message; });
