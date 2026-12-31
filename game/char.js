import * as THREE from 'three';
const V=THREE.Vector3,Q=THREE.Quaternion,X=new V(1,0,0),Y=new V(0,1,0);
const clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export const wrap=a=>{a=(a+Math.PI)%(2*Math.PI);return a<0?a+Math.PI:a-Math.PI};
export {clamp,lerp,ss};
const damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
const _r2=new Q,_r3=new Q,_f=new THREE.Vector3,UP=['spine_01','spine_02','spine_03','neck_01','head','clavicle_l','clavicle_r','upperarm_l','upperarm_r','lowerarm_l','lowerarm_r','hand_l','hand_r'];
const _a=new V,_b=new V,_c=new V,_d=new V,_e=new V,_q=new Q,_r=new Q,_m=new THREE.Matrix4,_m2=new THREE.Matrix4;
/** rotation taking frame (dir,hinge) at rest to (dir,hinge) in the world */
const fm=(dir,hin,out)=>{const d=_a.copy(dir).normalize(),h=_b.copy(hin).addScaledVector(d,-hin.dot(d)).normalize(),c=_c.crossVectors(d,h);return out.makeBasis(d,h,c)};
const alignQ=(rd,rh,wd,wh,out)=>{fm(rd,rh,_m);_m.transpose();fm(wd,wh,_m2);return out.setFromRotationMatrix(_m2.multiply(_m))};
const u8=b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0));
export class RawSkeleton extends THREE.Skeleton{
  constructor(n){const b=[];for(let i=0;i<n;i++)b.push(new THREE.Bone);super(b,b.map(()=>new THREE.Matrix4))}
  update(){if(this.boneTexture)this.boneTexture.needsUpdate=true}
}
// ---------------------------------------------------------------- materials
function patch(mat,kind,env){
  mat.onBeforeCompile=s=>{
    s.uniforms.uFuzz={value:kind==='cloth'?.30:0};
    s.vertexShader='attribute vec2 rm;varying vec2 vRM;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRM=rm;');
    let f='varying vec2 vRM;uniform float uFuzz;\n'+s.fragmentShader;
    f=f.replace('#include <roughnessmap_fragment>','float roughnessFactor=vRM.x;').replace('#include <metalnessmap_fragment>','float metalnessFactor=vRM.y;');
    if(kind==='cloth')f=f.replace('#include <opaque_fragment>',`{float nv=saturate(dot(normal,normalize(vViewPosition)));float fz=pow(1.-nv,3.)*uFuzz*smoothstep(.5,.8,vRM.x);outgoingLight+=(diffuseColor.rgb*.75+.045)*fz*(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)/max(diffuseColor.rgb,vec3(.03))*.55;}
#include <opaque_fragment>`);
    if(kind==='skin'){
      f=f.replace('float roughnessFactor=vRM.x;','vec4 skT=texture2D(normalMap,vNormalMapUv);float roughnessFactor=skT.b;');
      f=f.replace('#include <normal_fragment_maps>','{vec3 mapN;mapN.xy=(skT.xy*2.-1.)*normalScale;mapN.z=sqrt(max(1.-dot(mapN.xy,mapN.xy),.05));normal=normalize(tbn*mapN);}');
    }
    if(kind==='skin')f=f.replace('#include <opaque_fragment>',`{vec3 L=directionalLights[0].direction;float d=dot(normal,L);float sc=smoothstep(-.35,.25,d)*(1.-smoothstep(.0,.55,d));outgoingLight+=diffuseColor.rgb*vec3(.42,.10,.045)*sc*step(.2,skT.b)*.40;}
#include <opaque_fragment>`);
    if(kind==='hair'){
      f=f.replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.specularF90=.30;');
      f=f.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);');
      f=f.replace('#include <opaque_fragment>',`{vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);vec3 T=normalize(up-normal*dot(up,normal)+normal*.10);vec3 H=normalize(directionalLights[0].direction+normalize(vViewPosition));float th=dot(T,H);float s1=pow(max(1.-th*th,0.),70.),th2=dot(normalize(T-normal*.22),H),s2=pow(max(1.-th2*th2,0.),22.);float w=saturate(dot(normal,directionalLights[0].direction)*.7+.35);float gl=clamp(dot(diffuseColor.rgb,vec3(6.)),.25,1.6);outgoingLight+=(vec3(.10,.095,.09)*s1*gl+diffuseColor.rgb*1.15*s2)*w;}
#include <opaque_fragment>`);
    }
    s.fragmentShader=f;
  };
  mat.customProgramCacheKey=()=>'p_'+kind;return mat;
}
export async function loadCharacter(name,data,maxAniso){
  const J=data[name+'.json'],W=data[name+'_walk.json'],D=data[name+'_idle.json'],bin=data[name+'.bin'];
  const tex=async(f,srgb)=>{const blob=new Blob([data[f]],{type:'image/webp'});const im=await createImageBitmap(blob,{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'});const t=new THREE.Texture(im);t.flipY=false;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=Math.min(maxAniso,8);t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.needsUpdate=true;return t};
  const [c,n,s,sn,h]=await Promise.all([tex(name+'_cloth.webp',1),tex(name+'_clothn.webp',0),tex(name+'_skin.webp',1),tex(name+'_skinn.webp',0),tex(name+'_hair.webp',1)]);
  const mats={cloth:patch(new THREE.MeshStandardMaterial({map:c,normalMap:n,normalScale:new THREE.Vector2(1.15,1.15),side:THREE.DoubleSide}),'cloth'),
    skin:patch(new THREE.MeshStandardMaterial({map:s,normalMap:sn,normalScale:new THREE.Vector2(1.25,1.25)}),'skin'),
    hair:patch(new THREE.MeshStandardMaterial({map:h,side:THREE.DoubleSide,alphaTest:.62,alphaToCoverage:true,envMapIntensity:.55}),'hair'),
    wisps:patch(new THREE.MeshStandardMaterial({map:h,side:THREE.DoubleSide,alphaTest:.03,transparent:true,depthWrite:false,envMapIntensity:.55}),'hair')};
  return new Character(name,J,W,bin,mats,D);
}
const FING=['thumb','index','middle','ring','pinky'];
const HANDS={ // flexion per joint, radians: thumb, index, middle, ring, pinky
  relax:[[.14,.22,.26],[.30,.42,.24],[.40,.52,.30],[.48,.56,.32],[.54,.58,.34]],
  loose:[[.12,.25,.30],[.40,.55,.35],[.50,.65,.40],[.56,.68,.42],[.60,.66,.42]],
  grip:[[.55,.62,.55],[1.12,1.30,.72],[1.16,1.34,.74],[1.18,1.34,.74],[1.20,1.30,.74]],
  phone:[[-.22,.20,.12],[-.30,.40,.12],[-.07,.50,.24],[.53,1.30,.84],[.97,1.00,.60]],
  tablet:[[.05,.10,.10],[.55,1.0,.55],[.62,1.10,.6],[.66,1.12,.62],[.68,1.05,.6]]};
const PHS=[.25,0,-.06,.06,-.12]; // how far each finger spreads on the phone
export class Character{
  constructor(name,J,W,bin,mats,D){
    this.name=name;this.D=D;this.J=J;this.W=W;this.group=new THREE.Group;
    const N=J.bones.length;this.ix={};J.bones.forEach((b,i)=>this.ix[b[0]]=i);
    this.par=J.bones.map(b=>b[1]==null?-1:this.ix[b[1]]);this.H=J.bones.map(b=>new V(...b[2]));this.T=J.bones.map(b=>new V(...b[3]));
    this.off=this.H.map((h,i)=>this.par[i]<0?h.clone():h.clone().sub(this.H[this.par[i]]));
    this.lq=this.H.map(()=>new Q);this.wq=this.H.map(()=>new Q);this.wp=this.H.map(()=>new V);this.scl=new Float32Array(N).fill(1);
    this.skel=new RawSkeleton(N);this.skel.computeBoneTexture?.();
    const g=(d)=>{const A={'<i2':Int16Array,'|i1':Int8Array,'<u2':Uint16Array,'|u1':Uint8Array,'<u4':Uint32Array}[d[2]];return new A(bin.buffer,bin.byteOffset+d[0],d[1])};
    this.meshes={};this.tris=0;
    for(const k of['skin','cloth','hair']){
      const m=J.meshes[k],G=new THREE.BufferGeometry,p=g(m.pos),pf=new Float32Array(p.length);for(let i=0;i<p.length;i++)pf[i]=p[i]*2.2/32767;
      G.setAttribute('position',new THREE.BufferAttribute(pf,3));G.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(g(m.nrm)),3,true));G.setAttribute('uv',new THREE.BufferAttribute(new Uint16Array(g(m.uv)),2,true));
      G.setAttribute('skinIndex',new THREE.BufferAttribute(new Uint8Array(g(m.si)),4));G.setAttribute('skinWeight',new THREE.BufferAttribute(new Uint8Array(g(m.sw)),4,true));G.setAttribute('rm',new THREE.BufferAttribute(new Uint8Array(g(m.rm)),2,true));
      const id=g(m.idx);G.setIndex(new THREE.BufferAttribute(id.slice(),1));this.tris+=id.length/3;
      const me=new THREE.SkinnedMesh(G,mats[k]);me.bind(this.skel,new THREE.Matrix4);me.frustumCulled=false;me.castShadow=true;me.receiveShadow=true;
      if(k==='hair')me.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:mats.hair.map,alphaTest:.4,side:THREE.DoubleSide});
      this.meshes[k]=me;this.group.add(me);
      if(k==='hair'){const w=new THREE.SkinnedMesh(G,mats.wisps);w.bind(this.skel,new THREE.Matrix4);w.frustumCulled=false;w.receiveShadow=true;w.renderOrder=2;this.meshes.wisps=w;this.group.add(w)}
    }
    this.pos=new V;this.yaw=0;this.speed=0;this.wantSpeed=0;this.wantYaw=0;this.phase=Math.random();this.walk=0;this.mode='idle';this.t=Math.random()*50;this.yawRate=0;this.lean=0;this.look=null;this.hyaw=0;this.hpit=0;
    this.v0=W.speed;this.arm_g={suit:1.25,blazer:1.2,office:1.06,hoodie:1.22}[name];this.measureHips();this.prep();this.reset();
  }
  prep(){
    const W=this.W,q=a=>{const o=[];for(let i=0;i<a.length;i+=4)o.push(new Q(a[i],a[i+1],a[i+2],a[i+3]).normalize());return o},v=a=>{const o=[];for(let i=0;i<a.length;i+=3)o.push(new V(a[i],a[i+1],a[i+2]));return o};
    this.va=0;this.vb=1;this.vars=(W.var||[]).map(o=>Object.fromEntries(Object.entries(o).map(([k,a])=>[k,q(a)])));
    this.tracks=(this.D||[]).map(d=>({n:d.n,fps:d.fps,pel:v(d.pel),loc:Object.fromEntries(Object.entries(d.loc).map(([k,a])=>[k,q(a)]))}));this.trk={i:0,t:Math.random()*4,j:-1,u:0,f:0};
    this.wk={pel:v(W.pel),pelq:q(W.pelq),loc:Object.fromEntries(Object.entries(W.loc).map(([k,a])=>[k,q(a)]))};
    this.idleQ={};for(const k in this.wk.loc){const L=this.wk.loc[k],m=new Q(0,0,0,0);for(const a of L){const s=a.dot(L[0])<0?-1:1;m.x+=a.x*s;m.y+=a.y*s;m.z+=a.z*s;m.w+=a.w*s}this.idleQ[k]=m.normalize()}
    this.foot={};
    for(const s of'lr'){const f=W.feet[s];this.foot[s]={ank:v(f.ank),knee:v(f.knee),pit:f.pit,toe:f.toe,hs:f.hs,ln:f.ln,xm:f.xm,zmid:f.zmid,anc:f.anc,out:f.out,anky:f.anky,heel:new V(...f.heel),ball:new V(...f.ball),
      wp:new V,yaw:0,pitch:0,toeb:0,planted:true,base:new V,byaw:0,err:new V,eyaw:0,step:null}}
    const I=this.ix,H=this.H;this.legs={};this.arms={};
    for(const s of'lr'){
      const d1=H[I['calf_'+s]].clone().sub(H[I['thigh_'+s]]),d2=H[I['foot_'+s]].clone().sub(H[I['calf_'+s]]);this.legs[s]={d1,d2,l1:d1.length(),l2:d2.length()};
      const a1=H[I['lowerarm_'+s]].clone().sub(H[I['upperarm_'+s]]),a2=H[I['hand_'+s]].clone().sub(H[I['lowerarm_'+s]]),h=new V().crossVectors(a1,a2).normalize(),hd=this.J.info.hands[s];
      this.arms[s]={d1:a1,d2:a2,l1:a1.length(),l2:a2.length(),hin:h,f:new V(...hd.f),n:new V(...hd.n),ac:new V(...hd.ac),flex:new V().crossVectors(new V(...hd.f),new V(...hd.n)).normalize()};
      const A=this.arms[s];const td=H[I['thumb_02_'+s]].clone().sub(H[I['thumb_01_'+s]]).normalize();A.tflex=new V().crossVectors(td,A.n.clone().multiplyScalar(.75).addScaledVector(A.ac,-.65)).normalize();
      A.pose='relax';A.fan=FING.map((n,k)=>{if(!k)return 0;const d=H[I[n+'_02_'+s]].clone().sub(H[I[n+'_01_'+s]]);d.addScaledVector(A.n,-d.dot(A.n)).normalize();const g=H[I['middle_02_'+s]].clone().sub(H[I['middle_01_'+s]]);g.addScaledVector(A.n,-g.dot(A.n)).normalize();return Math.atan2(new V().crossVectors(d,g).dot(A.n),d.dot(g))});
      A.tin=new V().crossVectors(td,A.f).normalize();
    }
    const P=this.J.info.prop;this.prop=P?{kind:P.kind,s:P.hand,i:I.prop,R:new Q().setFromRotationMatrix(new THREE.Matrix4().set(...P.R[0],0,...P.R[1],0,...P.R[2],0,0,0,0,1))}:null;
    if(this.prop){this.prop.o=H[I.prop].clone().sub(H[I['hand_'+P.hand]]);if(P.kind==='case')this.prop.o=this.gripCentre(P.hand,HANDS.grip)
      if(P.kind==='phone'){ // phone resting on the palm and fingers, never inside them (angles fitted against the real hand mesh)
        const A=this.arms[P.hand],al=.50,ti=.12,g0=A.f.clone().multiplyScalar(Math.cos(al)).addScaledVector(A.ac,Math.sin(al)).normalize(),z=new V().crossVectors(A.n.clone().negate(),g0),g=g0.clone().multiplyScalar(Math.cos(ti)).addScaledVector(A.n,Math.sin(ti)).normalize(),x=new V().crossVectors(g,z),R2=new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,g,z)),g1=A.f.clone().multiplyScalar(Math.cos(.58)).addScaledVector(A.ac,Math.sin(.58)).normalize();
        this.prop.fix=R2.clone().multiply(this.prop.R.clone().invert());this.prop.R=R2;this.prop.o.addScaledVector(A.ac,-.010).addScaledVector(g1,.026).addScaledVector(A.n,.019+.026*Math.sin(ti)).addScaledVector(g,.012)}}
    // springy bits
    this.springs=[];const sp=(n,o)=>{if(I[n]!==undefined)this.springs.push(Object.assign({i:I[n],p:null,v:new V,rest:this.T[I[n]].clone().sub(H[I[n]])},o))};
    for(const n of['hair_c1','hair_l1','hair_r1'])sp(n,{k:95,c:9,g:3.2,lim:.30,kind:'hair'});for(const n of['hair_c2','hair_l2','hair_r2'])sp(n,{k:60,c:7,g:4.2,lim:.34,kind:'hair'});
    for(const n of['string_l','string_r'])sp(n,{k:26,c:3.0,g:9.8,lim:.55,kind:'string'});sp('hoodbag',{k:240,c:15,g:0,lim:.14,kind:'hood'});
    for(const n of['coat_fl','coat_fr','coat_bl','coat_br'])sp(n,{k:85,c:9,g:5,lim:.55,kind:'coat',s:n.at(-1),front:n[5]==='f'});
    if(this.prop&&this.prop.kind==='case')this.pend={x:0,vx:0,z:0,vz:0,yaw:0};
  }
  /** where a fist closes: the middle of the curl of the fingers, in the hand's own space */
  gripCentre(s,pose){
    const I=this.ix,H=this.H,A=this.arms[s],h=H[I['hand_'+s]],P=[];let along=0;
    for(const [n,k] of[['index',1],['middle',2],['ring',3],['pinky',4]]){const q=new Q,p=H[I[n+'_01_'+s]].clone().sub(h);along+=p.dot(A.ac)/4;let c=p;if(k===2||k===3)P.push(c.clone());
      for(let j=1;j<4;j++){const i=I[n+'_0'+j+'_'+s],e=j<3?H[I[n+'_0'+(j+1)+'_'+s]]:this.T[i];q.multiply(new Q().setFromAxisAngle(A.flex,pose[k][j-1]));if(j===1)q.multiply(new Q().setFromAxisAngle(A.n,A.fan[k]*.82));c=c.clone().add(e.clone().sub(H[i]).applyQuaternion(q));if(k===2||k===3)P.push(c.clone())}}
    let a=0,b=0,c=0,d=0,e=0,g=0,h1=0,h2=0,m=P.length;for(const p of P){const x=p.dot(A.f),y=p.dot(A.n),z=x*x+y*y;a+=x*x;b+=x*y;c+=y*y;d+=x;e+=y;g+=x*z;h1+=y*z;h2+=z}
    // least-squares circle through the finger joints
    const M=new THREE.Matrix3().set(a,b,d,b,c,e,d,e,m).invert(),r=new V(g,h1,h2).applyMatrix3(M),cx=r.x/2,cy=r.y/2,R=Math.sqrt(Math.max(r.z+cx*cx+cy*cy,0));this.gripR=R;
    return new V().addScaledVector(A.f,cx).addScaledVector(A.n,cy).addScaledVector(A.ac,along)}
  measureHips(){
    const G=this.meshes.cloth.geometry,p=G.attributes.position,si=G.attributes.skinIndex,py=this.H[this.ix.pelvis].y,bad=new Set(this.J.bones.map((b,i)=>/arm|hand|twist|_0\d_|prop|clav/.test(b[0])?i:-1));let m=0;
    for(let i=0;i<p.count;i++){const y=p.getY(i);if(y>py-.24&&y<py+.02&&!bad.has(si.getX(i)))m=Math.max(m,Math.abs(p.getX(i)))}this.hipR=m+.022}
  reset(){for(const s of'lr'){const f=this.foot[s];this.idleBase(s,f.base);f.yaw=f.byaw=this.yaw+f.out*1.3;f.pd=0;f.planted=true;f.step=null;f.pitch=0;f.toeb=0;f.err.set(0,0,0);f.wp.copy(f.base);f.wp.y=f.anky}for(const s of this.springs)s.p=null}
  place(x,z,yaw){this.pos.set(x,0,z);this.yaw=this.wantYaw=yaw;this.reset()}
  root(x,z,out){const c=Math.cos(this.yaw),s=Math.sin(this.yaw);return out.set(this.pos.x+x*c+z*s,0,this.pos.z-x*s+z*c)}
  idleBase(s,out){const f=this.foot[s],w=Math.abs(this.H[this.ix['thigh_'+s]].x)*(this.name==='office'?.62:.92),st=this.stag||0;return this.root(Math.sign(f.xm)*w,(s==='l'?st:-st)-.005,out)}
  /** ankle offset from the planted spot, for a foot pitched p (+ toes up) rolling on heel or ball */
  roll(f,p,out){const pv=p>=0?f.heel:f.ball,c=Math.cos(p),s=Math.sin(p);const y=pv.y*c+pv.z*s,z=-pv.y*s+pv.z*c;return out.set(0,-y,pv.z-z)}
  // ------------------------------------------------------------ one frame
  update(dt){
    dt=Math.min(dt,.05);this.t+=dt;const W=this.W,N=W.n,v0=this.v0;
    // turning and speed: people ease in, and slow down for sharp corners
    let dy=wrap(this.wantYaw-this.yaw);const moving=this.wantSpeed>.05,sharp=ss(1.9,.7,Math.abs(dy)),tgt=this.wantSpeed*(moving?lerp(.12,1,sharp):1);
    const acc=tgt>this.speed?2.4:3.4;this.speed+=clamp(tgt-this.speed,-acc*dt,acc*dt);
    const mr=(moving?lerp(3.6,2.5,clamp(this.speed/1.6,0,1)):0),yr=clamp(dy*4.2,-mr,mr);this.yawRate=damp(this.yawRate,yr,9,dt);this.yaw=wrap(this.yaw+this.yawRate*dt);
    this.pos.x+=Math.sin(this.yaw)*this.speed*dt;this.pos.z+=Math.cos(this.yaw)*this.speed*dt;
    const sp=this.speed;
    if(this.mode==='idle'&&sp>.10&&moving)this.startWalk();
    if(this.mode==='walk'&&!moving&&sp<.16)this.stopWalk();
    // stride length and step rate share the change of speed, as in real gait
    const rs=Math.max(sp,.02)/v0,amp=clamp(Math.pow(rs,rs<1?.56:.22),.18,this.name==='office'?1.05:1.12);this.amp=this.mode==='walk'?amp:damp(this.amp||.2,.2,6,dt);
    if(this.mode==='walk'){const p=this.phase+dt*sp/(v0*amp)/W.dur;if(p>=1){this.va=this.vb;const n=this.vars.length;this.vb=n>2?(this.va+1+Math.floor(Math.random()*(n-1)))%n:(this.va+1)%n}this.phase=p%1}
    this.stepTrack(dt);
    this.walk=damp(this.walk,this.mode==='walk'?1:0,this.mode==='walk'?7.5:6,dt);
    const f=this.phase*N,i0=Math.floor(f)%N,i1=(i0+1)%N,u=f-Math.floor(f),a=this.walk*Math.min(this.amp,1.12);this.i0=i0;this.i1=i1;this.u=u;
    this.feet(dt,f);
    // ---- pelvis
    const I=this.ix,H=this.H,wk=this.wk,br=Math.sin(this.t*1.55),sw=Math.sin(this.t*.43)*.6+Math.sin(this.t*.29+1)*.4;
    const pel=_d.lerpVectors(wk.pel[i0],wk.pel[i1],u);const idleY=H[I.pelvis].y-.016,ia=1-this.walk;
    const ip=this.idlePel(_e);let px=pel.x*a+(clamp(ip.x,-.06,.06)+sw*.006)*ia,py=lerp(idleY,pel.y+(1-Math.min(this.amp,1))*.030,this.walk)+ia*br*.0012,pz=pel.z*a+clamp(ip.z,-.035,.035)*ia;
    this.lean=damp(this.lean,clamp(-this.yawRate*sp*.075,-.13,.13),6,dt);this.acc=damp(this.acc||0,clamp((sp-(this.ls??sp))/dt*.018,-.05,.07),7,dt);this.ls=sp;
    const pq=this.wq[I.pelvis];_q.copy(wk.pelq[i0]).slerp(wk.pelq[i1],u);this.idleLoc('pelvis',pq);pq.slerp(_q,Math.min(a,1));
    const yq=_r.setFromAxisAngle(Y,this.yaw);_q.setFromEuler(new THREE.Euler(this.acc,0,this.lean*.6-ia*sw*.022,'YXZ'));pq.premultiply(_q).premultiply(yq);
    const pp=this.wp[I.pelvis];this.root(px+this.lean*-.25*0,pz,pp);pp.y=py;
    // legs must reach their feet: sink the hips a touch if a foot is out of range
    for(let k=0;k<2;k++)for(const s of'lr'){const L=this.legs[s],hip=_a.copy(this.off[I['thigh_'+s]]).applyQuaternion(pq).add(pp),F=this.foot[s].wp,dx=F.x-hip.x,dz=F.z-hip.z,R=(L.l1+L.l2)*.9985,h2=R*R-dx*dx-dz*dz,need=hip.y-F.y-Math.sqrt(Math.max(h2,.04));if(need>0)pp.y-=need}
    this.wp[0].copy(this.pos);this.wq[0].copy(yq);
    // ---- upper body: two recorded strides cross-fading, so no two steps are quite the same
    const vf=this.phase*32,v0i=Math.floor(vf)%32,v1i=(v0i+1)%32,vu=vf-Math.floor(vf),vc=ss(.35,.99,this.phase),va=this.vars[this.va],vb=this.vars[this.vb],talk=this.talkNow(dt),tg=this.name==='blazer'?talk*(.62+.38*ia):0;
    const loc=(n)=>{const q=this.lq[I[n]];q.copy(va[n][v0i]).slerp(va[n][v1i],vu);_q.copy(vb[n][v0i]).slerp(vb[n][v1i],vu);q.slerp(_q,vc);const gn=/arm/.test(n)?this.arm_g:n.startsWith('spine')?1.15:1;if(gn!==1){_q.copy(q);if(_q.dot(this.idleQ[n])<0)_q.set(-_q.x,-_q.y,-_q.z,-_q.w);q.copy(this.idleQ[n]).slerp(_q,gn)}this.idleLoc(n,_r2);
      let w=1-Math.min(a,1);if(tg>0){const g=n.endsWith('_l')?1:n==='head'||n==='neck_01'?.7:n.startsWith('spine')?.45:0;w=Math.max(w,tg*g)}return q.slerp(_r2,w)};
    const add=(n,x,y,z)=>this.lq[I[n]].multiply(_q.setFromEuler(new THREE.Euler(x,y,z,'YXZ')));
    for(const n of UP)loc(n);
    const yr2=this.yawLag=damp(this.yawLag||0,this.yawRate,5,dt),lead=this.yawRate*.7+(this.yawRate-yr2)*.6;
    add('spine_01',this.acc*.6-.004,lead*.05,this.lean*.25+ia*sw*.010);add('spine_02',br*-.007*(1+ia),lead*.07,this.lean*.2+ia*sw*.006);add('spine_03',br*-.012*(1+ia),lead*.09,0);
    for(const s of'lr')add('clavicle_'+s,0,0,(s==='l'?1:-1)*(br*.009-.075));
    // eyes first, then the head, then the shoulders
    let ty=clamp(this.yawRate*.26,-.55,.55),tp=0;if(this.look){const hd=this.wp[I.head],l=_a.copy(this.look).sub(hd),yy=wrap(Math.atan2(l.x,l.z)-this.yaw);if(Math.abs(yy)<1.35){ty=clamp(yy,-1.05,1.05);tp=clamp(-Math.atan2(l.y,Math.hypot(l.x,l.z)),-.35,.35)}}
    this.hyaw=damp(this.hyaw,ty,4.6,dt);this.hpit=damp(this.hpit,tp,4.2,dt);const idl=.035*Math.sin(this.t*.37+2)+.02*Math.sin(this.t*.83);
    add('neck_01',this.hpit*.4,this.hyaw*.42+idl,0);add('head',this.hpit*.6+.018*Math.sin(this.t*.61)+this.nod*.10,this.hyaw*.58+idl,-this.lean*.6+.012*Math.sin(this.t*.47));
    this.fk(['spine_01','spine_02','spine_03','neck_01','head','clavicle_l','clavicle_r']);
    for(const s of'lr')this.arm(s,dt,a);
    for(const s of'lr')this.leg(s);
    this.faceNow(dt,ty,tp,talk);
    this.fingers();this.propPose(dt);this.spring(dt);this.commit();
  }
  stepTrack(dt){const T=this.trk,n=this.tracks.length;if(!n)return;T.t+=dt;if(T.j>=0){T.u+=dt;T.f=ss(0,.9,T.u);if(T.f>=1){T.i=T.j;T.t=T.u;T.j=-1;T.f=0}}else if(n>1&&T.t>this.tracks[T.i].n/this.tracks[T.i].fps*(1+Math.floor(Math.random()*2))){T.j=(T.i+1)%n;T.u=0}}
  track(i,t,n,out){const K=this.tracks[i],f=(t*K.fps)%K.n,a=Math.floor(f),L=K.loc[n];return out.copy(L[a]).slerp(L[(a+1)%K.n],f-a)}
  idleLoc(n,out){const T=this.trk;this.track(T.i,T.t,n,out);if(T.j>=0)out.slerp(this.track(T.j,T.u,n,_r3),T.f);return out}
  idlePel(out){const T=this.trk,g=(i,t,o)=>{const K=this.tracks[i],f=(t*K.fps)%K.n,a=Math.floor(f);return o.lerpVectors(K.pel[a],K.pel[(a+1)%K.n],f-a)};g(T.i,T.t,out);if(T.j>=0)out.lerp(g(T.j,T.u,_f),T.f);return out}
  /** on the phone: he talks for a while, then listens and nods */
  talkNow(dt){
    if(this.name!=='blazer'){this.nod=0;return 0}const K=this.tk||(this.tk={on:true,t:3,w:.6,nod:0,s:0});K.t-=dt;if(K.t<=0){K.on=!K.on;K.t=K.on?3.2+Math.random()*5:1.6+Math.random()*2.6;K.nn=1+Math.floor(Math.random()*3)}
    K.w=damp(K.w,K.on?1:0,K.on?3.2:2.4,dt);if(!K.on&&K.t>.4)K.nod+=dt;else K.nod=0;this.nod=K.on?.18*Math.sin(this.t*5.1)*Math.sin(this.t*1.7)*K.w:Math.max(0,Math.sin(Math.min(K.nod*5.4,Math.PI*2*(K.nn||1))-1.57)+1)*.38*(1-K.w);return K.w}
  // ------------------------------------------------------------ face
  faceNow(dt,ty,tp,talk){
    const I=this.ix,F=this.fc||(this.fc={bt:1+Math.random()*3,b:0,st:0,sx:0,sy:0,ex:0,ey:0,sm:0,sp:0,o:0,w:0}),hd=I.head,hq=this.wq[hd];
    // small quick jumps of the eyes; bigger ones carry a blink with them
    F.st-=dt;if(F.st<=0){F.st=.35+Math.random()*(this.look?1.1:2.4);const big=Math.random()<.22;F.sx=(Math.random()-.5)*(big?.55:.16);F.sy=(Math.random()-.5)*(big?.20:.08)-.01;if(big&&Math.random()<.6&&F.b<=0)F.bt=0}
    const wx=clamp((ty-this.hyaw)*.95+F.sx,-.46,.46),wy=clamp((tp-this.hpit)*.8+F.sy,-.24,.26);F.ex=damp(F.ex,wx,38,dt);F.ey=damp(F.ey,wy,38,dt);
    F.bt-=dt;if(F.bt<=0&&F.b<=0){F.b=1;F.bt=1.8+Math.random()*3.6;if(Math.random()<.14)F.bt=.28}let bl=0;if(F.b>0){F.b-=dt/.19;const x=1-Math.max(F.b,0);bl=x<.36?ss(0,.36,x):1-ss(.42,1,x)}
    const set=(n,rx,ry,rz,ox=0,oy=0,oz=0)=>{const i=I[n],p=this.par[i];this.lq[i].setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ'));this.wq[i].copy(this.wq[p]).multiply(this.lq[i]);this.wp[i].copy(this.off[i]);this.wp[i].x+=ox;this.wp[i].y+=oy;this.wp[i].z+=oz;this.wp[i].applyQuaternion(this.wq[p]).add(this.wp[p])};
    // speech: uneven syllables riding on phrases
    F.sp+=dt*(3.7+1.6*Math.sin(this.t*1.3)+.9*Math.sin(this.t*3.1));const syl=Math.max(0,Math.sin(F.sp*Math.PI*2)*.5+.5),ph=clamp(.75+.55*Math.sin(this.t*2.1)+.35*Math.sin(this.t*5.3+1),0,1.2);const op=talk>.02?talk*(this.tk?.on?1:.0)*(syl*syl*.85+.15)*ph:0;F.o=damp(F.o,op,26,dt);F.w=damp(F.w,talk*(Math.sin(this.t*4.3)+Math.sin(this.t*7.7+2))*.5,14,dt);
    const cheer={suit:.22,blazer:.10,office:.42,hoodie:.34}[this.name];F.sm=damp(F.sm,cheer*(this.look?1.5:.7)+.12*Math.sin(this.t*.21+1),1.6,dt);const S=clamp(F.sm,0,1),o=F.o,w=F.w;
    set('jaw',o*.092+.004,.0,.0,0,0,0);
    for(const s of'lr'){const g=s==='l'?1:-1;
      set('eye_'+s,F.ey,F.ex,0);set('lidu_'+s,F.ey*.62+bl*.445+.028-.03*Math.max(0,this.brow||0)+S*.025,0,0);set('lidl_'+s,F.ey*.22-bl*.045-S*.05,0,0);
      set('corner_'+s,0,0,0,g*(S*.0028+w*.0016-o*.0012),S*.0036-o*.0012,-S*.0012);set('brow_'+s,0,0,0,0,(this.brow||0)*.0032+(w*.5+.2)*talk*.0016-bl*.0010,0)}
    this.brow=damp(this.brow||0,(this.look?.35:0)+talk*.6*Math.max(0,Math.sin(this.t*1.9)),4,dt);
    set('lipu',0,0,0,0,o*.0022,o*.0006+Math.max(0,-w)*.0016);set('lipl',o*.05,0,0,0,-o*.0010,Math.max(0,-w)*.0014);
  }
  startWalk(){
    // begin with the foot that is further back, at its toe-off
    const N=this.W.n,z=s=>{const f=this.foot[s];return (f.wp.x-this.pos.x)*Math.sin(this.yaw)+(f.wp.z-this.pos.z)*Math.cos(this.yaw)};let s=z('l')<z('r')?'l':'r';if(this.foot[s==='l'?'r':'l'].step)s=s==='l'?'r':'l';
    if(this.foot[s==='l'?'r':'l'].step)s=s==='l'?'r':'l';if(this.foot.l.step)s='l';if(this.foot.r.step)s='r';
    const f=this.foot[s],o=this.foot[s==='l'?'r':'l'];this.phase=((f.hs+f.ln+.6)%N)/N;this.mode='walk';f.pd=0;{const j=Math.floor(this.phase*N)%N;o.pd=o.pitch-o.pit[j]*Math.min(1,(this.amp||.2)*1.02)}f.step=o.step=null;f.planted=true;o.planted=true;if(o.pitch<0)this.settle(o)
  }
  settle(o){o.base.set(o.wp.x,0,o.wp.z);const r=this.roll(o,o.pitch,_a),c=Math.cos(o.yaw),q=Math.sin(o.yaw);o.base.x-=r.z*q;o.base.z-=r.z*c;o.byaw=o.yaw}
  stopWalk(){this.mode='idle';this.stag=.035*(Math.random()<.5?-1:1);
    for(const s of'lr'){const f=this.foot[s];if(!f.planted)this.mkstep(s,.26);else{f.err.set(0,0,0)}}}
  mkstep(s,T){const f=this.foot[s],to=this.idleBase(s,new V);f.step={t:0,T,a:f.wp.clone(),to,yaw0:f.yaw,yaw1:this.yaw+f.out*1.3,p0:f.pitch,h:.028+.10*Math.min(.35,Math.hypot(to.x-f.wp.x,to.z-f.wp.z))};f.planted=false}
  feet(dt,fr){
    const N=this.W.n,D=this.v0*this.W.dur,amp=Math.min(this.amp,1.24),pk=Math.min(1,amp*1.02);
    for(const s of'lr'){
      const f=this.foot[s],ph=(fr-f.hs+N*2)%N;
      if(this.mode==='walk'){
        const st=ph<=f.ln,i=this.i0??Math.floor(fr)%N,j0=Math.floor(fr)%N,j1=(j0+1)%N,u=fr-Math.floor(fr);let p=lerp(f.pit[j0],f.pit[j1],u)*pk,tb=lerp(f.toe[j0],f.toe[j1],u)*pk;
        if(st){
          if(!f.planted){ // touch down: this spot on the floor is now fixed until the foot leaves it
            const z=(f.zmid-D*(ph-f.anc*f.ln)/N)*amp;this.root(f.xm,z,f.base);f.base.x+=f.err.x*f.ek;f.base.z+=f.err.z*f.ek;f.byaw=this.yaw+f.out+f.eyaw*f.ek;f.planted=true}
          if(f.pd!==undefined){f.pd=damp(f.pd,0,16,dt);p+=f.pd}this.roll(f,p,_a);f.yaw=f.byaw;const c=Math.cos(f.yaw),q=Math.sin(f.yaw);f.wp.set(f.base.x+_a.z*q,_a.y,f.base.z+_a.z*c);f.pitch=p;f.toeb=tb;f.step=null;
        }else{
          const nx=lerp(f.ank[j0].x,f.ank[j1].x,u),ny=lerp(f.ank[j0].y,f.ank[j1].y,u),nz=lerp(f.ank[j0].z,f.ank[j1].z,u)*amp,sw=(ph-f.ln)/(N-f.ln);this.root(nx,nz,_b);const y=f.anky+(ny-f.anky)*lerp(.45,1,pk);
          if(f.planted){f.planted=false;f.err.set(f.wp.x-_b.x,f.wp.y-y,f.wp.z-_b.z);f.eyaw=wrap(f.yaw-(this.yaw+f.out));f.ep=f.pitch-p}
          const k=1-ss(0,.85,sw);f.ek=k;f.wp.set(_b.x+f.err.x*k,Math.max(y+f.err.y*k,f.anky*.9),_b.z+f.err.z*k);f.yaw=this.yaw+f.out+f.eyaw*k;f.pitch=p+(f.ep||0)*k;f.toeb=tb;
        }
      }else{
        const o=this.foot[s==='l'?'r':'l'];
        if(!f.step){
          this.idleBase(s,_b);const bx=f.planted?f.base.x:f.wp.x,bz=f.planted?f.base.z:f.wp.z,d=Math.hypot(_b.x-bx,_b.z-bz),e=Math.abs(wrap(this.yaw+f.out*1.3-f.byaw));
          if(f.pitch!==0||f.toeb!==0){f.pitch=damp(f.pitch,0,14,dt);f.toeb=damp(f.toeb,0,14,dt);if(Math.abs(f.pitch)<.004){f.pitch=0;f.toeb=0}this.roll(f,f.pitch,_a);const c=Math.cos(f.yaw),q=Math.sin(f.yaw);f.wp.set(f.base.x+_a.z*q,_a.y,f.base.z+_a.z*c)}
          if((d>.10||e>.42)&&!o.step)this.mkstep(s,.34);
        }
        if(f.step){const S=f.step;S.t+=dt/S.T;const t=Math.min(S.t,1),e=t*t*(3-2*t);this.idleBase(s,S.to);S.yaw1=this.yaw+f.out*1.3;f.wp.set(lerp(S.a.x,S.to.x,e),lerp(S.a.y,f.anky,e)+S.h*Math.sin(Math.PI*t),lerp(S.a.z,S.to.z,e));f.yaw=S.yaw0+wrap(S.yaw1-S.yaw0)*e;f.pitch=lerp(S.p0,0,e)-.22*Math.sin(Math.PI*t)*(1-t);f.toeb=Math.max(0,-f.pitch)*.6;if(t>=1){f.step=null;f.planted=true;f.base.copy(S.to);f.byaw=f.yaw;f.pitch=f.toeb=0;f.wp.y=f.anky}}
      }
    }
  }
  fk(names){const I=this.ix;for(const n of names){const i=I[n],p=this.par[i];this.wq[i].copy(this.wq[p]).multiply(this.lq[i]);this.wp[i].copy(this.off[i]).applyQuaternion(this.wq[p]).add(this.wp[p])}}
  leg(s){
    const I=this.ix,L=this.legs[s],f=this.foot[s],t=I['thigh_'+s],c=I['calf_'+s],k=I['foot_'+s],b=I['ball_'+s],p=I.pelvis;
    this.wp[t].copy(this.off[t]).applyQuaternion(this.wq[p]).add(this.wp[p]);
    const d=_d.copy(f.wp).sub(this.wp[t]);let D=d.length();const mx=(L.l1+L.l2)*.9992;if(D>mx){d.multiplyScalar(mx/D);D=mx}
    const kn=_e.lerpVectors(f.knee[this.i0],f.knee[this.i1],this.u),yy=this.yaw+wrap(f.yaw-this.yaw)*.45*(1),wd=this.walk;let kx=lerp(Math.sin(f.out*.5),kn.x,wd),kz=lerp(1,kn.z,wd);const cs=Math.cos(yy-f.out*.45),sn=Math.sin(yy-f.out*.45);kn.set(kx*cs+kz*sn,0,-kx*sn+kz*cs).normalize();
    const hin=new V().crossVectors(kn,d).normalize(),ca=clamp((L.l1*L.l1+D*D-L.l2*L.l2)/(2*L.l1*D),-1,1),A=Math.acos(ca),dir=new V().copy(d).normalize();
    const d1=dir.clone().applyAxisAngle(hin,-A);alignQ(L.d1,X,d1,hin,this.wq[t]);
    const kp=this.wp[c].copy(this.wp[t]).addScaledVector(d1,L.l1),d2=new V().copy(this.wp[t]).add(d).sub(kp).normalize();alignQ(L.d2,X,d2,hin,this.wq[c]);
    this.wp[k].copy(this.wp[t]).add(d);this.wq[k].setFromAxisAngle(Y,f.yaw-f.out*0).multiply(_q.setFromAxisAngle(X,-f.pitch));
    this.wq[b].copy(this.wq[k]).multiply(_q.setFromAxisAngle(X,-f.toeb));this.wp[b].copy(this.off[b]).applyQuaternion(this.wq[k]).add(this.wp[k]);
    // signed swing of the thigh, for cloth that has to make room
    L.flex=Math.atan2(d1.x*Math.sin(this.yaw)+d1.z*Math.cos(this.yaw),-d1.y);
  }
  ikArm(s,wrist,pole){
    const I=this.ix,A=this.arms[s],u=I['upperarm_'+s],l=I['lowerarm_'+s],h=I['hand_'+s],sh=this.wp[u];const d=new V().copy(wrist).sub(sh);let D=d.length();const mx=(A.l1+A.l2)*.997;if(D>mx){d.multiplyScalar(mx/D);D=mx}
    const dir=d.clone().normalize(),pl=pole.clone().addScaledVector(dir,-pole.dot(dir)).normalize(),hin=new V().crossVectors(pl,dir).normalize(); // elbow points along the pole
    const ca=clamp((A.l1*A.l1+D*D-A.l2*A.l2)/(2*A.l1*D),-1,1),d1=dir.clone().applyAxisAngle(hin,-Math.acos(ca));
    const el=sh.clone().addScaledVector(d1,A.l1),d2=sh.clone().add(d).sub(el).normalize(),h2=new V().crossVectors(d1,d2);if(h2.lengthSq()<1e-6)h2.copy(hin);h2.normalize();
    const q1=alignQ(A.d1,A.hin,d1,h2,new Q),q2=alignQ(A.d2,A.hin,d2,h2,new Q);return{q1,q2,el,w:sh.clone().add(d)};
  }
  arm(s,dt,a){
    const I=this.ix,A=this.arms[s],u=I['upperarm_'+s],l=I['lowerarm_'+s],tw=I['lowertwist_'+s],h=I['hand_'+s],sg=s==='l'?1:-1,P=this.prop;
    const has=P&&P.s===s,L=A.lag||(A.lag={v:0,x:0,th:null,o:0,ov:0});
    // arms hang loose, a little away from the body, and open up as they pass the hips
    const ab={suit:.115,blazer:.12,office:.10,hoodie:.15}[this.name]+.03*Math.sin(this.t*.53+(s==='l'?0:2))*(1-a);this.lq[u].premultiply(_q.setFromAxisAngle(new V(0,0,1),sg*ab));
    this.fk(['upperarm_'+s,'lowerarm_'+s,'hand_'+s]);
    {const m=_a.set(-sg*(this.name==='office'?.005:.010),0,0).applyQuaternion(this.wq[I.spine_03]);this.wp[u].add(m);this.wp[l].add(m);this.wp[h].add(m)}
    const yq=new Q().setFromAxisAngle(Y,this.yaw),ch=this.wq[I.spine_03];
    const place=(r,hq)=>{this.wq[u].copy(r.q1);this.wq[l].copy(r.q2);this.wp[l].copy(r.el);this.wp[h].copy(r.w);this.wq[h].copy(hq)};
    if(has&&P.kind==='case'){
      // the weight straightens the arm and calms its swing; the body still carries it along
      const sh=this.wp[u],w0=this.wp[h].clone().sub(sh).applyQuaternion(yq.clone().invert());w0.z=w0.z*.62+.012;w0.x=sg*(.125+.012*Math.sin(this.phase*Math.PI*2)*a);const R=(A.l1+A.l2)*(.972+.010*Math.sin(this.phase*Math.PI*4)*a);w0.y=-Math.sqrt(R*R-w0.x*w0.x-w0.z*w0.z);const w=w0.clone().applyQuaternion(yq).add(sh);
      const r=this.ikArm(s,w,new V(sg*.45,0,-1).applyQuaternion(yq));place(r,alignQ(A.f,A.n,new V(sg*.06,-1,.10+w0.z*.75),new V(-sg,-.05,.12),new Q).premultiply(yq));A.pose='grip';
    }else if(has&&P.kind==='phone'){
      const hq=this.wq[I.head],hp=this.wp[I.head],inf=this.J.info,E=new V(sg*(inf.earx+.002),inf.ear[1]+.004,inf.ear[2]+.006),M=new V(sg*.056,inf.eye[1]-.086,inf.eye[2]-.012),up=E.clone().sub(M).normalize().add(new V(sg*.10,.35,0)).normalize(),c=E.clone().lerp(M,.32);c.x+=sg*.015;
      const inn=new V(-sg,.05,-.16),x=inn.clone().negate().addScaledVector(up,inn.dot(up)).normalize(),z=new V().crossVectors(x,up),Rp=new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,up,z));
      c.sub(this.H[I.head]).applyQuaternion(hq).add(hp);const hw=hq.clone().multiply(Rp).multiply(P.R.clone().invert()),wr=c.sub(P.o.clone().applyQuaternion(hw));
      // elbow out to the side and forward, clear of the chest, drifting as he walks and talks
      const k=this.tk?this.tk.w:0,e1=.5+.5*Math.sin(this.t*.9),st=Math.sin(this.phase*Math.PI*2)*a;L.o=damp(L.o,e1*.35*k+.10*st,3,dt);
      const r=this.ikArm(s,wr,new V(sg*(.52+.28*L.o),-.80+.15*L.o,.74+.10*st).applyQuaternion(ch));place(r,hw);A.pose='phone';
    }else if(has&&P.kind==='tablet'){
      const cq=this.wq[I.spine_03],cp=this.wp[I.spine_02],w=new V(sg*.088,.012+Math.sin(this.phase*4*Math.PI)*.005*a,.208).applyQuaternion(cq).add(cp);
      const r=this.ikArm(s,w,new V(sg*(.95+.08*Math.sin(this.phase*Math.PI*2)*a),-.72,-.42).applyQuaternion(cq));place(r,alignQ(A.f,A.n,new V(-sg*1,.16,.02),new V(-sg*.10,.20,-1),new Q).premultiply(cq));A.pose='tablet';
    }else{
      A.pose=this.name==='hoodie'?'loose':'relax';const pp=this.wp[I.pelvis],c=Math.cos(this.yaw),q=Math.sin(this.yaw);let need=0;
      for(let k=0;k<3;k++){const o=_a.copy(A.f).multiplyScalar(k?.095:.0).applyQuaternion(this.wq[h]).add(this.wp[h]).sub(pp);if(k===2)o.copy(this.wp[l]).lerp(this.wp[h],.45).sub(pp);const lx=(o.x*c-o.z*q)*sg,lz=o.x*q+o.z*c,e=1-(lz*lz)/(.22*.22),low=ss(.42,.20,o.y);if(e>0)need=Math.max(need,(this.hipR*Math.sqrt(e)*(k===2?1.02:1)+.006-lx)*low)}
      L.need=damp(L.need||0,Math.max(0,need),need>(L.need||0)?40:9,dt);
      // the elbow keeps its recorded bend but can only ever point backwards, down or outwards
      {const w=this.wp[h].clone();w.x+=c*sg*L.need;w.z-=q*sg*L.need;const sh=this.wp[u];
        // hands pass beside the hips, never across the small of the back
        {const rx=w.x-sh.x,rz=w.z-sh.z,lx=(rx*c-rz*q)*sg,lz=rx*q+rz*c,lim=lerp(.03,-.10,ss(-.10,.16,lz)),k=.035,sx=lim+k*Math.log(1+Math.exp(clamp((lx-lim)/k,-20,20))),dx=(sx-lx)*ss(-.12,-.30,w.y-sh.y);w.x+=c*sg*dx;w.z-=q*sg*dx}
        const ax=w.clone().sub(sh).normalize(),p=this.wp[l].clone().multiplyScalar(2).sub(sh).sub(this.wp[h]);p.addScaledVector(ax,-p.dot(ax));const pl=p.length();p.multiplyScalar(ss(0,.05,pl)/Math.max(pl,1e-5));
        const n=new V(sg*.42,-.55,-.9).applyQuaternion(yq);n.addScaledVector(ax,-n.dot(ax)).normalize();p.addScaledVector(n,.15+.62*(1-p.dot(n)));place(this.ikArm(s,w,p.normalize()),this.wq[h].clone())}
    }
    // follow-through: the hand trails the forearm and settles after it
    if(!has||P.kind==='case'){
      const d=_b.copy(this.wp[h]).sub(this.wp[l]),fw=d.x*Math.sin(this.yaw)+d.z*Math.cos(this.yaw),th=Math.atan2(fw,-d.y);if(L.th===null)L.th=th;const v=clamp(wrap(th-L.th)/Math.max(dt,1e-3),-7,7);L.th=th;L.vs=damp(L.vs||0,v,22,dt);
      const tgt=clamp(-L.vs*(has?.030:.085),-.42,.42);for(let k=0;k<2;k++){const g=dt/2;L.v+=((tgt-L.x)*150-L.v*13)*g;L.x+=L.v*g}
      this.wq[h].premultiply(_q.setFromAxisAngle(_c.set(Math.cos(this.yaw),0,-Math.sin(this.yaw)),-L.x));A.drag=L.vs;
    }
    this.untwist(s,dt);
    // spread the wrist's twist along the forearm
    this.wp[tw].copy(this.wp[l]);const rel=_q.copy(this.wq[l]).invert().multiply(this.wq[h]),ax=_a.copy(A.d2).normalize(),pr=rel.x*ax.x+rel.y*ax.y+rel.z*ax.z;_r.set(ax.x*pr,ax.y*pr,ax.z*pr,rel.w).normalize();if(_r.w<0){_r.x*=-1;_r.y*=-1;_r.z*=-1;_r.w*=-1}this.wq[tw].copy(this.wq[l]).multiply(_r);
  }
  /** keep elbow and wrist where they are but never wring the sleeve: twist is shared out between shoulder, elbow and wrist */
  untwist(s,dt){
    const I=this.ix,A=this.arms[s],u=I['upperarm_'+s],l=I['lowerarm_'+s],h=I['hand_'+s],pq=this.wq[I['clavicle_'+s]];
    const d1=this.wp[l].clone().sub(this.wp[u]).normalize(),d2=this.wp[h].clone().sub(this.wp[l]).normalize(),r1=A.d1.clone().normalize().applyQuaternion(pq),q0=new Q().setFromUnitVectors(r1,d1).multiply(pq),h0=A.hin.clone().applyQuaternion(q0);
    const hx=new V().crossVectors(d1,d2),sb=hx.length();hx.divideScalar(Math.max(sb,1e-6));const th=Math.atan2(_c.crossVectors(h0,hx).dot(d1),h0.dot(hx)),k=1-Math.exp(-13*dt),fresh=A.tw===undefined;
    const am=Math.abs(th),tg=Math.sign(th)*(am<1.15?am:1.15*(Math.PI-am)/(Math.PI-1.15))*ss(.05,.40,sb);A.tw=fresh?tg:A.tw+clamp((tg-A.tw)*k,-7*dt,7*dt);const ut=clamp(A.tw*.72,-.95,.95);A.tu=fresh?ut:damp(A.tu,ut,13,dt);
    
    alignQ(A.d1,A.hin,d1,h0.clone().applyAxisAngle(d1,A.tu),this.wq[u]);alignQ(A.d2,A.hin,d2,h0.clone().applyAxisAngle(d1,A.tw),this.wq[l]);
    // the wrist itself can only turn so far
    const rel=_q.copy(this.wq[l]).invert().multiply(this.wq[h]),ax=_a.copy(A.d2).normalize();let an=wrap(2*Math.atan2(rel.x*ax.x+rel.y*ax.y+rel.z*ax.z,rel.w));A.wt=an;const mx=1.35,ex=an-clamp(an,-mx,mx);if(Math.abs(ex)>1e-4)this.wq[h].premultiply(_r.setFromAxisAngle(d2,-ex));
  }
  fingers(){
    const I=this.ix;for(const s of'lr'){const A=this.arms[s],P=HANDS[A.pose],free=A.pose==='relax'||A.pose==='loose',jig=free?Math.sin(this.t*.8+(s==='l'?0:2))*.05+clamp((A.drag||0)*.045,-.16,.20)+(this.name==='blazer'?-.22*(this.tk?this.tk.w:0)*(.5+.5*Math.sin(this.t*2.3)):0):0;
      FING.forEach((n,k)=>{for(let j=1;j<4;j++){const i=I[n+'_0'+j+'_'+s],p=this.par[i];
        this.lq[i].setFromAxisAngle(k?A.flex:A.tflex,P[k][j-1]+jig*(k?.55+.15*k:.4));if(j===1)this.lq[i].multiply(k?_q.setFromAxisAngle(A.n,A.fan[k]*.82+(A.pose==='phone'?PHS[k]:0)):_q.setFromAxisAngle(A.tin,A.pose==='phone'?PHS[0]:A.pose==='grip'?.30:.42));this.wq[i].copy(this.wq[p]).multiply(this.lq[i]);this.wp[i].copy(this.off[i]).applyQuaternion(this.wq[p]).add(this.wp[p])}})}
  }
  propPose(dt){
    const P=this.prop;if(!P)return;const h=this.ix['hand_'+P.s],i=P.i;this.wp[i].copy(P.o).applyQuaternion(this.wq[h]).add(this.wp[h]);
    if(P.kind==='case'){ // a real pendulum hanging from the hand
      const S=this.pend,p=this.wp[i],c=Math.cos(this.yaw),s=Math.sin(this.yaw);if(!S.lp){S.lp=p.clone();S.lv=new V}
      const v=_a.copy(p).sub(S.lp).divideScalar(Math.max(dt,1e-3)),ac=_b.copy(v).sub(S.lv).divideScalar(Math.max(dt,1e-3));S.lv.lerp(v,.5);S.lp.copy(p);const af=clamp(ac.x*s+ac.z*c,-9,9),as=clamp(ac.x*c-ac.z*s,-9,9),L=.21,g=9.8;
      const n=3,h_=dt/n;for(let k=0;k<n;k++){S.vz+=(-(g/L)*Math.sin(S.z)-af/L*.30-3.8*S.vz)*h_;S.z+=S.vz*h_;S.vx+=(-(g/L)*1.6*Math.sin(S.x)-as/L*.25-7*S.vx)*h_;S.x+=S.vx*h_}
      const fl=this.legs[P.s].flex||0;S.x=clamp(S.x,-.10,.16);S.z=clamp(S.z,-.55,.55);S.yaw=damp(S.yaw,clamp(-this.yawRate*.10,-.25,.25),6,dt);
      this.wq[i].setFromAxisAngle(Y,this.yaw+S.yaw).multiply(_q.setFromEuler(new THREE.Euler(-S.z,0,S.x*(P.s==='l'?1:-1)+(P.s==='l'?.035:-.035),'YXZ')));
    }else{this.wq[i].copy(this.wq[h]);if(P.fix)this.wq[i].multiply(P.fix)}
  }
  spring(dt){
    const n=2,h=dt/n;
    for(const S of this.springs){
      const i=S.i,p=this.par[i],L=S.rest.length();let q=this.wq[p];if(S.kind==='hair'&&p===this.ix.head)q=S.q=(S.q||new Q).copy(q).slerp(this.wq[this.ix.spine_03],.80); // long hair lies on the back and lets the head turn under it
      const o=this.wp[i].copy(this.off[i]).applyQuaternion(q).add(this.wp[p]);const rd=new V().copy(S.rest).applyQuaternion(q).normalize();
      if(S.kind==='coat'){ // thighs push the skirts of the jacket
        const fx=this.legs[S.s].flex||0,push=S.front?Math.max(0,fx-.03)*.84:Math.min(0,fx+.02)*.80;const ax=_a.copy(X).applyQuaternion(q);rd.applyAxisAngle(ax,-push)}
      if(!S.p){S.p=o.clone().addScaledVector(rd,L);S.lo=o.clone();S.v.set(0,0,0)}
      // carry most of the body's own travel so walking speed itself doesn't blow things backwards
      S.p.add(_a.copy(o).sub(S.lo).multiplyScalar(.90));S.lo.copy(o);
      for(let k=0;k<n;k++){const t=_b.copy(o).addScaledVector(rd,L),f=_c.copy(t).sub(S.p).multiplyScalar(S.k);f.y-=S.g;S.v.addScaledVector(f,h).multiplyScalar(Math.exp(-S.c*h));S.p.addScaledVector(S.v,h);const d=_d.copy(S.p).sub(o).normalize();
        let an=Math.acos(clamp(d.dot(rd),-1,1));if(an>S.lim){const ax=_e.crossVectors(rd,d).normalize();d.copy(rd).applyAxisAngle(ax,S.lim);S.v.multiplyScalar(.6)}
        if(S.kind==='hair'){ // hair can't sink into the shoulders or back
          const c=this.wq[this.ix.spine_03],lo=_e.copy(d).applyQuaternion(_q.copy(c).invert()),rl=new V().copy(S.rest).normalize();if(this.par[i]===this.ix.head||1){if(rl.z<-.05&&lo.z>rl.z+.02){lo.z=rl.z+.02;d.copy(lo.normalize()).applyQuaternion(c)}}}
        if(S.kind==='string'){const c=this.wq[this.ix.spine_03],lo=_e.copy(d).applyQuaternion(_q.copy(c).invert());if(lo.z<.015){lo.z=.015;d.copy(lo.normalize()).applyQuaternion(c)}}
        S.p.copy(o).addScaledVector(d,L)}
      const d=_d.copy(S.p).sub(o).normalize(),base=_e.copy(S.rest).applyQuaternion(q).normalize();this.wq[i].copy(_q.setFromUnitVectors(base,d)).multiply(q);
    }
  }
  commit(){const M=this.skel.boneMatrices,n=this.H.length;for(let i=0;i<n;i++){const q=this.wq[i],p=this.wp[i],h=this.H[i];_m.makeRotationFromQuaternion(q);const e=_m.elements,k=i*16;for(let c=0;c<12;c++)M[k+c]=e[c];M[k+3]=M[k+7]=M[k+11]=0;M[k+12]=p.x-(e[0]*h.x+e[4]*h.y+e[8]*h.z);M[k+13]=p.y-(e[1]*h.x+e[5]*h.y+e[9]*h.z);M[k+14]=p.z-(e[2]*h.x+e[6]*h.y+e[10]*h.z);M[k+15]=1}}
}
