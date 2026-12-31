// The people of the city: where they walk, what they see, what they do about it, and animal control.
import * as THREE from 'three';
import {G,sin,cos,abs,min,max,hypot,PI,TAU,floor,atan2,random,clamp,lerp,damp,ss,wrap,pick,rand,sees,free} from './ctx.js';
import {ui} from './ui.js';
import {SKIN,HAIR,TOP,BOTTOM} from './crowd.js';
import {Kit,picture} from './kit.js';
const CURIOUS=['Is that a dog?','What is that?','Huh?','Big lizard…','Did that log move?','Am I seeing things?'],SHOUT=['CROCODILE!','It has TEETH!','Somebody call animal control!','That is not a dog!','Alligator! No, wait. CROCODILE!','Run!','It ate a hot dog. IT ATE A HOT DOG!'],COAT=['Nice coat.','Morning.','Cold one, huh?','Love the hat.','Do I know you?','Long face, that one.','Rough night, pal?'],THEFT=['Hey! That is mine!','THIEF! A scaly thief!','My lunch!','Drop it!'],OFFI=['There it is!','Come here, big fella!','Easy now…','Dispatch, it is wearing a coat.','I have the net!'],LOST=['Where did it go?','Lost it.','It was right here!','Sewer. It is always the sewer.'];
const C=new THREE.Color,M=new THREE.Matrix4;
export class People{
  constructor(crowd){this.crowd=crowd;this.all=[];this.gear=[];this.walk=[];this.off=[];this.heat=0;this.quiet=0;this.last=null;this.lastCall=-9;this.marks=[];this.max=0;
    // routes as lines with lengths, and which line can be reached from which end
    this.R=[...G.city.routes.map(r=>({name:r.name,w:r.width,P:r.points.map(p=>[p.x,p.z])})),...G.city.paths.map((r,i)=>({name:'Park path '+i,park:1,w:r.width,P:r.points.map(p=>[p.x,p.z])}))].map(r=>{const L=[0];for(let i=1;i<r.P.length;i++)L.push(L[i-1]+hypot(r.P[i][0]-r.P[i-1][0],r.P[i][1]-r.P[i-1][1]));r.L=L;r.len=L[L.length-1];r.ring=/Round/.test(r.name);r.cross=/crosswalk/.test(r.name);if(r.cross){const[a,b]=r.P,ax=abs(a[0]-b[0])>abs(a[1]-b[1]),cz=[0,-109,-207].reduce((m,z)=>abs(z-(a[1]+b[1])/2)<abs(m-(a[1]+b[1])/2)?z:m),cx=[0,115,230].reduce((m,x)=>abs(x-(a[0]+b[0])/2)<abs(m-(a[0]+b[0])/2)?x:m);r.sig=(cz===-109||(cx===230&&cz===-207)?10:0)+(ax?5:2)}return r});
    const near=(q,x,z)=>{let b=[1e9,0];for(let i=1;i<q.P.length;i++){const[ax,az]=q.P[i-1],[bx,bz]=q.P[i],l=q.L[i]-q.L[i-1]||1,t=clamp(((x-ax)*(bx-ax)+(z-az)*(bz-az))/(l*l),0,1),d=hypot(x-ax-(bx-ax)*t,z-az-(bz-az)*t);if(d<b[0])b=[d,q.L[i-1]+t*l]}return b};
    for(const r of this.R)r.ends=[r.P[0],r.P[r.P.length-1]].map(([x,z])=>this.R.filter(q=>q!==r).map(q=>[q,...near(q,x,z)]).filter(a=>a[1]<5.2));
    this.fan();}
  // the light fans on the ground that show where somebody looks
  fan(){const n=14,g=new THREE.InstancedBufferGeometry,p=[],ix=[];for(let j=0;j<=5;j++)for(let i=0;i<=n;i++)p.push((i/n-.5)*2,j/5,0);for(let j=0;j<5;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i;ix.push(a,a+n+1,a+1,a+1,a+n+1,a+n+2)}g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);this.fa=new THREE.InstancedBufferAttribute(new Float32Array(40*4),4);this.fb=new THREE.InstancedBufferAttribute(new Float32Array(40*4),4);g.setAttribute('fa',this.fa);g.setAttribute('fb',this.fb);
    const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6,vertexShader:'attribute vec4 fa;attribute vec4 fb;varying vec2 q;varying float s;varying float o;void main(){float a=fa.w+position.x*fb.y;float r=position.y*fb.x;vec3 p=vec3(fa.x+sin(a)*r,fa.y+.03+position.y*.02,fa.z+cos(a)*r);q=position.xy;s=fb.z;o=fb.w;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',fragmentShader:'varying vec2 q;varying float s;varying float o;void main(){vec3 c=mix(vec3(1.,.96,.78),vec3(1.,.72,.1),smoothstep(0.,.35,s));c=mix(c,vec3(.95,.13,.05),smoothstep(.45,.95,s));float e=smoothstep(1.,.86,abs(q.x))*smoothstep(1.,.55,q.y)*smoothstep(.0,.08,q.y);float l=smoothstep(.93,.97,abs(q.x))*(1.-q.y);gl_FragColor=vec4(c,(e*.22+l*.30)*o*(.75+s*.7));}'});this.fans=new THREE.Mesh(g,m);this.fans.frustumCulled=false;this.fans.renderOrder=4;G.scene.add(this.fans);
    // question and exclamation marks
    this.sp=['?','!'].map((t,i)=>{const c=document.createElement('canvas');c.width=c.height=96;const x=c.getContext('2d');x.font='900 88px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.lineWidth=16;x.lineJoin='round';x.strokeStyle='#17201b';x.strokeText(t,48,52);x.fillStyle=i?'#ff3a24':'#ffc52e';x.fillText(t,48,52);return new THREE.SpriteMaterial({map:Object.assign(new THREE.CanvasTexture(c),{colorSpace:THREE.SRGBColorSpace}),depthTest:false,transparent:true,toneMapped:false,fog:false})});this.spr=[...Array(8)].map(()=>{const s=new THREE.Sprite(this.sp[0]);s.visible=false;s.renderOrder=20;G.scene.add(s);return s})}
  at(r,s){s=clamp(s,0,r.len);let i=1;while(i<r.L.length-1&&r.L[i]<s)i++;const a=r.P[i-1],b=r.P[i],l=r.L[i]-r.L[i-1]||1,t=(s-r.L[i-1])/l,nx=(b[0]-a[0])/l,nz=(b[1]-a[1])/l;return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,nx,nz]}
  person(o={}){const look=o.look||pick(['suit','blazer','hoodie','office','hoodie','office','suit']),b=BOTTOM[look]&&pick(BOTTOM[look]),t=TOP[look]&&pick(TOP[look]);const tone=floor(random()*SKIN.length);const p=this.crowd.add(look,{top:t,bottom:b||t,skin:SKIN[tone],hair:tone>3?'#ffffff':pick(HAIR),sc:rand(.95,1.05),speed:0,...o});return p}
  npc(p,kind,o={}){const n={p,kind,st:'walk',sus:0,seenT:9,t:0,think:random()*.2,head:0,wantHead:0,sp:0,v0:rand(1.15,1.5),say:random()*20,range:13,half:.95,...o};Object.defineProperties(n,{x:{get:()=>p.x,set:v=>p.x=v},y:{get:()=>p.y},z:{get:()=>p.z,set:v=>p.z=v},h:{get:()=>1.95*p.sc}});n.obs={x:0,z:0,fx:0,fz:1,hw:.45,hl:.45,ghost:1};this.all.push(n);return n}
  remove(n){const i=this.all.indexOf(n);if(i>=0)this.all.splice(i,1);this.crowd.remove(n.p);n.gone=true;if(n.gear){for(const m of n.gear)m.parent&&m.parent.remove(m);this.gear.push(n.gear);n.gear=null}for(const l of[this.walk,this.off]){const j=l.indexOf(n);if(j>=0)l.splice(j,1)}}
  hiddenSpot(x,z,d){const c=G.cam;if(d>58)return true;_f.set(x-c.position.x,0,z-c.position.z);c.getWorldDirection(_g);return _f.x*_g.x+_f.z*_g.z<0||G.city.hiddenAt(x,z)||!sees(c.position.x,c.position.y,c.position.z,x,1.2,z)}
  spawn(near){const P=G.pl;for(let k=0;k<14;k++){const r=pick(this.R);if(r.cross)continue;const s=random()*r.len,[x,z]=this.at(r,s),d=hypot(x-P.x,z-P.z);if(d<(near?7:24)||d>66||(!near&&!this.hiddenSpot(x,z,d)))continue;const n=this.npc(this.person(),'walk');this.route(n,r,s,random()<.5?1:-1);n.x=x+n.ox;n.z=z+n.oz;n.p.y=G.city.groundHeight(n.x,n.z);n.p.yaw=atan2(n.tx-n.x,n.tz-n.z);n.sp=n.v0;this.crowd.play(n.p,'walk');n.p.was=null;n.p.mix=1;this.walk.push(n);return n}return null}
  route(n,r,s,dir){n.r=r;n.s=s;n.dir=dir;n.off=rand(-.5,.5)*max(.4,r.w-1.1);this.carrot(n)}
  carrot(n){const[x,z,nx,nz]=this.at(n.r,n.s+n.dir*1.5);n.ox=nz*n.off;n.oz=-nx*n.off;n.tx=x+n.ox;n.tz=z+n.oz}
  next(n){const e=n.dir>0?1:0,o=n.r.ends[e];if(!o.length||random()<.04){n.dir*=-1;return}const[q,,s]=pick(o);const a=s,b=q.len-s;this.route(n,q,s,a<3?1:b<3?-1:random()<.5?1:-1)}
  // ---------------------------------------------------------------- one step for everybody
  update(dt){const P=G.pl,cam=G.cam,sig=G.city.uniforms.uSig.value,want=G.hi?34:24;if(this.walk.length<want&&(this.sT=(this.sT||0)-dt)<0){this.sT=.12;this.spawn()}
    const ex=G.city.traffic.extra;for(let i=ex.length;i--;)if(ex[i].ghost)ex.splice(i,1);this.max=0;let top=null;
    const hx=P.x+sin(P.dir)*1.0*(1-P.croc.up),hz=P.z+cos(P.dir)*1.0*(1-P.croc.up),hy=P.y+.32+.95*P.croc.up,vis=P.visible(),dis=P.disguise();
    for(const n of[...this.all]){const p=n.p,d=hypot(p.x-P.x,p.z-P.z);n.d=d;if(n.kind==='walk'&&d>82){this.remove(n);continue}
      if(n.friend){this.move(n,dt);continue}
      // --- eyes
      n.think-=dt;if(n.think<0&&n.kind!=='officer'){const k=.12;n.think=k;n.see=false;if(d<n.range*1.35&&n.st!=='flee'&&!(n.busy>0)&&G.mode!=='drive'&&!P.gone){const R=n.range*vis,a=abs(wrap(atan2(hx-p.x,hz-p.z)-p.yaw-n.head)),hd=hypot(hx-p.x,hz-p.z);if((hd<R&&a<n.half)||(d<1.5&&vis>.5)){if(sees(p.x,1.62*p.sc+p.y,p.z,hx,hy,hz)||sees(p.x,1.62*p.sc+p.y,p.z,P.x,hy,P.z))n.see=true}
          if(n.see){const near=1-clamp(hd/(R+.01),0,1);if(dis>0){const w=hd<1.7?(1-dis)*.32:0;n.sus=n.sus+(w-.10)*k;if(hd<3.4&&n.say<0&&random()<.10){n.say=rand(14,40);ui.say(n,pick(COAT))}}else n.sus+=k*(.35+2.4*near*near)*(P.blow>0?1.7:1)}else n.sus-=k*.22;
          if(d<P.noise&&!n.see&&dis<=0&&n.st==='walk'){n.wantHead=clamp(wrap(atan2(P.x-p.x,P.z-p.z)-p.yaw),-1.2,1.2);n.hold=.8}}else n.sus-=k*.2;n.sus=clamp(n.sus,0,1)}
      n.say-=dt;n.busy=max(0,(n.busy||0)-dt);if(n.see){n.seenT=0;if(dis<=0){n.wantHead=clamp(wrap(atan2(hx-p.x,hz-p.z)-p.yaw),-1.15,1.15);n.hold=.4}}else n.seenT+=dt;
      if(n.sus>.45&&!n.asked&&n.st!=='flee'&&dis<=0){n.asked=true;ui.say(n,pick(CURIOUS),1.8)}if(n.sus<.1)n.asked=false;
      if(n.sus>=1&&n.st!=='flee'&&n.st!=='shout'&&n.kind!=='officer')this.panic(n);
      if(n.st!=='flee'&&n.kind!=='officer'&&n.sus>this.max){this.max=n.sus;top=n}
      this.move(n,dt);
      n.hold=(n.hold||0)-dt;if(n.hold<0&&n.kind!=='vendor')n.wantHead=n.glance?n.glance:0;n.head=damp(n.head,n.wantHead,6,dt);p.head=n.head;
      if(n.r&&n.r.cross&&p.y<-.05&&n.st==='walk'){n.obs.x=p.x;n.obs.z=p.z;ex.push(n.obs)}}
    this.law(dt);this.draw(dt)}
  panic(n,line){n.st='shout';n.t=0;n.sus=1;const f=random()<.5;this.crowd.play(n.p,f?'scared':'shout');ui.say(n,line||pick(SHOUT),2.6);G.snd&&G.snd.gasp();this.call(1);if(n.kind==='walk')n.wantHead=0;if(!G.flags.spot){G.flags.spot=1;ui.toast('Spotted! Get out of sight: bushes, water or a corner.')}}
  move(n,dt){const p=n.p,P=G.pl,K=this.crowd;n.t+=dt;let v=0,face=null;
    if(n.kind==='officer'){this.chase(n,dt);return}
    if(n.st==='shout'){face=atan2(P.x-p.x,P.z-p.z);if(n.t>1.7){n.t=0;if(n.kind==='vendor'||n.stay){n.st='wary'}else{n.st='flee';K.play(p,'run');const o=n.r?this.at(n.r,n.s+3):null;if(o){const a=(o[0]-P.x)**2+(o[1]-P.z)**2,q=this.at(n.r,n.s-3),b=(q[0]-P.x)**2+(q[1]-P.z)**2;n.dir=a>b?1:-1}}}}
    else if(n.st==='wary'){face=atan2(P.x-p.x,P.z-p.z);if(n.t>5&&n.sus<.6||n.t>12){n.st=n.home?'stand':'walk';n.sus=0;K.play(p,n.clip||'idle')}else if(n.t>2.4&&p.clip==='shout'||p.clip==='scared')K.play(p,'idle')}
    else if(n.st==='flee'){v=3.9;if(n.t>7&&n.d>14){n.st='walk';n.sus=0;K.play(p,'walk')}}
    else if(n.st==='walk'&&n.r){v=n.v0;if(n.sus>.45&&n.see){v=0;face=atan2(P.x-p.x,P.z-p.z)}}
    if(n.st==='walk'||n.st==='flee'){const r=n.r;if(!r){n.st='stand'}else{
        const e=r.cross?(n.dir>0?n.s:r.len-n.s):9;if(r.cross&&e<1.3&&v&&n.st==='walk'&&!(sig(r)))v=0;
        const lag=hypot(n.tx-p.x,n.tz-p.z);if(v&&lag<2.4)n.s+=n.dir*max(v,.6)*dt;if(r.ring)n.s=(n.s+r.len)%r.len;else if(n.s>r.len||n.s<0)this.next(n);this.carrot(n);
        if(v){let a=atan2(n.tx-p.x,n.tz-p.z);
          // step round people and the animal
          for(const o of this.all){if(o===n)continue;const dx=o.x-p.x,dz=o.z-p.z,q=hypot(dx,dz);if(q<1.5&&q>.01){const s=dx*sin(p.yaw)+dz*cos(p.yaw),l=dx*cos(p.yaw)-dz*sin(p.yaw);if(s>0&&abs(l)<.65){a+=(l>0?-1:1)*.5*(1.6-q);if(q<.75&&s>.3)v*=.45}}}
          if(n.d<1.9){const l=(P.x-p.x)*cos(p.yaw)-(P.z-p.z)*sin(p.yaw),s=(P.x-p.x)*sin(p.yaw)+(P.z-p.z)*cos(p.yaw);if(s>0&&abs(l)<.9)a+=(l>0?-1:1)*.7}
          const w=wrap(a-p.yaw);p.yaw+=clamp(w*5,-3.2,3.2)*dt;v*=max(.25,cos(w));}}}
    n.sp=damp(n.sp,v,6,dt);if(n.sp<.05)n.sp=0;p.speed=n.sp;
    if(n.sp>0){p.x+=sin(p.yaw)*n.sp*dt;p.z+=cos(p.yaw)*n.sp*dt;if(n.st==='flee'||n.d<30){const q=_c;q.x=p.x;q.z=p.z;G.city.collide(q,.26,p.y,1.7);p.x=q.x;p.z=q.z}p.y=damp(p.y,G.city.groundHeight(p.x,p.z),14,dt)}
    if(face!==null)p.yaw+=clamp(wrap(face-p.yaw)*5,-4,4)*dt;
    if(n.st==='walk'){const w=n.sp>.25;if(w!==(p.clip==='walk'))K.play(p,w?'walk':'idle')}
    if(n.st==='stand'&&n.tick)n.tick(n,dt);
    if(n.home&&n.st==='stand')p.yaw+=clamp(wrap(n.home.yaw-p.yaw)*4,-2.5,2.5)*dt}
  // ---------------------------------------------------------------- animal control
  call(k=1){const P=G.pl;this.quiet=0;this.last={x:P.x,z:P.z};if(G.time-this.lastCall<5&&this.heat>0)return;this.lastCall=G.time;const h=this.heat;this.heat=min(3,this.heat+k);if(this.heat>h){this.eta=this.off.length?1.5:4.5;if(!h)ui.toast('Animal control is on the way!');G.snd&&G.snd.whistle()}}
  tuck(){this.tucked=G.time}
  sendOfficer(){const P=G.pl,T=P.trail;let best=null;const ok=(x,z)=>{const d=hypot(x-P.x,z-P.z);return d>20&&d<60&&free(x,z,.4)&&G.city.groundHeight(x,z)>-.4&&this.hiddenSpot(x,z,d)};for(let i=T.length-1;i>=0;i--){if(ok(T[i].x,T[i].z)){best=[T[i].x,T[i].z,i];if(hypot(T[i].x-P.x,T[i].z-P.z)>30)break}}
    if(!best){let q=1e9;for(const r of this.R)for(let s=0;s<r.len;s+=6){const[x,z]=this.at(r,s),d=hypot(x-P.x,z-P.z);if(d<22||d>62)continue;const c=abs(d-34)+(this.hiddenSpot(x,z,d)?0:60)+(sees(x,.9,z,P.x,.9,P.z)?0:25);if(c<q){q=c;best=[x,z,-1]}}}if(!best)return;
    const p=this.crowd.add('officer',{x:best[0],z:best[1],skin:pick(SKIN),hair:'#ffffff',speed:0});p.y=G.city.groundHeight(p.x,p.z);const n=this.npc(p,'officer',{st:'chase',range:17,half:1.1,ti:best[2],know:G.time,v0:4.35+this.heat*.13});n.last={x:P.x,z:P.z};p.yaw=atan2(P.x-p.x,P.z-p.z);this.crowd.play(p,'netrun');this.off.push(n);n.gear=this.gear.pop()||this.makeGear();for(const m of n.gear)G.scene.add(m)}
  // cap, and a pole with a hoop and a net
  makeGear(){const k=new Kit;k.lathe(0,0,0,[[.001,.072],[.06,.066],[.096,.045],[.101,.01],[.100,-.02]],20,'#2f4a24',[1,1,1.14]);k.disc(0,-.012,.115,.082,.075,'#1c2a16',.008);k.box(0,.028,.112,.06,.034,.006,'#ffc52e',0,0,-.2);const cap=k.mesh(G.lit),q=new Kit;q.bar([0,0,-.35],[0,0,1.05],.014,'#c8a06a',8);const P=[];for(let i=0;i<=20;i++){const a=i/20*TAU;P.push([sin(a)*.27,0,1.32-cos(a)*.27])}q.tube(P,.011,'#8a9298',6);const pole=q.mesh(G.lit),t=picture(64,64,(c,w)=>{c.clearRect(0,0,w,w);c.strokeStyle='#fff';c.lineWidth=8;c.beginPath();c.moveTo(0,0);c.lineTo(w,w);c.moveTo(w,0);c.lineTo(0,w);c.stroke()},{wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping});t.repeat.set(12,5);const g=new THREE.SphereGeometry(.268,18,8,0,TAU,PI/2,PI/2);g.scale(1,1.5,1);const net=new THREE.Mesh(g,G.lit(new THREE.MeshLambertMaterial({map:t,color:'#f2ead2',alphaTest:.4,side:THREE.DoubleSide})));net.position.set(0,0,1.32);pole.add(net);for(const m of[cap,pole,net]){m.castShadow=true;m.frustumCulled=false}cap.matrixAutoUpdate=pole.matrixAutoUpdate=false;return[cap,pole]}
  carryGear(){for(const n of this.off){const[c,p]=n.gear;c.visible=p.visible=n.p.vis;if(!n.p.vis)continue;const h=this.crowd.looks[n.p.look].data.J;this.crowd.bone(n.p,'head',M);_v.set(0,h.eye?h.eye[1]+.075:1.76,(h.eye?h.eye[2]:.08)-.088);c.matrix.copy(M).multiply(_m.makeTranslation(_v.x,_v.y,_v.z));c.matrixWorldNeedsUpdate=true;this.crowd.bone(n.p,'hand_r',M);const H=h.hand&&h.hand.r;_v.set(H?H[0]:0,H?H[1]:1,H?H[2]:0).applyMatrix4(M);this.crowd.bone(n.p,'hand_l',M);const L=h.hand&&h.hand.l;_g.set(L?L[0]:0,L?L[1]:1,L?L[2]:0).applyMatrix4(M);_f.copy(_g).sub(_v);if(_f.length()<.12)_f.set(sin(n.p.yaw),.3,cos(n.p.yaw));_f.normalize();if(_f.x*sin(n.p.yaw)+_f.z*cos(n.p.yaw)<0)_f.negate();_q.setFromUnitVectors(_z,_f);p.matrix.compose(_v,_q,_one);p.matrixWorldNeedsUpdate=true}}
  law(dt){const P=G.pl;if(this.heat>0){if(this.off.length<this.heat&&(this.eta=(this.eta||0)-dt)<0){this.eta=2.5;this.sendOfficer()}
      const seen=this.off.some(o=>o.see)||this.all.some(n=>n.kind!=='officer'&&n.see&&n.sus>.9&&P.disguise()<=0);if(seen){this.quiet=0;this.last={x:P.x,z:P.z}}else this.quiet+=dt;
      if(this.quiet>11){this.heat=0;for(const o of this.off){o.st='leave';o.t=0}if(this.off.length)ui.say(pick(this.off),pick(LOST),3);ui.toast('They gave up. You are clear.',true);G.stats&&(G.stats.escaped=1);G.bus.emit('escaped')}
      ui.law(seen?'Animal control sees you':this.off.length?`Animal control is searching (${Math.ceil(11-this.quiet)})`:'Animal control is on the way',seen)}else ui.law('')}
  chase(n,dt){const p=n.p,P=G.pl,K=this.crowd,d=hypot(P.x-p.x,P.z-p.z);n.d=d;n.think-=dt;
    if(n.think<0){n.think=.1;const v=P.visible(),dis=P.disguise();n.see=false;if(n.st!=='leave'&&G.mode!=='drive'&&!P.gone){const R=n.range*(v>0?max(v,.5):0)*(dis>.5?.22:1),a=abs(wrap(atan2(P.x-p.x,P.z-p.z)-p.yaw-n.head));if(d<R&&(a<n.half||d<3)&&(sees(p.x,1.6,p.z,P.x,P.y+.4+.8*P.croc.up,P.z)||d<1.4))n.see=true;
        // a hiding place only works when nobody watched
        if(P.st==='bush'&&n.lastSee>G.time-1.4&&d<14)n.see=true;if(P.st==='swim'&&d>3.4)n.see=false}if(n.see){n.lastSee=G.time;n.last={x:P.x,z:P.z};n.ti=P.trail.length-1;n.tt=G.time;if(n.st==='search')n.st='chase'}}
    n.say-=dt;if(n.see&&n.say<0){n.say=rand(5,11);ui.say(n,pick(OFFI))}
    let tx=null,tz,v=0;
    if(n.st==='swing'){n.sw+=dt;if(!n.hit&&n.sw>.42){n.hit=true;if(d<1.75&&(P.st!=='swim')&&!P.gone&&abs(wrap(atan2(P.x-p.x,P.z-p.z)-p.yaw))<1.1){G.caught(n);return}ui.say(n,pick(['Missed!','Slippery!','So close!']),1.4)}if(n.sw>1.15){n.st='chase';K.play(p,'netrun')}}
    else if(n.st==='chase'){if(n.see){tx=P.x;tz=P.z;v=n.v0;if(d<1.45&&P.st!=='swim'){n.st='swing';n.sw=0;n.hit=false;K.play(p,'swing',{again:true,fade:9});v=0;tx=null}else if(P.st==='swim'&&d<4){v=0}}
      else{ // follow the trail, else go to where it was last seen
        const T=P.trail;if(n.ti>=0&&n.ti<T.length&&T[n.ti]&&T[n.ti].t<=(n.last.t||1e9)&&n.follow!==false){const q=T[n.ti];if(hypot(q.x-p.x,q.z-p.z)<1&&n.ti<T.length-1&&T[n.ti+1].t<(n.lastSee||n.know)+2.2)n.ti++;else if(hypot(q.x-p.x,q.z-p.z)<1)n.follow=false;tx=q.x;tz=q.z;v=n.v0*.92}else{const L=this.last||n.last;tx=L.x;tz=L.z;v=n.v0*.8;if(hypot(L.x-p.x,L.z-p.z)<1.6||(n.stuck||0)>1.5){n.st='search';n.t=0;n.stuck=0;n.look=p.yaw;tx=null}}if(n.see)n.follow=true}}
    else if(n.st==='search'){n.t+=dt;n.wantHead=sin(n.t*1.7)*1.0;if(n.t>3.2){n.t=0;const a=random()*TAU,L=this.last||n.last;for(let k=0;k<8;k++){const x=L.x+sin(a+k)*rand(3,9),z=L.z+cos(a+k)*rand(3,9);if(free(x,z,.4)&&sees(p.x,.9,p.z,x,.9,z)){n.go={x,z};break}}}if(n.go){tx=n.go.x;tz=n.go.z;v=1.5;if(hypot(tx-p.x,tz-p.z)<.7||n.stuck>1){n.go=null;n.t=0;n.stuck=0;tx=null}}if(this.last&&hypot(this.last.x-p.x,this.last.z-p.z)>12){n.st='chase';n.follow=false}}
    else if(n.st==='leave'){n.t+=dt;n.wantHead=0;if(!n.r){let b=1e9;for(const r of this.R)if(!r.cross)for(let s=0;s<r.len;s+=4){const[x,z]=this.at(r,s),q=hypot(x-p.x,z-p.z);if(q<b){b=q;n.r=r;n.s=s}}n.dir=random()<.5?1:-1;n.off=0}if(n.s>n.r.len||n.s<0)this.next(n);n.s+=n.dir*1.5*dt;this.carrot(n);tx=n.tx;tz=n.tz;v=1.7;if(n.t>5&&d>30&&this.hiddenSpot(p.x,p.z,d)||n.t>70){this.remove(n);return}}
    if(tx!==null){let a=atan2(tx-p.x,tz-p.z);const L=1.5,cl=q=>free(p.x+sin(q)*L,p.z+cos(q)*L,.32);if(n.dodge>0){n.dodge-=dt;a+=n.side}else if(hypot(tx-p.x,tz-p.z)>L&&!cl(a)){for(const k of[.6,-.6,1.1,-1.1,1.6,-1.6])if(cl(a+k)){n.side=k;n.dodge=.35;a+=k;break}}p.yaw+=clamp(wrap(a-p.yaw)*8,-6,6)*dt;v*=max(.2,cos(wrap(a-p.yaw)))}
    if(!P.gone&&P.st==='free'){const u=clamp((p.x-P.x)*sin(P.dir)+(p.z-P.z)*cos(P.dir),-1.6,1.3)*(1-P.croc.up),dx=p.x-P.x-sin(P.dir)*u,dz=p.z-P.z-cos(P.dir)*u,q=hypot(dx,dz);if(q<.72&&q>.01){p.x+=dx/q*(.72-q);p.z+=dz/q*(.72-q)}}
    n.sp=damp(n.sp,v,5,dt);p.speed=n.sp;const ox=p.x,oz=p.z;if(n.sp>.05){_c.x=p.x+sin(p.yaw)*n.sp*dt;_c.z=p.z+cos(p.yaw)*n.sp*dt;G.city.collide(_c,.28,p.y,1.7,{x:ox,z:oz});p.x=_c.x;p.z=_c.z;p.y=damp(p.y,G.city.groundHeight(p.x,p.z),14,dt);n.stuck=hypot(p.x-ox,p.z-oz)<n.sp*dt*.25?(n.stuck||0)+dt:max(0,(n.stuck||0)-dt*2)}
    for(const o of this.off)if(o!==n){const dx=p.x-o.x,dz=p.z-o.z,q=hypot(dx,dz);if(q<.8&&q>.01){p.x+=dx/q*(.8-q)*.5;p.z+=dz/q*(.8-q)*.5}}
    if(n.see)n.wantHead=clamp(wrap(atan2(P.x-p.x,P.z-p.z)-p.yaw),-1,1);n.head=damp(n.head,n.wantHead,6,dt);p.head=n.head;if(n.st!=='swing')K.play(p,n.sp>2.6?'netrun':n.sp>.4?'walk':'netidle')}
  calm(){for(const o of[...this.off])this.remove(o);this.heat=0;this.quiet=0;ui.law('');for(const n of this.all){n.sus=0;if(n.st==='shout'||n.st==='flee'||n.st==='wary'){n.st=n.home?'stand':n.r?'walk':'stand';this.crowd.play(n.p,n.clip||(n.r?'walk':'idle'))}}}
  // ---------------------------------------------------------------- fans on the ground and marks over the heads
  draw(dt){const a=this.fa.array,b=this.fb.array,P=G.pl;let i=0,m=0;const L=G.mode==='free'?this.all.filter(n=>n.d<24&&!n.friend&&n.p.vis&&n.st!=='flee').sort((x,y)=>x.d-y.d).slice(0,22):[];for(const n of L){if(n.busy>0)continue;const k=i++*4,R=n.range*max(.35,P.visible()),of=n.kind==='officer';a[k]=n.p.x+sin(n.p.yaw)*.25;a[k+1]=n.p.y;a[k+2]=n.p.z+cos(n.p.yaw)*.25;a[k+3]=n.p.yaw+n.head;b[k]=R;b[k+1]=n.half;b[k+2]=of?(n.see?1:.4):n.sus;b[k+3]=(1-ss(15,24,n.d))*(P.disguise()>0&&!of?.35:1)}
    this.fans.geometry.instanceCount=i;this.fans.visible=i>0;this.fa.needsUpdate=this.fb.needsUpdate=true;
    for(const n of L)if(m<8&&(n.sus>.3||(n.kind==='officer'&&n.see))){const s=this.spr[m++],e=n.sus>=1||n.kind==='officer';s.visible=true;s.material=this.sp[e?1:0];s.position.set(n.x,n.p.y+2.12*n.p.sc,n.z);s.scale.setScalar(.34+.12*n.sus)}for(;m<8;m++)this.spr[m].visible=false}
}
const _v=new THREE.Vector3,_m=new THREE.Matrix4,_q=new THREE.Quaternion,_z=new THREE.Vector3(0,0,1),_one=new THREE.Vector3(1,1,1),_f=new THREE.Vector3,_g=new THREE.Vector3,_c={x:0,z:0},sig=r=>{const s=G.city.uniforms.uSig.value;return s[r.sig]>.5};
export {THEFT};
