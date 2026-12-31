// Makes the light crowd versions of the four people: fewer triangles, one skeleton cut down to 30-odd bones, and every movement written out as numbers.
// node crowd.mjs PEOPLE_DIR OUT_DIR NAME   writes crowd_NAME.bin and .json (needs three and meshoptimizer next to it)
import * as THREE from 'three';import fs from 'fs';import {MeshoptSimplifier as MS} from 'meshoptimizer';import {Character} from './char.js';
const [,,SRC,OUT,ONE]=process.argv,V=THREE.Vector3,Q=THREE.Quaternion,{PI,sin,cos,abs,max,min,exp,atan2,hypot,sqrt}=Math,Y=new V(0,1,0),X=new V(1,0,0);await MS.ready;
let seed=7;Math.random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
const rj=f=>JSON.parse(fs.readFileSync(SRC+'/'+f,'utf8')),NEAR={cloth:3300,skin:1700,hair:900},FAR={cloth:760,skin:300,hair:170};
const KEEP=/^(pelvis|spine_0\d|neck_01|head|clavicle_.|upperarm_.|lowerarm_.|lowertwist_.|hand_.|thigh_.|calf_.|foot_.|ball_.|coat_..|hoodbag|string_.|hair_..|prop)$/;
const fake=()=>new THREE.MeshStandardMaterial,bin=[];let off=0;const put=a=>{const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength),o=off;bin.push(b);off+=b.length;const p=(4-off%4)%4;if(p){bin.push(Buffer.alloc(p));off+=p}return[o,a.length]};
const half=THREE.DataUtils.toHalfFloat,out={};
for(const name of[ONE]){
  const J=rj(name+'.json'),W=rj(name+'_walk.json'),D=rj(name+'_idle.json'),b=fs.readFileSync(SRC+'/'+name+'.bin'),mk=()=>new Character(name,J,W,new Uint8Array(b),{cloth:fake(),skin:fake(),hair:fake(),wisps:fake()},D);
  let c=mk();const I=c.ix,N=J.bones.length,H=c.H,names=J.bones.map(q=>q[0]),keep=names.map((n,i)=>KEEP.test(n)?i:-1).filter(i=>i>=0),slot={};keep.forEach((i,k)=>slot[i]=k);
  const up=i=>{while(slot[i]===undefined){i=c.par[i];if(i===undefined||i<0)return I.pelvis}return i},NB=keep.length;
  // ---------------------------------------------------- movements
  const clips={},frames=[];const DT=1/60;let rec=null;
  const snap=()=>{c.commit();const M=c.skel.boneMatrices,o=new Float32Array(NB*12),px=c.pos.x,pz=c.pos.z;keep.forEach((i,k)=>{const e=i*16;for(let r=0;r<3;r++)for(let q=0;q<4;q++)o[k*12+r*4+q]=M[e+q*4+r]-(q===3?(r===0?px:r===2?pz:0):0)});return o};
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),add=(n,F,o)=>{clips[n]={at:frames.length,n:F.length,...o};frames.push(...F)};
  const loopFix=(F,k)=>{const n=F.length-k;const o=F.slice(k,k+n).map(a=>a);const L=[];for(let i=0;i<n;i++)L.push(F[i+k]);for(let i=0;i<k;i++){const t=(i+1)/(k+1);L[n-k+i]=mix(F[n+i],F[i],t*t*(3-2*t))}return L};
  c.vars=[c.vars[0],c.vars[0]];c.place(0,0,0);
  const sp0=W.speed;c.wantSpeed=sp0;for(let t=0;t<7;t+=DT)c.update(DT);
  const amp=c.amp,dur=c.v0*amp*W.dur/c.speed,K=32;c.phase=0;c.update(1e-6);const WF=[],state=[];for(let i=0;i<K;i++){WF.push(snap());state.push({pel:c.wp[I.pelvis].clone().sub(c.pos)});for(let k=0;k<4;k++)c.update(dur/K/4)}
  add('walk',WF,{dist:c.v0*amp*W.dur});
  // ---- standing about
  const idle=(secs,fps,pose,o={})=>{c=mk();c.vars=[c.vars[0],c.vars[0]];c.place(0,0,0);c.trk.i=0;for(let t=0;t<2;t+=DT)c.update(DT);const F=[],n=Math.round(secs*fps),k=o.fix??6;for(let i=0;i<n+k;i++){if(pose)pose(i/n*2*PI,i/fps);F.push(snap());for(let q=0;q<4;q++)c.update(1/fps/4)}return k?loopFix(F,k):F};
  const root=(x,y,z)=>new V(x+c.pos.x,y,z+c.pos.z),sh=c.H[I.upperarm_l].y,hgt=sh/1.42; // targets are given for a shoulder height of 1.42 m
  // put a hand somewhere; f points the fingers, p the palm
  const hand=(s,x,y,z,pole,f,p)=>{const A=c.arms[s],u=I['upperarm_'+s],l=I['lowerarm_'+s],h=I['hand_'+s],g=s==='l'?1:-1,r=c.ikArm(s,root(g*x,y*hgt,z),new V(g*pole[0],pole[1],pole[2]));c.wq[u].copy(r.q1);c.wq[l].copy(r.q2);c.wp[l].copy(r.el);c.wp[h].copy(r.w);
    const fd=new V(g*f[0],f[1],f[2]).normalize(),pd=new V(g*p[0],p[1],p[2]).normalize(),fm=(d,n)=>{const a=d.clone().normalize(),e=n.clone().addScaledVector(a,-n.dot(a)).normalize();return new THREE.Matrix4().makeBasis(a,e,new V().crossVectors(a,e))};c.wq[h].setFromRotationMatrix(fm(fd,pd).multiply(fm(A.f,A.n).transpose()));
    c.wp[I['lowertwist_'+s]].copy(c.wp[l]);c.wq[I['lowertwist_'+s]].copy(c.wq[l]).slerp(c.wq[l].clone().multiply(new Q),0);if(c.prop&&c.prop.s===s){const i=c.prop.i;c.wp[i].copy(c.prop.o).applyQuaternion(c.wq[h]).add(c.wp[h]);if(c.prop.kind!=='case')c.wq[i].copy(c.wq[h])}};
  // turn everything above a bone
  const bendBone=(n,x,y,z)=>{const i=I[n],o=c.wp[i].clone(),q=new Q().setFromEuler(new THREE.Euler(x,y,z,'YXZ'));for(let k=0;k<N;k++){let j=k;while(j>=0&&j!==i)j=c.par[j];if(j!==i)continue;c.wp[k].sub(o).applyQuaternion(q).add(o);c.wq[k].premultiply(q)}};
  add('idle',idle(6,8),{fps:8});
  add('shout',idle(2,12,a=>{bendBone('spine_02',.04+.03*sin(a*2),-.18,0);bendBone('neck_01',-.06+.05*sin(a*4),.18,0);hand('r',.19+.03*sin(a*4),1.43+.03*sin(a*4),.58,[.6,-.8,-.1],[-.1,.02,1],[.5,-.9,0]);hand('l',.30,1.02,.12,[.9,-.3,-.6],[-.4,-.6,.8],[-.8,-.2,-.2])},{fix:4}),{fps:12});
  add('scared',idle(1,16,a=>{bendBone('spine_01',-.12,0,.02*sin(a*4));hand('l',.27+.02*sin(a*4),1.60+.02*cos(a*4),.24,[1,-.6,.1],[.12,1,-.05],[-.1,0,1]);hand('r',.27+.02*sin(a*4+1),1.60+.02*cos(a*4+1),.24,[1,-.6,.1],[.12,1,-.05],[-.1,0,1]);bendBone('head',-.05,.06*sin(a*4),0)},{fix:3}),{fps:16});
  add('hail',idle(2,10,a=>{bendBone('spine_02',0,.15,-.05);hand('r',.30+.10*sin(a*2),1.93,.12,[1,-.1,-.1],[.15+.3*sin(a*2),1,.05],[0,0,1])},{fix:3}),{fps:10});
  add('work',idle(4,8,a=>{bendBone('spine_01',.10,.05*sin(a),0);bendBone('head',.22,.1*sin(a),0);hand('r',.17+.07*sin(a*3),1.04+.025*cos(a*6),.40+.05*cos(a*3),[.9,-.6,-.4],[-.35,-.25,1],[-.6,-.8,0]);hand('l',.19+.03*sin(a),1.03,.38,[.9,-.6,-.4],[-.35,-.1,1],[-.9,-.3,0])},{fix:4}),{fps:8});
  add('eat',idle(3,8,a=>{const u=.5-.5*cos(a);const e=u*u*(3-2*u);bendBone('head',.10*e,0,0);hand('r',.13-.07*e,1.12+.33*e,.36-.11*e,[.8,-.8,-.1],[-.5,.25+.5*e,.7-.4*e],[-.6,-.1,-.7])},{fix:3}),{fps:8});
  // ---- running: thighs, knees and arms follow simple curves; the body leans in and rises between steps
  const RF=24,run=(net)=>{c=mk();c.vars=[c.vars[0],c.vars[0]];c.place(0,0,0);for(let t=0;t<2;t+=DT)c.update(DT);const F=[];
    for(let q=0;q<2;q++)for(let i=0;i<RF;i++){const ph=i/RF*2*PI;c.update(1/RF*.62);const L=c.legs,pq=c.wq[I.pelvis],pp=c.wp[I.pelvis];const sv=c.wq.map(a=>a.clone()),sp=c.wp.map(a=>a.clone());
      bendBone('pelvis',.14,.13*sin(ph),0);bendBone('spine_02',.05,-.24*sin(ph),0);bendBone('neck_01',-.12,.10*sin(ph),0);let lo=9;const legs={};
      for(const s of'lr'){const p=ph+(s==='l'?0:PI),sw=a=>{let d=(p/(2*PI)-a)%1;if(d<0)d+=1;if(d>.5)d-=1;return d},th=.30+.66*cos(p),kn=.34+1.42*exp(-Math.pow(sw(.70)/.15,2))+.22*exp(-Math.pow(sw(.12)/.10,2)),an=.95*exp(-Math.pow(sw(.50)/.10,2))-.10*cos(p);legs[s]={th,kn,an};
        const hip=c.off[I['thigh_'+s]].clone().applyQuaternion(pq).add(pp),d1=new V((s==='l'?1:-1)*.015,-cos(th),sin(th)).normalize(),d2=new V((s==='l'?-1:1)*.035,-cos(th-kn),sin(th-kn)).normalize(),hin=new V(-1,0,0),al=(rd,wd)=>{const fm=(d,h)=>{const a=d.clone().normalize(),e=h.clone().addScaledVector(a,-h.dot(a)).normalize();return new THREE.Matrix4().makeBasis(a,e,new V().crossVectors(a,e))};return new Q().setFromRotationMatrix(fm(wd,hin).multiply(fm(rd,new V(-1,0,0)).transpose()))};
        c.wp[I['thigh_'+s]].copy(hip);c.wq[I['thigh_'+s]].copy(al(L[s].d1,d1));const k=hip.clone().addScaledVector(d1,L[s].l1);c.wp[I['calf_'+s]].copy(k);c.wq[I['calf_'+s]].copy(al(L[s].d2,d2));const a=k.clone().addScaledVector(d2,L[s].l2);c.wp[I['foot_'+s]].copy(a);
        const pit=(kn-th)*.80+an*.55;c.wq[I['foot_'+s]].setFromAxisAngle(X,pit);c.wq[I['ball_'+s]].copy(c.wq[I['foot_'+s]]).multiply(new Q().setFromAxisAngle(X,-min(.5,max(0,pit*.45))));c.wp[I['ball_'+s]].copy(c.off[I['ball_'+s]]).applyQuaternion(c.wq[I['foot_'+s]]).add(a);
        const f=c.foot[s];for(const h of[f.heel,f.ball]){const w=h.clone().applyQuaternion(c.wq[I['foot_'+s]]).add(a);lo=min(lo,w.y)}}
      for(const s of'lr'){const g=s==='l'?1:-1,p=ph+(s==='l'?PI:0),sho=c.wp[I['upperarm_'+s]],a=-.10+.62*cos(p),u=new V(g*.16,-cos(a),sin(a)).normalize(),fo=a+1.45+.2*cos(p),w=sho.clone().sub(c.pos).addScaledVector(u,c.arms[s].l1).add(new V(-g*.25,-cos(fo),sin(fo)).normalize().multiplyScalar(c.arms[s].l2));
        if(net)continue;hand(s,g*w.x,w.y/hgt,w.z,[.35,-.4,-1],[-.25,.1,1],[-1,-.1,0])}
      if(net){hand('r',.20,1.02+.03*sin(ph*2),.24,[.9,-.5,-.6],[-.5,.1,.8],[-.7,-.6,0]);hand('l',.10,1.22+.03*sin(ph*2),.46,[.9,-.7,-.2],[-.6,.3,.7],[-.6,.5,-.3])}
      const rise=.045*max(0,sin(ph*2+.7))-lo;for(let k=0;k<N;k++)c.wp[k].y+=rise;
      if(q)F.push(snap());for(let k=0;k<N;k++){c.wq[k].copy(sv[k]);c.wp[k].copy(sp[k])}}return F};
  add('run',run(0),{dist:2.55*hgt});
  if(name==='hoodie'){add('netrun',run(1),{dist:2.55*hgt});
    const nt=(w)=>a=>{hand('r',.20,.98,.22,[.9,-.5,-.6],[-.5,.1,.8],[-.7,-.6,0]);hand('l',.08,1.20,.44,[.9,-.7,-.2],[-.6,.3,.7],[-.6,.5,-.3])};add('netidle',idle(4,8,nt()),{fps:8});
    // the net comes down: once, not a loop
    add('swing',idle(.9,16,(a,t)=>{const u=min(t/.55,1),e=u<.35?-(u/.35):-1+2.1*((u-.35)/.65);bendBone('spine_01',.22*max(0,e)-.10*max(0,-e),0,0);hand('r',.16,1.15+.25*max(0,-e)-.25*max(0,e),.26+.16*max(0,e),[.9,-.5,-.6],[-.4,.3-.6*e,.8],[-.7,-.6,0]);hand('l',.06,1.50+.25*max(0,-e)-.60*max(0,e),.38+.22*max(0,e),[.9,-.4,-.2],[-.5,.4-.6*e,.7],[-.6,.5,-.3])},{fix:0}),{fps:16,once:1})}
  // ---------------------------------------------------- shape
  c=mk();c.place(0,0,0);for(let t=0;t<1;t+=DT)c.update(DT);c.commit();
  // fingers and face stop moving: fold their pose into the mesh, relative to the bone that carries them
  const BM=i=>new THREE.Matrix4().fromArray(c.skel.boneMatrices,i*16),fold=names.map((n,i)=>{const u=up(i);if(u===i)return null;if(!/_0\d_/.test(n))return null;return BM(u).invert().multiply(BM(i))});
  const A={'<i2':Int16Array,'|i1':Int8Array,'<u2':Uint16Array,'|u1':Uint8Array,'<u4':Uint32Array},g=d=>new A[d[2]](b.buffer.slice(b.byteOffset+d[0],b.byteOffset+d[0]+d[1]*A[d[2]].BYTES_PER_ELEMENT));
  const vert={p:[],n:[],uv:[],si:[],sw:[],k:[]},lods=[[],[]];let base=0;const tmp=new V,acc=new V;
  ['cloth','skin','hair'].forEach((part,pi)=>{const m=J.meshes[part],p=g(m.pos),n=g(m.nrm),uv=g(m.uv),si=g(m.si),sw=g(m.sw),ix=Uint32Array.from(g(m.idx)),cnt=p.length/3,P=new Float32Array(cnt*3),AT=new Float32Array(cnt*5);
    const S=[];for(let i=0;i<cnt;i++){tmp.set(p[i*3],p[i*3+1],p[i*3+2]).multiplyScalar(2.2/32767);acc.set(0,0,0);let tw=0;const w={};for(let k=0;k<4;k++){const a=sw[i*4+k]/255;if(!a)continue;const bi=si[i*4+k],u=slot[up(bi)];w[u]=(w[u]||0)+a;const q=tmp.clone();if(fold[bi])q.applyMatrix4(fold[bi]);acc.addScaledVector(q,a);tw+=a}acc.divideScalar(tw||1);P[i*3]=acc.x;P[i*3+1]=acc.y;P[i*3+2]=acc.z;
      const L=Object.entries(w).sort((a,b)=>b[1]-a[1]).slice(0,3),t=L.reduce((a,b)=>a+b[1],0);while(L.length<3)L.push([0,0]);let q=L.map(a=>Math.round(a[1]/t*255));q[0]+=255-q[0]-q[1]-q[2];S.push([L.map(a=>+a[0]),q]);
      AT[i*5]=n[i*3]/127;AT[i*5+1]=n[i*3+1]/127;AT[i*5+2]=n[i*3+2]/127;AT[i*5+3]=uv[i*2]/65535;AT[i*5+4]=uv[i*2+1]/65535}
    // hidden bits go first: anything of the skin that the clothes cover is already cut away in the source
    const lv=[NEAR,FAR].map((T,li)=>{let[r,e]=MS.simplifyWithAttributes(ix,P,3,AT,5,[.25,.25,.25,.6,.6],null,T[part]*3,li?.35:.12,li?[]:[]);if(r.length>T[part]*3*1.25){const[r2]=MS.simplifySloppy(ix,P,3,null,T[part]*3,.4);if(li)r=r2}return r});
    const map=new Int32Array(cnt).fill(-1);lv.forEach((r,li)=>{for(const v of r){if(map[v]<0){map[v]=base++;vert.p.push(P[v*3],P[v*3+1],P[v*3+2]);vert.n.push(n[v*3],n[v*3+1],n[v*3+2],0);vert.uv.push(uv[v*2],uv[v*2+1]);vert.si.push(...S[v][0],0);vert.sw.push(...S[v][1],0);vert.k.push(pi)}lods[li].push(map[v])}});console.log(name,part,ix.length/3,'->',lv.map(r=>r.length/3))});
  const PP=new Int16Array(vert.p.length/3*4);for(let i=0;i<base;i++){for(let k=0;k<3;k++)PP[i*4+k]=Math.round(vert.p[i*3+k]/2.2*32767);PP[i*4+3]=vert.k[i]}
  const T=new Uint16Array(frames.length*NB*12);frames.forEach((f,i)=>{for(let k=0;k<NB*12;k++)T[i*NB*12+k]=half(f[k])});
  // nobody sinks into or floats over the ground
  out[name]={bones:keep.map(i=>names[i]),nb:NB,nf:frames.length,clips,eye:J.info.eye,neck:H[I.neck_01].toArray(),head:H[I.head].toArray(),hand:{l:H[I.hand_l].toArray(),r:H[I.hand_r].toArray()},hf:Object.fromEntries(['l','r'].map(s=>[s,{f:J.info.hands[s].f,n:J.info.hands[s].n,ac:J.info.hands[s].ac}])),n:base,pos:put(PP),nor:put(Int8Array.from(vert.n)),uv:put(Uint16Array.from(vert.uv)),si:put(Uint8Array.from(vert.si)),sw:put(Uint8Array.from(vert.sw)),near:put(Uint16Array.from(lods[0])),far:put(Uint16Array.from(lods[1])),anim:put(T)};
  console.log(name,'verts',base,'bones',NB,'frames',frames.length,JSON.stringify(clips))}
fs.writeFileSync(`${OUT}/crowd_${ONE}.bin`,Buffer.concat(bin));fs.writeFileSync(`${OUT}/crowd_${ONE}.json`,JSON.stringify(out[ONE]));console.log('bytes',off);
