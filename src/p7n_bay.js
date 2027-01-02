// ================================================================ the waterfront: Bay Street, the promenade, the pebble beach, the pier, the point under the bridge and the other shore
let BAYG=null; // floors, quay walls and other large plain things: one mesh per material, seen from far away
const BOATS=[]; // what floats: {geo, x, z, ...} moved by the waves in p8d_water.js
art('sg_bay',900,150,g=>{fill(g,'#173a52',0,0,900,150);g.strokeStyle='#d8b25a';g.lineWidth=5;rr(g,9,9,882,132,14);g.stroke();txt(g,'HALDEN BAY',450,64,760,78,{f:SERIF,c:'#f4e2b0',ls:.12});txt(g,'WATERFRONT PROMENADE  •  SWIMMERS WITH TAILS WELCOME',450,118,800,24,{c:'#b8d8e8',ls:.04})});
art('sg_bridge',1100,170,g=>{fill(g,'#0f5a3c',0,0,1100,170);g.strokeStyle='#ffffff';g.lineWidth=6;rr(g,10,10,1080,150,16);g.stroke();txt(g,'HALDEN BRIDGE',470,70,800,80,{c:'#ffffff',ls:.03});txt(g,'FAR SHORE  •  ALL LANES',470,130,800,34,{c:'#ffffff',ls:.05});g.strokeStyle='#ffffff';g.lineWidth=14;g.beginPath();g.moveTo(985,132);g.lineTo(985,44);g.moveTo(950,80);g.lineTo(985,42);g.lineTo(1020,80);g.stroke()});
art('sg_ferry',900,170,g=>{fill(g,'#e86a1f',0,0,900,170);fill(g,'#173a52',0,128,900,42);txt(g,'HALDEN FERRY',450,70,800,96,{f:FAT,w:400,c:'#ffffff',ls:.05});txt(g,'PIER 46  •  FAR SHORE  •  ISLAND',450,150,800,26,{c:'#ffffff',ls:.08})});
art('sg_lookout',700,300,g=>{fill(g,'#20343c',0,0,700,300);g.fillStyle='#e8c87a';for(let i=0;i<26;i++){const x=40+i*24,h=30+hash(i,5)*90;g.fillRect(x,170-h,20,h)}fill(g,'#3a7a90',40,172,624,6);txt(g,'THE SKYLINE FROM THE FAR SHORE',350,222,620,34,{f:SERIF,c:'#f4e2b0',ls:.04});txt(g,'Best seen after dark, when the cables light up.',350,262,620,22,{c:'#cfe0e0'})});
art('bike_sign',120,220,g=>{g.clearRect(0,0,120,220);g.strokeStyle='#f4f6f2';g.lineWidth=7;for(const x of[30,90]){g.beginPath();g.arc(x,150,22,0,TAU);g.stroke()}g.beginPath();g.moveTo(30,150);g.lineTo(52,112);g.lineTo(82,112);g.lineTo(90,150);g.moveTo(52,112);g.lineTo(62,150);g.lineTo(82,112);g.stroke();g.fillStyle='#f4f6f2';g.beginPath();g.moveTo(60,10);g.lineTo(88,46);g.lineTo(68,46);g.lineTo(68,86);g.lineTo(52,86);g.lineTo(52,46);g.lineTo(32,46);g.fill()});
// the part of polygon P on the side a*x + b*z >= c of a line
function clipHalf(P,a,b,c){const o=[];for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length],u=a*p[0]+b*p[1]-c,v=a*q[0]+b*q[1]-c;if(u>=0)o.push(p);if((u>=0)!==(v>=0)){const t=u/(u-v);o.push([lerp(p[0],q[0],t),lerp(p[1],q[1],t)])}}return o}
const clipRect=(P,x0,z0,x1,z1)=>clipHalf(clipHalf(clipHalf(clipHalf(P,1,0,x0),-1,0,-x1),0,1,z0),0,-1,-z1);
// keep the side of the bridge: w above or below a value
const clipW=(P,w,above=1)=>{const c=(BR.x+BR.z)*D7;return above?clipHalf(P,-D7,-D7,w-c):clipHalf(P,D7,D7,c-w)};
const clipS=(P,s,above=1)=>{const c=(BR.x-BR.z)*D7;return above?clipHalf(P,-D7,D7,s-c):clipHalf(P,D7,-D7,c-s)};
const rectP=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],rectB=(s0,w0,s1,w1)=>[brP(s0,w0),brP(s1,w0),brP(s1,w1),brP(s0,w1)];
// what is paved with what. Polygons are cut so that they never overlap: two floors at one height would flicker
function bayFloors(){const{walk,road,soft}=BAYG,put=(G,P,y,m,turn)=>{if(P.length>2)flatPoly(G,P,0,y,m,turn?(x,z)=>[brS(x,z)*m.s,brW(x,z)*m.s]:0)},W=MAT.sidewalk,X0=-700,X1=700;
  // ---- Bay Street and the sidewalk before the houses
  {const e=[X0,...AVX.flatMap(x=>[x-AVE,x+AVE]),X1];for(let i=0;i<e.length;i+=2)for(let x=e[i];x<e[i+1]-.01;x+=60){const b=min(x+60,e[i+1]);put(walk,rectP(x,EDGE.z1,b,BST.z0-.16),0,W)}
   for(let x=X0;x<X1;x+=50)put(road,rectP(x,BST.z0,x+50,BST.z1),RY,MAT.asphalt);
   for(let i=0;i<e.length;i+=2){bayCurb([e[i],BST.z0],[e[i+1],BST.z0],-1);for(const q of[i,i+1])if(abs(e[q])<X1)bayCurb([e[q],EDGE.z1],[e[q],BST.z0],q&1?1:-1)}}
  const plaza=clipHalf(rectB(-34,-13.2,14,17),0,1,BST.z1);put(road,plaza,RY,MAT.asphalt);
  {const a=brP(14,17),t=(BST.z1-BR.z)/D7,f=[brX(t+17,17),BST.z1],g=[brX(t-13.2,-13.2),BST.z1];bayCurb([X0,BST.z1],f,1);bayCurb(f,a,1);bayCurb(a,brP(14,13.3),1);bayCurb(brP(14,-13.3),g,1);bayCurb(g,[X1,BST.z1],1)}
  // ---- strips along the promenade, cut where the bridge comes ashore. side: one of the two banks of the ramp
  const sides=[P=>clipW(clipS(P,14),13.3),P=>clipW(P,-13.3,0)],flare=P=>clipW(P,17);
  const lawns=[[-420,-330],[-318,-250],[-238,-170],[-158,-100],[-90,-74],[-52,-9],[9,54],[62,106],[124,420]],half=[];
  const strip=(x0,z0,x1,z1,m,G,y=0)=>{ // the western part lies outside the flare of the junction, the eastern one behind the ramp
    const P=rectP(x0,z0,x1,z1);if(z0<135){put(G,clipW(clipS(P,14,0),17),y,m);put(G,clipW(clipS(P,14),13.3),y,m)}else put(G,clipW(P,13.3),y,m);put(G,clipW(P,-13.3,0),y,m)};
  for(let x=X0;x<X1;x+=70){strip(x,BST.z1+.16,x+70,121.5,W,walk);strip(x,133.6,x+70,143,MAT.paver,walk);strip(x,143,x+70,149.5,tint(MAT.boards,'#a8937a'),soft)}
  const inLawn=[];{let p=X0;for(const[a,b]of[...lawns,[X1,X1]]){strip(p,121.5,a,133.6,tint(MAT.paver,'#e6ddcc'),walk);if(b>a){strip(a,121.5,b,133.6,MAT.grass,soft,.02);inLawn.push([a,b])}p=b}}BAYG.lawns=inLawn;
  // ---- the point. West of the ramp a path along the water, a lawn, and the way down to the beach
  const south=P=>clipHalf(P,0,1,149.5),pt=(P,m,G,y=0)=>put(G,south(P),y,m,1);
  put(walk,[[147,149.5],[162.78,149.5],brP(79.4,29.5),[152.2,159.35]],0,MAT.paver);
  pt(rectB(40,13.3,186,16),MAT.gravel,soft);pt(rectB(40,16,186,24),MAT.grass,soft,.02);pt(rectB(40,24,186,29.5),MAT.paver,walk);
  pt(rectB(-20,-13.3,186,-16),MAT.gravel,soft);pt(rectB(-20,-16,186,-38),MAT.grass,soft,.02);pt(rectB(-20,-38,186,-44.5),MAT.paver,walk);
  // round the tip, under the deck
  {const R=[brP(186,29.5),brP(190,29.5),brP(205.6,13.8),brP(210.5,-4),brP(209.5,-21.8),brP(199.7,-39.6),brP(186,-44.5)];put(walk,R,0,tint(MAT.herring,'#efe6d8'),1)}
  // east of the point the shore runs back to the street
  put(walk,[brP(-8.5,-44.5),[273.8,149.5],[264.3,153.6]],0,MAT.paver);
  // ---- pier
  put(soft,rectP(PIER.x0+.3,149.5,PIER.x1-.3,PIER.z1-.3),.0,tint(MAT.wood,'#a8937a'));
  // planks of the broad pier, laid across it
  {const m=tint(MAT.boards,'#958f86');for(let s=VP.s0;s<VP.s1-1;s+=54)flatPoly(soft,rectB(s,-44.5,min(s+54,VP.s1-.3),VP.w1+.3),0,0,m,(x,z)=>[brS(x,z)*m.s,brW(x,z)*m.s])}
  // the land beside the walkable part: lawns and paths go on in a simpler way
  for(const s of[-1,1]){const a=s>0?X1:-2200,b=s>0?2200:X0;put(soft,rectP(a,100,b,149.5),RY*.2,MAT.grass)}}
// a granite curb; k: the side the pavement lies on
function bayCurb(p,q,k){const l=hypot(q[0]-p[0],q[1]-p[1]),n=max(1,round(l/24)),w0=.16;for(let i=0;i<n;i++){const a=[lerp(p[0],q[0],i/n),lerp(p[1],q[1],i/n)],b=[lerp(p[0],q[0],(i+1)/n),lerp(p[1],q[1],(i+1)/n)],mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;let G=BAYG.solid;if(mx>EDGE.x0-60&&mx<EDGE.x1+60){chunkAt(mx,mz);G=K.base}
    const dx=b[0]-a[0],dz=b[1]-a[1],L=hypot(dx,dz)||1,nx=-dz/L*k,nz=dx/L*k,P=(u,o,y)=>[u[0]+nx*o,y,u[1]+nz*o],Q=(c,d,e,f)=>k>0?G.quad(c,d,e,f,MAT.curb):G.quad(d,c,f,e,MAT.curb);Q(P(b,0,RY-.02),P(a,0,RY-.02),P(a,0,-.025),P(b,0,-.025));Q(P(b,0,-.025),P(a,0,-.025),P(a,.025,0),P(b,.025,0));Q(P(b,.025,0),P(a,.025,0),P(a,w0,0),P(b,w0,0))}}
// ---- quay walls: granite blocks, a dark belt where the tide stands, a raised coping stone
const along=(a,b,step,fn)=>{const l=hypot(b[0]-a[0],b[1]-a[1]),n=max(1,round(l/step)),ry=Math.atan2(-(b[1]-a[1]),b[0]-a[0]);for(let i=0;i<n;i++){const u=i/n;push(lerp(a[0],b[0],u),0,lerp(a[1],b[1],u),ry);fn(l/n,i,n);pop()}};
function quayWall(a,b,o={}){const st=tint(MAT.rustic,'#a9a195'),dk=tint(MAT.rustic,'#4f5448',{g:.25}),cp=tint(MAT.granite,'#c9c4ba'),y0=o.y0??-7;along(a,b,26,l=>{const G=BAYG.solid;G.quad([0,WL+.9,0],[l,WL+.9,0],[l,0,0],[0,0,0],st);G.quad([0,y0,.02],[l,y0,.02],[l,WL+.9,.02],[0,WL+.9,.02],dk);G.box(0,0,-.5,l,.16,.07,cp,'xXy')})}
// railing on the coping: black posts, a wooden rest on top, thin rails that vanish with distance
function quayRail(a,b){const ir=tint(MAT.paint,'#1b2226',{g:.5}),wd=tint(MAT.wood,'#a87c50');along(a,b,2.1,l=>{here(l/2,-.2);const G=K.base,F=K.fine;G.box(-.03,.16,-.24,.03,1.1,-.18,ir,'y');G.box(0,1.08,-.27,l,1.14,-.13,wd,'xX');for(const y of[.34,.52,.70,.88])F.box(0,y,-.218,l,y+.022,-.196,ir,'xX');F.box(-.05,.16,-.27,.05,.2,-.15,ir,'y')})}
// edge of the broad pier: piles, a heavy beam, pairs of dark posts with thin rails between them, and low lanterns that light the planks
function deckEdge(a,b){const ir=tint(MAT.paint,'#15191c',{g:.45}),wd=tint(MAT.wood,'#5d5146'),dk=tint(MAT.wood,'#2c2a26');along(a,b,2.95,(l,i)=>{here(l/2,-.3);const G=K.base,F=K.fine;G.quad([0,-7,-1.1],[l,-7,-1.1],[l,-.4,-1.1],[0,-.4,-1.1],dk);G.box(0,-.62,-.34,l,.10,.03,wd,'xX');if(i%2===0)G.cyl(.2,-7.5,.24,.23,.21,7.5+(i%4?.3:0),8,wd,1);
  for(const s of[-.07,.07])G.box(s-.025,.1,-.36,s+.025,1.12,-.16,ir,'y');for(const y of[.40,.72])F.box(0,y,-.275,l,y+.03,-.245,ir,'xX');G.box(0,1.03,-.285,l,1.07,-.235,ir,'xX');
  if(i%4===2){push(l/2,0,-.75);G.cyl(0,0,0,.15,.14,.62,10,ir);G.cyl(0,.62,0,.145,.145,.30,10,LENS('#fff3dc'));G.lathe(0,.92,0,sharp([[.18,0],[.17,.06],[.02,.12]]),10,ir);streetLight(0,2.3,0,44,'#fff0d6',27,{halo:0});HALOS.push([...wp(0,.77,0),2.0,...hex('#ffe9c4'),0]);BULBS.push([...wp(0,.77,0),.42,1,.90,.70]);solid(-.18,-.18,.18,.18,0,1,'pole');pop()}})}
// an iron horn for the ropes of ships
function cleat(){const G=K.base,m=tint(MAT.iron,'#17191a');G.box(-.34,0,-.2,.34,.07,.2,m,'y');for(const s of[-1,1]){G.cyl(s*.16,.05,0,.085,.075,.24,8,m);G.bar([s*.1,.31,0],[s*.52,.37,0],.065,m,6)}G.bar([-.3,.31,0],[.3,.31,0],.075,m,6);solid(-.5,-.2,.5,.2,0,.45,'pole')}
// lantern of the promenade
function quayLamp(){const G=K.base,m=tint(MAT.paint,'#182328',{g:.45});G.lathe(0,0,0,sharp([[.2,0],[.2,.1],[.15,.16],[.12,.55],[.075,.62]]),10,m);G.cyl(0,.6,0,.062,.045,3.0,8,m);G.lathe(0,3.55,0,sharp([[.05,0],[.13,.06],[.15,.12]]),10,m);G.lathe(0,3.67,0,[[.14,0],[.19,.16],[.185,.34],[.14,.46]],10,LENS('#fff0cf'));G.lathe(0,4.12,0,sharp([[.21,0],[.2,.06],[.08,.2],[.03,.34]]),10,m);streetLight(0,3.92,0,62,'#ffd8a8',20,{halo:1.25,hc:'#ffcb8a'});solid(-.14,-.14,.14,.14,0,4,'pole');K.over.lay('blob',0,.006,0,.9,.9)}
// coin telescope
function seeScope(){const G=K.base,m=tint(MAT.metal,'#9aa4a6',{g:.6}),d=tint(MAT.paint,'#2a3a40',{g:.4});G.lathe(0,0,0,sharp([[.24,0],[.24,.05],[.1,.09],[.07,1.05]]),12,d);push(0,1.28,0,0,-.08);G.ball(0,0,0,.2,12,m,1.05);G.box(-.17,-.13,-.02,.17,.13,.14,m,'');for(const s of[-1,1]){push(s*.085,.03,.1,0,PI/2);G.cyl(0,0,0,.06,.065,.2,10,m);G.disc(0,.2,0,.055,10,tint(MAT.glass,'#22343c'));pop();push(s*.07,.03,-.18,0,-PI/2);G.cyl(0,0,0,.035,.04,.06,8,d,1);pop()}G.box(-.05,-.1,.14,.05,-.02,.15,MAT.brass);pop();solid(-.2,-.2,.2,.2,0,1.5,'pole');K.over.lay('blob',0,.006,0,.8,.8)}
// heaps of broken rock that hold the ends of the beach and the foot of the far shore
function riprap(pts,n,seed,o={}){const r=rng(seed);for(let i=0;i<n;i++){const u=r()*(pts.length-1),k=min(pts.length-2,u|0),t=u-k,sp=o.sp||2.2,x=lerp(pts[k][0],pts[k+1][0],t)+(r()-.5)*2*sp,z=lerp(pts[k][1],pts[k+1][1],t)+(r()-.5)*2*sp,s=(o.s||.75)*(.55+r()*.9),y=(o.y??WL)+(r()-.6)*(o.h||1.1),c=pick(r,['#8f8a80','#7c7a74','#a39c8e','#6b6d6a','#94877a']);const G=o.G||chunkAt(x,z).base;push(x,y,z,r()*6,r()*.8,r()*.8,s*(.8+r()*.6),s*(.55+r()*.4),s);
    const P=[];for(let j=0;j<8;j++)P.push([(j&1?1:-1)*(.62+r()*.38),(j&2?1:-1)*(.62+r()*.38),(j&4?1:-1)*(.62+r()*.38)]);const m=tint(MAT.rock,c,{g:.3});for(const[a,b,d,e]of[[4,5,7,6],[1,0,2,3],[5,1,3,7],[0,4,6,2],[6,7,3,2]])G.quad(P[a],P[b],P[d],P[e],m);pop()}}
// ---- the beach itself
function beachMesh(){const G=BAYG.soft,r=rng(77),q=1.6,x0=58,z0=147.4,nx=68,nz=62,id=new Map,hgt=(x,z)=>{const d=shoreD(x,z);return beachY(d)+(d>-18?(hash(round(x*9),round(z*9))-.5)*.05:0)-.03},wet='#6f6658',dry='#cbb592',P=(i,j)=>{const k=j*999+i;if(id.has(k))return id.get(k);const x=x0+i*q,z=z0+j*q,y=hgt(x,z),e=.5,nx2=hgt(x-e,z)-hgt(x+e,z),nz2=hgt(x,z-e)-hgt(x,z+e),l=hypot(nx2,2*e,nz2),w=sstep(WL+1.25,WL+.35,y+(hash(i,j)-.5)*.25),a=hex(dry),b=hex(wet),m=tint(MAT.gravel,a.map((v,c)=>lerp(v,b[c],w)),{g:w*.5}),n=G.v(x,y,z,nx2/l,2*e/l,nz2/l,x*m.s,z*m.s,m);id.set(k,n);return n};
  const ok=(x,z)=>{const d=shoreD(x,z);return d<34&&sdfAt(SDF.B,x,z)>.35&&(d>-.8||inPoly(x,z,BEACH.poly))&&z>149.2&&brW(x,z)>29.6||inPoly(x,z,BEACH.poly)};
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=x0+(i+.5)*q,z=z0+(j+.5)*q;if(!ok(x,z))continue;const a=P(i,j),b=P(i,j+1),c=P(i+1,j+1),d=P(i+1,j);G.ix.push(a,b,c,a,c,d)}
  // larger stones, driftwood, a line of weed at the high water mark
  for(let i=0;i<420;i++){const x=88+r()*60,z=150.5+r()*44;if(!inPoly(x,z,BEACH.poly))continue;const d=shoreD(x,z),s=(.05+r()*r()*.20)*(d>-9?1.3:.8);if(d<-24)continue;const y=hgt(x,z);chunkAt(x,z);push(x,y+s*.1,z,r()*6,(r()-.5)*.6,0,1,.55+r()*.3,.7+r()*.3);(s>.12?K.base:K.fine).ball(0,0,0,s,6,tint(MAT.rock,pick(r,['#8d8a84','#a59a8c','#73767a','#b5a894','#5c5f62']),{g:d>-5?.5:.15}));pop()}
  for(const[x,z,l,a]of[[109,172.5,3.4,.9],[101.5,160,2.2,2.3],[118.6,181,2.6,.2]]){const y=hgt(x,z);chunkAt(x,z);push(x,y+.12,z,a);K.base.tube([[-l/2,0,0],[-l/5,.05,.1],[l/5,.02,-.08],[l/2,.16,.1]],[.14,.17,.13,.05],7,tint(MAT.bark,'#d8cbb8'));K.base.tube([[l/6,.05,0],[l/3,.34,.3]],[.07,.03],5,tint(MAT.bark,'#d8cbb8'));pop()}
  riprap([[86.5,150.5],[84,156],[83,163]],34,5,{y:WL+.5,h:2.2});riprap([[116.2,195.4],[110,198.6],[104,200.5]],34,6,{y:WL+.5,h:2.2})}
// ---- everything on the near shore
function bayShore(){BULBS.length=0;bridgeBoxes();BAYG={walk:new Geo,road:new Geo,soft:new Geo,solid:new Geo,far:new Geo};BOATS.length=0;PAINTG.push(()=>{bayFloors();beachMesh()});const r=rng(1883),L=LAND1;
  for(let i=1;i<L.length-2;i++){const a=L[i],b=L[i+1];if(beachAt(i))continue;if(pierAt(i)){deckEdge(a,b);continue}quayWall(a,b);const near=p=>p[0]>-130&&p[0]<370;if(near(a)||near(b)){const c=a[0]<-126?[-126,a[1]]:a,d=b[0]>366?[366,b[1]]:b;if(i!==3)quayRail(c,d)}}
  // the wall behind the beach, with its railing
  quayWall([88,150],[147,150],{y0:-4});quayRail([88,150],[147,150]);quayWall([152.2,159.35],[117.28,194.3],{y0:-4});quayRail([152.2,159.35],[117.28,194.3]);
  // Bay Street: a green bicycle lane, parked cars, one lane to drive in
  {const gr=tint(MAT.asphalt,'#3f9a63'),wh={l:UVR.line?UVR.line.l:0};for(let x=EDGE.x0-60;x<EDGE.x1+60;x+=10){const AX=nearest(AVX,x+5);if(abs(x+5-AX)<16)continue;chunkAt(x+5,106);K.over.quad([x,RY+.004,107.2],[x+10,RY+.004,107.2],[x+10,RY+.004,104.5],[x,RY+.004,104.5],{...gr,ao:.85});K.over.lay('line',x+5,RY+.006,107.45,.16,10,PI/2);if(round(x/10)%4===0)K.over.lay('bike_sign',x+5,RY+.006,105.85,1.1,2.0,-PI/2)}
   for(let x=EDGE.x0-50;x<EDGE.x1+50;x+=9){const d=bayRoad(x,117)?1:0;if(!d)onRoad('dash',x,113.3,.13,3,PI/2)}
   const C=['#1d2024','#e9e9e6','#8c9196','#33475e','#8a1f1f','#c9ccce','#1f5a4a','#2a6a9a'];for(const[z,a,b]of[[108.85,-98,328],[114.95,-98,192]])for(let x=a+4;x<b;x+=6.3+r()*.5){const AX=nearest(AVX,x);if(abs(x-AX)<17||BAYX.some(q=>abs(x-q)<5)||r()<.22||(z>110&&abs(x+66)<14))continue;const q=r();park(q<.3?'taxi':q<.58?'sedan':q<.78?'suv':q<.93?'hatch':'van',x,z,PI/2+(r()-.5)*.03,pick(r,C))}}
  // crosswalks over Bay Street, and two over the roadways at each end of the bridge, to the walkway in the middle
  {let k=0;const bar=()=>['barA','barB','barC'][k++%3];for(const x of BAYX)for(let z=104.9;z<115.6;z+=1.35)onRoad(bar(),x,z,.62,3.3,PI/2);for(const s of[9,BR.len-9])for(const a of[1,-1])for(let w=3.6;w<(a>0&&s<99?16.6:13);w+=1.35)onRoad(bar(),...brP(s,a*w),.62,3.2,-PI/4)}
  // sidewalk before the houses: lamps and a few trees. Along the promenade: lanterns, benches, telescopes, rows of trees
  for(let x=-92;x<330;x+=24){const AX=nearest(AVX,x);if(abs(x-AX)<13)continue;place(x,103.3,0,()=>lampPost(2.1))}
  const clear=(x,z,m=1.5)=>{const s=brS(x,z),w=brW(x,z);return!(s>-34&&w>-14.2-m&&w<(s<16?17.4:14.2)+m)};
  for(let x=-118;x<350;x+=12){const q=x+(r()-.5)*1.4;if(AVX.some(a=>abs(q-a)<15.5)||abs(q-210)<4||abs(q-258)<4||!clear(q,118.2,2.5)||abs(q-PIER.x0-8)<7)continue;place(q,118.2,0,()=>{treePit();tree(900+x,6.8+r(),.35)})}
  for(let x=-114;x<350;x+=19){if(clear(x,134.5))place(x,134.5,0,quayLamp);if(clear(x+9.5,142.4)&&x+9.5>-98&&x+9.5<329)place(x+9.5,142.4,0,quayLamp)}
  for(let x=-96;x<330;x+=7.4){if(!clear(x,140.6,2)||abs(x-PIER.x0-8)<11||(x>140&&x<172))continue;const k=round(x/7.4)%5;if(k===2)continue;place(x,140.8,0,()=>parkBench(2.2))}
  for(const x of[-88,-40,-12,12,40,70,96,126,250,290])if(clear(x,148.6)&&!(x>136&&x<170))place(x,148.5,0,seeScope);
  for(const[a,b]of[[-90,-74],[-52,-9],[9,54],[62,106],[124,186],[262,326]]){const n=max(1,round((b-a)/10));for(let i=0;i<n;i++){const x=lerp(a,b,(i+.5)/n)+(r()-.5)*2.4,z=127.5+(r()-.5)*5;if(!clear(x,z,3))continue;place(x,z,r()*6,()=>r()<.4?maple(1300+i*7+round(a),8+r()*1.6,2.9,['#e8d06a','#c9d05a','#a8c24a']):tree(1500+i*7+round(a),7.6+r()*1.2,.3))}
    for(const z of[121.9,133.2])for(const s of[0,1]){const x=s?b-1.1:a+1.1;if(clear(x,z,1.4)&&b-a>20)place(x,z,0,()=>planter(1.8,.7,.55,round(x+z)))}}
  place(0,137.6,PI,()=>{const G=K.base,sw=3.6,sh=sw/UVR.sg_bay.r,ir=tint(MAT.paint,'#182328',{g:.45});for(const s of[-1,1])G.box(s*1.95-.07,0,-.07,s*1.95+.07,2.6,.07,ir,'y');G.box(-1.95,1.75,-.05,1.95,2.5,.05,ir,'');for(const q of[0,PI]){push(0,0,0,q);G.pic('sg_bay',-sw/2,1.82,sw/2,1.82+sh,.056);pop()}solid(-2.05,-.1,2.05,.1,0,2.6,'sign')});
  for(const x of[-22,22])place(x,146,0,()=>flagPole(9.2,x<0?'fl_falls':'fl_city',2.2));
  // the point: lanterns and benches on both paths, trees on the lawns
  for(let s=78;s<=186;s+=18){place(...brP(s,24.6),PI/4,quayLamp);place(...brP(s,-38.6),PI/4,quayLamp);if(s<180){place(...brP(s+9,24.7),brRY(1),()=>parkBench(2.2));place(...brP(s+9,-38.8),brRY(-1),()=>parkBench(2.2))}}
  for(let s=20;s<=186;s+=18)if(brZ(s,-38.6)>151&&s<78)place(...brP(s,-38.6),PI/4,quayLamp);
  for(let i=0;i<9;i++){const s=92+i*11.5;place(...brP(s,19.8+(r()-.5)*2),r()*6,()=>tree(1700+i,7.4+r()*1.4,.35))}
  for(let i=0;i<16;i++){const s=40+i*9.4,w=-22-(i&1?9:0)-r()*3;if(brZ(s,w)<153)continue;place(...brP(s,w),r()*6,()=>i%3===0?maple(1800+i,9+r()*2,3.2,['#e8d06a','#ffb03a','#c9d05a']):tree(1800+i,8+r()*1.6,.3))}
  for(const[s,w]of[[196,26],[206.6,-2],[204,-24],[192,-40]])place(...brP(s,w),brRY(0)+PI,seeScope);for(const[s,w]of[[198,18],[203,-14],[196,-34]])place(...brP(s,w),PI/4,quayLamp);
  for(const[s,w,q]of[[199.5,8,0],[200,-6,0],[196,-27,0]])place(...brP(s,w),brRY(0),()=>parkBench(2.2));
  // pier: posts along the sides, a waiting hall, a gangway
  {const wd=tint(MAT.wood,'#6a5846'),wt=tint(MAT.paint,'#e9efe9',{g:.3}),or=tint(MAT.paint,'#e86a1f',{g:.4});for(let z=152;z<=206;z+=3)for(const x of[PIER.x0-.28,PIER.x1+.28]){const G=chunkAt(x,z).base;G.cyl(x,-7,z,.24,.22,7.5+(round(z)%2?.35:0),8,wd,1)}for(let x=PIER.x0;x<=PIER.x1;x+=3.2){const G=chunkAt(x,206.4).base;G.cyl(x,-7,206.4,.26,.24,8.1,8,wd,1)}
   place(-66,178,0,()=>{for(const z of[-12,-4,4,12]){here(0,z);for(const x of[-4.4,4.4])K.base.cyl(x,0,z,.13,.13,3.4,8,wt)}for(let i=0;i<4;i++){const z=-13.5+i*6.75;here(0,z+3);const G=K.base;push(0,3.4,z);G.quad([-5.6,0,6.75],[0,1.1,6.75],[0,1.1,0],[-5.6,0,0],or);G.quad([0,1.1,6.75],[5.6,0,6.75],[5.6,0,0],[0,1.1,0],or);G.quad([-5.6,-.06,0],[0,1.04,0],[0,1.04,6.75],[-5.6,-.06,6.75],wt);G.quad([0,1.04,0],[5.6,-.06,0],[5.6,-.06,6.75],[0,1.04,6.75],wt);pop()}
     for(const q of[0,PI]){push(0,0,0,q);here(0,13);const G=K.base,sw=7.4,sh=sw/UVR.sg_ferry.r;G.box(-3.9,3.45,13.4,3.9,3.45+sh+.2,13.6,wt,'');G.pic('sg_ferry',-sw/2,3.55,sw/2,3.55+sh,13.61,{g:.2});pop()}for(const z of[-9,-3,3,9])for(const s of[-1,1])place(s*3.4,z,s*-PI/2,()=>parkBench(2.2));for(const z of[-8,0,8]){here(0,z);const G=K.base;G.box(-.5,3.9,z-.08,.5,3.98,z+.08,LENS('#fff3dc'),'Y');streetLight(0,3.85,z,46,'#ffe2b8',15,{cut:1,halo:1})}});
   for(const z of[158,196,203])for(const x of[PIER.x0+1.2,PIER.x1-1.2])place(x,z,0,quayLamp);for(const z of[160,172,184,200]){place(PIER.x1-.9,z,0,()=>{const G=K.base,m=tint(MAT.iron,'#2b2f31');G.lathe(0,0,0,sharp([[.2,0],[.2,.08],[.13,.14],[.12,.34],[.2,.42],[.19,.5],[.05,.54]]),12,m)})}}
  // the glow of all the lights on the bridge, on the planks in the middle
  for(let s=VP.s0+18;s<VP.s1;s+=30)streetLight(...[brP(s,(VP.w0+VP.w1)/2)].flatMap(p=>[p[0],8.9,p[1]]),72,'#fff0dc',34,{halo:0});
  // the broad pier: iron horns along its edges, benches that look at the bridge, a telescope
  for(const s of[214,262,310,350])for(const w of[VP.w0-2.1,VP.w1+2.1])place(...brP(s,w),PI/4,cleat);for(const w of[-56,-78])place(...brP(VP.s1-2.1,w),-PI/4,cleat);for(const s of[236,286,334])place(...brP(s,-79),brRY(1),()=>parkBench(2.2));place(...brP(378,-52),brRY(0),seeScope);FLOCKS.push({x:brX(300,-74),z:brZ(300,-74),r:3,n:7});
  // where the walk ends, left and right
  for(const x of[EDGE.x0+.8,EDGE.x1-.8]){ironFence([x,BST.z1+.5],[x,149.4]);place(x,110,PI/2,()=>{const G=K.base,o=tint(MAT.paint,'#e8621a'),w=tint(MAT.paint,'#f2f1ec');for(let i=-3;i<=3;i+=1){if(i===0||i===1)continue;push(i*1.9,0,0);for(const s of[-.7,.7])G.bar([s,0,-.25],[s,1,0],.03,MAT.steel,4);for(let k=0;k<5;k++)G.box(-.8+k*.32,.66,-.02,-.8+(k+1)*.32,.92,.02,k&1?w:o,'');pop()}})}
  // trees beyond the walkable part, so that the shore does not end
  for(const s of[-1,1])for(let i=0;i<26;i++){const x=s>0?EDGE.x1+12+i*12+r()*5:EDGE.x0-12-i*12-r()*5,z=127+(r()-.5)*9;place(x,z,r()*6,()=>tree(2000+i+(s>0?50:0),7+r()*2.2,.3));if(i%2===0)place(x,119,0,()=>lampPost(2.1))}
  FLOCKS.push({x:20,z:137,r:3.2,n:7},{x:-66,z:156,r:2.4,n:5},{x:brX(199,0),z:brZ(199,0),r:3.4,n:7},{x:130,z:166,r:3,n:6})}
// turn of a thing so that its front (+z) looks along +w (1), -w (-1) or out along the bridge (0)
const brRY=k=>k>0?-PI*3/4:k<0?PI/4:-PI/4;
// ---- the other side: a landing with an island in the road, a lookout with the skyline, warehouses and towers
function farShore(){const{walk,road,soft,solid:S}=BAYG,r=rng(1870),put=(G,P,y,m)=>{if(P.length>2)flatPoly(G,P,0,y,m,(x,z)=>[brS(x,z)*m.s,brW(x,z)*m.s])};
  const ringP=(c,R,n=40,a0=0,a1=TAU)=>{const o=[];for(let i=0;i<(a1-a0>6.2?n:n+1);i++){const a=a0+(a1-a0)*i/n;o.push(brP(c+cos(a)*R,sin(a)*R))}return o};
  PAINTG.push(()=>{const end=BR.len-14;
    // the road: last piece of the ramp, then a ring
    put(road,rectB(end,-13.2,1062,13.2),RY,MAT.asphalt);flatPoly(road,ringP(1079,22.5,48),[ringP(1079,7.5,32)],RY,MAT.asphalt);put(soft,ringP(1079,7.5,32),.06,MAT.grass);
    // lawn round it, paths, the terrace by the water. The ring is cut out by going round it
    const land=LAND2.map(p=>p),hole=ringP(1079,22.5,48),inner=rectB(858.5,-58,1130,58);
    const A=clipW(inner,13.4),B=clipW(inner,-13.4,0);for(const P of[A,B]){const n=P===A?1:-1,L=clipS(P,1052,0),low=clipS(L,886,0),hi=clipS(L,886);put(walk,low,0,tint(MAT.herring,'#efe6d8'));const a=n>0?clipW(hi,22):clipW(hi,-22,0),b=n>0?clipW(hi,22,0):clipW(hi,-22);put(soft,a,.02,MAT.grass);put(walk,b,0,MAT.paver)}
    put(walk,rectB(858.5,-13.4,874,13.4),0,tint(MAT.herring,'#efe6d8'));
    {const C=clipS(inner,1052).map(p=>p);flatPoly(walk,C,[ringP(1079,22.5,48).map(p=>brS(...p)<1053?brP(1053,clamp(brW(...p),-14,14)):p)],0,MAT.sidewalk)}
    // the rest of the land
    const far=m=>clipS(land,m);flatPoly(S,far(858.2),[rectB(858.6,-58,1130,58)],-.02,tint(MAT.grass,'#c8c8a8'))});
  for(let i=0;i<48;i++){const a=i/48*TAU,b=(i+1)/48*TAU,P=(q,R)=>brP(1079+cos(q)*R,sin(q)*R);bayCurb(P(b,7.5),P(a,7.5),-1);if(!(cos(a)<-.72&&cos(b)<-.72))bayCurb(P(a,22.5),P(b,22.5),-1)}
  for(let i=0;i<LAND2.length;i++){const a=LAND2[i],b=LAND2[(i+1)%LAND2.length],l=hypot(a[0]-b[0],a[1]-b[1]);if(brS(...a)>1600&&brS(...b)>1600)continue;const mid=abs(brW(...a)+brW(...b))<120;quayWall(a,b);if(mid)quayRail(a,b);else riprap([a,b],min(90,round(l/2.2)),40+i,{G:BAYG.far,y:WL-.1,h:1.5,s:1.5,sp:3})}
  for(const w of[-42,-26,26,42])place(...brP(872,w),0,quayLamp);for(let s=900;s<1050;s+=24)for(const w of[-17.5,17.5])place(...brP(s,w),0,quayLamp);for(let i=0;i<8;i++){const a=(i+.5)/8*TAU;place(...brP(1079+cos(a)*25,sin(a)*25),0,quayLamp)}
  for(let i=0;i<34;i++){const s=894+r()*150,w=(i&1?1:-1)*(26+r()*28);place(...brP(s,w),r()*6,()=>tree(2200+i,7.4+r()*2.4,.35))}
  for(const w of[-46,-34,-20,20,34,46])place(...brP(869,w),brRY(0)+PI,()=>parkBench(2.2));for(const w of[-40,0,40])place(...brP(862,w),brRY(0)+PI,seeScope);
  place(...brP(866,7),brRY(0)+PI,()=>{const G=K.base,sw=2.6,sh=sw/UVR.sg_lookout.r,ir=tint(MAT.paint,'#182328',{g:.45});for(const s of[-1,1])G.box(s*1.35-.05,0,-.05,s*1.35+.05,2.1,.05,ir,'y');G.box(-1.4,.9,-.04,1.4,2.06,.04,ir,'');for(const q of[0,PI]){push(0,0,0,q);G.pic('sg_lookout',-sw/2,.93,sw/2,.93+sh,.046);pop()}});
  place(...brP(1079,0),0,()=>{flagPole(13,'fl_city',3);for(let i=0;i<8;i++){const a=i/8*TAU;push(sin(a)*4.6,0,cos(a)*4.6,a);planter(1.6,.8,.5,300+i);pop()}});
  // houses. Their fronts keep to the points of the compass, like everything in this city
  const kinds=['loftB','prewarB','loftB','brick','prewarR','loft','prewarT','farG','terra','concrete'];let n=0;
  for(let ring=0;ring<4;ring++)for(let w=-700;w<=700;w+=27+r()*16){const s0=[900,960,1040,1150][ring]+abs(w)*abs(w)*.00042+(r()-.5)*12+(abs(w)<80?250-ring*12:0),x=brX(s0,w),z=brZ(s0,w),a=15+r()*9,b=12+r()*8;if(shoreD(x,z)>-34||hypot(x-brX(985,-250),z-brZ(985,-250))<40||(s0<1150&&abs(w)<84))continue;const st=kinds[(n*3+(r()*2|0))%kinds.length],id=STY[st]?st:'prewarB',h=ring<1?16+r()*18:20+r()*26+(r()<.18?r()*70:0);back('bay far'+floor((w+700)/180)+(ring>1?'b':''),x-a,x+a,z-b,z+b,h,id,{gh:0,cw:/farG/.test(id)?1.7:3.3,kit:ring<2&&r()<.5?1:0,seed:n,tower:r()<.35&&h<60?[[.3+r()*.4,.4,1.2]]:0,corn:/prewar/.test(id)});n++}
  // a few houses stand lit by lamps of their own
  for(let w=-420;w<=420;w+=60)if(abs(w)>90){const s=884+w*w*.00042,x=brX(s,w),z=brZ(s,w);HALOS.push([x,4.4,z,1.6,...hex('#ffcf90'),0])}
  // lights low along the far shore, orange and white, and one tower that stands in floodlight
  for(let i=0;i<LAND2.length;i++){const a=LAND2[i],b=LAND2[(i+1)%LAND2.length],l=hypot(a[0]-b[0],a[1]-b[1]);if(max(brS(...a),brS(...b))>1500)continue;for(let d=r()*9;d<l;d+=6+r()*9){const q=6+r()*r()*70,x=lerp(a[0],b[0],d/l),z=lerp(a[1],b[1],d/l),s=brS(x,z)+q,w=brW(x,z);if(abs(w)<16)continue;const c=r();BULBS.push([brX(s,w),2.6+r()*(3+q*.16),brZ(s,w),.5+r()*.45,...(c<.62?[1,.46,.13]:c<.86?[1,.66,.32]:c<.95?[1,.92,.78]:[.45,1,.6])])}}
  {const x=brX(985,-250),z=brZ(985,-250),G=BAYG.far,m=(c,e)=>glow(tint(MAT.lime,c),e*.028),dk=tint(MAT.paint,'#4a4438'),sq=(h,y0,y1,q)=>G.box(x-h,y0,z-h,x+h,y1,z+h,q,'y');sq(16,0,34,m('#cfc3ab',1));sq(10.5,34,82,m('#e4d8bd',4));for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1]])for(const k of[-6.6,-3.3,0,3.3,6.6])G.box(x+(u?u*10.5-.12:k-.55),37,z+(v?v*10.5-.12:k-.55),x+(u?u*10.5+.12:k+.55),78,z+(v?v*10.5+.12:k+.55),dk,'');sq(11.4,82,83.6,m('#f4ead0',9));sq(7.6,83.6,94,m('#f4ead0',12));G.cyl(x,94,z,5.2,4.8,10,12,m('#fff2d4',15));G.cyl(x,104,z,5.6,5.6,.9,12,m('#fff2d4',15));G.cyl(x,104.9,z,4.4,.25,13,12,m('#9fc9a8',9));BULBS.push([x,119,z,1.6,1,.93,.74]);for(const u of[-1,1])for(const v of[-1,1])BULBS.push([x+u*9,86,z+v*9,1.5,1,.86,.55])}
  // ---- the island
  PAINTG.push(()=>{const R=ISLE.r,o=[];for(let i=0;i<40;i++){const a=i/40*TAU;o.push([ISLE.x+sin(a)*R,ISLE.z+cos(a)*R])}flatPoly(S,o,0,.0,tint(MAT.grass,'#b8c49a'));for(let i=0;i<40;i++)quayWall(o[i],o[(i+1)%40])});
  push(ISLE.x,0,ISLE.z,-.55);torchCroc(BAYG.far);pop();
  for(let i=0;i<16;i++){const a=i/16*TAU+r()*.3;push(ISLE.x+sin(a)*37,0,ISLE.z+cos(a)*37);const G=BAYG.far;G.cyl(0,0,0,.3,.2,3,5,MAT.bark);G.ball(0,5.4,0,3.1,8,tint(MAT.hedge,'#b9c98a'),1.1);pop()}
  for(let i=0;i<10;i++){const a=i/10*TAU;HALOS.push([ISLE.x+sin(a)*24,2.6,ISLE.z+cos(a)*24,2.2,...hex('#fff0cc'),0])}}
// The statue out in the bay: the city's own idea of a lady with a torch
function torchCroc(G){const st=tint(MAT.granite,'#d6cbb6'),cu=tint(MAT.copper,'#ffffff',{g:.25}),cd=tint(MAT.copper,'#cfe0d4',{g:.2}),au=tint(MAT.gold,'#ffcf5a'),star=[];for(let i=0;i<22;i++){const a=i/22*TAU,R=i&1?15:21.5;star.push([sin(a)*R,cos(a)*R])}
  for(let i=0;i<22;i++){const a=star[i],b=star[(i+1)%22];G.quad([a[0],0,a[1]],[b[0],0,b[1]],[b[0]*.96,5,b[1]*.96],[a[0]*.96,5,a[1]*.96],st)}flatPoly(G,star.map(p=>[p[0]*.96,p[1]*.96]),0,5,st);
  for(const[w,y0,y1,w1]of[[9,5,7,9],[7.6,7,20,6.2],[7.2,20,22,7.2],[5.6,22,24,5.6]]){for(let k=0;k<4;k++){push(0,0,0,k*PI/2);G.quad([-w,y0,w],[w,y0,w],[w1,y1,w1],[-w1,y1,w1],st);if(y1-y0>8)for(const q of[-1,0,1])G.box(q*3.4-.9,y0+3,w1+.05,q*3.4+.9,y1-2,w1+.9,tint(st,'#8d8778'),'z');pop()}G.quad([-w1,y1,w1],[w1,y1,w1],[w1,y1,-w1],[-w1,y1,-w1],st)}
  // robe with folds, tail, arms, head with a long snout, crown, book and torch
  const B=24,n=28,P=[[4.7,0],[4.5,3],[4.1,8],[3.6,13],[3.3,17],[3.1,20],[2.7,22.4],[1.7,24]],pr=(j,i)=>{const a=i/n*TAU,f=1+.07*sin(a*9+P[j][1]*.25)*(1-P[j][1]/26);return[sin(a)*P[j][0]*f,B+P[j][1],cos(a)*P[j][0]*f*.86]};for(let j=0;j<P.length-1;j++)for(let i=0;i<n;i++)G.quad(pr(j,i),pr(j,i+1),pr(j+1,i+1),pr(j+1,i),i%3?cu:cd);
  G.tube([[0,B+3,-3.4],[1.5,B+1.2,-7],[4.5,B+.8,-9],[7.6,B+1.6,-8.4]],[1.9,1.4,.8,.15],9,cu);G.tube([[0,B+22.6,0],[0,B+25.4,.5]],[1.6,1.5],10,cu);
  push(0,B+27,.6,0,-.06);G.ball(0,0,0,1.95,14,cu,.92);G.tube([[0,-.2,1],[0,-.25,3],[0,-.3,4.9],[0,-.3,5.5]],[1.5,1.12,.92,.5],10,cu);G.tube([[0,-1.15,1],[0,-1.15,4.8]],[1.0,.55],8,cd);for(const s of[-1,1]){G.ball(s*.95,1.35,.9,.72,10,cu);G.ball(s*.42,.52,4.9,.26,7,cu);for(let i=0;i<5;i++)G.cyl(s*(.95-i*.05),-.95,1.7+i*.7,.13,.01,-.42,5,tint(MAT.paint,'#dfe6d8'))}
  for(let i=0;i<7;i++){const a=(i/6-.5)*2.2;G.tube([[sin(a)*1.7,1.3+cos(a)*.5,-.5],[sin(a)*4.3,1.9+cos(a)*3.0,-1.1]],[.34,.03],5,cu)}G.tube([-1.15,-.6,0,.6,1.15].map(a=>[sin(a)*1.95,1.2+cos(a)*.6,-.3]),.42,7,cu);pop();
  G.tube([[-2.6,B+21,.2],[-4.1,B+25,.4],[-4.6,B+30,.9],[-4.7,B+34.4,1.2]],[1.25,1.05,.85,.7],9,cu);G.lathe(-4.7,B+34.2,1.3,sharp([[.3,-1.6],[.42,0],[1.25,1.2],[1.35,1.7],[1.0,1.7]]),12,cu);G.lathe(-4.7,B+35.9,1.3,[[.7,0],[1.05,.8],[.7,2],[.08,3.5]],10,{...au,sig:NIGHTLAMP,c:hex('#ffd27a')});HALOS.push([...wp(-4.7,B+37.6,1.3),7,...hex('#ffc860'),0]);
  G.tube([[2.6,B+21,.2],[4.0,B+17,1.4],[3.4,B+15.2,3.6]],[1.25,1.0,.75],9,cu);push(2.9,B+16.6,4.2,-.35,-.25,.2);G.box(-1.5,-2.2,-.28,1.5,2.2,.28,cd,'');pop()}
