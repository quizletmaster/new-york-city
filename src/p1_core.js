// city.js: a Midtown style block of streets for Three.js 0.170, made entirely in code.
//
//   import {createCity} from './city.js';
//   const city = await createCity(scene, renderer, 'low', (done, label) => {});   // 'low' = Smooth, 'high' = Sharp
//   each frame:  city.update(dt, camera, playerPosition);
//
// What comes back: group, update, groundHeight(x, z), colliders, collide(), cameraClip(), start, routes, carts, views,
// setQuality(), sun, hemi. One unit is one metre, Y is up, every sidewalk is y = 0 and the road is y = -0.15.
// The avenue runs along Z, the side street along X. Sun direction, colour and strength match the walking game.
//
// How it stays cheap: nearly everything is merged into chunks that share ONE shader and two texture arrays, so a chunk of
// street with fifty different materials is one draw call. Sun shadows of the whole city, the soft darkening of the street
// canyon and the reflections are computed once at load. Only a small live shadow map follows the player.
import * as THREE from 'three';

const TAU=Math.PI*2,{min,max,abs,floor,sin,cos,sqrt,hypot,exp,PI,round}=Math;
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
function rng(s){return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function hash(a,b=0,c=0){let h=Math.imul(a|0,374761393)^Math.imul(b|0,668265263)^Math.imul(c|0,1440662683);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296}
const pick=(r,a)=>a[floor(r()*a.length)];
const hex=c=>{if(typeof c!=='string')return c;const n=parseInt(c.slice(1),16);return c.length===4?[(n>>8&15)/15,(n>>4&15)/15,(n&15)/15]:[(n>>16)/255,(n>>8&255)/255,(n&255)/255]};

// ================================================================ surface textures (one 512 px layer each, tiling)
const TS=512,TILES=[],L={};
let F1,F2,F3,FW; // shared tileable noise: broad, medium, fine, white
function field(freq,oct,seed){
  const out=new Float32Array(TS*TS);let amp=1,tot=0;
  for(let o=0;o<oct;o++){const n=freq<<o;if(n>TS)break;const g=new Float32Array(n*n);for(let i=0;i<n*n;i++)g[i]=hash(i,seed,o);
    const k=n/TS;for(let y=0;y<TS;y++){const fy=y*k,y0=fy|0,y1=(y0+1)%n,ty=fy-y0,sy=ty*ty*(3-2*ty);
      for(let x=0;x<TS;x++){const fx=x*k,x0=fx|0,x1=(x0+1)%n,tx=fx-x0,sx=tx*tx*(3-2*tx);
        const a=g[y0*n+x0],b=g[y0*n+x1],c=g[y1*n+x0],d=g[y1*n+x1];out[y*TS+x]+=amp*(a+(b-a)*sx+(c-a)*sy+(a-b-c+d)*sx*sy)}}
    tot+=amp;amp*=.55}
  for(let i=0;i<out.length;i++)out[i]/=tot;return out}
function tile(name,metres,fn){L[name]=TILES.length;TILES.push({name,s:1/metres,fn})}
const at=(f,x,y)=>f[((y&511)<<9)|(x&511)];
// masonry: rows of blocks with a joint, a lit top edge, a dark lower edge and a different colour for every block
function masonry({cols,rows,jx,jy,pal,joint,vary=.1,bevel=.16,header=0,rough=.12,off=.5,gloss=0,stain=.12}){
  pal=pal.map(hex).map(c=>c.map(v=>v*255));joint=hex(joint).map(v=>v*255);
  return(x,y,i,o)=>{const ry=y/TS*rows,row=ry|0,v=ry-row,cc=header&&row%header===header-1?cols*2:cols,rx=x/TS*cc+(row&1?off:0),col=(rx|0)%cc,u=rx-(rx|0);
    const pxu=u*TS/cc,pxv=v*TS/rows,n=F3[i],m=F2[i],b=F1[i];
    if(pxu<jx||pxv<jy){const k=(.78+.3*n)*(pxv<jy*.55?.72:1)*(1-stain*b);o[0]=joint[0]*k;o[1]=joint[1]*k;o[2]=joint[2]*k;o[3]=60;return}
    const h=hash(col,row,7),p=pal[(h*pal.length)|0],top=1-clamp((pxv-jy)/3),bot=1-clamp((TS/rows-pxv)/2.4),lf=1-clamp((pxu-jx)/2);
    let k=1+(hash(col,row,3)-.5)*2*vary+(n-.5)*rough*2+(m-.5)*.09+bevel*top-bevel*1.2*bot+bevel*.3*lf-stain*(b-.4);
    o[0]=p[0]*k;o[1]=p[1]*k;o[2]=p[2]*k;o[3]=255*(gloss?1:.5+.5*n)}}
const flat=(c,a)=>{c=hex(c).map(v=>v*255);return(x,y,i,o)=>{const k=1+(F3[i]-.5)*a[0]+(F2[i]-.5)*a[1]+(F1[i]-.5)*a[2]+(FW[i]-.5)*(a[3]||0);o[0]=c[0]*k;o[1]=c[1]*k;o[2]=c[2]*k;o[3]=255}};

tile('plain',2,flat('#ffffff',[.05,.05,.06]));
tile('brickRed',2.4,masonry({cols:12,rows:36,jx:2.2,jy:2.2,pal:['#9c6350','#925a48','#a56c57','#875242','#995f4c','#ab735d'],joint:'#aaa195',header:6}));
tile('brickDark',2.4,masonry({cols:12,rows:36,jx:2,jy:2,pal:['#765146','#68473d','#7f584a','#5b4340','#79574b','#886050'],joint:'#91877f',vary:.14,header:6}));
tile('brickTan',2.4,masonry({cols:12,rows:36,jx:2,jy:2,pal:['#b89a72','#ae9069','#c2a57d','#a5875f','#bb9f7b','#b0946f'],joint:'#a99f8e',vary:.08}));
tile('brickWhite',2.4,masonry({cols:12,rows:36,jx:1.8,jy:1.8,pal:['#d7d5cc','#cfcdc4','#dcdad2','#c8c6bc'],joint:'#98968e',vary:.05,gloss:1}));
tile('ashlar',2.4,masonry({cols:2,rows:4,jx:2.2,jy:2.2,pal:['#c9bfa8','#c2b7a0','#cfc6b0','#bcb29b'],joint:'#8f8672',vary:.06,bevel:.08,rough:.05,stain:.07}));
tile('rustic',2.4,(()=>{const f=masonry({cols:2,rows:4,jx:7,jy:9,pal:['#bfb6a2','#b8af9b','#c6bda9'],joint:'#6b6455',vary:.05,bevel:.24,rough:.08,stain:.09});return f})());
tile('precast',2.4,(x,y,i,o)=>{const k=.93+(F3[i]-.5)*.1+(F2[i]-.5)*.12+(F1[i]-.5)*.14,p=FW[i]>.985?.8:1,j=(y<2||x<2)?.7:1;o[0]=196*k*p*j;o[1]=190*k*p*j;o[2]=179*k*p*j;o[3]=255});
tile('granite',1.2,(x,y,i,o)=>{const w=FW[i],s=F3[i],k=.66+.45*w*s+.3*(s-.5)+(F1[i]-.5)*.08,d=w>.93?.45:w<.06?1.5:1,j=(x<2||y<2)?.55:1;o[0]=150*k*d*j;o[1]=144*k*d*j;o[2]=142*k*d*j;o[3]=255});
tile('concrete',3,(x,y,i,o)=>{const s=at(F2,x*2,y>>2),k=.9+(F3[i]-.5)*.16+(F1[i]-.5)*.14+(s-.5)*.1,p=FW[i]>.992?.6:1;o[0]=168*k*p;o[1]=164*k*p;o[2]=156*k*p;o[3]=200});
tile('metal',1.5,(x,y,i,o)=>{const c=1-.13*clamp((F2[i]*.6+F3[i]*.4-.6)*7),k=.95+(F3[i]-.5)*.06+(F1[i]-.5)*.08;o[0]=255*k*c;o[1]=250*k*c*(c<1?.98:1);o[2]=245*k*c*(c<1?.95:1);o[3]=c<1?70:235+20*F3[i]});
tile('steel',1,(x,y,i,o)=>{const s=at(FW,(x*7)&511,y),t=at(F3,x>>4,y*3),k=.9+.05*s+.07*(t-.5)+(F1[i]-.5)*.07;o[0]=214*k;o[1]=217*k;o[2]=219*k;o[3]=200+55*t-45*max(0,F2[i]-.5)});
tile('shutter',1.2,(x,y,i,o)=>{const r=y/TS*16,v=r-floor(r),k=(v<.1?.42:v<.2?.8:v<.45?1.12:v<.85?.96:.74)*(.92+(F2[i]-.5)*.2+(F1[i]-.5)*.2);o[0]=172*k;o[1]=174*k;o[2]=174*k;o[3]=140});
tile('asphalt',3,(x,y,i,o)=>{const w=FW[i],s=F3[i];let k=.95+.16*w*w*s+(s-.5)*.12+(F2[i]-.5)*.08+(F1[i]-.5)*.08;const st=w>.985?1.22:1;o[0]=124*k*st;o[1]=122*k*st;o[2]=119*k*st;o[3]=90+80*F2[i]});
tile('sidewalk',3,(x,y,i,o)=>{const q=TS/2,jx=min(x%q,q-x%q),jy=min(y%q,q-y%q),j=min(jx,jy),id=hash((x/q)|0,(y/q)|0,5);let k=.93+(id-.5)*.12+(F3[i]-.5)*.13+(F2[i]-.5)*.08+(F1[i]-.5)*.07+(FW[i]-.5)*.09;
  if(j<1.6)k*=.42;else if(j<3)k*=.86;else if(j<9)k*=1.045;o[0]=176*k;o[1]=171*k;o[2]=161*k;o[3]=150});
tile('wood',1.2,(x,y,i,o)=>{const p=x/TS*8,c=p|0,v=p-c,g=at(F3,x*2+c*77,y>>3),k=(.8+hash(c,9)*.3+(g-.5)*.55+(F1[i]-.5)*.25)*(v<.05?.35:1);o[0]=150*k;o[1]=118*k;o[2]=86*k;o[3]=90});
tile('tar',3,flat('#5b5a58',[.5,.3,.35,.3]));
tile('tiles',1.2,(x,y,i,o)=>{const q=TS/12,cx=(x/q)|0,cy=(y/q)|0,j=min(x%q,y%q),k=(.93+hash(cx,cy)*.09)*(j<2.2?.6:1)*(1+(F1[i]-.5)*.1);o[0]=226*k;o[1]=224*k;o[2]=216*k;o[3]=255});
tile('marble',2,(x,y,i,o)=>{const v=abs(at(F1,x+((F2[i]*60)|0),y+((F2[i]*40)|0))-.5),w=clamp(1-v*22),k=.94+(F2[i]-.5)*.12-.32*w*w,j=(x<1.6||y<1.6)?.7:1;o[0]=222*k*j;o[1]=214*k*j;o[2]=200*k*j;o[3]=255});
tile('plate',.6,(x,y,i,o)=>{const q=TS/8,cx=(x/q)|0,cy=(y/q)|0;let u=(x%q)/q-.5,v=(y%q)/q-.5;const a=(cx+cy)&1?.785:-.785,p=u*cos(a)+v*sin(a),r=-u*sin(a)+v*cos(a),e=p*p*7+r*r*70,b=e<1;const k=(b?(r>0?.72:1.25):.86)*(.86+(F2[i]-.5)*.5+(F1[i]-.5)*.3);o[0]=118*k;o[1]=114*k;o[2]=108*k;o[3]=b?230:120});
tile('noise',4,(x,y,i,o)=>{o[0]=255*F1[i];o[1]=255*F2[i];o[2]=255*(F3[i]*.6+FW[i]*.4);o[3]=255});
tile('canvas',1.2,(x,y,i,o)=>{const w=((x>>1)+(y>>1))&1,k=.93+w*.04+(F1[i]-.5)*.16+(F2[i]-.5)*.08;o[0]=o[1]=o[2]=255*k;o[3]=60});
tile('plywood',2.4,(x,y,i,o)=>{const g=at(F2,x*3,y>>2),j=(x%256<2||y%512<2)?.5:1,s=(x%256>8&&x%256<13&&y%64<5)?.55:1,k=(.88+(g-.5)*.18+(F1[i]-.5)*.2)*j*s;o[0]=o[1]=o[2]=255*k;o[3]=70});
// weathered deck boards, twenty to the tile, with open joints, butt ends and two nails on every joist
tile('boards',4,(x,y,i,o)=>{const W=TS/20,c=floor(x/W),v=x/W-c,e=(y+floor(hash(c,31)*4)*128)%TS,g=at(F3,x*3+c*53,y>>4),h=hash(c,(y+floor(hash(c,31)*4)*128)%(2*TS)/TS|0,17),gap=v<.07?.30:v<.13?.72:v>.95?.86:1,end=e<1.5?.45:1,q=(y%64),n=q>30&&q<33&&(abs(v-.25)<.05||abs(v-.78)<.05)?.5:1,k=(.90+(h-.5)*.20+(g-.5)*.20+(FW[i]-.5)*.07)*gap*end*n;o[0]=o[1]=o[2]=min(255,236*k);o[3]=60});
tile('deco',1.5,(x,y,i,o)=>{ // cast metal spandrel: fan and chevrons
  const u=abs(x/TS-.5)*2,v=y/TS,a=Math.atan2(u*.9,1.02-v),r=hypot(u*.9,1.02-v);let h=.5+.5*sin(a*18)*(r<.92&&r>.2?1:0);if(r>=.92)h=.5+.5*sin((v*1.4+u)*26);if(v<.05||v>.96||u>.95)h=1;const k=(.45+.62*h)*(.9+(F2[i]-.5)*.3);o[0]=o[1]=o[2]=236*k;o[3]=160+90*h});
tile('ribbed',1,(x,y,i,o)=>{const p=x/TS*12,v=p-floor(p),k=(.62+.5*sin(v*PI))*(.92+(F2[i]-.5)*.2+(F1[i]-.5)*.2);o[0]=o[1]=o[2]=240*k;o[3]=170});
tile('bark',1,(x,y,i,o)=>{const g=at(F3,x*2,y>>2),k=.9+(g-.5)*.42+(F2[i]-.5)*.16;o[0]=112*k;o[1]=100*k;o[2]=86*k;o[3]=20});
tile('soil',1.2,flat('#4c3a2b',[.9,.5,.3,.7]));
tile('ceiling',2.4,(x,y,i,o)=>{const q=256,u=x%q,v=y%q,lit=u>70&&u<186&&v>20&&v<236;const j=(u<4||v<4)?.7:1,k=lit?1:.62*j;o[0]=250*k;o[1]=248*k;o[2]=240*k;o[3]=lit?255:0});
tile('paver',2.4,masonry({cols:4,rows:4,jx:2.4,jy:2.4,pal:['#aeaaa3','#b6b2aa','#a6a29b','#bab6ae'],joint:'#6f6c67',vary:.05,bevel:.03,rough:.07,off:0,stain:.1}));
tile('hexA',1.2,(x,y,i,o)=>{ // small hexagon floor tiles
  const q=20,sy=q*.866,r=floor(y/ (TS/30)),cx=((x/(TS/26)+(r&1)*.5)|0),u=((x/(TS/26)+(r&1)*.5)%1-.5),v=((y/(TS/30))%1-.5),e=max(abs(u),abs(v))>.44,k=(e?.5:.95)*(1+(F1[i]-.5)*.12),b=hash(cx%26,r)>.86;o[0]=(b?70:225)*k;o[1]=(b?72:222)*k;o[2]=(b?78:212)*k;o[3]=255});

// surfaces of the newer districts
tile('herring',1.6,(x,y,i,o)=>{ // clay pavers laid in herringbone, two bricks to a cell
  const q=TS/8,cx=floor(x/q),cy=floor(y/q),k4=((cx-cy)%4+4)%4,horiz=k4<2,ox=horiz?(k4===0?0:1):0,oy=horiz?0:(k4===2?1:0),lx=(x%q)/q+ox,ly=(y%q)/q+oy,L1=horiz?2:1,H1=horiz?1:2,e=min(lx,L1-lx,ly,H1-ly)*q,id=horiz?hash((cx-ox+8)%8,cy,1):hash(cx,(cy-oy+8)%8,2);let k=.82+id*.34+(F3[i]-.5)*.2+(F2[i]-.5)*.1-(F1[i]-.5)*.16;if(e<1.8){o[0]=92*k;o[1]=84*k;o[2]=76*k;o[3]=40;return}if(e<4)k*=.93;const w=id>.8?1:0;o[0]=(168-w*24)*k;o[1]=(106-w*18)*k;o[2]=(84-w*10)*k;o[3]=150});
tile('brownstone',2.4,masonry({cols:3,rows:6,jx:1.6,jy:1.6,pal:['#8b5f4b','#855a47','#91654f','#7f5543'],joint:'#6a4536',vary:.06,bevel:.05,rough:.09,stain:.14}));
tile('grass',3,(x,y,i,o)=>{const b=at(F3,x*2,y>>1),w=FW[i],k=.62+.34*b+.3*w*b+(F2[i]-.5)*.32,d=clamp((F1[i]-.62)*3.2);o[0]=lerp(96,150,d)*k+(w>.985?40:0);o[1]=lerp(132,140,d)*k+(w>.985?34:0);o[2]=lerp(52,70,d)*k;o[3]=30});
tile('court',2.5,(x,y,i,o)=>{const w=FW[i],k=.93+(w-.5)*.16+(F3[i]-.5)*.09+(F2[i]-.5)*.07+(F1[i]-.5)*.09;o[0]=o[1]=o[2]=246*k*(w>.992?.8:1);o[3]=120});
tile('rock',3.2,(x,y,i,o)=>{ // dark layered stone: ledges, cracks, wet streaks
  const wv=at(F1,x,y)*52+at(F2,x,y)*22,l=((y+wv)/TS*11)%1,c=abs(at(F2,x*2,y)-.5),st=at(F2,x*3,y>>3);let k=.52+.42*sstep(0,.24,l)-.26*sstep(.82,1,l)+(F3[i]-.5)*.46+(FW[i]-.5)*.12;if(c<.018)k*=.5;k*=.86+.3*st;o[0]=132*k;o[1]=130*k;o[2]=126*k;o[3]=90+120*st});
tile('moss',1.6,flat('#5c6f2f',[.9,.7,.4,.6]));
tile('gravel',1.8,(x,y,i,o)=>{const N=52,X=x/TS*N,Y=y/TS*N,cx=floor(X),cy=floor(Y);let a=9,b2=9,id=0,ux=0,uy=0;for(let q=-1;q<2;q++)for(let p=-1;p<2;p++){const u=(cx+p+N)%N,v=(cy+q+N)%N,dx=cx+p+.5+(hash(u,v,31)-.5)*.86-X,dy=cy+q+.5+(hash(u,v,32)-.5)*.86-Y,w=.85+hash(u,v,33)*.4,d=hypot(dx,dy)*w;if(d<a){b2=a;a=d;id=u*N+v;ux=dx;uy=dy}else if(d<b2)b2=d}const e=min(1,(b2-a)*3.4),h=hash(id,3,7),t=hash(id,5,8),k=(.42+.58*sqrt(e))*(.74+h*.42)*(1+(uy-ux)*.22)*(.94+(F1[i]-.5)*.24);const c=t<.45?[204,186,154]:t<.7?[188,180,166]:t<.86?[222,214,196]:t<.95?[158,134,108]:[128,126,124];o[0]=c[0]*k;o[1]=c[1]*k;o[2]=c[2]*k;o[3]=40});
tile('mosaic',1.6,(x,y,i,o)=>{const q=TS/64,cx=floor(x/q),cy=floor(y/q),j=min(x%q,y%q),h=hash(cx,cy,8),k=(j<1.4?.55:1)*(.84+h*.3);o[0]=o[1]=o[2]=238*k;o[3]=j<1.4?60:255});
tile('copper',1.5,(x,y,i,o)=>{const s=at(F2,x*2,y>>2),k=.86+(s-.5)*.42+(F3[i]-.5)*.14,b=clamp((F1[i]*.6+s*.4-.58)*4);o[0]=lerp(118,92,b)*k;o[1]=lerp(176,132,b)*k;o[2]=lerp(154,104,b)*k;o[3]=110});
tile('scales',1.2,(x,y,i,o)=>{ // overlapping rounded roof slates
  const q=TS/8,r=floor(y/(q*.5)),u=((x/q+(r&1)*.5)%1+1)%1-.5,v=(y/(q*.5))-r,d=hypot(u,(v-.1)*.62),h=hash(floor(x/q+(r&1)*.5)%8,r%16,6),k=(d<.49?.84+.24*h+.2*(1-v)*.5:.55)*(.94+(F3[i]-.5)*.2+(F1[i]-.5)*.16)*(v>.93?.7:1);o[0]=126*k;o[1]=132*k;o[2]=140*k;o[3]=110});
tile('hedge',1.2,(x,y,i,o)=>{ // clipped hedge leaves
  const q=TS/26,r=floor(y/q*1.25),c=floor(x/q+(r&1)*.5),u=(x/q+(r&1)*.5)-c-.5,v=y/q*1.25-r-.5,h=hash(c%26,r%32,9),a=h*3,p=u*cos(a)+v*sin(a),t=-u*sin(a)+v*cos(a),e=p*p*5+t*t*13,k=(e<1?.72+.5*h+.3*(1-e):.34)*(.92+(F2[i]-.5)*.4);o[0]=88*k;o[1]=122*k;o[2]=50*k;o[3]=60});

// ---- for the far side of the bridge: granite setts, bluestone flags, rusted plate, painted weatherboard
tile('setts',2.4,(x,y,i,o)=>{const R=16,q=TS/R,r=floor(y/q),W=TS/9,sh=(r&1)*W*.5+(hash(r,61)-.5)*W*.3,u=(x+sh+TS)%TS,c=floor(u/W),fx=u-c*W,fy=y-r*q,h=hash(c%9,r,62),h2=hash(c%9,r,63),e=min(min(fx,W-fx)/(W*.16),min(fy,q-fy)/(q*.22)),d=min(1,max(0,e-.16-(F3[i]-.5)*.5)),b=(.30+.70*sqrt(d))*(.74+.42*h)*(1+(F3[i]-.5)*.22+(FW[i]-.5)*.08),t=h2>.72?[1.1,.98,.86]:h2<.2?[.92,.97,1.06]:[1,1,1];o[0]=132*b*t[0];o[1]=127*b*t[1];o[2]=121*b*t[2];o[3]=60+150*d*(.6+.5*h)});
tile('blue',4.8,(x,y,i,o)=>{const q=TS/3,r=floor(y/q),W=TS/(2+(r%2)),c=floor(x/W),fx=x-c*W,fy=y-r*q,j=min(min(fx,W-fx),min(fy,q-fy)),h=hash(c,r,71),k=(.84+.20*h+(F1[i]-.5)*.22+(F2[i]-.5)*.14+(F3[i]-.5)*.10)*(j<1.7?.52:j<4?.93:1);o[0]=138*k*(h>.7?1.06:1);o[1]=143*k;o[2]=150*k*(h<.25?1.05:.98);o[3]=120});
tile('rust',2,(x,y,i,o)=>{const a=F1[i]*.55+at(F2,x*2,y>>1)*.45,b=clamp((a-.42)*4),k=.82+(F3[i]-.5)*.5+(FW[i]-.5)*.12,sm=(x%256<2.5||y%256<2.5)?.6:1;o[0]=lerp(146,104,b)*k*sm;o[1]=lerp(92,58,b)*k*sm;o[2]=lerp(62,40,b)*k*sm;o[3]=30});
tile('clap',2.4,(x,y,i,o)=>{const N=16,q=TS/N,v=(y%q)/q,r=floor(y/q),g=at(F3,x>>3,y*2+r*31),e=(floor(x/TS*2+hash(r,81))+hash(r,81)>1?1:0),k=(v<.10?.52:v<.18?.84:.98+.05*v)*(.95+(g-.5)*.10+(F1[i]-.5)*.08);o[0]=o[1]=250*k;o[2]=246*k;o[3]=120});

async function buildTiles(step){
  F1=field(4,4,11);F2=field(16,4,22);F3=field(64,3,33);FW=new Float32Array(TS*TS);for(let i=0;i<FW.length;i++)FW[i]=hash(i,77);
  // stretch the noise so it uses the full range
  for(const f of[F1,F2,F3])for(let i=0;i<f.length;i++)f[i]=clamp((f[i]-.5)*1.9+.5);
  const N=TILES.length,data=new Uint8Array(TS*TS*4*N),o=[0,0,0,0];await step();
  for(let k=0;k<N;k++){const fn=TILES[k].fn;let q=k*TS*TS*4;for(let y=0,i=0;y<TS;y++)for(let x=0;x<TS;x++,i++,q+=4){fn(x,y,i,o);data[q]=o[0]>255?255:o[0];data[q+1]=o[1]>255?255:o[1];data[q+2]=o[2]>255?255:o[2];data[q+3]=o[3]>255?255:o[3]}if(k%3===2)await step()}
  const t=new THREE.DataArrayTexture(data,TS,TS,N);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t}
