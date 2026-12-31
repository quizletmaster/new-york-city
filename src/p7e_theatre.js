// ================================================================ theatre fronts: marquee, blade sign, foyer, show pictures
// walks along a folded line of points [x, z] and gives every stretch its own wall frame, +z to the outside
function fold(P,fn){for(let i=0;i<P.length-1;i++){const[a,c]=P[i],[b,d]=P[i+1],w=hypot(b-a,d-c);push(a,0,c,Math.atan2(-(d-c),b-a));fn(w,i);pop()}}
// lit picture frame on a wall, with a line of small bulbs round it if asked
function poster(x0,y0,w,n,z,o={}){const G=K.base,h=w/UVR[n].r,x1=x0+w,y1=y0+h,m=o.m||MAT.brass;G.box(x0-.09,y0-.09,z,x1+.09,y1+.09,z+.07,m,'z');G.pic(n,x0,y0,x1,y1,z+.074,{e:o.e??.35});if(o.cap){G.box(x0-.09,y1+.09,z,x1+.09,y1+.34,z+.1,m,'z');G.pic('tonight',x0+.02,y1+.1,x1-.02,y1+.1+(w-.04)/UVR.tonight.r,z+.104,{e:.4})}if(o.bulb){const p=.045,Z=z+.09,c=o.c;for(const[a,b]of[[[x0-p,y0-p,Z],[x1+p,y0-p,Z]],[[x1+p,y0-p,Z],[x1+p,y1+p,Z]],[[x1+p,y1+p,Z],[x0-p,y1+p,Z]],[[x0-p,y1+p,Z],[x0-p,y0-p,Z]]])bulbs(a,b,o.bulb,{c})}}
art('tonight',300,56,g=>{fill(g,'#1a0a0a',0,0,300,56);txt(g,'NOW SHOWING',150,30,280,36,{f:FAT,w:400,c:'#ffd866',ls:.08})});
// rows of bulbs that look down from a ceiling
function bulbCeil(x0,x1,y,z0,z1,s=.42,c='#ffdf9a',k=2){const G=K.scr,m=scrMat(bulbId(c,k)),n=max(1,round((z1-z0)/s)),b=.13;for(let i=0;i<n;i++){const z=lerp(z0,z1,(i+.5)/n),q=round((x1-x0)/s);for(const j of[0]){G.quad([x0,y,z-b],[x1,y,z-b],[x1,y,z+b],[x0,y,z+b],m,[0,0,q,1])}}}
// the canopy: a folded box with loose letters on three sides, gold underside full of lamps
function marquee(a,b,o){const y=o.y||3.7,h=o.h||1.75,d=o.d||3.5,s=o.s??1,c=tint(MAT.paint,o.c,{g:.6}),au=o.au||MAT.gold,lamp=o.lamp||'#ffdf9a',P=[[a,.02],[a+s,d],[b-s,d],[b,.02]];here((a+b)/2,d/2);let G=K.base;
  G.quad([a,y,0],[b,y,0],[b-s,y,d],[a+s,y,d],{...tint(MAT.gold,'#ffd58a'),i:.62});G.quad([a,y+h,0],[a+s,y+h,d],[b-s,y+h,d],[b,y+h,0],MAT.tar);
  const n=round((d-.5)/.55);for(let i=0;i<n;i++){const z=lerp(.35,d-.2,(i+.5)/n),k=s*z/d+.2,m=scrMat(bulbId(lamp,2)),q=round((b-a-2*k)/.5);K.scr.quad([a+k,y-.012,z-.14],[b-k,y-.012,z-.14],[b-k,y-.012,z+.14],[a+k,y-.012,z+.14],m,[0,0,q,1])}
  for(let i=0;i<=4;i++){const x=lerp(a+s+.2,b-s-.2,i/4);G.box(x-.05,y-.05,.05,x+.05,y,d-.05,au,'Y')}
  fold(P,(w,i)=>{here(w/2,-.4);G=K.base;const r=i===1?.0:.0,F=.12;G.box(-.05,y-.1,-.1,w+.05,y+.28,F,c,'');G.box(-.05,y+h-.28,-.1,w+.05,y+h+.1,F,c,'');G.box(-.05,y-.17,-.1,w+.05,y-.1,F+.06,au,'');G.box(-.05,y+h+.1,-.1,w+.05,y+h+.17,F+.06,au,'');for(const x of[0,w])G.box(x-.06,y+.28,-.1,x+.06,y+h-.28,F,c,'yY');
    const n2=i===1?o.front:o.side,H=h-.56,A=UVR[n2].r,W=min(w-.12,H*A),x0=(w-W)/2;G.quad([.05,y+.28,.02],[w-.05,y+.28,.02],[w-.05,y+h-.28,.02],[.05,y+h-.28,.02],glow(tint(MAT.matte,'#fff1cc'),.42));G.pic(n2,x0,y+.28,x0+W,y+.28+min(H,W/A),.03,{e:.45});
    bulbs([.02,y+.09,F+.01],[w-.02,y+.09,F+.01],.24,{c:lamp});bulbs([w-.02,y+h-.09,F+.01],[.02,y+h-.09,F+.01],.24,{c:lamp});
    // small gilded fans stand along the top edge
    if(o.crest!==0){const m=max(2,round(w/.62));for(let j=0;j<m;j++){const x=(j+.5)*w/m,R=w/m*.46,V=[];for(let k=0;k<=6;k++){const q=PI*k/6;V.push([x+cos(q)*R,y+h+.17+sin(q)*R*1.15])}for(let k=0;k<6;k++){G.quad([x-.01,y+h+.17,F-.02],[x+.01,y+h+.17,F-.02],[V[k][0],V[k][1],F-.02+(k&1?.05:0)],[V[k+1][0],V[k+1][1],F-.02+(k&1?0:.05)],au);G.quad([x+.01,y+h+.17,F-.03],[x-.01,y+h+.17,F-.03],[V[k+1][0],V[k+1][1],F-.03],[V[k][0],V[k][1],F-.03],au)}}}});
  // chains up to the wall
  for(const x of[a+s+.6,b-s-.6]){G=K.base;G.bar([x,y+h+.1,d-.4],[x,y+h+3.1,.05],.035,au,5);G.cyl(x,y+h+2.95,.0,.16,.16,.1,10,au,3)}
  solid(a+.4,0,b-.4,d,y-.15,y+h+.3,'marquee')}
// tall sign that stands out from the wall, stacked letters on both faces, bulbs along every edge
function bladeSign(x,y0,n,o={}){const w=o.w||1.5,h=w/UVR[n].r,t=.2,z0=o.z||.55,z1=z0+w,c=tint(MAT.paint,o.c||'#7a0c10',{g:.6}),au=MAT.gold,lamp=o.lamp||'#ffdf9a';here(x,1.2);const G=K.base;G.box(x-t,y0,z0-.08,x+t,y0+h,z1+.08,c,'');
  for(const s of[-1,1]){push(x+s*(t+.004),0,(z0+z1)/2,s*PI/2);G.pic(n,-w/2,y0,w/2,y0+h,.002,{e:.42});for(const q of[-w/2+.02,w/2-.02])bulbs([q,y0+.05,.03],[q,y0+h-.05,.03],.2,{c:lamp});pop()}push(0,0,z1+.082);bulbs([x,y0+.05,0],[x,y0+h-.05,0],.3,{c:lamp});pop();
  // rounded head and foot with gold rings
  for(const[Y,s]of[[y0+h,1],[y0,-1]]){for(let i=0;i<4;i++){const k=1-i*.2,H=.22;G.box(x-t*k-.03,Y+(s>0?i*H:-(i+1)*H),lerp(z0,z1,.5)-(w/2+.12)*k,x+t*k+.03,Y+(s>0?(i+1)*H:-i*H),lerp(z0,z1,.5)+(w/2+.12)*k,i&1?c:au,'')}}
  for(const y of[y0+h*.12,y0+h*.5,y0+h*.88])G.box(x-.05,y-.05,-.05,x+.05,y+.05,z0,MAT.iron,'zZ');if(o.top)o.top(x,y0+h+.9,(z0+z1)/2);return y0+h}
// open entrance under the canopy: poster cases, box office, a row of brass doors with the lobby behind them
function foyer(x0,x1,H,o={}){const D=o.D||3,h=o.h||3.6,a=x0+(o.pw??1.8),b=x1-(o.pw??1.8),cx=(a+b)/2,fm=o.fm||MAT.brass,wm=o.wall||MAT.lime,mb=o.mb||tint(MAT.marble,'#caa98c');here(cx,.4);let G=K.base;
  for(const[p,q]of[[x0,a],[b,x1]]){plainWall(G,p,q,0,H,wm);G.box(p,0,0,q,.55,.08,o.gr||tint(MAT.granite,'#5c5552'),'z')}plainWall(G,a,b,h,H,wm);
  const pa=o.posters||['sh_ferry','sh_revue'];[[x0,a],[b,x1]].forEach(([p,q],i)=>{const w=min(1.05,q-p-.4);if(w>.5)poster((p+q)/2-w/2,.95,w,pa[i%pa.length],0,{bulb:.13,cap:1,c:o.lamp})});
  here(cx,-D/2);G=K.base;G.quad([a,0,0],[a,0,-D],[a,h,-D],[a,h,0],{...mb,i:.3},0,[1,.9,.9,1]);G.quad([b,0,-D],[b,0,0],[b,h,0],[b,h,-D],{...mb,i:.3},0,[.9,1,1,.9]);G.quad([a,h,-D],[b,h,-D],[b,h,0],[a,h,0],{...tint(MAT.gold,'#ffd996'),i:.55});bulbCeil(a+.3,b-.3,h-.012,-D+.2,-.1,.5,o.lamp);
  G.quad([a,.008,.02],[b,.008,.02],[b,.008,-D],[a,.008,-D],tint(MAT.mosaic,o.floor||'#e8d8b8'));K.over.lay('row_star',cx,.012,-D*.42,min(2.4,D*.8),min(2.4,D*.8));
  solid(x0,-D,a,0,0,h,'building');solid(b,-D,x1,0,0,h,'building');
  // side cases
  const wp1=min(1,D-1);for(const[x,ry,s]of[[a,PI/2,0],[b,-PI/2,1]]){push(x,0,-D/2,ry);poster(-wp1/2,.85,wp1,pa[(s+1)%pa.length],.0,{bulb:.13,c:o.lamp});pop()}
  // doors
  const w=b-a,n=max(2,floor(w/1.95)),dw=.96,z=-D,pad=(w/n-dw*2)/2;for(let i=0;i<n;i++){const p=a+w*i/n,q=a+w*(i+1)/n;G.box(p,0,z-.05,p+pad,h,z+.08,mb,'yYz');G.box(q-pad,0,z-.05,q,h,z+.08,mb,'yYz');glassDoor(p+pad,dw,2.45,z,fm);glassDoor(p+pad+dw,dw,2.45,z,fm);pane(p+pad,2.5,q-pad,h,z,fm,.06)}
  // box office
  if(o.booth!==0){const R=.82,B=tint(MAT.paint,o.bc||'#8a1218',{g:.6}),V=[];push(cx,0,-D+1.55);for(let i=0;i<=5;i++){const t=-PI/2+PI*i/5;V.push([sin(t)*R,cos(t)*R])}for(let i=0;i<5;i++){const[p,q]=[V[i],V[i+1]],w2=hypot(q[0]-p[0],q[1]-p[1]);push(p[0],0,p[1],Math.atan2(-(q[1]-p[1]),q[0]-p[0]));K.base.box(0,.1,-.05,w2,1.02,.02,B,'');K.base.box(-.03,1.02,-.12,w2+.03,1.08,.1,fm,'');pane(0,1.08,w2,2.25,-.02,fm,.05,.05);K.base.box(-.03,2.25,-.08,w2+.03,2.62,.06,B,'');if(i===2){K.base.pic('tickets',.03,2.3,w2-.03,2.3+(w2-.06)/UVR.tickets.r,.066,{e:.6})}pop()}
    K.base.cyl(0,0,0,R+.08,R+.08,.1,20,MAT.marble,1,-PI/2,PI/2);K.base.lathe(0,2.62,0,[[R+.1,0],[R+.1,.08],[R*.8,.24],[R*.3,.36],[.05,.4],[.05,.55],[.001,.6]],20,fm,-PI/2,PI/2);K.base.quad([-R,.1,-.02],[R,.1,-.02],[R,2.6,-.02],[-R,2.6,-.02],{...tint(MAT.canvas,'#a3161a'),i:.7});K.base.pic('soldout',-.3,1.2,.3,1.32,.0,{i:.9});K.fine.box(-.18,1.08,.1,.18,1.42,.12,glow(tint(MAT.matte,'#ffe9b0'),.9));pop();solid(cx-R,-D+1.5,cx+R,-D+1.55+R,0,2.7,'box office')}
  // lobby
  const RD=o.RD||6.5;push(0,0,-D);room(a+.02,b-.02,h,RD,{zf:-.02,i:.62,floor:{...tint(MAT.matte,'#7a1420')},wm:MAT.matte,wall:o.lw||'#c8382e',ceil:inn(tint(MAT.gold,'#ffe0a0'),.75)});INS.foyer(a+.1,b-.1,-RD,-.1,h,o);pop();return{a,b,h}}
INS.foyer=(x0,x1,b,f,h,o={})=>{const G=K.base,F=K.fine,cx=(x0+x1)/2,w=x1-x0,r=UVR.carpet,cm={l:r.l,s:1,c:[1,1,1],g:0,m:0,e:0,i:.72,sig:0,ao:1},nx=max(1,round(w/3.2)),nz=max(1,round((f-b)/1.6));for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)G.quad([lerp(x0,x1,i/nx),.012,lerp(b,f,(j+1)/nz)],[lerp(x0,x1,(i+1)/nx),.012,lerp(b,f,(j+1)/nz)],[lerp(x0,x1,(i+1)/nx),.012,lerp(b,f,j/nz)],[lerp(x0,x1,i/nx),.012,lerp(b,f,j/nz)],cm,[r.u0,r.v0,r.u1,r.v1]);
  // wide stairs with a brass rail
  const sw=min(3.4,w*.45);for(let i=0;i<8;i++)G.box(cx-sw/2,i*.17,b,cx+sw/2,(i+1)*.17,b+2.6-i*.3,inn(tint(MAT.canvas,i&1?'#a81a26':'#8f1420'),.68),'yz');for(const s of[-1,1]){F.bar([cx+s*sw/2,1,b+2.6],[cx+s*sw/2,2.35,b+.2],.03,inn(MAT.brass,.8),6);for(let i=0;i<7;i++)F.bar([cx+s*sw/2,.17*(i+1),b+2.45-i*.33],[cx+s*sw/2,1.0+i*.19,b+2.5-i*.33],.014,inn(MAT.brass,.75),4);F.ball(cx+s*sw/2,1.08,b+2.62,.08,10,inn(MAT.brass,.9))}
  for(const s of[-1,1]){const x=cx+s*(sw/2+(w-sw)/4);const pw=min(1.2,(w-sw)/2-.4);if(pw>.4)G.pic(['sh_brass','sh_bees'][s<0?0:1],x-pw/2,1.1,x+pw/2,1.1+pw/.7,b+.05,{i:.85})}
  // chandelier
  const y=h-.75;F.bar([cx,h,(b+f)/2],[cx,y,(b+f)/2],.012,inn(MAT.brass,.7),4);for(const[R,yy,n]of[[.62,y,14],[.4,y-.2,10],[.2,y-.38,6]]){push(cx,yy,(b+f)/2);F.cyl(0,-.03,0,R,R,.05,18,inn(MAT.brass,.9),0);for(let i=0;i<n;i++){const a=i/n*TAU;F.ball(sin(a)*R,.07,cos(a)*R,.05,6,glow(tint(MAT.matte,'#ffe6b0'),1));F.cyl(sin(a)*R,-.17,cos(a)*R,.004,.02,.13,4,inn(tint(MAT.glass,'#eef6ff'),1))}pop()}
  // velvet ropes
  for(const s of[-1,1])for(let i=0;i<3;i++){const x=cx+s*(.9+i*.9),z=f-1.3;if(abs(x-cx)>w/2-.3)break;F.cyl(x,0,z,.13,.11,.03,10,inn(MAT.brass,.8),1);F.cyl(x,.03,z,.022,.022,.9,6,inn(MAT.brass,.8));F.ball(x,.97,z,.045,8,inn(MAT.brass,.9));if(i<2&&abs(x+s*.9-cx)<w/2-.3)F.tube([[x,.86,z],[x+s*.22,.68,z],[x+s*.45,.62,z],[x+s*.68,.68,z],[x+s*.9,.86,z]],.024,6,inn(tint(MAT.canvas,'#b01a28'),.75))}};
// large painted show picture on the front, lit from below
function showBoard(x,y,w,n,o={}){here(x,.6);const G=K.base,h=w/UVR[n].r,c=o.m||MAT.gold,z=o.z??.12;G.box(x-w/2-.28,y-.28,0,x+w/2+.28,y+h+.28,z,c,'z');G.box(x-w/2-.14,y-.14,z,x+w/2+.14,y+h+.14,z+.05,tint(MAT.paint,o.c||'#1c1416',{g:.5}),'z');G.pic(n,x-w/2,y,x+w/2,y+h,z+.055,{e:.22});if(o.bulb!==0){const p=.2,Z=z+.03;for(const[a,b]of[[[x-w/2-p,y-p,Z],[x+w/2+p,y-p,Z]],[[x+w/2+p,y-p,Z],[x+w/2+p,y+h+p,Z]],[[x+w/2+p,y+h+p,Z],[x-w/2-p,y+h+p,Z]],[[x-w/2-p,y+h+p,Z],[x-w/2-p,y-p,Z]]])bulbs(a,b,.24,{c:o.lamp})}for(let i=0,k=max(2,round(w/1.6));i<k;i++){const X=lerp(x-w/2+.3,x+w/2-.3,i/(k-1));G.tube([[X,y-.3,.05],[X,y-.5,.4],[X,y-.42,.75]],.025,5,MAT.iron);G.cyl(X,y-.42,.78,.07,.14,.16,8,tint(MAT.metal,'#20222a'),1)}return y+h}
// letters of light on a frame: name art, width w, standing at y
function neonSign(n,x,y,w,z=.35,o={}){here(x,z);const h=w/UVR[n].r;K.over.pic(n,x-w/2,y,x+w/2,y+h,z,{e:1});if(o.frame!==0){const G=K.base,m=MAT.iron;for(const Y of[y+h*.2,y+h*.8])G.box(x-w/2+.1,Y-.02,z-.1,x+w/2-.1,Y+.02,z-.06,m,'');for(let i=0,k=max(2,round(w/1.5));i<=k;i++){const X=lerp(x-w/2+.15,x+w/2-.15,i/k);G.box(X-.02,y+h*.08,z-.12,X+.02,y+h*.92,z-.08,m,'yY');if(z>.2&&!o.roof)G.box(X-.02,y+h*.5-.02,0,X+.02,y+h*.5+.02,z-.1,m,'zZ')}}return h}
// free sign that stands on a roof edge with struts behind it
function roofSign(n,x,y,w,o={}){const h=neonSign(n,x,y+1.1,w,-.6,{roof:1}),G=K.base,m=MAT.iron;for(let i=0,k=max(2,round(w/1.8));i<=k;i++){const X=lerp(x-w/2+.2,x+w/2-.2,i/k);G.box(X-.04,y,-.74,X+.04,y+h+1.1,-.66,m,'y');G.bar([X,y+h*.8+1.1,-.72],[X,y,-2.4],.03,m,4)}}
