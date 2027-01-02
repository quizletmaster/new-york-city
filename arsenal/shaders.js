// One shader lights every surface; a second one marches through the air for the shafts of light.
// Both use the same shadow pictures, so a shelf that blocks the light also cuts the shaft.

export const COMMON = /* glsl */`
precision highp sampler3D; precision highp sampler2DShadow;
#define PI 3.14159265
uniform sampler2DShadow uSkyMap, uDoorMap, uManMap; uniform float uMen, uOpen, uDoorOn, uHemi; uniform mat4 uSkyM, uDoorM; uniform vec3 uSkyL, uDoorL, uSkyC, uDoorC;
uniform sampler3D uField; uniform vec3 uFMin, uFInv, uSkyA, uDoorA, uLampA, uLampB; uniform float uDoorW;
uniform vec4 uFan; uniform float uFanA, uTime;
uniform float uCapY; uniform vec4 uCap; uniform vec4 uFlash; uniform vec3 uFlashC, uTorchP, uTorchD; uniform float uTorch;

vec3 field(vec3 p) { vec4 f = texture(uField, (p - uFMin) * uFInv); return uSkyA * f.r + uDoorA * f.g * uDoorW + uLampA * f.b + uLampB * f.a; }
// the sky lights tops more than undersides; light off the ground does the reverse
vec3 fieldN(vec3 p, vec3 n) { vec4 f = texture(uField, (p - uFMin) * uFInv); float h = n.y * uHemi; return uSkyA * f.r * (1. + h * .45) + uDoorA * f.g * uDoorW * (1. - h * .35) + uLampA * f.b + uLampB * f.a; }
float lit(sampler2DShadow m, mat4 M, vec3 p) { vec3 c = (M * vec4(p, 1.)).xyz; if (c.x < 0. || c.y < 0. || c.x > 1. || c.y > 1. || c.z > 1.) return uOpen; return texture(m, c); }
float men(vec3 p) { if (uMen < .5) return 1.; vec3 c = (uSkyM * vec4(p, 1.)).xyz; if (c.x < 0. || c.y < 0. || c.x > 1. || c.y > 1. || c.z > 1.) return 1.; return texture(uManMap, c); }
// The big extractor fan turns in its skylight and chops the light below it
float blades(vec3 p) {
  float t = (uFan.y - p.y) / uSkyL.y; vec2 q = p.xz + uSkyL.xz * t - uFan.xz; float r = length(q); if (r > uFan.w * 1.5) return 1.;
  float a = fract((atan(q.x, q.y) - uFanA) * 5. / (2. * PI)); float soft = .05 + .012 * t;
  float b = smoothstep(.0, soft, a) * (1. - smoothstep(.5 - soft, .5, a)); return max(0., 1. - b) * (1. - smoothstep(uFan.w - .06, uFan.w, r)) * smoothstep(.15, .2, r);
}
// Your own soft shadow
float walkers(vec3 p, vec3 L) {
  float s = 1., l = length(L.xz); vec2 d = L.xz / l;
  vec4 c = uCap; if (c.w < .1) return 1.; vec2 v = c.xy - p.xz; float t = dot(v, d); if (t < .05) return 1.;
  float off = abs(v.x * d.y - v.y * d.x), y = (p.y - uCapY + L.y / l * t) / c.w, k = .015 + .022 * t, w = c.z; w *= y > .87 ? .5 : y > .82 ? .35 : y > .45 ? 1. : .8;
  s *= 1. - (1. - smoothstep(w - k, w + k, off)) * (1. - smoothstep(1. - k, 1. + k, y));
  return y < 0. ? 1. : s;
}
// The weapon light: a hot middle and a wide, weak spill
float cone(float cs) { return smoothstep(.80, .97, cs) * .30 + smoothstep(.945, .992, cs) * .75 + smoothstep(.985, .999, cs) * .7; }`;

// How light leaves a surface, and how soft the edge of a shadow is
export const BRDF = /* glsl */`
float ggx(float nh, float a) { float a2 = a * a, d = nh * nh * (a2 - 1.) + 1.; return a2 / (PI * d * d); }
vec3 shade(vec3 N, vec3 V, vec3 L, vec3 alb, float ro, vec3 F0) {
  float nl = dot(N, L); if (nl <= 0.) return vec3(0.); vec3 H = normalize(V + L); float nh = max(dot(N, H), 0.), nv = max(dot(N, V), .05), vh = max(dot(V, H), 0.), a = max(ro * ro, .02), k = (ro + 1.) * (ro + 1.) * .125;
  vec3 F = F0 + (1. - F0) * pow(1. - vh, 5.); return (alb / PI * (1. - F) + F * min(ggx(nh, a), 60.) / (4. * (nl * (1. - k) + k) * (nv * (1. - k) + k))) * nl;
}
float soft(sampler2DShadow m, mat4 M, vec3 p, float r) {
  float s = 0.; float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.283; vec3 t = normalize(vec3(M[0][0], M[1][0], M[2][0])), b = normalize(vec3(M[0][1], M[1][1], M[2][1]));
  for (int i = 0; i < TAPS; i++) { float f = (float(i) + .5) / float(TAPS), q = a + float(i) * 2.4; s += lit(m, M, p + (t * cos(q) + b * sin(q)) * sqrt(f) * r); } return s / float(TAPS);
}
`;

export const SURFACE_V = /* glsl */`
attribute vec3 aC; attribute vec4 aM; attribute vec2 aU, aS;
varying vec3 vP, vN, vL, vG, vC; varying vec4 vM; varying vec4 vU;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; vL = position; vG = normal; vC = aC; vM = aM; vU = vec4(aU, aS);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

export const SURFACE_F = COMMON + /* glsl */`
uniform sampler2D uNoise, uBump, uSigns; uniform vec3 uGlow[44]; uniform float uScale, uExit;
varying vec3 vP, vN, vL, vG, vC; varying vec4 vM; varying vec4 vU;

` + BRDF + /* glsl */`
float ign() { return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); }
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
// how far up the wall a place is, whichever storey it belongs to
float rise(float y) { return y < -.9 ? y + 4. : y > 6.45 ? y - 6.5 : y > 3.28 ? y - 3.3 : y; }
void main() {
  vec3 N = normalize(vN), E = cameraPosition - vP; float dist = length(E); vec3 V = E / dist; if (dot(N, V) < 0.) N = -N;
  int k = int(vM.x + .5); float ro = vM.y, me = vM.z; vec3 al = vC; int grp = int(vM.w + .5);
  #ifdef CUT
  float hole = 0., rim = 0.; vec2 hb = vec2(0.);
  if (k == 24) {
    // vU.xy: -1..1 across the mark; vU.z: seed; vU.w: 0 metal, 1 stone, 2 wood or card, 3 glassy
    vec2 h = vU.xy; float r = length(h), an0 = atan(h.y, h.x), sd = vU.z, ty = vU.w, j = texture2D(uNoise, vec2(cos(an0), sin(an0)) * .11 + sd).r - .5, j2 = texture2D(uNoise, h * .23 + sd * 1.7).a - .5;
    float core = ty < .5 ? .25 : ty < 1.5 ? .24 : .26, lip = ty < .5 ? .38 : ty < 1.5 ? .80 : .36; lip *= 1. + j * (ty < .5 ? .5 : ty < 1.5 ? 1.1 : 1.); hole = 1. - smoothstep(core * .8, core * 1.1, r + j * .05);
    rim = (1. - smoothstep(lip * .86, lip, r + j2 * .16)); float soot = (1. - smoothstep(.2, 1., r)) * (.55 + j2 * .8); if (rim < .03 && soot < fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * .7 + .12) discard;
    hb = (h / max(r, .01)) * (ty < .5 ? smoothstep(lip, core, r) * 1.5 : (.5 + j2 * 1.6)) * rim; vec3 bare = ty < .5 ? vec3(.46, .46, .45) : ty < 1.5 ? vec3(.24, .23, .21) * (1. + j2 * .9) : vec3(.27, .18, .105) * (1. + j2);
    al = mix(vec3(.012), bare, rim); al = mix(al, vec3(.004), hole); ro = ty < .5 ? mix(.9, .3, rim) : .95; me = ty < .5 ? rim : 0.; if (hole > .5) { ro = 1.; me = 0.; }
  }
  if (k == 25) {
    // dry grass and dead stalks, drawn blade by blade
    vec2 u = vec2(vU.x - .5, vU.y); float best = 9., sh = 0.; float sw = sin(uTime * 1.3 + vP.x * 1.7 + vP.z) * .03 * u.y * u.y; for (int i = 0; i < 9; i++) { float f = float(i), a = h21(vec2(f + .5, float(grp) + 1.3)), b = h21(vec2(f + 3.7, float(grp) + 8.1)), top = .45 + .55 * b; float x = (a - .5) * .35 + (a - .5) * (grp == 1 ? .5 : 1.1) * u.y * u.y + (b - .5) * .25 * u.y + sw, w = (grp == 2 ? .012 : .028) * (1. - u.y / top) + .003; if (grp == 2 && u.y > top * .7) w = .035 * (1. - abs(u.y / top - .84) / .16); if (grp == 3) w += .018 * max(0., sin(u.y * 40. + f * 2.)) * step(.25, u.y) * (1. - u.y / top); float d = u.y < top ? abs(u.x - x) - w : 9.; if (d < best) { best = d; sh = a; } }
    if (best > fwidth(u.x) * .25) discard; al *= (.45 + .8 * sh) * (.35 + .75 * u.y); N = normalize(N * .3 + vec3(0., 1., 0.)); ro = .9;
  }
  if (k == 26) { if (ign() > .42) discard; al *= .12; ro = .06; }
  if (k == 27) {
    vec2 u = vec2(vU.x - .5, vU.y); float t = uTime * 1.25 + float(grp) * 3.1, n = texture2D(uNoise, vec2(u.x * .32 + float(grp) * .31, u.y * .28 - t * .42)).r, n2 = texture2D(uNoise, vec2(u.x * .9 - float(grp) * .2, u.y * .55 - t * .8)).g; u.x += (n - .5) * .55 * u.y; float w = .44 * pow(max(0., 1. - u.y), .7) * smoothstep(-.12, .16, u.y), f = 1. - abs(u.x) / max(w, .001) - (n2 - .3) * 1.5 * (.35 + u.y); if (f < .1) discard;
    gl_FragColor = vec4(mix(vec3(5.5, .75, .06), vec3(13., 5.2, 1.1), smoothstep(.12, .85, f) * (1. - u.y * .45)), 1.); return;
  }
  if (k == 20) { vec4 t = texture2D(uSigns, vU.xy); float w = texture2D(uNoise, vP.xz * .31 + vP.yy * .23).r * .6 + texture2D(uNoise, (vP.xy + vP.zz) * 1.9).a * .5; if (t.a < .3 + smoothstep(.62, .86, w) * .8) discard; al = t.rgb * .8; }
  if (k == 21) { vec2 q = vU.xy / .07; vec2 f = abs(fract(vec2(q.x + q.y, q.x - q.y)) - .5); float w = max(f.x, f.y), fw = fwidth(q.x) + fwidth(q.y), c = mix(smoothstep(.43, .45, w), .17, clamp(fw * 1.3 - .25, 0., 1.)); if (c < fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * .98 + .01) discard; }
  #endif
  if (k == 7) { vec3 g = uGlow[grp]; if (grp == 13) g *= .82 + .18 * smoothstep(0., 3., vP.y); if (grp == 38) { vec2 p = vP.xz * .22; float t = uTime * .03, a = texture2D(uNoise, p + t).r, b = texture2D(uNoise, p * 2.3 - t * 1.7).g; g *= .25 + 1.5 * smoothstep(.35, .8, a * .6 + b * .5); } gl_FragColor = vec4(g, 1.); return; }

  // ---- what the surface is made of ----
  vec3 an = abs(vG); vec2 q = (an.y > .6 ? vL.xz : an.x > an.z ? vL.zy : vL.xy) * uScale; bool up = N.y > .6;
  vec3 T = an.y > .6 || an.z >= an.x ? vec3(1., 0., 0.) : vec3(0., 0., 1.), B = an.y > .6 ? vec3(0., 0., 1.) : vec3(0., 1., 0.);
  vec4 A = texture2D(uNoise, q * .19), D = texture2D(uNoise, q * 1.37 + .31); vec4 bm = texture2D(uBump, q * 1.37 + .31) * 2. - 1.; vec2 bump = bm.xy * .16;
  float edge = vU.z < 0. ? 1. : min(min(vU.x, vU.z - vU.x), min(vU.y, vU.w - vU.y)) * uScale, ao = 1., wet = 0.;
  #ifdef CUT
  if (k >= 20) edge = 1.; if (k == 24) bump = bump * (1. - hole) * .7 + hb * .55; if (k == 25) bump *= 0.; vec3 self = vec3(0.);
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
  else if (k == 10) {
    // brick: staggered courses, each brick its own shade, soot in streaks, whole patches gone soft with salt
    vec2 b = q / vec2(.235, .078); b.x += .5 * mod(floor(b.y), 2.); vec2 id = floor(b), f = fract(b), e = min(f, 1. - f) * vec2(.235, .078); float fw = fwidth(b.y), near = clamp(1.6 - fw * 2.2, 0., 1.), m = 1. - smoothstep(.003, .009, min(e.x, e.y) + (D.r - .5) * .006), hh = h21(id), st = texture2D(uNoise, vec2(q.x * .6, q.y * .07)).g;
    al *= mix(1., .62 + .75 * hh, .25 + .75 * near); al = mix(al, al * vec3(.82, .9, 1.1), step(.8, hh) * near); al *= .55 + .55 * A.r + .25 * (D.g - .4); vec3 mo = vec3(.30, .275, .235) * (.55 + .6 * A.g); al = mix(al, mo, mix(.18, m, near)); al *= 1. - .5 * smoothstep(.55, .85, st); al = mix(al, vec3(.42, .39, .34), smoothstep(.68, .86, A.g * .7 + D.a * .3) * .45);
    bump = bump * .8 + bm.zw * .25; bump += near * m * vec2(f.x < .5 ? -1. : 1., f.y < .5 ? -1. : 1.) * (e.x < e.y ? vec2(.55, 0.) : vec2(0., .55)); bump += near * (vec2(h21(id + 7.), h21(id + 13.)) - .5) * .12; ao *= 1. - .35 * m * near; ro = .9; al *= .6 + .4 * smoothstep(0., .6, rise(vP.y) + (A.r - .5) * .5);
  } else if (k == 11) {
    // plaster: a skin of paint that has let go in places. 1: darker band to hip height. 2: striped paper
    float yy = rise(vP.y), n = A.r * .5 + texture2D(uNoise, q * .07 + .4).g * .35 + D.r * .22, lift = .60 + .10 * smoothstep(.2, 1.6, yy) * (1. - smoothstep(2.2, 3.1, yy)), pe = smoothstep(lift, lift + .02, n), lipp = smoothstep(lift - .035, lift, n) * (1. - pe); vec3 pc = al;
    if (grp == 1 && !up && abs(N.y) < .5) { float ba = smoothstep(1.10, 1.09, yy), ln = smoothstep(.022, .016, abs(yy - 1.13)); pc = mix(pc, pc * vec3(.42, .56, .52), ba); pc = mix(pc, vec3(.05, .045, .04), ln); ro = mix(ro, .55, ba); }
    if (grp == 2 && !up && abs(N.y) < .5) { float s = abs(fract(q.x / .22) - .5), d2 = length(vec2(fract(q.x / .22 + .5) - .5, fract(yy / .3) - .5) * vec2(.22, .3)); pc = mix(pc, pc * vec3(.72, .80, .74), smoothstep(.30, .29, s)); pc = mix(pc, pc * vec3(1.25, .95, .7), smoothstep(.034, .028, d2)); float sk = smoothstep(.14, .13, yy); pc = mix(pc, vec3(.11, .065, .035), sk); }
    float st = texture2D(uNoise, vec2(q.x * .5, q.y * .05 + .2)).g; pc *= .66 + .38 * A.g + .18 * D.g; pc = mix(pc, pc * vec3(.50, .42, .30), smoothstep(.48, .82, st * .75 + A.b * .25) * .75); vec3 un = mix(vec3(.40, .37, .32), vec3(.27, .25, .215), A.a) * (.7 + .5 * D.r); al = mix(pc, un, pe); al *= 1. - lipp * .45; al *= .55 + .45 * smoothstep(0., .35, yy + (A.r - .5) * .4); bump = bump * mix(.35, 1.4, pe) + bm.zw * mix(.04, .3, pe); bump += vec2(dFdx(n), dFdy(n)) * lipp * 2.; ro = mix(ro, .95, pe);
  } else if (k == 12) {
    float big = texture2D(uNoise, q * .035 + .07).g, mid = texture2D(uNoise, q * .11 + .3).r, fin = texture2D(uNoise, q * 3.3).r;
    if (grp == 0) { // dust, grit, wheel ruts
      al *= .62 + .55 * mid + .25 * (fin - .5); al = mix(al, vec3(.155, .125, .082), smoothstep(.5, .72, big + (A.r - .5) * .3) * .7); al = mix(al, vec3(.44, .385, .28), smoothstep(.55, .8, A.g * .6 + D.a * .5) * .5); float pb = smoothstep(.70, .78, texture2D(uNoise, q * .9 + .6).a); al = mix(al, vec3(.20, .185, .16) * (.6 + D.r), pb * .8); bump = bump * 1.6 + bm.zw * .55; ro = .96;
    } else if (grp == 1) { // asphalt: bleached, cracked, drifted over at the edges
      vec2 w = q + (vec2(D.r, D.g) - .5) * .22; float c1 = abs(texture2D(uNoise, w * .085 + .1).r - .5), c2 = abs(texture2D(uNoise, w * .21 + .5).g - .47), cr = max(smoothstep(.014, .002, c1), smoothstep(.02, .003, c2) * smoothstep(.45, .6, big)); al *= 1.1 + .7 * (fin - .5) + .8 * (mid - .45); al = mix(al, vec3(.018), cr * .85); float tar = smoothstep(.60, .63, texture2D(uNoise, q * .06 + .7).r); al = mix(al, al * .55, tar * .8); float dr = smoothstep(.46, .74, big * .75 + A.r * .35 + .10 * smoothstep(2.2, .2, min(abs(vP.z + 8.8), abs(vP.z - 1.)))); al = mix(al, vec3(.34, .285, .195) * (.7 + .6 * D.a), dr * .85); bump = bump * .9 + bm.zw * .5 - vec2(0., cr * .5); ro = mix(.82, .96, dr);
    } else if (grp == 2) { // paving slabs, heaved and broken
      vec2 sl = q / 1.22, id = floor(sl), f = abs(fract(sl) - .5) * 1.22; float jt = smoothstep(.585, .598, max(f.x, f.y)), hh = h21(id), cr = smoothstep(.016, .003, abs(texture2D(uNoise, q * .16 + hh).r - .5)) * step(.45, hh); al *= (.72 + .4 * hh) * (.7 + .5 * A.r) + .2 * (fin - .5); al = mix(al, vec3(.05, .045, .035), max(jt, cr) * .85); al = mix(al, vec3(.33, .28, .195), smoothstep(.5, .78, big * .6 + mid * .5) * .7); bump = bump + bm.zw * .3 + (vec2(hh, h21(id + 5.)) - .5) * .09; ro = .92;
    } else { al *= .55 + .75 * mid; al = mix(al, vec3(.10, .09, .075), smoothstep(.55, .8, A.g * .6 + D.g * .5) * .7); float pb = smoothstep(.60, .7, texture2D(uNoise, q * .7 + .2).a); al = mix(al, vec3(.36, .335, .29) * (.5 + D.r), pb * .6); bump = bump * 1.8 + bm.zw * .7; ro = .96; wet = smoothstep(.64, .7, big + (A.r - .5) * .1) * step(vP.y, -3.); al *= 1. - wet * .6; ro = mix(ro, .08, wet); bump *= 1. - wet * .93; }
  } else if (k == 13) {
    // bare steel long since gone to rust, with streaks and a few flakes of old paint
    float st = texture2D(uNoise, vec2(q.x * .8, q.y * .09)).r, rr = A.g * .5 + D.r * .35 + st * .3; vec3 dk = vec3(.060, .026, .013), md = vec3(.215, .082, .028), lt = vec3(.40, .185, .065); vec3 rc = mix(dk, md, smoothstep(.3, .6, rr)); rc = mix(rc, lt, smoothstep(.62, .85, rr + (D.a - .5) * .3) * .7); float pk = smoothstep(.55, .5, A.r * .6 + D.g * .4) * .55; al = mix(rc, al * (.6 + .6 * A.a), pk); al *= .8 + .3 * smoothstep(.0, .02, edge); ro = mix(.88, .6, pk); me *= .25 + .3 * pk; bump = bump * 1.3 + bm.zw * .35 * (1. - pk);
  } else if (k == 14) {
    // tiles. 0: chequered floor. 1: glazed wall tile
    float s = grp == 1 ? .152 : .305; vec2 t = q / s, id = floor(t), f = min(fract(t), 1. - fract(t)) * s; float hh = h21(id), gr = 1. - smoothstep(.0015, .004, min(f.x, f.y)), near = clamp(1.5 - fwidth(t.x) * 1.5, 0., 1.), gone = step(grp == 1 ? .955 : .93, hh + .1 * (texture2D(uNoise, id * .013).g - .5)), ck = mod(id.x + id.y, 2.); vec3 tc = grp == 1 ? al * (.86 + .2 * hh) : mix(al, al * vec3(.15, .16, .16), ck); float cr = smoothstep(.012, .002, abs(texture2D(uNoise, q * .3 + hh).r - .5)) * step(.7, hh); tc = mix(tc, vec3(.05), cr * .7);
    if (grp == 1) { float yy = rise(vP.y); tc = mix(tc, vec3(.035, .05, .05), step(.9, yy / .152 - 7.) * step(yy / .152 - 7., 1.9)); } float dirt = smoothstep(.35, .8, A.g * .7 + A.r * .4); tc = mix(tc, tc * vec3(.44, .37, .27) + .02, dirt * .75); al = mix(tc, vec3(.19, .17, .14) * (.6 + .6 * D.r), gone); al = mix(al, vec3(.07, .06, .05), gr * near * .85); ro = mix(mix(.16, .55, dirt), .95, max(gone, gr)); bump = bump * mix(.12, 1.2, gone) + near * (vec2(hh, h21(id + 3.)) - .5) * .05 * (1. - gone); al = mix(al, vec3(.30, .26, .19), (up ? .55 : 0.) * smoothstep(.45, .75, A.r * .5 + D.a * .5));
  } else if (k == 15) {
    // sheet steel in old car paint: faded on top, blistered, rust creeping up from below and out of every edge
    float n = A.r * .45 + D.r * .3 + A.b * .25, yy = rise(vP.y), rs = smoothstep(.60, .68, n + .16 * smoothstep(.55, .05, yy) + .18 * smoothstep(.018, .0, edge) - .05 * me), run = texture2D(uNoise, vec2(q.x * 1.5, q.y * .1)).g; rs = max(rs, smoothstep(.72, .82, run + .1 * n) * .55 * (up ? 0. : 1.)); vec3 pc = mix(al, vec3(dot(al, vec3(.34))) + .03, up ? .35 : .16) * (.78 + .36 * A.g), rc = mix(vec3(.065, .028, .014), vec3(.27, .11, .04), D.g * .6 + A.a * .5); al = mix(pc, rc, rs); ro = mix(ro + (D.r - .5) * .2 + (up ? .15 : 0.), .9, rs); me *= 1. - rs; bump = bump * mix(.3, 1.3, rs) + bm.zw * .25 * rs;
  }
  #ifdef CUT
  else if (k == 23) { float a = 1. - length(vU.xy - .5) * 2.; if (a < .12 || a + (A.g - .5) * 1.5 + (D.r - .5) * .9 < .5) discard; ro = .22 + .3 * D.r; bump *= .2; if (grp == 5) { ro = .08; self = vec3(.16, .62, .05) * (.35 + .9 * smoothstep(.45, .9, a + (D.a - .5) * .6 + .1 * sin(uTime * .9 + q.x * 7.))); } }
  else if (k == 22) { float w = D.r * .55 + A.g * .6; if (w > .6) discard; al *= .55 + .5 * A.r; }
  #endif
  // dust lies on everything that faces up, thickest where nobody has touched it
  float du = k == 2 || k >= 20 || k == 9 || k == 12 || k == 14 ? 0. : smoothstep(.5, .95, N.y) * (.35 + .75 * smoothstep(.25, .6, A.r * .55 + D.r * .45)); if (k == 20 && up) du = .2; if (uScale > 1.) du *= .12; if (uOpen > .5) du *= .62;
  du += (k < 9 || k == 15) && k != 2 && !up && N.y > -.5 ? .16 * smoothstep(.45, .8, A.r) : 0.;
  al = mix(al, (uOpen > .5 ? vec3(.36, .30, .205) : vec3(.36, .335, .285)) * (.75 + .4 * D.a), du * .8); ro = mix(ro, .96, du); me *= 1. - du; bump *= 1. - du * .5;
  N = normalize(N + T * bump.x + B * bump.y); ro = clamp(ro, .05, 1.);
  vec3 F0 = mix(vec3(.04), al, me), di = al * (1. - me), c = vec3(0.);

  // ---- light ----
  vec3 G = normalize(vN); if (dot(G, V) < 0.) G = -G; vec3 P = vP + G * (.03 + .035 * uOpen);
  vec3 amb = fieldN(vP + G * .32 + N * .06, N); c += di * amb * ao;
  vec3 R = reflect(-V, N); float nv = max(dot(N, V), 0.); vec3 Fe = F0 + (max(vec3(1. - ro), F0) - F0) * pow(1. - nv, 5.); c += Fe * mix(field(vP + R * 1.6 + G * .3), field(vP + R * .7 + G * .3), ro) * ao * .7;
  if (dot(N, uSkyL) > 0.) { float s = soft(uSkyMap, uSkyM, P, .028 + .03 * uOpen); if (s > 0.) { s *= blades(P) * walkers(P, uSkyL) * men(P); c += shade(N, V, uSkyL, di, ro, F0) * uSkyC * s; } }
  if (uDoorOn > .5 && dot(N, uDoorL) > 0.) { float s = soft(uDoorMap, uDoorM, P, .02); if (s > 0.) { s *= walkers(P, uDoorL); c += shade(N, V, uDoorL, di, ro, F0) * uDoorC * s; } }
  // the bright exit mirrored in damp concrete
  if (k == 2 && R.z > .02 && uExit > .01) {
    float t = -vP.z / R.z; vec3 h = vP + R * t; float w = .05 + t * ro * .75, e = smoothstep(3.5 - w, 3.5 + w, h.x) * smoothstep(9. + w, 9. - w, h.x) * smoothstep(uExit + w, uExit - w, h.y) * smoothstep(-w - .1, w, h.y);
    if (vP.z < -12.6) { float u = (-12.75 - vP.z) / R.z; vec3 g = vP + R * u; e *= smoothstep(.9, 1.1, g.x) * smoothstep(4.1, 3.9, g.x) * smoothstep(3.6, 3.4, g.y); } if (vP.x < -4. && vP.z < -12.6 || vP.x > 8. && vP.z < -12.6) e = 0.;
    c += Fe * e * 7.5 * (1. - ro * .75);
  }
  if (uTorch > 0.) { vec3 tl = uTorchP - vP; float d = length(tl); tl /= d; c += shade(N, V, tl, di, ro, F0) * vec3(.93, .97, 1.) * cone(dot(-tl, uTorchD)) * uTorch / (1.6 + d * d * .07); }
  if (uFlash.w > 0.) { vec3 tl = uFlash.xyz - vP; float d = length(tl); tl /= d; c += (shade(N, V, tl, di, ro, F0) * 1.7 + di * .05) * uFlashC * uFlash.w / (.35 + d * d); }
  #ifdef CUT
  c += self;
  #endif
  gl_FragColor = vec4(c, 1.);
}`;

export const QUAD_V = /* glsl */`varying vec2 vUv; void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`;
const DEPTH = /* glsl */`
uniform sampler2D uDepth; uniform vec2 uNF; uniform vec3 uRX, uRY, uRZ;
float viewZ(vec2 u) { float d = texture2D(uDepth, u).r; return uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)); }
vec3 rayOf(vec2 u) { vec2 n = u * 2. - 1.; return uRZ + uRX * n.x + uRY * n.y; }`;

export const HAZE_F = COMMON + DEPTH + /* glsl */`
uniform sampler2D uNoise; uniform float uDense; uniform vec4 uPuff[5]; uniform float uPuffR[5]; uniform float uGain, uFar; varying vec2 vUv;
void main() {
  vec3 rd = rayOf(vUv); float len = length(rd), far = min(viewZ(vUv), uFar); vec3 o = cameraPosition, acc = vec3(0.), dir = rd / len; float T = 1.;
  float j = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715))));
  float ps = uOpen > .5 ? .10 + .75 * pow(max(dot(dir, uSkyL), 0.), 6.) + .12 * max(dot(dir, uSkyL), 0.) : .55 + .75 * pow(max(dot(dir, -uSkyL) * -.5 + .5, 0.), 3.), cd = max(dot(dir, uDoorL), 0.), pd = .16 + .34 * pow(cd, 5.) + .2 * cd; float prev = 0.;
  for (int i = 0; i < STEPS; i++) {
    float f = (float(i) + j) / float(STEPS), t = far * f * (.35 + .65 * f), dt = (t - prev) * len; prev = t; vec3 p = o + rd * t;
    float n = textureLod(uNoise, p.xz * .04 + vec2(uTime * .005, p.y * .05), 4.5).g, d = uDense * (.45 + 1.1 * n) * (1. + .5 * smoothstep(3., 0., p.y) * (1. - uOpen));
    for (int q = 0; q < 5; q++) { if (uPuff[q].w > .001) { vec3 v = (p - uPuff[q].xyz) * uPuffR[q]; d += uPuff[q].w * exp(-dot(v, v)) * (.3 + 1.4 * n); } }
    float near = smoothstep(.2, 3.2, t * len); vec3 L = field(p) * vec3(.6, .54, .42); float s = lit(uSkyMap, uSkyM, p); if (s > 0.) L += uSkyC * ps * s * blades(p) * uGain * near * mix(.42 + .1 * p.y, 1., uOpen);
    s = uDoorOn > .5 ? lit(uDoorMap, uDoorM, p) : 0.; if (s > 0.) L += uDoorC * pd * s * walkers(p, uDoorL) * uGain * (.25 + .75 * near);
    if (uTorch > 0.) { vec3 v = p - uTorchP; float q = length(v); L += vec3(.93, .97, 1.) * cone(dot(v / q, uTorchD)) * uTorch * .017 * smoothstep(.1, 1.2, q) / (1. + q * q * .12); }
    if (uFlash.w > 0.) { vec3 v = p - uFlash.xyz; L += uFlashC * uFlash.w * .030 / (.25 + dot(v, v) * 1.6); }
    float st = exp(-d * dt); acc += T * L * (1. - st); T *= st;
  }
  acc /= 1. + max(acc.r, max(acc.g, acc.b)) * .55; gl_FragColor = vec4(acc, T);
}`;

// Smooths the haze without letting it bleed over edges
export const BLUR_F = DEPTH + /* glsl */`
uniform sampler2D uTex; uniform vec2 uPx; varying vec2 vUv;
void main() { float z = viewZ(vUv); vec4 s = vec4(0.); float w = 0.; for (int y = -1; y < 3; y++) for (int x = -1; x < 3; x++) { vec2 u = vUv + (vec2(x, y) - .5) * uPx; float d = viewZ(u), k = exp(-abs(d - z) / (z * .05 + .05)) + 1e-4; s += texture2D(uTex, u) * k; w += k; } gl_FragColor = s / w; }`;

export const JOIN_F = DEPTH + /* glsl */`
uniform sampler2D uTex, uHaze; uniform vec2 uPx; uniform float uSoft, uVeil; uniform sampler2D uSmall; varying vec2 vUv;
void main() {
  float z = viewZ(vUv); vec2 g = vUv / uPx - .5, b = floor(g), f = g - b; vec4 s = vec4(0.); float w = 0.;
  for (int i = 0; i < 4; i++) { vec2 o = vec2(i & 1, i >> 1), u = (b + o + .5) * uPx; float k = (mix(1. - f.x, f.x, o.x) * mix(1. - f.y, f.y, o.y) + .002) / (.02 + abs(viewZ(u) - z) / z); s += texture2D(uHaze, u) * k; w += k; }
  s /= w; vec3 c = texture2D(uTex, vUv).rgb;
  if (uSoft > 0.) { float a0 = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.283; vec3 q = vec3(0.); for (int i = 0; i < 24; i++) { float f = sqrt((float(i) + .5) / 24.), a = a0 * .12 + float(i) * 2.4; q += min(texture2D(uSmall, vUv + vec2(cos(a), sin(a)) * f * uSoft * vec2(1., uPx.y / uPx.x)).rgb, 14.); } c = mix(c, q / 24., min(1., uSoft * 200.)); }
  gl_FragColor = vec4((c * s.a + s.rgb) * (1. - uVeil), 1.);
}`;

export const DOWN_F = /* glsl */`uniform sampler2D uTex; uniform vec2 uPx; uniform float uCutoff; varying vec2 vUv;
vec3 g(vec2 o) { vec3 c = min(texture2D(uTex, vUv + o * uPx).rgb, 24.); if (uCutoff > 0.) { float l = max(c.r, max(c.g, c.b)); c *= max(l - uCutoff, 0.) / max(l, 1e-3); } return c; }
void main() { gl_FragColor = vec4((g(vec2(-1, -1)) + g(vec2(1, -1)) + g(vec2(-1, 1)) + g(vec2(1, 1))) * .25, 1.); }`;
export const UP_F = /* glsl */`uniform sampler2D uTex, uAdd; uniform vec2 uPx; uniform float uMix; varying vec2 vUv;
void main() { vec3 s = texture2D(uTex, vUv).rgb * 4.; for (int i = 0; i < 4; i++) { float a = float(i) * 1.5708; vec2 d = vec2(cos(a), sin(a)); s += texture2D(uTex, vUv + d * uPx).rgb * 2. + texture2D(uTex, vUv + (d + vec2(-d.y, d.x)) * uPx).rgb; } gl_FragColor = vec4(texture2D(uAdd, vUv).rgb + s / 16. * uMix, 1.); }`;

export const FINAL_F = /* glsl */`
uniform sampler2D uTex, uBloom; uniform vec2 uPx; uniform float uExpo, uTime, uAlert, uDark, uWhite, uAspect, uGrade, uHurt; uniform vec4 uHurtD; varying vec2 vUv;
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
  float l = lu(c); c = mix(c * vec3(1.01, 1., .9), c * vec3(1.02, 1., .955), smoothstep(.1, .6, l)); c = mix(vec3(l), c, .92); if (uGrade > .5) { c = mix(c * vec3(.94, 1.03, .97), c * vec3(1.05, 1.0, .90), smoothstep(.12, .6, l)); c = mix(vec3(l), c, 1.04); } c += smoothstep(.72, .98, l) * .06; c = pow(c, vec3(1. / 2.2));
  vec2 v = (vUv - .5) * vec2(mix(1., uAspect, .35), 1.); float r = dot(v, v); c *= 1. - smoothstep(.16, .62, r) * .42 * (1. - .9 * smoothstep(.55, .95, l));
  c = mix(c, c * vec3(1.15, .55, .42) + vec3(.12, .01, 0.) , uAlert * smoothstep(.1, .5, r));
  if (uHurt > 0.) { vec2 q = (vUv - .5) * 2.; float e = smoothstep(.55, 1.25, length(q * vec2(.9, 1.)) + .25 * uHurt); c = mix(c, vec3(l) * vec3(.75, .28, .22) + vec3(.06, 0., 0.), e * min(1., uHurt) * .85); }
  for (int i = 0; i < 1; i++) { if (uHurtD.w <= 0.) break; vec2 q = (vUv - .5) * vec2(uAspect, 1.) * 2.; float a = dot(normalize(q), uHurtD.xy), rr = length(q); c = mix(c, vec3(.62, .05, .03), smoothstep(.80, .97, a) * smoothstep(.55, .95, rr) * uHurtD.w * .7); }
  c += (fract(sin(dot(gl_FragCoord.xy + fract(uTime) * 61., vec2(12.9898, 78.233))) * 43758.5453) - .5) * .022;
  c = mix(c, vec3(.018, .019, .02), uDark); c = mix(c, vec3(.965, .955, .93), uWhite); gl_FragColor = vec4(c, 1.);
}`;

// Dust that shows only where light falls on it
export const DUST_V = COMMON + /* glsl */`
attribute vec3 aR; uniform vec3 uEye; uniform float uSize; varying vec3 vI;
void main() {
  vec3 box = vec3(13., 6.8, 13.), dr = vec3(sin(uTime * .11 + aR.x * 40.) * .35 + uTime * .05, -uTime * .035 + sin(uTime * .17 + aR.y * 50.) * .2, cos(uTime * .09 + aR.z * 60.) * .35); vec3 p = aR * box + dr; p.xz = mod(p.xz - uEye.xz + box.xz * .5, box.xz) + uEye.xz - box.xz * .5; p.y = uOpen > .5 ? mod(p.y - uEye.y + 3., box.y) + uEye.y - 3. : mod(p.y, box.y) + .02;
  float s = lit(uSkyMap, uSkyM, p) * blades(p), d = uDoorOn > .5 ? lit(uDoorMap, uDoorM, p) : 0.; vec4 v = viewMatrix * vec4(p, 1.); float z = -v.z; vec3 tv = p - uTorchP; float tq = length(tv), b = uTorch > 0. ? cone(dot(tv / tq, uTorchD)) * uTorch / (1. + tq * tq * .3) * smoothstep(.2, 1., tq) : 0.;
  vI = (uSkyC * s * .2 + uDoorC * d * .11 + b * .8 + field(p) * .12) * (.35 + .9 * fract(aR.x * 77.)) * smoothstep(.25, .9, z) * (1. - smoothstep(5., 6.5, length(p.xz - uEye.xz))) * (.6 + .4 * sin(uTime * 1.3 + aR.z * 90.));
  gl_Position = projectionMatrix * v; gl_PointSize = clamp(uSize * (.5 + fract(aR.y * 31.)) / max(z, .3), 1., 9.);
}`;
export const DUST_F = /* glsl */`varying vec3 vI; void main() { vec2 q = gl_PointCoord - .5; float a = smoothstep(.5, .1, length(q)); gl_FragColor = vec4(vI * a, 1.); }`;


// The sky over the town: dust low down, torn cloud above it, and the sun burning a hole in both
const SKY = /* glsl */`
uniform sampler2D uNoise; uniform vec3 uSkyL; uniform float uTime;
vec3 horizon(vec3 d) { float s = max(dot(normalize(vec3(d.x, 0., d.z)), normalize(vec3(uSkyL.x, 0., uSkyL.z))), 0.); return mix(vec3(.36, .36, .30), vec3(1.05, .68, .36), pow(s, 3.)); }
vec3 clearSky(vec3 d, float y) { return mix(mix(vec3(.125, .225, .265), vec3(.045, .105, .15), smoothstep(.1, .8, y)), horizon(d), exp(-y * 5.2)); }
vec3 skyAt(vec3 d) {
  float y = max(d.y, 0.), s = max(dot(d, uSkyL), 0.); vec3 c = clearSky(d, y); vec2 p = d.xz / (y + .11) * .055 + uTime * .0006; vec2 w = texture2D(uNoise, p * .45).rg - .5; float n = texture2D(uNoise, p + w * .20).r * .55 + texture2D(uNoise, p * 2.3 + w * .35 + .3).g * .30 + texture2D(uNoise, p * 6.1 + .7).r * .15, cl = smoothstep(.46, .66, n + .05 * (1. - y)) * smoothstep(.015, .16, y); float n2 = texture2D(uNoise, p + w * .20 + uSkyL.xz * .022).r * .55 + texture2D(uNoise, (p + uSkyL.xz * .022) * 2.3 + w * .35 + .3).g * .30 + .07; float lit = clamp(.55 + (n - n2) * 5.5, 0., 1.);
  vec3 cc = mix(vec3(.085, .088, .09), vec3(.66, .53, .36), lit) * (1. + 1.6 * pow(s, 6.)); c = mix(c, cc, cl * .88 * (1. - exp(-y * 9.) * 0. )); c = mix(c, horizon(d), exp(-y * 11.) * .75); c += vec3(1.5, .85, .36) * pow(s, 22.) * .8 + vec3(9., 6.6, 4.) * smoothstep(.9975, .9992, s) * (1. - cl * .6); return c;
}`;
export const SKY_V = /* glsl */`varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }`;
export const SKY_F = SKY + /* glsl */`varying vec3 vD; void main() { gl_FragColor = vec4(skyAt(normalize(vD)), 1.); }`;
// Ruins far away: shapes in the dust, a few window holes, no more than that
export const FAR_V = /* glsl */`varying vec3 vP, vN; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`;
export const FAR_F = SKY + /* glsl */`varying vec3 vP, vN; void main() {
  vec3 e = vP - cameraPosition, n = normalize(vN); float d = length(e); vec2 q = vec2(abs(n.x) > abs(n.z) ? vP.z : vP.x, vP.y); float fx = smoothstep(.28, .24, abs(fract(q.x / 2.6) - .5)) * smoothstep(.3, .26, abs(fract(q.y / 3.2) - .5)) * step(.3, fract(sin(dot(floor(q / vec2(2.6, 3.2)), vec2(12.9, 78.2))) * 43758.5)); float a = texture2D(uNoise, q * .012).r;
  vec3 c = vec3(.085, .07, .055) * (.6 + .7 * a) * (.55 + 1.5 * max(dot(n, uSkyL), 0.)); c *= 1. - .6 * fx * smoothstep(150., 50., d); vec3 h = clearSky(e / d, max(e.y / d, 0.)); gl_FragColor = vec4(mix(c, h, 1. - exp(-max(0., d - 25.) * .0165) * (.9 + .1 * smoothstep(0., 30., vP.y))), 1.); }`;
