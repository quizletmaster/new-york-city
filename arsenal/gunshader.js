// How the guns, gloves and brass are shaded. Everything here is lit by the room it is in: reflections come from
// pictures taken inside the building at load, and the worn edges and grime come from maps baked in Blender.
import { COMMON } from './shaders.js';

const LIGHT = COMMON + /* glsl */`
uniform samplerCube uEnvA, uEnvB; uniform float uEnvMix, uAmb; uniform sampler2D uNoise, uBump, uMap;
uniform sampler2DShadow uSelf; uniform mat4 uSelfM; uniform vec3 uKeyL, uKeyC, uRimL, uRimC, uRight, uUp; uniform float uStage;
varying vec3 vP, vN, vO, vG;
float ggx(float nh, float a) { float a2 = a * a, d = nh * nh * (a2 - 1.) + 1.; return a2 / (PI * d * d); }
vec3 lamp(vec3 N, vec3 V, vec3 L, vec3 di, float ro, vec3 F0) {
  float nl = dot(N, L); if (nl <= 0.) return vec3(0.); vec3 H = normalize(V + L); float nh = max(dot(N, H), 0.), nv = max(dot(N, V), .04), vh = max(dot(V, H), 0.), a = max(ro * ro, .012), k = (ro + 1.) * (ro + 1.) * .125;
  vec3 F = F0 + (1. - F0) * pow(1. - vh, 5.); return (di / PI + F * min(ggx(nh, a), 90.) / (4. * (nl * (1. - k) + k) * (nv * (1. - k) + k))) * nl;
}
vec3 env(vec3 d, float lod) { return mix(textureLod(uEnvA, d, lod).rgb, textureLod(uEnvB, d, lod).rgb, uEnvMix); }
float self(vec3 p) {
  vec3 c = (uSelfM * vec4(p, 1.)).xyz; if (c.x < 0. || c.y < 0. || c.x > 1. || c.y > 1. || c.z > 1.) return 1.; float s = 0., a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.283;
  for (int i = 0; i < 5; i++) { float q = a + float(i) * 2.4; s += texture(uSelf, c + vec3(vec2(cos(q), sin(q)) * sqrt((float(i) + .5) / 5.) * .0028, 0.)); } return s / 5.;
}
// The split-sum fit for how much a surface mirrors (Karis)
vec3 mirror(vec3 F0, float ro, float nv) { vec4 r = ro * vec4(-1., -.0275, -.572, .022) + vec4(1., .0425, 1.04, -.04); float a = min(r.x * r.x, exp2(-9.28 * nv)) * r.x + r.y; vec2 b = vec2(-1.04, 1.04) * a + r.zw; return F0 * b.x + b.y; }
vec3 lightIt(vec3 N, vec3 G, vec3 V, vec3 di, vec3 F0, float ro, float ao, float coat, float muz) {
  float nv = clamp(dot(N, V), .02, 1.); vec3 R = reflect(-V, N), c = vec3(0.); float lod = sqrt(ro) * 6.2;
  vec3 irr = env(N, 6.) * .62 + env(normalize(N + vec3(0., .6, 0.)), 5.) * .38; irr = irr * uAmb + .012; c += di * irr * (ao * ao * .35 + ao * .65);
  float so = clamp(pow(nv + ao, exp2(-16. * ro - 1.)) - 1. + ao, 0., 1.), up = clamp(1. + 1.3 * dot(R, G), 0., 1.); so *= up * up; vec3 sp = mirror(F0, ro, nv), e = env(R, lod) * uAmb;
  // one long soft strip overhead, the way a gun is photographed: it follows the rooms' own brightness
  float ry = dot(R, uUp), rx = dot(R, uRight), w = .09 + ro * .55; float strip = exp(-pow((ry - .78) / w, 2.)) * smoothstep(-1., -.1, -abs(rx + .25) + .2) , side = exp(-pow((rx + .86) / (w * .8), 2.)) * smoothstep(-.5, .3, ry);
  vec3 soft = uKeyC * (strip * .62 + side * .36) / (.45 + ro * 1.5) * mix(1., 1.7, uStage); e += soft; c += sp * e * so; if (coat > 0.) { float Fc = .04 + .96 * pow(1. - nv, 5.); c = c * (1. - Fc * coat) + (env(R, 1.6) * uAmb + uKeyC * (strip + side * .5) * .9) * Fc * coat * so; }
  float sh = self(vP + G * .0016); c += lamp(N, V, uKeyL, di, ro, F0) * uKeyC * 2.1 * sh * (.4 + .6 * ao); c += lamp(N, V, uRimL, di, ro, F0) * uRimC * 2.3 * (.25 + .75 * ao) * ao;
  if (uStage < .5) {
    vec3 P = vP + G * .01; float nl = dot(N, uSkyL); if (nl > 0.) { float s = lit(uSkyMap, uSkyM, P); if (s > 0.) c += lamp(N, V, uSkyL, di, ro, F0) * uSkyC * .55 * s * blades(P) * ao; }
    nl = dot(N, uDoorL); if (nl > 0.) { float s = lit(uDoorMap, uDoorM, P); if (s > 0.) c += lamp(N, V, uDoorL, di, ro, F0) * uDoorC * .6 * s * ao; }
  }
  if (uFlash.w > 0.) { vec3 tl = uFlash.xyz - vP; float d = length(tl); tl /= d; c += lamp(N, V, tl, di, ro, F0) * uFlashC * uFlash.w * muz / (.02 + d * d) * ao; }
  return c;
}`;

export const GUN_V = /* glsl */`
#ifdef HAND
attribute vec4 aB, aW; uniform mat4 uBones[25];
#endif
attribute vec3 aN; attribute vec4 aK; attribute vec2 aT; uniform mat4 uRoot; uniform vec3 uMin, uSize;
varying vec3 vP, vN, vO, vG; varying vec2 vT; flat varying ivec2 vK; varying vec3 vR;
vec3 octa(vec2 e) { vec3 v = vec3(e, 1. - abs(e.x) - abs(e.y)); if (v.z < 0.) v.xy = (1. - abs(v.yx)) * vec2(v.x >= 0. ? 1. : -1., v.y >= 0. ? 1. : -1.); return normalize(v); }
void main() {
  vec3 n = octa(aN.xy), p;
  #ifdef HAND
  p = position; vO = p; vG = n; vR = aK.yzw; vK = ivec2(int(aK.x * 255. + .5), 0); vT = vec2(0.);
  #ifdef SKIN
  mat4 m = uBones[int(aB.x)] * aW.x + uBones[int(aB.y)] * aW.y + uBones[int(aB.z)] * aW.z + uBones[int(aB.w)] * aW.w; p = (m * vec4(p, 1.)).xyz; n = mat3(m) * n;
  #endif
  #else
  p = position * uSize + uMin; vO = p; vG = n; vK = ivec2(int(aK.x * 255. + .5), int(aK.y * 255. + .5)); vT = aT; vR = vec3(0.);
  #endif
  mat4 M = modelMatrix;
  #ifdef USE_INSTANCING
  M = modelMatrix * instanceMatrix; n /= vec3(dot(M[0].xyz, M[0].xyz), dot(M[1].xyz, M[1].xyz), dot(M[2].xyz, M[2].xyz));
  #endif
  vec4 w = M * vec4(p, 1.); vP = w.xyz; vN = normalize(mat3(M) * n); gl_Position = projectionMatrix * viewMatrix * w;
}`;

const HEAD = /* glsl */`
uniform mat4 modelMatrix; varying vec2 vT; flat varying ivec2 vK; varying vec3 vR; uniform vec3 uTint[40], uSize; uniform mat4 uRoot; uniform vec4 uHeat; uniform vec4 uLens; uniform float uWear;
// lay a flat pattern on whichever side of the part faces us
void plane(out vec2 q, out vec3 T, out vec3 B) { vec3 a = abs(vG); if (a.y > a.x && a.y > a.z) { q = vO.zx; T = vec3(0., 0., 1.); B = vec3(1., 0., 0.); } else if (a.x > a.z) { q = vO.zy; T = vec3(0., 0., 1.); B = vec3(0., 1., 0.); } else { q = vO.xy; T = vec3(1., 0., 0.); B = vec3(0., 1., 0.); } }
`;

export const GUN_F = LIGHT + HEAD + /* glsl */`
void main() {
  vec3 N = normalize(vN), E = cameraPosition - vP, V = normalize(E), G = N; float dist = length(E); int k = vK.x; vec3 tint = uTint[vK.y];
  if (k == 11) { gl_FragColor = vec4(tint * 2.6, 1.); return; }
  vec3 mp = k == 9 || k == 10 || k == 13 ? vec3(1., 0., 0.) : texture2D(uMap, vT).rgb; float ao = mix(.22, 1., mp.r), edge = mp.g, dirt = smoothstep(.15, .8, mp.b);
  vec2 q; vec3 T, B; plane(q, T, B); vec4 A = texture2D(uNoise, q * 5.3 + vO.yz * .9), D = texture2D(uNoise, q * 27.); vec4 fine = texture2D(uBump, q * 270.) * 2. - 1., mid = texture2D(uBump, q * 24. + .4) * 2. - 1.;
  float far = clamp(1.25 - dist * .55, .15, 1.), w = edge * 1.35 + (A.r - .5) * .55 + (D.a - .5) * .5, smear = texture2D(uNoise, q * vec2(3.1, 2.3) + .37).g, scr = texture2D(uNoise, vec2(q.x * 4. + q.y * 2.6, q.y * 61. - q.x * 19.)).r; scr = smoothstep(.80, .93, scr) * smoothstep(.42, .7, A.g);
  vec3 F0 = vec3(.04), di = vec3(.02); float ro = .5, me = 0., coat = 0.; vec2 b = vec2(0.);
  if (k == 0) {          // anodised aluminium, bead blasted
    float wr = smoothstep(.60, .86, w * uWear) , rub = smoothstep(.34, .75, edge + (A.g - .5) * .5); F0 = tint * vec3(.052, .054, .058); di = tint * vec3(.0225, .0230, .0243); ro = .43 + (smear - .5) * .2 - rub * .08; b = fine.xy * .15 * far;
    F0 = mix(F0, F0 * 1.9, rub * .6); F0 = mix(F0, vec3(.60, .60, .62), wr); di *= 1. - wr; ro = mix(ro, .34, wr); wr = scr * .55; F0 = mix(F0, vec3(.22), wr * .5); ro = mix(ro, .33, wr);
  } else if (k == 1) {   // blackened steel
    float wr = smoothstep(.56, .84, w * uWear), rub = smoothstep(.3, .7, edge + (A.g - .5) * .5), st = texture2D(uNoise, vec2(q.x * 2.2, q.y * 46.)).r; F0 = tint * vec3(.083, .083, .088); di = tint * .012 * vec3(1.); ro = .35 + (smear - .5) * .22 + (st - .5) * .1 - rub * .05; b = fine.xy * .07 * far + vec2(0., (st - .5) * .06);
    F0 = mix(F0, F0 * 1.7 + .015, rub * .55); F0 = mix(F0, vec3(.53, .52, .50), wr); ro = mix(ro, .27, wr); di *= 1. - wr; F0 = mix(F0, vec3(.30, .30, .29), scr * .5); ro = mix(ro, .3, scr * .6);
  } else if (k == 2) {   // bare, machined
    float ln = texture2D(uNoise, vec2(q.x * 1.1, q.y * 95.)).r; F0 = vec3(.60, .585, .56) * tint * (.86 + .25 * ln); di = vec3(0.); ro = .23 + .16 * ln + (smear - .5) * .16; b = vec2(0., (ln - .5) * .16) * far; F0 *= 1. - .35 * smoothstep(.5, .8, A.g * .5 + D.r * .5);
  } else if (k == 3) {   // moulded polymer
    di = tint * vec3(.0260, .0265, .0276); ro = .56 - edge * .17 + (smear - .5) * .16; b = (fine.xy * .34 + mid.zw * .05) * far; float wr = scr * .7; di += wr * .012; ro -= wr * .08;
  } else if (k == 4) {   // rubber
    di = tint * vec3(.021); ro = .80 - edge * .12; F0 = vec3(.03); b = (fine.xy * .25) * far;
  } else if (k == 5) {   // stippled grip: rows of small raised dots
    vec2 g = q / .00155; g.x += floor(g.y) * .5; vec2 f = fract(g) - .5; float rr = length(f), dt = clamp(1.5 - fwidth(g.y) * 1.5, 0., 1.); vec2 id = floor(g); float hh = fract(sin(dot(id, vec2(12.9, 78.2))) * 437.5); b = f / max(rr, .02) * smoothstep(.5, .34, rr) * smoothstep(.04, .3, rr) * (.55 + .3 * hh) * dt; ao *= mix(.8, mix(.55, 1., smoothstep(.52, .30, rr)), dt);
    di = tint * vec3(.0235); ro = .60 - .13 * smoothstep(.3, .0, rr) * dt + (smear - .5) * .12; 
  } else if (k == 6) {   // laminated, oiled wood: the layers run top to bottom, so curves show contour lines
    float warpd = texture2D(uNoise, vec2(vO.z * 1.7, vO.y * 2.)).g * .0016, ly = (vO.x + warpd) / .0017, id = floor(ly), f = fract(ly), gr = texture2D(uNoise, vec2(vO.z * 2.1 + id * .37, vO.y * 34. + vO.x * 20. + id * .61)).r, pr = texture2D(uNoise, vec2(vO.z * 9. + id * .2, vO.y * 150.)).a; float h = fract(sin(id * 91.7) * 43.7);
    vec3 dk = vec3(.034, .0095, .0042), lt = vec3(.135, .044, .0135); di = mix(dk, lt, h * .55 + gr * .55) * (.75 + .35 * pr); di *= .72 + .28 * smoothstep(.0, .12, f) * smoothstep(1., .9, f); di *= tint; float wr = smoothstep(.62, .9, w); di = mix(di, di * 1.7 + .012, wr * .6); ro = .44 - .08 * gr; coat = .85 * (1. - wr * .7) * (1. - dirt); b = vec2(0., (gr - .5) * .1);
  } else if (k == 7) { F0 = vec3(.86, .60, .27) * tint; di = vec3(0.); ro = .22 + .2 * D.r; F0 *= .72 + .4 * A.r; }
  else if (k == 8) { F0 = vec3(.90, .47, .29) * tint; di = vec3(0.); ro = .2 + .15 * D.r; F0 *= .8 + .3 * A.r; }
  else if (k == 9) {     // lens
    F0 = vec3(.07, .06, .10); di = vec3(.001); ro = .03; float l = 1. - smoothstep(.010, .0155, length((uRoot * vec4(vP, 1.)).xyz - uLens.xyz)); vec3 c = lightIt(N, G, V, di, F0, ro, 1., 0., 0.); vec3 r = (uRoot * vec4(vP, 1.)).xyz - uLens.xyz; float core = exp(-dot(r, r) * 26000.); c += vec3(.95, .98, 1.) * uLens.w * l * (1.2 + 22. * core); gl_FragColor = vec4(c, 1.); return;
  } else if (k == 10) { float ws = D.r * .6 + A.r * .5; if (ws < .30) discard; di = tint * .42; ro = .62; }
  else if (k == 12) {    // brushed stainless
    float ln = texture2D(uNoise, vec2(q.x * 1.3, q.y * 120.)).r, l2 = texture2D(uNoise, vec2(q.x * 3.1, q.y * 47.) + .4).a; F0 = vec3(.56, .55, .535) * tint * (.9 + .16 * ln); di = vec3(0.); ro = .25 + .17 * ln + (smear - .5) * .2; b = vec2(0., (ln - .5) * .15 + (l2 - .5) * .07) * far; float rub = smoothstep(.3, .75, edge + (A.g - .5) * .4); F0 = mix(F0, vec3(.62, .61, .60), rub * .7); ro = mix(ro, .2, rub * .5); F0 *= 1. - .22 * smoothstep(.5, .85, A.g); ro += .10 * smoothstep(.45, .8, A.g); F0 = mix(F0, F0 * .62, scr * .7);
  } else if (k == 13) { gl_FragColor = vec4(0., 0., 0., 1.); return; }
  // grime settles in corners; oil leaves softer, darker patches
  if (k != 7 && k != 8) { float du = dirt * smoothstep(.25, .7, A.g + D.r * .3); di = mix(di, vec3(.020, .0175, .0145), du * .6); F0 = mix(F0, vec3(.03), du * .55); ro = mix(ro, .85, du * .7); }
  N = normalize(N + (mat3(modelMatrix) * (T * b.x + B * b.y))); if (dot(N, V) < .02) N = normalize(N + V * (.03 - dot(N, V)));
  vec3 c = lightIt(N, G, V, di, F0, clamp(ro, .06, 1.), ao, coat, .05);
  if (uHeat.w > .01 && (k == 1 || k == 2 || k == 0)) { float d = length((uRoot * vec4(vP, 1.)).xyz - uHeat.xyz); c += vec3(1., .16, .02) * uHeat.w * .5 * exp(-d * 24.) * (.5 + A.r); }
  gl_FragColor = vec4(c, 1.);
}`;

// Optic glass. The reticle is not on the lens: it sits at the angle the barrel points, so it stays on target when your eye moves.
export const GLASS_F = LIGHT + HEAD + /* glsl */`
uniform vec4 uSight; uniform float uDot; uniform vec3 uDotC;
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (!gl_FrontFacing) discard; float nv = max(dot(N, V), .02), F = .035 + .9 * pow(1. - nv, 5.); vec3 R = reflect(-V, N); vec3 tn = vG.z > 0. ? vec3(.62, .56, .95) : vec3(1., .62, .36);
  vec3 c = env(R, .8) * uAmb * F * mix(tn, vec3(1.), pow(1. - nv, 2.)) * 1.3 + uKeyC * tn * .012; vec3 d = mat3(uRoot) * -V; vec2 a = d.xy / max(-d.z, .01); float px = max(fwidth(a.x), 1e-5), r = length(a), k = 0.;
  if (d.z < 0.) { if (uDot < 1.5) k = 1. - smoothstep(.0021 - px * .2, .0021 + px * 1.1, r) + .16 * exp(-r * r * 60000.); else { k = 1. - smoothstep(.0009 - px * .2, .0009 + px * 1.1, r); float ring = 1. - smoothstep(px * .55, px * 1.5, abs(r - .0155) - .0002); float an = abs(fract(atan(a.y, a.x) / 1.5708 + .5) - .5) * 1.5708; ring = max(ring, (1. - smoothstep(px * .5, px * 1.4, an * r - .0002)) * step(.0155, r) * step(r, .020)); k = max(k, ring * .85); } }
  float sm = texture2D(uNoise, vO.xy * 9.).g; c += uKeyC * .006 * smoothstep(.5, .9, sm); if (vG.z < .5) k = 0.; gl_FragColor = vec4(c + uDotC * k * 9., clamp(.05 + F * .3 + k * .92, 0., 1.));
}`;

export const HAND_F = LIGHT + HEAD + /* glsl */`
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP), G = N; if (!gl_FrontFacing) { N = -N; G = N; } int k = vK.x; vec2 q; vec3 T, B; plane(q, T, B); vec4 A = texture2D(uNoise, q * 6.), D = texture2D(uNoise, q * 31.); vec4 fine = texture2D(uBump, q * 70.) * 2. - 1., mid = texture2D(uBump, q * 17.) * 2. - 1.;
  float palm = vR.x, tip = vR.y, ao = mix(.18, 1., pow(vR.z, 1.2)), ro = .8; vec3 di = vec3(.02), F0 = vec3(.035); vec2 b = vec2(0.);
  if (k == 0) {
    // leather on the palm and fingertips, a tight weave on the back, a stitched seam between the two
    float s = palm + tip * .0 - .44 + (A.g - .5) * .03, lea = smoothstep(-.015, .015, s), seam = 1. - smoothstep(.012, .05, abs(s)), fw = fwidth(s); vec2 g = q / .0011; float wv = sin(g.x * 3.1416) * sin(g.y * 3.1416 + floor(g.x) * 3.1416), fade = clamp(1.3 - fwidth(g.x) * 1.6, 0., 1.);
    vec3 cl = vec3(.0175, .0180, .0190) * (1. + .55 * wv * fade) * (.75 + .5 * A.r), lt = vec3(.0135, .0128, .0122) * (.85 + .3 * A.r); di = mix(cl, lt, lea); ro = mix(.86, .52 + .25 * D.r, lea); b = mix(vec2(cos(g.x * 3.1416), cos(g.y * 3.1416)) * .22 * fade + mid.xy * .18, mid.zw * .20 + fine.xy * .20, lea);
    float crease = smoothstep(.5, .9, texture2D(uNoise, vec2(vO.z * 34., vO.x * 5.) + .2).r); ao *= 1. - crease * .12 * lea; ao *= 1. - seam * .5; float st = step(.45, fract((q.x + q.y) / .0032)); di = mix(di, vec3(.055, .053, .050), (1. - smoothstep(.006, .02, abs(s - .045))) * st * .8);
  } else if (k == 1) { di = vec3(.0095, .0097, .0105); ro = .46 + .14 * A.r; F0 = vec3(.045); b = fine.xy * .16 + mid.zw * .05; di += smoothstep(.7, .95, D.a) * .012; }
  else if (k == 2) { float rb = sin(atan(vO.y, vO.x) * 92.); di = vec3(.0125, .013, .014) * (1. + .5 * rb); b.x = rb * .3; ro = .9; }
  else if (k == 3) { di = vec3(.0085); ro = .7; vec2 g = q / .0007; b = vec2(sin(g.x * 6.28), sin(g.y * 6.28)) * .2; }
  else { // jacket sleeve: ripstop
    vec2 g = vec2(atan(vO.y, vO.x) * .045, vO.z); vec2 rp = abs(fract(g / .0052) - .5), th = g / .0009; float fade = clamp(1.3 - fwidth(th.y) * 1.2, 0., 1.), line = smoothstep(.43, .48, max(rp.x, rp.y)), w = sin(th.x * 6.283) * sin(th.y * 6.283); A = texture2D(uNoise, g * 7.); D = texture2D(uNoise, g * 30.);
    di = vec3(.0160, .0172, .0178) * (.72 + .5 * A.r) * (1. + .35 * w * fade) * (1. + .5 * line * fade); ro = .88; b = (texture2D(uBump, g * 12.).xy * 2. - 1.) * .25; ao = .55 + .45 * smoothstep(0., .03, vO.z); ao *= .7 + .3 * A.g; float hem = smoothstep(.0008, 0., abs(vO.z - .012)) * step(.4, fract(g.x / .003)); di += hem * .03; T = vec3(1., 0., 0.); B = vec3(0., 0., 1.);
  }
  N = normalize(N + mat3(modelMatrix) * (T * b.x + B * b.y) * .9); if (dot(N, V) < .02) N = normalize(N + V * (.03 - dot(N, V))); vec3 c = lightIt(N, G, V, di * 1.15, F0, ro, ao, 0., .05); float fz = pow(1. - clamp(dot(N, V), 0., 1.), 3.); if (k != 1) c += di * fz * (uKeyC * .9 + env(N, 5.) * uAmb) * ao; gl_FragColor = vec4(c, 1.);
}`;

// Fire: a star across the muzzle and two tongues along the barrel, different every shot
export const FLASH_V = /* glsl */`attribute vec3 aC; varying vec2 vT; varying float vF; void main() { vT = uv; vF = aC.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
export const FLASH_F = /* glsl */`uniform sampler2D uNoise; uniform float uSeed, uK, uArms; varying vec2 vT; varying float vF;
void main() {
  float v = 0.; if (vF < .5) { vec2 p = vT * 2. - 1.; float r = length(p), a = atan(p.y, p.x), n = texture2D(uNoise, vec2(a * .48 + uSeed, r * .16 + uSeed * 2.)).r; float arm = pow(abs(cos(a * uArms * .5 + uSeed * 9.)), 7.); float R = .20 + .34 * n * n * 2. + arm * .34; v = smoothstep(R, R * .1, r) * (.35 + n) + exp(-r * r * 60.) * 2.2; }
  else { float x = vT.x, y = abs(vT.y * 2. - 1.), n = texture2D(uNoise, vec2(x * .5 - uSeed * 3., vT.y * .35 + uSeed)).r, w = (.16 + .55 * sqrt(x) * (1. - x)) * (.5 + n); v = smoothstep(w, w * .15, y) * smoothstep(1., .35 + .5 * n, x) * (.5 + n) * smoothstep(0., .04, x); }
  v *= uK; gl_FragColor = vec4(mix(vec3(1., .30, .05), vec3(1., .80, .48), clamp(v * 1.2, 0., 1.)) * v * 13., 1.);
}`;

// Everything small that flies: sparks, chips, dust, smoke
export const BITS_V = /* glsl */`attribute vec4 aA, aBc; uniform float uPix; varying vec4 vC; varying float vS; void main() { vec4 q = modelViewMatrix * vec4(position, 1.); vC = aA; vS = aBc.y; gl_Position = aA.a > .001 ? projectionMatrix * q : vec4(2., 2., 2., 1.); gl_PointSize = clamp(aBc.x * uPix / max(-q.z, .05), 1., 420.); }`;
export const BITS_F = /* glsl */`uniform sampler2D uNoise; varying vec4 vC; varying float vS; void main() { vec2 p = gl_PointCoord - .5; float r = length(p) * 2.; if (r > 1.) discard; if (vS < 0.) { float a = smoothstep(1., .1, r); gl_FragColor = vec4(vC.rgb * a * vC.a, 0.); } else if (vS > 90.) { float a = smoothstep(1., .7, r); gl_FragColor = vec4(vC.rgb * a * vC.a, a * vC.a); } else { float n = texture2D(uNoise, p * .22 + vS).r * .7 + texture2D(uNoise, p * .7 + vS * 1.7).a * .45, a = smoothstep(1., .0, r + (n - .55) * 1.1) * vC.a; gl_FragColor = vec4(vC.rgb * a, a); } }`;
