// ================================================================ the bridge: two stone towers with pointed arches, four main cables, a web of hangers and slanting stays, a raised walkway between the roadways
// Everything is built for one half and set down twice, turned by half a circle round the middle. Local x is s, local z is w (see p5b_shore.js)
let SPAN=null; // {segs:[{base,fine,over,s,p}], big, tower, cable, truss}
const RIBS=[],BULBS=[]; // thin lines (from, to, radius, tone) and lights that are seen from far away
const CAB={low:0,k:0,b:0,end:180,ty:66};
function cabY(s){if(s>BR.mid)s=2*BR.mid-s;if(s>=BR.t1){const u=s-BR.mid;return CAB.low+CAB.k*u*u}const t=BR.t1-s;return CAB.ty+CAB.b*t+CAB.k*t*t}
const TAN='#a3927a',STONE='#ecdfd0',STONE2='#d6c7b6';
// pointed arch of half width a and rise h: y over the springing line at distance x from the middle
const gothic=(x,a,h)=>{const R=(a*a+h*h)/(2*a),c=R-a;x=abs(x);return sqrt(max(0,R*R-(x+c)*(x+c)))};
// wall in the plane z, looking to +z, with arched openings [cx, half width, springing height, rise, sill]; d: depth of the reveal, back: what closes it
function archWall(G,x0,x1,y0,y1,z,holes,m,d,back,N=9){let x=x0;const q=(a,b,lo,hi)=>{if(b-a>.001)G.quad([a,lo,z],[b,lo,z],[b,hi(b),z],[a,hi(a),z],m)},top=typeof y1==='function'?y1:()=>y1;
  for(const[cx,a,sp,h,sill]of holes){const s0=sill??y0;q(x,cx-a,y0,top);if(s0>y0)q(cx-a,cx+a,y0,()=>s0);for(let i=0;i<2*N;i++){const u=cx-a+a*i/N,v=cx-a+a*(i+1)/N,yu=sp+gothic(u-cx,a,h),yv=sp+gothic(v-cx,a,h);G.quad([u,yu,z],[v,yv,z],[v,top(v),z],[u,top(u),z],m);if(d)G.quad([u,yu,z-d],[v,yv,z-d],[v,yv,z],[u,yu,z],m,0,[.7,.7,1,1])}
    if(d){G.quad([cx-a,s0,z],[cx-a,s0,z-d],[cx-a,sp,z-d],[cx-a,sp,z],m,0,[1,.7,.7,1]);G.quad([cx+a,s0,z-d],[cx+a,s0,z],[cx+a,sp,z],[cx+a,sp,z-d],m,0,[.7,1,1,.7])}
    if(back){for(let i=0;i<2*N;i++){const u=cx-a+a*i/N,v=cx-a+a*(i+1)/N;G.quad([u,s0,z-d],[v,s0,z-d],[v,sp+gothic(v-cx,a,h),z-d],[u,sp+gothic(u-cx,a,h),z-d],back,0,[.6,.6,.75,.75])}}x=cx+a}q(x,x1,y0,top)}
// raised ring of wedge stones round an arch
function archRing(G,cx,a,sp,h,z,w,d,m,N=12){const P=[];for(let i=0;i<=2*N;i++){const x=-a+a*i/N,y=gothic(x,a,h),x2=-(a+w)+(a+w)*i/N,y2=gothic(x2,a+w,h+w*1.35);P.push([x,y,x2,y2])}for(let i=0;i<2*N;i++){const p=P[i],q=P[i+1];G.quad([cx+p[0],sp+p[1],z+d],[cx+q[0],sp+q[1],z+d],[cx+q[2],sp+q[3],z+d],[cx+p[2],sp+p[3],z+d],m);G.quad([cx+p[2],sp+p[3],z+d],[cx+q[2],sp+q[3],z+d],[cx+q[2],sp+q[3],z],[cx+p[2],sp+p[3],z],m);G.quad([cx+q[0],sp+q[1],z+d],[cx+p[0],sp+p[1],z+d],[cx+p[0],sp+p[1],z],[cx+q[0],sp+q[1],z],m)}}
function bridge(){const BL={s:MAT.lime.s*.5},st=tint(MAT.lime,STONE,BL),s2=tint(MAT.rustic,STONE2,{s:MAT.rustic.s*.55}),cp=tint(MAT.lime,'#f4eae8'),dk=tint(MAT.rustic,'#57523f',{g:.25}),tn=tint(MAT.paint,TAN,{g:.3}),td=tint(MAT.paint,'#7b6c58',{g:.25}),as=tint(MAT.asphalt,'#d8d4cc'),pl=tint(MAT.boards,'#b49c80'),ir=tint(MAT.paint,'#4b4438',{g:.35}),NS2=14,SL=BR.mid/NS2,Y=brY;
  CAB.low=Y(BR.mid)+3.3;CAB.k=(CAB.ty-CAB.low)/(BR.mid-BR.t1)**2;{const L=BR.t1-CAB.end;CAB.b=(Y(CAB.end)+.4-CAB.ty-CAB.k*L*L)/L}
  RIBS.length=0;SPAN={segs:[],big:new Geo,tower:new Geo,deck:new Geo,cable:new Geo,truss:new Geo};
  for(const half of[0,1]){push(BR.x,0,BR.z,-PI*3/4);if(half)push(BR.len,0,0,PI);
    const sg=[];for(let i=0;i<NS2;i++){const c=(i+.5)*SL,g={base:new Geo,fine:new Geo,over:new Geo,s:half?BR.len-c:c,p:wp(c,Y(c)+2,0)};sg.push(g);SPAN.segs.push(g)}const at=s=>sg[clamp(floor(s/SL),0,NS2-1)],B=SPAN.big,T=SPAN.tower,R=SPAN.deck;
    const rib=(a,b,r,t)=>RIBS.push([...wp(...a),...wp(...b),r,t]);
    // a strip that follows the deck between two distances from the middle
    const dq=(G,a,b,w0,w1,ya,yb,m,ao)=>G.quad([a,ya,w1],[b,yb,w1],[b,yb,w0],[a,ya,w0],m,0,ao),side=(G,a,b,w,ya0,yb0,ya1,yb1,m,out)=>out>0?G.quad([a,ya0,w],[b,yb0,w],[b,yb1,w],[a,ya1,w],m):G.quad([b,yb0,w],[a,ya0,w],[a,ya1,w],[b,yb1,w],m);
    const beam=(G,a,b,w0,w1,h0,h1,m,sk='')=>{const ya=Y(a),yb=Y(b);if(!sk.includes('Y'))dq(G,a,b,w0,w1,ya+h1,yb+h1,m);if(!sk.includes('y'))G.quad([a,ya+h0,w0],[b,yb+h0,w0],[b,yb+h0,w1],[a,ya+h0,w1],m);side(G,a,b,w1,ya+h0,yb+h0,ya+h1,yb+h1,m,1);side(G,a,b,w0,ya+h0,yb+h0,ya+h1,yb+h1,m,-1)};
    // ---- roadways, 5 m at a time
    const P=5;for(let s=0;s<BR.mid-.01;s+=P){const e=s+P,g=at(s+.1),G=g.base,O=g.over,ya=Y(s),yb=Y(e),la=brLift(s),lb=brLift(e),near=s>=BR.a1,wa=brWide(s),wb=brWide(e),tw=abs(s+P/2-BR.t1);
      for(const k of[-1,1]){const A=k>0?BR.pw+.1:-12.95,Z=k>0?12.95:-(BR.pw+.1);dq(R,s,e,A,Z,ya+RY,yb+RY,as);if(s<14)dq(R,s,e,k>0?12.95:-13.2,k>0?13.2:-12.95,ya+RY,yb+RY,as);
        const ln=(w,l,wd,f=1)=>{const r=UVR.line,m={l:r.l,s:1,c:[f,f,f*.96],g:0,m:0,e:0,i:0,sig:0,ao:1};const c=s+P/2;O.quad([c-l/2,Y(c-l/2)+RY+.012,w+wd/2],[c+l/2,Y(c+l/2)+RY+.012,w+wd/2],[c+l/2,Y(c+l/2)+RY+.012,w-wd/2],[c-l/2,Y(c-l/2)+RY+.012,w-wd/2],m,[r.u0,r.v0,r.u1,r.v1])};
        if(s>=10){ln(k*12.5,P,.14);ln(k*3.5,P,.14);if((s/P)%2===0)ln(k*7.5,3,.14)}}
      // the walkway: planks across, a kerb beam at each side; wings round the towers
      {const ha=ya+la,hb=yb+lb;R.quad([s,ha,wa],[e,hb,wb],[e,hb,-wb],[s,ha,-wa],la>.02||s>20?pl:tint(MAT.sidewalk,'#ffffff'));
       if(la<.35||s<BR.a0){for(const k of[-1,1])side(B,s,e,k*(BR.pw+.1),ya+RY,yb+RY,ha,hb,s<BR.a0?st:td,k);for(const k of[-1,1])dq(B,s,e,k>0?BR.pw:-BR.pw-.1,k>0?BR.pw+.1:-BR.pw,ha,hb,cp)}
       else{B.quad([s,ha-.18,-wa],[e,hb-.18,-wb],[e,hb-.18,wb],[s,ha-.18,wa],td);for(const k of[-1,1]){const a=[s,ha-.34,k*wa],b=[e,hb-.34,k*wb],c=[e,hb+.02,k*wb],d=[s,ha+.02,k*wa];B.quad(a,b,c,d,tn);B.quad(b,a,d,c,tn)}}
       // centre line of the walkway
       if(s>24){const r=UVR.line,m={l:r.l,s:1,c:[1,.98,.9],g:0,m:0,e:0,i:0,sig:0,ao:.8};if(tw>10)O.quad([s+.6,lerp(ha,hb,.12)+.012,.05],[e-.6,lerp(ha,hb,.88)+.012,.05],[e-.6,lerp(ha,hb,.88)+.012,-.05],[s+.6,lerp(ha,hb,.12)+.012,-.05],m,[r.u0,r.v0,r.u1,r.v1])}
       // railings
       if(la>.3)for(const k of[-1,1]){const p=(t,h)=>[lerp(s,e,t),lerp(ha,hb,t)+h,k*(lerp(wa,wb,t)-.07)];for(const t of[0,.5]){const q=p(t,0);G.box(q[0]-.03,q[1],q[2]-.03,q[0]+.03,q[1]+1.1,q[2]+.03,ir,'yY')}{const a=p(0,1.08),b=p(1,1.08);for(const d of[1,-1])d>0?G.quad([a[0],a[1],a[2]+.04],[b[0],b[1],b[2]+.04],[b[0],b[1]+.07,b[2]+.04],[a[0],a[1]+.07,a[2]+.04],ir):G.quad([b[0],b[1],b[2]-.04],[a[0],a[1],a[2]-.04],[a[0],a[1]+.07,a[2]-.04],[b[0],b[1]+.07,b[2]-.04],ir);G.quad([a[0],a[1]+.07,a[2]+.04],[b[0],b[1]+.07,b[2]+.04],[b[0],b[1]+.07,b[2]-.04],[a[0],a[1]+.07,a[2]-.04],ir)}for(const h of[.3,.5,.7,.9])g.fine.bar(p(0,h),p(1,h),.014,ir,4)}}
      if(near){
        // floor beams and the plate under the roadway
        B.quad([s,ya-.5,-13.1],[e,yb-.5,-13.1],[e,yb-.5,13.1],[s,ya-.5,13.1],td);G.box(s-.16,ya-1.5,-13,s+.16,ya-.5,13,td,'Y');for(const w of[-9.4,-5.6,5.6,9.4])beam(G,s,e,w-.14,w+.14,-1.05,-.5,td,'Y');
        // ---- stiffening trusses: chords for the far view, lattice for the near one
        for(const w of[-13.05,-2.85,2.85,13.05]){const o=abs(w)>5,lo=o?-1.35:-.5,hi=4.0;if(tw<BR.ty-1&&!o)continue;beam(B,s,e,w-.17,w+.17,lo-.2,lo+.16,tn);beam(B,s,e,w-.17,w+.17,hi-.2,hi+.14,tn);if(o)beam(G,s,e,w-.09,w+.09,1.02,1.14,tn);
          for(const t of[0,.5]){const x=lerp(s,e,t),y=Y(x);G.box(x-.075,y+lo,w-.1,x+.075,y+hi,w+.1,tn,'yY')}
          const br=(x0,h0,x1,h1,d)=>{const n=[-(h1-h0),x1-x0],l=hypot(...n),a=.055,u=n[0]/l*a,v=n[1]/l*a,y0=Y(x0)+h0,y1=Y(x1)+h1;for(const f of[1,-1]){const z=w+d+f*.03,q=[[x0-u,y0-v,z],[x1-u,y1-v,z],[x1+u,y1+v,z],[x0+u,y0+v,z]];f>0?G.quad(...q,tn):G.quad(q[1],q[0],q[3],q[2],tn)}};
          br(s,lo,e,hi,.05);br(s,hi,e,lo,-.05);br(s-P/2,lo,s+P/2,hi,.05);br(s-P/2,hi,s+P/2,lo,-.05)}
        // portals over the roadways
        if(tw>BR.ty+2)for(const k of[-1,1]){const a=k>0?2.95:-12.95,b=k>0?12.95:-2.95;G.box(s-.15,ya+3.72,a,s+.15,ya+4.06,b,tn,'zZ');for(const q of[0,1]){const w=k*(q?12.9:3.0),v=w+(q?-1:1)*k*1.5;G.quad([s,ya+2.5,w],[s,ya+3.74,v],[s,ya+3.74,w],[s,ya+3.74,w],tn);G.quad([s,ya+3.74,v],[s,ya+2.5,w],[s,ya+3.74,w],[s,ya+3.74,w],tn)}}
        // hangers
        for(const t of[.25,.75]){const x=lerp(s,e,t),c=cabY(x);if(c>Y(x)+5&&x>CAB.end+2&&abs(x-BR.t1)>BR.ty)for(const w of[-13.05,-2.85,2.85,13.05])rib([x,c,w],[x,Y(x)+4,w],.021,0)}}}
    // ---- slanting stays from the tops of the towers
    for(const d of[-1,1])for(let i=0;i<18;i++){const x=BR.t1+d*(17+i*6.6);if(x<BR.a1+4)continue;for(const w of[-13.05,-2.85,2.85,13.05])rib([BR.t1+d*7.5,CAB.ty-.6,w],[x,Y(x)+4,w],.020,1)}
    // ---- main cables, with a row of lights on each
    for(const w of[-13.05,-2.85,2.85,13.05]){const p=[];for(let x=CAB.end;x<BR.mid-.01;x+=5)p.push([x,cabY(x),w]);p.push([BR.mid,cabY(BR.mid),w]);SPAN.cable.tube(p,.27,8,tint(MAT.metal,'#8f8878',{g:.25}));for(let i=0;i<p.length-1;i++)rib(p[i],p[i+1],.27,2);
      for(let x=BR.mid-7.3;x>CAB.end+5;x-=14.6)if(abs(x-BR.t1)>9)BULBS.push([...wp(x,cabY(x)+.55,w),abs(w)>5?1:.7,1,.95,.82])}
    // clamps where the hangers hold on
    for(let x=CAB.end+6;x<BR.mid;x+=10)if(abs(x-BR.t1)>9)for(const w of[-13.05,-2.85,2.85,13.05]){const g=at(x).fine,y=cabY(x),a=Math.atan2(cabY(x+.5)-cabY(x-.5),1);push(x,y,w,0,0,a);g.cyl(-.16,0,0,.34,.34,.01,10,ir);g.box(-.16,-.36,-.3,.16,.36,.3,ir,'');pop()}
    // ---- the ramp: walls of stone with arches, a parapet with lanterns
    for(const k of[-1,1]){push(0,0,0,k>0?0:PI);const m=(x)=>k>0?x:-x,Yk=x=>Y(k>0?x:-x);// seen from outside: x runs to the right, +z looks away from the bridge
      const span=(a,b,fn)=>k>0?fn(a,b):fn(-b,-a);
      for(let s=14;s<BR.a0-.1;s+=12){const e=min(s+12,BR.a0),h=Y((s+e)/2),rise=min(h-1.5,6.2);span(s,e,(a,b)=>{const c=(a+b)/2,ho=Y(s)>2.6?[[c,3.6,Y(s)-min(rise,3.9)-.55,min(rise,3.9),-.2]]:[];archWall(B,a,b,-.4,x=>Yk(x)-.1,13.5,ho,s2,1.1,dk,7);if(ho.length){archRing(B,c,3.6,ho[0][2],ho[0][3],13.5,.55,.14,cp,8)}B.box(a-.01,-.3,13.5,a+1.0,Yk(a)-.1,13.95,st,'zy');B.box(b-1.0,-.3,13.5,b+.01,Yk(b)-.1,13.95,st,'zy')})}
      for(let s=14;s<BR.a1;s+=6){const e=min(s+6,BR.a1);span(s,e,(a,b)=>{const ya=Yk(a),yb=Yk(b),w0=12.92,w1=13.42,q=(p0,p1,p2,p3,mm)=>B.quad(p0,p1,p2,p3,mm);q([a,ya-.25,w1+.2],[b,yb-.25,w1+.2],[b,yb+.02,w1+.2],[a,ya+.02,w1+.2],cp);q([a,ya+.02,w1+.2],[b,yb+.02,w1+.2],[b,yb+.02,w1],[a,ya+.02,w1],cp);q([a,ya-.25,w1],[b,yb-.25,w1],[b,yb-.25,w1+.2],[a,ya-.25,w1+.2],cp);q([a,ya,w1],[b,yb,w1],[b,yb+.95,w1],[a,ya+.95,w1],st);q([b,yb+RY,w0],[a,ya+RY,w0],[a,ya+.95,w0],[b,yb+.95,w0],st);q([a,ya+.95,w1+.07],[b,yb+.95,w1+.07],[b,yb+1.12,w1+.07],[a,ya+1.12,w1+.07],cp);q([b,yb+.95,w0-.07],[a,ya+.95,w0-.07],[a,ya+1.12,w0-.07],[b,yb+1.12,w0-.07],cp);q([a,ya+1.12,w1+.07],[b,yb+1.12,w1+.07],[b,yb+1.12,w0-.07],[a,ya+1.12,w0-.07],cp)})}
      // the ramp begins with two piers that carry lanterns
      {const x=m(14);push(x,0,13.3);B.box(-.75,-.3,-.75,.75,2.4,.75,st,'y');B.box(-.9,2.4,-.9,.9,2.75,.9,cp,'');B.lathe(0,2.75,0,sharp([[.5,0],[.34,.18],[.2,.3]]),12,cp);B.ball(0,3.36,0,.34,12,LENS('#fff0cf'));streetLight(0,3.4,0,70,'#ffd8a8',20,{halo:1.9,hc:'#ffcb8a'});pop()}
      // ---- anchorage: a block of masonry that holds the ends of the cables
      span(BR.a0,BR.a1,(a,b)=>{const c1=lerp(a,b,.29),c2=lerp(a,b,.71),t=Y(BR.a0);archWall(B,a,b,-6,x=>Yk(x)+.02,17,[[c1,3.9,2.6,4.6,-.3],[c2,3.9,2.6,4.6,-.3]],s2,2.2,dk,9);for(const c of[c1,c2])archRing(B,c,3.9,2.6,4.6,17,.8,.25,cp,10);B.box(a-.5,-6,17,b+.5,.9,17.5,st,'zy');B.quad([a,Yk(a)+.02,17],[b,Yk(b)+.02,17],[b,Yk(b)+.02,13.4],[a,Yk(a)+.02,13.4],cp);B.box(a-.3,t-1.1,17,b+.3,t-.6,17.35,cp,'z');for(const x of[a+.6,(a+b)/2,b-.6])B.box(x-.9,.9,17,x+.9,t-1.1,17.35,st,'zy')});pop()}
    // ends of the anchorage and the abutment under the deck
    {const t=Y(BR.a1)-.1,u=Y(BR.a0)-.1;push(BR.a1,0,0,PI/2);archWall(B,-17,17,-6,t,0,[[-9.6,3.6,3.2,4.4,-.3],[0,3.6,3.2,4.4,-.3],[9.6,3.6,3.2,4.4,-.3]],s2,2.0,dk,9);for(const c of[-9.6,0,9.6])archRing(B,c,3.6,3.2,4.4,0,.7,.25,cp,10);B.box(-17.5,-6,0,17.5,.9,.5,st,'zy');B.box(-17.3,t-1.5,0,17.3,t-1,.4,cp,'z');pop();push(BR.a0,0,0,-PI/2);for(const k of[-1,1]){const a=k>0?13.4:-17,b=k>0?17:-13.4;B.quad([a,-1,0],[b,-1,0],[b,u,0],[a,u,0],s2)}pop();
      for(const w of[-13.05,-2.85,2.85,13.05]){const y=Y(CAB.end);push(CAB.end-1,y-.1,w);B.soft(0,0,0,5,1.6,1.5,cp,.18);pop()}}
    tower(T,Y(BR.t1),{st,s2,cp,dk,half});
    // ---- lamps: tall ones over the roadways on the outer trusses, lanterns on the walkway
    // red lights along the edge of the deck, between the lamps
    for(let s=BR.a1+24;s<BR.mid;s+=30)if(abs(s-BR.t1)>12)for(const k of[-1,1])BULBS.push([...wp(s,Y(s)+4.6,k*13.35),.62,1,.075,.045]);
    for(let s=45;s<BR.mid;s+=30){const y=Y(s),hi=s>BR.a1?4.1:1.1;if(abs(s-BR.t1)>12)for(const k of[-1,1]){push(s,y+hi,k*13.1,k>0?PI:0);const G=at(s).base;G.cyl(0,0,0,.11,.07,7.6-hi,8,ir);G.tube([[0,7.3-hi,0],[0,7.9-hi,.3],[0,8.05-hi,1.1]],[.06,.05,.045],6,ir);G.soft(0,7.93-hi,1.3,.3,.15,.62,ir,.04);G.box(-.11,7.9-hi,1.02,.11,7.94-hi,1.58,LENS('#ffeccb'),'Y');HALOS.push([...wp(0,7.85-hi,1.3),1.5,...hex('#ffc880'),0]);BULBS.push([...wp(0,7.85-hi,1.3),.55,1,.78,.48]);pop()}
      const x=s+15;if(x<BR.mid&&abs(x-BR.t1)>12&&x>40){const k=(round(s/30)&1)?1:-1;push(x,Y(x)+brLift(x),k*(BR.pw-.16));const G=at(x).base;G.cyl(0,0,0,.06,.045,3.1,8,ir);G.lathe(0,3.1,0,[[.1,0],[.17,.14],[.165,.3],[.11,.42]],9,LENS('#fff0cf'));G.lathe(0,3.52,0,sharp([[.19,0],[.07,.12],[.02,.26]]),9,ir);HALOS.push([...wp(0,3.35,0),1.1,...hex('#ffd093'),0]);pop()}}
    // gantry with the name of the bridge, over the lanes that lead onto it
    {const G=at(26).base;push(26,Y(26),0,-PI/2);for(const x of[-13.15,-2.95])G.box(x-.14,0,-.14,x+.14,6.6,.14,ir,'y');G.box(-13.2,6.1,-.16,-2.9,6.4,.16,ir,'');G.box(-13.2,7.3,-.16,-2.9,7.55,.16,ir,'');const w=7.6,h=w/UVR.sg_bridge.r,c=-8;G.box(c-w/2-.08,6.2,.16,c+w/2+.08,6.2+h+.16,.22,ir,'');G.pic('sg_bridge',c-w/2,6.28,c+w/2,6.28+h,.235,{g:.2});pop()}
    if(half)pop();pop()}
  // the lattice seen from far away: one strip per truss, drawn as a pattern that fades into an even grey instead of flickering
  {push(BR.x,0,BR.z,-PI*3/4);const G=SPAN.truss,m=tint(MAT.paint,TAN);for(const w of[-13.05,-2.85,2.85,13.05])for(let s=BR.a1;s<BR.len-BR.a1-.01;s+=8.6){const e=s+8.6,o=abs(w)>5,lo=o?-1.2:-.4;if(!o&&min(abs(s+4.3-BR.t1),abs(s+4.3-BR.t2))<BR.ty+4)continue;for(const f of[1,-1]){const a=[s,brY(s)+lo,w],b=[e,brY(e)+lo,w],c=[e,brY(e)+3.8,w],d=[s,brY(s)+3.8,w];f>0?G.quad(a,b,c,d,m,[s/5,0,e/5,1]):G.quad(b,a,d,c,m,[e/5,0,s/5,1])}}pop()}}
// ---- one tower. y: height of the roadway. The plan is three piers with two slender pointed gates between them, as on the real one
function tower(G,y,{st,s2,cp,dk}){const H=BR.top,hx=BR.ty,hw=7.25,ow=21.3,sp=y+25.6,rise=10.1,cn=9.35,aw=5.15,lw=61.6,lt=tint(MAT.lime,'#d9cdcb');push(BR.t1,0,0);
  // a ring of four walls that may lean inwards, and a flat ring that closes a step
  const band=(x,w,y0,y1,x1,w1,m,c0=0)=>{const a=[[-x,y0,c0+w],[x,y0,c0+w],[x,y0,c0-w],[-x,y0,c0-w]],b=[[-x1,y1,c0+w1],[x1,y1,c0+w1],[x1,y1,c0-w1],[-x1,y1,c0-w1]];for(let i=0;i<4;i++){const j=(i+1)%4;G.quad(a[i],a[j],b[j],b[i],m)}},lid=(x,w,y0,m,c0=0)=>G.quad([-x,y0,c0+w],[x,y0,c0+w],[x,y0,c0-w],[-x,y0,c0-w],m);
  // ---- in the water: a plinth, then the body up to the roadway
  band(12.4,25.2,-9,WL+.9,12.2,25,dk);band(12.2,25,WL+.9,1.6,12.2,25,s2);band(12.2,25,1.6,2.6,10.7,23.5,cp);band(10.7,23.5,2.6,8.2,10.5,23.3,s2);band(10.5,23.3,8.2,9,9.4,22.3,cp);band(9.4,22.3,9,y-3.4,9.05,21.95,st);
  for(const[a,b,h0,h1]of[[9.05,21.95,y-3.4,y-3.0],[9.6,22.5,y-3.0,y-2.4]]){band(a,b,h0,h1,9.6,22.5,cp)}band(9.6,22.5,y-2.4,y-1.3,8.2,21.5,cp);lid(8.2,21.5,y-1.3,cp);
  // tall shallow niches in the body below the roadway
  for(const f of[-1,1]){push(0,0,0,f*PI/2);for(const[c,w]of[[-9.35,3.3],[9.35,3.3]]){const z=9.32;archWall(G,c-w-1.2,c+w+1.2,9.4,y-3.5,z,[[c,w,14.2,2.2,10]],st,.7,lt,6)}pop()}
  // ---- the two gates: a wall a little behind the piers, its openings as deep as the tower is thick
  for(const f of[-1,1]){push(0,0,0,f*PI/2);archWall(G,-ow+1.5,ow-1.5,y-1.3,lw,hw,[[-cn,aw,sp,rise,y-1.3],[cn,aw,sp,rise,y-1.3]],st,hw,0,12);
    for(const c of[-cn,cn]){archRing(G,c,aw,sp,rise,hw,1.05,.34,cp,14);archRing(G,c,aw+1.05,sp,rise+1.45,hw,.4,.6,lt,14)
      // the ring goes on down the sides of the gate
      for(const k of[-1,1]){const a=c+k*aw,b=a+k*1.05;G.box(min(a,b),y-1.3,hw,max(a,b),sp,hw+.34,cp,'zyY');for(let q=0;q<3;q++)G.box(min(a,a+k*1.3),sp-.9-q*8.2,hw,max(a,a+k*1.3),sp-.35-q*8.2,hw+.5,cp,'z')}
      // keystone
      G.box(c-.55,sp+rise-.3,hw,c+.55,sp+rise+2.1,hw+.72,cp,'z')}
    pop()}
  // ---- piers: buttresses that step back twice on their way up
  const pier=(c0,w)=>{const z0=c0-w,z1=c0+w;band(hx,w,y-1.3,sp-6,hx,w,s2,c0);band(hx,w,sp-6,sp-4.9,hx-.34,w-.22,cp,c0);band(hx-.34,w-.22,sp-4.9,sp+6.4,hx-.34,w-.22,s2,c0);band(hx-.34,w-.22,sp+6.4,sp+7.5,hx-.6,w-.4,cp,c0);band(hx-.6,w-.4,sp+7.5,lw-1.2,hx-.6,w-.4,s2,c0);
    for(const f of[-1,1]){push(0,0,0,f*PI/2);const c=f>0?-c0:c0;for(const[h0,h1,q]of[[y+2.4,sp-8.2,hx],[sp-2.6,sp+4.8,hx-.34]])for(const k of[-1,1])G.box(c+k*(w*.56)-w*.3,h0,q,c+k*(w*.56)+w*.3,h1,q+.16,lt,'z');pop()}};
  pier(0,3.55);pier(-17.85,3.3);pier(17.85,3.3);
  // the narrow sides: a broad buttress with three steps and a belt on each
  for(const k of[-1,1]){push(0,0,k*21.15,k>0?0:PI);G.box(-4.6,y-1.3,0,4.6,sp-6,1.5,st,'zY');G.quad([-4.6,sp-6,1.5],[4.6,sp-6,1.5],[4.2,sp-4.6,.9],[-4.2,sp-4.6,.9],cp);for(const q of[-1,1])G.quad(...(q>0?[[4.6,sp-6,1.5],[4.6,sp-6,0],[4.2,sp-4.6,0],[4.2,sp-4.6,.9]]:[[-4.6,sp-6,0],[-4.6,sp-6,1.5],[-4.2,sp-4.6,.9],[-4.2,sp-4.6,0]]),cp);G.box(-4.2,sp-4.6,0,4.2,sp+8,.9,st,'zY');G.quad([-4.2,sp+8,.9],[4.2,sp+8,.9],[4.2,sp+9.4,0],[-4.2,sp+9.4,0],cp);for(const h of[y+6,y+14])G.box(-4.75,h,0,4.75,h+.5,1.66,cp,'z');pop()}
  // ---- head: corbels, a deep cornice, panels, and a flat roof with a low wall
  const bx=hx+.15,bw=ow+.15;band(bx-.5,bw-.4,lw-1.2,lw-.6,bx,bw,cp);band(bx,bw,lw-.6,lw,bx,bw,cp);lid(bx,bw,lw,cp);band(bx-.55,bw-.5,lw,H-3.1,bx-.55,bw-.5,st);
  for(const f of[-1,1]){push(0,0,0,f*PI/2);const z=bx-.55;for(let i=0;i<9;i++){const c=lerp(-18.9,18.9,i/8);G.box(c-1.55,lw+1.0,z,c+1.55,H-4.3,z+.2,lt,'z');G.box(c-1.15,lw+1.4,z+.2,c+1.15,H-4.7,z+.21,tint(MAT.lime,'#b5a8a6'),'zxXyY')}for(let i=0;i<22;i++){const c=lerp(-20.4,20.4,i/21);G.box(c-.34,H-3.9,z,c+.34,H-3.1,z+.75,cp,'z')}pop();
    push(0,0,0,f>0?0:PI);const z2=bw-.5;for(let i=0;i<3;i++){const c=(i-1)*4.7;G.box(c-1.55,lw+1.0,z2,c+1.55,H-4.3,z2+.2,lt,'z')}for(let i=0;i<8;i++){const c=lerp(-6.9,6.9,i/7);G.box(c-.34,H-3.9,z2,c+.34,H-3.1,z2+.75,cp,'z')}pop()}
  lid(bx+.4,bw+.4,H-1.5,cp);band(bx-.5,bw-.45,H-3.1,H-2.6,bx+.35,bw+.35,cp);band(bx+.35,bw+.35,H-2.6,H-1.5,bx+.4,bw+.4,cp);band(bx-.3,bw-.3,H-1.5,H-.3,bx-.3,bw-.3,st);band(bx-.3,bw-.3,H-.3,H,bx-.55,bw-.55,cp);lid(bx-.55,bw-.55,H,tint(MAT.tar,'#a8a298'));
  // saddle boxes where the cables go in, a mast with a flag, and a red lamp for the birds
  for(const k of[-13.05,-2.85,2.85,13.05])for(const q of[-1,1]){push(q*(bx-.4),CAB.ty-.15,k,q*PI/2);G.soft(0,-1.0,0,1.9,2,1.5,cp,.16);pop()}
  const fl=tint(MAT.steel,'#e8ecf0');G.cyl(0,H,0,.16,.07,11,8,fl);G.ball(0,H+11.1,0,.2,8,MAT.gold);HALOS.push([...wp(0,H+11.3,0),1.6,1,.12,.08,0]);BULBS.push([...wp(0,H+11.3,0),.8,1,.10,.06]);pop()}
