// ================================================================ Halden Falls: four falls stacked on one another, in the middle of the circle
// Angles start in the south (+z) and run towards the east, like everything else here. Levels: water of each basin and the radius of its lip
const FL={rim:19.5,rimI:18.35,pool:.36,lip:13.62,chan:3.78,gal0:10.55,gal1:13.3,ter:3.4,terR:8.12,L2:{r:7,y:9.1},L3:{r:4.9,y:15.2},L4:{r:3.95,y:20.6},sph:{y:28.0,R:3.3},
  st:{a0:62,a1:99.4,n:20,land:10.5,r:9.12}}; // stairs in the terrace ring: start and end angle, steps, landing, inner radius
const DEG=PI/180,angA=(dx,dz)=>abs(Math.atan2(dx,dz))/DEG;
function fallsHeight(dx,dz,r){if(r>=FL.rim)return isleRamp(dx,dz,r);if(abs(dx)<1.62&&r>FL.gal1-.3)return 0;if(r>FL.gal1)return r>FL.rimI-.1?.5:-.45;if(r>FL.gal0)return 0;if(r<FL.terR-.1)return 3.95;const s=FL.st,A=angA(dx,dz);if(r>s.r-.02&&A>s.a0-s.land&&A<s.a1)return A<s.a0?0:FL.ter/s.n*(1+min(s.n-1,floor((A-s.a0)/(s.a1-s.a0)*s.n)));return FL.ter}
const PT=(a,r,y)=>[sin(a)*r,y,cos(a)*r];
const sharp=p=>{const o=[p[0]];for(let i=1;i<p.length-1;i++)o.push(p[i],p[i]);o.push(p[p.length-1]);return o};
// surface of revolution with the texture in real metres; hard edges unless told otherwise
function turn(G,p,n,m,a0=0,a1=TAU,o={}){if(o.hard!==0)p=sharp(p);const R=o.R||max(...p.map(q=>q[0])),s=m.s,b=G.n,k=p.length;let t=0;for(let j=0;j<k;j++){const q=p[max(0,j-1)],r=p[min(k-1,j+1)],dr=r[0]-q[0],dy=r[1]-q[1],l=hypot(dr,dy)||1;if(j)t+=hypot(p[j][0]-p[j-1][0],p[j][1]-p[j-1][1]);for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;G.v(sin(a)*p[j][0],p[j][1],cos(a)*p[j][0],sin(a)*dy/l,-dr/l,cos(a)*dy/l,a*R*s,-t*s,m)}}
  for(let j=0;j<k-1;j++){if(o.hard!==0&&p[j]===p[j+1])continue;for(let i=0;i<n;i++){const a=b+j*(n+1)+i,c=a+n+1;G.ix.push(a,a+1,c+1,a,c+1,c)}}}
// flat ring seen from above
const ringTop=(G,r0,r1,y,m,n,a0=0,a1=TAU)=>{const b=G.n,s=m.s;for(let i=0;i<=n;i++){const a=lerp(a0,a1,i/n);for(const r of[r0,r1])G.v(sin(a)*r,y,cos(a)*r,0,1,0,a*(r0+r1)*.5*s,r*s,m)}for(let i=0;i<n;i++){const k=b+i*2;G.ix.push(k,k+1,k+3,k,k+3,k+2)}};
const ringUnder=(G,r0,r1,y,m,n,a0=0,a1=TAU,ao=1)=>{const b=G.n,s=m.s;for(let i=0;i<=n;i++){const a=lerp(a0,a1,i/n);for(const r of[r0,r1])G.v(sin(a)*r,y,cos(a)*r,0,-1,0,a*(r0+r1)*.5*s,r*s,m,ao)}for(let i=0;i<n;i++){const k=b+i*2;G.ix.push(k,k+3,k+1,k,k+2,k+3)}};
// picture bent round the middle axis, facing out (dir 1) or in (-1), and picture lying on a ring
function bentPic(G,name,r,y0,y1,a0,a1,o={}){const R=UVR[name],n=o.n||max(2,round(abs(a1-a0)*r/.5)),m={l:R.l,s:1,c:o.c?hex(o.c):[1,1,1],g:o.g||0,m:0,e:o.e||0,i:o.i||0,sig:0,ao:1},d=o.dir||1;for(let i=0;i<n;i++){const a=lerp(a0,a1,i/n),b=lerp(a0,a1,(i+1)/n),u=lerp(R.u0,R.u1,i/n),v=lerp(R.u0,R.u1,(i+1)/n);d>0?G.quad(PT(a,r,y0),PT(b,r,y0),PT(b,r,y1),PT(a,r,y1),m,[u,R.v0,v,R.v1]):G.quad(PT(b,r,y0),PT(a,r,y0),PT(a,r,y1),PT(b,r,y1),m,[lerp(R.u0,R.u1,1-(i+1)/n),R.v0,lerp(R.u0,R.u1,1-i/n),R.v1])}}
function flatArc(G,name,r0,r1,y,a0,a1,o={}){const R=UVR[name],n=max(2,round(abs(a1-a0)*r1/.5)),m={l:R.l,s:1,c:[1,1,1],g:o.g||0,m:0,e:0,i:0,sig:0,ao:1};for(let i=0;i<n;i++){const a=lerp(a0,a1,i/n),b=lerp(a0,a1,(i+1)/n);G.quad(PT(a,r1,y),PT(b,r1,y),PT(b,r0,y),PT(a,r0,y),m,[lerp(R.u0,R.u1,i/n),R.v0,lerp(R.u0,R.u1,(i+1)/n),R.v1])}}
// boxes for any flat shape: rows of squares joined into runs. test(x, z) in local coordinates
function gridSolid(test,x0,z0,x1,z1,st,y0,y1,kind){for(let z=z0;z<z1-1e-6;z+=st){let s=null;for(let x=x0;x<=x1+st;x+=st){const on=x<x1&&test(x+st/2,z+st/2);if(on&&s===null)s=x;if(!on&&s!==null){solid(s,z,x,z+st,y0,y1,kind);s=null}}}}
// one falling sheet: starts at radius r, height y, lands at y1; the path bends outwards as real water does
function veil(r,y,y1,a0,a1,o={}){const G=K.wat,m=wat(o.kind||1,o.g??.8,o.m??.3,o.c),v=o.v??.55,H=y-y1,n=max(2,round((a1-a0)*r/(o.dx||.55))),k=o.k||8,b=G.n,sd=o.seed||0;for(let j=0;j<=k;j++){const u=j/k,d=H*u*u*.55+H*u*.45,t=sqrt(2*d/9.8);for(let i=0;i<=n;i++){const a=lerp(a0,a1,i/n),q=r+v*t*(1+.18*sin(a*23+sd)+.1*sin(a*57+sd*2)),e=o.edge&&(i===0||i===n)?.0:0;G.v(sin(a)*q,y-d,cos(a)*q,sin(a),.12,cos(a),a*r+sd*3.7,d,m,clamp((o.foam??.25)+u*(o.fg??.35)))}}
  for(let j=0;j<k;j++)for(let i=0;i<n;i++){const q=b+j*(n+1)+i,c=q+n+1;G.ix.push(q,c,c+1,q,c+1,q+1)}}
// water surface as a ring; foam(r) tells how white it is
function basin(r0,r1,y,o={}){const G=K.pool,m=wat(o.kind||0,o.g??.4,o.m??.25,o.c||'#7fd0d6'),n=o.n||64,k=o.k||8,b=G.n,a0=o.a0||0,a1=o.a1??TAU;for(let j=0;j<=k;j++){const r=lerp(r0,r1,j/k);for(let i=0;i<=n;i++){const a=lerp(a0,a1,i/n);G.v(sin(a)*r,y,cos(a)*r,0,1,0,0,0,m,clamp(o.foam?o.foam(r,a):.1))}}for(let j=0;j<k;j++)for(let i=0;i<n;i++){const q=b+j*(n+1)+i,c=q+n+1;G.ix.push(q,c,c+1,q,c+1,q+1)}}
// rough rock wall round the axis
function cliff(r,y0,y1,a0,a1,o={}){const G=K.base,m=o.mt||tint(MAT.rock,o.c||'#7c7f7d',{g:.7}),nx=max(3,round((a1-a0)*r/(o.d||.55))),ny=max(2,round((y1-y0)/(o.d||.55))),amp=o.amp??.32,P=[];for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const h=hash(i+(o.seed||0)*31,floor(j*.62),7),h2=hash(i>>1,j,11+(o.seed||0)),led=(j%3===0?.55:0),e=i===0||i===nx?0:1,q=r-amp*(1-h*.75-h2*.35)-led*amp*.4*e,a=lerp(a0,a1,(i+(e?(h2-.5)*.6:0))/nx);P.push([sin(a)*q,lerp(y0,y1,j/ny)+(j&&j<ny?(h-.5)*.3:0),cos(a)*q])}
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i;G.quad(P[a],P[a+1],P[a+nx+2],P[a+nx+1],m)}}
function boulder(x,y,z,s,seed,o={}){const G=o.G||K.base,r=rng(seed*7+3),n=9,k=5,P=[],sx=s*(.8+r()*.5),sy=s*(.55+r()*.35),sz=s*(.8+r()*.5),m=tint(MAT.rock,o.c||'#878a86',{g:.6});for(let j=0;j<=k;j++){const v=-PI/2+PI*j/k;for(let i=0;i<n;i++){const a=i/n*TAU,q=.82+r()*.36;P.push([x+cos(v)*sin(a)*sx*q,y+sin(v)*sy*(j===0||j===k?1:q),z+cos(v)*cos(a)*sz*q])}}for(let j=1;j<k;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n;if(j===k-1){const t=[x,y+sy,z];G.quad(P[a],P[b],t,t,o.moss?MAT.moss:m)}else G.quad(P[a],P[b],P[b+n],P[a+n],o.moss&&j>=k-2?MAT.moss:m)}}
const jet=(p0,p1,h,r=.045,n=9,g=.7)=>{const G=K.wat,m=wat(3,g,.6),P=[],R=[];for(let i=0;i<=n;i++){const u=i/n;P.push([lerp(p0[0],p1[0],u),lerp(p0[1],p1[1],u)+4*h*u*(1-u),lerp(p0[2],p1[2],u)]);R.push(r*(.8+u*1.7))}const k=G.n;G.tube(P,R,5,m);for(let i=k;i<G.n;i++){G.C[i*4+3]=150}};

// ---- the birds that carry the globe. 1 unit = 1 m, standing at the origin, looking along +z
function heron(G,m,dark){const T=(p,r,n=8)=>G.tube(p,r,n,m);
  for(const s of[-1,1]){T([[s*.16,1.42,-.05],[s*.17,.86,.10],[s*.16,.06,-.02]],[.075,.05,.045],7);G.ball(s*.17,.86,.10,.075,8,m);for(const a of[-.55,0,.55])T([[s*.16,.05,-.02],[s*.16+sin(a)*.3,.03,-.02+cos(a)*.3]],[.04,.015],5);T([[s*.16,.05,-.02],[s*.16,.03,-.2]],[.035,.012],5)}
  // body, breast, tail
  T([[0,1.30,-.98],[0,1.44,-.7],[0,1.62,-.32],[0,1.80,.06],[0,1.98,.32],[0,2.18,.42]],[.02,.13,.29,.33,.22,.12],14);for(let i=-2;i<=2;i++)blade(G,[i*.05,1.44,-.62],[i*.13,1.18,-1.28+abs(i)*.08],.16,.05,[0,1,-.3],m);
  // neck in an S, head, eye, crest and dagger bill lifted to the sky
  T([[0,2.10,.40],[0,2.32,.52],[0,2.56,.44],[0,2.76,.24],[0,2.98,.18],[0,3.18,.30]],[.13,.095,.08,.075,.075,.085],10);G.ball(0,3.24,.36,.115,10,m,1);T([[0,3.25,.42],[0,3.46,.74],[0,3.62,1.0]],[.07,.038,.006],7);for(const s of[-1,1])G.ball(s*.085,3.28,.42,.026,6,dark);T([[0,3.32,.28],[0,3.38,.02],[0,3.30,-.26]],[.035,.022,.004],5);
  for(let i=0;i<7;i++){const a=(i-3)*.09;T([[a*1.3,2.02,.40],[a*1.6,1.80-abs(a)*.3,.50],[a*1.5,1.52,.42]],[.02,.016,.003],4)}
  // wings lifted high: three rows of feathers from shoulder, elbow and wrist
  for(const s of[-1,1]){const S=[s*.24,1.95,.10],E=[s*.78,2.62,-.10],W=[s*1.02,3.42,.02];T([S,[s*.52,2.36,-.02],E,[s*.96,3.0,-.08],W],[.13,.11,.09,.07,.03],8);const at=u=>u<.5?S.map((v,k)=>lerp(v,E[k],u*2)):E.map((v,k)=>lerp(v,W[k],u*2-1));
    for(let i=0;i<13;i++){const u=i/12,p=at(u),L=lerp(.75,1.62,sstep(0,1,u)),a=lerp(-1.25,1.32,u),q=[p[0]+s*cos(a)*L*lerp(.35,.55,u),p[1]+sin(a)*L*lerp(.75,1,u),p[2]-L*lerp(.42,.12,u)];blade(G,p,q,.17,.07,[s*.2,.1,1],m)}for(let i=0;i<10;i++){const u=i/9,p=at(u),L=lerp(.42,.78,u),a=lerp(-1.1,1.2,u),q=[p[0]+s*cos(a)*L*.5,p[1]+sin(a)*L*.95,p[2]-L*.2+.05];blade(G,[p[0],p[1],p[2]+.05],q,.15,.08,[s*.2,.1,1],m)}}}
// feather or leaf: a slim diamond with a raised spine
function blade(G,a,b,w0,w1,n,m){const d=b.map((v,i)=>v-a[i]),l=hypot(...d)||1,u=d.map(v=>v/l);let s=[u[1]*n[2]-u[2]*n[1],u[2]*n[0]-u[0]*n[2],u[0]*n[1]-u[1]*n[0]];const sl=hypot(...s)||1;s=s.map(v=>v/sl);const N=[s[1]*u[2]-s[2]*u[1],s[2]*u[0]-s[0]*u[2],s[0]*u[1]-s[1]*u[0]],P=(t,k,h)=>a.map((v,i)=>v+d[i]*t+s[i]*k+N[i]*h),h=min(w0,.05)*.45;const A=[P(0,-w0/2,0),P(0,0,h),P(0,w0/2,0)],B=[P(.72,-lerp(w0,w1,.5)/2,0),P(.72,0,h),P(.72,lerp(w0,w1,.5)/2,0)],T=P(1,0,0);
  for(let i=0;i<2;i++){G.quad(A[i],A[i+1],B[i+1],B[i],m);G.quad(A[i+1],A[i],B[i],B[i+1],m);G.quad(B[i],B[i+1],T,T,m);G.quad(B[i+1],B[i],T,T,m)}}
// flat hoop, axis Y, with raised edges
function hoop(G,R,w,t,n,m,o={}){turn(G,[[R-t,-w/2],[R,-w/2],[R,w/2],[R-t,w/2]],n,m);{const q=G.n;turn(G,[[R-t,w/2],[R-t,-w/2]],n,m)}if(o.ticks)for(let i=0;i<o.ticks;i++){const a=i/o.ticks*TAU,b=i%(o.big||5)===0;push(sin(a)*R,0,cos(a)*R,a);G.box(-.012,b?-w*.42:-w*.16,-.002,.012,b?w*.42:w*.16,.012,o.tm||MAT.dark,'z');pop()}}

// ---------------------------------------------------------------- the whole monument
function halden(){push(FALLS.x,0,FALLS.z);const c=chunkAt(FALLS.x,FALLS.z);c.tall=1;c.ext=21;K=c;const G=K.base,F=K.fine,lime=tint(MAT.lime,'#f4ead6'),limeD=tint(MAT.lime,'#d8cbb2'),gr=tint(MAT.lime,'#cfc9bd',{g:.3}),dk=tint(MAT.granite,'#5b5f66',{g:.6}),au=MAT.gold,br=tint(MAT.bronze,'#a8814e'),wetrock='#6d716f',N=96;
  const S=[-1,1],arc=(r,w)=>w/r;
  // ---- main basin: bed, seat-high rim with carved edge
  turn(G,[[19.52,0],[19.52,.10],[19.44,.12],[19.44,.36],[19.54,.40],[19.54,.47],[19.48,.5],[18.42,.5],[18.36,.46],[18.36,-.7]],N,gr);
  for(const[t,a]of[['f_motto1',PI/2],['f_motto2',-PI/2],['f_motto1',PI*.99],['f_motto2',0]])if(abs(sin(a))>.5){flatArc(K.over,t,18.62,19.26,.504,a-.42,a+.42)}
  ringTop(G,13.2,18.4,-.7,dk,48);
  const sp=(r,a)=>{let f=.08+.95*exp(-((r-14.25)**2)*1.1)+.35*exp(-abs(r-15.4)*1.2);for(let q=0;q<24;q++){const d=abs(((a-(q+.5)/24*TAU+PI*3)%TAU)-PI)*r;if(d<.6)f+=.55*exp(-((r-15.55)**2)*5-d*d*7)}return f};
  // surface in two halves so the walkways stay dry
  const cw=r=>Math.asin(1.62/r);for(const s of[0,1]){const M=wat(0,.42,.24,'#79ccd4'),W=K.pool,b=W.n,n=84,k=12;for(let j=0;j<=k;j++){const r=lerp(13.35,18.4,j/k),A=cw(r);for(let i=0;i<=n;i++){const a=lerp(A,PI-A,i/n)+s*PI;W.v(sin(a)*r,FL.pool,cos(a)*r,0,1,0,0,0,M,clamp(sp(r,a)))}}for(let j=0;j<k;j++)for(let i=0;i<n;i++){const q=b+j*(n+1)+i,e=q+n+1;W.ix.push(q,e,e+1,q,e+1,q+1)}}
  // coins under water near the seat
  for(let i=0;i<16;i++){const a=(i+.5)/16*TAU;if(abs(sin(a))<.14)continue;const p=PT(a,17.5,0);K.over.lay('f_coins',p[0],FL.pool-.34,p[2],1.5,1.5,i)}
  // walkways through the water, south and north
  for(const s of S){const z0=s*13.2,z1=s*19.6,a=min(z0,z1),b=max(z0,z1);G.quad([-1.62,.001,b],[1.62,.001,b],[1.62,.001,a],[-1.62,.001,a],tint(MAT.paver,'#efe6d2'));for(let i=0;i<5;i++){const z=lerp(z0,z1,(i+.5)/5);G.box(-1.62,.002,z-.06,1.62,.006,z+.06,br,'y')}
    for(const x of S){const X0=x*1.62,X1=x*1.9;G.box(min(X0,X1),-.7,min(s*13.3,s*18.6),max(X0,X1),.5,max(s*13.3,s*18.6),gr);G.box(min(X0,X1)-.03,.5,min(s*13.3,s*19.5),max(X0,X1)+.03,.56,max(s*13.3,s*19.5),lime);solid(min(X0,X1),min(s*13.3,s*19.5),max(X0,X1),max(s*13.3,s*19.5),0,.56,'wall');
      // bronze lanterns at the head of each walkway
      push(x*1.98,.5,s*19.0);G.box(-.26,0,-.26,.26,.5,.26,lime,'y');G.box(-.31,.5,-.31,.31,.58,.31,lime,'');G.cyl(0,.58,0,.12,.07,.35,8,br);G.box(-.17,.93,-.17,.17,1.5,.17,glow(tint(MAT.matte,'#fff0cf'),.75),'y');for(const p of S)for(const q of S)G.box(p*.17-.025,.93,q*.17-.025,p*.17+.025,1.5,q*.17+.025,br,'yY');G.box(-.22,1.5,-.22,.22,1.56,.22,br);G.lathe(0,1.56,0,[[.2,0],[.12,.14],[.04,.2],[.03,.32],[.001,.36]],8,br);pop();solid(x*1.98-.3,s*19-.3,x*1.98+.3,s*19+.3,0,2.5,'lamp')}}
  // ---- the gallery behind the curtain: floor, columns, ceiling, mural
  ringTop(G,FL.gal0-.02,13.34,.0,tint(MAT.paver,'#d9d2c2'),72);for(const r of[11.0,12.75])ringTop(G,r,r+.16,.004,br,72);
  for(const s of S)K.over.lay('f_rose',0,.007,s*11.95,1.9,1.9,s>0?0:PI);
  turn(G,[[13.6,.0],[13.6,.62],[13.3,.62],[13.3,0]],72,gr,cw(13.4),PI-cw(13.4));turn(G,[[13.6,0],[13.6,.62],[13.3,.62],[13.3,0]],72,gr,PI+cw(13.4),TAU-cw(13.4));
  for(const s of[0,1]){const A=cw(13.4),n=40;F.tube(Array.from({length:n+1},(_,i)=>PT(lerp(A,PI-A,i/n)+s*PI,13.42,.98)),.035,6,br);for(let i=0;i<=26;i++){const p=PT(lerp(A,PI-A,i/26)+s*PI,13.42,0);F.box(p[0]-.02,.62,p[2]-.02,p[0]+.02,.96,p[2]+.02,br,'yY')}}
  gridSolid((x,z)=>{const r=hypot(x,z);return r>13.28&&r<13.65&&abs(x)>1.6},-14,-14,14,14,.25,0,1.1,'parapet');
  // floodlights in the pools and on every tier, pointing up at the water and the stone
  for(const[n,r,y,I,R,c]of[[16,15.9,.7,46,17,'#ffc48a'],[12,8.6,9.3,30,13,'#ffd9a8'],[8,5.6,15.4,24,11,'#ffc48a'],[6,4.6,20.8,26,13,'#ffe2b8']])for(let i=0;i<n;i++){const a=(i+.5)/n*TAU;streetLight(sin(a)*r,y,cos(a)*r,I,c,R,{halo:0,n:[-sin(a)*.42,.9,-cos(a)*.42]})}
  for(let i=0;i<28;i++){const a=(i+.5)/28*TAU;push(sin(a)*12.98,0,cos(a)*12.98,a);G.box(-.24,0,-.24,.24,.3,.24,lime,'y');G.cyl(0,.3,0,.2,.175,2.42,12,lime);G.cyl(0,2.72,0,.2,.27,.14,12,au);G.box(-.28,2.86,-.28,.28,3.06,.28,lime,'yY');G.box(-.07,.3,-.33,.07,.36,-.22,glow(tint(MAT.matte,'#ffe2ac'),.9));pop();const p=PT(a,12.98,0);solid(p[0]-.24,p[2]-.24,p[0]+.24,p[2]+.24,0,3,'column')}
  ringUnder(G,FL.gal0,13.5,3.06,inn(tint(MAT.mosaic,'#5fa9b0'),.42),72);for(const r of[11.1,12.4])ringUnder(G,r,r+.22,3.05,inn(tint(MAT.mosaic,'#e8bf62'),.6),72);
  // inner wall: stone base, mosaic river, bronze cap. It opens where the stairs start
  const st=FL.st,A0=(st.a0-st.land)*DEG,A1=st.a0*DEG,open=[[A1,TAU-A1],[-A0,A0]]; // wall runs between the two openings
  for(const[p,q]of open){const n=max(8,round((q-p)*14));turn(G,[[10.62,0],[10.62,.34],[10.56,.38],[10.56,2.72],[10.62,2.76],[10.62,3.06]],n,inn(lime,.34),p,q)}
  const seg=[[A1+.03,PI-.02],[PI+.02,TAU-A1-.03]];for(const[p,q]of seg)bentPic(G,'f_river',10.575,.46,2.66,p,q,{i:.62,g:.25});for(const s of S)bentPic(G,'f_river',10.575,.46,2.66,s>0?.10:-A0+.02,s>0?A0-.02:-.10,{i:.62,g:.25});
  // name plate and plaque inside, facing whoever enters
  for(const s of S){push(0,0,s*10.6,s>0?0:PI);G.box(-.98,.95,-.05,.98,2.25,.05,br);G.pic('f_plaque',-.93,.99,.93,2.2,.056,{i:.7,g:.35});pop()}
  for(let i=0;i<14;i++){const a=(i+.5)/14*TAU;if(abs(angA(sin(a),cos(a))-57)<9||abs(sin(a))<.2)continue;push(sin(a)*11.05,0,cos(a)*11.05,a);G.box(-.8,.40,-.26,.8,.47,.24,inn(tint(MAT.wood,'#e6b98a'),.5));for(const x of S)G.box(x*.6-.06,0,-.2,x*.6+.06,.4,.2,inn(gr,.4),'yY');pop();const p=PT(a,11.05,0);solid(p[0]-.7,p[2]-.7,p[0]+.7,p[2]+.7,0,.01,'x');SOLID.pop();for(let k=-2;k<=2;k++){const q=PT(a+k*.032,11.05,0);solid(q[0]-.22,q[2]-.22,q[0]+.22,q[2]+.22,0,.47,'bench')}}
  // ---- channel on the gallery roof, its carved lip and the great curtain
  turn(G,[[13.42,3.04],[13.6,3.04],[13.6,3.2],[13.7,3.24],[13.7,3.46],[13.62,3.5],[13.62,FL.chan-.03],[13.5,FL.chan-.02],[13.42,3.5]],N,lime);turn(G,[[13.42,3.45],[10.9,3.45],[10.9,4.08],[10.78,4.12],[10.5,4.12],[10.5,3.4]],N,lime);
  basin(10.9,13.6,FL.chan,{n:96,k:4,g:.34,m:.12,c:'#6fb9c0',foam:r=>.12+.55*sstep(13.0,13.6,r)});
  {const P=.16;// the water is parted above both walkways by a bronze canopy
    for(const s of[0,1]){veil(13.62,FL.chan,FL.pool,P+s*PI,PI-P+s*PI,{g:.92,m:.45,v:.62,foam:.25,fg:.45,seed:1+s,k:9});}
    for(const s of[0,1])veil(13.74,FL.chan-.02,FL.pool,P+.01+s*PI,PI-P-.01+s*PI,{g:.42,m:.2,v:.95,foam:.1,fg:.6,seed:5+s,k:7});
    for(const s of S){push(0,0,s*13.5,s>0?0:PI);// portal
      for(const x of S){G.box(x*2.02-.3,.5,-.3,x*2.02+.3,3.3,.42,lime,'y');G.box(x*2.02-.2,.8,.42,x*2.02+.2,3.0,.47,au,'z');G.box(x*2.02-.13,.9,.47,x*2.02+.13,2.9,.5,br,'z');G.pic('f_port',x*2.02-.13,.9,x*2.02+.13,2.9,.504,{g:.55});solid(x*2.02-.32,-.32,x*2.02+.32,.45,0,3.4,'portal')}
      G.box(-2.45,3.3,-.34,2.45,4.28,.62,lime,'');G.box(-2.6,4.28,-.34,2.6,4.42,.74,lime);G.box(-2.2,4.42,-.3,2.2,4.62,.5,limeD,'y');G.box(-1.5,4.62,-.3,1.5,4.86,.4,limeD,'y');G.box(-.7,4.86,-.3,.7,5.14,.3,au,'y');G.box(-2.32,3.5,.6,2.32,4.0,.64,tint(MAT.bronze,'#3a2b1a'),'z');K.over.pic('f_name',-2.2,3.53,2.2,3.53+4.4/UVR.f_name.r,.645);for(let i=0;i<19;i++)G.box(-2.3+i*.2556-.04,4.05,.62,-2.3+i*.2556+.04,4.2,.68,au,'z');G.box(-2.0,3.24,-.2,2.0,3.3,.5,br,'Y');G.box(-1.2,3.2,.1,1.2,3.24,.22,glow(tint(MAT.matte,'#ffe9c0'),1),'Y');pop()}}
  gridSolid((x,z)=>{const r=hypot(x,z);return r>10.7&&r<13.7},-14,-14,14,14,.5,3.06,4.1,'roof');
  // ---- terrace, balustrade, stairs
  const sA0=(st.a0-st.land)*DEG,sA1=st.a1*DEG;
  ringTop(G,FL.terR,st.r,FL.ter,tint(MAT.paver,'#e9dfca'),72);for(const[p,q]of[[sA1,TAU-sA1],[-sA0,sA0]])ringTop(G,st.r,10.52,FL.ter,tint(MAT.paver,'#e9dfca'),max(10,round((q-p)*14)),p,q);
  for(let i=0;i<16;i++){const a=(i+.5)/16*TAU,aa=angA(sin(a),cos(a));if(aa>49&&aa<102)continue;push(sin(a)*9.3,0,cos(a)*9.3,a);K.over.pic&&K.over.lay('f_grate',0,FL.ter+.004,0,.34,2.3,0);pop()}
  const balu=(r,p,q,y,kk=1)=>{const n=max(2,round((q-p)*r/.42));for(let i=0;i<=n;i++){const a=lerp(p,q,i/n),v=PT(a,r,0),big=i%6===0;push(v[0],y,v[2],a);big?(G.box(-.13,0,-.13,.13,.98,.13,lime,'y'),G.box(-.17,.98,-.17,.17,1.06,.17,lime,'')):F.lathe(0,0,0,[[.05,0],[.05,.06],[.03,.12],[.055,.34],[.03,.62],[.05,.8],[.05,.86]],7,br);pop()}turn(G,[[r-.09,y+.86],[r+.09,y+.86],[r+.09,y+.94],[r-.09,y+.94]],n,lime,p,q)};
  balu(10.36,sA1+.02,TAU-sA1-.02,FL.ter);balu(10.36,-sA0+.02,sA0-.02,FL.ter);
  gridSolid((x,z)=>{const r=hypot(x,z),A=angA(x,z);return r>10.36&&r<10.72&&!(A>st.a0-st.land&&A<st.a0)},-11,-11,11,11,.25,-.4,4.5,'wall');gridSolid((x,z)=>{const r=hypot(x,z),A=angA(x,z);return r>10.36&&r<10.72&&A>st.a0-st.land&&A<st.a0},-11,-11,11,11,.25,2.6,4.5,'lintel');
  for(const s of S){const dir=s>0?1:-1,AA=d=>dir*d*DEG,O=(a,b)=>dir>0?[AA(a),AA(b)]:[AA(b),AA(a)];const[la,lb]=O(st.a0-st.land,st.a0),[qa,qb]=O(st.a0,st.a1),[wa,wb]=O(st.a0-st.land,st.a1);
    ringTop(G,st.r,10.62,.001,tint(MAT.paver,'#d9d2c2'),8,la,lb);
    // walls of the stair well
    turn(G,[[st.r,0],[st.r,FL.ter]],24,inn(lime,.22),wa,wb);{const b=G.n;const[p,q]=[qa,qb];turn(G,[[10.5,3.4],[10.5,0]],24,lime,p,q)}
    {const e=AA(st.a0-st.land),p=PT(e,st.r,0),q=PT(e,10.6,0),u=[p,q,[q[0],FL.ter,q[2]],[p[0],FL.ter,p[2]]];dir>0?G.quad(u[1],u[0],u[3],u[2],lime):G.quad(u[0],u[1],u[2],u[3],lime)}
    // steps
    const h=FL.ter/st.n;for(let i=0;i<st.n;i++){const a=AA(lerp(st.a0,st.a1,i/st.n)),b=AA(lerp(st.a0,st.a1,(i+1)/st.n)),y=h*(i+1),V=(q,r,yy)=>PT(q,r,yy);const rz=[V(a,st.r,y-h),V(a,10.5,y-h),V(a,10.5,y),V(a,st.r,y)],tr=[V(a,10.5,y),V(b,10.5,y),V(b,st.r,y),V(a,st.r,y)];if(dir>0){G.quad(rz[1],rz[0],rz[3],rz[2],lime,0,[.7,.7,1,1]);G.quad(tr[0],tr[1],tr[2],tr[3],limeD)}else{G.quad(rz[0],rz[1],rz[2],rz[3],lime,0,[.7,.7,1,1]);G.quad(tr[1],tr[0],tr[3],tr[2],limeD)}const e=.004;ringTop(G,st.r+.05,10.45,y+e,br,1,min(a,a+dir*.006),max(a,a+dir*.006))}
    F.tube(Array.from({length:13},(_,i)=>PT(AA(lerp(st.a0,st.a1,i/12)),st.r+.09,.9+FL.ter*i/12)),.028,6,br);F.tube(Array.from({length:13},(_,i)=>PT(AA(lerp(st.a0,st.a1,i/12)),10.42,.9+FL.ter*i/12)),.028,6,br);
    balu(st.r-.1,wa,wb,FL.ter);turn(G,[[10.5,2.62],[10.68,2.62],[10.68,3.06]],8,au,la,lb);
    // railing across the end of the well
    {const e=AA(st.a0-st.land-.6);for(let i=0;i<=4;i++){const v=PT(e,lerp(st.r,10.36,i/4),0);G.box(v[0]-.04,FL.ter,v[2]-.04,v[0]+.04,FL.ter+.92,v[2]+.04,br,'y')}G.bar(PT(e,st.r,FL.ter+.94),PT(e,10.36,FL.ter+.94),.05,br,6)}}
  gridSolid((x,z)=>{const r=hypot(x,z),A=angA(x,z);return r>8.86&&r<st.r+.02&&A>st.a0-st.land-1&&A<st.a1},-10,-10,10,10,.2,-.4,4.5,'wall');gridSolid((x,z)=>{const r=hypot(x,z),A=angA(x,z);return r>st.r-.1&&r<10.6&&A>st.a0-st.land-2.4&&A<st.a0-st.land},-11,-11,11,11,.2,-.4,4.5,'wall');
  // ---- catch pool in the middle of the terrace
  turn(G,[[8.3,FL.ter],[8.3,3.82],[8.36,3.86],[8.36,3.95],[8.0,3.95],[8.0,3.3]],72,gr);basin(6.2,8.02,3.72,{n:72,k:4,g:.6,m:.12,foam:r=>.35+.7*exp(-((r-7.45)**2)*3)});
  gridSolid((x,z)=>hypot(x,z)<8.32&&hypot(x,z)>7.6,-8.5,-8.5,8.5,8.5,.25,3.2,3.95,'rim');gridSolid((x,z)=>hypot(x,z)<7.6,-8,-8,8,8,.5,3.2,9.1,'falls');gridSolid((x,z)=>hypot(x,z)<4.9,-5,-5,5,5,.6,9.1,20,'falls');
  // ---- level two: eight tall piers with reliefs, dark rock and water between them
  const L2=FL.L2,L3=FL.L3,L4=FL.L4,pier=8;
  cliff(6.55,3.3,L2.y-.5,0,TAU,{seed:1,amp:.55,c:wetrock,d:.6});
  turn(G,[[6.5,L2.y-.75],[6.95,L2.y-.6],[7.0,L2.y-.35],[7.0,L2.y-.04],[6.84,L2.y-.02],[6.7,L2.y-.5]],72,lime);basin(4.2,6.95,L2.y,{n:72,k:6,g:.5,m:.14,foam:r=>.18+.85*exp(-((r-5.5)**2)*3)+.45*sstep(6.5,6.95,r)});
  for(let i=0;i<pier;i++){const a=(i+.5)/pier*TAU,w=.86;push(sin(a)*7.05,0,cos(a)*7.05,a);
    G.box(-w,FL.ter,-.75,w,4.35,.62,lime,'y');G.box(-w-.05,4.35,-.75,w+.05,4.5,.68,lime,'y');G.box(-w+.1,4.5,-.75,w-.1,10.2,.42,lime,'y');for(const x of S){G.box(x*(w-.24)-.1,4.5,.42,x*(w-.24)+.1,9.7,.5,limeD,'yz')}
    G.pic('f_rel'+(i%4+1),-.52,5.0,.52,5.0+1.04/UVR.f_rel1.r,.43,{g:.55});G.box(-w,10.2,-.8,w,10.42,.5,lime,'');G.box(-w+.2,10.42,-.7,w-.2,11.1,.34,lime,'y');G.box(-w+.36,11.1,-.6,w-.36,11.7,.2,lime,'y');G.box(-w+.3,11.7,-.64,w-.3,11.84,.26,au);G.box(-.26,11.84,-.46,.26,12.3,.06,au,'y');G.lathe(0,12.3,-.2,[[.3,0],[.16,.35],[.05,.9],[.001,1.05]],8,au);
    G.box(-.16,8.95,.42,.16,9.3,.66,au);F.box(-.1,9.3,.44,.1,9.36,.64,glow(tint(MAT.matte,'#ffe6b4'),.9));
    // lion-free spout: a bronze shell pouring into the catch pool
    push(0,4.62,.5);G.lathe(0,0,0,[[.02,-.16],[.16,-.1],[.26,.02],[.27,.05]],10,br,-PI/2,PI/2);pop();jet([0,4.62,.7],[0,3.72,1.02],.03,.05,5,.8);pop()}
  for(let i=0;i<pier;i++){const m=i/pier*TAU,h=PI/pier-arc(7.05,.92);veil(L2.r,L2.y,3.72,m-h,m+h,{g:.95,m:.6,v:.62,foam:.3,fg:.42,seed:11+i,k:10});veil(L2.r+.1,L2.y-.05,3.72,m-h*.86,m+h*.86,{g:.4,m:.3,v:1.0,foam:.15,fg:.6,seed:31+i,k:7})}
  // ---- level three: narrower and taller, water between eight gilded fins
  cliff(4.35,L2.y-.4,L3.y-.5,0,TAU,{seed:2,amp:.45,c:wetrock,d:.55});turn(G,[[4.3,L3.y-.8],[4.8,L3.y-.6],[4.9,L3.y-.35],[4.9,L3.y-.04],[4.74,L3.y-.02],[4.6,L3.y-.5]],56,lime);turn(G,[[4.92,L3.y-.32],[4.98,L3.y-.26],[4.98,L3.y-.16],[4.92,L3.y-.1]],56,au);turn(G,[[7.02,L2.y-.3],[7.08,L2.y-.26],[7.08,L2.y-.14],[7.02,L2.y-.1]],72,au);
  basin(1.0,4.86,L3.y,{n:56,k:7,g:.5,m:.12,foam:r=>.16+.9*exp(-((r-4.35)**2)*3.2)+.45*sstep(4.4,4.86,r)});
  for(let i=0;i<pier;i++){const a=i/pier*TAU;push(sin(a)*4.75,0,cos(a)*4.75,a);G.box(-.42,L2.y-.5,-.6,.42,L2.y+.9,.5,lime,'y');G.box(-.32,L2.y+.9,-.6,.32,16.3,.34,lime,'y');G.box(-.12,L2.y+1.3,.34,.12,15.9,.42,au,'z');G.box(-.38,16.3,-.64,.38,16.5,.42,lime);G.box(-.22,16.5,-.5,.22,17.2,.22,lime,'y');G.lathe(0,17.2,-.14,[[.24,0],[.12,.3],[.04,.8],[.001,.95]],8,au);pop()}
  for(let i=0;i<pier;i++){const m=(i+.5)/pier*TAU,h=PI/pier-arc(4.75,.42);veil(L3.r,L3.y,L2.y,m-h,m+h,{g:.95,m:.62,v:.6,foam:.3,fg:.42,seed:51+i,k:9});veil(L3.r+.08,L3.y-.05,L2.y,m-h*.84,m+h*.84,{g:.4,m:.3,v:.95,foam:.15,fg:.6,seed:71+i,k:6})}
  // ---- level four: the great bronze bowl on its stem
  const vb=tint(MAT.verd,'#9fd6c4');turn(G,[[1.5,L3.y-.2],[1.42,L3.y+.3],[1.05,L3.y+.7],[.82,L3.y+1.6],[.8,L3.y+2.6],[1.05,L3.y+3.2],[2.1,L3.y+3.9],[3.4,L4.y-.78],[3.86,L4.y-.36],[3.95,L4.y-.1],[3.93,L4.y-.02],[3.78,L4.y-.02],[3.66,L4.y-.3]],48,vb,0,TAU,{hard:0});for(const[r,y]of[[1.08,L3.y+.72],[.86,L3.y+1.7],[1.08,L3.y+3.2],[3.94,L4.y-.24]])turn(G,[[r,y-.07],[r+.07,y-.03],[r+.07,y+.03],[r,y+.07]],48,au);for(let i=0;i<16;i++){const a=i/16*TAU,p=[PT(a,1.12,L3.y+3.3),PT(a,2.2,L3.y+3.9),PT(a,3.45,L4.y-.79),PT(a,3.88,L4.y-.38)];G.tube(p,[.06,.07,.07,.04],5,au)}
  basin(.3,3.82,L4.y,{n:48,k:5,g:.4,m:.08,foam:r=>.1+.5*sstep(3.2,3.82,r)});for(let i=0;i<8;i++)for(let q=0;q<2;q++){const m=i/8*TAU,h=PI/8*(q?.50:.62);veil(L4.r+q*.07,L4.y-q*.04,L3.y,m-h,m+h,{g:q?.38:.88,m:q?.25:.5,v:q?.62:.4,foam:q?.15:.28,fg:.45,seed:90+q+i*2,k:9,dx:.3})}
  // jets that leap from the third basin up to the bowl, and a crown of arcs in the main pool
  for(let i=0;i<8;i++){const a=(i+.5)/8*TAU;jet(PT(a,2.2,L3.y),PT(a,4.25,L3.y),2.6,.045,11,.6)}for(let i=0;i<24;i++){const a=(i+.5)/24*TAU;if(abs(sin(a)*17)<2.1)continue;jet(PT(a,18.15,FL.pool),PT(a,15.55,FL.pool),2.7,.05,12,.75);const p=PT(a,18.15,0);F.cyl(p[0],FL.pool-.1,p[2],.06,.045,.16,8,br,1)}for(let i=0;i<12;i++){const a=i/12*TAU;if(abs(sin(a))<.1)continue;const p=PT(a,16.6,FL.pool);jet(p,[p[0]+.05,p[1],p[2]+.05],4.6,.055,12,.62);F.cyl(p[0],FL.pool-.1,p[2],.1,.06,.2,8,br,1)}
  // ---- four herons and the globe of the sky
  const hy=L4.y-.1,hz=1.9;turn(G,[[2.7,L4.y-.6],[2.66,hy+.18],[2.56,hy+.26],[.0001,hy+.3]],32,vb);for(let i=0;i<4;i++){const a=(i+.5)/4*TAU;push(sin(a)*hz,hy+.24,cos(a)*hz,a,0,0,1.28);heron(G,au,MAT.dark);pop()}
  turn(G,[[.62,hy+.1],[.46,hy+.5],[.34,hy+1.4],[.4,hy+2.6],[.7,hy+3.2]],20,vb,0,TAU,{hard:0});
  globe(FALLS.x,FL.sph.y,FALLS.z,FL.sph.R,au,vb);
  // cradle under the globe that rests on the raised wings
  {const y=FL.sph.y-FL.sph.R*.86;turn(G,[[1.5,y-.16],[1.66,y-.1],[1.66,y+.06],[1.5,y+.1]],40,au);turn(G,[[1.5,y+.1],[1.5,y-.16]],40,au);for(let i=0;i<8;i++){const a=i/8*TAU;G.tube([PT(a,.6,hy+3.1),PT(a,1.05,hy+3.4),PT(a,1.5,y-.1)],[.08,.07,.05],6,au)}}
  // ---- rocks at the foot of the curtain, wet and mossy, with ferns
  const rr3=rng(31);for(let q=0;q<8;q++){const a0=(q+.5)/8*TAU+(rr3()-.5)*.12;if(abs(sin(a0))<.2)continue;for(let i=0;i<6;i++){const a=a0+(rr3()-.5)*.24,r=14.1+rr3()*1.5,s=.75-i*.075+rr3()*.24,p=PT(a,r,0);boulder(p[0],FL.pool-.12+(i<2?.12:0),p[2],s,q*9+i,{moss:i%2===0})}const b0=PT(a0,14.6,0);for(let i=0;i<4;i++){const a=a0+(i-1.5)*.075,p=PT(a,15.0+rr3()*.4,FL.pool+.3);fern(p[0],p[1],p[2],.55+rr3()*.3,q*7+i)}}
  // spray
  const E=(r,n,y,s,h,v,a,k,off=0)=>{for(let i=0;i<n;i++){const q=(i+off)/n*TAU,p=wp(sin(q)*r,y,cos(q)*r);STEAM.push({x:p[0],y:p[1],z:p[2],n:k,s,h,v,a,r:.5})}};E(14.5,22,.3,2.1,1.7,.24,.34,3);E(7.9,12,3.9,1.7,1.5,.26,.34,3,.5);E(5.7,8,9.2,1.5,1.4,.26,.32,3);E(4.1,6,15.3,1.2,1.2,.28,.28,3);
  {const W=K.wat,m=wat(5,.22,.8),n=48;for(const[r,y0,y1]of[[15.9,.4,3.6],[8.05,3.9,6.2]]){const b=W.n;for(let i=0;i<=n;i++){const a=i/n*TAU;for(const v of[0,1])W.v(sin(a)*r,v?y1:y0,cos(a)*r,sin(a),0,cos(a),a*r,1-v,m)}for(let i=0;i<n;i++){const k=b+i*2;W.ix.push(k,k+2,k+3,k,k+3,k+1)}}}
  pop();island()}
function fern(x,y,z,s,seed){const r=rng(seed+5),R=UVR.frond,G=K.cut,n=11;for(let i=0;i<n;i++){const a=i/n*TAU+r()*.5,l=s*(.85+r()*.4),up=.5+r()*.35,w=l*.17,cx=cos(a)*w,cz=-sin(a)*w,q=pick(r,[[1,1,1],[.86,.95,.8],[1,1,.86],[.78,.9,.74]]),m={l:R.l,s:1,c:q,g:0,m:0,e:0,i:0,sig:0,ao:1},P=[];for(let k=0;k<=4;k++){const u=k/4,d=l*(u*.95),h=l*up*sin(u*2.35)*.92;P.push([x+sin(a)*d,y+h,z+cos(a)*d])}for(let k=0;k<4;k++){const A=P[k],B=P[k+1],v0=lerp(R.v0,R.v1,k/4),v1=lerp(R.v0,R.v1,(k+1)/4);G.quad([A[0]-cx,A[1],A[2]-cz],[A[0]+cx,A[1],A[2]+cz],[B[0]+cx,B[1],B[2]+cz],[B[0]-cx,B[1],B[2]-cz],m,[R.u0,v0,R.u1,v1])}}}
// armillary sphere: fixed horizon and meridian, a turning heaven inside, the sun in the middle
function globe(x,y,z,R,au,vb){const G=K.base,tl=.71;push(0,y,0);const tm=tint(MAT.bronze,'#6a4a28');hoop(G,R+.34,.34,.12,72,vb,{ticks:72,big:6,tm:au});push(0,0,0,PI/4,PI/2,0);hoop(G,R+.2,.26,.12,72,au,{ticks:72,big:6,tm});pop();
  // axis with an arrow, tilted like the sky above this city
  push(0,0,0,0,0,tl);G.cyl(0,-R-1.35,0,.06,.06,R*2+2.6,10,au);G.lathe(0,R+1.2,0,[[.02,-.1],[.3,0],[.12,.45],[.001,1.05]],12,au);G.ball(0,R+.34,0,.17,12,vb);G.ball(0,-R-.34,0,.17,12,vb);for(const a of[0,PI/2])for(const s of[-1,1]){push(0,-R-1.3,0,a);blade(G,[0,0,0],[s*.45,-.55,0],.3,.2,[0,0,1],au);pop()}pop();pop();
  const g1=solo(G2=>{const e=.41;hoop(G2,R,.3,.09,72,au,{ticks:60,tm});for(const s of[-1,1]){push(0,s*R*sin(e),0);hoop(G2,R*cos(e),.16,.07,60,au);pop();push(0,s*R*cos(e),0);hoop(G2,R*sin(e),.12,.06,36,au);pop()}for(const a of[0,PI/2]){push(0,0,0,a,0,PI/2);hoop(G2,R,.18,.07,72,au);pop()}push(0,0,0,0,0,e);hoop(G2,R+.1,.52,.05,72,vb,{ticks:12,big:1,tm:au});for(let i=0;i<12;i++){const a=(i+.5)/12*TAU;push(sin(a)*(R+.1),0,cos(a)*(R+.1),a);G2.ball(0,0,.02,.07,8,au);pop()}pop();for(const[r,q,s,c]of[[1.35,.6,.13,'#d98a4a'],[1.75,2.4,.17,'#e8c89a'],[2.2,4.1,.19,'#6fb0d8'],[2.2,4.3,.07,'#e8e8e8']])G2.ball(sin(q)*r,0,cos(q)*r,s,14,tint(MAT.paint,c,{g:.7}))});
  mover({geo:g1,at:[x,y,z],order:'ZYX',cast:0,bake:1,far:320,tick:(m,t)=>{m.rotation.set(0,t*.10,tl)}});
  const g2=solo(G2=>{const s=glow(tint(MAT.gold,'#ffc548'),.32);G2.ball(0,0,0,.72,24,s);for(let i=0;i<16;i++){const a=i/16*TAU,L=i&1?1.12:1.42;push(0,0,0,0,0,a);blade(G2,[0,.66,0],[0,L,0],.24,.04,[0,0,1],s);if(i&1){pop();push(0,0,0,PI/2,0,a);blade(G2,[0,.66,0],[0,L,0],.24,.04,[0,0,1],s)}pop()}});
  mover({geo:g2,at:[x,y,z],bake:1,far:320,tick:(m,t)=>{m.rotation.y=-t*.22}})}
// ---------------------------------------------------------------- the round square about the water
function island(){const F0=FALLS,W=(a,r,y=0)=>[F0.x+sin(a)*r,y,F0.z+cos(a)*r];
  PAINTG.push(walk=>{push(F0.x,0,F0.z);const lt=tint(MAT.paver,'#e6dcc6'),dkp=tint(MAT.paver,'#a9a497'),red=tint(MAT.herring,'#f0dccc'),gr=tint(MAT.granite,'#c9c5bc');
    ringTop(walk,19.4,20.2,0,gr,96);for(let i=0;i<48;i++){const a=i/48*TAU,b=(i+1)/48*TAU;ringTop(walk,20.2,23.6,0,i%4===0?dkp:i&1?lt:tint(MAT.paver,'#dccfb4'),2,a,b)}ringTop(walk,23.6,23.9,0,dkp,96);
    // outer band and the four ramps on the diagonals
    const rin=F0.isle-RAMP.d,e=r=>Math.asin(CWALK/r);for(let q=0;q<4;q++){const D=PI/4+q*PI/2,n=22,b=walk.n;for(let i=0;i<=n;i++)for(const r of[23.9,rin,F0.isle-.16]){const a=lerp(D+e(max(r,rin)),D+PI/2-e(max(r,rin)),i/n);walk.v(sin(a)*r,0,cos(a)*r,0,1,0,a*24*red.s,r*red.s,red)}for(let i=0;i<n;i++)for(const k of[0,1]){const v=b+i*3+k;walk.ix.push(v,v+1,v+4,v,v+4,v+3)}ringTop(walk,23.9,rin,0,red,2,D-e(rin),D+e(rin));
      const A=D-e(rin),B=D+e(rin),A2=D-e(F0.isle),B2=D+e(F0.isle),cm=tint(MAT.concrete,'#e6e2d8');walk.quad(PT(A2,F0.isle,RY+.004),PT(B2,F0.isle,RY+.004),PT(B,rin,0),PT(A,rin,0),cm)}pop()});
  // curb, ramp mats and side cheeks
  const eI=Math.asin(CWALK/F0.isle);for(let q=0;q<4;q++){const D=PI/4+q*PI/2,n=18;for(let i=0;i<n;i++){const a=lerp(D+eI,D+PI/2-eI,i/n),b=lerp(D+eI,D+PI/2-eI,(i+1)/n),P=(t,r,y)=>[F0.x+sin(t)*r,y,F0.z+cos(t)*r];chunkAt(...(p=>[p[0],p[2]])(P(a,25,0)));const G=K.base;G.quad(P(a,26,RY-.02),P(b,26,RY-.02),P(b,26,-.025),P(a,26,-.025),MAT.curb);G.quad(P(a,26,-.025),P(b,26,-.025),P(b,25.975,0),P(a,25.975,0),MAT.curb);G.quad(P(a,25.975,0),P(b,25.975,0),P(b,25.84,0),P(a,25.84,0),MAT.curb)}
    const p=W(D,25);push(F0.x,0,F0.z,D);chunkAt(p[0],p[2]);const G=K.base,yel=tint(MAT.plate,'#f0c030',{m:0,g:.05}),z0=F0.isle-.2,z1=F0.isle-.8,Y=z=>RY*(z-F0.isle+RAMP.d)/RAMP.d+.008;G.quad([-1.55,Y(z0),z0],[1.55,Y(z0),z0],[1.55,Y(z1),z1],[-1.55,Y(z1),z1],yel);const zi=F0.isle-RAMP.d,zo=sqrt(F0.isle**2-CWALK**2);for(const s of[-1,1])for(const f of[1,-1]){const x=s*CWALK,V=[[x,RY,zo],[x,0,zo],[x,0,zi]],k=G.n;for(const v of V)G.v(...v,f,0,0,v[2],v[1],MAT.curb);f*1>0?G.tri(k,k+2,k+1):G.tri(k,k+1,k+2)}pop()}
  const at=(a,r,fn,ry=0)=>place(F0.x+sin(a)*r,F0.z+cos(a)*r,a+ry,fn);
  // compass letters, seats, flower tubs, lamps with banners, notice boards
  [['f_S',0],['f_E',PI/2],['f_N',PI],['f_W',-PI/2]].forEach(([n,a])=>at(a,21.9,()=>K.over.lay(n,0,.004,0,1.1,1.1,a===0?0:0)));
  for(let q=0;q<4;q++)for(const o of[-.36,.36]){const a=q*PI/2+o;at(a,24.75,()=>stoneSeat(2.6),PI);at(a+(o>0?.115:-.115)*.0+sgn(o)*.13,24.85,()=>tub(.62,q*3+(o>0?1:0)))}
  for(let q=0;q<4;q++)for(const o of[-.215,.215])at(q*PI/2+o,25.05,()=>fallsLamp());
  at(.17,24.6,()=>mapStand(),0);at(PI+.17,24.6,()=>mapStand(),0);for(const a of[PI/2-.09,-PI/2+.09])at(a,20.6,()=>viewer(),PI)}
const sgn=v=>v<0?-1:1;
function stoneSeat(w){const G=K.base,g=tint(MAT.lime,'#dcd5c6');G.box(-w/2,.36,-.3,w/2,.46,.3,g,'');for(const x of[-w/2+.3,w/2-.3])G.box(x-.16,0,-.24,x+.16,.36,.24,g,'yY');const m=tint(MAT.wood,'#e2b184');for(let i=0;i<5;i++)G.box(-w/2+.12,.46,-.26+i*.105,w/2-.12,.49,-.18+i*.105,m,'y');solid(-w/2,-.3,w/2,.3,0,.49,'bench');K.over.lay('blob',0,.003,0,w*1.2,1.1)}
function tub(r,seed){const G=K.base,s=rng(seed+50);G.lathe(0,0,0,sharp([[r*.62,0],[r*.7,.08],[r*.62,.14],[r*.92,.5],[r*1.02,.56],[r*1.02,.66],[r*.9,.66],[r*.88,.6]]),20,tint(MAT.lime,'#efe6d4'));G.disc(0,.6,0,r*.9,16,MAT.soil);for(let i=0;i<13;i++){const a=s()*TAU,q=sqrt(s())*r*.72,z=.5+s()*.3;push(sin(a)*q,.56,cos(a)*q,s()*3);const n=pick(s,['fl1','fl2','fl3','fl4']);cutPic(n,-z*.4,0,z*.4,z,0);push(0,0,0,PI/2);cutPic(n,-z*.4,0,z*.4,z,0);pop();pop()}solid(-r,-r,r,r,0,.66,'planter');K.over.lay('blob',0,.003,0,r*3,r*3)}
function fallsLamp(){for(const[x,y]of[[-.62,3.72],[.62,3.72],[0,4.5]])streetLight(x,y,0,15,'#ffdfb0',16,{halo:.95,hc:'#ffd79a'});const G=K.base,g=tint(MAT.paint,'#1f3b3a',{g:.4}),b=tint(MAT.bronze,'#b98d50');G.box(-.26,0,-.26,.26,.42,.26,tint(MAT.lime,'#d5cebf'),'y');G.lathe(0,.42,0,sharp([[.17,0],[.17,.12],[.1,.2],[.07,.5],[.06,3.5],[.1,3.55],[.1,3.66],[.05,3.72],[.045,4.3]]),10,g);G.tube([[-.62,4.02,0],[-.5,4.28,0],[0,4.36,0],[.5,4.28,0],[.62,4.02,0]],.032,6,g);for(const x of[-.62,.62]){G.cyl(x,3.92,0,.07,.05,.1,8,b,3);G.ball(x,3.72,0,.19,14,{...tint(MAT.paint,'#fff6e2',{g:.4}),e:.42})}G.ball(0,4.5,0,.21,14,{...tint(MAT.paint,'#fff6e2',{g:.4}),e:.42});G.cyl(0,4.3,0,.09,.07,.06,8,b);
  for(const s of[-1,1]){G.bar([0,3.28,0],[s*.72,3.28,0],.014,g,4);G.bar([0,1.72,0],[s*.72,1.72,0],.014,g,4);const w=.56,h=w/UVR.f_banner.r;G.pic('f_banner',s>0?.12:-.12-w,1.75,s>0?.12+w:-.12,1.75+h,0,{back:1})}solid(-.27,-.27,.27,.27,0,4.4,'pole');K.over.lay('blob',0,.003,0,1.1,1.1)}
function mapStand(){const G=K.base,b=tint(MAT.bronze,'#8f6c40');for(const x of[-.5,.5])G.box(x-.04,0,-.04,x+.04,1.15,.04,b,'y');push(0,1.28,0,0,-.9);G.box(-.72,-.5,-.04,.72,.5,.0,b);G.pic('f_map',-.66,-.48,.66,-.48+1.32/UVR.f_map.r,.003,{g:.3});pop();solid(-.7,-.4,.7,.4,0,1.5,'map');K.over.lay('blob',0,.003,0,1.8,1)}
function viewer(){const G=K.base,b=tint(MAT.paint,'#2f5f73',{g:.5});G.cyl(0,0,0,.2,.16,.12,10,b,1);G.cyl(0,.12,0,.06,.05,1.0,8,b);push(0,1.28,0,0,.12);G.box(-.15,-.1,-.22,.15,.12,.16,b);for(const x of[-.075,.075]){push(x,.02,.16,0,PI/2);G.cyl(0,0,0,.055,.065,.14,10,MAT.chrome,1);pop();push(x,.02,-.22,0,-PI/2);G.cyl(0,0,0,.045,.04,.08,10,MAT.rubber,1);pop()}G.box(-.05,-.1,-.24,.05,.0,-.22,MAT.brass);pop();solid(-.2,-.2,.2,.2,0,1.45,'viewer')}
