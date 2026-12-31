// ================================================================ things that move without geometry work: screens, chasing bulbs, water
// SCR holds one record per screen (eight vec4), read by the screen shader
const SCR=[],NR=8;
// kind 0 picture slides, 1 running text, 2 chasing bulbs, 3 waves of colour, 4 colour waves behind a picture
function screenRec(kind,arts,o={}){const A=(arts||[]).map(n=>{const r=UVR[n];if(!r)throw new Error('no art '+n);return r}),v=[[kind,o.per||6,o.ph||0,o.b??1.25],[o.px||64,o.py||36,A.length,o.sp||.06]];for(let i=0;i<4;i++){const r=A[i]||A[0];v.push(r?[r.u0,r.v0,r.u1,r.v1]:[0,0,1,1])}v.push([0,1,2,3].map(i=>(A[i]||A[0]||{l:PAGE0}).l-PAGE0));v.push([...hex(o.c||'#ffffff').map(q=>Math.pow(q,2.2)),o.k||0]);SCR.push({v});return SCR.length-1}
const scrMat=(id,o={})=>({l:id,s:1,c:hex(o.c||'#fff'),g:0,m:0,e:0,i:0,sig:0,ao:1});
// flat screen facing +z; pitch is the size of one lamp
function screen(arts,x0,y0,x1,y1,z,o={}){const p=o.pitch||.05,id=screenRec(o.kind??0,arts,{px:round((x1-x0)/p),py:round((y1-y0)/p),...o});here((x0+x1)/2,z);K.scr.quad([x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z],scrMat(id),[0,0,1,1]);return id}
// running text: keeps the lettering in proportion whatever the length of the board
function ticker(art,x0,y0,x1,y1,z,o={}){const r=UVR[art],rep=(x1-x0)/(y1-y0)/r.r;const id=screenRec(1,[art],{px:round((x1-x0)/(o.pitch||.05)),py:round((y1-y0)/(o.pitch||.05)),sp:(o.v||1.1)/((y1-y0)*r.r),...o});here((x0+x1)/2,z);K.scr.quad([x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z],scrMat(id),[0,0,rep,1]);return id}
// a line of chasing bulbs from a to b (points on a face, seen from +z), h high
let BULB={};const bulbId=(c='#ffdf9a',k=0)=>BULB[c+k]??(BULB[c+k]=screenRec(2,null,{c,k,sp:7}));
function bulbs(a,b,h=.16,o={}){const id=bulbId(o.c,o.k||0),dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=hypot(dx,dy,dz),n=round(l/h),m=scrMat(id),s=o.off||0;let nx=-dy/l*h/2,ny=dx/l*h/2;if(abs(dx)<1e-6&&abs(dy)<1e-6){nx=0;ny=h/2}K.scr.quad([a[0]-nx,a[1]-ny,a[2]],[b[0]-nx,b[1]-ny,b[2]],[b[0]+nx,b[1]+ny,b[2]],[a[0]+nx,a[1]+ny,a[2]],m,[s,0,s+n,1])}
// objects with a motion of their own
const MOVERS=[];
const solo=fn=>{const G=new Geo,k=K,x=X;K={base:G,fine:G,glass:G,over:G,cut:G,scr:G,wat:G,pool:G};X=[1,0,0,0,0,1,0,0,0,0,1,0];fn(G);K=k;X=x;return G};
const mover=o=>{MOVERS.push(o);return o};

const SCREENF=n=>LIGHT+`
uniform highp sampler2D tD;
#define RV(i) texelFetch(tD,ivec2((i)%8,(i)/8),0)
vec3 art(vec2 u,vec4 r,float l,vec2 dx,vec2 dy){vec2 s=r.zw-r.xy;return textureGrad(tA,vec3(mix(r.xy,r.zw,clamp(u,0.,1.)),l),dx*s,dy*s).rgb;}
vec3 hue(float h){return clamp(abs(fract(h+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.);}
void main(){int id=int(vMat.x+.5)*${NR};vec4 a=RV(id),b=RV(id+1),c=RV(id+7);vec2 u=vUv,dx=dFdx(u),dy=dFdy(u);vec3 N=normalize(vN),V=normalize(vW-cameraPosition),col=vec3(0.);float t=uTime+a.z;
  vec4 cn=canyon(vW,N);float nl=max(dot(N,uSun),0.),sh=nl>0.?sunlit():0.;vec3 amb=uSunC*nl*sh+cn.rgb;
  if(a.x<.5){float n=b.z,k=t/a.y,i=mod(floor(k),n),f=fract(k),p=mod(i+n-1.,n);vec2 z=(u-.5)*(1.-.05*f)+.5;int A=id+2+int(i+.5),B=id+2+int(p+.5);float la=RV(id+6)[int(i+.5)],lb=RV(id+6)[int(p+.5)];col=art(z,RV(A),la,dx,dy);
    float w=clamp(f*a.y/.7,0.,1.);if(n>1.5&&w<1.){vec3 q=art((u-.5)*.95+.5,RV(B),lb,dx,dy);float m=mod(i,3.);float e=m<.5?step(fract(u.x*8.),w):m<1.5?step(1.-u.y,w):step(length((u-.5)*vec2(1.,.7)),w*.72);col=mix(q,col,e);}}
  else if(a.x<1.5){vec2 q=vec2(fract(u.x+t*b.w),u.y);col=art(q,RV(id+2),RV(id+6).x,dx,dy);}
  else if(a.x<2.5){vec2 q=vec2(fract(u.x)-.5,u.y-.5);float i=floor(u.x),d=length(q),on=c.a<.5?step(.45,fract((i-floor(t*b.w))/4.)):c.a<1.5?step(.5,fract((i+floor(t*3.))/2.)):.8+.2*sin(t*5.+i*2.4);float px=max(length(dx),length(dy));float disc=1.-smoothstep(.30-px*.3,.34+px*.5,d);float avg=smoothstep(.35,1.4,px);on=mix(on,.62,avg);disc=mix(disc,.36,avg);
    vec3 em=c.rgb*on*(1.6*disc+.35*exp(-d*d*9.))*a.w;vec3 back=vec3(.10,.09,.08)*RECIPROCAL_PI*amb;float hl=(1.-avg)*exp(-dot(q-vec2(-.1,-.12),q-vec2(-.1,-.12))*160.)*.5;gl_FragColor=vec4(haze(back+em+vec3(.55)*RECIPROCAL_PI*amb*disc*.35+hl*amb),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    return;}
  else {vec2 q=u*vec2(b.x,b.y)*.045;float w=sin(q.x*1.7+t*.9)+sin(q.y*2.1-t*1.3)+sin((q.x+q.y)*1.1+t*.7)+sin(length(q-vec2(2.,1.))*2.4-t*1.6);col=mix(c.rgb,hue(.55+.09*w+.03*t),.75)*(.55+.45*sin(w*2.2+t));if(a.x>3.5){vec4 r=RV(id+2);vec4 p=textureGrad(tA,vec3(mix(r.xy,r.zw,u),RV(id+6).x),dx*(r.zw-r.xy),dy*(r.zw-r.xy));col=mix(col*.8,p.rgb*1.1,p.a);}}
  // single lamps show when you stand close
  vec2 g=u*b.xy,gp=abs(fract(g)-.5);float px=max(length(dFdx(g)),length(dFdy(g))),dots=1.-smoothstep(.12,.5,px);if(a.x>.5&&a.x<1.5)dots*=.8;col*=mix(1.,1.45*(1.-smoothstep(.26,.48,max(gp.x,gp.y)*.6+length(gp)*.5)),dots);
  col=col*a.w+vec3(.02)*RECIPROCAL_PI*amb;float f=.03+.5*pow(1.-clamp(-dot(N,V),0.,1.),5.);col+=mirror(reflect(V,N),.35)*f*.5;
  gl_FragColor=vec4(haze(col),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// Water. aMat.x kind: 0 basin with mosaic floor, 1 falling sheet, 2 water over rock, 3 jet, 4 natural pond, 5 mist with a rainbow in it.
// aMat.y and .z two strengths, aCol tint and foam. Falling water: uv = metres along the lip, metres fallen
const wat=(kind,g=.5,m=.5,c='#ffffff')=>({l:kind,s:1,c:hex(c),g,m,e:0,i:0,sig:0,ao:1});
const WATERF=()=>LIGHT.replace('precision highp float;',`#define MOSAIC ${L.mosaic}\n#define GRAVEL ${L.gravel}\nprecision highp float;`)+`
vec4 nz(vec2 p){return texture(tT,vec3(p,float(NOISE)));}
// the falls at night: lamps under the water, their colour wanders slowly from gold over rose to turquoise
vec3 wash(vec3 p){vec2 q=p.xz-vec2(115.,-109.);float f=1.-smoothstep(24.,27.,length(q));if(f<=0.)return vec3(0.);float a=uTime*.11+p.y*.085+sin(atan(q.x,q.y)*2.)*.7;vec3 g=vec3(1.,.60,.22),r=vec3(1.,.30,.46),t=vec3(.10,.78,.86);float k=mod(a,3.);return f*uNight*(k<1.?mix(g,r,smoothstep(0.,1.,k)):k<2.?mix(r,t,smoothstep(0.,1.,k-1.)):mix(t,g,smoothstep(0.,1.,k-2.)));}
void main(){int kd=int(vMat.x+.5);vec3 N=normalize(vN),V=vW-cameraPosition;float vd=length(V);V/=vd;float t=uTime,p1=vMat.y/255.,p2=vMat.z/255.,foam=vCol.a;vec3 col;float a=1.;vec4 cn=canyon(vW,N);vec3 amb=cn.rgb;float sh=sunlit();
 if(kd==0||kd==4){vec2 p=vW.xz;float fade=exp(-vd*.012);
  vec2 g=(nz(p*.31+vec2(t*.021,t*.013)).rg-.5)+(nz(p*.53+vec2(-t*.027,t*.022)).gr-.5)+(nz(p*1.23+vec2(t*.05,-t*.043)).bg-.5)*.8;
  float amp=(p1*.42+foam*.34)*mix(.30,1.,exp(-vd*.055));if(uWx.x>.01&&vd<30.&&uBake<.5)g+=(rings(p)+rings(p*.71+3.7))*uWx.x*1.5*exp(-vd*.07)/max(amp,.1)*.34;if(kd==0){vec2 c=p-vec2(115.,-109.);float r=length(c)+.001;g+=c/r*sin(r*5.2-t*5.)*.22*exp(-abs(r-14.5)*.35);}
  vec3 M=normalize(vec3(g.x*amp,1.,g.y*amp));float nv=clamp(-dot(M,V),.0,1.);vec3 R=reflect(V,M);R.y=abs(R.y);float F=.02+.98*pow(1.-nv,5.);
  float d=p2*3.;vec3 rf=refract(V,M,.75);vec2 q=p+rf.xz/max(-rf.y,.3)*d;float path=d/max(-rf.y,.3);
  vec3 bed;vec3 ab;if(kd==0){vec4 m=texture(tT,vec3(q*.62,float(MOSAIC)));bed=m.rgb*vCol.rgb;ab=exp(-path*vec3(.62,.16,.12));}else{vec4 m=texture(tT,vec3(q*.4,float(GRAVEL)));bed=m.rgb*vec3(.34,.36,.24)*vCol.rgb;ab=exp(-path*vec3(1.1,.62,.95));}
  float k1=nz(q*.42+vec2(t*.03,t*.02)).r,k2=nz(q*.47-vec2(t*.026,t*.031)).g;float ca=pow(clamp(1.-abs(k1-k2)*5.,0.,1.),3.);
  vec3 un=bed*RECIPROCAL_PI*(uSunC*sh*uSun.y*(.55+ca*1.7)+amb*.9)*ab+(kd==4?vec3(.010,.022,.014):vec3(.004,.020,.026))*(1.-ab.r)*(amb+uSunC*sh*.6);if(uNight>0.&&kd==0)un+=mix(wash(vW),vec3(.08,.75,.85)*uNight,.55)*(bed*(.45+ca*1.5)*ab+vec3(.02,.05,.06))*(.55+.45*nz(p*.05).r);
  col=mix(un,mirror(R,.03+.12*(1.-fade)),F)+uSunC*sh*pow(max(dot(R,uSun),0.),420.)*7.*(1.-foam*.6);
  float fn=nz(p*.55+g*.10+vec2(t*.03,-t*.02)).r*.62+nz(p*1.7+vec2(-t*.09,t*.07)).b*.42;float f=smoothstep(1.02-foam*1.05,1.42-foam*1.05,fn+.12);col=mix(col,vec3(.86,.92,.94)*(.62+.55*nz(p*1.3+g*.2+t*.03).g)*RECIPROCAL_PI*(uSunC*sh*uSun.y+amb),f*.94);}
 else if(kd==5){vec2 u=vUv;float n=nz(vec2(vW.x+vW.z,vW.y)*.11+vec2(t*.02,-t*.05)).r*.7+nz(vW.xz*.2+vec2(vW.y*.2,t*.04)).g*.5;a=p1*u.y*u.y*smoothstep(.25,.95,n)*smoothstep(.6,3.5,vd);col=vec3(.9)*RECIPROCAL_PI*(uSunC*sh*.75+amb)+wash(vW)*.55*u.y;
  float an=degrees(acos(clamp(dot(V,-uSun),-1.,1.)));vec3 b=exp(-pow((vec3(an)-vec3(42.3,41.3,40.3))/.75,vec3(2.)));float b2=dot(b,vec3(.34));col+=b*sh*2.2*uDk;a=max(a,b2*sh*uDk*p2*u.y*.55*smoothstep(1.,3.,vd));}
 else {if(dot(N,V)>0.)N=-N;vec3 T=normalize(cross(vec3(0.,1.,0.),N)+1e-5);float y=max(vUv.y,0.),x=vUv.x,sp=kd==2?.62:1.;float ph=sqrt(y*.42+.03)*2.3*(kd==2?1.5:1.)-t*sp;if(kd==3)ph=y*.8-t*2.6;
  float wob=.05*sin(y*.7+x*1.3)+.03*sin(y*1.9-t*.7);vec4 A=nz(vec2(x*.33+wob,ph*.21)),B=nz(vec2(x*.95+.31+wob,ph*.33+.2)),C=nz(vec2(x*.07+.6,ph*.13)),D=nz(vec2(x*2.3+wob,ph*.62)),E=nz(vec2(x*.6,ph*1.1+y*.05));
  float s=A.r*.34+B.g*.33+C.r*.20+D.b*.17+(E.b-.5)*.16*smoothstep(.5,4.,y);float w=smoothstep(.40,.78,s+foam*.42+p2*.16+(kd==3?.2:0.));
  float body=kd==2?.62+.38*w:mix(.40,.96,w);float torn=smoothstep(.16,.44,s+p1*.55-foam*.10);a=body*torn;if(kd==3){float ed=abs(dot(N,V)),br=nz(vec2(x*2.+y*.35,y*1.1-t*3.4)).b*.55+nz(vec2(x*5.,y*2.6-t*6.)).g*.5;a=p1*1.25*smoothstep(.05,.75,ed)*smoothstep(.22+y*.045,.52+y*.05,br+.12);}
  vec3 M=normalize(N+T*(B.g-.5)*.9+T*(D.b-.5)*.7+vec3(0.,1.,0.)*(A.g-.5)*.4);float sn=dot(M,uSun);
  float thr=abs(sn)*.62+.30;vec3 wh=vec3(.90,.945,.96)*RECIPROCAL_PI*(uSunC*sh*thr+amb*1.05);vec3 R=reflect(V,M);float F=.03+.97*pow(1.-clamp(-dot(M,V),0.,1.),5.);
  vec3 cl=mix(vec3(.10,.17,.18)*RECIPROCAL_PI*(amb+uSunC*sh*.35)*vCol.rgb,mirror(R,.12),clamp(F+.16,0.,1.));col=mix(cl,wh,w)+uSunC*sh*pow(max(dot(R,uSun),0.),60.)*.5;if(uNight>0.)col+=wash(vW)*(.10+.62*w)*(.45+.55*exp(-max(0.,mod(vW.y-1.,6.5))*.28));}
 if(a<.004)discard;gl_FragColor=vec4(haze(col),clamp(a,0.,1.));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
