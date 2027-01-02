
// ================================================================ city data that the builders fill in
const CELL=25;let CH=new Map,K=null,BL={},BOXES=[],SOLID=[],STY=[],STYV=[],CARS=[],STEAM=[],TREES=[],FARG=null;
function chunkAt(x,z){const i=floor(x/CELL),j=floor(z/CELL),k=(FARON?'f':'')+i+','+j;let c=CH.get(k);if(!c){c={i,j,far:FARON,base:new Geo,fine:new Geo,glass:new Geo,over:new Geo,cut:new Geo,scr:new Geo,wat:new Geo,pool:new Geo};CH.set(k,c)}return K=c}
const here=(x=0,z=0)=>{const p=wp(x,0,z);return chunkAt(p[0],p[2])};
function place(x,z,ry,fn,y=0){push(x,y,z,ry);here();fn();pop()}
// collision box from local corners; y1 is its height
function solid(x0,z0,x1,z1,y0,y1,kind){const a=[wp(x0,0,z0),wp(x1,0,z0),wp(x1,0,z1),wp(x0,0,z1)],xs=a.map(p=>p[0]),zs=a.map(p=>p[2]),b=X[7];SOLID.push({minX:min(...xs),maxX:max(...xs),minZ:min(...zs),maxZ:max(...zs),minY:b+y0,maxY:b+y1,kind})}
const blk=n=>BL[n]||(BL[n]={w:new Geo(true),t:new Geo});
// ---------------------------------------------------------------- window styles: sizes in metres
function style(n,o){const s={ch:3.6,ww:1.3,wh:1.9,sill:.8,dep:.26,fr:.055,nv:1,nh:2,wall:'brickRed',band:0,gl:0,tint:'#ffffff',blinds:.62,frame:'#d8d4c8',glass:'#c8d4d4',refl:.10,sp:'#8a867c',lit:.12,trim:1,spTex:'deco',...o};
  const lin=c=>hex(c).map(v=>Math.pow(v,2.2)),w=MAT[s.wall]||MAT.matte;STY[n]={id:STYV.length/NS,...s};
  STYV.push([s.ch,s.ww,s.wh,s.sill],[s.dep,s.fr,s.nv,s.nh],[w.l,w.s,s.band,s.gl],[...lin(s.tint),0],[...lin(s.frame),s.blinds],[...lin(s.glass),s.refl],[...lin(s.sp),s.lit],[s.trim,L[s.spTex],0,0])}
const MORE_STYLES=[];
function styles(){
  style('decoT',{ch:3.6,ww:1.4,wh:2.15,sill:.75,dep:.3,wall:'lime',band:1,frame:'#4a4a44',sp:'#aaa79c',nv:1,nh:2,trim:0,glass:'#b9c6c8',refl:.12});
  style('stone2',{ch:4,ww:1.6,wh:2.5,sill:.8,dep:.42,wall:'rustic',nh:3,nv:2,frame:'#3a3a36',trim:0});
  style('prewarR',{ch:3.5,ww:1.25,wh:1.95,sill:.8,dep:.24,wall:'brickDark',trim:2,frame:'#c9c3b2',blinds:.7});
  style('prewarT',{ch:3.6,ww:1.3,wh:2,sill:.8,dep:.26,wall:'brickTan',trim:1,frame:'#3f4a42',blinds:.66});
  style('prewarB',{ch:3.55,ww:1.9,wh:2.05,sill:.75,dep:.28,nv:3,wall:'brickRed',trim:1,frame:'#33302c',blinds:.6,tint:'#efe3da'});
  style('graniteT',{ch:3.8,ww:1.5,wh:1.9,sill:.9,dep:.36,nh:1,wall:'granite',tint:'#e8c8bb',gl:.3,trim:0,frame:'#2b2c2e',glass:'#8b9ba3',refl:.26,blinds:.4,lit:.2});
  style('walkR',{ch:3.15,ww:1,wh:1.75,sill:.75,dep:.2,wall:'brickRed',trim:2,frame:'#e4e0d4',blinds:.8,lit:.08});
  style('walkD',{ch:3.2,ww:1.02,wh:1.8,sill:.72,dep:.2,wall:'brickDark',trim:2,frame:'#d2ccbb',blinds:.8,lit:.08});
  style('walkC',{ch:3.1,ww:1,wh:1.7,sill:.75,dep:.2,wall:'brickRed',tint:'#d9b49a',trim:2,frame:'#2f3a33',blinds:.8,lit:.08});
  style('walkP',{ch:3.2,ww:1.05,wh:1.85,sill:.7,dep:.2,wall:'brickWhite',tint:'#d8c9a8',trim:2,frame:'#5a2f28',blinds:.8,lit:.08});
  style('slab',{ch:3.7,ww:1.42,wh:2.55,sill:.95,dep:.16,nh:1,wall:'plain',tint:'#17191b',gl:.35,band:1,sp:'#26292b',spTex:'plain',frame:'#1d1f21',glass:'#93877a',refl:.24,blinds:.45,lit:.3,trim:0,fr:.05});
  style('terra',{ch:3.8,ww:2.5,wh:2.5,sill:.7,dep:.35,nv:3,nh:2,wall:'precast',tint:'#e9dcc0',band:1,sp:'#b9ad92',frame:'#3d4b45',trim:0,blinds:.5});
  style('loft',{ch:4,ww:1.75,wh:2.75,sill:.65,dep:.35,nv:2,nh:3,wall:'metal',tint:'#d5cfbd',gl:.15,trim:1,frame:'#2e4038',blinds:.4});
  style('loftB',{ch:3.9,ww:2.3,wh:2.4,sill:.8,dep:.26,nv:4,nh:4,wall:'brickTan',tint:'#d8b89c',trim:1,frame:'#2d2f30',blinds:.3});
  style('curtain',{ch:4,ww:1.46,wh:2.95,sill:.05,dep:.07,nh:1,wall:'steel',tint:'#8b949a',gl:.5,band:2,sp:'#5b7484',frame:'#a7afb4',glass:'#a3bcc6',refl:.34,blinds:.22,lit:.2,trim:0,fr:.035});
  style('concrete',{ch:3.7,ww:1.75,wh:2.35,sill:.7,dep:.5,nh:1,wall:'precast',tint:'#e2ded5',frame:'#23272a',glass:'#8b9aa0',refl:.22,blinds:.45,lit:.2,trim:0});
  style('white60',{ch:3,ww:2.1,wh:1.6,sill:.85,dep:.16,nv:3,nh:1,wall:'brickWhite',gl:.1,frame:'#8f959a',trim:1,blinds:.7,lit:.1});
  style('garage',{ch:3.1,ww:4.2,wh:1.5,sill:1.1,dep:.9,nv:1,nh:1,wall:'concrete',frame:'#8a8a86',glass:'#1a1a1a',refl:.02,blinds:0,lit:.7,trim:0,fr:.01});
  style('blankR',{ch:3.5,ww:.9,wh:1.5,sill:.9,dep:.2,wall:'brickRed',tint:'#d6bfae',trim:1,blinds:.7});
  style('blankT',{ch:3.5,ww:.9,wh:1.5,sill:.9,dep:.2,wall:'brickTan',tint:'#d9cdb8',trim:1,blinds:.7});
  style('blankL',{ch:3.6,ww:1.1,wh:1.8,sill:.9,dep:.2,wall:'lime',tint:'#ddd6c6',trim:0,blinds:.7});
  style('shopf',{ch:5,ww:3.6,wh:3.1,sill:.55,dep:.2,nv:3,nh:1,wall:'metal',gl:.1,frame:'#3a3a38',glass:'#c8d4d4',refl:.1,blinds:.12,lit:.8,trim:0,fr:.05});
  style('farB',{ch:3.7,ww:1.5,wh:2,sill:.8,dep:.25,wall:'brickTan',trim:0});style('farG',{ch:3.9,ww:1.6,wh:2.8,sill:.1,dep:.06,wall:'steel',band:2,sp:'#506674',tint:'#8b949a',glass:'#9db4bf',refl:.32,nh:1,frame:'#8b949a',trim:0,blinds:.25});
  for(const f of MORE_STYLES)f()
}
// ---------------------------------------------------------------- walls
const SIDE={S:b=>[b.x0,b.z1,0,b.x1-b.x0],E:b=>[b.x1,b.z1,PI/2,b.z1-b.z0],N:b=>[b.x1,b.z0,PI,b.x1-b.x0],W:b=>[b.x0,b.z0,-PI/2,b.z1-b.z0]};
function onFace(b,side,fn){const[x,z,ry,w]=SIDE[side](b);push(x,0,z,ry);fn(w);pop()}
// one wall: windows in equal bays between two plain margins
function wall(G,w,y0,y1,st,{m=.8,cw=3,tintc,off=0,x0=0}={}){const s=STY[st],W=w-2*m,n=max(1,round(W/cw)),c=W/n,seed=(hash(round(wp(0,0,0)[0]*7),round(wp(0,0,0)[2]*7),round(y0))*97)|0,col={l:0,s:1,c:hex(tintc||'#fff'),g:0,m:0,e:0,i:0,sig:0,ao:1};
  const q=(a,b,u0,u1,cell)=>{const i=G.n,V=[[a,y0,u0,0],[b,y0,u1,0],[b,y1,u1,y1-y0],[a,y1,u0,y1-y0]];for(const[x,y,u,v]of V){const k=G.v(x0+x,y,off,0,0,1,u,v,col);G.M[k*4]=s.id;G.M[k*4+1]=cell;G.M[k*4+2]=seed;G.M[k*4+3]=0}G.ix.push(i,i+1,i+2,i,i+2,i+3)};
  if(cw<=0){q(0,w,0,w,-1);return{n:0,c:0,m:0}}if(m>0){q(0,m,-m,0,-1);q(w-m,w,W,W+m,-1)}q(m,w-m,0,W,c);return{n,c,m,s}}
const plainWall=(G,x0,x1,y0,y1,m,z=0)=>G.quad([x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z],m);
const insetR=(R,i)=>typeof i==='number'?{x0:R.x0+i,x1:R.x1-i,z0:R.z0+i,z1:R.z1-i}:{x0:R.x0+(i.W||0),x1:R.x1-(i.E||0),z0:R.z0+(i.N||0),z1:R.z1-(i.S||0)};
// A building above its ground floor. tiers: [{st, n floors, cw bay, in inset, m margin, piers, face:{side:style}}], party: {side: height hidden by the neighbour}
function mass(o){
  const B=blk(o.b);let R={x0:o.x0,x1:o.x1,z0:o.z0,z1:o.z1},y=o.gh,party=o.party||{};const g0=o.core||R;if(y>0)BOXES.push([g0.x0,0,g0.z0,g0.x1,y,g0.z1,o.alb||[.42,.36,.3]]);if((R.x0>EDGE.x0-31&&R.x1<EDGE.x1+31&&R.z0>EDGE.z0-31&&R.z1<EDGE.z1+31)||o.solid||(FARON&&o.solid!==0))SOLID.push({minX:g0.x0,maxX:g0.x1,minZ:g0.z0,maxZ:g0.z1,minY:-4,maxY:y+o.tiers[0].n*STY[o.tiers[0].st].ch,kind:'building'});const out=[];
  if(o.gf&&y>0)for(const sd of'NSEW'){if((party[sd]||0)>y)continue;onFace(R,sd,w=>wall(B.w,w,0,y,o.gf,{m:.5,cw:STY[o.gf].ww+.9,tintc:o.gfc}))}
  // side walls at street level: shared walls stay plain, block ends get simple shopfronts
  if(!o.gf&&!o.core&&y>0){const wm=MAT[STY[o.tiers[0].st].wall]||MAT.matte;for(const sd in party)if(party[sd]!==undefined)onFace(insetR(R,.02),sd,w=>{plainWall(B.t,0,w,0,y,o.tc?tint(wm,o.tc):wm)})}
  for(const sd of o.ends||'')onFace(insetR(R,.02),sd,w=>wall(B.w,w,0,y,'shopf',{m:.6,cw:STY.shopf.ww+.9,tintc:o.gfc}));
  for(const t of o.tiers){const s=STY[t.st];if(t.in){const Q=insetR(R,t.in);B.t.quad([R.x0,y,R.z1],[R.x1,y,R.z1],[R.x1,y,R.z0],[R.x0,y,R.z0],MAT.tar);parapet(B.t,R,y,o.par||MAT.precast,.9,.3,party);R=Q}
    const h=t.n*s.ch,y1=y+h;for(const sd of'NSEW'){const st=t.face?.[sd]||t.st;onFace(R,sd,w=>{const pr=party[sd]!==undefined;if(pr){wall(B.w,w,y,y1,st,{m:t.pm??w*.3,cw:t.pcw??4,tintc:o.tc})}
        else{const S=STY[st];const f=wall(B.w,w,y,y+t.n*S.ch>y1-.01||S.ch===s.ch?y1:y1,st,{m:t.m??.8,cw:t.cw||3,tintc:o.tc});f.w=w;f.y=y;f.y1=y1;f.sd=sd;if(t.piers&&f.n)piers(B.t,f,t.piers);if(t.sills&&f.n)sillsOn(B.t,f,t.sills,t.ac)}})}
    BOXES.push([R.x0,y,R.z0,R.x1,y1,R.z1,o.alb||[.42,.36,.3]]);out.push({R:{...R},y0:y,y1});y=y1}
  B.t.quad([R.x0,y,R.z1],[R.x1,y,R.z1],[R.x1,y,R.z0],[R.x0,y,R.z0],MAT.tar);if(o.par!==0)parapet(B.t,R,y,o.par||MAT.precast,o.ph||1.1,.32,{});
  return{R,top:y,tiers:out,t:B.t,w:B.w}}
function parapet(G,R,y,m,h=1.1,t=.3,party={}){for(const sd of'NSEW'){if((party[sd]||0)>=y)continue;onFace(R,sd,w=>{G.box(-.02,y,-t,w+.02,y+h,.02,m,'xXy');G.box(-.04,y+h,-t-.05,w+.04,y+h+.1,.07,MAT.lime,'xXy')})}}
// upright ribs between bays
function piers(G,f,p){const step=p.every||1;for(let i=0;i<=f.n;i+=step){const x=f.m+i*f.c,w=p.w||.6;G.box(x-w/2,f.y+(p.y0||0),0,x+w/2,f.y1+(p.up||0),p.d||.3,p.mt||MAT.lime,'zy');if(p.cap)G.box(x-w/2-.05,f.y1+(p.up||0),0,x+w/2+.05,f.y1+(p.up||0)+.35,(p.d||.3)+.06,p.mt||MAT.lime,'z')}}
// real sills and window air conditioners on the lower floors, where the eye can judge the depth
function sillsOn(G,f,rows,ac=0){const s=f.s,mt=MAT.lime;for(let r=0;r<rows;r++){const y=f.y+r*s.ch;if(y+s.ch>f.y1+.01)break;for(let i=0;i<f.n;i++){const x=f.m+(i+.5)*f.c,hw=s.ww/2;G.box(x-hw-.12,y+s.sill-.16,0,x+hw+.12,y+s.sill,.11,mt,'z');if(s.trim>1)G.box(x-hw-.12,y+s.sill+s.wh,0,x+hw+.12,y+s.sill+s.wh+.24,.07,mt,'z');
    if(ac&&hash(i*3+r*17,round(f.w*9),r)<ac){const w=.33,yy=y+s.sill+.01;G.box(x-w,yy,-.05,x+w,yy+.42,.4,tint(MAT.metal,'#cfcdc4'),'z');G.box(x-w+.05,yy+.06,.4,x+w-.05,yy+.36,.41,tint(MAT.ribbed,'#8d8c86'),'z')}}}}
// cornice with brackets, on chosen sides
function cornice(G,R,y,{h=1.4,d=.95,m=MAT.lime,sides='NSEW',step=.9,br=1}={}){const p=[[0,0],[.1,0],[.1,h*.16],[.2,h*.22],[.2,h*.5],[d*.72,h*.62],[d*.78,h*.62],[d*.78,h*.74],[d,h*.92],[d,h],[0,h+.12]];G.band(R,y,p,m,sides);
  if(br)for(const sd of sides)onFace(R,sd,w=>{const n=round(w/step);for(let i=0;i<n;i++){const x=(i+.5)*w/n;G.box(x-.11,y+h*.26,.18,x+.11,y+h*.6,d*.66,m,'zY');G.box(x-.09,y+h*.12,.18,x+.09,y+h*.26,d*.36,m,'zY')}})}
const belt=(G,R,y,sides='NSEW',m=MAT.lime,h=.4,d=.18)=>G.band(R,y,[[0,0],[d*.6,0],[d*.6,h*.4],[d,h*.55],[d,h*.9],[0,h]],m,sides);

// ---------------------------------------------------------------- things on roofs
function waterTower(G,x,y,z,s=1,ry=.3){push(x,y,z,ry,0,0,s);const ir=tint(MAT.iron,'#3a3532'),w=1.35;for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]])G.box(a*w-.09,0,b*w-.09,a*w+.09,3.4,b*w+.09,ir,'y');
  for(const[a,b]of[[-1,1],[1,1]]){G.bar([-w,.3,b*w*a],[w,3.1,b*w*a],.035,ir,4);G.bar([w,.3,b*w*a],[-w,3.1,b*w*a],.035,ir,4)}for(const a of[-1,1]){G.bar([a*w,.3,-w],[a*w,3.1,w],.035,ir,4)}G.box(-1.75,3.4,-1.75,1.75,3.62,1.75,ir);
  G.cyl(0,3.62,0,1.72,1.6,3.7,18,tint(MAT.wood,'#c9b59c'));for(let i=0;i<6;i++)G.cyl(0,3.9+i*.58,0,1.745-i*.018,1.743-i*.018,.05,18,ir);G.cyl(0,7.32,0,1.86,.06,1.25,18,tint(MAT.wood,'#8d7a66'));G.bar([1.75,0,.3],[1.7,7.3,.3],.05,ir,5);pop()}
function acBox(G,x,y,z,w=2.4,d=1.6,h=1.5){const m=tint(MAT.metal,'#b9b9b3');G.box(x-w/2,y+.25,z-d/2,x+w/2,y+h,z+d/2,m,'y');G.box(x-w/2+.1,y+.4,z-d/2-.01,x+w/2-.1,y+h-.2,z+d/2+.01,tint(MAT.ribbed,'#77777a'),'yYxX');G.cyl(x-w*.22,y+h,z,.42,.42,.18,10,tint(MAT.metal,'#8b8b88'),1);G.cyl(x+w*.22,y+h,z,.42,.42,.18,10,tint(MAT.metal,'#8b8b88'),1);G.box(x-w/2+.1,y,z-.1,x+w/2-.1,y+.25,z+.1,MAT.iron,'y')}
function ventPipe(G,x,y,z,h=1.2,r=.16){const m=tint(MAT.metal,'#a5a5a0');G.cyl(x,y,z,r,r,h,8,m);G.cyl(x,y+h,z,r*2,r*1.1,.22,8,m,1)}
function bulkhead(G,x,y,z,w=3,d=4,h=2.8,m=MAT.brickDark){G.box(x-w/2,y,z-d/2,x+w/2,y+h,z+d/2,m,'y');G.box(x-w/2-.08,y+h,z-d/2-.08,x+w/2+.08,y+h+.14,z+d/2+.08,MAT.tar,'y');G.quad([x-.45,y,z+d/2+.01],[x+.45,y,z+d/2+.01],[x+.45,y+2.1,z+d/2+.01],[x-.45,y+2.1,z+d/2+.01],tint(MAT.metal,'#5a3f36'))}
function chimney(G,x,y,z,h=2.2,m=MAT.brickRed){G.box(x-.45,y,z-.45,x+.45,y+h,z+.45,m,'y');G.box(x-.52,y+h,z-.52,x+.52,y+h+.12,z+.52,MAT.lime,'y');for(const a of[-.2,.2])G.cyl(x+a,y+h+.1,z,.12,.1,.4,8,tint(MAT.matte,'#a8583c'))}
function roofKit(b,seed,o={}){const G=b.t,r=rng(seed),{x0,x1,z0,z1}=b.R,y=b.top,w=x1-x0,d=z1-z0,p=(a,c)=>[x0+w*a,z0+d*c];if(o.tower)for(const[a,c,s]of o.tower){const[q,e]=p(a,c);waterTower(G,q,y,e,s||1,r()*2)}if(o.bulk!==0){const[q,e]=p(.35+r()*.3,.4+r()*.2);bulkhead(G,q,y,e,3+r()*2,4+r()*2,2.7+r()*1.2,o.bm||MAT.brickDark)}
  for(let i=0;i<(o.ac??3);i++){const[q,e]=p(.12+r()*.76,.12+r()*.76);acBox(G,q,y,e,1.8+r()*1.4,1.4+r(),1.2+r()*.8)}for(let i=0;i<(o.vents??4);i++){const[q,e]=p(.08+r()*.84,.08+r()*.84);ventPipe(G,q,y,e,.7+r()*1.2,.1+r()*.1)}}
// ---------------------------------------------------------------- fire escape on the current face: x centre, floors at y0 + k*ch
function fireEscape(G,x,y0,ch,n,w=3.1,d=1.05){const m=MAT.iron,hw=w/2,H=.95;
  const barBoth=(x0,y,z0,x1,z1,t=.016)=>{const dx=x1-x0,dz=z1-z0,l=hypot(dx,dz)||1,k=max(1,round(l/.2));for(let i=0;i<=k;i++){const a=x0+dx*i/k,c=z0+dz*i/k,ux=dx/l*t,uz=dz/l*t;G.quad([a-ux,y,c-uz],[a+ux,y,c+uz],[a+ux,y+H,c+uz],[a-ux,y+H,c-uz],m);G.quad([a+ux,y,c+uz],[a-ux,y,c-uz],[a-ux,y+H,c-uz],[a+ux,y+H,c+uz],m)}};
  for(let k=0;k<n;k++){const y=y0+k*ch,L0=x-hw,R1=x+hw,hx=k&1?[L0+.1,L0+.8]:[R1-.8,R1-.1]; // stair opening alternates
    G.box(L0,y-.05,d-.05,R1,y+.02,d,m);G.box(L0,y-.05,0,L0+.05,y+.02,d,m,'z');G.box(R1-.05,y-.05,0,R1,y+.02,d,m,'z');
    for(let i=0;i<9;i++){const z=.08+i*(d-.12)/9;G.box(L0,y-.02,z,R1,y+.01,z+.05,m,'xXzZ')}
    G.box(L0,y+H,d-.045,R1,y+H+.04,d-.005,m,'');G.box(L0,y+H,0,L0+.04,y+H+.04,d,m,'z');G.box(R1-.04,y+H,0,R1,y+H+.04,d,m,'z');barBoth(L0+.02,y,d-.025,R1-.02,d-.025);barBoth(L0+.02,y,.1,L0+.02,d-.1);barBoth(R1-.02,y,.1,R1-.02,d-.1);
    for(const sx of[L0+.3,R1-.3])G.bar([sx,y-.05,d-.1],[sx,y-.75,.02],.022,m,4);
    if(k<n-1){const dir=k&1?1:-1,a=[k&1?L0+.45:R1-.45,y,.33],b=[k&1?R1-.45:L0+.45,y+ch,.33];for(const z of[.16,.62]){G.quad([a[0],a[1],z],[b[0],b[1],z],[b[0],b[1]+.16,z],[a[0],a[1]+.16,z],m);G.quad([b[0],b[1],z],[a[0],a[1],z],[a[0],a[1]+.16,z],[b[0],b[1]+.16,z],m);G.bar([a[0],a[1]+.95,z],[b[0],b[1]+.95,z],.014,m,4)}
      const t=11;for(let i=1;i<t;i++){const u=i/t,cx=lerp(a[0],b[0],u),cy=lerp(a[1],b[1],u);G.box(cx-.1,cy+.05,.16,cx+.1,cy+.07,.62,m,'xXzZ')}}}
  // drop ladder in its raised position, clear of the shop signs
  const lx=x+hw-.45;for(const s of[-.2,.2])G.bar([lx+s,y0-.6,d-.12],[lx+s,y0+1.95,d-.12],.02,m,4);for(let i=0;i<8;i++)G.bar([lx-.2,y0-.48+i*.32,d-.12],[lx+.2,y0-.48+i*.32,d-.12],.013,m,4)}

// ================================================================ ground floors. Local space of a face: x along the wall, y up, z out to the street
// glass pane with a slim frame
function pane(x0,y0,x1,y1,z,fm,t=.05,d=.07){K.glass.quad([x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z],MAT.glass);if(fm){const G=K.base;G.box(x0,y0,z-d/2,x1,y0+t,z+d/2,fm,'xXy');G.box(x0,y1-t,z-d/2,x1,y1,z+d/2,fm,'xXY');G.box(x0,y0+t,z-d/2,x0+t,y1-t,z+d/2,fm,'yY');G.box(x1-t,y0+t,z-d/2,x1,y1-t,z+d/2,fm,'yY')}}
function glassDoor(x,w,h,z,fm,o={}){const G=K.base,F=K.fine;pane(x+.02,.03,x+w-.02,h,z,fm,.09,.05);G.box(x+.11,.12,z-.02,x+w-.11,.34,z+.028,fm,'xXyYz');F.bar([x+.16,1.05,z+.07],[x+w-.16,1.05,z+.07],.018,MAT.chrome,6);F.box(x+.16,1.03,z,x+.2,1.07,z+.07,MAT.chrome);F.box(x+w-.2,1.03,z,x+w-.16,1.07,z+.07,MAT.chrome);if(o.push!==0)K.over.pic(o.pull?'pull':'push',x+w*.5-.11,1.16,x+w*.5+.11,1.26,z+.012);if(o.hours)K.over.pic('hours',x+.18,1.36,x+.5,1.76,z+.012)}
// room shell with lit ceiling; everything inside is drawn with steady indoor light
function room(x0,x1,h,D,o={}){const G=K.base,i=o.i||.55,z=o.zf??-.02,A=m=>inn(m,i),c=o.wall||'#e6dfcf',W=A(tint(o.wm||MAT.matte,c)),fl=A(o.floor||MAT.tiles);
  const fy=.01+.008*abs(wdir(0,0,1)[0]);G.quad([x0,fy,z],[x1,fy,z],[x1,fy,-D],[x0,fy,-D],fl,0,[1,1,.6,.6]);G.quad([x0,h,-D],[x1,h,-D],[x1,h,z],[x0,h,z],o.ceil||{...A(MAT.ceil),i:min(1,i*1.5)},0,[.7,.7,1,1]);
  G.quad([x0,0,-D],[x1,0,-D],[x1,h,-D],[x0,h,-D],W,0,[.6,.6,.9,.9]);G.quad([x0,0,z],[x0,0,-D],[x0,h,-D],[x0,h,z],W,0,[.8,.55,.85,1]);G.quad([x1,0,-D],[x1,0,z],[x1,h,z],[x1,h,-D],W,0,[.55,.8,1,.85])}
const ipic=(n,x0,y0,x1,y1,z,i=.62,o={})=>K.base.pic(n,x0,y0,x1,y1,z,{i,...o});
// goods on a side wall of a room: sd -1 left wall, +1 right wall
function sidePic(n,x,sd,z0,z1,y0,y1,i=.55){const r=UVR[n],m={l:r.l,s:1,c:[1,1,1],g:0,m:0,e:0,i,sig:0,ao:1},u=[r.u0,r.v0,r.u1,r.v1];sd<0?K.base.quad([x,y0,z1],[x,y0,z0],[x,y1,z0],[x,y1,z1],m,u):K.base.quad([x,y0,z0],[x,y0,z1],[x,y1,z1],[x,y1,z0],m,u)}
const ibox=(x0,y0,z0,x1,y1,z1,m,i=.55,G=K.fine)=>G.box(x0,y0,z0,x1,y1,z1,inn(m,i),'y',.6);
// canvas awning, optionally striped, with a printed valance
function awning(x0,x1,y,o){const G=K.base,d=o.d||1.15,dr=o.drop||.62,v=.27,n=o.c2?max(3,round((x1-x0)/.42)):1,A=[y,.06],B=[y-dr,d];const ms=[tint(MAT.canvas,o.c),tint(MAT.canvas,o.c2||o.c)];
  for(let i=0;i<n;i++){const a=lerp(x0,x1,i/n),b=lerp(x0,x1,(i+1)/n),m=ms[i&1];G.quad([a,B[0],B[1]],[b,B[0],B[1]],[b,A[0],A[1]],[a,A[0],A[1]],m);G.quad([b,B[0]-.012,B[1]-.012],[a,B[0]-.012,B[1]-.012],[a,A[0]-.02,A[1]],[b,A[0]-.02,A[1]],m,0,[.5,.5,.34,.34]);if(!o.val){G.quad([a,B[0]-v,B[1]],[b,B[0]-v,B[1]],[b,B[0],B[1]],[a,B[0],B[1]],m)}G.quad([b,B[0]-v,B[1]-.008],[a,B[0]-v,B[1]-.008],[a,B[0],B[1]-.008],[b,B[0],B[1]-.008],m,0,[.55,.55,.5,.5])}
  if(o.val){G.quad([x0,B[0]-v,B[1]],[x1,B[0]-v,B[1]],[x1,B[0],B[1]],[x0,B[0],B[1]],ms[0]);const r=UVR[o.val].r,W=min(x1-x0-.1,v*.98*r),cx=(x0+x1)/2;G.pic(o.val,cx-W/2,B[0]-v+.006,cx+W/2,B[0]-.006,B[1]+.004)}
  for(const x of[x0,x1]){const s=x===x0?-1:1,m=ms[0];const t=[[x,B[0]-v,B[1]],[x,B[0],B[1]],[x,A[0],A[1]]];const i=G.n;for(const p of t)G.v(...p,s,0,0,p[2],p[1],m);for(const p of t)G.v(...p,-s,0,0,p[2],p[1],m,.6);s>0?(G.tri(i,i+2,i+1),G.tri(i+3,i+4,i+5)):(G.tri(i,i+1,i+2),G.tri(i+3,i+5,i+4));K.fine.bar([x-s*.03,B[0]-.02,B[1]-.02],[x-s*.03,A[0]-.55,.02],.015,tint(MAT.steel,'#999'),5)}}
// a shop front between x0 and x1
function shop(x0,x1,H,o){here((x0+x1)/2,.5);const G=K.base,F=K.fine,fm=o.frame||MAT.steel,pw=.28,sur=o.sur||tint(MAT.paint,'#2c2b29'),a=x0+pw,b=x1-pw,z=-.16,hb=o.bulk??.5,ht=o.ht||2.72,hs=o.hs||3.32,sh=.86,D=o.D||4.6,dw=o.dd?1.8:.98;
  // surround, sign board, wall above
  for(const[p,q]of[[x0,a],[b,x1]])G.box(p===x0?p+.012:p,0,z-.1,q===x1?q-.012:q,hs,.07,sur,'yYz');G.box(x0+.012,hs,-.3,x1-.012,hs+sh,.1,sur,'z');const sw=min(x1-x0-.2,(sh-.12)*UVR[o.sign].r),sx=(x0+x1)/2,s2=sw/UVR[o.sign].r;G.box(sx-sw/2-.04,hs+sh/2-s2/2-.04,.1,sx+sw/2+.04,hs+sh/2+s2/2+.04,.15,tint(MAT.metal,'#3a3a38'),'z');G.pic(o.sign,sx-sw/2,hs+sh/2-s2/2,sx+sw/2,hs+sh/2+s2/2,.156,{g:.2});
  if(H>hs+sh)plainWall(G,x0,x1,hs+sh,H,o.over||MAT.lime);if(o.noroom)G.quad([x0,.022,.02],[x1,.022,.02],[x1,.022,z+.05],[x0,.022,z+.05],MAT.granite);
  // sign lamps
  if(o.lamps)for(let i=0;i<o.lamps;i++){const x=lerp(x0+.7,x1-.7,o.lamps>1?i/(o.lamps-1):.5);F.tube([[x,hs+sh+.05,.02],[x,hs+sh+.32,.2],[x,hs+sh+.3,.5],[x,hs+sh+.16,.6]],.018,6,MAT.iron);F.cyl(x,hs+sh,.62,.16,.05,.16,9,tint(MAT.metal,'#20332b'))}
  // door position
  const dx=o.nodoor?b+9:o.door==='l'?a+.12:o.door==='r'?b-dw-.12:(a+b-dw)/2,segs=[];const add=(p,q)=>{const n=max(1,round((q-p)/(o.bay||1.7)));for(let i=0;i<n;i++)segs.push([lerp(p,q,i/n),lerp(p,q,(i+1)/n)])};if(o.nodoor)add(a,b);else{if(dx-a>.3)add(a,dx-.06);if(b-(dx+dw)>.3)add(dx+dw+.06,b)}
  const bm=o.bm||tint(MAT.paint,'#3a3936');for(const[p,q]of segs){G.box(p,0,z-.12,q,hb,z+.06,bm,'yzxX');G.box(p,hb,z-.16,q,hb+.05,z+.1,fm,'zxX');pane(p,hb+.05,q,ht,z,fm);pane(p,ht,q,hs,z,fm,.04)}
  if(o.nodoor);else{for(const x of[dx-.06,dx+dw])G.box(x,0,z-.05,x+.06,hs,z+.06,fm,'yY');if(o.dd){glassDoor(dx,dw/2,2.3,z,fm,{hours:1});glassDoor(dx+dw/2,dw/2,2.3,z,fm)}else glassDoor(dx,dw,2.3,z,fm,{hours:1});pane(dx,2.32,dx+dw,hs,z,fm,.04);G.box(dx-.02,-.01,z-.1,dx+dw+.02,.025,.02,MAT.steel,'yzxX')}
  if(o.aw)awning(x0+.05,x1-.05,hs-.02,o.aw);
  // roll-down shutter: housing over the glass, or closed on one side
  if(o.box!==0){G.box(a,hs-.3,z+.03,b,hs-.02,.1,tint(MAT.metal,'#8f918f'),'z');F.box(a,hs-.34,z+.05,b,hs-.3,z+.09,MAT.steel,'z');for(const x of[a,b-.05])F.box(x,0,z+.03,x+.05,hs-.3,z+.1,tint(MAT.steel,'#9a9c9c'),'z')}
  // lettering and neon
  const big=segs.slice().sort((p,q)=>(q[1]-q[0])-(p[1]-p[0]))[0],wx=o.wx??0,wseg=segs[wx]||big;if(o.win){const r=UVR[o.win].r,ww=min(wseg[1]-wseg[0]-.2,1.75),hh=ww/r,cx=(wseg[0]+wseg[1])/2;K.over.pic(o.win,cx-ww/2,1.5,cx+ww/2,1.5+hh,z+.012)}
  (o.neon||[]).forEach(([n,i,y,w])=>{const s=segs[i<0?segs.length+i:i],cx=(s[0]+s[1])/2,ww=w||.75,hh=ww/UVR[n].r;K.over.pic(n,cx-ww/2,y,cx+ww/2,y+hh,z-.05,{e:1})});
  if(!o.noroom)room(x0+.05,x1-.05,hs-.05,D,{zf:z,...o.room});if(o.inside&&!o.noroom)o.inside(x0+.1,x1-.1,-D,z-.1,hs-.05);return{segs,dx,dw}}
// counter with a glass case on top
function counter(x0,x1,z0,z1,h,m,pic,i=.6){const G=K.base;G.box(x0,0,z0,x1,h,z1,inn(m,i),'yz',.55);G.box(x0-.04,h,z0-.04,x1+.04,h+.05,z1+.04,inn(tint(MAT.marble,'#d8d2c4'),i),'y');if(pic){G.box(x0+.1,h+.05,z0+.02,x1-.1,h+.42,z1-.02,inn(MAT.steel,i*.8),'yZ');const r=UVR[pic],w=x1-x0-.2,k=max(1,round(w/(.37*r.r)));for(let j=0;j<k;j++)G.pic(pic,x0+.1+w*j/k,h+.05,x0+.1+w*(j+1)/k,h+.42,z1-.015,{i:.9,g:.4})}}
const till=(x,y,z)=>{ibox(x-.18,y,z-.2,x+.18,y+.12,z+.2,tint(MAT.paint,'#33363a'));K.fine.pic('screen',x-.16,y+.14,x+.16,y+.36,z+.1,{i:.9})};
function stool(x,z,h=.72,c='#7a1f1a'){const F=K.fine;F.cyl(x,h,z,.18,.18,.06,10,inn(tint(MAT.paint,c),.6),1);F.cyl(x,0,z,.03,.03,h,6,inn(MAT.steel,.6));F.cyl(x,0,z,.17,.14,.03,10,inn(MAT.steel,.6),1)}
function table(x,z,r=.34){const F=K.fine;F.cyl(x,.72,z,r,r,.035,14,inn(tint(MAT.wood,'#d9b58c'),.65),1);F.cyl(x,0,z,.035,.035,.72,6,inn(MAT.iron,.6));F.cyl(x,0,z,.2,.16,.03,10,inn(MAT.iron,.6),1)}
function pendant(x,y,z,c='#222'){const F=K.fine;F.bar([x,y,z],[x,y-.55,z],.008,inn(MAT.dark,.4),4);F.cyl(x,y-.75,z,.17,.05,.2,10,inn(tint(MAT.paint,c),.6));F.ball(x,y-.73,z,.07,8,glow(tint(MAT.matte,'#ffe2b0'),1))}
const INS={
  deli(x0,x1,b,f,h){ipic('g_drinks',x0,0.05,lerp(x0,x1,.5),2.5,b+.03,.75);ipic('g_snacks',lerp(x0,x1,.5),.05,x1,2.5,b+.03,.65);sidePic('g_snacks',x0+.02,-1,b,f,0.05,2.3);counter(x1-1.9,x1-.4,b+1,b+1.7,1,tint(MAT.paint,'#7b1712'),'g_cakes');till(x1-1.1,1.47,b+1.3);const m=(x0+x1)/2-.4;for(let z=b+1.4;z<f-1.1;z+=1.45){ibox(m-1.3,0,z-.25,m+.4,1.45,z+.25,tint(MAT.metal,'#c8c5ba'),.5,K.base);K.base.pic('g_snacks',m-1.3,.05,m+.4,1.4,z+.255,{i:.62});}},
  pizza(x0,x1,b,f,h){const G=K.base;counter(x0+.3,x1-1.3,b+1.5,b+2.25,1,tint(MAT.tiles,'#c8261d'),'g_pizzas');till(x1-1.7,1.05,b+1.9);ibox(x0+.5,.3,b+.05,x0+2.6,2,b+.95,MAT.steel,.6,G);ibox(x0+.7,1,b+.95,x0+2.4,1.35,b+.97,tint(MAT.matte,'#ff9a3c'),1,G);for(let k=0,n=max(1,floor((x1-x0-3)/2));k<n;k++)G.pic(k&1?'mb_pies':'mb_pizza',x0+3+k*2,1.95,x0+4.85+k*2,1.95+1.85/UVR.mb_pizza.r,b+.09,{i:.95});table(x1-.8,f-.7);table(x1-.8,f-1.8);stool(x1-1.35,f-.7,.46);stool(x1-.35,f-1.2,.46);if(f-b>6)for(const[x,z]of[[1.2,1],[3.6,1.2],[1.1,3],[3.5,3.2],[6,3.1]]){table(x0+x,f-z,.38);stool(x0+x-.55,f-z+.1,.46);stool(x0+x+.55,f-z-.1,.46)}},
  coffee(x0,x1,b,f,h){const G=K.base;G.quad([x0,0,b+.02],[x1,0,b+.02],[x1,h,b+.02],[x0,h,b+.02],inn(tint(MAT.wood,'#b98a5e'),.5));counter(x0+.5,x1-1.5,b+1.3,b+2,1.02,tint(MAT.wood,'#8a5c3a'),'g_cakes');ibox(x0+1,1.5,b+1.4,x0+1.9,1.95,b+1.85,MAT.chrome,.8);till(x1-1.9,1.5,b+1.6);{const c=(x0+x1)/2-.4;[-2.05,0,2.05].forEach((o,k)=>G.pic(k===1?'mb_food':'mb_coffee',c+o-.95,1.95,c+o+.95,1.95+1.9/UVR.mb_food.r,b+.05,{i:.95}))}for(let i=0;i<4;i++)pendant(lerp(x0+.8,x1-1.8,i/3),h,b+1.7);for(const x of[x0+.8,x1-.9]){table(x,f-.6);stool(x-.5,f-.55,.46,'#3a2a20');stool(x+.5,f-.75,.46,'#3a2a20')}},
  pharm(x0,x1,b,f,h){ipic('g_meds',x0,.05,lerp(x0,x1,.5),2.6,b+.03,.8);ipic('g_meds',lerp(x0,x1,.5),.05,x1,2.6,b+.03,.8);sidePic('g_meds',x0+.02,-1,b,f,.05,2.3,.7);for(let i=0;i<3;i++){const x=lerp(x0+1.6,x1-1.6,i/2);K.base.box(x-.7,0,b+1.6,x+.7,1.5,b+2.2,inn(tint(MAT.paint,'#e8eaea'),.6),'yz');K.base.pic(i&1?'g_snacks':'g_meds',x-.7,.05,x+.7,1.45,b+2.21,{i:.75})}counter(x1-2,x1-.4,f-1.6,f-1,1,tint(MAT.paint,'#12386e'));till(x1-1.2,1.05,f-1.3)},
  bank(x0,x1,b,f,h){const G=K.base;counter(x0+.4,x1-.4,b+1,b+1.6,1.1,tint(MAT.marble,'#c9b48e'));for(let x=x0+.8;x<x1-.8;x+=1.5){G.box(x,1.15,b+1.25,x+.05,2.1,b+1.3,inn(MAT.brass,.7));K.fine.pic('screen',x+.5,1.2,x+.95,1.5,b+1.1,{i:.8})}G.box(x0+.4,2.1,b+1.24,x1-.4,2.17,b+1.32,inn(MAT.brass,.7));G.pic('mural',lerp(x0,x1,.25),2.3,lerp(x0,x1,.75),2.3+(x1-x0)*.25,b+.04,{i:.6});for(let i=0;i<3;i++){const x=lerp(x0+1,x1-1,i/2);K.fine.cyl(x,0,f-1.4,.035,.035,.95,6,inn(MAT.brass,.7));K.fine.ball(x,.98,f-1.4,.05,8,inn(MAT.brass,.7));if(i<2)K.fine.tube([[x,.9,f-1.4],[lerp(x,lerp(x0+1,x1-1,(i+1)/2),.5),.72,f-1.4],[lerp(x0+1,x1-1,(i+1)/2),.9,f-1.4]],.02,5,inn(tint(MAT.matte,'#7a1420'),.6))}},
  clean(x0,x1,b,f,h){ipic('g_clothes',x0,.4,x1,2.6,b+.04,.7);const z=b+1;K.base.pic('g_clothes',x0+.3,.55,x1-1.4,2.35,z,{i:.62});counter(x0+.3,x1-1.2,f-1.7,f-1.1,1.05,tint(MAT.paint,'#dfe6ee'));till(x0+1,1.1,f-1.4);for(let i=0;i<3;i++)ibox(x1-2.2+i*.02,1.1+i*.09,f-1.6,x1-1.8,1.18+i*.09,f-1.25,tint(MAT.matte,'#eef3f8'),.7)},
  shoe(x0,x1,b,f,h){ipic('g_shoes',x0,.05,x1,2.6,b+.04,.62);sidePic('g_shoes',x0+.02,-1,b,f,.05,2.3);counter(x0+.4,x1-1.4,b+1.1,b+1.7,1.05,tint(MAT.wood,'#7b4f30'));till(x0+1,1.1,b+1.4);ibox(x1-1.2,0,f-1.5,x1-.3,.5,f-.7,tint(MAT.wood,'#6d432a'),.55,K.base);ibox(x1-1.1,.5,f-1.5,x1-.4,1,f-1,tint(MAT.paint,'#7a1f1a'));ibox(x1-1.1,1,f-1.5,x1-.4,1.7,f-1.35,tint(MAT.paint,'#7a1f1a'));for(const s of[-.15,.15])ibox(x1-.8+s,.5,f-.85,x1-.7+s,.72,f-.72,MAT.brass)},
  tailor(x0,x1,b,f,h){ipic('g_clothes',x0,.3,x1,2.5,b+.04,.6);ibox(x0+.4,0,f-1.6,x1-1.6,.9,f-.9,tint(MAT.wood,'#6b4a30'),.55,K.base);const r=rng(7);for(let i=0;i<7;i++){const x=x0+.6+i*.32;push(x,.98+(i%2)*.09,f-1.25,0,PI/2);K.fine.cyl(0,-.3,0,.075,.075,.6,9,inn(tint(MAT.canvas,pick(r,['#24303f','#7a2430','#3e5a46','#a3a9b0','#5b4a3c','#c9b48a'])),.65),3);pop()}},
  bar(x0,x1,b,f,h){ipic('g_liquor',x0+.4,1.1,x1-.4,2.5,b+.05,.7);K.base.quad([x0,0,b+.02],[x1,0,b+.02],[x1,h,b+.02],[x0,h,b+.02],inn(tint(MAT.wood,'#5a3422'),.4));counter(x0+.5,x1-.8,b+1.1,b+1.7,1.1,tint(MAT.wood,'#5e3420'));for(let x=x0+.9;x<x1-1;x+=.75)stool(x,b+2.15,.76,'#5a1a14');for(let i=0;i<3;i++)pendant(lerp(x0+1,x1-1,i/2),h,b+1.4,'#1f4a34')},
  wash(x0,x1,b,f,h){ipic('g_washers',x0,.05,x1,2.05,b+.04,.8);sidePic('g_washers',x0+.02,-1,b,f,.05,2);ibox(lerp(x0,x1,.3),.75,b+1.8,lerp(x0,x1,.75),.82,b+2.6,tint(MAT.paint,'#e8eaea'),.7,K.base);for(const x of[.32,.73])ibox(lerp(x0,x1,x)-.03,0,b+2.1,lerp(x0,x1,x)+.03,.75,b+2.3,MAT.steel,.6)},
  books(x0,x1,b,f,h){ipic('g_books',x0,.05,lerp(x0,x1,.5),2.8,b+.04,.6);ipic('g_books',lerp(x0,x1,.5),.05,x1,2.8,b+.04,.6);sidePic('g_books',x0+.02,-1,b,f,.05,2.6);sidePic('g_books',x1-.02,1,b,f,.05,2.6);const r=rng(5);for(const x of[.3,.7]){const c=lerp(x0,x1,x);ibox(c-.7,0,f-1.5,c+.7,.75,f-.7,tint(MAT.wood,'#8a6240'),.55,K.base);for(let i=0;i<9;i++)for(let k=0;k<1+r()*4;k++){const X0=c-.6+(i%5)*.26,Z=f-1.35+floor(i/5)*.3;ibox(X0,.75+k*.04,Z,X0+.2,.785+k*.04,Z+.26,tint(MAT.matte,pick(r,['#7a1f1a','#22416b','#2d5a3a','#c9b27a','#a8541f'])),.7)}}},
  optic(x0,x1,b,f,h){for(let i=0;i<5;i++){const y=.7+i*.38;K.base.box(x0+.3,y,b+.05,x1-.3,y+.03,b+.28,inn(tint(MAT.paint,'#fff'),.9));for(let x=x0+.5;x<x1-.5;x+=.42){for(const s of[-.045,.045])K.fine.quad([x+s-.035,y+.04,b+.2],[x+s+.035,y+.04,b+.2],[x+s+.035,y+.1,b+.2],[x+s-.035,y+.1,b+.2],inn(tint(MAT.paint,hash(round(x*9),i)<.5?'#1c1c1c':'#7a4a22'),.6))}}counter(x0+.6,x1-1.5,f-1.7,f-1.1,.95,tint(MAT.paint,'#dcdcd8'))},
  noodle(x0,x1,b,f,h){const G=K.base;counter(x0+.4,x1-.7,b+1.3,b+1.9,1.05,tint(MAT.tiles,'#861417'));for(let x=x0+.8;x<x1-1;x+=.7)stool(x,b+2.3,.7,'#861417');for(let i=0;i<4;i++){const x=lerp(x0+.7,x1-.7,i/3);K.fine.ball(x,h-.45,f-.7,.2,10,glow(tint(MAT.matte,'#e8301c'),.55),.8);K.fine.bar([x,h,f-.7],[x,h-.3,f-.7],.008,inn(MAT.dark),4)}ibox(x0+.6,.9,b+.05,x1-1,1.1,b+.8,MAT.steel,.6,G);G.quad([x0,1.1,b+.03],[x1,1.1,b+.03],[x1,2.4,b+.03],[x0,2.4,b+.03],inn(MAT.tiles,.65))},
  salad(x0,x1,b,f,h){const G=K.base,r=rng(9);counter(x0+.4,x1-1.3,b+1.4,b+2.1,1,tint(MAT.wood,'#c99a66'));for(let i=0;i<8;i++){const x=lerp(x0+.7,x1-1.9,i/7);ibox(x-.17,1.05,b+1.5,x+.17,1.1,b+2,tint(MAT.soil,['#6aa03c','#c8382a','#e8d9a0','#3f7a2a','#e88a2a','#f0ead8','#7a3a5a','#a8c84a'][i]),.8)}till(x1-1.6,1.05,b+1.7);const w=1.85,n=max(1,floor((x1-x0-.6)/2));for(let k=0;k<n;k++)G.pic('mb_bowls',x0+.4+k*2,1.95,x0+.4+k*2+w,1.95+w/UVR.mb_bowls.r,b+.05,{i:.95});for(const x of[x0+.8,x1-.9]){table(x,f-.6);stool(x+.45,f-.7,.46,'#5a7a3a')}},
  camera(x0,x1,b,f,h){const F=K.fine,r=rng(12);counter(x0+.4,x1-1.3,f-1.8,f-1.2,1,tint(MAT.paint,'#2a2d31'));till(x0+.9,1.05,f-1.5);for(let s=0;s<4;s++){const y=.6+s*.5;K.base.box(x0+.2,y,b+.05,x1-.2,y+.03,b+.35,inn(tint(MAT.paint,'#f6f4ee'),.85));for(let x=x0+.4;x<x1-.4;x+=.32){const c=pick(r,['#1a1a1c','#2a2c30','#8d9196','#5a3a24']);ibox(x-.07,y+.03,b+.1,x+.07,y+.13,b+.22,tint(MAT.paint,c),.7);push(x,y+.08,b+.22,0,PI/2);F.cyl(0,0,0,.035,.035,.06,8,inn(tint(MAT.paint,'#17181a',{g:.7}),.7),1);pop()}}},
  gift(x0,x1,b,f,h){ipic('g_clothes',x0,.4,lerp(x0,x1,.5),2.5,b+.04,.75);ipic('g_mags',lerp(x0,x1,.5),.4,x1,2.5,b+.04,.75);const r=rng(14);for(let i=0;i<6;i++){const x=x0+.6+i*.52,c=pick(r,['#c8281e','#1f58a8','#1c1d1f','#e8761c','#6a2f86','#2d7a4a']),q=.5+r()*.25;ibox(x-.2,.06,f-.6,x+.2,q,f-.35,tint(MAT.ribbed,c),.7);ibox(x-.1,q,f-.5,x-.08,q+.25,f-.48,MAT.steel,.6);ibox(x+.08,q,f-.5,x+.1,q+.25,f-.48,MAT.steel,.6);ibox(x-.1,q+.23,f-.5,x+.1,q+.26,f-.48,MAT.dark,.6)}},
  vac(x0,x1,b,f,h){ipic('g_books',x0,.05,x1,2.5,b+.04,.45);const F=K.fine;for(let i=0;i<6;i++){const x=x0+1.2+i*.55;if(x>x1-.5)break;const c=['#a5231a','#2f5a8a','#3a3c40','#5a7a4a'][i%4];ibox(x-.15,.02,f-.75,x+.15,.16,f-.4,tint(MAT.paint,c),.65);F.tube([[x,.14,f-.62],[x,.7,f-.78],[x,1.15,f-.92]],[.07,.09,.025],8,inn(tint(MAT.paint,c,{g:.4}),.65))}counter(x0+.5,x1-1.2,b+1.1,b+1.7,1,tint(MAT.wood,'#8a6240'));till(x0+1.1,1.05,b+1.4)},
  hard(x0,x1,b,f,h){ipic('g_snacks',x0,.05,x1,2.6,b+.04,.6);sidePic('g_books',x1-.02,1,b,f,.05,2.3);const r=rng(3);for(let i=0;i<8;i++)for(let k=0;k<3-(i%3);k++){const x=x0+.6+i*.24;K.fine.cyl(x,.55+k*.2,f-.45,.1,.1,.19,10,inn(tint(MAT.steel,pick(r,['#d8d8d8','#c8281e','#1f58a8','#f0b51c'])),.7),1)}ibox(x0+.4,0,f-.7,x0+2.7,.55,f-.2,tint(MAT.wood,'#8a6240'),.5,K.base)}
};
// office lobby: stone portal, tall glass, revolving door, swing doors, desk, lifts
function lobby(x0,x1,H,o){here((x0+x1)/2,.5);const G=K.base,F=K.fine,st=o.stone||MAT.granite,fm=o.frame||MAT.brass,h=o.h||H-1.1,pw=o.pw??.7,a=x0+pw,b=x1-pw,z=o.z??-.35,D=o.D||8.5,cx=o.cx??(a+b)/2,i=.62;
  if(pw>0)for(const[p,q]of[[x0,a],[b,x1]]){G.box(p,0,z-.1,q,H,.1,st,'yz');if(o.lampc!==0){const m=(p+q)/2;F.box(m-.09,2.3,.1,m+.09,3,.24,fm);F.box(m-.07,2.36,.12,m+.07,2.94,.27,glow(tint(MAT.matte,'#ffe9c4'),.75))}}
  G.box(x0,h,z-.1,x1,H,.1,st,'zyxX');G.quad([a,h,z],[b,h,z],[b,h,.1],[a,h,.1].slice(),st);G.quad([a,h,.1],[b,h,.1],[b,h,z],[a,h,z],st,0,[.6,.6,.5,.5]);G.box(a-.06,0,z+.0,a+.014,h,.13,fm,'yz');G.box(b-.014,0,z,b+.06,h,.13,fm,'yz');G.box(a-.06,h-.06,z,b+.06,h,.13,fm,'z');
  // number and name over the entrance
  if(o.num){const k=(o.ns?'ns_':'n_')+o.num,r=UVR[k].r,nh=o.nh||.62;K.over.pic(k,cx-nh*r/2,h+(o.name?.38:.2),cx+nh*r/2,h+(o.name?.38:.2)+nh,.112)}if(o.name){const r=UVR[o.name].r,nw=min(x1-x0-.6,o.nw||5);K.over.pic(o.name,cx-nw/2,h+.02,cx+nw/2,h+.02+nw/r,.112)}
  // doors: revolving in the middle, swing doors each side
  const rd=1.12,dw=1,dh=2.35,L0=cx-rd-.12,R1=cx+rd+.12;G.box(a,dh+.12,z-.06,b,dh+.3,z+.08,fm,'z');
  const bays=(p,q,y0,y1)=>{const n=max(1,round((q-p)/(o.bay||1.6)));for(let k=0;k<n;k++)pane(lerp(p,q,k/n),y0,lerp(p,q,(k+1)/n),y1,z,fm,.05,.09)};bays(a,b,dh+.3,h);
  for(const s of[-1,1]){const p=s<0?L0-dw:R1,q=p+dw;if(p>=a-.01&&q<=b+.01){glassDoor(p,dw,dh+.1,z,fm,{});if(s<0?p-a>.25:b-q>.25)bays(s<0?a:q,s<0?p:b,.02,dh+.12)}else bays(s<0?a:R1,s<0?L0:b,.02,dh+.12)}
  G.cyl(cx,dh,z,rd+.06,rd+.06,.34,28,fm,3);G.cyl(cx,.005,z,rd+.05,rd+.05,.03,28,fm,1);for(const s of[-1,1]){const A=PI/2*s;K.glass.cyl(cx,.03,z,rd,rd,dh-.03,7,MAT.glass,0,A-.62,A+.62);for(const d of[-.62,.62]){const q=A+d;G.box(cx+sin(q)*rd-.03,0,z+cos(q)*rd-.03,cx+sin(q)*rd+.03,dh,z+cos(q)*rd+.03,fm,'yY')}}
  G.cyl(cx,.03,z,.04,.04,dh-.03,8,fm);for(let k=0;k<4;k++){push(cx,0,z,.42+k*PI/2);K.glass.quad([.05,.1,0],[rd-.06,.1,0],[rd-.06,dh-.08,0],[.05,dh-.08,0],MAT.glass);G.box(rd-.09,.05,-.02,rd-.05,dh-.03,.02,fm,'yY');G.box(.04,.05,-.02,rd-.05,.17,.02,fm,'y');G.box(.04,dh-.1,-.02,rd-.05,dh-.03,.02,fm,'Y');F.box(.1,1,-.05,rd-.12,1.05,-.03,MAT.chrome);F.box(.1,1,.03,rd-.12,1.05,.05,MAT.chrome);pop()}
  // interior
  G.quad([a-.05,.006,.12],[b+.05,.006,.12],[b+.05,.006,z],[a-.05,.006,z],o.step||MAT.granite);room(x0+.05,x1-.05,h-.02,D,{zf:z,i,floor:o.floor||MAT.marble,wm:o.wm||MAT.marble,wall:o.wall||'#d9c8a8',ceil:inn(tint(MAT.matte,'#efe6d4'),.85)});const bz=-D;
  for(let k=0;k<3;k++){const y=h-.04,zz=lerp(-1.6,bz+1.4,k/2);G.box(lerp(x0,x1,.14),y-.05,zz-.22,lerp(x0,x1,.86),y,zz+.22,glow(tint(MAT.matte,'#fff1d2'),.8),'Y')}
  const ew=1.15;for(const s of[-1,1])for(let k=0;k<(x1-x0>9?2:1);k++){const x=cx+s*(1.9+k*1.5);if(abs(x-cx)+ew/2>(x1-x0)/2-.3)continue;G.box(x-ew/2-.1,0,bz,x+ew/2+.1,2.65,bz+.08,inn(MAT.brass,.6),'z');G.pic('elev',x-ew/2,0,x+ew/2,2.55,bz+.09,{i:.75,g:.5})}
  if(o.art!==0)G.pic('mural',cx-1.15,1.5,cx+1.15,2.65,bz+.05,{i:.75});
  const dx0=cx-(o.desk??1.6),dz=bz+2.6;ibox(dx0-1.3,0,dz-.4,dx0+1.3,1.02,dz+.4,o.deskm||tint(MAT.wood,'#7a4f33'),.62,G);ibox(dx0-1.38,1.02,dz-.45,dx0+1.38,1.08,dz+.46,MAT.marble,.7,G);ibox(dx0-1.2,.5,dz+.4,dx0+1.2,.54,dz+.42,MAT.brass,.7,G);for(const s of[-.6,.35]){push(dx0+s,1.08,dz-.05,PI);F.box(-.03,0,-.03,.03,.14,.03,inn(MAT.dark),'y');F.box(-.26,.12,-.02,.26,.46,.02,inn(MAT.dark,.6));F.pic('screen',-.24,.14,.24,.44,.024,{i:.9});pop()}
  ibox(dx0+.95,1.08,dz-.2,dx0+1.2,1.2,dz+.1,tint(MAT.paint,'#dfe2e4'),.6);
  // plants
  for(const s of[-1,1]){const x=s<0?x0+.8:x1-.8,zz=-1.3;F.cyl(x,0,zz,.26,.34,.6,12,inn(tint(MAT.paint,'#3a3a38'),.6),1);for(let k=0;k<9;k++){const q=k*2.4,l=.7+hash(k,3)*.5;F.tube([[x,.55,zz],[x+sin(q)*.18,.55+l*.6,zz+cos(q)*.18],[x+sin(q)*.5,.55+l,zz+cos(q)*.5]],[.05,.07,.005],4,inn(tint(MAT.matte,'#3f6a34'),.6))}}}
// plain masonry stretch with useful clutter: metal door, standpipe, vents, intercom
let WINK=0; // so that two windows side by side never show the same room
function stretch(x0,x1,H,m,o={}){here((x0+x1)/2,.5);const G=K.base,F=K.fine;let holes=[];if(o.door!==undefined)holes.push([o.door,o.door+(o.dw||1),0,2.2,'d']);if(o.gar)holes.push([o.gar[0],o.gar[1],0,o.gar[2]||3.2,'g']);if(o.wins)for(const w of o.wins)holes.push([w[0],w[1],w[2],w[3],'w']);holes.sort((a,b)=>a[0]-b[0]);let x=x0;
  for(const[a,b,c,d,k]of holes){if(a>x)plainWall(G,x,a,0,H,m);if(c>0)plainWall(G,a,b,0,c,m);plainWall(G,a,b,d,H,m);const r=k==='w'?.22:.3,z=-r;G.quad([a,c,0],[a,c,z],[a,d,z],[a,d,0],m,0,[1,.6,.6,1]);G.quad([b,c,z],[b,c,0],[b,d,0],[b,d,z],m,0,[.6,1,1,.6]);G.quad([a,d,z],[b,d,z],[b,d,0],[a,d,0],m,0,[.5,.5,.6,.6]);if(c>0)G.box(a-.08,c-.13,z,b+.08,c,.1,MAT.lime,'z');
    if(k!=='w')G.quad([a,.006,.06],[b,.006,.06],[b,.006,z-.03],[a,.006,z-.03],MAT.concrete,0,[1,1,.6,.6]);
    if(k==='d'){const dm=tint(MAT.metal,o.dc||'#4b5a52');G.box(a,0,z-.02,b,d,z+.02,dm,'zxXy');F.box(b-.17,1,z+.02,b-.09,1.12,z+.05,MAT.steel);F.box(b-.2,1.03,z+.06,b-.1,1.06,z+.09,MAT.steel);G.box(a,d,-.05,b,d+.08,.06,MAT.steel,'z')}
    else if(k==='g'){G.quad([a,c,z],[b,c,z],[b,d,z],[a,d,z],tint(MAT.shutter,o.gc||'#ffffff'));G.box(a,0,z,b,.08,z+.05,MAT.rubber)}
    else{K.glass.quad([a,c,z+.02],[b,c,z+.02],[b,d,z+.02],[a,d,z+.02],MAT.glass);const w=tint(MAT.paint,o.wc||'#d8d2c2');{const q=wp(a,0,0),n=o.wa||'wi_'+(1+(WINK=(WINK+1+floor(hash(floor(q[0]*2.3),floor(q[2]*2.3),17)*5.99))%8)),R=UVR[n],s=(b-a)/(d-c),U=s<1?s:1,V=s>1?1/s:1,um=(R.u0+R.u1)/2,du=(R.u1-R.u0)*U/2;G.quad([a,c,z-.35],[b,c,z-.35],[b,d,z-.35],[a,d,z-.35],{l:R.l,s:1,c:[1,1,1],g:0,m:0,e:0,i:.42,sig:0,ao:1},[um-du,R.v0,um+du,lerp(R.v0,R.v1,V)])}{const ib=inn(tint(MAT.matte,'#8d8474'),.2),zb=z-.35;G.quad([a,c,z],[a,c,zb],[a,d,zb],[a,d,z],ib);G.quad([b,c,zb],[b,c,z],[b,d,z],[b,d,zb],ib);G.quad([a,c,z],[b,c,z],[b,c,zb],[a,c,zb],ib);G.quad([a,d,zb],[b,d,zb],[b,d,z],[a,d,z],ib)}for(const[p,q,s,t]of[[a,b,c,c+.06],[a,b,d-.06,d],[a,a+.06,c,d],[b-.06,b,c,d],[a,b,(c+d)/2-.025,(c+d)/2+.025]])G.box(p,s,z,q,t,z+.05,w,'z');if(o.bars)for(let q=a+.14;q<b-.05;q+=.14)G.box(q,c+.02,.02,q+.018,d-.02,.04,MAT.iron,'yYz')}
    x=b}
  if(x<x1)plainWall(G,x,x1,0,H,m);
  if(o.pipe){const p=o.pipe;push(p,.72,0);G.box(-.22,-.16,0,.22,.16,.02,tint(MAT.paint,'#b01c16'),'z');for(const s of[-.11,.11]){push(s,0,.02,0,PI/2);F.cyl(0,0,0,.05,.06,.12,10,MAT.brass);F.cyl(0,.12,0,.075,.075,.05,10,tint(MAT.paint,'#c0251d'),1);pop()}pop()}
  if(o.vent){const[v,y]=o.vent;G.box(v,y,0,v+.9,y+.5,.04,tint(MAT.ribbed,'#8d8d88'),'z')}
  if(o.lamp){const p=o.lamp;F.box(p-.05,2.55,0,p+.05,2.75,.1,MAT.iron);F.ball(p,2.62,.18,.1,8,glow(tint(MAT.matte,'#ffe6b8'),.7))}}
// apartment entrance of a walk-up: two steps, panelled door, transom number, buzzer
function stoop(x0,x1,H,m,o={}){here((x0+x1)/2,.5);const G=K.base,F=K.fine,cx=o.cx??(x0+x1)/2,w=1.15,a=cx-w/2,b=cx+w/2,z=-.45,y=.3,d=2.75;plainWall(G,x0,a-.2,0,H,m);plainWall(G,b+.2,x1,0,H,m);plainWall(G,a-.2,b+.2,d+.35,H,m);
  const s=o.st||MAT.lime;G.box(a-.2,0,z,a,d,.08,s,'yz');G.box(b,0,z,b+.2,d,.08,s,'yz');G.box(a-.3,d,z,b+.3,d+.35,.18,s,'z');G.box(a-.36,d+.35,0,b+.36,d+.45,.26,s,'z');G.box(a-.1,0,z,b+.1,.15,.5,s,'yz');G.box(a,.15,z,b,y,.22,s,'yz');
  const dm=tint(MAT.paint,o.dc||'#23402f');G.quad([a,y,z],[b,y,z],[b,d,z],[a,d,z],dm);for(const s2 of[a+.1,cx+.05]){for(const[p,q]of[[y+.12,y+.85],[y+.98,y+1.95]])G.box(s2,p,z,s2+w/2-.15,q,z+.03,tint(dm,o.dc2||'#2f5540'),'z')}K.glass.quad([a+.06,y+2.05,z+.02],[b-.06,y+2.05,z+.02],[b-.06,d-.05,z+.02],[a+.06,d-.05,z+.02],MAT.glass);G.quad([a+.06,y+2.05,z+.01],[b-.06,y+2.05,z+.01],[b-.06,d-.05,z+.01],[a+.06,d-.05,z+.01],inn(tint(MAT.matte,'#ffe9bf'),.6));if(o.num)K.over.pic('n_'+o.num,cx-.2,y+2.1,cx+.2,y+2.1+.2,z+.03);
  F.ball(cx-.06,y+.98,z+.06,.035,8,MAT.brass);F.box(b+.04,1.35,.08,b+.16,1.62,.1,MAT.brass);for(let k=0;k<5;k++)F.box(b+.06,1.38+k*.045,.1,b+.1,1.405+k*.045,.108,MAT.dark);for(const s2 of[a-.32,b+.32]){F.box(s2-.05,2.15,0,s2+.05,2.4,.1,MAT.iron);F.ball(s2,2.28,.17,.085,8,glow(tint(MAT.matte,'#ffe6b8'),.6))}
  if(o.rail!==0)for(const s2 of[a-.06,b+.06]){F.tube([[s2,.0,.46],[s2,.92,.46],[s2,1.15,.1]],.018,5,MAT.iron)}
  solid(a-.2,z,b+.2,.3,0,3,'stoop')}
// cellar doors set flush in the sidewalk
function cellar(x,z,w=1.5,d=1.25){const G=K.base,o=K.over;G.quad([x-w/2,.021,z+d/2],[x+w/2,.021,z+d/2],[x+w/2,.021,z-d/2],[x-w/2,.021,z-d/2],tint(MAT.plate,'#a8a29a'));G.box(x-w/2-.07,-.02,z-d/2-.07,x+w/2+.07,.011,z+d/2+.07,tint(MAT.steel,'#77736d'),'y');G.box(x-.012,.012,z-d/2,x+.012,.027,z+d/2,MAT.dark,'y');for(const s of[-1,1]){K.fine.box(x+s*.12-.05,.012,z-.02,x+s*.12+.05,.03,z+.02,MAT.steel,'y');for(const e of[-.4,.4])K.fine.box(x+s*w/2-.05,.012,z+e*d-.03,x+s*w/2+.05,.026,z+e*d+.03,MAT.iron,'y')}}
// steel sidewalk shed with plywood parapet and pipe scaffold above; local face space
function shed(x0,x1,o){const d=o.d||2.6,h=3,bays=round((x1-x0)/2.7),st=tint(MAT.metal,'#8f8f8a'),green=tint(MAT.ply,'#2f6a50'),r=rng(4);
  for(let i=0;i<=bays;i++){const x=lerp(x0,x1,i/bays);here(x,1);const G=K.base;for(const z of[.35,d]){G.box(x-.05,0,z-.05,x+.05,h,z+.05,st,'yY');G.box(x-.16,0,z-.16,x+.16,.03,z+.16,tint(MAT.wood,'#c9a878'),'y');solid(x-.09,z-.09,x+.09,z+.09,0,h,'post')}G.box(x-.06,h,.1,x+.06,h+.2,d+.12,st,'');
    if(i<bays){const xb=lerp(x0,x1,(i+1)/bays),mx=(x+xb)/2;for(const z of[.35,d])K.fine.bar([x,2.1,z],[x+.75,h,z],.022,st,5);if(i%3===1&&i<bays-1){K.fine.bar([x,.5,d],[xb,2.6,d],.02,st,5);K.fine.bar([x,2.6,d],[xb,.5,d],.02,st,5)}for(const z of[.35,1.2,d-.1])G.box(x,h+.02,z-.05,xb,h+.18,z+.05,st,'xX');
      G.box(x,h+.2,0,xb,h+.27,d+.15,tint(MAT.wood,'#a58e6e'),'xXz',.55);G.quad([x,h+.27,d+.15],[xb,h+.27,d+.15],[xb,h+1.35,d+.15],[x,h+1.35,d+.15],green);G.quad([xb,h+.27,d+.1],[x,h+.27,d+.1],[x,h+1.35,d+.1],[xb,h+1.35,d+.1],green);G.box(x,h+1.35,d+.08,xb,h+1.4,d+.17,tint(MAT.wood,'#cdb58c'),'xX');
      if(i%2)K.over.pic('nobills',mx-1,h+.62,mx+1,h+.62+.25,d+.156);G.box(mx-.6,h-.03,1.3,mx+.6,h+.02,1.42,glow(tint(MAT.matte,'#fff8e6'),.9),'Y');
      if(o.fence&&i>=o.fence[0]&&i<o.fence[1]){G.quad([x,.02,.12],[xb,.02,.12],[xb,2.45,.12],[x,2.45,.12],tint(MAT.ply,'#33557a'));const k=pick(r,['b1','b2','b3','b4']),k2=pick(r,['b1','b2','b3','b4']);for(let q=0;q<4;q++){G.pic(q&1?k2:k,x+.18+q*.6,1.02,x+.18+q*.6+.58,1.9,.126+q*.0004)}if(i%2===0)G.pic('nobills',x+.5,2.05,x+2,2.05+.19,.126,{c:'#ffffff'});}}}
  onEnds(x0,x1,h,d,green)}
function onEnds(x0,x1,h,d,m){for(const[x,s]of[[x0,-1],[x1,1]]){here(x,1);const G=K.base;s<0?(G.quad([x,h+.27,0],[x,h+.27,d+.15],[x,h+1.35,d+.15],[x,h+1.35,0],m),G.quad([x+.05,h+.27,d+.15],[x+.05,h+.27,0],[x+.05,h+1.35,0],[x+.05,h+1.35,d+.15],m)):(G.quad([x,h+.27,d+.15],[x,h+.27,0],[x,h+1.35,0],[x,h+1.35,d+.15],m),G.quad([x-.05,h+.27,0],[x-.05,h+.27,d+.15],[x-.05,h+1.35,d+.15],[x-.05,h+1.35,0],m))}}
function scaffold(G,x0,x1,y0,y1,d=1.35){const m=tint(MAT.metal,'#a8a7a0'),n=round((x1-x0)/2.4),k=round((y1-y0)/2),w=tint(MAT.wood,'#c9ab7c');for(let i=0;i<=n;i++){const x=lerp(x0,x1,i/n);for(const z of[.3,d])G.box(x-.03,y0,z-.03,x+.03,y1+1,z+.03,m,'yY')}
  for(let j=0;j<=k;j++){const y=lerp(y0,y1,j/k);G.box(x0,y-.03,d-.03,x1,y+.03,d+.03,m,'xX');G.box(x0,y+1,d-.02,x1,y+1.04,d+.02,m,'xXy');if(j%2===0)G.box(x0,y+.03,.25,x1,y+.08,d-.05,w,'xXz');}
  for(let i=0;i<n;i++)for(let j=0;j<k;j++)if((i+j)%3===0){const a=lerp(x0,x1,i/n),b=lerp(x0,x1,(i+1)/n),p=lerp(y0,y1,j/k),q=lerp(y0,y1,(j+1)/k);G.bar([a,p,d+.03],[b,q,d+.03],.02,m,4)}}
