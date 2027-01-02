// Every sound is made in code. Each gun's shot is built sample by sample from a pressure wave, a crack, a body, a low
// thump and the noise of its own action, then played into the echo of the building. Nothing plays before the first click.
const { random, min, max, exp, sin, PI, tanh } = Math;
export class Sound {
  constructor() { this.on = true; this.A = null; this.shots = {}; }
  wake(guns) {
    if (!this.A) { try { const A = this.A = new (window.AudioContext || window.webkitAudioContext)(); this.M = A.createGain(); this.M.gain.value = this.on ? 0.6 : 0; const c = A.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 5; c.attack.value = 0.002; c.release.value = 0.14; this.M.connect(c); c.connect(A.destination);
      const n = A.sampleRate * 2, b = this.nz = A.createBuffer(1, n, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = random() * 2 - 1;
      // the building: a few hard early slaps off sheet metal, then a long dark tail
      this.verb = A.createConvolver(); const L = (A.sampleRate * 2.6) | 0, ir = A.createBuffer(2, L, A.sampleRate); for (const ch of [0, 1]) { const e = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < L; i++) { const t = i / A.sampleRate, k = 0.55 * exp(-t * 2.2) + 0.06; lp += ((random() * 2 - 1) - lp) * k; e[i] = lp * (exp(-t * 2.9) * 0.9 + exp(-t * 9) * 1.3) * min(1, t * 60); } for (const [t, g] of [[0.021, 0.8], [0.037, 0.6], [0.058, 0.7], [0.083, 0.45], [0.121, 0.4]]) { const o = ((t + ch * 0.0035) * A.sampleRate) | 0; for (let i = 0; i < 60; i++) e[o + i] += (random() * 2 - 1) * g * (1 - i / 60) * 2; } } this.verb.buffer = ir; const w = this.wet = A.createGain(); w.gain.value = 0.5; this.verb.connect(w); w.connect(this.M);
      const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = this.nz; s.loop = true; f.type = 'lowpass'; f.frequency.value = 130; g.gain.value = 0.045; s.connect(f); f.connect(g); g.connect(this.M); s.start(); const h = A.createGain(); h.gain.value = 0.007; for (const q of [50, 100.4]) { const o = A.createOscillator(); o.type = 'sawtooth'; o.frequency.value = q; const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; o.connect(lp); lp.connect(h); o.start(); } h.connect(this.M); this.hum = h; this.place(this.open); } catch (e) { this.A = null; return; } }
    if (this.A.state === 'suspended') this.A.resume(); if (guns && !this.made) { this.made = true; let t = 0; for (const g of guns) setTimeout(() => this.make(g), (t += 12)); }
  }
  make(d) {
    if (this.shots[d.id]) return this.shots[d.id]; const A = this.A, R = A.sampleRate, v = d.voice, q = d.quiet; return this.shots[d.id] = [0, 1, 2].map(() => {
      const N = (R * (0.30 + v.len * 1.2)) | 0, b = A.createBuffer(1, N, R), o = b.getChannelData(0); let l1 = 0, l2 = 0, l3 = 0, ph = 0, hp = 0, pv = 0; const jit = 0.94 + random() * 0.12, ring = [1730, 2610, 3940, 5480].map((f) => [f * (0.97 + random() * 0.06), 0.3 + random() * 0.7]), mt = 0.019 + random() * 0.004, mt2 = mt + 0.9 * min(0.045, 30 / d.rpm);
      for (let i = 0; i < N; i++) {
        const t = i / R, n = random() * 2 - 1; hp = n - pv; pv = n; const boom = t < 0.0009 ? sin((t / 0.0009) * PI) * 2.4 : t < 0.0026 ? -sin(((t - 0.0009) / 0.0017) * PI) * 1.5 : 0;
        const cut = 0.05 + 0.75 * exp(-t / (v.len * 0.20)); l1 += (n - l1) * cut; l2 += (l1 - l2) * min(1, cut * 1.5); l3 += (n - l3) * 0.06; ph += (2 * PI * v.body * jit * (0.34 + 0.9 * exp(-t * 26))) / R;
        let s = (q ? 0.35 : 1) * boom + hp * v.crack * 0.95 * exp(-t / 0.0034) + l2 * 2.5 * exp(-t / (v.len * 0.38)) + sin(ph) * v.low * 1.35 * exp(-t / (v.len * 0.55)) * min(1, t * 900) + l3 * 2.0 * v.low * exp(-t / (v.len * 0.9)); if (q) s = l2 * 2.1 * exp(-t / 0.045) + sin(ph) * 0.9 * exp(-t / 0.05) + hp * 0.20 * exp(-t / 0.010) + boom * 0.25;
        for (const [m, g] of [[mt, 0.7], [mt2, 1]]) if (t > m) { const u = t - m; let x = hp * 0.34 * exp(-u / 0.0022); for (const [f, k] of ring) x += sin(2 * PI * f * u) * 0.055 * k * exp(-u / 0.012); s += x * g * (q ? 1.15 : 0.55); }
        o[i] = tanh(s * (q ? 1.0 : 1.55)) * 0.92 * min(1, (N - i) / (R * 0.02));
      } return b; });
  }
  shot(d) { if (!this.A || !this.on) return; const A = this.A, B = this.make(d), s = A.createBufferSource(), g = A.createGain(), w = A.createGain(); s.buffer = B[(random() * 3) | 0]; s.playbackRate.value = 0.97 + random() * 0.06; g.gain.value = d.quiet ? 0.50 : 0.85; w.gain.value = (d.quiet ? 0.22 : 0.62) * d.voice.tail; s.connect(g); s.connect(w); g.connect(this.M); w.connect(this.verb); s.start(); }
  // someone else's gun, somewhere else: later, duller and quieter the further off it is, and muffled behind walls
  away(d, dist, pan, clear) {
    if (!this.A || !this.on) return; const A = this.A, B = this.make(d), t = A.currentTime + min(0.35, dist / 343), s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(), w = A.createGain(), k = (d.quiet ? 0.30 : 0.80) / (1 + dist * (d.quiet ? 0.16 : 0.075)); if (k < 0.012) return; if ((this.busy = (this.busy || []).filter((x) => x > A.currentTime)).length > 14) return; s.buffer = B[(random() * 3) | 0]; this.busy.push(t + s.buffer.duration); s.playbackRate.value = 0.94 + random() * 0.1; f.type = 'lowpass'; f.frequency.value = max(500, (clear ? 15000 : 2600) / (1 + dist * 0.045)); g.gain.value = k; w.gain.value = (clear ? 0.5 : 0.9) * d.voice.tail; s.connect(f); f.connect(g); if (A.createStereoPanner) { const p = A.createStereoPanner(); p.pan.value = max(-1, min(1, pan)); g.connect(p); p.connect(this.M); } else g.connect(this.M); g.connect(w); w.connect(this.verb); s.start(t);
  }
  foot(k, dist, pan) { const v = k / (1 + dist * 0.5); if (v < 0.07) return; this.hiss(400 + random() * 200, 0.9, 0.20 * v, 0.08, { pan, wet: 0.15 }); this.tone(74, 0.12 * v, 0.07, { type: 'sine', to: 48, pan, wet: 0.1 }); }
  whiz(pan) { this.hiss(3600 + random() * 1500, 1.6, 0.16, 0.10, { to: 1100, pan, wet: 0.1 }); this.hiss(7000, 0.8, 0.13, 0.012, { pan, wet: 0.1 }); }
  hurt(k) { this.tone(120, 0.55 * k, 0.16, { type: 'sine', to: 52, wet: 0 }); this.hiss(700, 0.7, 0.4 * k, 0.07, { wet: 0 }); }
  mark(kill, head) { this.hiss(head ? 5200 : 3600, 2.5, 0.20, 0.018, { wet: 0 }); this.tone(head ? 1900 : 1250, 0.07, 0.05, { type: 'sine', wet: 0 }); if (kill) { this.tone(620, 0.16, 0.16, { type: 'sine', at: 0.05, wet: 0 }); this.tone(930, 0.13, 0.24, { type: 'sine', at: 0.11, wet: 0.1 }); } }
  body(dist, pan) { const v = 1 / (1 + dist * 0.25); this.tone(68, 0.5 * v, 0.16, { type: 'sine', to: 40, pan }); this.hiss(340, 0.7, 0.45 * v, 0.16, { pan }); }
  // a struck iron bell for rounds; lower when it goes against you
  bell(good) { const f = good ? 392 : 262; for (const [k, v] of [[1, 0.24], [2.01, 0.13], [2.74, 0.08], [4.1, 0.05]]) this.tone(f * k, v, 1.5 / k ** 0.5, { type: 'sine', wet: 0.4 }); this.hiss(2400, 1, 0.12, 0.03); }
  beep(f = 660) { this.tone(f, 0.14, 0.10, { type: 'sine', wet: 0.1 }); }
  // indoors the building answers every shot; out in the open there is less to answer
  place(open) { this.open = open; if (this.wet) this.wet.gain.value = open ? 0.24 : 0.5; if (this.hum) this.hum.gain.value = open ? 0.0012 : 0.007; }
  mute(m) { this.on = !m; if (this.A) this.M.gain.setTargetAtTime(m ? 0 : 0.6, this.A.currentTime, 0.04); }
  out(g, pan, wet) { const A = this.A; if (pan && A.createStereoPanner) { const p = A.createStereoPanner(); p.pan.value = max(-1, min(1, pan)); g.connect(p); p.connect(this.M); } else g.connect(this.M); if (wet) { const w = A.createGain(); w.gain.value = wet; g.connect(w); w.connect(this.verb); } }
  tone(f, v, d, o = {}) { if (!this.A || !this.on) return; const A = this.A, t = A.currentTime + (o.at || 0), s = A.createOscillator(), g = A.createGain(); s.type = o.type || 'triangle'; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + (o.a || 0.001)); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(g); this.out(g, o.pan, o.wet ?? 0.25); s.start(t); s.stop(t + d + 0.02); }
  hiss(f, q, v, d, o = {}) { if (!this.A || !this.on) return; const A = this.A, t = A.currentTime + (o.at || 0), s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(); s.buffer = this.nz; b.type = o.type || 'bandpass'; b.frequency.setValueAtTime(f, t); if (o.to) b.frequency.exponentialRampToValueAtTime(o.to, t + d); b.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + (o.a || 0.001)); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b); b.connect(g); this.out(g, o.pan, o.wet ?? 0.25); s.start(t, random()); s.stop(t + d + 0.02); }
  // a piece of metal touching another: a short tick and a few ringing notes
  clack(v, lo = 1, at = 0) { this.hiss(3400 * lo, 0.9, v, 0.022, { at }); this.hiss(1200 * lo, 1.2, v * 0.8, 0.045, { at: at + 0.002 }); for (const f of [980, 1870, 3120, 4650]) this.tone(f * lo * (0.96 + random() * 0.08), v * 0.10, 0.03 + random() * 0.04, { at, type: 'sine' }); }
  step(k) { this.hiss(420 + random() * 160, 0.9, 0.16 * k, 0.09); this.hiss(1900, 0.7, 0.04 * k, 0.05, { at: 0.03 }); this.tone(72, 0.13 * k, 0.08, { type: 'sine', to: 46 }); }
  say(n, d) {
    const b = d?.id === 'rv50' ? 0.72 : d?.cat === 0 ? 0.86 : 1; switch (n) {
      case 'cloth': this.hiss(900 + random() * 500, 0.5, 0.05, 0.16, { a: 0.05 }); break; case 'draw': this.hiss(700, 0.5, 0.08, 0.2, { a: 0.05 }); this.clack(0.09, b, 0.16); break;
      case 'select': this.clack(0.16, 1.3); this.hiss(5200, 2, 0.08, 0.012); break; case 'dry': this.clack(0.26, 1.25); this.tone(2500, 0.03, 0.03); break; case 'last': this.clack(0.34, b * 0.9, 0.035); break;
      case 'release': this.clack(0.15, 1.35); break; case 'out': this.hiss(1500, 0.8, 0.16, 0.13, { to: 2600, a: 0.02 }); this.clack(0.12, b * 0.8, 0.06); break; case 'guide': this.hiss(1900, 0.8, 0.15, 0.10, { to: 1000, a: 0.01 }); break;
      case 'seat': this.clack(0.42, b * 0.82); this.tone(150, 0.3, 0.07, { type: 'sine', to: 80 }); break; case 'back': this.hiss(2200, 0.7, 0.2, 0.11, { to: 1300, a: 0.02 }); this.clack(0.34, b * 0.95, 0.10); break; case 'close': this.clack(0.5, b * 0.88); this.clack(0.28, b * 1.1, 0.022); this.tone(190, 0.24, 0.06, { type: 'sine', to: 90 }); break;
      case 'light': this.hiss(4200, 2, 0.12, 0.014); break; case 'magfloor': this.clack(0.2, 0.55); this.hiss(500, 0.8, 0.2, 0.08); this.clack(0.1, 0.6, 0.13); break; case 'duck': this.hiss(620, 0.8, 0.07, 0.13); break;
    }
  }
  tink(v, pan, len) { const f = 5200 - len * 42000; for (const k of [1, 1.52, 2.31]) this.tone(f * k * (0.97 + random() * 0.06), (0.045 * v) / k, 0.10 + random() * 0.1, { type: 'sine', pan, wet: 0.3 }); this.hiss(6200, 1.5, 0.03 * v, 0.012, { pan }); }
  hit(type, dist, pan) { const v = 0.55 / (1 + dist * 0.22), at = dist / 343; if (type === 'metal') { const f = 700 + random() * 900; for (const k of [1, 1.47, 2.09, 2.83]) this.tone(f * k, (0.11 * v) / k, 0.22 + random() * 0.3, { at, type: 'sine', pan, wet: 0.5 }); this.hiss(3000, 0.8, 0.34 * v, 0.03, { at, pan }); if (random() < 0.16) this.tone(2600 + random() * 1600, 0.05 * v, 0.5, { at: at + 0.02, type: 'sine', to: 900, pan, wet: 0.9, a: 0.02 }); } else if (type === 'stone') { this.hiss(1500, 0.6, 0.5 * v, 0.06, { at, pan }); this.hiss(4200, 0.7, 0.14 * v, 0.18, { at: at + 0.02, pan }); } else { this.hiss(480, 0.8, 0.6 * v, 0.07, { at, pan }); this.tone(130, 0.25 * v, 0.06, { at, type: 'sine', pan }); } }
}
