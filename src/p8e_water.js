// ================================================================ the water of the bay: a sea of 96 waves, worked out on the graphics card, with swell that breaks on the beach, white caps, the sky, the city and the bridge mirrored in it
// Two tiles of sea that repeat, one 192 m wide with the long waves, one 29 m wide with the chop. Every wave fits its tile a whole number of times.
const SEA={L:[192,29],rot:[0,.62],N:48,dir:[.42,-.91],hs:4.1,kp:TAU/68,g:9.81};
function seaWaves(){const r=rng(4242),c2=SEA.hs*SEA.hs/16*2.5*SEA.kp*SEA.kp,out=[];for(const[q,l0,l1,wide]of[[0,110,8.5,.40],[1,8.5,.34,.85]]){const L=SEA.L[q],W=[],seen=new Set,dl=Math.log(l0/l1)/SEA.N,a0=Math.atan2(SEA.dir[1],SEA.dir[0])+SEA.rot[q];for(let i=0;i<SEA.N;i++){let kx,kz,t=0;do{const la=l0*Math.exp(-dl*(i+r())),g=(r()+r()+r()+r()-2)*1.2,a=a0+g*wide*(1+.9*sstep(40,8,la));kx=round(cos(a)*L/la);kz=round(sin(a)*L/la)}while((seen.has(kx*999+kz)||(!kx&&!kz))&&t++<30);seen.add(kx*999+kz);kx*=TAU/L;kz*=TAU/L;const k=hypot(kx,kz),A=sqrt(2*c2*dl*Math.exp(-1.25*(SEA.kp/k)**2))/k*(.75+.5*r());W.push({kx,kz,a:A,w:sqrt(SEA.g*k+.000074*k*k*k),p:r()*TAU,nx:kx/k,nz:kz/k})}out.push(W)}return out}
// shared by card and processor: how the shore tames the waves, and the rollers that run up the beach
const SHOREG=`
float shoreAmp(float d,float b){return mix(mix(.0,mix(.58,1.,smoothstep(2.,70.,d)),smoothstep(-5.,1.,d)),smoothstep(-5.,52.,d)*.92+.06,b);}
// x height, y foam, z steepness towards the water
vec3 surf(float d,float b,vec2 p,float t){if(b<.02||d>72.||d<-9.)return vec3(0.);float v=sin(p.x*.071+p.y*.043)*.5+sin(p.x*.023-p.y*.037+2.)*.5,v2=sin(p.x*.11-p.y*.06+1.)*.5+.5,ph=(d*.36+t*1.16+v*1.7)/6.2831853,c=fract(ph),id=floor(ph),sz=.72+.42*fract(sin(id*12.9898)*43758.5453);
 float H=1.35*sz*smoothstep(66.,22.,d)*smoothstep(-1.5,11.,d)*b*(.72+.42*v2),e1=exp(-c*3.3),e2=exp(-(1.-c)*13.);float br=smoothstep(25.+6.*v2,13.+5.*v2,d);
 float y=H*(e1+e2-.34)+b*.24*sin(t*1.16+v*1.7+.5)*smoothstep(12.,1.,d);float f=br*(.95*exp(-c*3.1)+smoothstep(.90,1.,c))*smoothstep(-2.5,1.5,d)*b;return vec3(y,f,H*.0573*(-3.3*e1+13.*e2));}
`;
const surfJS=(d,b,x,z,t)=>{if(b<.02||d>72||d<-9)return 0;const v=sin(x*.071+z*.043)*.5+sin(x*.023-z*.037+2)*.5,v2=sin(x*.11-z*.06+1)*.5+.5,ph=(d*.36+t*1.16+v*1.7)/TAU,id=floor(ph),c=ph-id,h=sin(id*12.9898)*43758.5453,sz=.72+.42*(h-floor(h)),H=1.35*sz*sstep(66,22,d)*sstep(-1.5,11,d)*b*(.72+.42*v2);return H*(exp(-c*3.3)+exp(-(1-c)*13)-.34)+b*.24*sin(t*1.16+v*1.7+.5)*sstep(12,1,d)};
const shoreAmpJS=(d,b)=>lerp(lerp(0,lerp(.58,1,sstep(2,70,d)),sstep(-5,1,d)),sstep(-5,52,d)*.92+.06,b);
const SEAF=`precision highp float;precision highp int;
layout(location=0) out highp vec4 o0;layout(location=1) out highp vec4 o1;in vec2 u;uniform vec4 uA[${SEA.N}];uniform float uL;uniform float uQ;uniform float uAmp;uniform float uDk2;uniform float uPer;uniform sampler2D tP;
void main(){vec2 p=u*uL;float h=0.,xx=0.,zz=0.,xz=0.;vec2 D=vec2(0.),s=vec2(0.);for(int i=0;i<${SEA.N};i++){vec4 w=uA[i];float th=dot(w.xy,p)+w.w,c=cos(th)*w.z,q=sin(th)*w.z,k=length(w.xy);h+=c;D-=w.xy/k*q;s-=w.xy*q;vec3 j=vec3(w.x*w.x,w.y*w.y,w.x*w.y)*(c/k);xx-=j.x;zz-=j.y;xz-=j.z;}
 h*=uAmp;D*=uQ*uAmp;s*=uAmp;xx*=uQ*uAmp;zz*=uQ*uAmp;xz*=uQ*uAmp;float J=(1.+xx)*(1.+zz)-xz*xz;s/=max(vec2(.42),vec2(1.+xx,1.+zz));
 float f=smoothstep(.70,.30,J);if(uPer>.5){vec2 e=vec2(.8/float(textureSize(tP,0).x),0.);float o=.4*texture(tP,u).a+.15*(texture(tP,u+e).a+texture(tP,u-e).a+texture(tP,u+e.yx).a+texture(tP,u-e.yx).a);f=max(f,o*uDk2);}
 o0=vec4(D.x,h,D.y,f);o1=vec4(s,dot(s,s),J);}`;
const SEAV2=`${BRGL}
${SHOREG}
attribute vec2 aG;varying vec2 vUv;varying vec4 vCol;flat varying vec4 vMat;varying vec3 vSC;
#ifdef USE_SHADOWMAP
 #if NUM_DIR_LIGHT_SHADOWS > 0
 varying vec4 vLC;
 #endif
#endif
varying vec3 vW;varying vec3 vN;varying vec2 vX;varying vec3 vS;uniform vec4 uGr;uniform vec2 uTt;uniform sampler2D tB0;uniform sampler2D tS0w;uniform highp sampler2D tSD;uniform vec2 uCh;uniform float uTime;uniform vec4 uRo;
void main(){float r=aG.x<0.?0.:uGr.z*pow(uGr.w,aG.x),sp=max(r*(uGr.w-1.),r*uTt.x);vec2 x=uGr.xy+r*vec2(cos(aG.y*uTt.x),sin(aG.y*uTt.x));
 vec2 sd=textureLod(tSD,(x-vec2(${GLF(SDF.x)},${GLF(SDF.z)}))/vec2(${GLF(SDF.w)},${GLF(SDF.d)}),0.).rg;float A=shoreAmp(sd.x,sd.y);vec4 D=textureLod(tB0,x/${GLF(SEA.L[0])},max(0.,log2(sp*float(textureSize(tB0,0).x)/${GLF(SEA.L[0])})));
 vec3 o=D.xyz*A;float f2=1.-smoothstep(60.,130.,r);if(f2>0.){vec2 x2=mat2(uRo.x,uRo.y,-uRo.y,uRo.x)*x;vec3 E=textureLod(tS0w,x2/${GLF(SEA.L[1])},max(0.,log2(sp*float(textureSize(tS0w,0).x)/${GLF(SEA.L[1])}))).xyz;E.xz=mat2(uRo.x,-uRo.y,uRo.y,uRo.x)*E.xz;o+=E*f2*A*uCh.y;}
 vec3 sf=surf(sd.x,sd.y,x,uTime);o.y+=sf.x;vW=vec3(x.x+o.x,${GLF(WL)}+o.y,x.y+o.z);vX=x;vS=vec3(sd,o.y);vN=vec3(0.,1.,0.);vUv=vec2(0.);vCol=vec4(0.);vMat=vec4(0.);vSC=vec3(0.);
#ifdef USE_SHADOWMAP
 #if NUM_DIR_LIGHT_SHADOWS > 0
 vLC=vec4(0.);
 #endif
#endif
 gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`;
const SEAF2=()=>LIGHT+`
${SHOREG}
varying vec2 vX;varying vec3 vS;uniform sampler2D tB0;uniform sampler2D tB1;uniform sampler2D tS1w;uniform sampler2D tR;uniform mat4 uVR;uniform float uRf;uniform highp sampler2D tSD;uniform vec2 uCh;uniform vec4 uRo;uniform vec3 uSkyZ;uniform vec3 uSkyM;uniform vec3 uGlowH;uniform vec3 uGrey;uniform float uOv;
vec4 nz(vec2 p){return texture(tT,vec3(p,float(NOISE)));}
vec3 skyAt(vec3 d){float h=max(d.y,0.);vec3 c=mix(uSkyM,uSkyZ,smoothstep(.05,.85,h));c=mix(uHaze,c,smoothstep(-.01,.30,h));float az=max(dot(normalize(d.xz+1e-5),normalize(uSunD.xz+1e-5)),0.);c+=uGlowH*(pow(az,3.)*exp(-h*6.5)*.62+pow(az,14.)*exp(-h*13.)*.55);float s=max(dot(d,uSunD),0.);c+=uGlowC*pow(s,8.)*.35;if(uOv>0.)c=mix(c,mix(uHaze,uGrey,smoothstep(.03,.34,h)),uOv);return c;}
// does the roadway or a tower stand between this spot and the sun?
float bridgeShade(vec3 p){if(uSun.y<.06)return 1.;vec2 q=brSW(p.xz),r=vec2(uSun.z-uSun.x,-uSun.x-uSun.z)*.70710678;float t=(brY(clamp(q.x,0.,${GLF(BR.len)}))-p.y)/uSun.y;vec2 e=q+r*t;t=(brY(clamp(e.x,0.,${GLF(BR.len)}))-p.y)/uSun.y;e=q+r*t;float sf=.4+t*.010,s=1.;if(e.x>0.&&e.x<${GLF(BR.len)})s=1.-(smoothstep(13.4+sf,13.4-sf,abs(e.y)))*.92;
 for(int i=0;i<2;i++){float c=i==0?${GLF(BR.t1)}:${GLF(BR.t2)};vec3 a=vec3(c-8.,-20.,-21.3),b=vec3(c+8.,${GLF(BR.top)},21.3),o=vec3(q.x,p.y,q.y),d=vec3(r.x,uSun.y,r.y)+1e-5,u=(a-o)/d,v=(b-o)/d,lo=min(u,v),hi=max(u,v);float n=max(max(lo.x,lo.y),lo.z),f=min(min(hi.x,hi.y),hi.z);if(f>0.)s*=1.-.9*smoothstep(-1.5,1.5,f-max(n,0.));}return s;}
void main(){vec3 V=vW-cameraPosition;float vd=length(V);V/=vd;vec2 sd=vS.xy;float A=shoreAmp(sd.x,sd.y);
 // ---- how steep the water stands here, and how rough it is below the size of a pixel
 vec4 a=texture(tB1,vX/${GLF(SEA.L[0])});vec2 x2=mat2(uRo.x,uRo.y,-uRo.y,uRo.x)*vX;vec4 b=texture(tS1w,x2/${GLF(SEA.L[1])});vec2 x3=mat2(.829,.559,-.559,.829)*vX;vec4 r1=texture(tS1w,x3/5.3+vec2(.37,.11));
 float gust=.55+.9*nz(vX*.0021+uTime*vec2(-.0011,.0024)).r,g2=mix(.9,1.15,nz(vX*.011).g)*gust*uCh.y*mix(.55,1.,A);mat2 B=mat2(uRo.x,-uRo.y,uRo.y,uRo.x),C3=mat2(.829,-.559,.559,.829);
 vec2 s=a.xy*A+B*b.xy*g2+C3*r1.xy*g2*.55;float va=max(a.z-dot(a.xy,a.xy),0.)*A*A+max(b.z-dot(b.xy,b.xy),0.)*g2*g2+max(r1.z-dot(r1.xy,r1.xy),0.)*g2*g2*.30+.0009+.006*g2*g2*(1.-exp(-vd*.02));
 vec3 sf=surf(sd.x,sd.y,vX,uTime);if(sf.z!=0.){vec2 e=vec2(2.5,0.),o=vec2(${GLF(SDF.x)},${GLF(SDF.z)}),w=vec2(${GLF(SDF.w)},${GLF(SDF.d)});vec2 gd=vec2(texture2D(tSD,(vX+e-o)/w).r-texture2D(tSD,(vX-e-o)/w).r,texture2D(tSD,(vX+e.yx-o)/w).r-texture2D(tSD,(vX-e.yx-o)/w).r)/5.;s+=gd*sf.z;}
 if(uWx.x>.01&&vd<34.&&uBake<.5)s+=(rings(vW.xz)+rings(vW.xz*.71+3.7))*uWx.x*.5*exp(-vd*.06);
 vec3 N=normalize(vec3(-s.x,1.,-s.y));float nv=dot(N,-V);if(nv<.02){N=normalize(N-V*(.02-nv));nv=.02;}float sg=sqrt(va);
 // ---- mirror: sky first, then bridge, towers and lamps, drawn long by the waves
 float F=.02+.98*pow(1.-nv,5.*exp(-2.69*sg))/(1.+22.7*sg*sg*sqrt(sg));vec3 R=reflect(V,N);R.y=abs(R.y)+.55*sg*(1.-nv)*.6;R=normalize(R);vec3 rf=skyAt(normalize(R+vec3(0.,sg*.5,0.)));
 if(uRf>0.&&uBake<.5){vec4 m=vec4(0.);float D=clamp(vd*.9,60.,420.),ld=clamp(log2((sg*.60+.005)*float(textureSize(tR,0).y)*.55),0.,4.5);for(int i=0;i<TAPS;i++){float j=(float(i)+.5)/float(TAPS)*2.-1.;vec3 q=R;q.y=max(R.y+j*(sg*1.5+.012),.004);q.xz+=vec2(-V.z,V.x)*j*((i&1)==0?1.:-1.)*sg*.10;vec4 c=uVR*vec4(vW+normalize(q)*D,1.);vec2 w=c.xy/c.w*.5+.5;vec2 k=smoothstep(vec2(0.),vec2(.04),w)*smoothstep(vec2(0.),vec2(.04),1.-w);m+=textureLod(tR,w,ld)*(c.w>0.?k.x*k.y:0.)*(1.15-.6*j*j);}m/=float(TAPS)*.95;m.a=min(m.a,1.);rf=rf*(1.-m.a*uRf)+m.rgb*uRf;}
 // ---- sunlight and the colour of the depth; light shines through the tops of the waves
 float sh=bridgeShade(vW);if(sd.x<46.&&uBake<.5)sh*=baked(vSC);vec4 cn=openAir(vW,vec3(0.,1.,0.));vec3 amb=cn.rgb*uDay+cn.a*uSkyA+cn.a*uFl;if(uNight>0.)amb+=(shoreLamps(vW,N)+bridgeLamps(vec3(vW.x,vW.y,vW.z),N)*.6)*uNight;
 float cr=clamp(vS.z*.34+.30,0.,1.),thr=pow(clamp(dot(normalize(vec3(V.x,0.,V.z)),normalize(vec3(uSun.x,0.,uSun.z)))*.5+.5,0.,1.),3.);vec3 body=vec3(.0105,.050,.058)*.3183*(uSunC*sh*max(uSun.y,0.)*.9+amb*.95);body+=vec3(.020,.155,.125)*.3183*(uSunC*sh*(.18+.95*thr)+amb*.22)*cr*cr*(.35+.9*clamp(length(s)*2.2,0.,1.));
 vec3 col=body*(1.-F)+rf*F;
 {vec3 h=normalize(uSun-V);vec2 z=-h.xz/max(h.y,.05)-s*vec2(1.);float v=va*.5+.00035,P=exp(-dot(z,z)/(2.*v))/(6.2831*v),f=.02+.98*pow(1.-max(dot(h,-V),0.),5.);col+=uSunC*sh*min(P*f/(4.*h.y*h.y*h.y*h.y*max(nv,.10)),26.)*smoothstep(0.,.05,uSun.y);}
 // ---- foam: caps of breaking waves that thin out in streaks, surf on the beach, a seam along walls and piers
 vec2 q=vX;vec4 n1=nz(q*.071+vec2(uTime*.004,0.)),n2=nz(q*.33+n1.rg*.10),n3=nz(q*1.27+n2.rg*.06);float cap=texture(tB0,vX/${GLF(SEA.L[0])}).a*A*uCh.x;float tw=1e3;{vec2 e=brSW(vW.xz);for(int i=0;i<2;i++){vec2 k=abs(vec2(e.x-(i==0?${GLF(BR.t1)}:${GLF(BR.t2)}),e.y))-vec2(12.3,25.1);tw=min(tw,length(max(k,0.))+min(max(k.x,k.y),0.));}}
 float wall=(1.-sd.y)*exp(-max(sd.x,0.)*.55)*.72+exp(-max(tw,0.)*.42)*.85;float lace=n2.g*.50+n3.b*.34+n1.r*.22;float fo=clamp(cap*1.45+wall*(.62+.5*clamp(vS.z,-.6,1.))+sf.y*.98,0.,1.3);if(sd.y>.1)fo=max(fo,sd.y*.62*smoothstep(3.,-.6,sd.x));
 float cov=smoothstep(1.04-fo*.92,1.44-fo*.80,lace+.12+.10*(n3.r-.5))*smoothstep(.02,.12,fo);cov=mix(cov,fo*.45,smoothstep(120.,420.,vd));float streak=smoothstep(.60,.80,nz(mat2(.91,.42,-.42,.91)*q*vec2(.012,.10)).g)*.10*gust*uCh.x*A;cov=clamp(cov+streak,0.,.96);
 vec3 fm=vec3(.72,.78,.80)*(.40+.62*n3.g+.22*n2.b)*(.62+.38*smoothstep(.2,.9,cov))*.3183*(uSunC*sh*max(dot(normalize(N+vec3(0.,1.,0.)),uSun),0.)+amb*.92);col=mix(col,fm,cov);
 float al=1.;if(sd.y>.05&&sd.x<40.){float bed=sd.x>0.?${GLF(WL)}-sd.x*.17:${GLF(WL)}*(.3*clamp((sd.x+26.)/26.,0.,1.)+.7*pow(clamp((sd.x+26.)/26.,0.,1.),2.));float dp=max(vW.y-bed,0.);al=mix(1.,max(1.-exp(-dp*1.5/max(-V.y,.18)*.55),max(F,cov*.95))*smoothstep(0.,.07,dp),smoothstep(.05,.3,sd.y));if(al<.004)discard;}
 gl_FragColor=vec4(haze(col),al);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
function makeWater({U,group,M,light,add,R,own}){const api={},W=seaWaves(),[W0,W1]=W;shoreMap();let tier='low',amp=1,time=0,frame=0;
  // ---- the map of the shore as a picture
  const sdT=(()=>{const n=SDF.nx*SDF.nz,H=new Uint16Array(n*4),tf=THREE.DataUtils.toHalfFloat;for(let i=0;i<n;i++){H[i*4]=tf(SDF.D[i]);H[i*4+1]=tf(SDF.B[i])}const t=new THREE.DataTexture(H,SDF.nx,SDF.nz,THREE.RGBAFormat,THREE.HalfFloatType);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t})();
  // ---- the two tiles of sea
  const sea=(n)=>new THREE.WebGLRenderTarget(n,n,{count:2,type:THREE.HalfFloatType,format:THREE.RGBAFormat,depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,anisotropy:4});
  const qs=new THREE.Scene,qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1),mat=(w,L,per)=>new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,uniforms:{uA:{value:w.map(()=>new THREE.Vector4)},uL:{value:L},uQ:{value:per?1.12:.8},uAmp:{value:1},uDk2:{value:1},uPer:{value:per},tP:{value:null}},vertexShader:'in vec3 position;in vec2 uv;out vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:SEAF,depthTest:false,depthWrite:false}),m0=mat(W0,SEA.L[0],1),m1=mat(W1,SEA.L[1],0),qm=new THREE.Mesh(new THREE.PlaneGeometry(2,2),m0);qm.frustumCulled=false;qs.add(qm);
  let big=null,small=null,flip=0;
  // ---- the mesh: rings round the viewer, each a little wider than the last
  const gridOf=(nr,na)=>{const g=new THREE.BufferGeometry,P=[-1,0],I=[];for(let j=0;j<nr;j++)for(let i=0;i<na;i++)P.push(j,i);const at=(j,i)=>1+j*na+(i%na);for(let i=0;i<na;i++)I.push(0,at(0,i+1),at(0,i));for(let j=0;j<nr-1;j++)for(let i=0;i<na;i++){const a=at(j,i),b=at(j,i+1),c=at(j+1,i+1),d=at(j+1,i);I.push(a,b,c,a,c,d)}g.setAttribute('aG',new THREE.Float32BufferAttribute(P,2));g.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(P.length/2*3),3));g.setIndex(new THREE.BufferAttribute(new Uint32Array(I),1));g.boundingSphere=new THREE.Sphere(new THREE.Vector3,1e5);return{g,nr,na}};
  const uw={uGr:{value:new THREE.Vector4(0,0,2,1.05)},uTt:{value:new THREE.Vector2(.03,0)},tB0:{value:null},tB1:{value:null},tS0w:{value:null},tS1w:{value:null},tSD:{value:sdT},tR:{value:null},uVR:{value:new THREE.Matrix4},uRf:{value:0},uCh:{value:new THREE.Vector2(1,1)},uRo:{value:new THREE.Vector4(cos(SEA.rot[1]),sin(SEA.rot[1]),0,0)}};
  const wm=new THREE.ShaderMaterial({uniforms:{...U,...own,...uw},vertexShader:SEAV2,fragmentShader:SEAF2(),defines:{...NOISE_DEF(),BAY:1,TAPS:5},transparent:true,depthWrite:true});
  const mesh=new THREE.Mesh(new THREE.BufferGeometry,wm);mesh.frustumCulled=false;mesh.renderOrder=9;mesh.matrixAutoUpdate=false;mesh.name='bay water';group.add(mesh);let grid=null;
  // ---- the mirror picture
  const mc=new THREE.PerspectiveCamera,V3=()=>new THREE.Vector3,pl=new THREE.Plane,cp=new THREE.Vector4,q4=new THREE.Vector4,v1=V3(),v2=V3(),bias=new THREE.Matrix4;let rt=null,rk='',lightsAt=-1;mc.layers.set(R);
  const mirror=(camera,scene,r)=>{const sz=r.getDrawingBufferSize(new THREE.Vector2),k=tier==='high'?.5:.34,w=min(1100,round(sz.x*k)),h=max(2,round(w*sz.y/sz.x));if(rk!==w+'x'+h){rk=w+'x'+h;rt?.dispose();rt=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,depthBuffer:true,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});uw.tR.value=rt.texture}
    v1.setFromMatrixPosition(camera.matrixWorld);const y=WL+.15;if(v1.y<y+.3)return false;mc.fov=camera.fov*1.06;mc.aspect=camera.aspect*1.0;mc.near=.5;mc.far=2600;mc.updateProjectionMatrix();mc.position.set(v1.x,2*y-v1.y,v1.z);camera.getWorldDirection(v2);mc.up.set(0,1,0).applyQuaternion(camera.getWorldQuaternion(new THREE.Quaternion));mc.up.y*=-1;mc.up.negate();v2.y*=-1;mc.lookAt(v1.set(mc.position.x+v2.x,mc.position.y+v2.y,mc.position.z+v2.z));mc.updateMatrixWorld(true);mc.matrixWorldInverse.copy(mc.matrixWorld).invert();
    // whatever lies under the water is cut off by the near plane
    pl.setFromNormalAndCoplanarPoint(v1.set(0,1,0),v2.set(0,y,0)).applyMatrix4(mc.matrixWorldInverse);cp.set(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant);const P=mc.projectionMatrix,e=P.elements;q4.x=(Math.sign(cp.x)+e[8])/e[0];q4.y=(Math.sign(cp.y)+e[9])/e[5];q4.z=-1;q4.w=(1+e[10])/e[14];cp.multiplyScalar(2/cp.dot(q4));e[2]=cp.x;e[6]=cp.y;e[10]=cp.z+1;e[14]=cp.w;mc.projectionMatrixInverse.copy(P).invert();
    if(frame-lightsAt>240||lightsAt<0){lightsAt=frame;scene.traverse(o=>{if(o.isLight)o.layers.enable(R)})}
    const t0=r.getRenderTarget(),sa=r.shadowMap.autoUpdate,sn=r.shadowMap.needsUpdate,ac=r.autoClear,ca=r.getClearAlpha(),bg=scene.background;r.getClearColor(v1.isC=new THREE.Color);scene.background=null;r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=false;r.autoClear=true;r.setClearColor(0,0);own.uMir.value=1;const px=own.uPx.value;own.uPx.value=px*sz.y/h;r.setRenderTarget(rt);r.clear();r.render(scene,mc);r.setRenderTarget(t0);own.uPx.value=px;own.uMir.value=0;r.setClearColor(v1.isC,ca);r.autoClear=ac;r.shadowMap.autoUpdate=sa;r.shadowMap.needsUpdate=sn;scene.background=bg;uw.uVR.value.multiplyMatrices(mc.projectionMatrix,mc.matrixWorldInverse);return true};
  // ---- the same waves for swimmers, boats and buoys
  const sum=(w,x,z,t,o,q)=>{for(let i=0;i<w.length;i++){const v=w[i],th=v.kx*x+v.kz*z-v.w*t+v.p,c=cos(th)*v.a,s=sin(th)*v.a;o[0]-=v.nx*s*q;o[1]+=c;o[2]-=v.nz*s*q}},O=[0,0,0],cR=cos(SEA.rot[1]),sR=sin(SEA.rot[1]);
  api.height=(x,z)=>{const d=shoreD(x,z),b=sdfAt(SDF.B,x,z),A=shoreAmpJS(d,b)*amp;let px=x,pz=z;for(let i=0;i<3;i++){O[0]=O[1]=O[2]=0;sum(W0,px,pz,time,O,1.12);px=x-O[0]*A;pz=z-O[2]*A}return WL+O[1]*A+surfJS(d,b,px,pz,time)};
  api.normal=(x,z,e=1)=>{const a=api.height(x+e,z)-api.height(x-e,z),b=api.height(x,z+e)-api.height(x,z-e),l=hypot(a,2*e,b);return[-a/l,2*e/l,-b/l]};
  api.swim={name:'bay',x:20,z:420,y:WL,bay:true,test:(x,z,m=0)=>{if(z<148||shoreD(x,z)<=m+.15)return false;const s=brS(x,z),w=abs(brW(x,z));return!((abs(s-BR.t1)<9.6+m||abs(s-BR.t2)<9.6+m)&&w<22+m)}, // the feet of the towers stand in it
    // where a body comes into the water that goes in the direction dir from a place at height y: over the quay, or over the railing of the bridge
    entry(x,z,y,dir){const s=brS(x,z),w=brW(x,z);if(y>WL+5&&s>0&&s<BR.len&&abs(w)<BR.hw+.3){const k=w<0?-1:1;if(abs(w)<10.7||-D7*k*(sin(dir)+cos(dir))<.25)return null;const p=brP(s,k*(BR.hw+1.5));return api.swim.test(...p,.9)?[...p,1]:null}
      for(let d=.3;d<4.2;d+=.3){const a=x+sin(dir)*d,b=z+cos(dir)*d;if(api.swim.test(a,b,.6))return[a,b,0]}return null},height:(x,z)=>api.height(x,z),out:(x,z)=>{const e=2;const gx=shoreD(x+e,z)-shoreD(x-e,z),gz=shoreD(x,z+e)-shoreD(x,z-e),l=hypot(gx,gz)||1;return[gx/l,gz/l]}};
  api.tier=t=>{tier=t;const hi=t==='high';grid=hi?gridOf(190,300):gridOf(118,200);mesh.geometry.dispose();mesh.geometry=grid.g;const a=hi?256:128,b=hi?512:256;if(!big||big[0].width!==a){big?.forEach(x=>x.dispose());small?.dispose();big=[sea(a),sea(a)];small=sea(b);api.fresh=1}wm.defines.TAPS=hi?9:5;wm.needsUpdate=true};
  api.tier('low');
  const step=(r,dt)=>{const t0=r.getRenderTarget(),ac=r.autoClear;r.autoClear=false;for(const[m,w]of[[m0,W0],[m1,W1]])for(let i=0;i<w.length;i++){const v=w[i];m.uniforms.uA.value[i].set(v.kx,v.kz,v.a,(v.p-v.w*time)%TAU)}m0.uniforms.uAmp.value=amp;m1.uniforms.uAmp.value=1;const n=big[1-flip],o=big[flip];m0.uniforms.tP.value=o.textures[0];m0.uniforms.uDk2.value=api.fresh?0:exp(-dt/2.6);qm.material=m0;r.setRenderTarget(n);r.render(qs,qc);flip=1-flip;qm.material=m1;r.setRenderTarget(small);r.render(qs,qc);r.setRenderTarget(t0);r.autoClear=ac;uw.tB0.value=n.textures[0];uw.tB1.value=n.textures[1];uw.tS0w.value=small.textures[0];uw.tS1w.value=small.textures[1];api.fresh=0};
  api.place=p=>{if(!p)return;const h=max(.6,p.y-WL),r0=max(1.2,h*.16),rg=Math.pow(2700/r0,1/(grid.nr-1));uw.uGr.value.set(p.x,p.z,r0,rg);uw.uTt.value.x=TAU/grid.na};
  const boats=api.boats=makeBoats(api,group,M,light,R);
  api.update=(dt,t,camera,day,open,scene,r)=>{time=t;frame++;amp=lerp(amp,lerp(1,1.42,sstep(.35,1,day.ov))*(1-.25*day.dim*0),min(1,dt*.25));uw.uCh.value.set(lerp(.9,1.35,sstep(.35,1,day.ov)),lerp(1,1.12,sstep(.35,1,day.ov)));mesh.visible=open;boats.update(dt,t,camera,open);if(!open)return;step(r,dt);api.place(camera.position);
    if(api.mirrorOn===false)uw.uRf.value=0;else if(tier==='high'||frame%2||!uw.uRf.value)uw.uRf.value=mirror(camera,scene,r)?1:0};
  api.mesh=mesh;api.uniforms=uw;api.amp=()=>amp;return api}
