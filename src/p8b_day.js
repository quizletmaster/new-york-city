// ================================================================ day and night: the sun's path, the sky's colours, lamp light, glow, and shadows that follow
// Lamps that light the street. Builders register them with streetLight(); signs, screens and shop windows are found by themselves.
const LAMPS=[],HALOS=[],NIGHTLAMP=27; // signal number of everything that only burns at night
const CLOCK={h:11}; // the city's own clocks follow this
// turning hands for a clock face of radius r that looks along local +z
function clockHands(r,z){const p=wp(0,0,z),d=wdir(0,0,1),ry=Math.atan2(d[0],d[2]),K1=tint(MAT.paint,'#17211c',{g:.3});for(const[l,w,per]of[[.40,.062,12],[.63,.040,1]]){const g=solo(G=>{G.box(-w*r/2,-.12*r,0,w*r/2,l*r,.02,K1,'');if(per===1)G.cyl(0,0,.0,.06*r,.06*r,.03,12,MAT.gold,3)});mover({geo:g,at:[p[0]+d[0]*(per===1?.03:0),p[1],p[2]+d[2]*(per===1?.03:0)],order:'YXZ',far:110,tick:m=>{m.rotation.set(0,ry,-(CLOCK.h%per)/per*TAU)}})}}
const LENS=(c='#fff1d8')=>({...tint(MAT.paint,c),sig:NIGHTLAMP});
// local position, strength (light at 1 m), colour, reach; halo is the size of the glow drawn round it, cut keeps the light below the lamp
function streetLight(x,y,z,I,c,R,o={}){const p=wp(x,y,z);LAMPS.push({p,I,c:hex(c).map(v=>Math.pow(v,2.2)),R,cut:o.cut||0,n:o.n?wdir(...o.n):null,k:1});if(o.halo!==0)HALOS.push([...p,o.halo||1.5,...hex(o.hc||c),0])}
// ---- the light of all lamps, worked out once: how much arrives in each cell of air, and from where
function emitters(){ // everything that glows: neon, screens, lit signs, bulbs, and shop windows with a lit room behind them
  const B=new Map,room=new Set,panes=new Map,Q=2.6,cellKey=(x,y,z)=>floor(x/2)*4000003+floor(y/2)*2003+floor(z/2);
  const lin=v=>Math.pow(v/255,2.2),drop=(m,k,x,y,z,nx,ny,nz,w,r,g,b,A)=>{let o=m.get(k);if(!o)m.set(k,o=[0,0,0,0,0,0,0,0,0,0,0]);o[0]+=x*w;o[1]+=y*w;o[2]+=z*w;o[3]+=nx*w;o[4]+=ny*w;o[5]+=nz*w;o[6]+=w;o[7]+=r;o[8]+=g;o[9]+=b;o[10]+=A};
  const scan=(G,kind)=>{const P=G.P,I=G.ix,M=G.M,N=G.N,C=G.C,U=G.U;for(let t=0;t<I.length;t+=3){const a=I[t],w=M[a*4+3];const scr=kind==='scr',gl=kind==='glass';if(!scr&&!gl&&w<4)continue;if(!scr&&!gl&&w>=100&&w<127.5)continue;
      const b=I[t+1],c=I[t+2],a3=a*3,b3=b*3,c3=c*3,ux=P[b3]-P[a3],uy=P[b3+1]-P[a3+1],uz=P[b3+2]-P[a3+2],vx=P[c3]-P[a3],vy=P[c3+1]-P[a3+1],vz=P[c3+2]-P[a3+2],ar=.5*hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx);if(ar<1e-5)continue;const x=(P[a3]+P[b3]+P[c3])/3,y=(P[a3+1]+P[b3+1]+P[c3+1])/3,z=(P[a3+2]+P[b3+2]+P[c3+2])/3;
      if(!scr&&!gl&&w>=127.5){if(y<9&&ar>.02)room.add(cellKey(x,y,z));continue}if(gl){if(y>7||ar<.12)continue}
      const nx=N[a*4]/127,ny=N[a*4+1]/127,nz=N[a*4+2]/127;let r=1,g=1,bl=1;const l=M[a*4];
      if(scr){const s=SCR[l].v,kd=s[0][0],bb=s[0][3];if(kd<1.5){const q=artMean(PAGE0+s[6][0],s[2]);r=q[0]*bb;g=q[1]*bb;bl=q[2]*bb}else if(kd<2.5){r=s[7][0]*.55;g=s[7][1]*.55;bl=s[7][2]*.55}else{r=.45*bb;g=.42*bb;bl=.55*bb}}
      else if(gl){r=.42;g=.37;bl=.29}
      else{const e=w*.032;r=lin(C[a*4])*e;g=lin(C[a*4+1])*e;bl=lin(C[a*4+2])*e;if(l>=PAGE0){const q=artMean(l,[min(U[a*2],U[b*2],U[c*2]),min(U[a*2+1],U[b*2+1],U[c*2+1]),max(U[a*2],U[b*2],U[c*2]),max(U[a*2+1],U[b*2+1],U[c*2+1])]);r*=q[0];g*=q[1];bl*=q[2]}}
      const k=(gl?abs(nx)>abs(nz)?1:2:(abs(nx)>.6?nx>0?1:2:abs(nz)>.6?nz>0?3:4:5))+8*((floor(x/Q)+500)+2048*((floor(z/Q)+500)+2048*floor((y+2)/Q)));drop(gl?panes:B,k,x,y,z,nx,ny,nz,ar,r*ar,g*ar,bl*ar,ar)}};
  for(const c of CH.values()){if(c.tall)continue;scan(c.base,'solid');scan(c.fine,'solid');scan(c.over,'solid');scan(c.scr,'scr')}for(const c of CH.values())scan(c.glass,'glass');for(const n in BL)scan(BL[n].t,'solid');
  const out=[],deep=(x,y,z)=>{for(const b of BOXES)if(x>b[0]+.7&&x<b[3]-.7&&z>b[2]+.7&&z<b[5]-.7&&y>b[1]&&y<b[4]-.5)return true;return false};
  for(const o of B.values()){const w=o[6],x=o[0]/w,y=o[1]/w,z=o[2]/w;if(y>38||deep(x,y,z))continue;const nl=hypot(o[3],o[4],o[5])/w,m=max(o[7],o[8],o[9]);if(m<=0)continue;const boost=lerp(12,1,sstep(.02,1.2,o[10])),flat=nl>.7; // a bare bulb is far brighter than a picture can show it
    out.push({p:[x+(flat?o[3]/w*.4:0),y+(flat?o[4]/w*.4:0),z+(flat?o[5]/w*.4:0)],I:m*boost*1.15,c:[o[7]/m,o[8]/m,o[9]/m],n:flat?[o[3]/w/nl,o[4]/w/nl,o[5]/w/nl]:null,k:nl,a:o[10]*.32})}
  // a pane of glass gives light to the side that has no lit room
  for(const o of panes.values()){const w=o[6],x=o[0]/w,y=o[1]/w,z=o[2]/w,ax=abs(o[3])>abs(o[5]),L=[1,-1].map(s=>{let c=0;for(const d of[.8,1.8,3,4.6])for(const h of[-1,.6])if(room.has(cellKey(x+(ax?s*d:0),max(.2,y+h),z+(ax?0:s*d))))c++;return c});if(L[0]===L[1]||max(...L)<2)continue;const s=L[0]>L[1]?-1:1,n=ax?[s,0,0]:[0,0,s];out.push({p:[x+n[0]*.5,y,z+n[2]*.5],I:o[7]*2.4,c:[1,.86,.64],n,k:1,a:o[10]*.4})}
  return out}
let ARTAVG=[]; // each picture page in 64 x 64 squares of mean light, already multiplied by its cover
function pageMean(d){const q=AW/64,o=new Float32Array(64*64*3),T=pageMean.t||(pageMean.t=Float32Array.from({length:256},(_,i)=>Math.pow(i/255,2.2)));for(let y=0;y<64;y++)for(let x=0;x<64;x++){let r=0,g=0,b=0,n=0;for(let j=2;j<q;j+=7)for(let i=2;i<q;i+=7){const k=((y*q+j|0)*AW+(x*q+i|0))*4,a=d[k+3]/255;r+=T[d[k]]*a;g+=T[d[k+1]]*a;b+=T[d[k+2]]*a;n++}const k=(y*64+x)*3;o[k]=r/n;o[k+1]=g/n;o[k+2]=b/n}ARTAVG.push(o)}
function artMean(l,u){const A=ARTAVG[round(l-PAGE0)];if(!A)return[.5,.5,.5];const x0=floor(u[0]*64),x1=min(63,floor(u[2]*64)),y0=floor(u[1]*64),y1=min(63,floor(u[3]*64));let r=0,g=0,b=0,n=0;for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const k=(y*64+x)*3;r+=A[k];g+=A[k+1];b+=A[k+2];n++}return n?[r/n,g/n,b/n]:[.5,.5,.5]}
async function bakeLamps(step,V=VX,glows=emitters(),cell=1.25){const CS=createCity.smallArt?2.3:cell,NX=round(V.w/CS),NZ=round(V.d/CS),NY=NV.ny,n=NX*NY*NZ,L=new Float32Array(n*3),D=new Float32Array(n*3),S=new Float32Array(n),hy=Float32Array.from({length:NY},(_,j)=>4*(Math.pow(2,(j+.5)/NY*NV.k)-1)),sx=V.w/NX,sz=V.d/NZ;
  const src=[...LAMPS,...glows];let q=0;const boxesBy=(s,R)=>{const[px,py,pz]=s.p;return BOXES.filter(b=>b[3]>px-R&&b[0]<px+R&&b[5]>pz-R&&b[2]<pz+R&&!(px>b[0]&&px<b[3]&&pz>b[2]&&pz<b[5]&&py>b[1]&&py<b[4]))};
  for(const s of src){const[px,py,pz]=s.p,R=s.R||clamp(sqrt(s.I/.028),2.5,20),R2=R*R;if(s.I<.05||px<V.x-R||px>V.x+V.w+R||pz<V.z-R||pz>V.z+V.d+R)continue;const bx=boxesBy(s,R);
    const i0=max(0,floor((px-R-V.x)/sx)),i1=min(NX-1,floor((px+R-V.x)/sx)),k0=max(0,floor((pz-R-V.z)/sz)),k1=min(NZ-1,floor((pz+R-V.z)/sz)),a=max(s.a||0,.35);
    for(let k=k0;k<=k1;k++)for(let i=i0;i<=i1;i++){const x=V.x+(i+.5)*sx,z=V.z+(k+.5)*sz,dx=px-x,dz=pz-z,h2=dx*dx+dz*dz;if(h2>R2)continue;for(let j=0;j<NY-1;j++){const y=hy[j],dy=py-y,d2=h2+dy*dy;if(d2>R2)continue;const d=sqrt(d2);let f=1;if(s.n){const c=-(dx*s.n[0]+dy*s.n[1]+dz*s.n[2])/(d||1);f=lerp(.3,max(c,0)+.04,s.k)}else if(s.cut)f=.05+.95*sstep(-.12,.35,dy/(d||1));const w=1-d2/R2,E=s.I*f/(d2+a)*w*w;if(E<.0025)continue;
        let hid=0;for(const b of bx){let lo=0,hi=1,p,t;if(abs(dx)>1e-6){p=(b[0]-x)/dx;t=(b[3]-x)/dx;if(p>t){const g=p;p=t;t=g}if(p>lo)lo=p;if(t<hi)hi=t}else if(x<b[0]||x>b[3])continue;if(lo>=hi)continue;if(abs(dz)>1e-6){p=(b[2]-z)/dz;t=(b[5]-z)/dz;if(p>t){const g=p;p=t;t=g}if(p>lo)lo=p;if(t<hi)hi=t}else if(z<b[2]||z>b[5])continue;if(lo>=hi)continue;if(abs(dy)>1e-6){p=(b[1]-y)/dy;t=(b[4]-y)/dy;if(p>t){const g=p;p=t;t=g}if(p>lo)lo=p;if(t<hi)hi=t}else if(y<b[1]||y>b[4])continue;if(lo<hi){hid=1;break}}if(hid)continue;
        const o=(k*NY+j)*NX+i,o3=o*3;L[o3]+=E*s.c[0];L[o3+1]+=E*s.c[1];L[o3+2]+=E*s.c[2];const m=E*(s.c[0]*.3+s.c[1]*.55+s.c[2]*.15);S[o]+=m;D[o3]+=dx/d*m;D[o3+1]+=dy/d*m;D[o3+2]+=dz/d*m}}
    if(++q%160===0)await step()}
  // cells inside buildings take what their neighbours have, so walls do not pick up black
  const ins=new Uint8Array(n);for(const b of BOXES){const i0=max(0,Math.ceil((b[0]-V.x)/sx-.5)),i1=min(NX-1,floor((b[3]-V.x)/sx-.5)),k0=max(0,Math.ceil((b[2]-V.z)/sz-.5)),k1=min(NZ-1,floor((b[5]-V.z)/sz-.5));for(let k=k0;k<=k1;k++)for(let i=i0;i<=i1;i++)for(let j=0;j<NY;j++)if(hy[j]>b[1]&&hy[j]<b[4])ins[(k*NY+j)*NX+i]=1}
  for(let p=0;p<2;p++){const add=[];for(let k=1;k<NZ-1;k++)for(let j=0;j<NY;j++)for(let i=1;i<NX-1;i++){const o=(k*NY+j)*NX+i;if(ins[o]!==1)continue;let c=0,v=[0,0,0,0,0,0,0];for(const h of[o-1,o+1,o-NX*NY,o+NX*NY]){if(ins[h]===1)continue;c++;for(let e=0;e<3;e++){v[e]+=L[h*3+e];v[3+e]+=D[h*3+e]}v[6]+=S[h]}if(c)add.push([o,v,c])}for(const[o,v,c]of add){ins[o]=2;for(let e=0;e<3;e++){L[o*3+e]=v[e]/c;D[o*3+e]=v[3+e]/c}S[o]=v[6]/c}}
  await step();const H=new Uint16Array(n*4),O=new Uint8Array(n*4),tf=THREE.DataUtils.toHalfFloat;for(let o=0;o<n;o++){const s=S[o],a=o*3,b=o*4;if(s>0){H[b]=tf(L[a]);H[b+1]=tf(L[a+1]);H[b+2]=tf(L[a+2]);for(let e=0;e<3;e++)O[b+e]=round(127.5+127.5*clamp(D[a+e]/s,-1,1))}else O[b]=O[b+1]=O[b+2]=128}
  const T=(d,ty)=>{const t=new THREE.Data3DTexture(d,NX,NY,NZ);t.format=THREE.RGBAFormat;t.type=ty;t.minFilter=t.magFilter=THREE.LinearFilter;t.unpackAlignment=4;t.needsUpdate=true;return t};
  // brightness near the ground, for the game: 0 dark, about 1 under a lamp
  const G=new Float32Array(NX*NZ);for(let k=0;k<NZ;k++)for(let i=0;i<NX;i++){const o=(k*NY)*NX+i;G[k*NX+i]=S[o]}
  const tN=T(H,THREE.HalfFloatType),tO=T(O,THREE.UnsignedByteType),ff=THREE.DataUtils.fromHalfFloat;
  // one more lamp, for things a game puts into the city later: place, strength, colour (0..1), reach
  const add=(px,py,pz,I,c,R)=>{for(let k=max(0,floor((pz-R-V.z)/sz));k<=min(NZ-1,floor((pz+R-V.z)/sz));k++)for(let i=max(0,floor((px-R-V.x)/sx));i<=min(NX-1,floor((px+R-V.x)/sx));i++)for(let j=0;j<NY-1;j++){const dx=px-V.x-(i+.5)*sx,dy=py-hy[j],dz=pz-V.z-(k+.5)*sz,d2=dx*dx+dy*dy+dz*dz;if(d2>R*R)continue;const d=sqrt(d2)||1,w=1-d2/(R*R),E=I/(d2+.5)*w*w,o=(k*NY+j)*NX+i,b=o*4,s=ff(H[b])*.3+ff(H[b+1])*.55+ff(H[b+2])*.15,m=E*(c[0]*.3+c[1]*.55+c[2]*.15);if(E<.002)continue;for(let e=0;e<3;e++){H[b+e]=tf(ff(H[b+e])+E*c[e]);O[b+e]=round(127.5+127.5*clamp(((O[b+e]/127.5-1)*s+[dx,dy,dz][e]/d*m)/(s+m),-1,1))}if(!j)G[k*NX+i]+=m}tN.needsUpdate=tO.needsUpdate=true};
  return{tN,tO,add,count:src.length,at(x,z){const u=clamp((x-V.x)/sx-.5,0,NX-1.001),v=clamp((z-V.z)/sz-.5,0,NZ-1.001),i=floor(u),k=floor(v),a=u-i,b=v-k,o=k*NX+i;return lerp(lerp(G[o],G[o+1],a),lerp(G[o+NX],G[o+NX+1],a),b)}}}

// ---- colours of the day. s is the height of the sun: 0.785 late morning, 0 horizon, below that night
const SUNPATH=h=>{const a=(h-12.62)*PI/12;return[-sin(a),.861*cos(a),.508*cos(a)]};
//            s     sky light            zenith               middle               horizon              clouds               glow by the sun      horizon glow       skyline
const DAYK=[[.785,[1,1,1],[.085,.215,.52],[.27,.47,.76],[.60,.71,.82],[.86,.90,.95],[.22,.16,.08],[0,0,0],[.36,.46,.58]],
  [.45,[.97,.95,.93],[.080,.200,.49],[.28,.46,.73],[.62,.69,.77],[.90,.88,.88],[.26,.17,.07],[.06,.03,.01],[.38,.44,.54]],
  [.20,[.80,.70,.64],[.072,.165,.40],[.33,.41,.60],[.70,.62,.58],[.98,.80,.66],[.42,.22,.06],[.35,.17,.04],[.38,.37,.42]],
  [.07,[.52,.42,.42],[.062,.125,.31],[.36,.33,.46],[.66,.46,.40],[1.0,.60,.42],[.60,.24,.05],[.95,.38,.08],[.32,.25,.31]],
  [0,[.27,.235,.31],[.042,.078,.21],[.24,.19,.31],[.42,.27,.28],[.72,.34,.32],[.40,.13,.03],[1.10,.34,.07],[.19,.14,.21]],
  [-.07,[.10,.10,.165],[.020,.036,.115],[.09,.085,.175],[.17,.125,.17],[.20,.13,.19],[.12,.04,.01],[.50,.13,.05],[.085,.07,.12]],
  [-.15,[.028,.031,.062],[.008,.014,.050],[.030,.034,.082],[.055,.052,.082],[.05,.045,.075],[.02,.008,.004],[.09,.025,.02],[.034,.032,.056]],
  [-.27,[0,0,0],[.0040,.0068,.024],[.0095,.0135,.036],[.026,.028,.048],[.020,.023,.040],[0,0,0],[0,0,0],[.016,.017,.030]]];
function lookOf(h){h=((h%24)+24)%24;const d=SUNPATH(h),s=d[1];let i=0;while(i<DAYK.length-2&&s<DAYK[i+1][0])i++;const A=DAYK[i],B=DAYK[i+1],t=clamp((s-A[0])/(B[0]-A[0])),mix=k=>A[k].map((v,e)=>lerp(v,B[k][e],t));
  const am=1/(max(s,0)+.035)-1/.8197,tr=[.06,.125,.27].map(k=>Math.exp(-k*max(am,0))),up=sstep(-.012,.045,s),c0=new THREE.Color(SUN_COLOR),sun=[c0.r,c0.g,c0.b].map((v,e)=>v*SUN_POWER*tr[e]*up),mu=sstep(.02,.16,-s),night=1-sstep(-.02,.11,s);
  // how many windows are lit: most in the evening, few in the small hours, some again before sunrise
  const late=h<12?h+24:h,win=night*(late<22.5?.5:late<25.5?lerp(.5,.17,(late-22.5)/3):late<28.8?.17:lerp(.17,.36,clamp((late-28.8)/1.4)));
  return{h,s,dir:d,day:mix(1),z:mix(2),m:mix(3),haze:mix(4),cloud:mix(5),glow:mix(6),hor:mix(7),sil:mix(8),sun,moon:[.17,.215,.32].map(v=>v*mu),night,win,inn:late>25&&late<29?.72:1,star:1-sstep(-.22,-.06,s),disc:[1,.86*lerp(1,tr[1]/(tr[0]||1),.8),.62*lerp(1,tr[2]/(tr[0]||1),.9)].map(v=>v*sstep(-.09,.0,s)),sky:[.200,.250,.390].map((v,e)=>v*night*(.45+.55*mu)+[.130,.112,.104][e]*night)}}

// under a closed sky the sun is a pale patch, the light comes from everywhere and the colours go grey
// street lamps have a light sensor: under rain clouds they come on earlier
function cloudy(L,ov,dim){const e0=ov*min(1,dim*1.2)*(1-sstep(.14,.66,L.s));if(e0>L.night){L.night=e0;L.win=max(L.win,e0*.5)}const m=(L.day[0]+L.day[1]+L.day[2])/3,k=1-dim*.26*sstep(0,.4,L.s);L.grey=[.60,.635,.67].map((v,e)=>v*m*k+L.night*[.060,.052,.052][e]);if(ov<=0)return L;const mx=(a,b,q=ov)=>a.map((v,e)=>lerp(v,b[e],q)),G=L.grey;
  L.sun=L.sun.map(v=>v*(1-.97*ov));L.moon=L.moon.map(v=>v*(1-.9*ov));L.day=mx(L.day,[.66,.68,.71].map(v=>v*m*k));L.sky=L.sky.map((v,e)=>v+ov*m*k*[.735,.750,.785][e]+ov*L.night*[.05,.045,.045][e]);L.z=mx(L.z,G.map(v=>v*.82));L.m=mx(L.m,G.map(v=>v*.95));L.haze=mx(L.haze,G);L.cloud=mx(L.cloud,G.map(v=>v*1.15));L.glow=L.glow.map(v=>v*(1-ov));L.hor=L.hor.map(v=>v*(1-.85*ov));L.disc=L.disc.map(v=>v*(1-ov));L.sil=mx(L.sil,G.map(v=>v*.80));L.win=max(L.win,.20*ov*m);return L}

// ---- glow drawn round lamps, red and green lights, fireflies: one batch of soft discs that face the viewer
const GLOWV=`attribute vec4 iP;attribute vec4 iC;varying vec2 q;varying vec3 c;uniform float uNight;uniform float uTime;uniform float uFog;uniform float uSig[28];uniform float uFly;
void main(){vec3 p=iP.xyz;float s=iP.w,k=iC.a,on=uNight;
 if(k>199.){float t=uTime*.35+k*13.7;p+=vec3(sin(t*1.3+k)*1.7+sin(t*.7)*.9,.45*sin(t*1.7+k*3.),cos(t*1.1+k*2.)*1.7+cos(t*.6)*.8);float b=max(sin(uTime*1.15+k*5.),0.);on*=uFly*b*b*b;}
 else if(k>99.)on*=uSig[int(k-100.5)];
 q=position.xy;vec4 v=viewMatrix*vec4(p,1.);float d=max(-v.z,.01);if(on<.004||d>420.){gl_Position=vec4(2.,2.,2.,1.);return;}
 v.xyz*=1.-min(.45/d,.4);v.xy+=q*s*(1.+(k>199.?0.:d*.0075));c=iC.rgb*on*exp(-pow(d*uFog,1.25)*.7)*smoothstep(.2,2.5,d);gl_Position=projectionMatrix*v;}`;
const GLOWF=`varying vec2 q;varying vec3 c;void main(){float r=dot(q,q);if(r>1.)discard;float e=1.-r;gl_FragColor=vec4(c*(exp(-r*42.)*.95+exp(-r*7.)*.20*e+.045*e*e),1.);}`;
// head lamps, tail lamps and the pool of light in front of every car on the move
const CARGV=`attribute vec4 iA;attribute vec4 iB;varying vec3 q;varying vec3 c;uniform float uCar;uniform float uFog;
void main(){float id=position.z,sn=sin(iA.z),cs=cos(iA.z);vec3 f=vec3(sn,0.,cs),r=vec3(cs,0.,-sn),o=vec3(iA.x,iA.w,iA.y);q=vec3(position.xy,0.);c=vec3(0.);float on=uCar,sl=iB.w-1.;
 if(on<.01){gl_Position=vec4(2.,2.,2.,1.);return;}
 if(id>3.5){float u=position.y*.5+.5;vec3 p=o+f*(iB.x-.1+u*15.)+r*position.x*(iB.y*.95+u*2.9);p.y+=.022+sl*(iB.x+u*15.);q.z=1.;q.y=u;c=vec3(1.,.90,.68)*on;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);gl_Position.z-=2.2e-4*gl_Position.w;return;}
 float h=id<1.5?1.:-1.,s=mod(id,2.)<.5?-1.:1.;vec3 p=o+f*h*(iB.x+.02)+r*s*iB.y*.74;p.y+=iB.x>4.?(h>0.?.88:.98):(h>0.?.70:.88);vec3 tc=cameraPosition-p;float d=length(tc);float fc=dot(tc/d,f)*h;
 vec4 v=viewMatrix*vec4(p,1.);v.xyz*=1.-min(.25/d,.3);v.xy+=position.xy*(h>0.?.95+.6*max(fc,0.):.5+.25*iB.z)*(1.+d*.006);c=(h>0.?vec3(1.,.93,.78)*(smoothstep(-.1,.9,fc)):vec3(1.,.07,.03)*(.45+.9*iB.z)*smoothstep(-.1,.4,fc))*on*exp(-pow(d*uFog,1.25)*.7);gl_Position=projectionMatrix*v;}`;
const CARGF=`varying vec3 q;varying vec3 c;void main(){float a;if(q.z>.5){float x=q.x,y=q.y;float l=exp(-pow((x-.42)*2.4,2.))+exp(-pow((x+.42)*2.4,2.));a=l*smoothstep(0.,.10,y)*exp(-y*2.3)*(1.-smoothstep(.72,1.,y))*(1.-smoothstep(.7,1.,abs(x)))*.52;}else{float r=dot(q.xy,q.xy);if(r>1.)discard;float e=1.-r;a=exp(-r*48.)*1.1+exp(-r*8.)*.22*e+.04*e*e;}gl_FragColor=vec4(c*a,1.);}`;
function makeGlow(group,U,fleet){const quad=(P,ix)=>{const g=new THREE.InstancedBufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(ix);return g},mat=(v,f)=>new THREE.ShaderMaterial({uniforms:U,vertexShader:v,fragmentShader:f,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,toneMapped:false}),out=[];
  const mk=(g,m,o)=>{const q=new THREE.Mesh(g,m);q.frustumCulled=false;q.renderOrder=o;q.visible=false;q.matrixAutoUpdate=false;group.add(q);out.push(q);return q};
  const n=HALOS.length,g=quad([-1,-1,0,1,-1,0,1,1,0,-1,1,0],[0,1,2,0,2,3]),A=new Float32Array(n*4),B=new Float32Array(n*4);HALOS.forEach((h,i)=>{A.set(h.slice(0,4),i*4);B.set(h.slice(4,8),i*4)});g.setAttribute('iP',new THREE.InstancedBufferAttribute(A,4));g.setAttribute('iC',new THREE.InstancedBufferAttribute(B,4));g.instanceCount=n;const lamps=mk(g,mat(GLOWV,GLOWF),27);
  const P=[],X=[];for(const id of[0,1,2,3,4]){const b=P.length/3;P.push(-1,-1,id,1,-1,id,1,1,id,-1,1,id);X.push(b,b+1,b+2,b,b+2,b+3)}const MAXC=128,c=quad(P,X),ca=new THREE.InstancedBufferAttribute(new Float32Array(MAXC*4),4),cb=new THREE.InstancedBufferAttribute(new Float32Array(MAXC*4),4);ca.setUsage(THREE.DynamicDrawUsage);cb.setUsage(THREE.DynamicDrawUsage);c.setAttribute('iA',ca);c.setAttribute('iB',cb);const cars=mk(c,mat(CARGV,CARGF),26);
  return{lamps,cars,meshes:out,halo:g,car:c,update(dt,cam){const on=U.uCar.value>.01;lamps.visible=U.uNight.value>.01&&n>0;if(!on){cars.visible=false;return}let i=0;const p=cam.position;for(const t in fleet.sets)for(const o of fleet.sets[t].list){if(!o.mv||(!o.path&&!o.lamp)||i>=MAXC)continue;const far=hypot(o.x-p.x,o.z-p.z);if(far>(o.z>100?900:230))continue;const v=o.v||0;o.brk=clamp((o.brk||0)+((o.pv??v)-v>.012||v<.1?dt*7:-dt*5));o.pv=v;ca.setXYZW(i,o.x,o.z,o.ry,o.y===undefined?RY:o.y);cb.setXYZW(i,o.hl,o.hw,o.brk,1+(o.slope||0));i++}c.instanceCount=i;cars.visible=i>0;ca.needsUpdate=cb.needsUpdate=true}}}

// ---- the clockwork: shadows are drawn anew, a slice at a time, whenever the sun has moved far enough; then the old ones fade into the new
function makeDay({U,renderer,scene,sceneB,sc,aim,targets,sun,hemi,env0,refresh,meshOf}){
  const D={h:11,look:lookOf(11),ver:0},A=v=>new THREE.Vector3(...v),bake=[];sceneB.traverse(m=>{if(m.isMesh)bake.push({m,n:(m.geometry.index?m.geometry.index.count:0)*(m.isInstancedMesh?m.count:1),x:m.matrix.elements[12],z:m.matrix.elements[14],lod:m.geometry.userData.lod})});
  let job=null,front=0,dirNew=U.uSun.value.clone(),dirOld=dirNew.clone(),fade=1,sig=null;const tmp=new THREE.Vector3;
  const keyDir=h=>{const d=A(SUNPATH(h));if(d.y<0)d.negate();d.y=max(d.y,.05);return d.normalize()};
  const begin=dir=>{job={i:0,dir:dir.clone(),m:new THREE.Matrix4,t:targets[1-front],first:1};aim(job.dir);job.m.multiplyMatrices(sc.projectionMatrix,sc.matrixWorldInverse)};
  const slice=(all,f)=>{const rt=renderer.getRenderTarget(),ac=renderer.autoClear,sa=renderer.shadowMap.autoUpdate,sn=renderer.shadowMap.needsUpdate;renderer.autoClear=false;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=false;aim(job.dir);renderer.setRenderTarget(job.t.shell);if(job.first){renderer.clear(true,true,false);job.first=0}
    let left=all?1e12:150000;const on=[];for(const b of bake)b.m.visible=false;while(job.i<bake.length&&left>0){const b=bake[job.i++],g=b.m.geometry,r=g.drawRange.count;let n=b.n;if(b.lod){const d=f?hypot(b.x-f.x,b.z-f.z):0,k=d<60?1e9:d<150?b.lod[1]:b.lod[2];on.push([g,r]);g.setDrawRange(0,k>1e8?Infinity:k);n=min(n,k)}b.m.visible=true;left-=n+2500}
    renderer.render(sceneB,sc);for(const[g,r]of on.reverse())g.setDrawRange(0,r);renderer.setRenderTarget(rt);renderer.autoClear=ac;renderer.shadowMap.autoUpdate=sa;renderer.shadowMap.needsUpdate=sn;
    if(job.i>=bake.length){U.tS0.value=U.tS.value;U.uSM0.value.copy(U.uSM.value);U.tS.value=job.t.tex;U.uSM.value.copy(job.m);dirOld.copy(dirNew);dirNew.copy(job.dir);front=1-front;fade=all||D.look.s*D.look.s<4e-4?1:0;job=null}};
  const set=(u,a)=>u.value.isColor?u.value.setRGB(...a):u.value.set(...a);
  D.ov=D.dim=D.mist=0; // clouds, how dark they are, how thick the air
  D.apply=()=>{const L=D.look=cloudy(lookOf(D.h),D.ov,D.dim);
    // by the water one sees the glow of the city over the horizon, and above it a darker sky with fewer stars
    {const q=(D.bay||0)*sstep(-.08,-.22,L.s)*(1-D.ov);if(q>0){const m=(a,b)=>a.map((v,e)=>lerp(v,b[e],q));L.haze=m(L.haze,[.037,.028,.033]);L.m=m(L.m,[.0118,.0092,.0215]);L.z=m(L.z,[.0042,.0036,.0125]);L.star*=1-.55*q}}
    CLOCK.h=D.h;U.uOv.value=D.ov;set(U.uGrey,L.grey);U.uCar.value=max(L.night,.8*sstep(.45,.85,D.ov));U.uFog.value=.0021*(1+D.mist)*(D.clear??1);if(scene.fog)scene.fog.density=.0016*(1+D.mist)*(D.clear??1);const k=L.s>=0?L.sun:L.moon;set(U.uSunC,k);set(U.uDay,L.day);set(U.uSkyA,L.sky);set(U.uHaze,L.haze);set(U.uSkyZ,L.z);set(U.uSkyM,L.m);set(U.uCloud,L.cloud);set(U.uGlowC,L.glow);set(U.uGlowH,L.hor);set(U.uSil,L.sil);set(U.uDisc,L.disc);U.uSunD.value.set(...L.dir).normalize();U.uNight.value=L.night;U.uSig.value[NIGHTLAMP-1]=L.night;U.uWin.value=L.win;U.uInn.value=L.inn;U.uStar.value=L.star;U.uDk.value=(L.day[0]+L.day[1]+L.day[2])/3;U.uFly.value=sstep(-.05,-.2,L.s)*(L.h>12||L.h<3?1:0);set(U.uStm,[0,1,2].map(e=>L.day[e]+L.night*[.30,.25,.20][e]));
    const P=max(...k,1e-4);sun.color.setRGB(k[0]/P,k[1]/P,k[2]/P);sun.intensity=P;hemi.intensity=1.05*(U.uDk.value+.12*L.night);if(scene.fog)scene.fog.color.setRGB(...L.haze.map(v=>v*.92));
    const q=[...k.map(v=>v*.4),...L.day,...L.haze,L.night,L.win*2,U.uWx.value.w*1.3,U.uWx.value.z*.5];if(!sig||q.reduce((a,v,i)=>a+abs(v-sig[i])/(.05+max(abs(v),abs(sig[i]))),0)>1.5){sig=q;D.ver++}};
  // h in hours; snap finishes everything at once, for example while the picture is black
  D.set=(h,snap)=>{h=((h%24)+24)%24;if(h===D.h&&!snap)return;D.h=h;D.apply();if(snap){if(job){while(job)slice(1)}begin(keyDir(h));slice(1);fade=1;U.uSF.value=1;U.uSun.value.copy(dirNew);D.moved=1;D.ver++}};
  D.update=(dt,f)=>{D.moved=0;if(job)slice(0,f);else if(fade<1){fade=min(1,fade+dt/1.7);D.moved=1}else if(D.h!==11||D.ever){D.ever=1;const w=keyDir(D.h+.05),lim=D.look.s>=0?.034:.075;if(w.angleTo(dirNew)>lim)begin(w)}
    U.uSF.value=fade*fade*(3-2*fade);if(D.moved||fade===1)U.uSun.value.copy(dirOld).lerp(dirNew,U.uSF.value).normalize()};
  D.dir=U.uSun.value;D.busy=()=>!!job;return D}
