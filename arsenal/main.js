// Cold Bore: a shooter that is all about the guns. Rules, screens and the frame loop.
import * as THREE from 'three';
import { buildLevel, BREAKERS, ROWS, rowX, EXIT, ROOMS } from './level.js';
import { solveLight, sample } from './field.js';
import { Space } from './space.js';
import { Trace } from './trace.js';
import { Render, mesh, byRoom } from './render.js';
import { Weapons } from './weapons.js';
import { GUNS, CATS } from './guns.js';
import { Fx } from './fx.js';
import { Sound } from './sound.js';
import { Input } from './input.js';
const $ = (i) => document.getElementById(i), { PI, sin, cos, min, max, abs, hypot, exp, tan } = Math, V3 = THREE.Vector3, lerp = (a, b, t) => a + (b - a) * t, args = new URLSearchParams(location.search), dev = args.has('dev');
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('coldbore.' + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('coldbore.' + k, JSON.stringify(v)); } catch (e) { /* private window: nothing is kept */ } } };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, set = { quality: 'low', sound: true, steady: calm, sens: 100, hold: true, gun: 0, ...store.get('set', {}) }; if (args.get('quality') in { low: 1, high: 1 }) set.quality = args.get('quality'); if (!GUNS[set.gun]) set.gun = 0;

class Game {
  async start() {
    const bar = $('load').querySelector('b'), step = async (p, t) => { bar.style.width = p + '%'; $('loadT').textContent = t; await new Promise((r) => setTimeout(r, 20)); };
    await step(8, 'Opening the building'); const L = this.L = buildLevel(); this.space = new Space(L.solids); const T = this.trace = new Trace();
    await step(22, 'Letting the light in'); this.E = solveLight(L);
    await step(40, 'Painting the walls'); const R = this.R = new Render($('c')); await R.load(); this.u = R.u; T.add(L.W);
    for (const m of byRoom(mesh(L.W, R.solid), ROOMS)) R.scene.add(m); const cut = mesh(L.C, R.cut); cut.userData.noShadow = true; R.scene.add(cut);
    // the power is on and every door is up
    const where = { shutter: [0, EXIT.top, 0], d2: 'up', d3: 'up', gate: 'up' }; this.fan = null; for (const id in L.dyn) { const q = L.dyn[id], g = new THREE.Group(), w = where[id]; let x = q.x, y = q.y; if (w === 'up') { y = q.up; q.solid.on = false; } else if (w) y = w[1]; const row = /^(row|wheel)(\d)/.exec(id); if (row) { x = rowX(+row[2], ROWS.open) + ROWS.w / 2; if (q.solid) { q.solid.b[0] = x - ROWS.w / 2; q.solid.b[3] = x + ROWS.w / 2; } } g.add(mesh(q.k, R.solid)); if (q.c?.verts) { const m = mesh(q.c, R.cut); m.userData.noShadow = true; g.add(m); } g.position.set(x, y, q.z); if (id === 'lattice') { g.scale.x = 0.1; g.position.x += 0.62; q.solid.on = false; } if (/^lever/.test(id)) g.rotation.x = 2.6; if (id === 'yard' || id === 'fan') g.userData.noShadow = true; else if (id !== 'lattice') T.add(q.k, x, y, q.z); R.scene.add(g); if (id === 'fan') this.fan = g; } L.W = L.C = null;
    await step(50, 'Laying out the guns'); T.build(); this.w = new Weapons(R, { say: (n) => this.snd.say(n, this.w.g?.def), shot: (g, a) => this.shot(g, a), change: () => this.ammo(), drop: () => setTimeout(() => this.snd.say('magfloor'), 420) }); this.snd = new Sound(); this.snd.on = set.sound; let n = 0; await this.w.load(() => { bar.style.width = 50 + ++n * 5 + '%'; }); this.w.pick(set.gun, true);
    this.fx = new Fx(R, T, this.w); this.fx.onTink = (p, v, l) => this.snd.tink(v / (1 + hypot(p.x - this.me.x, p.z - this.me.z) * 0.4), this.pan(p), l);
    this.me = { x: 2.2, z: -14.6, yaw: 0.25, pitch: 0.01, h: 1.75, eye: 1.64, duck: false, lamp: true, vx: 0, vz: 0, step: 0, move: 0 }; this.time = 0; this.expo = 1; this.slow = 0; this.last = -1; this.seen = 0; this.acc = 0; this.peak = 0;
    this.in = new Input($('c'), { key: (c, e) => this.key(c, e), tab: () => this.mode === 'play' || this.mode === 'guns', wheel: (s) => this.swap((this.target() + s + 6) % 6), reload: () => this.load(), guns: () => this.guns(), duck: () => this.duck(), lamp: () => this.lamp(), pause: () => this.pause(), unlock: () => this.pause(), free: () => this.say('This page cannot capture the mouse. Move it to look, and rest at an edge to keep turning.', 6) }); this.in.speed = set.sens / 100; this.in.hold = set.hold; this.lists(); this.wire();
    await step(84, 'Polishing'); R.setQuality(set.quality); R.setField(this.E, 3, 0); this.u.uWarm.value = 0; this.u.uDoorW.value = 1; this.u.uExit.value = EXIT.top; this.u.uLampA.value.multiplyScalar(0.5); R.haze.uniforms.uDense.value = 0.024; R.haze.uniforms.uGain.value = 0.27; this.glow(); R.resize(true);
    R.capture([[6.4, 1.5, -3.6], [-1.5, 1.5, -6.5], [-9, 1.5, -7], [2.2, 1.6, -15.5], [2.5, 1.5, -24], [-9, 1.5, -15.9], [-16.5, 1.5, -23.5], [-5, 1.5, -28.8], [11, 1.5, -15], [15.5, 1.5, -24], [11, 1.5, -35]].map(([x, y, z]) => { const p = { x, z }; this.space.push(p, 0.4, 1.9); return [p.x, y, p.z]; }));
    this.title(); this.frame(0.016); R.draw(); await step(100, 'Ready'); window.__up = true; $('load').classList.add('gone'); this.last = performance.now(); if (!dev || args.has('run')) requestAnimationFrame((t) => this.tick(t));
  }
  glow() { const G = this.u.uGlow.value, lit = (i, r, g, b, k) => G[i].set(r * k, g * k, b * k); for (let i = 1; i < 4; i++) { lit(i, 1, 1.05, 0.9, 7.5); lit(3 + i, 1, 0.34, 0.03, 0.04); lit(6 + i, 0.9, 1, 0.95, 9); lit(14 + i, 1, 1, 0.95, 3.4); } lit(10, 1, 0.5, 0.16, 1.5); lit(13, 1, 0.96, 0.88, 17); lit(22, 1, 1, 1, 0.12); lit(23, 1, 0.5, 0.15, 3); void BREAKERS; }

  // ---- screens ----------------------------------------------------------------------------------------------
  hide() { for (const i of ['title', 'pause', 'guns']) $(i).hidden = true; }
  title() { this.mode = 'title'; this.hide(); $('title').hidden = false; $('hud').classList.add('off'); $('touch').hidden = true; const wide = innerWidth > innerHeight; this.w.stage = { y: 2.56, x: -0.05, x0: -0.05, vx: 0, vy: 0, z: 0.5, zoom: 0.5, in: 0.4, auto: false, title: true, roll: -0.10, w: wide ? 0.66 : 0.8, cx: wide ? 0.30 : 0.05, cy: wide ? 0.40 : 0.62 }; }
  play() { const first = this.mode === 'title'; this.mode = 'play'; this.hide(); this.w.stage = null; if (this.pickTo !== undefined) { this.w.pick(this.pickTo, 'up'); this.pickTo = undefined; } else if (first) this.w.pick2 = 0; if (first) { this.w.up = 0; this.snd.say('draw', this.w.g.def); } $('hud').classList.remove('off'); $('touch').hidden = false; this.in.live = true; this.in.clear(); $('c').focus({ preventScroll: true }); this.in.lock(); this.snd.wake(GUNS); this.ammo(); if (first && !this.told) { this.told = true; this.say(this.in.touch ? 'Guns opens the arsenal. Tap a name to swap.' : 'Tab opens the arsenal. Keys 1 to 6 swap guns, X turns one over in your hands.', 7); } }
  show(id) { this.mode = id; this.in.live = false; this.in.clear(); this.in.unlock(); this.hide(); $('hud').classList.add('off'); $('touch').hidden = true; $(id).hidden = false; }
  pause() { if (this.mode === 'play') { this.show('pause'); $('resume').focus({ preventScroll: true }); } }
  guns() { if (this.mode !== 'play' && this.mode !== 'title') return; this.from = this.mode; this.show('guns'); this.snd.wake(GUNS); this.pickTo = undefined; this.view(this.target(), true); }
  // the arsenal screen: pick a gun, turn it in the light
  view(i, first) { const w = this.w; if (w.i !== i) w.pick(i, true); else if (first) w.pick(i, true); w.next = null; w.act = null; w.a = 0; const q = w.stage && !w.stage.title ? w.stage : null; w.stage = { y: q ? q.y : 1.10, x: q ? q.x : 0.14, x0: 0.14, vx: 0, vy: q ? q.vy : 0, z: 0, zoom: 0, in: 0, auto: !calm, w: undefined }; this.seat(); this.pickTo = i; const d = GUNS[i]; $('gName').textContent = d.name; $('gMaker').textContent = d.maker; $('gNote').textContent = d.note; $('gCal').textContent = d.cal; $('gMag').textContent = d.rounds; $('gRpm').textContent = d.modes.length > 1 ? `${d.rpm} a minute` : 'One per pull'; $('take').textContent = `Take the ${d.name}`; document.querySelectorAll('#rack button').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.g === i)); if (!first) this.snd.say('draw', d); if (first || document.activeElement?.closest?.('#rack')) document.querySelector(`#rack button[data-g="${i}"]`)?.focus({ preventScroll: true }); }
  // fit the gun into the part of the screen the words leave free
  seat() { const s = this.w.stage; if (!s || s.title) return; const b = $('stage').getBoundingClientRect(), W = innerWidth, H = innerHeight; if (!b.width) return; s.cx = ((b.left + b.right) / W) - 1; s.cy = 1 - (b.top + b.bottom) / H; s.w = (b.width / W) * 0.96; s.h = (b.height / H) * 0.90; }
  lists() {
    for (const [id, tag] of [['rack', 1], ['strip', 0]]) $(id).innerHTML = CATS.map((c, k) => `<div><h3>${c}</h3>${GUNS.map((g, i) => (g.cat === k ? `<button type="button" data-g="${i}"${tag ? '' : ' tabindex="-1"'}><kbd class="mouse">${i + 1}</kbd><span>${g.name}</span></button>` : '')).join('')}</div>`).join('');
    $('rack').onclick = (e) => { const b = e.target.closest('button'); if (b) this.view(+b.dataset.g); }; $('rack').ondblclick = (e) => { if (e.target.closest('button')) this.take(); }; $('strip').addEventListener('pointerdown', (e) => { const b = e.target.closest('button'); if (b) { e.preventDefault(); this.swap(+b.dataset.g); } });
  }
  take() { set.gun = this.w.i; store.set('set', set); this.play(); }
  target() { return this.w.next ? this.w.next.i : this.w.i; }
  swap(i) { if (this.mode === 'guns') return this.view(i); if (this.mode !== 'play' || i === this.target()) { this.strip(); return; } this.prev = this.w.i; this.w.pick(i); set.gun = i; store.set('set', set); this.strip(); }
  strip() { const t = this.target(); document.querySelectorAll('#strip button').forEach((b) => b.classList.toggle('on', +b.dataset.g === t)); $('strip').classList.add('on'); this.stripT = 1.7; }
  ammo() { const w = this.w, g = w?.g; if (!g || g.n === undefined) return; $('aName').textContent = g.def.name; $('aN').textContent = g.n; $('aMode').textContent = g.def.modes[g.mode]; $('ammo').classList.toggle('low', g.n <= Math.ceil(g.def.rounds * 0.25)); $('ammo').classList.toggle('none', g.n === 0); }
  say(t, s = 5) { const e = $('say'); this.sayT = t ? s : 0; if (t) e.textContent = t; e.classList.toggle('on', !!t); }
  load() { if (this.mode === 'play' && !this.w.reload() && !this.w.act && !this.w.next && this.w.g.n > this.w.d.rounds) this.say('Already full.', 1.3); }
  key(c, e) {
    const num = /^(Digit|Numpad)([1-6])$/.exec(c);
    if (this.mode === 'play') { if (num) this.swap(num[2] - 1); else if (c === 'KeyR') this.load(); else if (c === 'KeyX' || c === 'KeyI') this.w.inspect(); else if (c === 'KeyB' || c === 'KeyV') { if (!this.w.toggle()) this.say(`The ${this.w.d.name} fires one round per pull.`, 2); } else if (c === 'KeyF') this.lamp(); else if (c === 'KeyC') this.duck(); else if (c === 'KeyQ' && this.prev !== undefined) this.swap(this.prev); else if (c === 'Tab') this.guns(); else if (c === 'Escape' || c === 'KeyP') this.pause(); }
    else if (this.mode === 'guns') { if (num) this.view(num[2] - 1); else if (c === 'Tab') this.take(); else if (c === 'Escape') { this.from === 'title' ? this.title() : this.take(); } else if (/^Arrow(Up|Down)$/.test(c)) { e.preventDefault(); const i = (this.w.i + (c === 'ArrowDown' ? 1 : 5)) % 6; this.view(i); document.querySelector(`#rack button[data-g="${i}"]`).focus(); } else if (/^Arrow(Left|Right)$/.test(c)) { this.w.stage.auto = false; this.w.stage.vy = c === 'ArrowLeft' ? -2.4 : 2.4; } else if (c === 'Enter' && e.target.closest?.('#rack')) { e.preventDefault(); this.take(); } }
    else if (this.mode === 'pause' && c === 'KeyP') this.play(); if (c === 'KeyM') this.mute(); if (c === 'Backquote') $('fps').hidden = !$('fps').hidden;
  }
  duck() { const m = this.me; if (this.mode !== 'play') return; if (m.duck && this.space.low(m.x, m.z, 0.26, 1.75)) { this.say('There is no room to stand here.', 1.6); return; } m.duck = !m.duck; this.snd.say('duck'); $('tDuck').classList.toggle('on', m.duck); }
  lamp() { if (!this.w.g.info.lamp) { this.say(`The ${this.w.d.name} has no light.`, 1.8); return; } this.me.lamp = !this.me.lamp; this.snd.say('light'); }
  mute() { set.sound = !set.sound; this.snd.mute(!set.sound); this.labels(); }
  labels() { const q = set.quality === 'high' ? 'Sharp' : 'Smooth'; $('qual').textContent = 'Picture: ' + q; $('pQual').textContent = q; $('pSnd').textContent = set.sound ? 'On' : 'Off'; $('pBob').textContent = set.steady ? 'Steady' : 'Normal'; $('pAim').textContent = set.hold ? 'Hold' : 'Press once'; $('sens').value = set.sens; store.set('set', set); }
  wire() {
    const q = () => { set.quality = set.quality === 'high' ? 'low' : 'high'; this.R.scale = 1; this.R.setQuality(set.quality); this.labels(); }; $('qual').onclick = q; $('pQual').onclick = q; $('pSnd').onclick = () => this.mute(); $('pBob').onclick = () => { set.steady = !set.steady; this.labels(); }; $('pAim').onclick = () => { set.hold = this.in.hold = !set.hold; this.labels(); }; $('sens').oninput = (e) => { set.sens = +e.target.value; this.in.speed = set.sens / 100; store.set('set', set); };
    $('start').onclick = () => this.play(); for (const i of ['tArs', 'pGuns']) $(i).onclick = () => { if (this.mode === 'pause') this.mode = 'play'; this.guns(); }; $('resume').onclick = () => this.play(); $('take').onclick = () => this.take(); document.addEventListener('visibilitychange', () => { if (document.hidden) this.pause(); }); addEventListener('resize', () => { this.seat(); if (this.w.stage?.title) this.title(); });
    // turn the gun by dragging, lean in with the wheel or a pinch
    const s = $('stage'), ids = new Map(); let gap = 0; s.addEventListener('pointerdown', (e) => { s.setPointerCapture(e.pointerId); ids.set(e.pointerId, [e.clientX, e.clientY]); const st = this.w.stage; if (st) { st.held = true; st.auto = false; } gap = 0; }); s.addEventListener('pointermove', (e) => { const p = ids.get(e.pointerId), st = this.w.stage; if (!p || !st) return; if (ids.size === 1) { const k = 0.0085 * (1 - st.z * 0.5), dx = (e.clientX - p[0]) * k, dy = (e.clientY - p[1]) * k; st.y += dx; st.x = max(-1.1, min(1.1, st.x + dy)); st.vy = lerp(st.vy, dx / 0.016, 0.35); st.vx = lerp(st.vx, dy / 0.016, 0.35); } p[0] = e.clientX; p[1] = e.clientY; if (ids.size === 2) { const [a, b] = [...ids.values()], g = hypot(a[0] - b[0], a[1] - b[1]); if (gap) st.zoom = max(0, min(1, st.zoom + (g - gap) * 0.006)); gap = g; } });
    for (const n of ['pointerup', 'pointercancel']) s.addEventListener(n, (e) => { ids.delete(e.pointerId); gap = 0; if (!ids.size && this.w.stage) this.w.stage.held = false; }); s.addEventListener('wheel', (e) => { e.preventDefault(); const st = this.w.stage; if (st) st.zoom = max(0, min(1, st.zoom - Math.sign(e.deltaY) * 0.16)); }, { passive: false }); this.labels();
  }

  // ---- shooting ------------------------------------------------------------------------------------------------
  shot(g, a) { const d = g.def, c = this.R.cam, dir = this.w.line(new V3(), this.cone()); this.snd.shot(d); const h = this.fx.shot(g, dir, c.position); if (h) { const l = h.p.distanceTo(c.position); this.snd.hit(h.p.type, l, this.pan(h.p)); } this.acc = min(1, this.acc + 0.25 + d.view * 12); this.ammo(); void a; }
  cone() { const w = this.w, d = w.d, m = this.me, a = w.a; return lerp((d.pistol ? 0.016 : d.cat === 1 ? 0.018 : 0.020) * (m.duck ? 0.7 : 1) + m.move * 0.016 + w.spread * 0.020, 0.0005 + w.spread * 0.0016, a * a); }
  pan(p) { const m = this.me, dx = p.x - m.x, dz = p.z - m.z, l = max(1, hypot(dx, dz)); return ((dx * cos(m.yaw) - dz * sin(m.yaw)) / l) * 0.8; }

  walk(dt, w) {
    const m = this.me, W = this.w; m.yaw -= w.dx; m.pitch -= w.dy; W.back.y = max(0, W.back.y - max(0, w.dy) * 1); // pulling down against the climb counts as correcting it
    const e = 1 - exp(-dt * 30), ky = W.view.y * e, kx = W.view.x * e; W.view.y -= ky; W.view.x -= kx; m.pitch += ky; m.yaw += kx; W.back.y += ky * 0.62; W.back.x += kx * 0.62; if (W.cyc > 0.11) { const r = 1 - exp(-dt * 7.5); m.pitch -= W.back.y * r; m.yaw -= W.back.x * r; W.back.y *= 1 - r; W.back.x *= 1 - r; } m.pitch = max(-1.4, min(1.4, m.pitch));
    const aiming = W.a > 0.2, fast = w.run && !m.duck && !aiming && !w.fire && w.z < 0.3, sp = m.duck ? 1.55 : fast ? 4.9 : aiming ? 1.9 : 3.0, s = sin(m.yaw), c = cos(m.yaw), tx = (w.x * c + w.z * s) * sp, tz = (-w.x * s + w.z * c) * sp, k = 1 - exp(-dt * 11); m.vx += (tx - m.vx) * k; m.vz += (tz - m.vz) * k;
    const H = m.duck ? 1.0 : 1.75, x0 = m.x, z0 = m.z, n = max(1, Math.ceil((hypot(m.vx, m.vz) * dt) / 0.1)); for (let i = 0; i < n; i++) { m.x += (m.vx * dt) / n; m.z += (m.vz * dt) / n; this.space.push(m, 0.3, H); } const v = hypot(m.x - x0, m.z - z0) / max(dt, 1e-3);
    m.h += ((m.duck ? 1.0 : 1.75) - m.h) * (1 - exp(-dt * 12)); m.eye += ((m.duck ? 0.86 : 1.64) - m.eye) * (1 - exp(-dt * 11)); m.move += (min(1, v / 2.9) - m.move) * (1 - exp(-dt * 8)); m.run = fast && v > 3.2; const a = m.step; m.step += v * dt * (m.duck ? 0.85 : fast ? 0.52 : 0.68); if (v > 0.4 && (a | 0) !== (m.step | 0)) this.snd.step(m.duck ? 0.35 : fast ? 1.3 : 0.8);
  }
  pose() {
    const c = this.R.cam, m = this.me; if (this.w.stage?.title) { c.position.set(2.5, 1.5, -13.6); c.rotation.set(0.02, 0.05, 0); return; }
    const a = m.step * PI, k = m.move * (set.steady ? 0 : 1) * (m.duck ? 0.6 : 1) * (1 - this.w.a * 0.7), bx = cos(a) * 0.016 * k, by = -abs(sin(a)) * 0.028 * k, q = this.acc * (set.steady ? 0 : 1) * 0.0022; c.position.set(m.x + cos(m.yaw) * bx, m.eye + by, m.z - sin(m.yaw) * bx); c.rotation.set(m.pitch - by / 7 + sin(this.time * 71) * q, m.yaw + bx / 7 + sin(this.time * 59) * q, sin(this.time * 47) * q * 1.2);
  }
  // what light falls on the gun: how bright the room is here, and where from
  lightGun(dt) {
    const R = this.R, g = R.gu, c = R.cam, e = c.matrixWorld.elements, p = c.position, st = this.w.stage, E = this.E, u = this.u, at = (F) => sample(F, p.x, p.y, p.z), sky = at(E.sky), ex = at(E.exit), la = at(E.lamps[0]) + at(E.lamps[1]) + at(E.lamps[2]) + at(E.lamps[3]), X = new V3(e[0], e[1], e[2]), Y = new V3(e[4], e[5], e[6]), B = new V3(e[8], e[9], e[10]);
    const want = new V3().addScaledVector(u.uSkyA.value, sky).addScaledVector(u.uDoorA.value, ex).addScaledVector(u.uLampA.value, la); this.amb ||= want.clone(); this.amb.lerp(want, min(1, dt * 3)); const l = this.amb.dot(new V3(0.3, 0.6, 0.1)), k = st ? 1 : min(1.9, max(1.15, 0.95 + l * 0.9)), tint = this.amb.clone().divideScalar(max(l, 0.02)).lerp(new V3(1, 1, 1), 0.6);
    const dirs = st ? [[-0.55, 0.80, 0.42], [0.72, 0.42, -0.62]] : [[-0.42, 0.72, 0.52], [0.85, 0.45, -0.30]]; g.uKeyL.value.set(0, 0, 0).addScaledVector(X, dirs[0][0]).addScaledVector(Y, dirs[0][1]).addScaledVector(B, dirs[0][2]).normalize(); g.uRimL.value.set(0, 0, 0).addScaledVector(X, dirs[1][0]).addScaledVector(Y, dirs[1][1]).addScaledVector(B, dirs[1][2]).normalize(); g.uRight.value.copy(X); g.uUp.value.copy(Y);
    if (st) { g.uKeyC.value.set(1.0, 1.03, 1.09).multiplyScalar(st.title ? 1.5 : 2.0); g.uRimC.value.set(1.0, 0.76, 0.56).multiplyScalar(1.5); } else { g.uKeyC.value.copy(tint).multiplyScalar(k); g.uRimC.value.set(1, 0.86, 0.70).multiplyScalar(0.75 * k); } g.uAmb.value = 1; g.uStage.value = st ? 1 : 0; R.reflect(p, dt);
  }

  frame(dt) {
    const u = this.u, R = this.R, m = this.me, W = this.w, live = this.mode === 'play', T = (this.time += dt); u.uTime.value = T; u.uFanA.value = T * 1.15; this.fan.rotation.y = u.uFanA.value; let w = { dx: 0, dy: 0, x: 0, z: 0 };
    if (live) { this.in.fine = 1 - W.a * 0.45; w = this.in.read(dt); this.walk(dt, w); } this.acc = max(0, this.acc - dt * 5); this.pose(); R.cam.updateMatrixWorld();
    if (this.mode !== 'pause') { W.update(dt, { fire: w.fire, press: w.press, aim: w.aim, sprint: live && m.run, move: m.move, step: m.step, dx: w.dx, dy: w.dy, strafe: w.x, crouch: m.duck, light: m.lamp, steady: set.steady }); if (W.stage) R.cam.updateMatrixWorld(); } this.lightGun(dt); if (this.mode !== 'pause') this.fx.update(dt); if (this.sayT > 0 && live && (this.sayT -= dt) <= 0) $('say').classList.remove('on'); if (this.stripT > 0 && (this.stripT -= dt) <= 0) $('strip').classList.remove('on');
    // crosshair
    if (live) { const px = (tan(this.cone()) / tan((R.cam.fov * PI) / 360)) * innerHeight / 2, h = W.a < 0.45 && !W.busy && !m.run && !W.act ? 1 : 0, c = $('cross'); this.ch = lerp(this.ch ?? 0, h, min(1, dt * 16)); this.cp = lerp(this.cp ?? px, px, min(1, dt * 20)); c.style.opacity = this.ch; c.style.setProperty('--g', this.cp.toFixed(1) + 'px'); }
    const J = R.join.uniforms, back = W.stage ? 1 : 0; this.soft = lerp(this.soft ?? back, back, min(1, dt * 9)); J.uSoft.value = this.soft > 0.02 ? 0.020 * this.soft : 0; J.uVeil.value = this.soft * (W.stage?.title ? 0.72 : 0.80); R.hands.visible = true;
    u.uCap.value.set(m.x, m.z, 0.235, W.stage?.title ? 0 : m.h); const lp = W.g.info.lamp, on = lp && m.lamp && !W.stage && !W.next; if (on) { const p = W.toRoom(new V3(...lp).applyMatrix4(W.rig.matrixWorld)), k = tan((R.cam.fov * PI) / 360) / tan((R.handCam.fov * PI) / 360), q = R.cam.quaternion, d = W.dir.clone().applyQuaternion(q.clone().invert()); d.x *= k; d.y *= k; u.uTorchD.value.copy(d.normalize().applyQuaternion(q)); u.uTorchP.value.copy(p); u.uTorch.value = 46 * max(0, min(1, W.up * 2 - 1)); } else u.uTorch.value = 0;
    // the eye opens up in the dark, closes near the exit, and flinches at muzzle fire
    const c = R.cam.position, L = sample(this.E.sky, c.x, c.y, c.z) * 2 + sample(this.E.exit, c.x, c.y, c.z) * 1.1 + 0.09, want = W.stage ? 1.0 : max(0.66, min(1.3, 1.22 - 1.45 * L)); this.expo += (want - this.expo) * min(1, dt * (W.stage ? 6 : 1.8)); const F = R.final.uniforms; F.uExpo.value = this.expo; F.uAlert.value = F.uDark.value = F.uWhite.value = 0;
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
