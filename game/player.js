// The crocodile as a body in the city: moving, hiding, swimming, eating, and the camera that follows.
import * as THREE from 'three';
import {G,sin,cos,abs,min,max,hypot,PI,exp,atan2,clamp,damp,ss,wrap,free,save,rand} from './ctx.js';
import {ui} from './ui.js';
import {FOOD,foodMesh} from './food.js';
import {OUTFITS} from './outfit.js';
const V=THREE.Vector3,_a=new V,_b=new V,_t=new V,_h=new V;
export const MOVE={KeyW:[0,1],ArrowUp:[0,1],KeyS:[0,-1],ArrowDown:[0,-1],KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0]};
export class Player{
  constructor(croc,ward){Object.assign(this,{croc,ward,x:0,y:0,z:0,yaw:0,dir:PI,pitch:-.12,dist:4.4,zoom:1,vx:0,vz:0,sp:0,st:'free',tip:false,up:false,blow:0,noise:0,trail:[],eat:null,hideIn:null,water:null,cover:0,still:0,camd:4.4,shake:0,seen:0,view:new V,freeLook:0,wet:0})}
  put(x,z,dir,y){this.x=x;this.z=z;this.dir=dir;this.yaw=dir+PI;this.pitch=-.12;this.y=y??this.ground(x,z);this.sp=0;this.vx=this.vz=0;this.croc.place(x,this.y,z,dir);this.trail.length=0;this.st='free';this.hideIn=this.water=null;this.camd=1;this.snap=true}
  ground(x,z){return G.room?G.room.ground?G.room.ground(x,z):0:G.city.groundHeight(x,z,this.y)}
  get outfit(){return this.ward.cur}
  wear(n){this.ward.wear(n);G.outfit=n;if(n!=='none'&&!this.up&&this.st==='free')this.stand(true)}
  stand(on){if(this.st!=='free'&&on)return;this.up=on;if(on)this.tip=false}
  // how far people have to be to notice, 1 = plain sight
  visible(){if(this.st==='bush'||this.st==='gone')return 0;if(this.st==='swim')return .22;let v=(this.tip?.62:1)*G.clock.lit(this.x,this.z);if(this.sp>3)v*=1.25;return G.wx&&!G.room?v*G.wx.veil:v}
  disguise(){return this.up&&this.outfit!=='none'&&this.blow<=0&&this.sp<2.2?OUTFITS[this.outfit].hide:0}
  giveAway(s=4){this.blow=max(this.blow,s)}
  chomp(id){if(this.eat)return;const m=foodMesh(id,G.lit);m.scale.setScalar(1.15);(G.scene).add(m);this.eat={id,t:0,m}}
  update(dt,inp){const c=this.croc,me=this;let mx=inp.x,mz=inp.z,l=hypot(mx,mz),run=inp.run&&G.stam>.02&&this.st!=='swim'&&G.hunger>0;if(this.lock){mx=mz=l=0}
    this.blow=max(0,this.blow-dt);this.wet=max(0,this.wet-dt*.05);
    if(this.eat&&this.eat.t<1.1){l*=.35}
    // what the stick asks for, seen from the camera
    let want=this.dir,go=0;if(this.goto){const g=this.goto,dx=g.x-this.x,dz=g.z-this.z,d=hypot(dx,dz);g.t=(g.t||0)+dt;if(d<(g.r||.12)||g.t>4){this.goto=null;g.done&&g.done()}else{want=atan2(dx,dz);go=min(1,.35+d);run=!!g.run}}else if(l>.08){want=atan2(mx*cos(this.yaw)-mz*sin(this.yaw),-mx*sin(this.yaw)-mz*cos(this.yaw));go=min(l,1)}
    const swim=this.st==='swim',up=this.up;let top=swim?(run||inp.run?2.6:1.7):up?(run?3.0:1.45):this.tip?.95:run?5.6:1.9;if(this.st==='bush'){top=.0}
    if(run&&go>.1&&top>2.2&&!swim){G.stam=max(0,G.stam-dt/((G.own.shoes?13:9)*(G.time<(G.rest||0)?1.8:1)*(G.wx&&G.wx.rainy?1.35:1)));if(G.stam<=.02)G.tired=1.5}else G.stam=min(1,G.stam+dt/(G.hunger<15?22:G.wx&&G.wx.rainy?4.6:7));if(G.tired>0){G.tired-=dt;top=min(top,1.9);}if(G.wx&&!swim)top*=G.wx.pace;
    const diff=wrap(want-this.dir),tr=up?6.5:swim?2.6:this.sp>3?2.9:3.6,turn=go>.05?clamp(diff*6,-tr,tr):0;this.dir=wrap(this.dir+turn*dt);const al=max(0,cos(diff));const sp=go*top*(up?.35+.65*al:al*al*.92+.08*al);this.sp=damp(this.sp,sp,this.sp<sp?(up?7:4.2):9,dt);if(this.sp<.02)this.sp=0;
    const fx=sin(this.dir),fz=cos(this.dir),S=c.scale;this.vx=fx*this.sp;this.vz=fz*this.sp;
    const from={x:this.x,z:this.z};this.x+=this.vx*dt;this.z+=this.vz*dt;
    if(swim){const w=this.water;if(!w.test(this.x,this.z,.35)&&w.bay&&G.city.bay.onBeach(this.x,this.z)){this.st='free';this.water=null;this.wet=1;this.y=this.ground(this.x,this.z);return this.update(0,{x:0,z:0})} // feet on the pebbles again
      if(!w.test(this.x,this.z,.35)){ // slide along the bank
        const a=atan2(from.x-w.x,from.z-w.z);let ok=false;for(const k of[.35,-.35,.8,-.8,1.3,-1.3]){const d=this.dir+k,x=from.x+sin(d)*this.sp*dt*.7,z=from.z+cos(d)*this.sp*dt*.7;if(w.test(x,z,.35)){this.x=x;this.z=z;ok=true;break}}if(!ok){this.x=from.x;this.z=from.z}}
      const h=w.height?w.height(this.x,this.z):w.y;if(this.y>h+.5){this.vy=(this.vy||0)-9.8*dt;this.y+=this.vy*dt;if(this.y<=h+.5){const v=min(1,-this.vy/16);this.y=h-.3-1.5*v;this.shake=.25*v;G.snd&&G.snd.splash(v)}}else{this.vy=0;this.y=damp(this.y,h-.3,w.bay?7:4,dt)}}
    else if(this.st!=='bush'){const P={x:this.x,z:this.z},h=up?1.5:.5;this.hit(P,up?.33:.3,h,from);if(!up){const hx=fx*.98*S,hz=fz*.98*S,q={x:P.x+hx,z:P.z+hz},q0={x:q.x,z:q.z};this.hit(q,.16,h);const dx=q.x-q0.x,dz=q.z-q0.z;if(dx||dz){P.x+=dx;P.z+=dz;const side=dx*fz-dz*fx;if(abs(side)>1e-4)this.dir=wrap(this.dir+clamp(side*3,-1.6*dt*2,1.6*dt*2));this.hit(P,.3,h,from)}}
      this.x=P.x;this.z=P.z;const g=this.ground(this.x,this.z);this.y=abs(g-this.y)>.9?g:damp(this.y,g,14,dt);
      // wading in from the beach: where it gets deep the animal swims
      const b=G.city.bay;if(!G.room&&!up&&!this.lock&&this.outfit==='none'&&this.z>150&&this.st==='free'&&b.onBeach(this.x,this.z)&&b.shore(this.x,this.z)>1.5)this.dive(G.city.waters[2])}
    const real=hypot(this.x-from.x,this.z-from.z)/max(dt,1e-3);if(real<this.sp*.4&&this.sp>.3)this.sp=max(real,this.sp*.86);
    this.still=this.sp<.1?this.still+dt:0;this.noise=swim?.5:this.tip?.6:this.sp>3?6:this.sp>.3?2.2:.3;if(up)this.noise*=.6;if(G.wx)this.noise*=G.wx.hush;
    const T=this.trail,q=T[T.length-1];if(!q||hypot(q.x-this.x,q.z-this.z)>.7){T.push({x:this.x,y:this.y,z:this.z,t:G.time,s:!swim&&!!G.wx&&G.wx.marks(this.x,this.z)});if(T.length>150)T.shift()}
    // --- eating: toss the head back, snap, swallow
    let jaw=0,hold=null;if(this.eat){const e=this.eat;e.t+=dt;const u=e.t;jaw=u<.45?ss(0,.4,u)*.62:u<.62?.62*(1-ss(.45,.55,u)):u<1.9?.12*max(0,sin((u-.62)*15)):0;c.mouth(_t);if(u<.5){_t.addScaledVector(_a.set(fx,0,fz),.06);e.m.position.copy(_t);e.m.position.y-=.02;e.m.rotation.y=this.dir+PI/2;const k=1-ss(.38,.5,u);e.m.visible=k>.05;e.m.scale.setScalar(1.15*max(k,.05))}else e.m.visible=false;if(u>1.9){e.m.parent.remove(e.m);this.eat=null}}
    c.wantJaw=max(jaw,this.gape||0);
    if(this.carry){const m=this.carry;hold=sg=>_h.set(sg*.10,.72*S,.42*S).applyAxisAngle(_a.set(0,1,0),this.dir).add(_b.set(this.x,this.y,this.z)).clone();if(up){m.position.set(this.x,this.y,this.z).add(_a.set(0,.78*S,.46*S).applyAxisAngle(_b.set(0,1,0),this.dir));m.rotation.y=this.dir}else{c.mouth(m.position);m.position.y-=.06;m.rotation.y=this.dir+PI/2;c.wantJaw=max(c.wantJaw,.16)}}
    else if(G.wx&&G.wx.um>.02){const k=G.wx.um;hold=sg=>sg>0?null:_h.set(-.17,(.55+.33*k)*S,(.20+.10*k)*S).applyAxisAngle(_a.set(0,1,0),this.dir).add(_b.set(this.x,this.y,this.z)).clone()}
    c.pos.set(this.x,this.y,this.z);c.yaw=this.dir;const gy=this.st==='swim'&&this.water.height?(x,z)=>{const h=this.water.height(x,z);return this.y>h+.5?this.y:h-(this.sink??.23)}:this.st==='swim'?()=>this.water.y-(this.sink??.23)+.015*sin(G.time*1.7):this.st==='bush'?()=>this.y:(x,z)=>{const g=this.ground(x,z);return abs(g-this.y)>.3?this.y:g};
    c.update(dt,{speed:this.st==='bush'?0:min(real*1.05,this.sp),turn,sneak:this.tip||this.st==='bush'||swim,upright:up,afloat:this.st==='swim'&&this.water.bay,ground:gy,hold,sleep:this.sleep,squint:this.tip?.12:0});this.ward.update()}
  hit(P,r,h,from){if(G.room)G.room.collide(P,r,h);else G.city.collide(P,r,this.y,h,from)}
  // --- the camera swings behind, stays out of walls
  camera(dt,cam,auto){const S=this.croc.scale,up=this.croc.up,want=(this.camWant||4.4)*this.zoom,hy=.62+.62*up+(this.st==='swim'?.12:0),k=1-exp(-16*dt);
    if(auto&&this.freeLook<=0&&this.sp>1){const d=wrap(this.dir+PI-this.yaw);this.yaw=wrap(this.yaw+clamp(d,-1,1)*min(1,dt*(this.sp>3?1.1:.55))*(abs(d)<2.6?1:0))}this.freeLook-=dt;
    _t.set(this.x+sin(this.dir)*.35*(1-up),this.y+hy,this.z+cos(this.dir)*.35*(1-up));if(this.snap){this.view.copy(_t);this.snap=false;this.camd=want}else this.view.lerp(_t,k);
    const cp=cos(this.pitch);_a.set(sin(this.yaw)*cp,-sin(this.pitch),cos(this.yaw)*cp);_b.copy(this.view).addScaledVector(_a,want);let f=1;if(G.room){f=G.room.clip?G.room.clip(this.view,_b):1}else{f=G.city.cameraClip(this.view,_b,.16);const t=G.city.traffic,w=this.view;if(t)for(let i=2;i<=9;i++){const k=f*i/9;if(t.clip(w.x+(_b.x-w.x)*k,w.y+(_b.y-w.y)*k,w.z+(_b.z-w.z)*k)){f=max(.14,f*(i-1.3)/9);break}}}
    const d=max(.7,want*f);this.camd=d<this.camd?damp(this.camd,d,22,dt):damp(this.camd,d,4,dt);cam.position.copy(this.view).addScaledVector(_a,this.camd);if(!G.room){const g=G.city.groundHeight(cam.position.x,cam.position.z,cam.position.y)+.16;if(cam.position.y<g&&g<this.y+1.1)cam.position.y=g;if(this.st==='swim'&&this.water.bay){ // above the waves, and above the quay when the wall stands behind the swimmer
      const q=cam.position,v=this.view,M=(a)=>this.water.height(v.x+(q.x-v.x)*a,v.z+(q.z-v.z)*a),H=max(M(1)+.55,M(.66)+.6,M(.33)+.5),L=this.y<1&&g>H+.4?g+.5:-99;this.duck=damp(this.duck||0,max(0,L-q.y),7,dt);this.rise=this.y>H+1?0:damp(this.rise||0,max(0,H-q.y-this.duck),9,dt);q.y=max(q.y+this.duck+this.rise,M(1)+.3)}else if(this.st==='swim'){const H=this.water.y,u=q=>G.city.groundHeight(q.x,q.z)>H+.7?1:0;this.duck=damp(this.duck||0,max(u(cam.position),u(this)),6,dt);cam.position.y=max(H+.2,cam.position.y+(min(cam.position.y,H+.5)-cam.position.y)*this.duck)}else this.duck=0}else cam.position.y=max(.15,cam.position.y);
    if(this.shake>0){this.shake-=dt;cam.position.x+=rand(-.03,.03)*this.shake*3;cam.position.y+=rand(-.03,.03)*this.shake*3}
    _t.copy(this.view);_t.y+=.05;cam.lookAt(_t);cam.updateMatrixWorld()}
  // --- hiding places
  hide(b){if(this.st==='bush'){this.leave();return}this.stand(false);this.st='bush';this.hideIn=b;this.back={x:this.x,z:this.z};this.x=b.x;this.z=b.z;this.y=G.city.groundHeight(b.x,b.z);this.sp=0;b.shake=1;this.tip=false;G.snd&&G.snd.rustle();G.people.tuck()}
  leave(){const b=this.hideIn;let k=0;for(;k<24;k++){const a=this.yaw+PI+(k&1?-1:1)*(k>>1)*.27,x=b.x+sin(a)*(b.r+.75),z=b.z+cos(a)*(b.r+.75);if(free(x,z,.4,.6,this.y)){this.x=x;this.z=z;this.dir=a;break}}if(k===24){this.x=this.back.x;this.z=this.back.z}b.shake=1;this.st='free';this.hideIn=null;G.snd&&G.snd.rustle()}
  dive(w){const e=w.entry&&w.entry(this.x,this.z,this.y,this.dir);this.stand(false);if(this.outfit!=='none'){this.wear('none');ui.toast('You fold your clothes and slip in.')}let r=0;this.vy=0;
    if(w.bay){if(e){this.x=e[0];this.z=e[1];r=1}else if(w.test(this.x,this.z,.7))r=1;if(!r)return;const h=w.height(this.x,this.z);this.st='swim';this.water=w;this.tip=false;this.vy=this.y>h+.6?2.2:0;if(this.y<=h+.6){this.y=h-.2;G.snd&&G.snd.splash()}G.people.tuck();return}
    for(let k=0;k<40;k++){const x=this.x+(w.x-this.x)*k/40,z=this.z+(w.z-this.z)*k/40;if(w.test(x,z,.7)){this.x=x;this.z=z;r=1;break}}
    if(!r&&w.name==='falls'){const a=atan2(this.x-w.x,this.z-w.z);const s=abs(sin(a))<.16?(a<0?-1:1)*.2+0:0;this.x=w.x+sin(a+s)*16.2;this.z=w.z+cos(a+s)*16.2;r=1}if(!r)return;this.st='swim';this.water=w;this.y=w.y-.2;this.tip=false;G.snd&&G.snd.splash();G.people.tuck()}
  bank(){const w=this.water;for(let q=0;q<2;q++)for(let k=0;k<20;k++){const a=this.dir+(k&1?-1:1)*(k>>1)*.3;for(const d of q?[1.4,1.9,2.4,3]:[1.1,1.5,2]){const x=this.x+sin(a)*d,z=this.z+cos(a)*d;if(!w.test(x,z,-.3)&&free(x,z,.4,.6,0)&&G.city.groundHeight(x,z,0)>(w.bay&&G.city.bay.onBeach(x,z)?-3:-.3)&&!(w.bay&&this.y>w.y+4))return[x,z,a]}}return null}
  climb(){const b=this.bank();if(!b)return;this.x=b[0];this.z=b[1];this.dir=b[2];this.y=G.city.groundHeight(b[0],b[1],0);this.st='free';this.water=null;this.wet=1;G.snd&&G.snd.splash()}
}
