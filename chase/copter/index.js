// The police helicopter as one object: builds the parts, the paint, the glass, the turning rotors and the flashing lights.
// The model stands on y = 0, looks towards -z, and the mast is at x = 0, z = 0. Sizes are real metres.
import * as THREE from 'three';
import {build, LAMPS} from './parts.js';
import {HUB, TAIL, ROTOR, STAB} from './shape.js';
import {makeSkin, uvPlane} from './skin.js';
import {bake, silhouette} from './bake.js';
const {PI, sin, cos, exp, max, min, abs} = Math;

// shared by all materials: soft shade from bake.js, and for the small parts a roughness, metalness and glow per point
const V0 = '#include <common>\nattribute vec4 aO;varying vec4 vO;attribute vec3 aK;varying vec3 vK;', V1 = '#include <begin_vertex>\nvO=vec4(normalMatrix*(aO.xyz*2.-1.),aO.w);vK=aK*(255./63.);';
const F0 = '#include <common>\nvarying vec4 vO;varying vec3 vK;float openTo(vec3 l){float a=clamp(vO.w,0.,1.),c=sqrt(max(0.,1.-a));return smoothstep(c-.32,c+.12,dot(normalize(vO.xyz),l)+.1)*smoothstep(0.,.16,a);}';
const SUN = ['#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );directLight.color*=openTo(directLight.direction);')];
const SHADE = ['#include <aomap_fragment>', 'float ao=vO.w;reflectedLight.indirectDiffuse*=ao;float so=clamp(pow(max(0.,dot(normal,normalize(vViewPosition)))+ao,exp2(-16.*material.roughness-1.))-1.+ao,0.,1.);reflectedLight.indirectSpecular*=so;\n#ifdef USE_CLEARCOAT\nclearcoatSpecularIndirect*=min(1.,ao*1.25);\n#endif\n'];
function wire(m, more = []) {
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', V0).replace('#include <begin_vertex>', V1); s.fragmentShader = s.fragmentShader.replace('#include <common>', F0).replace(...SUN).replace(...SHADE); for (const [a, b] of more) s.fragmentShader = s.fragmentShader.replace(a, b); };
  m.customProgramCacheKey = () => 'copter' + more.map(q => q[1]).join(''); return m;
}

export class Copter {
  constructor(renderer, {hi = false} = {}) {
    this.group = new THREE.Group; const near = hi ? build(1.25) : build(.82, .62), far = hi ? null : build(.62, .44), skin = makeSkin(hi ? 2 : 1, min(hi ? 16 : 8, renderer.capabilities.getMaxAnisotropy()));
    const env = 1.6;
    const paint = wire(new THREE.MeshPhysicalMaterial({map: skin.map, bumpMap: skin.bump, bumpScale: 1.1, roughness: .42, metalness: 0, clearcoat: 1, clearcoatRoughness: .045, envMapIntensity: env, side: THREE.DoubleSide}), [['#include <map_fragment>', '#include <map_fragment>\nif(!gl_FrontFacing)diffuseColor.rgb=vec3(.05,.053,.06);'], ['#include <clearcoat_normal_fragment_begin>', '#include <clearcoat_normal_fragment_begin>\nmaterialClearcoatOn=gl_FrontFacing?1.:0.;'], ['#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat*=materialClearcoatOn;']]);
    { const base = paint.onBeforeCompile; paint.onBeforeCompile = s => { base(s); s.fragmentShader = s.fragmentShader.replace('void main() {', 'float materialClearcoatOn=1.;\nvoid main() {'); }; }
    const PK = [['#include <roughnessmap_fragment>', 'float roughnessFactor=vK.x;'], ['#include <metalnessmap_fragment>', 'float metalnessFactor=vK.y;'], ['#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*vK.z;']];
    const fine = wire(new THREE.MeshStandardMaterial({vertexColors: true, envMapIntensity: env}), PK);
    const glass = wire(new THREE.MeshPhysicalMaterial({vertexColors: true, roughness: .03, metalness: 0, ior: 1.6, transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.7}), [['#include <opaque_fragment>', 'vec3 sp=totalSpecular;float shine=clamp(max(sp.r,max(sp.g,sp.b))*1.15,0.,1.);diffuseColor.a=opacity+(1.-opacity)*shine;outgoingLight=(totalDiffuse*opacity+sp)/max(diffuseColor.a,.001);\n#include <opaque_fragment>']]);
    this.mats = {paint, fine, glass};
    this.sets = [near, far].filter(Boolean).map(K => { tailplane(K.body); const g = {tris: 0}; for (const k in K) { g[k] = K[k].geometry(); g.tris += K[k].tris; } return g; });
    const mesh = (name, m, to, order = 0) => { const o = new THREE.Mesh(this.sets[0][name], m); o.part = name; o.castShadow = false; o.receiveShadow = false; o.renderOrder = order; to.add(o); return o; }, G = this.group;
    this.rotor = new THREE.Group; this.tail = new THREE.Group; this.lamp = new THREE.Group; this.tail.position.set(TAIL.x, TAIL.y, TAIL.z); this.lamp.position.set(0, .625, 1.56); this.lamp.rotation.order = 'YXZ'; G.add(this.rotor, this.tail, this.lamp);
    const body = mesh('body', paint, G), small = mesh('fine', fine, G), pane = mesh('glass', glass, G, 38), head = mesh('head', fine, this.rotor), blades = mesh('blades', fine, this.rotor), tr = mesh('tail', fine, this.tail), light = mesh('light', fine, this.lamp);
    Object.assign(this, {body, small, pane, head, blades, tr, light}); this.meshes = [body, small, pane, head, blades, tr, light]; G.updateMatrixWorld(true);
    for (let i = this.sets.length - 1; i >= 0; i--) { this.detail(i); bake(renderer, [body, small, head, light], [body, small, head, light], {n: hi ? 96 : 64, size: hi ? 1024 : 512}); } this.shadow = silhouette(renderer, [body, small, head, tr, light, pane], 7.4, 1.6);
    this.blur(); this.glow(); this.lit = 1; this.update(0, 1, 0);
  }
  // 0: everything, for a close look. 1: lighter, for flying, when the camera is 16 m away (only in the normal quality)
  detail(i) { i = min(i, this.sets.length - 1); if (this.level === i) return; this.level = i; for (const m of this.meshes) m.geometry = this.sets[i][m.part]; }
  // blades in motion: three soft arcs on the rotor, one thin disc on the tail
  blur() {
    const vs = 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', mk = (fs, geo, to, order) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: {k: {value: 1}, sun: {value: 1}}, vertexShader: vs, fragmentShader: fs})); m.renderOrder = order; to.add(m); return m; };
    const g = new THREE.RingGeometry(.5, ROTOR, 72, 6); g.rotateX(-PI / 2); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const r = Math.hypot(P.getX(i), P.getZ(i)); P.setY(i, HUB + .034 * r - .0011 * r * r); }
    this.disc = mk(`varying vec3 p;uniform float k,sun;void main(){float r=length(p.xz),a=atan(-p.z,p.x),s=6.2831853/3.,t=mod(a,s)/s;
      float w=.17,arc=smoothstep(0.,.05,t)*(1.-smoothstep(w,w+.10,t)),edge=(1.-smoothstep(5.28,5.34,r))*smoothstep(.55,1.15,r);
      float tip=smoothstep(4.88,4.91,r)*(1.-smoothstep(5.11,5.14,r)),wh=smoothstep(4.70,4.73,r)*(1.-smoothstep(4.88,4.91,r));
      vec3 c=mix(vec3(.05,.055,.065),vec3(.80,.55,.05),tip);c=mix(c,vec3(.8),wh);float al=(.055+.42*arc)*edge*mix(1.,1.15,max(tip,wh));gl_FragColor=vec4(c*sun,al*k);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`, g, this.rotor, 41);
    const d = new THREE.RingGeometry(.1, TAIL.r, 40, 1); d.rotateY(PI / 2); this.fan = mk(`varying vec3 p;uniform float k,sun;void main(){float r=length(p.yz),a=atan(p.z,p.y);float red=max(smoothstep(.55,.57,r)*(1.-smoothstep(.67,.69,r)),smoothstep(.79,.81,r)),s=.5+.5*cos(a*2.);vec3 c=mix(mix(vec3(.05),vec3(.8),smoothstep(.31,.33,r)),vec3(.62,.05,.03),red);gl_FragColor=vec4(c*sun,(.16+.24*s*s)*k*(1.-smoothstep(.91,.93,r)));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`, d, this.tail, 41);
  }
  // the glow around every lamp: steady position lights, a red beacon on top and below, white double flashes, and the light bar under the belly in red and blue
  glow() {
    const L = [...LAMPS.map(([p, d, c], i) => [p, d, c, i < 2 ? 0 : i === 2 ? 1 : 2, i < 2 ? .55 : i === 2 ? .7 : .9]), [[-STAB.half, STAB.y, STAB.z + .34], [-1, .2, .3], '#ffffff', 3, .8], [[STAB.half, STAB.y, STAB.z + .34], [1, .2, .3], '#ffffff', 3, .8], [[-.62, .68, .35], [-.7, -1, .5], '#ff2030', 4, 1.3], [[.62, .68, .35], [.7, -1, .5], '#2a6bff', 5, 1.3]];
    const g = new THREE.BufferGeometry, F = (n, a, k) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), k)); F('position', L.flatMap(l => new THREE.Vector3(...l[0]).addScaledVector(new THREE.Vector3(...l[1]).normalize(), .07).toArray()), 3); F('dir', L.flatMap(l => new THREE.Vector3(...l[1]).normalize().toArray()), 3); F('color', L.flatMap(l => new THREE.Color(l[2]).toArray()), 3); F('way', L.flatMap(l => [l[3], l[4]]), 2);
    this.lamps = new THREE.Points(g, new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: {t: {value: 0}, px: {value: 600}, on: {value: 1}}, vertexColors: true,
      vertexShader: `attribute vec3 dir;attribute vec2 way;uniform float t,px,on;varying vec3 c;float beat(float a,float b){return step(a,b)*step(b,a+.045);}
        void main(){vec4 m=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*dir);float f=fract(t*.95),w=way.x,k=w<.5?.75:w<1.5?.7:w<2.5?pow(.5+.5*sin(t*6.),6.)*1.25:w<3.5?beat(.0,f)+beat(.11,f):w<4.5?step(fract(t*2.2),.5)*step(.35,fract(t*8.8)):step(.5,fract(t*2.2))*step(.35,fract(t*8.8));
        k*=on*smoothstep(-.5,.25,dot(n,normalize(-m.xyz)));c=color*k;m.xyz+=normalize(-m.xyz)*.12;gl_Position=projectionMatrix*m;gl_PointSize=k<.01?0.:clamp(px*way.y*projectionMatrix[1][1]/-m.z,2.,420.);}`,
      fragmentShader: 'varying vec3 c;void main(){float r=length(gl_PointCoord-.5)*2.,a=max(0.,1.-r);gl_FragColor=vec4(c*pow(a,3.2)*.9+vec3(dot(c,vec3(.33)))*pow(a,16.)*2.2+c*exp(-r*r*260.)*3.,1.);}'})); this.lamps.frustumCulled = false; this.lamps.renderOrder = 43; this.group.add(this.lamps);
  }
  // rpm: 1 in flight, 0 standing still. At speed the blades blur, below a third of it they can be seen one by one
  update(dt, rpm, time, high = 720) {
    this.rotor.rotation.y = (this.rotor.rotation.y + dt * 23 * rpm) % (2 * PI); this.tail.rotation.x = (this.tail.rotation.x + dt * 31 * rpm) % (2 * PI);
    const k = min(1, max(0, (rpm - .22) / .3)); this.disc.material.uniforms.k.value = this.fan.material.uniforms.k.value = k; this.disc.visible = this.fan.visible = k > 0; this.blades.visible = k < 1 || this.still; this.tr.visible = true; const u = this.lamps.material.uniforms; u.t.value = time; u.px.value = high * .5;
  }
  // turn the searchlight towards a point given in the space of the model
  aim(p) { const L = this.lamp.position, x = p.x - L.x, y = p.y - L.y, z = p.z - L.z; this.lamp.rotation.set(Math.atan2(y, Math.hypot(x, z)), Math.atan2(-x, -z), 0); }
}
// the upper side of the tailplane gets its own picture
function tailplane(b) { for (let i = 0; i < b.n; i++) { const x = b.P[i * 3], y = b.P[i * 3 + 1], z = b.P[i * 3 + 2]; if (z > STAB.z - .01 && z < STAB.z + .5 && abs(x) > .05 && abs(y - STAB.y) < .05 && b.N[i * 3 + 1] > 0 && b.T[i * 2] < .05) { const t = uvPlane(x, z); b.T[i * 2] = t[0]; b.T[i * 2 + 1] = t[1]; } } }
