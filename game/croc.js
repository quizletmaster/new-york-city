// The crocodile: loads the sculpted model and moves it. Nothing here is a recorded animation: feet are planted on the real ground and the body follows.
import * as THREE from 'three';
import {bytes} from './bytes.js';
const {sin,cos,abs,min,max,hypot,PI,exp,atan2,sqrt,floor}=Math,V=THREE.Vector3,Q=THREE.Quaternion,X=new V(1,0,0),Y=new V(0,1,0),Z=new V(0,0,1);
const clamp=(v,a,b)=>v<a?a:v>b?b:v,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},damp=(a,b,k,dt)=>a+(b-a)*(1-exp(-k*dt)),wrap=a=>{a=(a+PI)%(2*PI);return a<0?a+PI:a-PI};
const T={i16:Int16Array,u16:Uint16Array,i8:Int8Array,u8:Uint8Array};
export async function bitmap(url,srgb,aniso=8){const im=await createImageBitmap(await(await fetch(url)).blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'}),t=new THREE.Texture(im);t.flipY=false;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=aniso;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.needsUpdate=true;return t}
export async function loadCroc(dir,res='2k',lit=m=>m,aniso=8){
  const[J,buf,col,nor,orm,eye]=await Promise.all([fetch(dir+'croc.json').then(r=>r.json()),bytes(dir+'croc.bin'),bitmap(dir+`croc_col${res}.webp`,true,aniso),bitmap(dir+`croc_nor${res}.webp`,false,aniso),bitmap(dir+`croc_orm${res}.webp`,false,4),bitmap(dir+'croc_eye.webp',true,8)]);
  const geo=p=>{const g=new THREE.BufferGeometry,a=(k,n,norm)=>{const[o,l,t]=p[k];return new THREE.BufferAttribute(new T[t](buf,o,l),n,norm)};const q=a('pos',4),P=new Float32Array(p.n*3);for(let i=0;i<p.n;i++)for(let k=0;k<3;k++)P[i*3+k]=q.array[i*4+k]/32767*p.h+p.c[k];
    g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',a('nor',4,true));g.setAttribute('skinIndex',a('si',4));g.setAttribute('skinWeight',a('sw',4,true));if(p.uv)g.setAttribute('uv',a('uv',2,true));if(p.col)g.setAttribute('color',a('col',4,true));g.setIndex(a('idx',1));if(p.lod){g.lods=[g.index,...p.lod.map(([o,l,t])=>new THREE.BufferAttribute(new T[t](buf,o,l),1))]}g.boundingSphere=new THREE.Sphere(new V(0,.3,-.4),2.4);return g};
  const M={skin:lit(new THREE.MeshStandardMaterial({map:col,normalMap:nor,normalScale:new THREE.Vector2(1,1),roughnessMap:orm,aoMap:orm,aoMapIntensity:1,roughness:1,metalness:0,envMapIntensity:.9}),{back:1}),
    hard:lit(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:0,side:THREE.DoubleSide}),{back:1}),eyes:lit(new THREE.MeshStandardMaterial({map:eye,roughness:.05,metalness:0,envMapIntensity:1.5}),{wx:[0,0]})};
  return new Croc(J,Object.fromEntries(Object.entries(J.parts).map(([k,p])=>[k,geo(p)])),M)}
const _a=new V,_b=new V,_c=new V,_d=new V,_e=new V,_q=new Q,_r=new Q,_m=new THREE.Matrix4,_n=new THREE.Matrix4;
const frame=(dir,hin,out)=>{_a.copy(dir).normalize();_b.copy(hin).addScaledVector(_a,-hin.dot(_a)).normalize();_c.crossVectors(_a,_b);return out.makeBasis(_a,_b,_c)};
const align=(rd,rh,wd,wh,out)=>{frame(rd,rh,_m);_m.transpose();frame(wd,wh,_n);return out.setFromRotationMatrix(_n.multiply(_m))};
export class Croc{
  constructor(J,G,M){this.scale=1.15;this.group=new THREE.Group;this.group.name='croc';this.rig=new THREE.Group;this.group.add(this.rig);this.b={};this.rest={};this.mat=M;this.open=J.open;this.eyeAxis=new V(...J.eyeAxis);
    const list=J.bones.map(q=>{const b=new THREE.Bone;b.name=q.n;this.b[q.n]=b;this.rest[q.n]=new V(...q.j);return b});J.bones.forEach((q,i)=>{const b=list[i];if(q.p>=0){list[q.p].add(b);b.position.copy(this.rest[q.n]).sub(this.rest[J.bones[q.p].n])}else{this.rig.add(b);b.position.copy(this.rest[q.n])}b.userData.home=b.position.clone()});
    this.rig.updateMatrixWorld(true);this.skel=new THREE.Skeleton(list);this.mesh={};for(const k in G){const m=new THREE.SkinnedMesh(G[k],M[k]);m.bind(this.skel,new THREE.Matrix4);m.castShadow=k!=='eyes';m.receiveShadow=true;m.frustumCulled=false;this.rig.add(m);this.mesh[k]=m;const L=G[k].lods;if(L){let keep;m.onBeforeShadow=()=>{keep=G[k].index;G[k].index=L[2]};m.onAfterShadow=()=>{G[k].index=keep}}}
    this.rig.scale.setScalar(this.scale);this.pos=new V;this.yaw=0;this.t=0;this.phase=0;this.up=0;this.low=0;this.gallop=0;this.spd=0;this.turn=0;this.jaw=0;this.wantJaw=0;this.blink=0;this.nextBlink=2;this.tail=[...Array(10)].map(()=>({y:0,v:0}));this.bodyY=0;this.pitch=0;this.roll=0;this.look={x:0,y:0};this.wantLook=null;this.carry=null;this.act=null;
    this.legs=['L','R'].flatMap(s=>['h','f'].map(n=>{const R=this.rest,a=R[n+'Up'+s],k=R[n+'Lo'+s],f=R[n+'Ft'+s],to=R[n+'To'+s],u=k.clone().sub(a),l=f.clone().sub(k),h=new V().crossVectors(u,l).normalize();return{n,s,sg:s==='L'?1:-1,front:n==='f',a,k,f,to,L1:u.length(),L2:l.length(),u:u.normalize(),l:l.normalize(),h,home:f.clone(),w:new V,from:new V,plant:new V,lift:0,sw:-1,pitch:0,yaw:0,ph:0,init:false}}));
  }
  // full detail for the Sharp picture, 21,000 triangles for Smooth; the shadow always uses 7,000
  detail(hi){for(const k in this.mesh){const g=this.mesh[k].geometry;if(g.lods)g.index=g.lods[hi?0:1]}}
  place(x,y,z,yaw){this.pos.set(x,y,z);this.yaw=yaw;for(const l of this.legs)l.init=false;this.bodyY=y;for(const t of this.tail){t.y=0;t.v=0}}
  // s: {speed m/s along the body, turn rad/s, sneak 0..1, upright 0..1, ground(x,z)}
  update(dt,s){dt=min(dt,.05);this.t+=dt;const S=this.scale,g=s.ground||(()=>0),sp=abs(s.speed||0),b=this.b,R=this.rest;
    this.spd=damp(this.spd,s.speed||0,14,dt);this.turn=damp(this.turn,s.turn||0,9,dt);this.up=damp(this.up,s.upright?1:0,5.5,dt);if(this.up<.002)this.up=0;if(this.up>.998)this.up=1;this.low=damp(this.low,(s.sneak?1:0)*(1-this.up),7,dt);const run=ss(2.6,4.0,sp)*(1-this.up);this.gallop=damp(this.gallop,run,6,dt);const up=this.up,uE=ss(0,1,up),lo=this.low,ga=this.gallop;
    // stride: how far one full step cycle carries the body
    const stride=(up>.5?.52+.20*sp:lo>.5?.72+.10*sp:.95+.22*sp)*(ga>.5?1.25:1),moving=sp>.05||abs(this.turn)>.25,rate=moving?clamp((sp+abs(this.turn)*.32)/stride,.0,3.4):0;this.phase=(this.phase+rate*dt)%1;const ph=this.phase,W=ph*2*PI;
    const amp=damp(this.amp||0,moving?1:0,7,dt);this.amp=amp;const c=cos(this.yaw),n=sin(this.yaw),world=(v,o)=>o.set(this.pos.x+(v.x*c+v.z*n)*S,0,this.pos.z+(-v.x*n+v.z*c)*S);
    // --- feet
    const duty=ga>.5?.42:up>.5?.60:lo>.5?.72:.66;let gy=0,gf=0,gh=0;
    for(const l of this.legs){const hind=!l.front;l.ph=ga>.5?(hind?(l.s==='L'?0:.10):(l.s==='L'?.50:.60)):(hind?(l.s==='L'?0:.5):(l.s==='L'?.36:.86));
      const hm=_d.copy(l.home);if(lo>0){hm.x+=l.sg*.055*lo;hm.z+=(l.front?.02:-.02)*lo}if(up>0&&hind){hm.x=l.home.x+(l.sg*.105-l.home.x)*uE;hm.z=l.home.z+(R.hips.z+.015-l.home.z)*uE}
      world(hm,_e);const gx=g(_e.x,_e.z);_e.y=gx;
      if(l.front&&up>.35){l.init=false;continue}
      if(!l.init){l.w.copy(_e);l.plant.copy(_e);l.sw=-1;l.init=true;l.yaw=this.yaw}
      const p=(ph+l.ph)%1,far=hypot(l.w.x-_e.x,l.w.z-_e.z);
      if(l.sw<0&&((moving&&p>duty)||(far>.20*S&&!moving&&!this.legs.some(o=>o!==l&&o.sw>=0))||far>stride*.75+.1)){l.sw=0;l.from.copy(l.w);l.quick=!moving||p<=duty}
      if(l.sw>=0){l.sw+=dt*(l.quick||!moving?4.6:max(rate/(1-duty),3));const u=min(l.sw,1),lead=moving?duty*stride*.5*(s.speed<0?-1:1)*(ga>.5?1.0:1):0,rot=this.turn*.12;_e.x+=n*lead+c*rot*0;_e.z+=c*lead;_e.y=g(_e.x,_e.z);const e=u*u*(3-2*u);l.w.lerpVectors(l.from,_e,e);l.lift=sin(PI*min(u*1.02,1))*(ga>.5?.13:lo>.5?.045:up>.5?.085:.075)*S;l.w.y=max(l.from.y,_e.y)*sin(PI*u)+(l.from.y+(_e.y-l.from.y)*e)*(1-sin(PI*u));l.yaw+=wrap(this.yaw-l.yaw)*e;l.pitch=(.9*(1-u)**1.5-.28*sin(PI*u)*u)*(up>.5?.7:1);if(u>=1){l.sw=-1;l.w.copy(_e);l.lift=0;l.pitch=0;l.quick=false}}
      else l.pitch=moving?.85*ss(duty-.16,duty,p)*ss(0,.3,p):damp(l.pitch,0,10,dt);
      if(s.afloat)l.w.y=g(l.w.x,l.w.z); // on moving water nothing stays planted
      gy+=l.w.y;if(l.front)gf+=l.w.y/2;else gh+=l.w.y/2}
    const base=up>.35?gh:(gf+gh)/2;this.bodyY=s.afloat?base:damp(this.bodyY,base,12,dt);this.pitch=damp(this.pitch,up>.35?0:clamp((gh-gf)/(.56*S),-.7,.7),8,dt);
    // --- body
    this.group.position.set(this.pos.x,this.bodyY,this.pos.z);this.group.rotation.y=this.yaw;const br=sin(this.t*1.7),bob=(up>.5?.012:.007)*amp*abs(sin(W))*(1-ga)+ga*.045*sin(W+.6);
    const H=b.hips,yq=1-uE;H.position.copy(H.userData.home);H.position.y+=yq*(-.135*lo+bob+.002*br*(1-amp))+uE*(.128+bob);H.position.z+=uE*(-.02)-0;this.roll=(up>.5?.10*sin(W):.028*sin(W)*(1-ga))*amp;
    const bend=ga*.17*sin(W+1.2);H.rotation.set(yq*(this.pitch*.9-bend-.02*lo)-uE*1.24,yq*(.10*sin(W)*(1-ga)*amp)+uE*.14*sin(W)*amp,yq*this.roll+uE*this.roll,'YXZ');
    const lat=k=>yq*amp*(1-ga*.8)*(.075+.03*lo)*sin(W-k)+clamp(this.turn,-2.2,2.2)*.075*yq,sy=(nme,x,y,z=0)=>b[nme].rotation.set(x,y,z,'YXZ');
    sy('sp1',yq*bend*.8+uE*.06,lat(.5)-uE*.09*sin(W)*amp);sy('sp2',yq*bend*.7+uE*.10+.012*br*(1-amp),lat(1.1)-uE*.05*sin(W)*amp);sy('chest',yq*bend*.4+uE*.12-.010*br*(1-amp),lat(1.7));
    // --- head: steadies itself against the walk, looks around, looks at things
    const wl=this.wantLook;let hx=.05*sin(this.t*.37)*(1-amp),hy=.16*sin(this.t*.23)*sin(this.t*.61)*(1-amp*.7);if(wl){hx=clamp(wl.x,-.6,.6);hy=clamp(wl.y,-1.1,1.1)}this.look.x=damp(this.look.x,hx,6,dt);this.look.y=damp(this.look.y,hy,6,dt);const L=this.look,cnt=-(lat(.5)+lat(1.1)+lat(1.7))*.55-yq*.10*sin(W)*(1-ga)*amp*.6;
    sy('neck1',uE*.26+yq*(-.05+.10*lo-bend*.5)+L.x*.25,L.y*.3+cnt*.35+clamp(this.turn,-2.2,2.2)*.06*yq);sy('neck2',uE*.36+yq*(-.03)+L.x*.35,L.y*.35+cnt*.35);sy('head',uE*.40+yq*(.07-.08*lo-this.pitch*.5-bend*.5)+L.x*.4,L.y*.35+cnt*.3,-this.roll*.6);
    this.jaw=damp(this.jaw,this.wantJaw,16,dt);b.jaw.rotation.x=this.jaw-this.open-.012+.004*br;
    // --- eyelids
    this.nextBlink-=dt;if(this.nextBlink<0){this.nextBlink=2.5+4.5*((this.t*7.13)%1);this.bl=.26}if(this.bl>0)this.bl-=dt;const cl=max(this.bl>0?sin(PI*clamp(this.bl/.26,0,1)):0,s.sleep?1:0,s.squint||0);b.lidL.setRotationFromAxisAngle(this.eyeAxis,-cl*1.95);b.lidR.setRotationFromAxisAngle(_a.set(-this.eyeAxis.x,this.eyeAxis.y,this.eyeAxis.z).negate(),cl*1.95);
    // --- tail: a wave from the hips, and it swings wide in turns
    const drag=-clamp(this.turn,-2.6,2.6);for(let i=0;i<10;i++){const q=this.tail[i],k=i/9,tgt=drag*.055*(1+k*.6)*(yq*.8+.2)+(yq*amp*(.045+.05*k)*(1-ga*.6)+uE*amp*.05)*sin(W-1.1-i*.62)+(1-amp)*(.018+.02*k)*sin(this.t*.55-i*.4);q.v+=((tgt-q.y)*(80-40*k)-q.v*(11-4*k))*dt;q.y+=q.v*dt;
      // standing: the tail comes down from the hips and lies on the ground behind
      const upx=[.50,.42,.24,.12,.03,-.02,-.03,-.02,-.01,0][i]*uE,dn=yq*((i<3?-.030:.012)*(1-lo)+(i<2?.03:0)*lo-this.pitch*(i<3?.28:0)+ga*(i<3?-.05*sin(W):.02*sin(W))+(this.sag||0)*(1-lo)*(1-ga)*[-.040,-.052,-.052,-.038,-.008,.026,.050,.050,.034,.02][i]);sy('t'+i,upx+dn,q.y)}
    this.group.updateMatrixWorld(true);
    // --- legs reach for their feet
    for(const l of this.legs){const U_=b[l.n+'Up'+l.s],Lo=b[l.n+'Lo'+l.s],F=b[l.n+'Ft'+l.s],To=b[l.n+'To'+l.s];
      if(l.front&&up>.35){this.arm(l,U_,Lo,F,To,uE,W,amp,s);continue}
      const p0=_d.setFromMatrixPosition(U_.matrixWorld),fq=_r.setFromAxisAngle(Y,l.yaw+(l.front?.06:.10)*l.sg*(1+lo));const pt=l.pitch;const ball=_e.copy(l.to).sub(l.f).multiplyScalar(S);
      // heel rises around the ball of the foot
      const an=new V(0,l.f.y*S,0),bz=ball.clone(),rt=new V().copy(bz).negate();rt.applyAxisAngle(X,pt);const ank=bz.add(rt);an.x+=ank.x;an.y+=ank.y+l.lift;an.z+=ank.z;an.x=0;an.applyQuaternion(fq);const tg=new V(l.w.x+an.x,l.w.y+an.y,l.w.z+an.z);
      const d=tg.clone().sub(p0),A=l.L1*S,B=l.L2*S,D=clamp(d.length(),abs(A-B)+.004,(A+B)*.9985);d.normalize();
      const pole=new V(l.sg*(l.front?1.0:.9)*(1+.9*lo),(l.front?-.05:.30)+.5*lo,l.front?-.75:1.0);if(up>.35&&!l.front)pole.set(l.sg*.55,.1,1);pole.applyAxisAngle(Y,this.yaw).normalize();
      const ca=(A*A+D*D-B*B)/(2*A*D),sa=sqrt(max(1-ca*ca,0)),side=pole.clone().addScaledVector(d,-pole.dot(d)).normalize(),kn=p0.clone().addScaledVector(d,ca*A).addScaledVector(side,sa*A),end=p0.clone().addScaledVector(d,D),wu=kn.clone().sub(p0).normalize(),wl2=end.clone().sub(kn).normalize(),wh=new V().crossVectors(wu,wl2).normalize();
      const qu=align(l.u,l.h,wu,wh,new Q),ql=align(l.l,l.h,wl2,wh,new Q);this.setW(U_,qu);this.setW(Lo,ql);const qf=fq.clone().multiply(_q.setFromAxisAngle(X,pt));this.setW(F,qf);To.quaternion.setFromAxisAngle(X,-min(pt,.9)*.95*(l.sw>=0?.4:1))}
  }
  setW(b,q){b.parent.getWorldQuaternion(_q).invert();b.quaternion.copy(_q.multiply(q));b.updateMatrixWorld(true)}
  // arms when it stands: hang in front of the belly, swing a little, or hold something
  arm(l,U_,Lo,F,To,uE,W,amp,s){const S=this.scale,p0=new V().setFromMatrixPosition(U_.matrixWorld),bq=this.b.chest.getWorldQuaternion(new Q),hold=s.hold?s.hold(l.sg):null,sw=sin(W+(l.sg>0?0:PI))*.055*amp;
    const tg=hold?hold.clone():new V(l.sg*(.155+.01*sin(this.t*1.7)),-.225,.13+sw).multiplyScalar(S).applyAxisAngle(Y,this.yaw).add(p0),d=tg.sub(p0),A=l.L1*S,B=l.L2*S,D=clamp(d.length(),abs(A-B)+.004,(A+B)*.995);d.normalize();const pole=new V(l.sg*.9,-.35,-.55).applyAxisAngle(Y,this.yaw).normalize(),ca=(A*A+D*D-B*B)/(2*A*D),sa=sqrt(max(1-ca*ca,0)),side=pole.addScaledVector(d,-pole.dot(d)).normalize(),kn=p0.clone().addScaledVector(d,ca*A).addScaledVector(side,sa*A),end=p0.clone().addScaledVector(d,D),wu=kn.clone().sub(p0).normalize(),wl=end.clone().sub(kn).normalize(),wh=new V().crossVectors(wu,wl).normalize();
    this.setW(U_,align(l.u,l.h,wu,wh,new Q));this.setW(Lo,align(l.l,l.h,wl,wh,new Q));const fq=new Q().setFromAxisAngle(Y,this.yaw+l.sg*-.35).multiply(new Q().setFromAxisAngle(X,hold?.15:.85));this.setW(F,fq);To.quaternion.setFromAxisAngle(X,hold?.5:.35)}
  mouth(out){return out.set(0,-.02,.40).applyMatrix4(this.b.head.matrixWorld)}
  hand(sg,out){return out.setFromMatrixPosition(this.b['fTo'+(sg>0?'L':'R')].matrixWorld)}
}
