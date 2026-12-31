// ================================================================ streets. Road surface at -0.15, sidewalks at 0
// The plan is a grid: three avenues along Z, three streets along X, and one more street past each end that is only scenery.
// At the middle avenue and the middle street the crossing is a traffic circle round Halden Falls.
const RY=-.15,AVE=9,STR=5,CR=2.5,AW2=15,SW2=9; // curb lines, corner radius, building lines
const AVX=[0,115,230],STZ=[0,-109,-207],FALLS={x:115,z:-109,isle:26,road:36,wall:42};
const EDGE={x0:-100,x1:330,z0:-296,z1:100}; // outer building lines of the detailed city
const MARKET={x0:124,x1:221}; // E 46 St has no road here, only paving at sidewalk level
const RAMP={a:[7.85,9.35],s:[11.65,13.15],d:1.6}; // ramps: crossing the avenue (along z), crossing the street (along x), depth
const STAIR={x0:-17.5,x1:-15.9,z0:40,z1:46.6,n:22,r:.165,bot:-3.63,zg:47.6};
const nearest=(a,v)=>{let b=a[0];for(const q of a)if(abs(v-q)<abs(v-b))b=q;return b};
const isFalls=(ax,sz)=>ax===FALLS.x&&sz===FALLS.z,isMarket=(x,z)=>x>MARKET.x0&&x<MARKET.x1&&abs(z)<30;
function groundHeight(x,z){
  if(x>STAIR.x0&&x<STAIR.x1&&z>STAIR.z0&&z<STAIR.zg)return z>=STAIR.z1?STAIR.bot:-STAIR.r*(1+min(STAIR.n-1,floor((z-STAIR.z0)/(STAIR.z1-STAIR.z0)*STAIR.n)));
  const fr=hypot(x-FALLS.x,z-FALLS.z);if(fr<FALLS.road)return fr<FALLS.isle?fallsHeight(x-FALLS.x,z-FALLS.z,fr):circleRamp(x-FALLS.x,z-FALLS.z,fr);
  if(isMarket(x,z))return marketHeight(x,z);
  for(const f of HEIGHTS){if(x>f.x0&&x<f.x1&&z>f.z0&&z<f.z1){const h=f.h(x,z);if(h!==undefined)return h}}
  const AX=nearest(AVX,x),SZ=nearest(STZ,z),ax=abs(x-AX),az=abs(z-SZ);
  if(isFalls(AX,SZ)&&fr<FALLS.road+9){if(ax<AVE||az<STR)return RY;return circleCorner(ax,az,fr)}
  if(ax<AVE||az<STR)return RY;if(az>RAMP.a[0]&&az<RAMP.a[1]&&ax<AVE+RAMP.d)return RY*(1-(ax-AVE)/RAMP.d);if(ax>RAMP.s[0]&&ax<RAMP.s[1]&&az<STR+RAMP.d)return RY*(1-(az-STR)/RAMP.d);
  if(ax<AVE+CR&&az<STR+CR&&hypot(ax-AVE-CR,az-STR-CR)>CR)return RY;return 0}
// places with steps or slopes of their own (park bridge, ticket steps and so on) add themselves here
const HEIGHTS=[];
const BANKS=[],NOTCH=[]; // curbs where snow piles up, and the ramps it leaves free

// ---- the traffic circle, in local coordinates around the falls
const DIAG=.70710678,CWALK=1.65; // crossings to the island lie on the diagonals
const diagOff=(dx,dz)=>abs(abs(dx)-abs(dz))*DIAG;
function circleRamp(dx,dz,r){return RY}
function circleCorner(ax,az,r){ // the four curved sidewalks, ax and az both positive
  if(r<FALLS.road)return RY;const o=diagOff(ax,az);if(o<CWALK&&r<FALLS.road+RAMP.d)return RY*(1-(r-FALLS.road)/RAMP.d);
  if(az>40&&az<41.5&&ax<AVE+RAMP.d)return RY*(1-(ax-AVE)/RAMP.d);if(ax>40.5&&ax<42&&az<STR+RAMP.d)return RY*(1-(az-STR)/RAMP.d);
  const q=FALLS.road+CR,zA=sqrt(q*q-(AVE+CR)**2),xS=sqrt(q*q-(STR+CR)**2);if(ax<AVE+CR&&az<zA&&hypot(ax-AVE-CR,az-zA)>CR&&r<q)return RY;if(az<STR+CR&&ax<xS&&hypot(ax-xS,az-STR-CR)>CR&&r<q)return RY;return 0}
function isleRamp(dx,dz,r){return r>FALLS.isle-RAMP.d&&diagOff(dx,dz)<CWALK?RY*(r-FALLS.isle+RAMP.d)/RAMP.d:0}
// Market Street: level with the sidewalks, only the ramps at both ends dip
function marketHeight(x,z){const az=abs(z),d=min(x-MARKET.x0,MARKET.x1-x);return az>RAMP.a[0]&&az<RAMP.a[1]&&d<RAMP.d?RY*(1-d/RAMP.d):0}
function cutRects(r,holes){let out=[r];for(const h of holes){const n=[];for(const a of out){const x0=max(a[0],h[0]),z0=max(a[1],h[1]),x1=min(a[2],h[2]),z1=min(a[3],h[3]);if(x0>=x1||z0>=z1){n.push(a);continue}if(a[1]<z0)n.push([a[0],a[1],a[2],z0]);if(z1<a[3])n.push([a[0],z1,a[2],a[3]]);if(a[0]<x0)n.push([a[0],z0,x0,z1]);if(x1<a[2])n.push([x1,z0,a[2],z1])}out=n}return out}
// flat area with any outline, points [x, z]; holes likewise
function flatPoly(G,pts,holes,y,m,uvf){const V2=a=>a.map(p=>new THREE.Vector2(p[0],p[1])),c=V2(pts),h=(holes||[]).map(V2);if(THREE.ShapeUtils.area(c)<0)c.reverse();for(const q of h)if(THREE.ShapeUtils.area(q)>0)q.reverse();const all=c.concat(...h),k=G.n,s=m.s;for(const p of all){const u=uvf?uvf(p.x,p.y):[p.x*s,p.y*s];G.v(p.x,y,p.y,0,1,0,u[0],u[1],m)}for(const t of THREE.ShapeUtils.triangulateShape(c,h)){const A=all[t[0]],B=all[t[1]],C=all[t[2]],up=(B.x-A.x)*(C.y-A.y)-(B.y-A.y)*(C.x-A.x)<0;up?G.tri(k+t[0],k+t[1],k+t[2]):G.tri(k+t[0],k+t[2],k+t[1])}}
// extra paving that the layout asks for: [x0, z0, x1, z1, material] beyond the normal strips
let PAVE=[];const pave=(x0,z0,x1,z1,m=MAT.paver)=>PAVE.push([x0,z0,x1,z1,m]);
let ROADG=null,WALKG=null;
function ground(){
  const road=ROADG=new Geo,walk=WALKG=new Geo,rm=MAT.asphalt,wm=MAT.sidewalk;const rq=(G,x0,z0,x1,z1,y,m,uv)=>G.quad([x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0],m,uv);
  for(const r of cutRects([EDGE.x0-40,EDGE.z0-40,EDGE.x1+40,EDGE.z1+40],[[STAIR.x0-.02,STAIR.z0-.02,STAIR.x1+.02,STAIR.zg+.8]]))rq(road,...r,-.45,rm); // dark base, so hairline joints never show sky
  const far=520,F=FALLS,strip=(a,b,x,z,w)=>{};
  // roads: avenues, then streets, in pieces that never end on a round number
  const longZ=(x,z0,z1)=>{const n=max(1,round((z1-z0)/40));for(let i=0;i<n;i++){const a=i?lerp(z0,z1,i/n)+.137:z0,b=i<n-1?lerp(z0,z1,(i+1)/n)+.137:z1;rq(road,x-AVE,a,x+AVE,b,RY,rm)}};
  const longX=(z,x0,x1)=>{const n=max(1,round((x1-x0)/48));for(let i=0;i<n;i++){const a=i?lerp(x0,x1,i/n)+.137:x0,b=i<n-1?lerp(x0,x1,(i+1)/n)+.137:x1;rq(road,a,z-STR-.01,b,z+STR+.01,RY,rm)}};
  const zN=EDGE.z0-far,zS=EDGE.z1+far,xW=EDGE.x0-far*.66,xE=EDGE.x1+far*.66;
  for(const x of AVX)if(x===F.x){longZ(x,zN,F.z-34.7);longZ(x,F.z+34.7,zS)}else longZ(x,zN,zS);
  for(const z of STZ){const cuts=[xW];for(const x of AVX){const h=isFalls(x,z)?35.3:AVE;cuts.push(x-h,x+h)}cuts.push(xE);for(let i=0;i<cuts.length;i+=2)if(!(z===0&&cuts[i]>=AVX[1]&&cuts[i+1]<=AVX[2]))longX(z,cuts[i],cuts[i+1])}
  {const n=96;for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+1)/n*TAU,P=(q,r)=>[F.x+sin(q)*r,RY,F.z+cos(q)*r];road.quad(P(a,39.6),P(b,39.6),P(b,F.isle-.2),P(a,F.isle-.2),rm)}}
  // the two edge streets and plain ground beyond them, a little lower
  rq(road,xW,EDGE.z1-.6,xE,EDGE.z1+18.6,RY-.004,rm);rq(road,xW,EDGE.z0-18.6,xE,EDGE.z0+.6,RY-.004,rm);rq(road,-800,EDGE.z1+18,1030,EDGE.z1+700,RY-.03,rm);rq(road,-800,EDGE.z0-700,1030,EDGE.z0-18,RY-.03,rm);rq(road,-800,EDGE.z0-18,EDGE.x0,EDGE.z1+18,RY-.03,rm);rq(road,EDGE.x1,EDGE.z0-18,1030,EDGE.z1+18,RY-.03,rm);
  const w0=.16,cm=tint(MAT.concrete,'#e6e2d8'),yel=tint(MAT.plate,'#f0c030',{m:0,g:.05});
  const inCity=(x,z)=>x>EDGE.x0-4&&x<EDGE.x1+4&&z>EDGE.z0-4&&z<EDGE.z1+4;
  // one straight piece of curb from p to q (world, [x, z]); the sidewalk lies on the side given by k (+1 or -1)
  const curb=(p,q,k,h=0)=>{const mx=(p[0]+q[0])/2,mz=(p[1]+q[1])/2;let G;if(inCity(mx,mz)){chunkAt(mx,mz);G=K.base;(h===0?BANKS:NOTCH).push(h===0?[p,q,k]:[mx,mz])}else G=FARG;const dx=q[0]-p[0],dz=q[1]-p[1],l=hypot(dx,dz)||1,nx=-dz/l*k,nz=dx/l*k,P=(a,o,y)=>[a[0]+nx*o,y,a[1]+nz*o],Q=(a,b,c,d)=>k>0?G.quad(a,b,c,d,MAT.curb):G.quad(b,a,d,c,MAT.curb);
    Q(P(q,0,RY-.02),P(p,0,RY-.02),P(p,0,h-.025),P(q,0,h-.025));Q(P(q,0,h-.025),P(p,0,h-.025),P(p,.025,h),P(q,.025,h));Q(P(q,.025,h),P(p,.025,h),P(p,w0,h),P(q,w0,h))};
  const run=(a,b,k,step=8,h=0)=>{const l=hypot(b[0]-a[0],b[1]-a[1]),n=max(1,round(l/step));for(let i=0;i<n;i++)curb([lerp(a[0],b[0],i/n),lerp(a[1],b[1],i/n)],[lerp(a[0],b[0],(i+1)/n),lerp(a[1],b[1],(i+1)/n)],k,h)};
  const slab=(r,st,ax=0)=>{const k=1/3,q=1/2.6667;let uv=0;if(st!==undefined){const t=(r[1]+r[3])/2>st?1:-1;uv=[r[0]*k,(abs(r[1]-st)-STR)*q*t,r[2]*k,(abs(r[3]-st)-STR)*q*t]}else uv=[(r[0]-ax)*k,r[1]*k,(r[2]-ax)*k,r[3]*k];walk.quad([r[0],0,r[3]],[r[2],0,r[3]],[r[2],0,r[1]],[r[0],0,r[1]],wm,uv)};
  // a ramp whose low edge runs from a to b at the curb and rises inwards along (ix, iz)
  const ramp=(a,b,ix,iz)=>{const d=RAMP.d,hi=p=>[p[0]+ix*d,0,p[1]+iz*d],lo=(p,y=RY+.004)=>[p[0],y,p[1]],slope=(p0,p1,p2,p3,m,G)=>{const e1=[p1[0]-p0[0],p1[1]-p0[1],p1[2]-p0[2]],e2=[p3[0]-p0[0],p3[1]-p0[1],p3[2]-p0[2]];e1[2]*e2[0]-e1[0]*e2[2]>0?G.quad(p0,p1,p2,p3,m):G.quad(p1,p0,p3,p2,m)};chunkAt((a[0]+b[0])/2+ix,(a[1]+b[1])/2+iz);
    slope(lo(a),lo(b),hi(b),hi(a),cm,walk);const l=hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l,Y=(p,s,o)=>[p[0]+ux*s+ix*o,RY+.007+.094*o,p[1]+uz*s+iz*o];slope(Y(a,.06,.2),Y(b,-.06,.2),Y(b,-.06,.8),Y(a,.06,.8),yel,K.base);
    for(const p of[a,b])for(const V of[[lo(p,RY),lo(p,0),hi(p)],[lo(p,RY),hi(p),lo(p,0)]]){const e1=V[1].map((v,i)=>v-V[0][i]),e2=V[2].map((v,i)=>v-V[0][i]),N=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]],k=K.base.n;for(const v of V)K.base.v(...v,...N,v[0],v[2],MAT.curb);K.base.tri(k,k+1,k+2)}};
  // ---- one corner of an ordinary crossing. s, t: which corner; Lx, Lz: how far its strips run, from the crossing
  const corner=(AX,SZ,s,t,Lx,Lz)=>{const X2=v=>AX+s*v,Z2=v=>SZ+t*v,R=(x0,z0,x1,z1)=>[min(X2(x0),X2(x1)),min(Z2(z0),Z2(z1)),max(X2(x0),X2(x1)),max(Z2(z0),Z2(z1))];const orig=AX===0&&SZ===0;
    const holes=[R(AVE,RAMP.a[0],AVE+RAMP.d,RAMP.a[1]),R(RAMP.s[0],STR,RAMP.s[1],STR+RAMP.d)];if(orig&&s<0&&t>0)holes.push([STAIR.x0,STAIR.z0,STAIR.x1,STAIR.z1]);
    const add=(x0,z0,x1,z1,st)=>{for(const r of cutRects(R(x0,z0,x1,z1),[...holes,...OWN]))slab(r,st?SZ:undefined,AX)};rq(road,...R(AVE,STR,AVE+CR,STR+CR),RY,rm);
    add(AVE+w0,STR+CR,AVE+CR,SW2);add(AVE+CR,STR+w0,18.2,SW2);
    if(orig&&s<0&&t>0){add(AVE+w0,SW2,AW2,Lz);add(AW2,SW2,18.2,35);add(AW2,65,18.2,Lz);add(18.2,65,21,65.5)}else add(AVE+w0,SW2,18.2,Lz);
    add(18.2,STR+w0,Lx,SW2+(orig&&s>0&&t<0?2.6:.8),1);
    const cx=AVE+CR,cz=STR+CR,n=10,c=[X2(cx),0,Z2(cz)];for(let i=0;i<n;i++){const a=PI/2*i/n,b=PI/2*(i+1)/n,Q=CR-w0,p=[X2(cx-cos(a)*Q),0,Z2(cz-sin(a)*Q)],q=[X2(cx-cos(b)*Q),0,Z2(cz-sin(b)*Q)],V=s*t>0?[c,p,q]:[c,q,p],k=walk.n;for(const v of V)walk.v(...v,0,1,0,v[0]/3,v[2]/3,wm);walk.tri(k,k+2,k+1)}
    const W=(x,z)=>[X2(x),Z2(z)],k=s*t>0?1:-1;ramp(W(AVE,RAMP.a[0]),W(AVE,RAMP.a[1]),s,0);ramp(W(RAMP.s[0],STR),W(RAMP.s[1],STR),0,t);
    run(W(AVE,Lz),W(AVE,RAMP.a[1]),k);curb(W(AVE,RAMP.a[1]),W(AVE,RAMP.a[0]),k,RY+.012);run(W(AVE,RAMP.a[0]),W(AVE,cz),k);for(let i=0;i<n;i++){const a=PI/2*i/n,b=PI/2*(i+1)/n;curb(W(cx-cos(a)*CR,cz-sin(a)*CR),W(cx-cos(b)*CR,cz-sin(b)*CR),k)}
    run(W(cx,STR),W(RAMP.s[0],STR),k);curb(W(RAMP.s[0],STR),W(RAMP.s[1],STR),k,RY+.012);run(W(RAMP.s[1],STR),W(Lx,STR),k)};
  // ---- one curved corner of the circle
  const curve=(s,t,Lx,Lz)=>{const W=(x,z)=>[F.x+s*x,F.z+t*z],q=F.road+CR,zA=sqrt(q*q-(AVE+CR)**2),xS=sqrt(q*q-(STR+CR)**2),k=s*t>0?1:-1;
    // curb line from the avenue, round the circle, to the street; ramps leave a notch
    const C=o=>{const L=[],rc=CR-o,rr=F.road+o,a0=Math.atan2(AVE+CR,zA),a1=Math.atan2(xS,STR+CR);L.push({p:[AVE+o,Lz]},{p:[AVE+o,41.5]},{p:[AVE+o,40],ramp:1},{p:[AVE+o,zA]});for(let i=1;i<=8;i++){const a=-PI/2+(a0+PI/2+PI-PI)*0,u=i/8,A=lerp(-PI/2,a0-PI,u);L.push({p:[AVE+CR+sin(A)*rc,zA+cos(A)*rc]})}
      const d=Math.asin(CWALK/F.road),n=26;for(let i=1;i<=n;i++)L.push({p:[sin(lerp(a0,PI/4-d,i/n))*rr,cos(lerp(a0,PI/4-d,i/n))*rr]});L.push({p:[sin(PI/4+d)*rr,cos(PI/4+d)*rr],ramp:1});for(let i=1;i<=n;i++)L.push({p:[sin(lerp(PI/4+d,a1,i/n))*rr,cos(lerp(PI/4+d,a1,i/n))*rr]});
      for(let i=1;i<=8;i++){const A=lerp(a1-PI,-PI,i/8);L.push({p:[xS+sin(A)*rc,STR+CR+cos(A)*rc]})}L.push({p:[40.5,STR+o]},{p:[42,STR+o],ramp:1},{p:[Lx,STR+o]});return L};
    const O=C(0);for(let i=1;i<O.length;i++){const a=W(...O[i-1].p),b=W(...O[i].p);O[i].ramp?curb(a,b,k,RY+.012):run(a,b,k)}
    ramp(W(AVE,40),W(AVE,41.5),s,0);ramp(W(40.5,STR),W(42,STR),0,t);{const d=Math.asin(CWALK/F.road),r=F.road;ramp(W(sin(PI/4-d)*r,cos(PI/4-d)*r),W(sin(PI/4+d)*r,cos(PI/4+d)*r),s*DIAG,t*DIAG)}
    // paving out to a little behind the building line
    const I=C(w0),pts=[];for(let i=0;i<I.length;i++){const p=I[i].p;if(I[i].ramp){const a=I[i-1].p;if(i===2)pts.push([AVE+RAMP.d,41.5],[AVE+RAMP.d,40]);else if(p[1]<6)pts.push([40.5,STR+RAMP.d],[42,STR+RAMP.d]);else{const e=RAMP.d-w0;pts.push([a[0]+DIAG*e,a[1]+DIAG*e],[p[0]+DIAG*e,p[1]+DIAG*e])}}pts.push(p)}
    const pk=s>0&&t<0,ri=pk?42.5:45.5,ez=pk?9.5:9.8,ex=pk?15.7:18.2,b0=Math.asin(ez/ri),b1=Math.acos(ex/ri);pts.push([Lx,ez]);for(let i=0;i<=16;i++){const a=lerp(b0,b1,i/16);pts.push([cos(a)*ri,sin(a)*ri])}pts.push([ex,Lz]);flatPoly(walk,pts.map(p=>W(...p)),0,0,wm,(x,z)=>[(x-F.x)/3,z/3])};
  // ---- all crossings. The strips of neighbours meet in the middle of the block
  const mid=(a,b)=>abs(a-b)/2;
  AVX.forEach((AX,i)=>STZ.forEach((SZ,j)=>{for(const s of[1,-1])for(const t of[1,-1]){const nx=AVX[i+s],nz=STZ[j-t],Lx=nx!==undefined?mid(nx,AX):(s>0?EDGE.x1-AX:AX-EDGE.x0),Lz=nz!==undefined?mid(nz,SZ):(t>0?EDGE.z1-SZ:SZ-EDGE.z0);
    if(isFalls(AX,SZ)){curve(s,t,Lx,Lz);continue}
    if(SZ===0&&((AX===AVX[1]&&s>0)||(AX===AVX[2]&&s<0))){ // the mouths of Market Street
      const X2=v=>AX+s*v,R=(x0,z0,x1,z1)=>[min(X2(x0),X2(x1)),min(t*z0,t*z1),max(X2(x0),X2(x1)),max(t*z0,t*z1)],k=s*t>0?1:-1;for(const r of cutRects(R(AVE+w0,0,AW2,Lz),[R(AVE,RAMP.a[0],AVE+RAMP.d,RAMP.a[1])]))slab(r,undefined,AX);slab(R(AW2,SW2,18.2,Lz),undefined,AX);ramp([X2(AVE),t*RAMP.a[0]],[X2(AVE),t*RAMP.a[1]],s,0);
      run([X2(AVE),t*Lz],[X2(AVE),t*RAMP.a[1]],k);curb([X2(AVE),t*RAMP.a[1]],[X2(AVE),t*RAMP.a[0]],k,RY+.012);run([X2(AVE),t*RAMP.a[0]],[X2(AVE),0],k);continue}
    corner(AX,SZ,s,t,Lx,Lz)}}));
  marketPaving(walk,road);
  // ---- beyond the edges: long plain strips and curbs
  for(const AX of AVX)for(const s of[1,-1])for(const t of[1,-1]){const z0=t>0?EDGE.z1+18:EDGE.z0-18,z1=z0+t*(far-20),x=AX+s*AVE;slab([min(x+s*w0,x+s*7),min(z0,z1),max(x+s*w0,x+s*7),max(z0,z1)],undefined,AX);run([x,z1],[x,z0],s*t>0?1:-1,60)}
  for(const SZ of STZ)for(const s of[1,-1])for(const t of[1,-1]){const x0=s>0?EDGE.x1:EDGE.x0,x1=x0+s*300,z=SZ+t*STR;slab([min(x0,x1),min(z+t*w0,z+t*5),max(x0,x1),max(z+t*w0,z+t*5)],SZ);run([x0,z],[x1,z],s*t>0?1:-1,60)}
  // curbs along the edge streets, on both sides
  for(let i=0;i<=AVX.length;i++){const a=i?AVX[i-1]+AVE:xW,b=i<AVX.length?AVX[i]-AVE:xE;for(const[z,k]of[[EDGE.z1,-1],[EDGE.z1+18,1],[EDGE.z0,1],[EDGE.z0-18,-1]])run([a,z],[b,z],k,60)}
  // plaza paving
  for(const r of cutRects([-29.72,35,-AW2,65],[[STAIR.x0,STAIR.z0,STAIR.x1,STAIR.z1]]))walk.quad([r[0],0,r[3]],[r[2],0,r[3]],[r[2],0,r[1]],[r[0],0,r[1]],MAT.paver);
  for(const[x0,z0,x1,z1,m]of PAVE)walk.quad([x0,0,z1],[x1,0,z1],[x1,0,z0],[x0,0,z0],m);
  for(const f of PAINTG)f(walk,road);
  return{road,walk}}
const OWN=[]; // plots with a floor of their own: the pavement stops at their edge
const PAINTG=[]; // layout parts that lay their own floors (park paths, courts, the island)
// Market Street floor: brick herringbone fields between pale stone bands, a painted runner down the middle
function marketPaving(walk){const x0=130,x1=215,z=9.8,q=(a,b,c,d,m)=>walk.quad([a,0,d],[c,0,d],[c,0,b],[a,0,b],m),st=tint(MAT.paver,'#f3ead8'),br=tint(MAT.herring,'#ffffff'),n=10;for(let i=0;i<n;i++){const a=lerp(x0,x1,i/n),b=lerp(x0,x1,(i+1)/n);q(a,-z,a+.7,z,st);for(const s of[-1,1]){q(a+.7,min(s*2.2,s*z),b,max(s*2.2,s*z),br)}q(a+.7,-2.2,b,-1.8,st);q(a+.7,1.8,b,2.2,st);q(a+.7,-1.8,b,1.8,tint(MAT.paver,i&1?'#d9a58c':'#c9b59b'))}}

const onRoad=(n,x,z,w,d,ry=0,o={})=>{chunkAt(x,z);K.over.lay(n,x,RY+.003,z,w,d,ry,o)},onWalk=(n,x,z,w,d,ry=0,o={})=>{chunkAt(x,z);K.over.lay(n,x,.002,z,w,d,ry,o)};
// which way traffic runs: avenues by z (-1 = north), streets by x (-1 = west)
const DIRA=[-1,1,-1],DIRS=[-1,1,-1];
// crosswalk ladders, stop lines, lane marks of one ordinary crossing
function crossMarks(AX,SZ,i,j){const da=DIRA[i],ds=DIRS[j],mk=SZ===0&&i>0,noE=mk&&i===1,noW=mk&&i===2;
  for(const t of[1,-1]){let k=0;for(let x=-8.1;x<=8.2;x+=1.35)onRoad(['barA','barB','barC'][(k++*7+(t>0?1:0)+i+j)%3],AX+x,SZ+t*8.35,.62,3.3,0);if((t>0&&noE)||(t<0&&noW))continue;k=0;for(let z=-4.05;z<=4.1;z+=1.35)onRoad(['barB','barC','barA'][(k+++i)%3],AX+t*12.4,SZ+z,.62,3.7,PI/2)}
  onRoad('stopline',AX,SZ-da*11.6,13,.55);if(!(ds<0?noE:noW))onRoad('stopline',AX-ds*15.9,SZ,5.4,.5,PI/2)
  for(const x of[-4.9,-1.6,1.6,4.9])onRoad('arrow',AX+x,SZ-da*18.5,1,3,da<0?0:PI);if(!(ds<0?noE:noW))onRoad('arrow',AX-ds*22,SZ,1,3,ds<0?PI/2:-PI/2);
  for(const[x,z]of[[-8.55,13.2],[8.55,-13.6],[-8.55,-14],[8.55,13.6]])onRoad('drain',AX+x,SZ+z,.42,1.1,0)}
function roadArt(){const r=rng(41);
  AVX.forEach((AX,i)=>STZ.forEach((SZ,j)=>{if(!isFalls(AX,SZ))crossMarks(AX,SZ,i,j)}));
  // lane lines along the avenues, broken at the crossings and the circle
  AVX.forEach((AX,i)=>{const ok=z=>{for(const SZ of STZ)if(abs(z-SZ)<(isFalls(AX,SZ)?38.5:13))return false;return!(z>EDGE.z1-1&&z<EDGE.z1+19)&&!(z<EDGE.z0+1&&z>EDGE.z0-19)};for(const x of[-3.25,0,3.25])for(let z=EDGE.z0-90;z<EDGE.z1+100;z+=9)if(ok(z-1.6)&&ok(z+1.6))onRoad('dash',AX+x,z,.13,3,0);for(const x of[-6.5,6.5])for(let z=EDGE.z0+3;z<EDGE.z1;z+=6)if(ok(z-3)&&ok(z+3))onRoad('line',AX+x,z,.22,6)});
  circleArt();
  // repairs and age, spread over every road
  const onA=(w)=>{const i=floor(r()*3);let z;do z=lerp(EDGE.z0,EDGE.z1,r());while(i===1&&abs(z-FALLS.z)<36);return[AVX[i]+(r()-.5)*w,z]},onS=w=>{const j=floor(r()*3);let x;do x=lerp(EDGE.x0,EDGE.x1,r());while((j===1&&abs(x-FALLS.x)<36)||(j===0&&x>122&&x<223));return[x,STZ[j]+(r()-.5)*w]},any=(p,wa,ws)=>r()<p?onS(ws):onA(wa);
  for(let i=0;i<190;i++){const[x,z]=any(.4,15,8);onRoad(r()<.72?'patchA':'patchB',x,z,1.2+r()*3,.9+r()*2.4,r()<.8?0:PI/2)}
  for(let i=0;i<230;i++){const[x,z]=any(.4,17,9);onRoad(pick(r,['crackA','crackB','crackC']),x,z,2.4+r()*2.2,1.2+r()*1.2,r()*PI)}
  for(let i=0;i<66;i++){const[x,z]=onA(16);onRoad('seal',x,z,5+r()*4,.55+r()*.3,PI/2+(r()-.5)*.14)}for(let i=0;i<30;i++){const[x,z]=onS(7);onRoad('seal',x,z,5+r()*4,.6,(r()-.5)*.14)}
  for(let i=0;i<150;i++){if(r()<.45){const[x]=onS(1),j=floor(r()*3);if((j===1&&abs(x-FALLS.x)<38)||(j===0&&x>122&&x<223))continue;onRoad(r()<.55?'oil':'stainA',x,STZ[j]+(r()<.5?-1:1)*(3.9+r()*.5),1.2+r()*1.6,1.2+r()*1.6,r()*6)}else{const[x0,z]=onA(0);onRoad(r()<.55?'oil':'stainA',x0+(r()<.5?-1:1)*(7.6+r()*.7),z,1.2+r()*1.6,1.2+r()*1.6,r()*6)}}
  for(let i=0;i<56;i++){const[x,z]=onA(10);onRoad('tire',x,z,6,.5,PI/2+(r()-.5)*.06)}
  [['mh1',-1.4,2.2],['mh2',3.4,-1.6],['mh1',-5,-21],['mh2',1.8,-34],['mh1',5.2,26],['mh2',-2.4,44],['mh1',2.2,62],['mh2',-4.6,-58],['mh1',26,.6],['mh1',-31,-.8],['mh2',-58,.9],['mh1',58,-.6],['mh2',4.4,-74],['mh1',-1,82]].forEach(([n,x,z])=>onRoad(n,x,z,.86,.86,r()*6));for(let i=0;i<44;i++){const[x,z]=any(.4,12,5);if(abs(x)<14&&z>-95)continue;onRoad(i&1?'mh1':'mh2',x,z,.86,.86,r()*6)}
  for(const[x,z]of[[17.6,4.62],[-17.4,-4.62],[-17.4,4.62]])onRoad('drain',x,z,1.1,.42,0);
  for(const[x,z,w]of[[-7.9,-17.5,2.6],[8.1,16.5,2.8],[-8,31,3.2],[7.9,-36,2.4],[-26,-4.4,2.8],[-47,-4.3,3.2],[30,4.4,2.6],[-8.1,-46,2.2],[8.1,52,2.8]])onRoad(r()<.5?'puddleA':'puddleB',x,z,abs(x)<10?w*.42:w,abs(x)<10?w:w*.42,0,{g:1});for(let i=0;i<26;i++){const[x0,z]=onA(0);onRoad(i&1?'puddleA':'puddleB',x0+(r()<.5?-1:1)*8,z,1,2+r()*1.4,0,{g:1})}
  for(const[x,z]of[[3,14.6],[-6,-12.6],[-22,2.2],[6,-24]])onRoad('marks',x,z,1.6,1.6,r()*6);for(let i=0;i<9;i++){const[x,z]=any(.5,8,3);onRoad('marks',x,z,1.6,1.6,r()*6)}
  // sidewalks: gum, stains, runs, leaves
  const spot=()=>{for(;;){let x,z,av;if(r()<.6){const i=floor(r()*3);x=AVX[i]+(r()<.5?-1:1)*(9.5+r()*5.2);z=lerp(EDGE.z0,EDGE.z1,r());av=1}else{const j=floor(r()*3);z=STZ[j]+(r()<.5?-1:1)*(5.5+r()*3);x=lerp(EDGE.x0,EDGE.x1,r());av=0}if(hypot(x-FALLS.x,z-FALLS.z)<44||groundHeight(x,z)<0||isMarket(x,z)&&abs(z)<9)continue;return[x,z,av]}};
  for(let i=0;i<560;i++){const[x,z]=spot();onWalk(r()<.5?'gumA':'gumB',x,z,1.5+r()*.7,1.5+r()*.7,r()*6)}for(let i=0;i<360;i++){const[x,z]=spot();onWalk(r()<.5?'stainA':'stainB',x,z,.9+r()*1.8,.9+r()*1.8,r()*6)}
  for(let i=0;i<130;i++){const[x,z,av]=spot();if(av){const AX=nearest(AVX,x),s=x>AX?1:-1;onWalk('run',AX+s*14.2,z,.7,1.5,s*PI/2)}else{const SZ=nearest(STZ,z),t=z>SZ?1:-1;onWalk('run',x,SZ+t*8.2,.7,1.5,t>0?0:PI)}}
  for(let i=0;i<110;i++){const[x,z]=spot();onWalk(pick(r,['crackA','crackB']),x,z,1.5,.75,r()*6,{ao:.6})}
  for(const[x,z,ry]of[[-13,-24,PI/2],[12.6,24,PI/2],[-12.5,69,PI/2],[-13,-79,PI/2],[-12.8,-156,PI/2],[12.8,-240,PI/2],[102.8,40,PI/2],[127.4,-250,PI/2],[218,-160,PI/2],[242.6,-60,PI/2]])onWalk('vent',x,z,3.4,1.4,ry);for(const[x,z]of[[-12,-11],[13,-23],[-13.2,17],[12.2,41],[-36,-6.6],[40,6.6],[-62,7],[13.5,-60],[-12.4,-88]])onWalk('hatch',x,z,.95,.65,0);for(let i=0;i<26;i++){const[x,z]=spot();if(abs(x)<16&&z>-100)continue;onWalk('hatch',x,z,.95,.65,r()<.5?0:PI/2)}}
// paint on the ring road: lane dashes, zebra crossings to the island, entry lines
function circleArt(){const F=FALLS,P=(a,r)=>[F.x+sin(a)*r,F.z+cos(a)*r];for(let i=0;i<48;i++){const a=(i+.5)/48*TAU,[x,z]=P(a,31);if(abs(abs(a%(PI/2)-PI/4))<.09)continue;onRoad('dash',x,z,.13,2.1,a+PI/2)}
  for(let q=0;q<4;q++){const a=PI/4+q*PI/2;let k=0;for(let r=26.9;r<35.6;r+=1.24){const[x,z]=P(a,r);onRoad(['barA','barB','barC'][(k+++q)%3],x,z,.6,3.1,a+PI/2)}for(const[o,r2]of[[-.115,31]]){const[x,z]=P(a+o*-1,r2);onRoad('stopline',x,z,9.2,.45,a-o+PI/2)}}
  for(const t of[1,-1]){let k=0;for(let x=-8.1;x<=8.2;x+=1.35)onRoad(['barA','barB','barC'][(k++*7)%3],F.x+x,F.z+t*40.75,.62,3,0);k=0;for(let z=-4.05;z<=4.1;z+=1.35)onRoad(['barB','barC','barA'][k++%3],F.x+t*41.25,F.z+z,.62,3,PI/2)}
  onRoad('stopline',F.x,F.z-43.4,13,.55);onRoad('stopline',F.x-43.9,F.z,5.4,.5,PI/2);for(const x of[-4.9,-1.6,1.6,4.9])onRoad('arrow',F.x+x,F.z-50,1,3,PI);onRoad('arrow',F.x-50,F.z,1,3,-PI/2);for(let q=0;q<4;q++)for(const r of[28.6,33.4]){const a=q*PI/2+.35,[x,z]=P(a,r);onRoad('arrow',x,z,.9,2.6,a-PI/2)}
  const rr2=rng(9);for(let i=0;i<30;i++){const[x,z]=P(rr2()*TAU,27+rr2()*8);onRoad(pick(rr2,['crackA','crackB','patchA','oil','stainA','seal']),x,z,2+rr2()*2,1+rr2()*1.4,rr2()*6)}for(let q=0;q<8;q++){const[x,z]=P(q*PI/4+.2,35.6);onRoad('drain',x,z,1.1,.42,q*PI/4+.2)}for(const[a,r]of[[.9,30],[2.7,33],[4.4,28]]){const[x,z]=P(a,r);onRoad('mh1',x,z,.86,.86,a)}}

// ================================================================ street furniture. Each builder works at the local origin, front towards +z
const SILVER=()=>tint(MAT.metal,'#a9aeae'),GREENP=()=>tint(MAT.paint,'#1d4b39');
function lampPost(arm=2.1){const G=K.base,m=SILVER();G.cyl(0,0,0,.21,.17,.55,8,m);G.cyl(0,.55,0,.17,.12,.12,8,m);G.cyl(0,.67,0,.105,.07,7.2,8,m);G.tube([[0,7.7,0],[0,8.35,.12],[0,8.75,.6],[0,8.9,arm*.7],[0,8.92,arm]],[.07,.06,.05,.045,.045],6,m);
  G.soft(0,8.8,arm+.3,.3,.17,.75,tint(MAT.metal,'#8f9494'),.05);G.box(-.11,8.77,arm+.05,.11,8.81,arm+.6,LENS('#fff0d0'),'Y');streetLight(0,8.72,arm+.33,128,'#ffd2a0',30,{cut:1,halo:1.7,hc:'#ffc27a'});solid(-.16,-.16,.16,.16,0,8,'pole');K.over.lay('blob',0,.003,0,.9,.9);return m}
function head(G,x,y,z,ids,ry=0){push(x,y,z,ry);const Y=tint(MAT.paint,'#e8b010',{g:.4}),B=MAT.dark;G.box(-.17,-.52,-.13,.17,.52,.1,Y);for(let i=0;i<3;i++){const c=['#ff3522','#ffb21c','#22ffae'][i],yy=.345-i*.345;push(0,yy,.105,0,PI/2);{const p=wp(0,.25,0);HALOS.push([...p,.72,...hex(c).map(v=>v*.62),100+ids[i]])}G.disc(0,0,0,.115,14,{...tint(MAT.matte,c),sig:ids[i],c:hex(c).map(v=>v*.5+.02)});G.cyl(0,-.0,0,.135,.13,.2,12,tint(MAT.paint,'#d6a10e'),0,PI*.42,PI*1.58);G.cyl(0,.0,0,.13,.125,.198,12,B,0,PI*.42,PI*1.58);pop()}G.box(-.03,.52,-.04,.03,.72,.04,Y);pop()}
function ped(G,x,y,z,ids,ry){push(x,y,z,ry);G.box(-.23,-.22,-.12,.23,.24,.08,tint(MAT.paint,'#e0a80f'));G.pic('hand',-.2,-.18,.2,.2,.086,{sig:ids[0]});push(0,0,.004);G.pic('man',-.2,-.18,.2,.2,.086,{sig:ids[1],c:'#fff'});pop();G.box(-.23,.24,.0,.23,.26,.2,tint(MAT.paint,'#c8960c'));pop()}
// corner pole with mast arm. o: arm direction (ry of the arm), length, heads ids, walk signals, name blades
function signalPole(o){const G=K.base,m=SILVER();G.cyl(0,0,0,.24,.2,.5,8,m);G.cyl(0,.5,0,.13,.09,5.7,8,m,1);solid(-.18,-.18,.18,.18,0,6,'pole');K.over.lay('blob',0,.003,0,1,1);
  if(o.arm){push(0,0,0,o.arm.ry);const l=o.arm.len;G.tube([[0,5.2,0],[0,5.95,.35],[0,6.15,1.2],[0,6.2,l]],[.06,.055,.05,.035],6,m);G.bar([0,6.2,.02],[0,6.2,1.2],.02,m,4);pop();for(const[d,ids,ry]of o.arm.heads){const x=sin(o.arm.ry)*d,z=cos(o.arm.ry)*d;head(G,x,5.48,z,ids,ry)}}
  for(const[ids,ry,y]of o.side||[]){head(G,sin(ry+PI/2)*.32,y||3.3,cos(ry+PI/2)*.32,ids,ry);G.bar([0,(y||3.3)+.2,0],[sin(ry+PI/2)*.32,(y||3.3)+.2,cos(ry+PI/2)*.32],.02,m,4)}
  for(const[ids,ry]of o.ped||[]){const q=ry;ped(G,sin(q)*.24,2.65,cos(q)*.24,ids,q)}
  const blade=(n,ry,y,w=.92,h=.2,off=.55)=>{push(0,y,0,ry);G.box(.06,-h/2-.012,-.012,.06+w,h/2+.012,.012,tint(MAT.metal,'#0d5b39'));G.pic(n,.06,-h/2,.06+w,h/2,.0135);push(.06+w/2,0,0,PI);G.pic(n,-w/2,-h/2,w/2,h/2,.0135);pop();pop()};
  for(const[n,ry,y,w,h]of o.blades||[])blade(n,ry,y,w,h);for(const[n,ry,y,w,h]of o.plates||[]){push(0,y,0,ry);G.box(-w/2,-h/2,.1,w/2,h/2,.12,tint(MAT.metal,'#77797a'));G.pic(n,-w/2,-h/2,w/2,h/2,.123);pop()}}
function signPost(plates){const G=K.base,m=tint(MAT.metal,'#7d8078');G.box(-.025,0,-.025,.025,3,.025,m,'y');for(const[n,y,w,h,ry=0]of plates){push(0,y,0,ry);G.pic(n,-w/2,-h/2,w/2,h/2,.03);G.quad([w/2,-h/2,.026],[-w/2,-h/2,.026],[-w/2,h/2,.026],[w/2,h/2,.026],m);pop()}solid(-.06,-.06,.06,.06,0,3,'pole')}
function hydrant(){const G=K.base,b=tint(MAT.paint,'#1f2123',{g:.3}),s=tint(MAT.metal,'#c3c6c6',{g:.5}),n=10;G.lathe(0,0,0,[[.19,0],[.19,.05],[.125,.08],[.12,.5],[.16,.52],[.16,.57],[.13,.58]],n,b);G.lathe(0,.58,0,[[.135,0],[.13,.08],[.09,.16],[.04,.2],[.035,.26],[0.001,.265]],n,s);for(const[q,r,l]of[[0,.075,.1],[PI/2,.055,.09],[-PI/2,.055,.09]]){push(sin(q)*.11,.42,cos(q)*.11,q,PI/2);G.cyl(0,0,0,r,r,l,9,b);G.cyl(0,l,0,r*1.12,r*1.05,.05,9,s,1);K.fine.cyl(0,l+.05,0,.022,.02,.03,5,s,1);pop()}K.over.lay('blob',0,.003,0,.8,.8);solid(-.2,-.2,.2,.2,0,.85,'hydrant');for(const x of[-.75,.75]){K.fine.cyl(x,0,-.1,.045,.045,.85,8,tint(MAT.paint,'#d8d4c6'),1);solid(x-.06,-.16,x+.06,-.04,0,.85,'post')}}
function basket(seed=1){const G=K.base,C=K.cut,n=12,m='#2c4a3a',R=UVR.mesh,mm={l:R.l,s:1,c:hex(m),g:.06,m:0,e:0,i:0,sig:0,ao:1};for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+1)/n*TAU,P=(q,r,y)=>[sin(q)*r,y,cos(q)*r];C.quad(P(a,.27,.06),P(b,.27,.06),P(b,.34,.86),P(a,.34,.86),mm,[R.u0,R.v0,R.u1,lerp(R.v0,R.v1,1)]);}
  for(const[y,r]of[[.05,.27],[.86,.34],[.45,.305]])G.cyl(0,y,0,r+.012,r+.014,.035,n,tint(MAT.metal,m));G.cyl(0,.07,0,.24,.29,.6,n,tint(MAT.matte,'#26272a'),1);const F=K.fine,r=rng(seed);for(let i=0;i<9;i++){const a=r()*6.3,q=r()*.17,x=sin(a)*q,z=cos(a)*q,c=pick(r,['#e9e6da','#c23a2a','#f2f2f0','#b88a55','#3a6ea8','#dcd3b8']);push(x,.67+r()*.05,z,r()*6,(r()-.5)*1.4,(r()-.5)*1.4);r()<.5?F.cyl(0,0,0,.035,.045,.13,8,tint(MAT.matte,c),1):F.box(-.09,0,-.06,.09,.05,.06,tint(MAT.matte,c));pop()}K.over.lay('blob',0,.003,0,1,1);solid(-.33,-.33,.33,.33,0,.9,'basket')}
function mailbox(){const G=K.base,b=tint(MAT.paint,'#1d4a86',{g:.45}),p=[[-.27,.18],[.27,.18],[.27,.92]];for(let i=1;i<9;i++){const a=PI*i/9;p.push([cos(a)*.27,.92+sin(a)*.27])}p.push([-.27,.92]);G.prism(p,-.26,.26,b);for(const[x,z]of[[-.21,-.21],[.21,-.21],[-.21,.21],[.21,.21]])G.box(x-.025,0,z-.025,x+.025,.2,z+.025,b,'yY');G.box(-.2,.99,.2,.2,1.12,.285,tint(b,'#173d70'),'z');K.fine.box(-.16,1.03,.285,.16,1.05,.31,MAT.steel);G.pic('mail',-.24,.6,.24,.75,.272);solid(-.28,-.3,.28,.3,0,1.2,'mailbox');K.over.lay('blob',0,.003,0,.95,.95)}
function newsbox(x,sign,c){push(x,0,0);const G=K.base,m=tint(MAT.paint,c,{g:.35});G.box(-.2,.04,-.18,.2,.42,.16,m,'y');G.box(-.24,.42,-.21,.24,1.12,.2,m,'y');G.box(-.22,1.12,-.21,.22,1.2,.12,m,'y');G.pic(sign,-.215,.5,.215,.65,.21);G.quad([-.18,.68,.209],[.18,.68,.209],[.18,1.06,.209],[-.18,1.06,.209],MAT.dark);G.pic('paper',-.14,.69,.14,1.05,.216,{c:'#c9c9c6'});K.fine.box(-.15,1.075,.2,.15,1.1,.235,MAT.steel);solid(-.25,-.22,.25,.22,0,1.2,'newsbox');pop()}
function newsstand(w=3.4){const G=K.base,F=K.fine,g=tint(MAT.paint,'#1f5a45',{g:.3}),h=2.35,x0=-w/2,x1=w/2,z0=-.62,z1=.5;G.box(x0,0,z0,x1,h,z0+.06,g,'y');G.box(x0,0,z0,x0+.06,h,z1,g,'y');G.box(x1-.06,0,z0,x1,h,z1,g,'y');G.box(x0-.12,h,z0-.08,x1+.12,h+.12,z1+.5,tint(MAT.metal,'#c8ccca'));G.box(x0-.02,h-.38,z1+.0,x1+.02,h,z1+.06,g,'');G.pic('s_news',x0+.05,h-.34,x1-.05,h-.34+(w-.1)/UVR.s_news.r,z1+.064);
  G.box(x0+.06,0,z0+.35,x1-.06,.95,z1-.15,inn(tint(MAT.paint,'#1a4a39'),.4),'y');G.pic('g_mags',x0+.08,.12,lerp(x0,x1,.5)-.02,.92,z1-.142);G.pic('g_mags',lerp(x0,x1,.5)+.02,.12,x1-.08,.92,z1-.142,{a:.1,b:1});G.quad([x0+.08,.95,z1-.15],[x1-.08,.95,z1-.15],[x1-.08,1.12,z0+.5],[x0+.08,1.12,z0+.5],inn(MAT.dark,.4));for(let i=0;i<5;i++){const x=lerp(x0+.3,x1-.3,i/4);push(x,.965,z1-.3,0,-1.2);F.pic('paper',-.15,-.13,.15,.25,.005);F.box(-.15,-.13,-.03,.15,.25,.003,tint(MAT.matte,'#dddacd'),'Z');pop()}
  G.pic('g_candy',x0+.08,1.25,x1-.08,1.85,z0+.07,{i:.6});G.pic('g_mags',x0+.08,1.88,x1-.08,2.3,z0+.07,{i:.5,d:.5});G.box(x0+.3,h-.05,-.2,x1-.3,h-.02,0,glow(tint(MAT.matte,'#fff6e0'),1),'Y');G.quad([x1+.012,.3,z1-.1],[x1+.012,.3,z0+.1],[x1+.012,1.9,z0+.1],[x1+.012,1.9,z1-.1],{...MAT.matte,l:UVR.ad_watch.l,s:1},[UVR.ad_watch.u0,UVR.ad_watch.v0,UVR.ad_watch.u1,UVR.ad_watch.v1]);G.quad([x0-.012,.3,z0+.1],[x0-.012,.3,z1-.1],[x0-.012,1.9,z1-.1],[x0-.012,1.9,z0+.1],{...MAT.matte,l:UVR.ad_play.l,s:1},[UVR.ad_play.u0,UVR.ad_play.v0,UVR.ad_play.u1,UVR.ad_play.v1]);solid(x0,z0,x1,z1,0,h,'newsstand');K.over.lay('blob',0,.003,0,w*1.25,1.9)}
function busShelter(){const G=K.base,m=tint(MAT.steel,'#8d9296'),w=4.2,x0=-w/2,x1=w/2,z0=-.45,h=2.45;for(const x of[x0,-.6,x1-1.25,x1])G.box(x-.035,0,z0-.035,x+.035,h,z0+.035,m,'yY');for(const x of[x0,x1])G.box(x-.035,0,.5,x+.035,h,.57,m,'yY');G.box(x0-.15,h,z0-.12,x1+.15,h+.09,.75,m);G.box(x0,h-.14,.68,x1,h,.74,m);for(const[a,b]of[[x0,-.6],[-.6,x1-1.25]])pane(a+.03,.25,b-.03,h-.12,z0,m,.03,.03);K.glass.quad([x0,.25,z0+.05],[x0,.25,.5],[x0,h-.12,.5],[x0,h-.12,z0+.05],MAT.glass);
  G.box(x1-1.25,.2,z0-.08,x1-.02,h-.1,z0+.08,tint(MAT.metal,'#54585a'));G.pic('ad_play',x1-1.19,.28,x1-.08,h-.18,z0+.085,{i:.62,g:.3});push(x1-.635,0,z0-.085,PI);G.pic('ad_watch',-.555,.28,.555,h-.18,0,{i:.62,g:.3});pop();G.box(x0+.25,.44,z0+.1,x0+2.1,.5,z0+.5,tint(MAT.wood,'#b98f62'));for(const x of[x0+.45,x0+1.9])G.box(x-.03,0,z0+.15,x+.03,.44,z0+.45,m,'yY');solid(x0-.05,z0-.1,x1+.05,z0+.1,0,h+.1,'shelter');solid(x0+.25,z0+.1,x0+2.1,z0+.5,0,.5,'bench');for(const x of[x0,x1])solid(x-.06,.45,x+.06,.6,0,h,'post');K.over.lay('blob',0,.003,0,w*1.1,1.6)}
function bike(c='#b3261e'){const F=K.fine,G=K.base,B=MAT.rubber,m=tint(MAT.paint,c,{g:.6}),R=.33,wh=(x)=>{push(x,R,0,PI/2);const n=16;for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+1)/n*TAU,P=(q,r,z)=>[z,sin(q)*r,cos(q)*r];for(const s of[-1,1]){const V=[P(a,R-.045,s*.014),P(b,R-.045,s*.014),P(b,R,s*.014),P(a,R,s*.014)];s>0?G.quad(V[1],V[0],V[3],V[2],B):G.quad(V[0],V[1],V[2],V[3],B)}G.quad(P(a,R,-.014),P(b,R,-.014),P(b,R,.014),P(a,R,.014),B)}for(let i=0;i<8;i++){const a=i/8*PI;F.bar([0,sin(a)*-.29,cos(a)*-.29],[0,sin(a)*.29,cos(a)*.29],.0025,MAT.chrome,3)}F.cyl(0,0,0,.03,.03,.001,6,MAT.steel);pop()};wh(-.52);wh(.52);
  const a=[-.52,R,0],s=[-.2,.82,0],b=[-.08,.28,0],h=[.36,.84,0],f=[.52,R,0];G.bar(a,b,.012,m,5);G.bar(a,s,.012,m,5);G.bar(b,s,.016,m,5);G.bar(b,h,.018,m,5);G.bar([-.18,.76,0],h,.016,m,5);G.bar(h,f,.014,m,5);G.bar(h,[.32,.98,0],.014,MAT.steel,5);G.tube([[.4,.98,.28],[.3,1,.22],[.3,.98,0],[.3,1,-.22],[.4,.98,-.28]],.013,5,MAT.dark);G.box(-.34,.9,-.07,-.08,.95,.07,MAT.rubber);G.bar(s,[-.22,.91,0],.014,MAT.steel,5);F.cyl(-.08,.28,.03,.09,.09,.01,12,MAT.steel,3);F.box(-.16,.12,.06,-.04,.14,.14,MAT.dark);F.box(-.12,.42,-.14,0,.44,-.06,MAT.dark);G.tube([[.1,.45,.05],[.18,.5,.12],[.2,.62,.02],[.1,.66,-.1],[.03,.52,-.04],[.1,.45,.05]],.02,5,tint(MAT.paint,'#2b2d6a'))}
function rackLine(n,cs){const G=K.base,m=tint(MAT.steel,'#8c9092');for(let i=0;i<n;i++){push((i-(n-1)/2)*1.95,0,0);G.tube([[-.4,0,0],[-.4,.7,0],[-.28,.86,0],[0,.9,0],[.28,.86,0],[.4,.7,0],[.4,0,0]],.028,6,m);if(cs[i]){push(0,0,-.12,0,-.05);bike(cs[i]);pop()}pop()}solid(-n*.975+.1,-.4,n*.975-.1,.22,0,1.05,'bikes')}
function rack(n,cs){const G=K.base,m=tint(MAT.steel,'#8c9092');for(let i=0;i<n;i++){push((i-(n-1)/2)*.95,0,0,PI/2);G.tube([[-.4,0,0],[-.4,.7,0],[-.28,.86,0],[0,.9,0],[.28,.86,0],[.4,.7,0],[.4,0,0]],.028,6,m);if(cs[i]){push(0,0,.12,0,.05);bike(cs[i]);pop()}pop()}solid(-(n)*.475,-.85,n*.475,.85,0,1.05,'bikes')}
function treePit(o={}){const G=K.base,w=.58,d=.75,ir=MAT.iron;G.quad([-w,.006,d],[w,.006,d],[w,.006,-d],[-w,.006,-d],MAT.soil);for(const[a,b,c,e]of[[-w,-d,-w,d],[w,-d,w,d],[-w,-d,w,-d],[-w,d,w,d]]){for(const y of[.18,.42])G.bar([a,y,b],[c,y,e],.014,ir,4);const n=round(hypot(c-a,e-b)/.3);for(let i=0;i<=n;i++){const x=lerp(a,c,i/n),z=lerp(b,e,i/n);(i%2?K.fine:G).box(x-.012,0,z-.012,x+.012,i%2?.42:.48,z+.012,ir,'y')}}solid(-w,-d,w,d,0,.48,'treeguard')}
function leafQuad(C,cx,cy,cz,s,n,up,name,c,ctr){const R=UVR[name],m={l:R.l,s:1,c:hex(c),g:0,m:0,e:0,i:0,sig:0,ao:1};let a=[up[1]*n[2]-up[2]*n[1],up[2]*n[0]-up[0]*n[2],up[0]*n[1]-up[1]*n[0]],l=hypot(...a)||1;a=a.map(v=>v/l*s/2);const b=[n[1]*a[2]-n[2]*a[1],n[2]*a[0]-n[0]*a[2],n[0]*a[1]-n[1]*a[0]];const k=C.n,uv=[[R.u0,R.v1],[R.u1,R.v1],[R.u1,R.v0],[R.u0,R.v0]];[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([p,q],i)=>{const x=cx+a[0]*p+b[0]*q,y=cy+a[1]*p+b[1]*q,z=cz+a[2]*p+b[2]*q,N=[x-ctr[0],(y-ctr[1])*1.1+.5,z-ctr[2]],h=(y-ctr[1])/2.6;C.v(x,y,z,...N,...uv[i],m,clamp(.72+h*.3,.45,1))});C.ix.push(k,k+1,k+2,k,k+2,k+3)}
function tree(seed,h=7.4,fall=.4){const r=rng(seed),G=K.base,C=K.cut,b=MAT.bark,th=2.5+r()*.5,lean=[(r()-.5)*.3,(r()-.5)*.3];G.tube([[0,-.02,0],[.01,.3,0],[lean[0]*.4,th*.6,lean[1]*.4],[lean[0],th,lean[1]]],[.19,.135,.115,.1],8,b);const ctr=[lean[0],th+(h-th)*.52,lean[1]],nb=7,tips=[];
  for(let i=0;i<nb;i++){const a=i/nb*TAU+r(),R=i===0?.35:1.15+r()*.7,y=i===0?h-.8:th+1+r()*(h-th-2),m=[lean[0]+cos(a)*R*.42,th+(y-th)*.5,lean[1]+sin(a)*R*.42],e=[lean[0]+cos(a)*R,y,lean[1]+sin(a)*R];G.tube([[lean[0],th-.25,lean[1]],m,e],[.075,.05,.018],5,b);tips.push(e,m);const a2=a+(r()-.5)*1.6,e2=[m[0]+cos(a2)*.8,m[1]+.7+r()*.6,m[2]+sin(a2)*.8];K.fine.tube([m,e2],[.035,.012],4,b);tips.push(e2)}
  const n=44;for(let i=0;i<n;i++){let p;if(i<tips.length)p=tips[i];else{const a=r()*TAU,u=r()*2-1,q=sqrt(1-u*u),R=.72+r()*.28;p=[ctr[0]+cos(a)*q*1.95*R,ctr[1]+u*(h-th)*.5*R,ctr[2]+sin(a)*q*1.95*R]}const a=r()*TAU,t=(r()-.5)*1.3,nn=[cos(a)*cos(t),sin(t),sin(a)*cos(t)];leafQuad(C,p[0],p[1]+.1,p[2],1.35+r()*.65,nn,[-nn[1]*cos(a),cos(t),-nn[1]*sin(a)].map((v,j)=>v+(r()-.5)*.6),r()<fall?'leafB':'leafA',pick(r,['#ffffff','#f1f3dd','#e2e6c6','#fff1d0']),ctr)}
  solid(-.17,-.17,.17,.17,0,th+1,'tree')}
function steamStack(){const G=K.base,o=tint(MAT.paint,'#e8621a',{g:.25}),w=tint(MAT.paint,'#efeee9',{g:.25}),R=.27;G.cyl(0,0,0,.44,.44,.06,16,tint(MAT.metal,'#4b4946'),1);G.cyl(0,.06,0,.36,R,.22,16,o);for(let i=0;i<6;i++)G.cyl(0,.28+i*.36,0,R,R,.36,16,i&1?o:w);G.cyl(0,2.42,0,R+.02,R+.02,.05,16,o);G.cyl(0,2.43,0,R-.02,R-.04,.001,16,MAT.dark,1);for(const a of[0,2.1,4.2])K.fine.bar([sin(a)*.27,1.5,cos(a)*.27],[sin(a)*.95,.02,cos(a)*.95],.008,MAT.iron,4);solid(-.45,-.45,.45,.45,0,2.5,'steam pipe');K.over.lay('blob',0,.004,0,1.5,1.5);const p=wp(0,2.42,0);STEAM.push({x:p[0],y:p[1],z:p[2],n:26,s:1.5,h:4.6,v:.17,a:.62,r:.12})}
function cone(){const G=K.base,o=tint(MAT.paint,'#ee5a16');G.box(-.18,0,-.18,.18,.035,.18,tint(MAT.rubber,'#2a2a2a'),'y');G.cyl(0,.035,0,.135,.085,.28,10,o);G.cyl(0,.315,0,.085,.055,.17,10,tint(MAT.paint,'#f2f1ec'));G.cyl(0,.485,0,.055,.025,.17,10,o,1);solid(-.16,-.16,.16,.16,0,.65,'cone')}
function planter(w,d,h,seed,m=MAT.granite){const G=K.base,r=rng(seed);G.box(-w/2,0,-d/2,w/2,h,d/2,m,'yY');G.quad([-w/2,h,d/2],[w/2,h,d/2],[w/2,h,-d/2],[-w/2,h,-d/2],m);G.quad([-w/2+.1,h+.004,d/2-.1],[w/2-.1,h+.004,d/2-.1],[w/2-.1,h+.004,-d/2+.1],[-w/2+.1,h+.004,-d/2+.1],MAT.soil);const n=round(w*d*7);for(let i=0;i<n;i++){const x=(r()-.5)*(w-.4),z=(r()-.5)*(d-.4),a=r()*PI,s=.5+r()*.25,nm=pick(r,['fl1','fl2','fl3','fl4']);for(const q of[a,a+PI/2]){push(x,h-.04,z,q);cutPic(nm,-s*.4,0,s*.4,s,0);pop()}}solid(-w/2,-d/2,w/2,d/2,0,h,'planter')}
function cutPic(n,x0,y0,x1,y1,z,c='#fff'){const r=UVR[n],m={l:r.l,s:1,c:hex(c),g:0,m:0,e:0,i:0,sig:0,ao:1};K.cut.quad([x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z],m,[r.u0,r.v0,r.u1,r.v1])}
// see-through wire fence made of small repeats so the diamonds keep their real size
function chainLink(x0,x1,y0,y1,s=.24){const R=UVR.mesh,r={l:R.l,u0:lerp(R.u0,R.u1,.125),u1:lerp(R.u0,R.u1,.875),v0:lerp(R.v0,R.v1,.125),v1:lerp(R.v0,R.v1,.875)},m={l:r.l,s:1,c:hex('#a4aaad'),g:0,m:0,e:0,i:0,sig:0,ao:1},nx=max(1,round((x1-x0)/s)),ny=max(1,round((y1-y0)/s));for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const a=lerp(x0,x1,i/nx),b=lerp(x0,x1,(i+1)/nx),c=lerp(y0,y1,j/ny),d=lerp(y0,y1,(j+1)/ny),u=[r.u0,r.v0,r.u1,r.v1];K.over.quad([a,c,.01],[b,c,.01],[b,d,.01],[a,d,.01],m,u);K.over.quad([b,c,-.01],[a,c,-.01],[a,d,-.01],[b,d,-.01],m,u)}}
function bench(w=1.8){const G=K.base,m=tint(MAT.wood,'#a9825a');for(let i=0;i<4;i++)G.box(-w/2,.43,-.22+i*.12,w/2,.47,-.12+i*.12,m,'');for(const x of[-w/2+.2,w/2-.2])G.box(x-.05,0,-.2,x+.05,.43,.22,MAT.granite,'yY');solid(-w/2,-.24,w/2,.26,0,.47,'bench')}
function subway(){const S=STAIR,cx=(S.x0+S.x1)/2;chunkAt(cx,S.z0+2);const G=K.base,F=K.fine,g=tint(MAT.paint,'#1c5a3e',{g:.4}),til=m=>inn(tint(MAT.tiles,'#e9e7dc'),m);const d=(S.z1-S.z0)/S.n;
  for(let i=0;i<S.n;i++){const y=-S.r*(i+1),z=S.z0+i*d,li=clamp(.75-i*.02,.3,.7),c=tint(MAT.concrete,i%1?'#fff':'#cfcac0');const ao=clamp(1-i*.028,.35,1);G.quad([S.x0,y,z+d],[S.x1,y,z+d],[S.x1,y,z],[S.x0,y,z],i<4?c:inn(c,li*.55),0,[ao,ao,ao,ao]);G.quad([S.x0,y,z],[S.x1,y,z],[S.x1,y+S.r,z],[S.x0,y+S.r,z],i<4?c:inn(c,li*.4));G.box(S.x0,y-.001,z,S.x1,y+.004,z+.05,inn(tint(MAT.paint,'#d9b02a'),li*.6),'yxXz')}
  const b=S.bot,z2=S.zg+.7;for(const[x,s]of[[S.x0,1],[S.x1,-1]]){const q=(z0,z1,y0,y1,m)=>s>0?G.quad([x,y0,z1],[x,y0,z0],[x,y1,z0],[x,y1,z1],m):G.quad([x,y0,z0],[x,y0,z1],[x,y1,z1],[x,y1,z0],m);for(let i=0;i<6;i++){const a=lerp(S.z0,S.z1,i/6),c=lerp(S.z0,S.z1,(i+1)/6);q(a,c,b,-.0,til(clamp(.62-i*.03,.3,.7)))}q(S.z1,z2,b,-.95,til(.42));F.tube([[x+s*.07,.72,S.z0+.1],[x+s*.07,.8-S.r,S.z0+.35],[x+s*.07,b+.95,S.z1]],.02,6,inn(MAT.steel,.5))}
  G.quad([S.x0,b,z2],[S.x1,b,z2],[S.x1,b,S.z1],[S.x0,b,S.z1],inn(tint(MAT.concrete,'#b9b4aa'),.4));G.quad([S.x1,-.95,S.z1],[S.x0,-.95,S.z1],[S.x0,0,S.z1],[S.x1,0,S.z1],til(.4));G.quad([S.x0,-.95,S.z1],[S.x1,-.95,S.z1],[S.x1,-.95,z2],[S.x0,-.95,z2],til(.35));G.quad([S.x1,b,z2],[S.x0,b,z2],[S.x0,-.95,z2],[S.x1,-.95,z2],inn(MAT.dark,.3));
  // closed gate with a notice, and a tube light above
  push(cx,b,S.zg,PI);G.pic('grille',-.8,0,.8,2.6,.02,{i:.55,g:.3});G.pic('subgate',-.55,1.15,.55,1.52,.03,{i:.85});G.box(-.5,2.55,.55,.5,2.62,.65,glow(tint(MAT.matte,'#eaf6ff'),1),'');pop();solid(S.x0,S.zg-.1,S.x1,S.zg+.1,b,-.95,'gate');
  // railing on three sides
  const post=(x,z,h=1.15)=>{G.box(x-.045,0,z-.045,x+.045,h,z+.045,g,'y');G.ball(x,h+.05,z,.055,8,g)};const rail=(x0,z0,x1,z1)=>{const l=hypot(x1-x0,z1-z0),n=max(1,round(l/1.6));for(let i=0;i<=n;i++)post(lerp(x0,x1,i/n),lerp(z0,z1,i/n));for(const y of[.12,.98])G.bar([x0,y,z0],[x1,y,z1],.022,g,6);const k=round(l/.13);for(let i=1;i<k;i++){const x=lerp(x0,x1,i/k),z=lerp(z0,z1,i/k);G.box(x-.009,.12,z-.009,x+.009,.98,z+.009,g,'yY')}G.box(min(x0,x1)-.09,-.02,min(z0,z1)-.09,max(x0,x1)+.09,.1,max(z0,z1)+.09,MAT.granite,'y')};
  const e=.1;rail(S.x0-e,S.z0,S.x0-e,S.z1+e);rail(S.x1+e,S.z0,S.x1+e,S.z1+e);rail(S.x0-e,S.z1+e,S.x1+e,S.z1+e);solid(S.x0-.2,S.z0-.05,S.x0-.01,S.z1+.2,-3.7,1.2,'railing');solid(S.x1+.01,S.z0-.05,S.x1+.2,S.z1+.2,-3.7,1.2,'railing');solid(S.x0-.2,S.z1+.02,S.x1+.2,S.z1+.2,-.9,1.2,'railing');
  // lamps and name boards
  for(const x of[S.x0-e,S.x1+e]){G.cyl(x,0,S.z0-.02,.085,.06,.5,8,g);G.cyl(x,.5,S.z0-.02,.05,.045,2.25,8,g);G.cyl(x,2.75,S.z0-.02,.1,.12,.07,10,g,3);G.ball(x,3.02,S.z0-.02,.215,16,{...tint(MAT.paint,'#1f8a58',{g:.5}),e:.35});streetLight(x,3.02,S.z0-.02,9,'#7affb0',9,{halo:1.1});push(x,3.03,S.z0-.02);G.lathe(0,0,0,[[.222,0],[.2,.09],[.15,.16],[.08,.205],[.001,.222]],16,glow(tint(MAT.paint,'#f6f6ee',{g:.4}),.28));pop()}
  const nb2=(x0,x1,y,z,ry,xx)=>{push(xx??cx,0,z,ry);const w=x1-x0,h=w/UVR.sub.r;G.box(-w/2-.03,y-.03,-.03,w/2+.03,y+h+.03,.03,MAT.dark);G.pic('sub',-w/2,y,w/2,y+h,.033);push(0,0,0,PI);G.pic('sub',-w/2,y,w/2,y+h,.033);pop();pop()};nb2(-.9,.9,2.3,S.z0-.02,PI);nb2(-1.3,1.3,1.22,43.4,PI/2,S.x1+e);nb2(-1.3,1.3,1.22,43.4,-PI/2,S.x0-e)}
