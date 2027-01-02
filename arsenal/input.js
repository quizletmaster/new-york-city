// Keyboard, mouse and touch, turned into one set of wishes: move, look, run, fire, aim.
export class Input {
  constructor(canvas, on) {
    this.c = canvas; this.on = on; this.k = {}; this.dx = this.dy = 0; this.stick = { x: 0, y: 0 }; this.live = false; this.speed = 1; this.fire = this.aim = this.press = false; this.hold = true; this.edge = 0;
    const $ = (i) => document.getElementById(i), typing = (e) => e.target.tagName === 'INPUT';
    addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey || e.altKey || typing(e)) return; const first = !this.k[e.code]; this.k[e.code] = true; if ((this.live && /^(Arrow|Space)/.test(e.code)) || (e.code === 'Tab' && on.tab())) e.preventDefault(); if (first) on.key(e.code, e); });
    addEventListener('keyup', (e) => { this.k[e.code] = false; on.lift?.(e.code); }); addEventListener('blur', () => this.clear());
    document.addEventListener('pointerlockchange', () => { const l = document.pointerLockElement === canvas; if (this.locked && !l && this.live) on.unlock(); this.locked = l; });
    addEventListener('mousemove', (e) => { if (!this.live || this.touch) return; const lim = (v) => Math.max(-180, Math.min(180, v)); if (this.locked || this.free) { this.dx += lim(e.movementX) * 0.0021 * this.speed * (this.fine || 1); this.dy += lim(e.movementY) * 0.0021 * this.speed * (this.fine || 1); } this.edge = this.free ? (e.clientX < innerWidth * 0.06 ? -1 : e.clientX > innerWidth * 0.94 ? 1 : 0) : 0; });
    canvas.addEventListener('mousedown', (e) => { if (!this.live || this.touch) return; if (!this.locked && !this.free) { this.lock(); return; } if (e.button === 0) { this.fire = true; this.press = true; } if (e.button === 2) this.aim = this.hold ? true : !this.aim; });
    addEventListener('mouseup', (e) => { if (e.button === 0) this.fire = false; if (e.button === 2 && this.hold) this.aim = false; }); canvas.addEventListener('contextmenu', (e) => e.preventDefault()); let wt = 0; canvas.addEventListener('wheel', (e) => { if (!this.live) return; e.preventDefault(); const t = performance.now(); if (t - wt > 140 && Math.abs(e.deltaY) > 2) { wt = t; on.wheel(Math.sign(e.deltaY)); } }, { passive: false });
    // left half of the screen is the stick, right half looks
    const st = $('stick'), nub = st.firstElementChild, ids = {}; canvas.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') return; this.useTouch(); if (!this.live) return; canvas.setPointerCapture?.(e.pointerId); const left = e.clientX < innerWidth * 0.45 && !Object.values(ids).some((q) => q.left); ids[e.pointerId] = { left, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }; if (left) { st.style.left = e.clientX + 'px'; st.style.top = e.clientY + 'px'; st.style.opacity = 1; } });
    const turn = (q, e) => { const f = this.speed * (this.fine || 1); this.dx += (e.clientX - q.x) * 0.0062 * f; this.dy += (e.clientY - q.y) * 0.0052 * f; q.x = e.clientX; q.y = e.clientY; };
    canvas.addEventListener('pointermove', (e) => { const q = ids[e.pointerId]; if (!q) return; if (q.left) { let x = (e.clientX - q.x0) / 50, y = (e.clientY - q.y0) / 50; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.stick = { x, y, l: Math.min(l, 1.6) }; nub.style.transform = `translate(${x * 50}px,${y * 50}px)`; } else turn(q, e); });
    const up = (e) => { const q = ids[e.pointerId]; if (!q) return; if (q.left) { this.stick = { x: 0, y: 0 }; st.style.opacity = 0; nub.style.transform = ''; } delete ids[e.pointerId]; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    // the fire button also looks, so you can track while shooting
    const fb = $('tFire'); let fq = null; fb.addEventListener('pointerdown', (e) => { e.preventDefault(); fb.setPointerCapture?.(e.pointerId); fq = { x: e.clientX, y: e.clientY }; this.fire = this.press = true; }); fb.addEventListener('pointermove', (e) => { if (fq) turn(fq, e); }); for (const n of ['pointerup', 'pointercancel']) fb.addEventListener(n, () => { fq = null; this.fire = false; });
    $('tAim').addEventListener('pointerdown', (e) => { e.preventDefault(); this.aim = !this.aim; $('tAim').classList.toggle('on', this.aim); }); for (const [id, f] of [['tLoad', 'reload'], ['tGuns', 'guns'], ['tDuck', 'duck'], ['tJump', 'jump'], ['tLamp', 'lamp'], ['tPause', 'pause']]) $(id).addEventListener('pointerdown', (e) => { e.preventDefault(); on[f](); });
    if (matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches) this.useTouch();
  }
  clear() { this.k = {}; this.fire = this.aim = this.press = false; this.edge = 0; this.dx = this.dy = 0; document.getElementById('tAim').classList.remove('on'); }
  useTouch() { if (this.touch) return; this.touch = true; document.body.classList.add('touch'); }
  lock() { if (this.touch || this.locked) return; const no = () => { this.free = true; this.on.free(); }; try { const p = this.c.requestPointerLock?.(); if (!this.c.requestPointerLock) no(); p?.then?.(() => { this.free = false; }); p?.catch?.(no); } catch (e) { no(); } }
  unlock() { if (document.pointerLockElement) document.exitPointerLock(); }
  read(dt) {
    const k = this.k, x = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0) + this.stick.x, z = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0) + this.stick.y, l = Math.max(1, Math.hypot(x, z)), t = (k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0) + this.edge;
    const o = { x: x / l, z: z / l, run: !!(k.ShiftLeft || k.ShiftRight) || this.stick.l > 1.35, dx: this.dx + t * 2.1 * dt, dy: this.dy, fire: this.fire, press: this.press, aim: this.aim }; this.dx = this.dy = 0; this.press = false; return o;
  }
}
