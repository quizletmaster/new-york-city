// ================================================================ the far side: streets, curbs, pavements and quays. Everything is cut from the plan in p1c_far.js
let FG=null,FARON=0; // floors over there: one mesh per surface; FARON: builders now fill the squares of the far side
const FBLOCK=[]; // outlines along the curbs, for lamps and trees
const FDIR={S:[0,9],E:[PI/2,5],B:[PI*.75,13.2],N:[PI,6],W:[PI*1.5,5]}; // arms of the circle: direction (0 = south, turning to the east) and half width
const ringAt=(a,t,s=0)=>[FRG.x+sin(a)*t+cos(a)*s,FRG.z+cos(a)*t-sin(a)*s];
const arcF=(cx,cz,r,a,b,n)=>{const o=[];for(let i=0;i<=n;i++){const q=lerp(a,b,i/n);o.push([cx+cos(q)*r,cz+sin(q)*r])}return o},angTo=(a,b)=>{let d=b-a;while(d>PI)d-=TAU;while(d<-PI)d+=TAU;return a+d};
// the side of a block that looks at the circle: from one arm to the next
function ringSide(p,q,mid){const[a1,h1]=FDIR[p],[a0,h2]=FDIR[q],a2=a0<=a1?a0+TAU:a0,R=FRG.R,S=R+FCR,o=[];
  const fil=(a,h,s)=>{const w=h+FCR,t=sqrt(S*S-w*w),c=ringAt(a,t,s*w),A=ringAt(a,t,s*h),B=[FRG.x+(c[0]-FRG.x)*R/S,FRG.z+(c[1]-FRG.z)*R/S],u=Math.atan2(A[1]-c[1],A[0]-c[0]),v=angTo(u,Math.atan2(B[1]-c[1],B[0]-c[0])),P=arcF(c[0],c[1],FCR,u,v,8),e=ringAt(a,sqrt(R*R-h*h),s*h);
    // the bit of road between the curve, the arm and the circle
    const g=[e];const a3=Math.atan2(e[0]-FRG.x,e[1]-FRG.z),a4=angTo(a3,Math.atan2(B[0]-FRG.x,B[1]-FRG.z));for(let i=1;i<4;i++)g.push(ringAt(lerp(a3,a4,i/4),R));FG.road&&flatPoly(FG.road,[...g,...P.slice().reverse()],0,RY,MAT.asphalt);return P};
  const A=fil(a1,h1,1),B=fil(a2,h2,-1).reverse(),b1=a1+Math.asin((h1+FCR)/S),b2=a2-Math.asin((h2+FCR)/S);
  // dropped curbs where people cross the arm
  const side=(a,h,s,P,f)=>{const t=sqrt(S*S-(h+FCR)*(h+FCR)),x=ringAt(a,t+FRP.o,s*h),y=ringAt(a,t+FRP.o+FRP.w,s*h);return f?[y,[...x,1]]:[x,[...y,1]]};
  if(p!=='B')o.push(...side(a1,h1,1,A,1));o.push(...A);const n=max(2,round((b2-b1)/.05)),m=mid===undefined?-1:mid,dm=1.5/R;for(let i=1;i<n;i++){const a=lerp(b1,b2,i/n);if(m>0&&abs(a-m)<dm+.02)continue;o.push(ringAt(a,R))}
  if(m>0){const k=o.findIndex((p,i)=>i>10&&angTo(m,Math.atan2(p[0]-FRG.x,p[1]-FRG.z))>m);o.splice(k,0,ringAt(m-dm,R),[...ringAt(m+dm,R),1])}
  o.push(...B);if(q!=='B')o.push(...side(a2,h2,-1,B,0));return{pts:o}}
// corners [x, z, radius, ramps (1 before, 2 after the corner)] and ready-made pieces become one line of points; a third entry marks a dropped curb that ends there
function fOutline(C){const o=[],n=C.length,F=i=>C[i].pts?C[i].pts[0]:C[i],E=i=>C[i].pts?C[i].pts[C[i].pts.length-1]:C[i];
  for(let i=0;i<n;i++){const c=C[i];if(c.pts){o.push(...c.pts);continue}const r=c[2]||0;if(!r){o.push([c[0],c[1]]);continue}
    const a=E((i+n-1)%n),b=F((i+1)%n),un=(p)=>{const x=p[0]-c[0],z=p[1]-c[1],l=hypot(x,z);return[x/l,z/l]},u=un(a),v=un(b),h=Math.acos(clamp(u[0]*v[0]+u[1]*v[1],-1,1))/2,t=r/Math.tan(h),m=[u[0]+v[0],u[1]+v[1]],l=hypot(...m),q=[c[0]+m[0]/l*r/sin(h),c[1]+m[1]/l*r/sin(h)],at=(d,s)=>[c[0]+d[0]*s,c[1]+d[1]*s],A=at(u,t),B=at(v,t),a0=Math.atan2(A[1]-q[1],A[0]-q[0]),a1=angTo(a0,Math.atan2(B[1]-q[1],B[0]-q[0])),arc=arcF(q[0],q[1],r,a0,a1,8),f=c[3]||0;
    if(f&1)o.push(at(u,t+FRP.o+FRP.w),[...at(u,t+FRP.o),1]);o.push(...arc);if(f&2)o.push(at(v,t+FRP.o),[...at(v,t+FRP.o+FRP.w),1]);if(!(f&4))flatPoly(FG.road,[[c[0],c[1]],...arc],0,RY,MAT.asphalt)}
  return o}
const polyArea=P=>{let a=0;for(let i=0,j=P.length-1;i<P.length;j=i++)a+=P[j][0]*P[i][1]-P[i][0]*P[j][1];return a/2};
// the same line moved inwards
function insetP(P,d){const s=polyArea(P)>0?1:-1,n=P.length,N=P.map((p,i)=>{const q=P[(i+1)%n],x=q[0]-p[0],z=q[1]-p[1],l=hypot(x,z)||1;return[-z/l*s,x/l*s]});return P.map((p,i)=>{const a=N[(i+n-1)%n],b=N[i],k=1+a[0]*b[0]+a[1]*b[1],f=k<.2?1/.2:1/k;return[p[0]+(a[0]+b[0])*d*f,p[1]+(a[1]+b[1])*d*f]})}
// curb stones from p to q; the pavement lies on side k. Snow piles up along them
function fCurb(p,q,k,low){const l=hypot(q[0]-p[0],q[1]-p[1]);if(l<.01)return;const G=FG.curb,n=max(1,round(l/30)),w=.16,h=low?RY+.012:0;for(let i=0;i<n;i++){const a=[lerp(p[0],q[0],i/n),lerp(p[1],q[1],i/n)],b=[lerp(p[0],q[0],(i+1)/n),lerp(p[1],q[1],(i+1)/n)],nx=-(q[1]-p[1])/l*k,nz=(q[0]-p[0])/l*k,P=(u,o,y)=>[u[0]+nx*o,y,u[1]+nz*o],Q=(c,d,e,f)=>k>0?G.quad(c,d,e,f,MAT.curb):G.quad(d,c,f,e,MAT.curb);
    Q(P(b,0,RY-.02),P(a,0,RY-.02),P(a,0,h-.025),P(b,0,h-.025));Q(P(b,0,h-.025),P(a,0,h-.025),P(a,.025,h),P(b,.025,h));Q(P(b,.025,h),P(a,.025,h),P(a,w,h),P(b,w,h));if(!low)BANKS.push([a,b,k,1])}}
function fRamp(a,b,N){const d=FRP.d,mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,l=hypot(b[0]-a[0],b[1]-a[1]),cm=tint(MAT.concrete,'#e6e2d8'),G=FG.soft,lo=(p,y=RY+.006)=>[p[0],y,p[1]],hi=p=>[p[0]+N[0]*d,0,p[1]+N[1]*d];FRAMPS.push([mx,mz,N[0],N[1],l/2]);NOTCH.push([mx,mz]);
  const up=(p0,p1,p2,p3,m)=>{const e=[p1[0]-p0[0],p1[2]-p0[2]],f=[p3[0]-p0[0],p3[2]-p0[2]];e[1]*f[0]-e[0]*f[1]>0?G.quad(p0,p1,p2,p3,m):G.quad(p1,p0,p3,p2,m)};up(lo(a),lo(b),hi(b),hi(a),cm);
  const ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l,Y=(p,s,o)=>[p[0]+ux*s+N[0]*o,RY+.010+.112*o,p[1]+uz*s+N[1]*o];up(Y(a,.06,.16),Y(b,-.06,.16),Y(b,-.06,.78),Y(a,.06,.78),tint(MAT.plate,'#f0c030',{m:0,g:.05}));
  for(const p of[a,b])for(const V of[[lo(p,RY),lo(p,0),hi(p)],[lo(p,RY),hi(p),lo(p,0)]]){const e1=V[1].map((v,i)=>v-V[0][i]),e2=V[2].map((v,i)=>v-V[0][i]),n=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]],k=G.n;for(const v of V)G.v(...v,...n,v[0],v[2],MAT.curb);G.tri(k,k+1,k+2)}}
// a block: pavement within its curbs. holes: parts with a floor of their own, as rectangles [x0, z0, x1, z1] or lists of points; shore: edges without a curb
function fBlock(C,o={}){const P=fOutline(C),k=polyArea(P)>0?1:-1,n=P.length,I=insetP(P,.16),D=insetP(P,FRP.d),out=[];FBLOCK.push(P);
  const bare=(a,b)=>o.shore&&o.shore((a[0]+b[0])/2,(a[1]+b[1])/2);
  for(let i=0;i<n;i++){const a=P[(i+n-1)%n],b=P[i];if(b[2]){fCurb(a,b,k,1);const l=hypot(b[0]-a[0],b[1]-a[1]),N=[-(b[1]-a[1])/l*k,(b[0]-a[0])/l*k],q=s=>[s[0]+N[0]*FRP.d,s[1]+N[1]*FRP.d];out.push(q(a),q(b));fRamp(a,b,N)}else if(!bare(a,b))fCurb(a,b,k);out.push(I[i])}
  const m=o.m||MAT.sidewalk;flatPoly(o.G||FG.walk,out,(o.holes||[]).map(h=>typeof h[0]==='number'?rectP(...h):h),0,m);return P}
const QUAYD=[-759.8,664.8,-556,781.4]; // the quay's own floor; a cut-out has to stay inside the edge of its block or the cutter fills it
const fFill=(h,m,y=0,G=FG.soft,uv)=>flatPoly(G,typeof h[0]==='number'?rectP(...h):h,0,y,m,uv);
// ---- the whole floor of the far side
function farGround(){FG={road:new Geo,walk:new Geo,soft:new Geo,curb:new Geo};FBLOCK.length=FRAMPS.length=FHILL.length=0;const A=MAT.asphalt,Q=(x0,z0,x1,z1)=>FG.road.quad([x0,RY,z1],[x1,RY,z1],[x1,RY,z0],[x0,RY,z0],A);
  // roads in pieces that never lie on each other: avenues whole, streets between them, the circle
  const arm=(k,far)=>{const[a,h]=FDIR[k],b=Math.asin(h/FRG.R),o=[];for(let i=0;i<=6;i++)o.push(ringAt(a+lerp(-b,b,i/6),FRG.R));o.push(ringAt(a,far,h),ringAt(a,far,-h));flatPoly(FG.road,o,0,RY,A)};
  {const n=96,T=FDIR;for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+1)/n*TAU,P=(q,r)=>{const p=ringAt(q,r);return[p[0],RY,p[1]]};FG.road.quad(P(a,FRG.R),P(b,FRG.R),P(b,FRG.r),P(a,FRG.r),A)}arm('B',1096-1046);arm('S',50);arm('N',50);arm('W',50);arm('E',50)}
  Q(-554,949,-536,1340);Q(-551,688,-539,849);Q(-658,785,-646,1340);Q(-428,904,-416,1340);FG.road.quad([-292,RY,980],[-280,RY,980],[-280,RY,851],[-292,RY,851],MAT.setts);Q(-292,980,-280,1340);
  for(const t of FSTR){let e=[t.x0];for(const a of FAVE)if(t.z>=a.z0&&t.z<a.z1&&!(a.x===-422&&t.z===899))e.push(a.x-a.w,a.x+a.w);if(t.z===790)e=[-760,-658,-646,-551];else if(t.z===899)e=[-760,-658,-646,-595,-495,-292,-280,t.x1];else e.push(t.x1);for(let i=0;i<e.length;i+=2)Q(e[i],t.z-t.w,e[i+1],t.z+t.w)}
  // dark ground below everything, and the land behind
  flatPoly(BAYG.solid,LAND2,0,-.5,tint(A,'#8a8a86'));const gr=tint(MAT.grass,'#c8c8a8');flatPoly(BAYG.solid,clipHalf(clipHalf(LAND2,-1,0,760),0,1,470),0,-.02,gr);flatPoly(BAYG.solid,clipHalf(clipHalf(LAND2,1,0,-760),0,1,1340),0,-.02,gr);
  const r=FCR,W=MAT.sidewalk,gs=tint(MAT.grass,'#e6ead0'),grv=MAT.gravel,conc=MAT.concrete,setts=MAT.setts;
  // ---- blocks north of the circle: the container quay, the head of the pier road, the park beside the ramp, the old stores
  const sh=(x,z)=>shoreD(x,z)>-1.2;
  fBlock([[-760,664.6],[-551,664.6],[-551,785,r,1],[-646,785],[-658,785],[-760,785]],{holes:[QUAYD],shore:(x,z)=>sh(x,z)||x<-759||z<670});fFill(QUAYD,tint(conc,'#c9c6bd'));
  {const k=P=>P;fFill([[-551,664.6],[-539,664.6],[-539,688],[-551,688]],MAT.paver,0,FG.walk);fCurb([-551,688],[-539,688],-1);
   const s0=859,a=ringSide('B','N');fBlock([[-539,688],[-539,664.6],[-468.6,664.6],[-468.6,690],[-418.2,690],brP(s0,19.8),brP(s0,13.4),brP(1046,13.4),{pts:a.pts}],{m:MAT.paver,shore:(x,z)=>sh(x,z)||z<688.5||abs(brW(x,z)-13.4)<.15&&brS(x,z)<1046,holes:[PARKW.lawn]})}
  {const s0=859,a=ringSide('E','B');fBlock([brP(s0,-13.4),brP(s0,-19.8),brP(864,-52),[-293,834],[-279.2,847.6],[-280,851],[-292,851],[-292,894,r,3],[-416,894],{pts:a.pts},brP(1046,-13.4)],{m:MAT.paver,holes:[STORES.yard],shore:(x,z)=>sh(x,z)||abs(brW(x,z)+13.4)<.15&&brS(x,z)<1046});fFill(STORES.yard,setts)}
  fBlock([[-280,851],[-279.2,847.6],[-243.6,894],[-280,894,r,3]],{m:MAT.paver,shore:(x,z)=>sh(x,z)||z<851.5});
  // ---- west column, power station, offices, warehouses: rows between the streets
  const cell=(x0,z0,x1,z1,o={})=>fBlock([[x0,z0,o.a??r,o.ra??3],[x1,z0,o.b??r,o.rb??3],[x1,z1,o.c??r,o.rc??3],[x0,z1,o.d??r,o.rd??3]],o);
  const west=(z0,z1,f)=>fBlock([[-760,z0],[-658,z0,r,3],[-658,z1,r,3],[-760,z1]],{holes:[[-758,z0+4,-663,z1-4]],shore:x=>x<-759});
  for(const[a,b]of[[795,894],[904,980],[990,1063.5],[1076.5,1143],[1153,1221],[1231,1340]]){west(a,b);fFill([-758,a+4,-663,b-4],a>1060?gs:grv)}
  fBlock([[-646,795,r,3],[-551,795,r,3],{pts:ringSide('N','W').pts},[-646,894,r,3]],{holes:[POWER.yard]});fFill(POWER.yard,tint(conc,'#bdb9ae'));
  fBlock([[-646,904,r,3],{pts:ringSide('W','S',PI*1.75).pts},[-554,980,r,3],[-646,980,r,3]],{holes:[FOUND.yard]});fFill(FOUND.yard,tint(conc,'#a9a59b'));
  fBlock([{pts:ringSide('S','E',PI*.25).pts},[-428,904,r,3],[-428,980,r,3],[-536,980,r,3]],{holes:[OFFP.plaza]});
  cell(-416,904,-292,980,{holes:[LOFTB.yard]});fFill(LOFTB.yard,setts);
  const in4=(x0,z0,x1,z1)=>[x0,z0,x1,z1];
  cell(-646,990,-554,1063.5,{holes:[BREW.yard]});fFill(BREW.yard,setts);
  cell(-536,990,-428,1063.5);cell(-416,990,-292,1063.5);
  for(const[z0,z1]of[[1076.5,1143],[1153,1221]])for(const[x0,x1]of[[-646,-554],[-536,-428],[-416,-292]]){const B=TOWNB[x0+','+z0];cell(x0,z0,x1,z1,{holes:B?[B.yard]:0,m:z0>1100||B?MAT.blue:W});if(B)fFill(B.yard,B.m?B.m():gs)}
  for(const[x0,x1]of[[-646,-554],[-536,-428],[-416,-292]]){fBlock([[x0,1231,r,3],[x1,1231,r,3],[x1,1340],[x0,1340]],{m:MAT.blue,holes:[[x0+5,1247,x1-5,1338]],shore:(x,z)=>z>1339});fFill([x0+5,1247,x1-5,1338],gs)}
  // ---- east column: up to the water
  for(const[a,b,x]of[[904,980,[[-236,904],[-213,934],[-187,980]]],[990,1063.5,[[-180.5,990],[-137.6,1063.5]]],[1076.5,1143,[[-130,1076.5],[-124.6,1085.7],[-121,1143]]],[1153,1221,[[-120.4,1153],[-116,1221]]],[1231,1340,[[-115.4,1231],[-111,1312],[-122,1340]]]]){const s=b<985?6:5;fBlock([[-280,a,r,3],...x,[-280,b,b>1300?0:r,3]],{m:a>1100?MAT.blue:W,holes:[[-275,a+s,x[0][0]-8,b-s]],shore:(p,z)=>sh(p,z)||z>1339});fFill([-275,a+s,x[0][0]-8,b-s],a>1070?gs:grv)}
  // ---- the island in the circle
  {const c=(R,n=72)=>{const o=[];for(let i=0;i<n;i++)o.push(ringAt(i/n*TAU,R));return o},q=c(FRG.r,72),I=c(FRG.r-.16);for(let i=0;i<72;i++){const a=q[i],b=q[(i+1)%72],m=((i+.5)/72*TAU),d=abs(angTo(PI/4,m)-PI/4)<.062||abs(angTo(PI*1.75,m)-PI*1.75)<.062;fCurb(b,a,1,0)}
   flatPoly(FG.walk,I,[c(20.2),],0,tint(MAT.herring,'#f0e6da'));for(let k=0;k<4;k++){const A=k*PI/2+.11,B=(k+1)*PI/2-.11,P=[];for(let i=0;i<=14;i++)P.push(ringAt(lerp(A,B,i/14),20.2));const a2=.24;for(let i=0;i<=8;i++)P.push(ringAt(lerp((k+1)*PI/2-a2,k*PI/2+a2,i/8),9.2));flatPoly(FG.soft,P,0,.03,gs);const path=[ringAt(k*PI/2+.11,20.2),ringAt(k*PI/2+a2,9.2),ringAt(k*PI/2-a2,9.2),ringAt(k*PI/2-.11,20.2)];flatPoly(FG.walk,[...path,ringAt(k*PI/2,20.2)],0,0,tint(MAT.paver,'#e9e0d0'))}flatPoly(FG.walk,c(9.2,48),0,0,tint(MAT.setts,'#e9e4da'))}
}
// what hides things from a viewer over there: the larger houses, as rectangles. Shops on corners are glazed on two sides, so their corner is left out
function farSight(){return BOXES.filter(b=>!b[7]&&b[1]<1&&b[4]>7.5&&inFar((b[0]+b[3])/2,(b[2]+b[5])/2)).map(b=>[b[0]+.6,b[2]+.6,b[3]-.6,b[5]-.6]).filter(r=>r[2]-r[0]>1&&r[3]-r[1]>1).flatMap(r=>{const n=7,t=3;
  for(const a of FAVE)for(const s of FSTR){const sx=abs(r[0]-a.x-a.b)<t?1:abs(r[2]-a.x+a.b)<t?-1:0,sz=abs(r[1]-s.z-s.b)<t?1:abs(r[3]-s.z+s.b)<t?-1:0;if(!sx||!sz)continue;const xm=a.x+sx*(a.b+n),zm=s.z+sz*(s.b+n);return[sx>0?[xm,r[1],r[2],r[3]]:[r[0],r[1],xm,r[3]],[r[0],sz>0?zm:r[1],r[2],sz>0?r[3]:zm]].filter(q=>q[2]>q[0]&&q[3]>q[1])}return[r]})}

// ---- ways of cars over there. Right-hand traffic: round the circle from the bridge by north, west, south and east
const ringLane=(a,b,r=30)=>wayArc(FRG.x,FRG.z,r,a*DEG,b*DEG),hv=(x,a,b)=>wayLine([x,a],[x,b]),hz=(z,a,b)=>wayLine([a,z],[b,z]);
// left and right turns between a north-south line x and an east-west line z; from: the direction one comes along (N, E, S, W = where one is heading)
const bend=(from,to,x,z,r)=>{const L={SE:[1,-1,270,360],EN:[-1,-1,0,90],NW:[-1,1,90,180],WS:[1,1,180,270],NE:[1,1,270,180],ES:[-1,1,180,90],SW:[-1,-1,90,0],WN:[1,-1,360,270]}[from+to];return wayArc(x+L[0]*r,z+L[1]*r,r,L[2]*DEG,L[3]*DEG)};
const inB=w=>[brP(1052,w),brP(1060,w+1.2),ringAt(159*DEG,31.6)],outB=w=>[ringAt(111*DEG,32),brP(1060,-w-1.2),brP(1052,-w)];
// 0: once round and back. 1: down the avenue, along Main Street, up Foundry Lane and back. 2: the same with a longer way through the town
function farTour(w,t){if(!t)return[inB(w),ringLane(172,458),outB(w)];const A=-546.7,z=t>1?1149.4:1072,r=10,D=897.6;return[inB(w),ringLane(172,338),[ringAt(347*DEG,33.5),[A-1.6,943]],hv(A,957,z-r-3.3-3),bend('S','E',A,z,r),hz(z,A+r+3,-284-r-3),bend('E','N',-284,z,r),hv(-284,z-r-3,D+r+2),bend('N','W',-284,D,8),hz(D,-296,-504),[ringAt(99*DEG,33)],outB(w)]}

// where the cars of those tours wait for a light: front of the car before the line. k 'l' is a turn to the left: q is the piece of road the oncoming cars are on
const fStop=(ax,sz,d,lane)=>{const a=FAVE.find(a=>a.x===ax&&sz>=a.z0&&sz<a.z1),s=FSTR.find(s=>s.z===sz),b=farLit(ax,sz)[2],A=a.w+8.6,S=s.w+8.6;return d==='N'?{x:lane,z:sz+S,k:'a',b}:d==='S'?{x:lane,z:sz-S,k:'a',b}:d==='E'?{x:ax-A,z:lane,k:'s',b}:{x:ax+A,z:lane,k:'s',b}};
const farStops=t=>t>1?[fStop(-545,985,'S',-546.7),fStop(-545,1070,'S',-546.7),fStop(-545,1148,'S',-546.7),fStop(-422,1148,'E',1149.4),fStop(-286,1148,'E',1149.4),fStop(-286,1070,'N',-284),fStop(-286,985,'N',-284)]:[fStop(-545,985,'S',-546.7),fStop(-545,1070,'S',-546.7),fStop(-422,1070,'E',1072),fStop(-286,1070,'E',1072),fStop(-286,985,'N',-284)];
// cars that stay on that side: four rounds through works, offices and town, two to the left and two to the right
function farLoops(){const o={v:7.8};return[
  route('hill, left round',[hv(-654,1010,1214.4),bend('S','E',-654,1227.4,10),hz(1227.4,-641,-433),bend('E','N',-420,1227.4,10),hv(-420,1214.4,996.6),bend('N','W',-420,983.6,10),hz(983.6,-433,-641),bend('W','S',-654,983.6,10),hv(-654,996.6,1009.4)],[fStop(-652,1070,'S',-654),fStop(-545,1226,'E',1227.4),fStop(-422,1148,'N',-420),fStop(-422,1070,'N',-420),fStop(-545,985,'W',983.6),fStop(-652,985,'W',983.6),{x:-645,z:1227.4,k:'l',q:[-652,-622,1222.6,1226]},{x:-431,z:1227.4,k:'l',q:[-424,-396,1222.6,1226]},{x:-420,z:994.5,k:'l',q:[-452,-418,985,988]}],o),
  route('hill, right round',[hv(-650,1130,995.4),bend('N','E',-650,986.4,6),hz(986.4,-641,-297),bend('E','S',-288,986.4,6),hv(-288,995.4,1215.6),bend('S','W',-288,1224.6,6),hz(1224.6,-297,-641),bend('W','N',-650,1224.6,6),hv(-650,1215.6,1130.6)],[fStop(-652,1070,'N',-650),fStop(-652,985,'N',-650),fStop(-545,985,'E',986.4),fStop(-286,985,'E',986.4),fStop(-286,1070,'S',-288),fStop(-286,1148,'S',-288),fStop(-545,1226,'W',1224.6)],o),
  route('main street east',[hz(1072,-600,-297),bend('E','S',-288,1072,6),hv(-288,1081,1137.6),bend('S','W',-288,1146.6,6),hz(1146.6,-297,-641),bend('W','N',-650,1146.6,6),hv(-650,1137.6,1081),bend('N','E',-650,1072,6),hz(1072,-641,-600.6)],[fStop(-545,1070,'E',1072),fStop(-422,1070,'E',1072),fStop(-286,1070,'E',1072),fStop(-286,1148,'S',-288),fStop(-422,1148,'W',1146.6),fStop(-545,1148,'W',1146.6),fStop(-652,1070,'N',-650),{x:-466,z:1072,k:'bus'}],o),
  route('main street west',[hz(1068,-360,-641),bend('W','S',-654,1068,10),hv(-654,1081,1136.4),bend('S','E',-654,1149.4,10),hz(1149.4,-641,-297),bend('E','N',-284,1149.4,10),hv(-284,1136.4,1081),bend('N','W',-284,1068,10),hz(1068,-297,-359.4)],[fStop(-422,1070,'W',1068),fStop(-545,1070,'W',1068),fStop(-652,1070,'W',1068),fStop(-545,1148,'E',1149.4),fStop(-422,1148,'E',1149.4),fStop(-286,1148,'E',1149.4),fStop(-286,1070,'N',-284),{x:-368,z:1068,k:'bus'},{x:-654,z:1137.5,k:'l',q:[-652,-648,1146,1176]},{x:-284,z:1079.5,k:'l',q:[-290,-286,1040,1070.5]}],o)]}
// pavements and crossings over there, for people
function farRoutes(add){const nm={'-652':'Stack Av','-545':'Anchor Av','-422':'Loom St','-286':'Tide Av',790:'Boiler St',899:'Dock St',985:'Forge St',1070:'Main St',1148:'Juniper St',1226:'Plum St'},C=farCrossings(),ring=(x,z)=>hypot(x-FRG.x,z-FRG.z)<46.5,two=(n,w,a,b,x)=>add(n,w,[a,[(a[0]+b[0])/2,(a[1]+b[1])/2],b],x);
  for(const a of FAVE)for(const s of[-1,1]){const o=a.w+(a.w>8?3.9:3.2),zs=C.filter(c=>c.a===a).map(c=>[c.z-c.s.w-4.7,c.z+c.s.w+4.7]),cut=a.x===-545?[[853,945]]:[];const k=[...zs,...cut].sort((p,q)=>p[0]-q[0]);let z=max(a.z0+3,a.x===-286?853:0);for(const[p,q]of[...k,[1260,1260]]){if(p-z>9)two(nm[a.x]+' '+(s<0?'west':'east')+' side '+round(z),a.w>8?3:2.2,[a.x+s*o,z],[a.x+s*o,p]);z=max(z,q)}}
  for(const t of FSTR)for(const s of[-1,1]){const o=t.w+(t.w>6?3.1:2.5),xs=C.filter(c=>c.s===t).map(c=>[c.x-c.a.w-4.7,c.x+c.a.w+4.7]),cut=t.z===899?[[-591,-499]]:[];const k=[...xs,...cut].sort((p,q)=>p[0]-q[0]),end=min(t.x1,-214);let x=-708;for(const[p,q]of[...k,[end,end]]){if(p-x>9)two(nm[t.z]+' '+(s<0?'north':'south')+' side '+round(x),t.w>6?2.6:1.8,[x,t.z+s*o],[p,t.z+s*o]);x=max(x,q)}}
  for(const c of C){const l=farLit(c.x,c.z),n=nm[c.x]+' and '+nm[c.z],w=c.a.w+1.9,h=c.s.w+1.9,b=l?l[2]:0;for(const[on,t]of[[c.N,-1],[c.S,1]])if(on){const z=c.z+t*(c.s.w+4.7);add(n+(t<0?', north':', south')+' crosswalk',2.6,[[c.x-w,z],[c.x+w,z]],{crossing:'avenue',sig:l?b+5:-1})}for(const[on,t]of[[c.W,-1],[c.E,1]])if(on){const x=c.x+t*(c.a.w+4.7);add(n+(t<0?', west':', east')+' crosswalk',2.6,[[x,c.z-h],[x,c.z+h]],{crossing:'street',sig:l?b+2:-1})}}
  // round the circle, over to the anchor, through the plaza, the green, the schoolyard and the park at the river
  const arcR=(a,b,r,n=12)=>{const o=[];for(let i=0;i<=n;i++)o.push(ringAt(lerp(a,b,i/n),r));return o};add('Anchor Circle, offices',2.6,arcR(.3,PI/2-.2,39.6));add('Anchor Circle, foundry',2.6,arcR(PI*1.5+.2,TAU-.3,39.6));add('Anchor Circle, power station',2.6,arcR(PI+.22,PI*1.5-.2,39.6));add('Anchor Circle, park',2.6,arcR(PI*.75+.4,PI-.22,39.6));
  for(const[a,n]of[[PI/4,'offices'],[PI*1.75,'foundry']])add('To the anchor from the '+n+', crosswalk',2.6,[ringAt(a,37.6),ringAt(a,22.6)],{crossing:'street',sig:-1});add('Round the anchor',2.2,arcR(0,TAU,21.9,48));
  const many=(n,w,P)=>{for(let i=1;i<P.length;i++)add(n+' '+i,w,[P[i-1],P[i]])};many('Circle plaza',3,[[-517,938],[-508,937.5],[-490,934],[-484,948.5],[-481.5,962],[-481.5,979]]);many('Juniper Green, across',2.6,[[-639,1187],[-613,1187],[-607.5,1181],[-600,1178.6],[-592.5,1181],[-587,1187],[-561,1187]]);many('Juniper Green, along',2.6,[[-600,1158.5],[-600,1175],[-592,1187],[-600,1199],[-600,1216]]);
  many('Bridge market',3.4,[brP(1034,-27.5),brP(985,-27.5),brP(934,-28.5),[-400.5,807],[-386,807],[-337,807],[-332.5,813],[-335,819.9],[-352,819.9],[-399,819.9]]);many('Bridge walk',2.6,[brP(934,-28.5),brP(895,-28),[-352,779]]);many('River park',3.4,[[-541.5,705],[-537,690],[-517,667.5+2.6],[-490,670],[-474,672],[-474,694],[-490,696],[-517,696],[-537,690]]);many('River park road',2.4,[[-536,706],[-536,780],[-536,852]])}
