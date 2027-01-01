// One shader lights every surface; a second one marches through the air for the shafts of light.
// Both use the same shadow pictures, so a shelf that blocks the light also cuts the shaft.

export const COMMON = /* glsl */`
precision highp sampler3D; precision highp sampler2DShadow;
#define PI 3.14159265
uniform sampler2DShadow uSkyMap, uDoorMap; uniform mat4 uSkyM, uDoorM; uniform vec3 uSkyL, uDoorL, uSkyC, uDoorC;
uniform sampler3D uField; uniform vec3 uFMin, uFInv, uSkyA, uDoorA, uLampA; uniform float uWarm, uDoorW;
uniform vec4 uFan; uniform float uFanA, uTime;
uniform vec4 uCap[3]; uniform vec4 uBotP[2], uBotD[2]; uniform vec3 uBotC[2]; uniform sampler2D uBotTex;

vec3 field(vec3 p) { vec4 f = texture(uField, (p - uFMin) * uFInv); return uSkyA * f.r + uDoorA * f.g * uDoorW + uLampA * (f.b + f.a * uWarm); }
float lit(sampler2DShadow m, mat4 M, vec3 p) { vec3 c = (M * vec4(p, 1.)).xyz; if (c.x < 0. || c.y < 0. || c.x > 1. || c.y > 1. || c.z > 1.) return 0.; return texture(m, c); }
// The big extractor fan turns in its skylight and chops the light below it
float blades(vec3 p) {
  float t = (uFan.y - p.y) / uSkyL.y; vec2 q = p.xz + uSkyL.xz * t - uFan.xz; float r = length(q); if (r > uFan.w * 1.5) return 1.;
  float a = fract((atan(q.x, q.y) - uFanA) * 5. / (2. * PI)); float soft = .05 + .012 * t;
  float b = smoothstep(.0, soft, a) * (1. - smoothstep(.5 - soft, .5, a)); return max(0., 1. - b) * (1. - smoothstep(uFan.w - .06, uFan.w, r)) * smoothstep(.15, .2, r);
}
// Soft shadows of the walkers: you and the two robots
float walkers(vec3 p, vec3 L) {
  float s = 1., l = length(L.xz); vec2 d = L.xz / l;
  for (int i = 0; i < 3; i++) {
    vec4 c = uCap[i]; if (c.w < .1) continue; vec2 v = c.xy - p.xz; float t = dot(v, d); if (t < .05) continue;
    float off = abs(v.x * d.y - v.y * d.x), y = (p.y + L.y / l * t) / c.w, k = .015 + .022 * t, w = c.z;
    if (i == 0) w *= y > .87 ? .5 : y > .82 ? .35 : y > .45 ? 1. : .8;
    s *= 1. - (1. - smoothstep(w - k, w + k, off)) * (1. - smoothstep(1. - k, 1. + k, y));
  }
  return s;
}
// A robot's lamp. It is cut off where its view is cut off, so what it lights is what it sees.
vec3 robots(vec3 p, out vec3 dir, out float amt) {
  vec3 sum = vec3(0.); dir = vec3(0., 1., 0.); amt = 0.;
  for (int i = 0; i < 2; i++) {
    if (uBotP[i].w < .01) continue; vec3 v = p - uBotP[i].xyz; float d = length(v.xz); if (d > uBotD[i].w + .5) continue; vec2 n = v.xz / max(d, 1e-3);
    float a = atan(n.x * uBotD[i].y - n.y * uBotD[i].x, dot(n, uBotD[i].xy)), u = a / uBotD[i].z * .5 + .5; if (u < 0. || u > 1.) continue;
    float lim = texture(uBotTex, vec2(u, (float(i) * 2. + .5 + smoothstep(.8, 1.12, p.y)) / 4.)).r, k = 1. - smoothstep(lim - .03, lim + .28, d);
    k *= smoothstep(0., .07, u) * smoothstep(1., .93, u) * (1. - smoothstep(.2 + d * .2, .36 + d * .34, abs(v.y + d * .07))) * uBotP[i].w * (1. - smoothstep(uBotD[i].w * .72, uBotD[i].w, d));
    k /= 1. + d * d * .035; if (k > amt) { amt = k; dir = normalize(-v); } sum += uBotC[i] * k;
  }
  return sum;
}`;

export const SURFACE_V = /* glsl */`
attribute vec3 aC; attribute vec4 aM; attribute vec2 aU, aS;
varying vec3 vP, vN, vL, vG, vC; varying vec4 vM; varying vec4 vU;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; vL = position; vG = normal; vC = aC; vM = aM; vU = vec4(aU, aS);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

export const SURFACE_F = COMMON + /* glsl */`
uniform sampler2D uNoise, uBump, uSigns; uniform vec3 uGlow[26]; uniform float uScale, uExit;
uniform vec3 uTorchP, uTorchD; uniform float uTorch; uniform vec4 uPulse; uniform float uPulseK; uniform vec4 uHot;
varying vec3 vP, vN, vL, vG, vC; varying vec4 vM; varying vec4 vU;

float ggx(float nh, float a) { float a2 = a * a, d = nh * nh * (a2 - 1.) + 1.; return a2 / (PI * d * d); }
vec3 shade(vec3 N, vec3 V, vec3 L, vec3 alb, float ro, vec3 F0) {
  float nl = dot(N, L); if (nl <= 0.) return vec3(0.); vec3 H = normalize(V + L); float nh = max(dot(N, H), 0.), nv = max(dot(N, V), .05), vh = max(dot(V, H), 0.), a = max(ro * ro, .02), k = (ro + 1.) * (ro + 1.) * .125;
  vec3 F = F0 + (1. - F0) * pow(1. - vh, 5.); return (alb / PI * (1. - F) + F * min(ggx(nh, a), 60.) / (4. * (nl * (1. - k) + k) * (nv * (1. - k) + k))) * nl;
}
float soft(sampler2DShadow m, mat4 M, vec3 p, float r) {
  float s = 0.; float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.283; vec3 t = normalize(vec3(M[0][0], M[1][0], M[2][0])), b = normalize(vec3(M[0][1], M[1][1], M[2][1]));
  for (int i = 0; i < TAPS; i++) { float f = (float(i) + .5) / float(TAPS), q = a + float(i) * 2.4; s += lit(m, M, p + (t * cos(q) + b * sin(q)) * sqrt(f) * r); } return s / float(TAPS);
}
void main() {
  vec3 N = normalize(vN), E = cameraPosition - vP; float dist = length(E); vec3 V = E / dist; if (dot(N, V) < 0.) N = -N;
  int k = int(vM.x + .5); float ro = vM.y, me = vM.z; vec3 al = vC; int grp = int(vM.w + .5);
  #ifdef CUT
  if (k == 20) { vec4 t = texture2D(uSigns, vU.xy); float w = texture2D(uNoise, vP.xz * .31 + vP.yy * .23).r * .6 + texture2D(uNoise, (vP.xy + vP.zz) * 1.9).a * .5; if (t.a < .3 + smoothstep(.62, .86, w) * .8) discard; al = t.rgb * .8; }
  if (k == 21) { vec2 q = vU.xy / .07; vec2 f = abs(fract(vec2(q.x + q.y, q.x - q.y)) - .5); float w = max(f.x, f.y), fw = fwidth(q.x) + fwidth(q.y), c = mix(smoothstep(.43, .45, w), .17, clamp(fw * 1.3 - .25, 0., 1.)); if (c < fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * .98 + .01) discard; }
  #endif
  if (k == 7) { vec3 g = uGlow[grp]; if (grp == 13) g *= .82 + .18 * smoothstep(0., 3., vP.y); gl_FragColor = vec4(g, 1.); return; }

  // ---- what the surface is made of ----
  vec3 an = abs(vG); vec2 q = (an.y > .6 ? vL.xz : an.x > an.z ? vL.zy : vL.xy) * uScale; bool up = N.y > .6;
  vec3 T = an.y > .6 || an.z >= an.x ? vec3(1., 0., 0.) : vec3(0., 0., 1.), B = an.y > .6 ? vec3(0., 0., 1.) : vec3(0., 1., 0.);
  vec4 A = texture2D(uNoise, q * .19), D = texture2D(uNoise, q * 1.37 + .31); vec4 bm = texture2D(uBump, q * 1.37 + .31) * 2. - 1.; vec2 bump = bm.xy * .16;
  float edge = vU.z < 0. ? 1. : min(min(vU.x, vU.z - vU.x), min(vU.y, vU.w - vU.y)) * uScale, ao = 1., wet = 0.;
  #ifdef CUT
  if (k >= 20) edge = 1.;
  #endif
  if (k == 0) {
    float ch = smoothstep(.6, .72, D.r * .45 + A.g * .4 + smoothstep(.016, .0, edge) * .34 + smoothstep(.35, 0., vL.y) * .05); al = mix(al * (.72 + .5 * A.r), mix(vec3(.085, .045, .025), vec3(.2, .19, .18), D.a), ch * .85); ro = mix(ro + (D.r - .5) * .25, .85, ch);
  } else if (k == 1) {
    float per = .2, x = q.x / per, f = abs(fract(x) - .5) * 2., far = clamp(1.4 - fwidth(x) * 2.2, 0., 1.), sl = (smoothstep(.28, .36, f) - smoothstep(.62, .7, f)) * sign(fract(x) - .5); if (up || N.y < -.6) { f = abs(fract(q.x / per) - .5) * 2.; }
    bump.x += sl * .95 * far; ao *= mix(.84, mix(.62, 1., smoothstep(.3, .66, f)), far); float st = texture2D(uNoise, vec2(q.x * .55, q.y * .035)).r, rs = smoothstep(.56, .8, st * .7 + A.g * .45); al = mix(al * (.6 + .65 * st), vec3(.12, .062, .032), rs * .7); ro = mix(ro, .85, rs); me *= 1. - rs;
    float sm = abs(fract(q.y / 2.4) - .5) * 2.4; ao *= .6 + .4 * smoothstep(0., .03, sm); al *= .75 + .25 * smoothstep(1.1, 2.6, vL.y);
  } else if (k == 2) {
    vec2 j = abs(fract(q / 4. + .5) - .5) * 4.; float jt = smoothstep(.018, .008, min(j.x, j.y)), cr = smoothstep(.55, .95, texture2D(uNoise, q * .11 + .2).b) * smoothstep(.45, .7, A.g), big = texture2D(uNoise, q * .047 + .13).g;
    al *= .5 + .75 * A.g * (.6 + .6 * D.r); al = mix(al, al * .25, max(jt, cr * .8)); wet = smoothstep(.56, .66, big + (A.r - .5) * .16) ; float damp = smoothstep(.44, .6, big + (A.r - .5) * .16); al *= 1. - damp * .5; ro = mix(.78 - A.g * .18, .24, damp * .8); ro = mix(ro, .07, wet); bump *= mix(1., .05, wet); bump += bm.zw * .03 * (1. - wet);
    al = mix(al, vec3(.3, .285, .25), (1. - damp) * smoothstep(.5, .8, D.a * .5 + A.r * .6) * .4);
  } else if (k == 3) {
    vec2 m = abs(vU.xy - vU.zw * .5); float tape = vU.z > .18 && vU.w > .18 ? smoothstep(.034, .03, up ? m.y : m.x) : 0.; al *= .68 + .5 * A.r + .16 * (D.r - .5); al *= .62 + .38 * smoothstep(0., .03, edge); al = mix(al, al * vec3(1.2, 1.12, .95) + .02, tape); ro = mix(ro, .38, tape); bump *= mix(1., .3, tape); bump += bm.zw * .12;
  } else if (k == 4) {
    vec2 g = vU.z > vU.w ? q.xy : q.yx; float gr = texture2D(uNoise, vec2(g.x * .22, g.y * 3.1)).r; al *= .45 + .95 * gr; al *= .7 + .3 * smoothstep(0., .012, edge); bump.y += (gr - .5) * .5;
  } else if (k == 5) {
    float st = texture2D(uNoise, vec2(q.x * .5, q.y * .06)).g; al *= .45 + .5 * A.g + .35 * st; al *= 1. - .6 * smoothstep(.6, .95, A.b) * step(.5, A.g); bump += bm.zw * .12; al = mix(al, vec3(.09, .085, .075), smoothstep(.4, 0., vL.y + (A.r - .5) * .35) * .7);
  } else if (k == 6) { bump += (texture2D(uBump, vec2(q.x * .35, q.y * 1.1)).zw * 2. - 1.) * .5; al *= .75 + .4 * A.r; }
  else if (k == 9) { float w = sin(q.x * 90.) * sin(q.y * 90.); al *= .8 + .2 * w * clamp(1.5 - fwidth(q.x) * 60., 0., 1.) + .25 * (A.r - .5); bump += bm.zw * .35; }
  #ifdef CUT
  else if (k == 23) { float a = 1. - length(vU.xy - .5) * 2.; if (a < .12 || a + (A.g - .5) * 1.5 + (D.r - .5) * .9 < .5) discard; ro = .22 + .3 * D.r; bump *= .2; }
  else if (k == 22) { float w = D.r * .55 + A.g * .6; if (w > .6) discard; al *= .55 + .5 * A.r; }
  #endif
  // dust lies on everything that faces up, thickest where nobody has touched it
  float du = k == 2 || k >= 20 || k == 9 ? 0. : smoothstep(.5, .95, N.y) * (.35 + .75 * smoothstep(.25, .6, A.r * .55 + D.r * .45)); if (k == 20 && up) du = .2; if (uScale > 1.) du *= .12;
  du += k < 9 && k != 2 && !up && N.y > -.5 ? .16 * smoothstep(.45, .8, A.r) : 0.;
  al = mix(al, vec3(.36, .335, .285) * (.75 + .4 * D.a), du * .8); ro = mix(ro, .96, du); me *= 1. - du; bump *= 1. - du * .5;
  N = normalize(N + T * bump.x + B * bump.y); ro = clamp(ro, .05, 1.);
  vec3 F0 = mix(vec3(.04), al, me), di = al * (1. - me), c = vec3(0.);

  // ---- light ----
  vec3 G = normalize(vN); if (dot(G, V) < 0.) G = -G; vec3 P = vP + G * .03;
  for (int i = 1; i < 3; i++) { vec2 v = uCap[i].xy - vP.xz; if (k == 2 || k >= 20) ao *= 1. - .75 * step(.1, uCap[i].w) * exp(-dot(v, v) * 3.2); }
  vec3 amb = field(vP + G * .32 + N * .06); c += di * amb * ao;
  vec3 R = reflect(-V, N); float nv = max(dot(N, V), 0.); vec3 Fe = F0 + (max(vec3(1. - ro), F0) - F0) * pow(1. - nv, 5.); c += Fe * mix(field(vP + R * 1.6 + G * .3), field(vP + R * .7 + G * .3), ro) * ao * .7;
  if (dot(N, uSkyL) > 0.) { float s = soft(uSkyMap, uSkyM, P, .028); if (s > 0.) { s *= blades(P) * walkers(P, uSkyL); c += shade(N, V, uSkyL, di, ro, F0) * uSkyC * s; } }
  if (dot(N, uDoorL) > 0.) { float s = soft(uDoorMap, uDoorM, P, .02); if (s > 0.) { s *= walkers(P, uDoorL); c += shade(N, V, uDoorL, di, ro, F0) * uDoorC * s; } }
  // the bright exit mirrored in damp concrete
  if (k == 2 && R.z > .02 && uExit > .01) {
    float t = -vP.z / R.z; vec3 h = vP + R * t; float w = .05 + t * ro * .75, e = smoothstep(3.5 - w, 3.5 + w, h.x) * smoothstep(9. + w, 9. - w, h.x) * smoothstep(uExit + w, uExit - w, h.y) * smoothstep(-w - .1, w, h.y);
    if (vP.z < -12.6) { float u = (-12.75 - vP.z) / R.z; vec3 g = vP + R * u; e *= smoothstep(.9, 1.1, g.x) * smoothstep(4.1, 3.9, g.x) * smoothstep(3.6, 3.4, g.y); } if (vP.x < -4. && vP.z < -12.6 || vP.x > 8. && vP.z < -12.6) e = 0.;
    c += Fe * e * 7.5 * (1. - ro * .75);
  }
  vec3 bd; float ba; vec3 bl = robots(vP, bd, ba); if (ba > .001) c += shade(N, V, bd, di, ro, F0) * bl * 6. + di * bl * (k == 2 ? 1.5 : .3);
  if (uTorch > 0.) { vec3 tl = uTorchP - vP; float d = length(tl); tl /= d; float cs = dot(-tl, uTorchD), b = smoothstep(.80, .975, cs) * .8 + smoothstep(.955, .99, cs) * .7; c += shade(N, V, tl, di, ro, F0) * vec3(1., .93, .8) * b * uTorch / (1. + d * d * .3); }
  // a ring of light that runs out from whatever you have just switched on
  if (uPulseK > 0.) { float d = length(vP - uPulse.xyz), w = d - uPulse.w; c += (di * 2.4 + Fe * .6) * uPulseK * (exp(-w * w * 5.) + .25 * exp(-max(-w, 0.) * .7) * step(w, 0.)); }
  if (uHot.w > 0.) { float d = length(vP - uHot.xyz); c += (di + .03) * uHot.w * (1. - smoothstep(.3, .62, d)) * (.45 + 1.6 * pow(1. - nv, 2.)); }
  gl_FragColor = vec4(c, 1.);
}`;

export const QUAD_V = /* glsl */`varying vec2 vUv; void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`;
const DEPTH = /* glsl */`
uniform sampler2D uDepth; uniform vec2 uNF; uniform vec3 uRX, uRY, uRZ;
float viewZ(vec2 u) { float d = texture2D(uDepth, u).r; return uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)); }
vec3 rayOf(vec2 u) { vec2 n = u * 2. - 1.; return uRZ + uRX * n.x + uRY * n.y; }`;

export const HAZE_F = COMMON + DEPTH + /* glsl */`
uniform sampler2D uNoise; uniform float uDense; uniform vec4 uPuff[4]; uniform float uGain; varying vec2 vUv;
void main() {
  vec3 rd = rayOf(vUv); float len = length(rd), far = min(viewZ(vUv), 46.); vec3 o = cameraPosition, acc = vec3(0.), dir = rd / len; float T = 1.;
  float j = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715))));
  float ps = .55 + .75 * pow(max(dot(dir, -uSkyL) * -.5 + .5, 0.), 3.), cd = max(dot(dir, uDoorL), 0.), pd = .16 + .34 * pow(cd, 5.) + .2 * cd; float prev = 0.;
  for (int i = 0; i < STEPS; i++) {
    float f = (float(i) + j) / float(STEPS), t = far * f * (.35 + .65 * f), dt = (t - prev) * len; prev = t; vec3 p = o + rd * t;
    float n = textureLod(uNoise, p.xz * .04 + vec2(uTime * .005, p.y * .05), 4.5).g, d = uDense * (.45 + 1.1 * n) * (1. + .5 * smoothstep(3., 0., p.y));
    for (int q = 0; q < 4; q++) { if (uPuff[q].w > .001) { vec3 v = p - uPuff[q].xyz; d += uPuff[q].w * exp(-dot(v, v) * .55) * (.3 + 1.4 * n); } }
    float near = smoothstep(.2, 3.2, t * len); vec3 L = field(p) * vec3(.6, .54, .42); float s = lit(uSkyMap, uSkyM, p); if (s > 0.) L += uSkyC * ps * s * blades(p) * uGain * near * (.42 + .1 * p.y);
    s = lit(uDoorMap, uDoorM, p); if (s > 0.) L += uDoorC * pd * s * walkers(p, uDoorL) * uGain * (.25 + .75 * near); vec3 bd; float ba; L += robots(p, bd, ba) * 1.3 * smoothstep(1., 5., t * len);
    float st = exp(-d * dt); acc += T * L * (1. - st); T *= st;
  }
  acc /= 1. + max(acc.r, max(acc.g, acc.b)) * .55; gl_FragColor = vec4(acc, T);
}`;

// Smooths the haze without letting it bleed over edges
export const BLUR_F = DEPTH + /* glsl */`
uniform sampler2D uTex; uniform vec2 uPx; varying vec2 vUv;
void main() { float z = viewZ(vUv); vec4 s = vec4(0.); float w = 0.; for (int y = -1; y < 3; y++) for (int x = -1; x < 3; x++) { vec2 u = vUv + (vec2(x, y) - .5) * uPx; float d = viewZ(u), k = exp(-abs(d - z) / (z * .05 + .05)) + 1e-4; s += texture2D(uTex, u) * k; w += k; } gl_FragColor = s / w; }`;

export const JOIN_F = DEPTH + /* glsl */`
uniform sampler2D uTex, uHaze; uniform vec2 uPx; varying vec2 vUv;
void main() {
  float z = viewZ(vUv); vec2 g = vUv / uPx - .5, b = floor(g), f = g - b; vec4 s = vec4(0.); float w = 0.;
  for (int i = 0; i < 4; i++) { vec2 o = vec2(i & 1, i >> 1), u = (b + o + .5) * uPx; float k = (mix(1. - f.x, f.x, o.x) * mix(1. - f.y, f.y, o.y) + .002) / (.02 + abs(viewZ(u) - z) / z); s += texture2D(uHaze, u) * k; w += k; }
  s /= w; gl_FragColor = vec4(texture2D(uTex, vUv).rgb * s.a + s.rgb, 1.);
}`;

export const DOWN_F = /* glsl */`uniform sampler2D uTex; uniform vec2 uPx; uniform float uCutoff; varying vec2 vUv;
vec3 g(vec2 o) { vec3 c = min(texture2D(uTex, vUv + o * uPx).rgb, 24.); if (uCutoff > 0.) { float l = max(c.r, max(c.g, c.b)); c *= max(l - uCutoff, 0.) / max(l, 1e-3); } return c; }
void main() { gl_FragColor = vec4((g(vec2(-1, -1)) + g(vec2(1, -1)) + g(vec2(-1, 1)) + g(vec2(1, 1))) * .25, 1.); }`;
export const UP_F = /* glsl */`uniform sampler2D uTex, uAdd; uniform vec2 uPx; uniform float uMix; varying vec2 vUv;
void main() { vec3 s = texture2D(uTex, vUv).rgb * 4.; for (int i = 0; i < 4; i++) { float a = float(i) * 1.5708; vec2 d = vec2(cos(a), sin(a)); s += texture2D(uTex, vUv + d * uPx).rgb * 2. + texture2D(uTex, vUv + (d + vec2(-d.y, d.x)) * uPx).rgb; } gl_FragColor = vec4(texture2D(uAdd, vUv).rgb + s / 16. * uMix, 1.); }`;

export const FINAL_F = /* glsl */`
uniform sampler2D uTex, uBloom; uniform vec2 uPx; uniform float uExpo, uTime, uAlert, uDark, uWhite, uAspect; varying vec2 vUv;
vec3 tone(vec3 c) { c *= uExpo; float l = dot(c, vec3(.25, .6, .15)); c = mix(c, vec3(l), smoothstep(.8, 6., l) * .6); return clamp((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), 0., 1.); }
vec3 at(vec2 o) { return tone(texture2D(uTex, vUv + o * uPx).rgb); }
float lu(vec3 c) { return dot(c, vec3(.3, .59, .11)); }
void main() {
  vec3 c = texture2D(uTex, vUv).rgb;
  #ifdef SMOOTH
  vec3 m = tone(c), a = at(vec2(-1, -1)), b = at(vec2(1, -1)), d = at(vec2(-1, 1)), e = at(vec2(1, 1)); float la = lu(a), lb = lu(b), ld = lu(d), le = lu(e), lm = lu(m), lo = min(lm, min(min(la, lb), min(ld, le))), hi = max(lm, max(max(la, lb), max(ld, le)));
  if (hi - lo > .04) { vec2 dir = vec2(-((la + lb) - (ld + le)), (la + ld) - (lb + le)); float r = max((la + lb + ld + le) * .03, .008), k = 1. / (min(abs(dir.x), abs(dir.y)) + r); dir = clamp(dir * k, -6., 6.) * uPx; c = .5 * (texture2D(uTex, vUv + dir * (-.1667)).rgb + texture2D(uTex, vUv + dir * .1667).rgb); }
  #endif
  c += texture2D(uBloom, vUv).rgb * .15; c = tone(c);
  // dim parts lean olive, bright parts lean cream
  float l = lu(c); c = mix(c * vec3(1.01, 1., .9), c * vec3(1.02, 1., .955), smoothstep(.1, .6, l)); c = mix(vec3(l), c, .92); c += smoothstep(.72, .98, l) * .06; c = pow(c, vec3(1. / 2.2));
  vec2 v = (vUv - .5) * vec2(mix(1., uAspect, .35), 1.); float r = dot(v, v); c *= 1. - smoothstep(.16, .62, r) * .42 * (1. - .9 * smoothstep(.55, .95, l));
  c = mix(c, c * vec3(1.15, .55, .42) + vec3(.12, .01, 0.) , uAlert * smoothstep(.1, .5, r));
  c += (fract(sin(dot(gl_FragCoord.xy + fract(uTime) * 61., vec2(12.9898, 78.233))) * 43758.5453) - .5) * .022;
  c = mix(c, vec3(.018, .019, .02), uDark); c = mix(c, vec3(.965, .955, .93), uWhite); gl_FragColor = vec4(c, 1.);
}`;

// Dust that shows only where light falls on it
export const DUST_V = COMMON + /* glsl */`
attribute vec3 aR; uniform vec3 uEye; uniform float uSize; varying vec3 vI;
void main() {
  vec3 box = vec3(13., 6.8, 13.), dr = vec3(sin(uTime * .11 + aR.x * 40.) * .35 + uTime * .05, -uTime * .035 + sin(uTime * .17 + aR.y * 50.) * .2, cos(uTime * .09 + aR.z * 60.) * .35); vec3 p = aR * box + dr; p.xz = mod(p.xz - uEye.xz + box.xz * .5, box.xz) + uEye.xz - box.xz * .5; p.y = mod(p.y, box.y) + .02;
  float s = lit(uSkyMap, uSkyM, p) * blades(p), d = lit(uDoorMap, uDoorM, p); vec4 v = viewMatrix * vec4(p, 1.); float z = -v.z; vec3 bd; float ba; vec3 b = robots(p, bd, ba);
  vI = (uSkyC * s * .2 + uDoorC * d * .11 + b * .8 + field(p) * .12) * (.35 + .9 * fract(aR.x * 77.)) * smoothstep(.25, .9, z) * (1. - smoothstep(5., 6.5, length(p.xz - uEye.xz))) * (.6 + .4 * sin(uTime * 1.3 + aR.z * 90.));
  gl_Position = projectionMatrix * v; gl_PointSize = clamp(uSize * (.5 + fract(aR.y * 31.)) / max(z, .3), 1., 9.);
}`;
export const DUST_F = /* glsl */`varying vec3 vI; void main() { vec2 q = gl_PointCoord - .5; float a = smoothstep(.5, .1, length(q)); gl_FragColor = vec4(vI * a, 1.); }`;

// Sparks from a breaker: each flies on its own curve from the moment it is thrown
export const SPARK_V = /* glsl */`attribute vec3 aR; uniform vec3 uAt; uniform float uAge, uSize; varying float vA;
void main() { float life = .18 + aR.x * aR.x * .8, t = uAge, a = aR.y * 6.283, sp = .3 + aR.z * aR.z * 3.2; vec3 v = vec3(cos(a) * sp, .9 + sin(a) * sp, .3 + fract(aR.x * 17.) * 1.1), p = uAt + v * t + vec3(0., -4.9 * t * t, 0.); if (p.y < .02) p.y = .02; vA = clamp(1. - t / life, 0., 1.); vec4 q = viewMatrix * vec4(p, 1.); gl_Position = vA > 0. ? projectionMatrix * q : vec4(2., 2., 2., 1.); gl_PointSize = max(1.2, uSize * (.5 + aR.z) * (.4 + .6 * vA) / max(-q.z, .3)); }`;
export const SPARK_F = /* glsl */`varying float vA; void main() { float a = smoothstep(.5, .0, length(gl_PointCoord - .5)); gl_FragColor = vec4(mix(vec3(9., 3.2, .7), vec3(14., 12., 9.), vA) * a * vA, 1.); }`;
