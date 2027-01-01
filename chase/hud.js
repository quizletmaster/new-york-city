// Everything drawn over the picture: bars, messages, the arrow at the edge of the screen, the map, and the title, pause and result pages.
const {min, max, abs, sin, cos, hypot, atan2, PI, round, ceil} = Math;
const $ = s => document.querySelector(s), set = (e, k, v) => { if (e[k] !== v) e[k] = v; };
const clock = t => `${t / 60 | 0}:${String(t % 60 | 0).padStart(2, '0')}`;
const SCALE = 3, PAD = 60;

export const hud = {
  show(on) { $('#hud').classList.toggle('off', !on); },
  bar(id, v) { $(id + ' i').style.transform = `scaleX(${max(0, min(1, v)).toFixed(3)})`; },
  progress(v, text) { this.bar('#load', v); set($('#msg'), 'textContent', text); },

  play(g) {
    this.bar('#cap', g.capture); set($('#pct'), 'textContent', round(g.capture * 100) + '%'); $('#cap').classList.toggle('on', g.lit);
    const hp = $('#hp'), h = g.heli.health, y = g.heli.pos.y; this.bar('#hp', h / 100); set(hp.querySelector('b'), 'textContent', String(h)); hp.classList.toggle('low', h <= 30);
    this.bar('#alt', (y - 12) / 63); set($('#alt b'), 'textContent', round(y) + ' m'); set($('#num'), 'textContent', 'Chase ' + g.level); set($('#time'), 'textContent', clock(g.time));
    const left = ceil(g.LOSE - g.lost); let t = '', c = '';
    if (g.state === 'landing') t = 'Emergency landing. Hold on.';
    else if (g.state === 'won') t = 'Got it. The car is pulling over.';
    else if (g.state === 'play') { if (g.lost > .7) { c = 'lost'; t = `Lost sight of the car<b>${left}</b>`; } else if (!g.lit && g.seen) t = `Too far for the light. Get within 70 m (${round(g.dist)} m)`; else if (g.lit && g.time < 7) t = 'Light is on it. Stay with the car.'; }
    const s = $('#say'); if (s.dataset.t !== t) { s.dataset.t = t; s.innerHTML = t; s.className = c; }
    set($('#edge'), 'hidden', !(g.heli.near > .12 && g.state === 'play')); $('#hurt').style.opacity = max(0, g.hurt).toFixed(2);
  },

  // points to where the car was last seen whenever that spot is not on the screen
  arrow(g, cam, V) {
    const A = $('#arrow'), L = g.last, W = innerWidth, H = innerHeight; if (g.state !== 'play') { set(A, 'hidden', true); return; }
    V.set(L.x, 1, L.z).applyMatrix4(cam.matrixWorldInverse); const back = V.z > -.5; let x = V.x, y = V.y;
    if (!back) { V.applyMatrix4(cam.projectionMatrix); x = V.x; y = V.y; if (abs(x) < .94 && abs(y) < .92) { set(A, 'hidden', true); return; } x *= W; y *= H; } else { const l = hypot(x, y) || 1; x /= l; y = y / l - .2; }
    const a = atan2(-y, x), mx = W / 2 - 58, bot = H / 2 - 62, topp = H / 2 - 200, dx = cos(a), dy = sin(a), k = min(mx / max(1e-3, abs(dx)), (dy > 0 ? bot : topp) / max(1e-3, abs(dy))), px = W / 2 + dx * k, py = H / 2 + dy * k;
    set(A, 'hidden', false); A.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`; A.firstChild.style.transform = `rotate(${(a * 180 / PI).toFixed(1)}deg)`;
    const b = A.lastChild; set(b, 'textContent', round(hypot(L.x - g.heli.pos.x, L.z - g.heli.pos.z)) + ' m'); b.style.transform = `translate(${(-dx * 58).toFixed(0)}px,${(-dy * 46).toFixed(0)}px)`;
  },

  plan(city) { const E = city.edge, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = (E.x1 - E.x0 + PAD * 2) * SCALE; c.height = (E.z1 - E.z0 + PAD * 2) * SCALE; g.scale(SCALE, SCALE); g.translate(PAD - E.x0, PAD - E.z0); city.drawMap(g); this.map = {c, x0: E.x0 - PAD, z0: E.z0 - PAD}; },
  mini(g) {
    if (!this.map) return; const cv = $('#mini canvas'), dpr = min(2, devicePixelRatio || 1), n = round((cv.clientWidth || 206) * dpr); if (cv.width !== n) cv.width = cv.height = n;
    const c = cv.getContext('2d'), R = 92, k = n / (R * 2), h = g.heli.pos, X = h.x - R, Z = h.z - R, at = p => [(p.x - X) * k, (p.z - Z) * k];
    c.fillStyle = '#1a2640'; c.fillRect(0, 0, n, n); c.drawImage(this.map.c, (X - this.map.x0) * SCALE, (Z - this.map.z0) * SCALE, R * 2 * SCALE, R * 2 * SCALE, 0, 0, n, n); c.fillStyle = '#0a183866'; c.fillRect(0, 0, n, n);
    c.lineWidth = 2 * dpr; c.strokeStyle = '#ffe45ccc'; c.beginPath(); c.arc(n / 2, n / 2, 70 * k, 0, 7); c.stroke(); // the reach of the light
    const L = at(g.last), e = 9 * dpr, x = max(e, min(n - e, L[0])), y = max(e, min(n - e, L[1]));
    if (g.seen) { c.save(); c.translate(x, y); c.rotate(-g.car.ry); c.fillStyle = '#ff1f8f'; c.strokeStyle = '#fff'; c.lineWidth = 2 * dpr; c.beginPath(); c.rect(-4.5 * dpr, -7 * dpr, 9 * dpr, 14 * dpr); c.fill(); c.stroke(); c.restore(); }
    else { c.strokeStyle = '#ff1f8f'; c.lineWidth = 3 * dpr; c.beginPath(); c.arc(x, y, (6 + 2 * sin(g.heli.time * 7)) * dpr, 0, 7); c.stroke(); }
    c.save(); c.translate(n / 2, n / 2); c.rotate(-g.heli.yaw); c.fillStyle = '#fff'; c.strokeStyle = '#0a1838'; c.lineWidth = 2 * dpr; c.beginPath(); c.moveTo(0, -11 * dpr); c.lineTo(7.5 * dpr, 9 * dpr); c.lineTo(0, 5 * dpr); c.lineTo(-7.5 * dpr, 9 * dpr); c.closePath(); c.fill(); c.stroke(); c.restore();
  },

  // ---- pages
  page(html, acts = {}) { const p = $('#page'); p.hidden = !html; p.className = ''; if (!html) return; p.innerHTML = html; for (const id in acts) $('#' + id).onclick = acts[id]; },
  title(go) { this.page(`<h1>Sky Unit</h1><p>A pink car is getting away. Hold your spotlight on it until the capture bar is full.</p><div class="row"><button id="go">Start</button></div><p class="line"><kbd>W</kbd> <kbd>S</kbd> fly &nbsp; <kbd>A</kbd> <kbd>D</kbd> turn &nbsp; <kbd>Q</kbd> <kbd>E</kbd> slide &nbsp; <kbd>Space</kbd> up &nbsp; <kbd>Shift</kbd> down &nbsp; drag to look</p>`, {go}); $('#go').focus({preventScroll: true}); },
  paused(go, again) { this.page(`<h2>Paused</h2><div class="row"><button id="go">Carry on</button><button id="again" class="alt">Restart this chase</button></div>`, {go, again}); },
  result(g, next) {
    const T = {won: ['Caught', 'The driver pulled over and everyone is fine.', 'Next chase'], escape: ['It got away', 'You lost sight of the car for ten seconds. Climb to see over the roofs, or cut the corner.', 'Try again'], damage: ['Safely down', 'Too many bumps. The helicopter needs a check before it flies again.', 'Try again']}[g.end];
    this.page(`<h2>${T[0]}</h2><p>${T[1]}</p><dl><div><dt>Chase</dt><dd>${g.level}</dd></div><div><dt>Time</dt><dd>${clock(g.time)}</dd></div><div><dt>Captured</dt><dd>${Math.floor(g.capture * 100)}%</dd></div><div><dt>Health</dt><dd>${g.heli.health}</dd></div></dl><div class="row"><button id="go">${T[2]}</button></div>`, {go: next});
  },
  fps(t) { const e = $('#fps'); e.hidden = !t; if (t) e.textContent = t; }, get fpsOn() { return !$('#fps').hidden; },
  keysDim(v) { $('#keys').classList.toggle('dim', v); },
};
