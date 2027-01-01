// Every sound is made in code. Nothing plays until the first click.
const { random, min, max } = Math;
export class Sound {
  constructor() { this.on = true; this.A = null; }
  wake() {
    if (!this.A) { try { const A = this.A = new (window.AudioContext || window.webkitAudioContext)(); this.M = A.createGain(); this.M.gain.value = this.on ? 0.55 : 0; const c = A.createDynamicsCompressor(); this.M.connect(c); c.connect(A.destination);
      const n = A.sampleRate * 2, b = this.nz = A.createBuffer(1, n, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = random() * 2 - 1;
      this.verb = A.createConvolver(); const L = A.sampleRate * 2.2, ir = A.createBuffer(2, L, A.sampleRate); for (const ch of [0, 1]) { const e = ir.getChannelData(ch); for (let i = 0; i < L; i++) e[i] = (random() * 2 - 1) * (1 - i / L) ** 3.2; } this.verb.buffer = ir; const w = A.createGain(); w.gain.value = 0.28; this.verb.connect(w); w.connect(this.M);
      this.air = this.loop(130, 0.5, 0.05); this.hum = this.osc([50, 100.4], 0); this.bot = [this.osc([92, 139], 0, true), this.osc([84, 127], 0, true)]; this.roll = this.loop(210, 0.8, 0); this.scan = this.osc([1180], 0); } catch (e) { this.A = null; return; } }
    if (this.A.state === 'suspended') this.A.resume();
  }
  mute(m) { this.on = !m; if (this.A) this.M.gain.setTargetAtTime(m ? 0 : 0.55, this.A.currentTime, 0.05); }
  loop(f, q, v) { const A = this.A, s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(); s.buffer = this.nz; s.loop = true; b.type = 'lowpass'; b.frequency.value = f; b.Q.value = q; g.gain.value = v; s.connect(b); b.connect(g); g.connect(this.M); s.start(); return { g, b }; }
  osc(fs, v, pan) { const A = this.A, g = A.createGain(), b = A.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = 900; g.gain.value = v; const o = fs.map((f) => { const q = A.createOscillator(); q.type = fs.length > 1 ? 'sawtooth' : 'sine'; q.frequency.value = f; q.connect(b); q.start(); return q; }); b.connect(g); let p = null; if (pan && A.createStereoPanner) { p = A.createStereoPanner(); g.connect(p); p.connect(this.M); } else g.connect(this.M); return { g, o, p, fs }; }
  tone(f, v, d, o = {}) { if (!this.A || !this.on) return; const A = this.A, t = A.currentTime + (o.at || 0), s = A.createOscillator(), g = A.createGain(); s.type = o.type || 'triangle'; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + (o.a || 0.006)); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(g); g.connect(this.M); if (o.wet !== 0) g.connect(this.verb); s.start(t); s.stop(t + d + 0.05); }
  hiss(f, q, v, d, o = {}) { if (!this.A || !this.on) return; const A = this.A, t = A.currentTime + (o.at || 0), s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(); s.buffer = this.nz; b.type = o.type || 'bandpass'; b.frequency.setValueAtTime(f, t); if (o.to) b.frequency.exponentialRampToValueAtTime(o.to, t + d); b.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + (o.a || 0.004)); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b); b.connect(g); g.connect(this.M); if (o.wet !== 0) g.connect(this.verb); s.start(t, random()); s.stop(t + d + 0.05); }
  step(k) { this.hiss(420 + random() * 160, 0.9, 0.2 * k, 0.09); this.hiss(1900, 0.7, 0.05 * k, 0.05, { at: 0.03 }); this.tone(72, 0.16 * k, 0.08, { type: 'sine', to: 46 }); }
  lever() { this.hiss(2400, 1.2, 0.5, 0.05); this.tone(190, 0.5, 0.12, { to: 70, type: 'square' }); this.hiss(900, 0.8, 0.7, 0.16, { at: 0.08 }); this.tone(58, 0.7, 0.9, { at: 0.09, type: 'sine', to: 40 }); for (let i = 0; i < 6; i++) this.hiss(5200, 0.8, 0.14, 0.03, { at: 0.12 + random() * 0.5 }); [392, 523.3, 784].forEach((f, i) => this.tone(f, 0.11, 0.9, { at: 0.22 + i * 0.09, type: 'sine' })); }
  lamps() { for (let i = 0; i < 5; i++) { const at = 0.25 + i * 0.16 + random() * 0.1; this.tone(2600 + random() * 900, 0.03, 0.05, { at, type: 'square' }); this.hiss(3000, 2, 0.07, 0.04, { at }); } }
  wheel() { for (let i = 0; i < 9; i++) { this.hiss(1700, 3, 0.18, 0.03, { at: i * 0.085 }); this.tone(330 + (i % 2) * 40, 0.05, 0.04, { at: i * 0.085, type: 'square' }); } this.tone(523.3, 0.07, 0.4, { at: 0.05, type: 'sine' }); }
  thud(k = 1) { this.hiss(160, 0.8, 0.9 * k, 0.28); this.tone(62, 0.8 * k, 0.35, { to: 32, type: 'sine' }); this.hiss(1200, 0.6, 0.12 * k, 0.3, { at: 0.03 }); }
  slam() { this.hiss(2100, 0.6, 0.5, 0.5, { to: 300 }); this.thud(1.3); for (let i = 0; i < 6; i++) this.hiss(1500, 2, 0.16, 0.05, { at: 0.06 + i * 0.05 }); this.tone(210, 0.2, 1.4, { at: 0.5, to: 38, type: 'sawtooth' }); }
  notice() { this.tone(880, 0.13, 0.12, { type: 'square' }); this.tone(1175, 0.1, 0.16, { at: 0.1, type: 'square' }); }
  seen() { for (let i = 0; i < 3; i++) this.tone(740, 0.2, 0.13, { at: i * 0.16, type: 'sawtooth', to: 1100 }); }
  lost() { this.tone(660, 0.07, 0.2, { to: 440 }); }
  caught() { this.hiss(700, 0.7, 0.6, 0.4, { to: 120 }); [294, 247, 196].forEach((f, i) => this.tone(f, 0.18, 0.5, { at: 0.1 + i * 0.18, type: 'sawtooth' })); }
  out() { [262, 330, 392, 523.3, 659.3].forEach((f, i) => { this.tone(f, 0.12, 2.4, { at: i * 0.13, type: 'sine', a: 0.05 }); this.tone(f * 1.003, 0.06, 2.2, { at: i * 0.13, a: 0.05 }); }); this.hiss(500, 0.4, 0.15, 2.5, { a: 0.8, to: 2400 }); }
  crouch(d) { this.hiss(d ? 500 : 750, 0.8, 0.08, 0.12); }
  click() { this.hiss(3200, 2, 0.16, 0.025, { wet: 0 }); }
  nope() { this.tone(160, 0.14, 0.09, { type: 'square' }); }
  update(o) { // o: {power, rolling, bots:[{v, d, pan, hot}], meter}
    if (!this.A) return; const t = this.A.currentTime, s = (p, v, k = 0.08) => p.setTargetAtTime(v, t, k); s(this.hum.g.gain, 0.006 * o.power, 0.4); s(this.roll.g.gain, o.rolling * 0.5); o.bots.forEach((b, i) => { const q = this.bot[i], v = b ? max(0, 1 - b.d / 17) ** 2 * (0.02 + 0.05 * min(1, b.v / 2)) * (b.hot ? 1.5 : 1) : 0; s(q.g.gain, v); if (b) { q.o.forEach((z, k) => s(z.frequency, q.fs[k] * (0.7 + b.v * 0.22))); if (q.p) s(q.p.pan, b.pan * 0.8); } }); s(this.scan.g.gain, o.meter > 0.02 ? 0.012 + o.meter * 0.03 : 0, 0.03); s(this.scan.o[0].frequency, 500 + o.meter * 900, 0.03);
  }
}
