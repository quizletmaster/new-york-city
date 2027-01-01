// Keyboard, mouse and touch, turned into one set of wishes: move, look, run, crouch, use.
export class Input {
  constructor(canvas, on) {
    this.c = canvas; this.on = on; this.k = {}; this.dx = this.dy = 0; this.stick = { x: 0, y: 0 }; this.live = false; this.speed = 1;
    const $ = (i) => document.getElementById(i), typing = (e) => e.target.tagName === 'INPUT';
    addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey || e.altKey || typing(e)) return; const first = !this.k[e.code]; this.k[e.code] = true; if (this.live && /^(Arrow|Space|Tab)/.test(e.code)) e.preventDefault(); if (first) on.key(e.code, e); });
    addEventListener('keyup', (e) => { this.k[e.code] = false; }); addEventListener('blur', () => { this.k = {}; });
    document.addEventListener('pointerlockchange', () => { const l = document.pointerLockElement === canvas; if (this.locked && !l && this.live) on.unlock(); this.locked = l; });
    
    addEventListener('mousemove', (e) => { if (this.live && (this.locked || this.drag)) { const lim = (v) => Math.max(-180, Math.min(180, v)); this.dx += lim(e.movementX) * 0.0021 * this.speed; this.dy += lim(e.movementY) * 0.0021 * this.speed; } });
    canvas.addEventListener('mousedown', (e) => { if (!this.live || this.touch) return; if (this.locked) { if (e.button === 0) on.use(); } else { this.drag = true; this.lock(); } }); addEventListener('mouseup', () => { this.drag = false; });
    // left half of the screen is the stick, right half looks
    const st = $('stick'), nub = st.firstElementChild, ids = {};
    canvas.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') return; this.useTouch(); if (!this.live) return; canvas.setPointerCapture?.(e.pointerId); const left = e.clientX < innerWidth * 0.45 && !Object.values(ids).some((q) => q.left); ids[e.pointerId] = { left, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }; if (left) { st.style.left = e.clientX + 'px'; st.style.top = e.clientY + 'px'; st.style.opacity = 1; } });
    canvas.addEventListener('pointermove', (e) => { const q = ids[e.pointerId]; if (!q) return; if (q.left) { let x = (e.clientX - q.x0) / 50, y = (e.clientY - q.y0) / 50; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.stick = { x, y, l: Math.min(l, 1.6) }; nub.style.transform = `translate(${x * 50}px,${y * 50}px)`; } else { this.dx += (e.clientX - q.x) * 0.0062 * this.speed; this.dy += (e.clientY - q.y) * 0.0052 * this.speed; q.x = e.clientX; q.y = e.clientY; } });
    const up = (e) => { const q = ids[e.pointerId]; if (!q) return; if (q.left) { this.stick = { x: 0, y: 0 }; st.style.opacity = 0; nub.style.transform = ''; } delete ids[e.pointerId]; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    for (const [id, f] of [['tUse', 'use'], ['tDuck', 'duck'], ['tLamp', 'lamp'], ['tPause', 'pause']]) $(id).addEventListener('pointerdown', (e) => { e.preventDefault(); on[f](); });
    if (matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches) this.useTouch();
  }
  useTouch() { if (this.touch) return; this.touch = true; document.body.classList.add('touch'); }
  lock() { if (this.touch || this.locked) return; try { const p = this.c.requestPointerLock?.(); p?.catch?.(() => this.on.free()); } catch (e) { this.on.free(); } }
  unlock() { if (document.pointerLockElement) document.exitPointerLock(); }
  read(dt) {
    const k = this.k, x = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0) + this.stick.x, z = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0) + this.stick.y, l = Math.max(1, Math.hypot(x, z)), t = (k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0);
    const o = { x: x / l, z: z / l, run: !!(k.ShiftLeft || k.ShiftRight) || this.stick.l > 1.35, dx: this.dx + t * 2.1 * dt, dy: this.dy }; this.dx = this.dy = 0; return o;
  }
}
