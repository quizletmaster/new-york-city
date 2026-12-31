// The hour of the day: the clock on the screen, the light in the city, who is out, who is asleep, and how well you are seen in the dark.
import * as THREE from 'three';
import {G,abs,min,max,sin,cos,floor,clamp,ss,lerp,save} from './ctx.js';
import {ui} from './ui.js';
const V=THREE.Vector3,_a=new V,_b=new V,_c=new V;
// how many people are out, as a share of the busiest hour
const SHARE=[[0,.34],[1,.24],[4,.16],[6,.42],[8,1],[18,1],[20,.86],[22,.62],[23,.46],[24,.34]];
const curve=(T,h)=>{for(let i=1;i<T.length;i++)if(h<=T[i][0])return lerp(T[i-1][1],T[i][1],(h-T[i-1][0])/(T[i][0]-T[i-1][0]));return T[T.length-1][1]};
export const within=(h,a,b)=>a<b?h>=a&&h<b:h>=a||h<b;
export const oclock=h=>{const m=floor(h*12+1e-6)*5,H=floor(m/60)%24;return`${H%12||12}:${String(m%60).padStart(2,'0')} ${H<12?'am':'pm'}`};
export class Clock{
  constructor(){if(!(G.hour>=0&&G.hour<24))G.hour=10.5;G.day=max(1,floor(G.day)||1);this.sent=-9;this.lights=new NightLights;G.ticks.push(dt=>this.tick(dt))}
  get h(){return G.hour}
  get night(){return within(G.hour,20,6)}
  get late(){return within(G.hour,23.5,5.5)} // the sellers nod off
  get dark(){return G.city.light.look.night} // 0 by day, 1 at night
  get share(){return curve(SHARE,G.hour)}
  get day(){return ss(6,7.6,G.hour)*(1-ss(17.7,19.2,G.hour))} // for rooms with a window
  hello(){const h=G.hour;return within(h,4,12)?'Morning.':h<17.5?'Afternoon.':within(h,17.5,22)?'Evening.':'Up late, huh?'}
  // how well you can be seen where you stand: 1 by day or under a lamp, less than half in a dark corner
  lit(x,z){const d=this.dark;return d>0?1-d*.56*(1-ss(.35,1.5,G.city.lampAt(x,z))):1}
  set(h){G.hour=((h%24)+24)%24}
  // sleep: straight to another hour
  skip(h){if(h<=G.hour)G.day++;G.hour=h;this.sent=h;G.city.setTime(h,true);G.world&&G.world.hours(true)}
  sync(snap){this.sent=G.hour;G.city.setTime(G.hour,snap)}
  tick(dt){if(!G.started)return;const o=G.hour;let h=o+dt/60*(this.night?1.5:1);if(h>=24){h-=24;G.day++}G.hour=h;
    if(!G.room&&abs(h-this.sent)>.004)this.sync();
    if(o<6.8&&h>=6.8)ui.toast(`Good morning. Day ${G.day}.`,true);if(G.room||ui.open||G.job||G.mini)return;
    this.tip('dusk',18.3,20.4,'The sun is going down. In the dark people notice you late, but street lamps give you away.');this.tip('patrol',20.6,23.4,'The night patrol is out, with lamps on their caps. Keep out of the beam.');this.tip('doze',23.5,4,'The sellers are nodding off. Tiptoe and they stay that way.')}
  tip(k,a,b,t){const F=G.flags.tips||(G.flags.tips={});if(F[k]||!within(G.hour,a,b))return;F[k]=1;ui.toast(t);save()}
  hud(){ui.set('time',()=>{const e=ui.$('#time');e.querySelector('b').textContent=`Day ${G.day}, `;e.querySelector('i').textContent=oclock(G.hour);e.classList.toggle('moon',!within(G.hour,6.6,18.6));for(const k of['rain','snow','cloud'])e.classList.toggle(k,!!G.wx&&G.wx.icon===k)},G.day*300+floor(G.hour*12+1e-6)+(G.wx?G.wx.icon:''))}
}
// ---------------------------------------------------------------- lamps on the caps of the patrol, and what a crocodile's eyes do in the dark
const N=8;
class NightLights{
  constructor(){const q=(P,ix,A)=>{const g=new THREE.InstancedBufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(ix);for(const n of['iA','iB'])g.setAttribute(n,this[A+n]=new THREE.InstancedBufferAttribute(new Float32Array(N*4),4).setUsage(THREE.DynamicDrawUsage));return g},mat=(v,f)=>new THREE.ShaderMaterial({vertexShader:v,fragmentShader:f,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,toneMapped:false}),add=(g,m,o)=>{const e=new THREE.Mesh(g,m);e.frustumCulled=false;e.renderOrder=o;e.visible=false;G.scene.add(e);return e};
    // a round glow that faces the camera: iA place and size, iB colour
    this.dot=add(q([-1,-1,0,1,-1,0,1,1,0,-1,1,0],[0,1,2,0,2,3],'d'),mat('attribute vec4 iA;attribute vec4 iB;varying vec2 q;varying vec3 c;void main(){q=position.xy;c=iB.rgb;vec4 v=viewMatrix*vec4(iA.xyz,1.);v.xyz*=1.-min(iB.w/max(-v.z,.01),.4);v.xy+=q*iA.w;gl_Position=projectionMatrix*v;}','varying vec2 q;varying vec3 c;void main(){float r=dot(q,q);if(r>1.)discard;float e=1.-r;gl_FragColor=vec4(c*(exp(-r*46.)*1.1+exp(-r*8.)*.24*e+.05*e*e),1.);}'),28);
    // the beam: a patch of light on the ground (z=0) and the lit air on the way there (z=1)
    this.beam=add(q([-1,0,0,1,0,0,1,1,0,-1,1,0,-1,0,1,1,0,1,1,1,1,-1,1,1],[0,1,2,0,2,3,4,5,6,4,6,7],'b'),mat('attribute vec4 iA;attribute vec4 iB;varying vec3 q;varying float k;void main(){q=position;k=iB.x;vec3 f=vec3(sin(iA.w),0.,cos(iA.w)),r=vec3(f.z,0.,-f.x);if(position.z<.5){vec3 p=iA.xyz+f*(1.2+position.y*8.6)+r*position.x*(.5+position.y*2.6);p.y+=.028;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);gl_Position.z-=2.2e-4*gl_Position.w;}else{vec3 a=iA.xyz+f*.16;a.y+=1.80;vec3 b=iA.xyz+f*5.2;b.y+=.1;vec3 p=mix(a,b,position.y),s=normalize(cross(b-a,cameraPosition-p));p+=s*position.x*mix(.05,.95,position.y);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}}','varying vec3 q;varying float k;void main(){float a;if(q.z<.5){float x=q.x,y=q.y;a=exp(-x*x*3.2)*(1.-smoothstep(.72,1.,abs(x)))*smoothstep(0.,.16,y)*(1.-smoothstep(.45,1.,y))*.34;}else a=(1.-abs(q.x))*(1.-abs(q.x))*(1.-q.y)*(1.-q.y)*.13;gl_FragColor=vec4(vec3(1.,.95,.80)*a*k,1.);}'),26)}
  update(cam){let d=0,b=0;const D=G.city.light.look.night,A=this.diA.array,B=this.diB.array,P=G.pl,put=(p,s,r,g,bl,k)=>{if(d>=N)return;A.set([p.x,p.y,p.z,s],d*4);B.set([r,g,bl,k],d*4);d++};
    if(D>.05){for(const n of G.people.off){if(b>=N||d>=N-2)break;const p=n.p,a=p.yaw+n.head;if(n.d>90)continue;this.biA.array.set([p.x,p.y,p.z,a],b*4);this.biB.array.set([D,0,0,0],b*4);b++;_a.set(p.x+sin(a)*.16,p.y+1.84*p.sc,p.z+cos(a)*.16);_b.copy(cam.position).sub(_a).normalize();const f=max(0,_b.x*sin(a)+_b.z*cos(a)),q=D*(.10+1.1*f*f);put(_a,.42+.5*f,q,q*.95,q*.8,.2)}
      // light from behind you comes back out of the eyes, orange
      if(P&&!P.sleep&&P.st!=='bush'){const c=P.croc,e=c.b.head.matrixWorld.elements;for(const s of['L','R']){const l=c.b['lid'+s];_a.setFromMatrixPosition(l.matrixWorld);const g=s==='L'?1:-1,x=_c.setFromMatrixPosition(c.b.head.matrixWorld).sub(_a),sg=(x.x*e[0]+x.y*e[1]+x.z*e[2])>0?-1:1;_c.set(e[0]*sg*.75+e[4]*.3+e[8]*.55,e[1]*sg*.75+e[5]*.3+e[9]*.55,e[2]*sg*.75+e[6]*.3+e[10]*.55).normalize();_b.copy(cam.position).sub(_a).normalize();const f=max(0,_c.dot(_b)),q=D*.85*f*f*(P.tip?.8:1);if(q>.02&&g)put(_a.addScaledVector(_c,.015),.085*c.scale,q,q*.36,q*.05,.05)}}}
    this.dot.geometry.instanceCount=d;this.dot.visible=d>0;this.diA.needsUpdate=this.diB.needsUpdate=true;this.beam.geometry.instanceCount=b;this.beam.visible=b>0;this.biA.needsUpdate=this.biB.needsUpdate=true}
}
