
// ================================================================ materials: small records the geometry builder stamps into each vertex
// l texture layer, s texture repeats per metre, c tint, g gloss, m metal, e glow (0..1), i indoor light (0..1), sig signal lamp number
const MAT={},mat=(n,layer,o={})=>MAT[n]={l:L[layer],s:TILES[L[layer]].s,c:hex(o.c||'#ffffff'),g:o.g||0,m:o.m||0,e:o.e||0,i:o.i||0,sig:0,ao:1};
const tint=(m,c,o)=>({...m,c:hex(c),...o}),inn=(m,i=.6)=>({...m,i}),glow=(m,e)=>({...m,e});
mat('paint','plain',{g:.35});mat('matte','plain');mat('brickRed','brickRed');mat('brickDark','brickDark');mat('brickTan','brickTan');mat('brickWhite','brickWhite',{g:.12});mat('lime','ashlar');mat('rustic','rustic');mat('precast','precast');
mat('granite','granite',{g:.34});mat('concrete','concrete');mat('metal','metal',{g:.35});mat('steel','steel',{g:.66,m:.38});mat('chrome','plain',{c:'#d9dde0',g:.72,m:.85});mat('brass','steel',{c:'#e2a865',g:.7,m:.72});mat('bronze','steel',{c:'#8d6c4e',g:.6,m:.42});
mat('iron','metal',{c:'#232323',g:.3});mat('shutter','shutter',{g:.3});mat('wood','wood');mat('tar','tar');mat('tiles','tiles',{g:.4});mat('marble','marble',{g:.45});mat('plate','plate',{g:.35});mat('canvas','canvas');mat('ply','plywood');mat('boards','boards');
mat('deco','deco',{c:'#9a9690',g:.4,m:.4});mat('ribbed','ribbed',{g:.3});mat('bark','bark');mat('soil','soil');mat('ceil','ceiling');mat('hex','hexA',{g:.3});mat('rubber','plain',{c:'#1b1b1c',g:.12});mat('dark','plain',{c:'#15171a',g:.1});
mat('sidewalk','sidewalk');mat('asphalt','asphalt');mat('paver','paver',{g:.12});mat('curb','granite',{c:'#d6d4cf',g:.08});mat('leaf','plain');mat('herring','herring',{g:.1});mat('brown','brownstone');mat('grass','grass');mat('court','court',{g:.08});mat('rock','rock',{g:.5});mat('moss','moss');mat('gravel','gravel');mat('mosaic','mosaic',{g:.5});mat('copper','copper',{g:.3});mat('scales','scales',{g:.2});mat('hedge','hedge');mat('gold','steel',{c:'#ffc658',g:.8,m:.62});mat('verd','copper',{g:.45,m:.1});
mat('setts','setts',{g:.3});mat('blue','blue',{g:.16});mat('rust','rust',{g:.1});mat('clap','clap',{g:.14});
mat('glass','plain',{c:'#dfe8ea',g:1});

// ================================================================ geometry builder: growing buffers plus a transform stack shared by every buffer
let X=[1,0,0,0,0,1,0,0,0,0,1,0];const XS=[];
function push(x=0,y=0,z=0,ry=0,rx=0,rz=0,sx=1,sy=sx,sz=sx){XS.push(X);const A=X,cy=cos(ry),sy_=sin(ry),cx=cos(rx),sx_=sin(rx),cz=cos(rz),sz_=sin(rz);
  // R = Ry * Rx * Rz
  const r=[cy*cz+sy_*sx_*sz_,-cy*sz_+sy_*sx_*cz,sy_*cx,cx*sz_,cx*cz,-sx_,-sy_*cz+cy*sx_*sz_,sy_*sz_+cy*sx_*cz,cy*cx];
  const B=[r[0]*sx,r[1]*sy,r[2]*sz,x,r[3]*sx,r[4]*sy,r[5]*sz,y,r[6]*sx,r[7]*sy,r[8]*sz,z],o=new Array(12);
  for(let i=0;i<3;i++){for(let j=0;j<4;j++)o[i*4+j]=A[i*4]*B[j]+A[i*4+1]*B[4+j]+A[i*4+2]*B[8+j]+(j===3?A[i*4+3]:0)}X=o}
const pop=()=>{X=XS.pop()};
const wp=(x,y,z)=>[X[0]*x+X[1]*y+X[2]*z+X[3],X[4]*x+X[5]*y+X[6]*z+X[7],X[8]*x+X[9]*y+X[10]*z+X[11]];
const wdir=(x,y,z)=>{const a=X[0]*x+X[1]*y+X[2]*z,b=X[4]*x+X[5]*y+X[6]*z,c=X[8]*x+X[9]*y+X[10]*z,l=hypot(a,b,c)||1;return[a/l,b/l,c/l]};

class Geo{
  constructor(facade){this.f=facade;this.n=0;this.cap=0;this.grow(1024);this.ix=[]}
  grow(c){const g=(o,T,k)=>{const a=new T(c*k);if(o)a.set(o);return a};this.P=g(this.P,Float32Array,3);this.N=g(this.N,Int8Array,4);this.U=g(this.U,Float32Array,2);this.C=g(this.C,Uint8Array,4);this.M=g(this.M,this.f?Float32Array:Uint8Array,4);this.cap=c}
  v(x,y,z,nx,ny,nz,u,v,m,ao=1){ // local position and normal through the current transform
    if(this.n>=this.cap)this.grow(this.cap*2);const i=this.n++,p=wp(x,y,z),d=wdir(nx,ny,nz);
    this.P[i*3]=p[0];this.P[i*3+1]=p[1];this.P[i*3+2]=p[2];this.N[i*4]=round(d[0]*127);this.N[i*4+1]=round(d[1]*127);this.N[i*4+2]=round(d[2]*127);this.U[i*2]=u;this.U[i*2+1]=v;
    this.C[i*4]=clamp(m.c[0])*255;this.C[i*4+1]=clamp(m.c[1])*255;this.C[i*4+2]=clamp(m.c[2])*255;this.C[i*4+3]=clamp(ao*m.ao)*255;
    this.M[i*4]=m.l;this.M[i*4+1]=m.g*255;this.M[i*4+2]=m.m*255;this.M[i*4+3]=m.sig?100+m.sig:m.i?128+m.i*127:m.e*99;return i}
  tri(a,b,c){this.ix.push(a,b,c)}
  // four corners, counter clockwise seen from the front; uv: undefined = metres, or [u0,v0,u1,v1] with v0 at the top
  quad(a,b,c,d,m,uv,ao){const e1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],e2=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];let nx=e1[1]*e2[2]-e1[2]*e2[1],ny=e1[2]*e2[0]-e1[0]*e2[2],nz=e1[0]*e2[1]-e1[1]*e2[0];
    if(abs(nx)+abs(ny)+abs(nz)<1e-12){const f1=[c[0]-b[0],c[1]-b[1],c[2]-b[2]];nx=e1[1]*f1[2]-e1[2]*f1[1];ny=e1[2]*f1[0]-e1[0]*f1[2];nz=e1[0]*f1[1]-e1[1]*f1[0]}
    const l=hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;let U;if(uv)U=[uv[0],uv[3],uv[2],uv[3],uv[2],uv[1],uv[0],uv[1]];else{const s=m.s;if(abs(ny)>.7)U=[a,b,c,d].flatMap(p=>[p[0]*s,p[2]*s]);else if(abs(nz)>=abs(nx))U=[a,b,c,d].flatMap(p=>[p[0]*s,-p[1]*s]);else U=[a,b,c,d].flatMap(p=>[p[2]*s,-p[1]*s])}
    const A=ao||[1,1,1,1],i=this.v(a[0],a[1],a[2],nx,ny,nz,U[0],U[1],m,A[0]);this.v(b[0],b[1],b[2],nx,ny,nz,U[2],U[3],m,A[1]);this.v(c[0],c[1],c[2],nx,ny,nz,U[4],U[5],m,A[2]);this.v(d[0],d[1],d[2],nx,ny,nz,U[6],U[7],m,A[3]);this.ix.push(i,i+1,i+2,i,i+2,i+3)}
  // box between two corners; skip = faces to leave out: x X y Y z Z (small letter = low side)
  box(x0,y0,z0,x1,y1,z1,m,skip='',ao){const a=[x0,y0,z0],b=[x1,y0,z0],c=[x1,y1,z0],d=[x0,y1,z0],e=[x0,y0,z1],f=[x1,y0,z1],g=[x1,y1,z1],h=[x0,y1,z1],B=ao?[ao,ao,1,1]:0;
    if(!skip.includes('Z'))this.quad(e,f,g,h,m,0,B);if(!skip.includes('z'))this.quad(b,a,d,c,m,0,B);if(!skip.includes('X'))this.quad(f,b,c,g,m,0,B);if(!skip.includes('x'))this.quad(a,e,h,d,m,0,B);if(!skip.includes('Y'))this.quad(h,g,c,d,m);if(!skip.includes('y'))this.quad(a,b,f,e,m,0,ao?[ao,ao,ao,ao]:0)}
  // box centred on x,z standing on y, with softened vertical and top edges
  soft(x,y,z,w,h,d,m,b=.02,ao){const x0=x-w/2,x1=x+w/2,z0=z-d/2,z1=z+d/2,t=y+h,B=ao?[ao,ao,1,1]:0;const Q=(a,b2,c,e)=>this.quad(a,b2,c,e,m,0,B);
    Q([x0+b,y,z1],[x1-b,y,z1],[x1-b,t-b,z1],[x0+b,t-b,z1]);Q([x1-b,y,z0],[x0+b,y,z0],[x0+b,t-b,z0],[x1-b,t-b,z0]);Q([x1,y,z1-b],[x1,y,z0+b],[x1,t-b,z0+b],[x1,t-b,z1-b]);Q([x0,y,z0+b],[x0,y,z1-b],[x0,t-b,z1-b],[x0,t-b,z0+b]);
    Q([x1-b,y,z1],[x1,y,z1-b],[x1,t-b,z1-b],[x1-b,t-b,z1]);Q([x0,y,z1-b],[x0+b,y,z1],[x0+b,t-b,z1],[x0,t-b,z1-b]);Q([x1,y,z0+b],[x1-b,y,z0],[x1-b,t-b,z0],[x1,t-b,z0+b]);Q([x0+b,y,z0],[x0,y,z0+b],[x0,t-b,z0+b],[x0+b,t-b,z0]);
    const q=(a,b2,c,e)=>this.quad(a,b2,c,e,m);q([x0+b,t,z1-b],[x1-b,t,z1-b],[x1-b,t,z0+b],[x0+b,t,z0+b]);q([x0+b,t-b,z1],[x1-b,t-b,z1],[x1-b,t,z1-b],[x0+b,t,z1-b]);q([x1-b,t-b,z0],[x0+b,t-b,z0],[x0+b,t,z0+b],[x1-b,t,z0+b]);q([x1,t-b,z1-b],[x1,t-b,z0+b],[x1-b,t,z0+b],[x1-b,t,z1-b]);q([x0,t-b,z0+b],[x0,t-b,z1-b],[x0+b,t,z1-b],[x0+b,t,z0+b])}
  // upright tapered tube; caps: 1 top, 2 bottom, 3 both
  cyl(x,y,z,r0,r1,h,n,m,caps=0,a0=0,a1=TAU){const s=m.s,sl=(r0-r1)/h,b=this.n,full=a1-a0>6.28;for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n,c=sin(a),d=cos(a),u=(a-a0)*max(r0,r1)*s;this.v(x+c*r0,y,z+d*r0,c,sl,d,u,0,m);this.v(x+c*r1,y+h,z+d*r1,c,sl,d,u,-h*s,m)}
    for(let i=0;i<n;i++){const k=b+i*2;this.ix.push(k,k+2,k+3,k,k+3,k+1)}if(caps&1)this.disc(x,y+h,z,r1,n,m);if(caps&2)this.disc(x,y,z,r0,n,m,-1)}
  disc(x,y,z,r,n,m,dir=1,uv){const c=this.v(x,y,z,0,dir,0,uv?(uv[0]+uv[2])/2:x*m.s,uv?(uv[1]+uv[3])/2:z*m.s,m),b=this.n;for(let i=0;i<=n;i++){const a=i/n*TAU,X1=sin(a),Z=cos(a);this.v(x+X1*r,y,z+Z*r,0,dir,0,uv?lerp(uv[0],uv[2],X1*.5+.5):(x+X1*r)*m.s,uv?lerp(uv[1],uv[3],Z*.5+.5):(z+Z*r)*m.s,m)}for(let i=0;i<n;i++)dir>0?this.ix.push(c,b+i,b+i+1):this.ix.push(c,b+i+1,b+i)}
  // round shape from a profile of [radius, height], bottom to top
  lathe(x,y,z,p,n,m,a0=0,a1=TAU){let t=0;const b=this.n,k=p.length;for(let j=0;j<k;j++){const q=p[max(0,j-1)],r=p[min(k-1,j+1)],dr=r[0]-q[0],dy=r[1]-q[1],l=hypot(dr,dy)||1;if(j)t+=hypot(p[j][0]-p[j-1][0],p[j][1]-p[j-1][1]);for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;this.v(x+sin(a)*p[j][0],y+p[j][1],z+cos(a)*p[j][0],sin(a)*dy/l,-dr/l,cos(a)*dy/l,a*.5*m.s,-t*m.s,m)}}
    for(let j=0;j<k-1;j++)for(let i=0;i<n;i++){const a=b+j*(n+1)+i,c=a+n+1;this.ix.push(a,a+1,c+1,a,c+1,c)}}
  ball(x,y,z,r,n,m,sq=1){const k=max(3,n>>1),p=[];for(let j=0;j<=k;j++){const a=-PI/2+PI*j/k;p.push([max(1e-4,cos(a)*r),sin(a)*r*sq])}this.lathe(x,y,z,p,n,m)}
  // round bar through points
  tube(pts,r,n,m){const k=pts.length,fr=[];let up=[0,1,0];for(let j=0;j<k;j++){const a=pts[max(0,j-1)],b=pts[min(k-1,j+1)];let t=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];const l=hypot(...t)||1;t=t.map(v=>v/l);if(abs(t[0]*up[0]+t[1]*up[1]+t[2]*up[2])>.95)up=abs(t[0])<.8?[1,0,0]:[0,0,1];let s=[t[1]*up[2]-t[2]*up[1],t[2]*up[0]-t[0]*up[2],t[0]*up[1]-t[1]*up[0]];const q=hypot(...s)||1;s=s.map(v=>v/q);const w=[s[1]*t[2]-s[2]*t[1],s[2]*t[0]-s[0]*t[2],s[0]*t[1]-s[1]*t[0]];up=w;fr.push([s,w])}
    const b=this.n;let len=0;for(let j=0;j<k;j++){const[s,w]=fr[j],p=pts[j],R=Array.isArray(r)?r[j]:r;if(j)len+=hypot(p[0]-pts[j-1][0],p[1]-pts[j-1][1],p[2]-pts[j-1][2]);for(let i=0;i<=n;i++){const a=i/n*TAU,c=cos(a),d=sin(a),nx=s[0]*c+w[0]*d,ny=s[1]*c+w[1]*d,nz=s[2]*c+w[2]*d;this.v(p[0]+nx*R,p[1]+ny*R,p[2]+nz*R,nx,ny,nz,i/n*.2,len*m.s,m)}}
    for(let j=0;j<k-1;j++)for(let i=0;i<n;i++){const a=b+j*(n+1)+i,c=a+n+1;this.ix.push(a,c,c+1,a,c+1,a+1)}}
  bar(a,b,r,m,n=5){this.tube([a,b],r,n,m)}
  // outline [z, y] pushed along x, turned so that its faces look outwards
  prism(p,x0,x1,m,caps=1){const k=p.length;let t=0,A=0;for(let i=0;i<k;i++){const a=p[i],b=p[(i+1)%k];A+=a[0]*b[1]-b[0]*a[1]}if(A>0)p=p.slice().reverse();for(let i=0;i<k;i++){const a=p[i],b=p[(i+1)%k],l=hypot(b[0]-a[0],b[1]-a[1]);this.quad([x1,a[1],a[0]],[x0,a[1],a[0]],[x0,b[1],b[0]],[x1,b[1],b[0]],m,[x0*m.s,(t+l)*m.s,x1*m.s,t*m.s]);t+=l}
    if(caps){for(const[x,d]of[[x0,-1],[x1,1]]){const s=this.n;for(const q of p)this.v(x,q[1],q[0],d,0,0,q[0]*m.s,-q[1]*m.s,m);for(let i=1;i<k-1;i++)d<0?this.ix.push(s,s+i,s+i+1):this.ix.push(s,s+i+1,s+i)}}}
  // moulding around a rectangle with mitred corners; profile [out, up] from bottom to top; sides 'NSEW'
  band(R,y,p,m,sides='NSEW'){for(let j=0;j<p.length-1;j++){const[o0,h0]=p[j],[o1,h1]=p[j+1],q=(o,h)=>[[R.x0-o,y+h,R.z0-o],[R.x1+o,y+h,R.z0-o],[R.x1+o,y+h,R.z1+o],[R.x0-o,y+h,R.z1+o]],a=q(o0,h0),b=q(o1,h1);
      if(sides.includes('S'))this.quad(a[3],a[2],b[2],b[3],m);if(sides.includes('E'))this.quad(a[2],a[1],b[1],b[2],m);if(sides.includes('N'))this.quad(a[1],a[0],b[0],b[1],m);if(sides.includes('W'))this.quad(a[0],a[3],b[3],b[0],m)}}
  // printed picture facing +z
  pic(name,x0,y0,x1,y1,z,o={}){const r=UVR[name];if(!r)throw new Error('no art '+name);const m={l:r.l,s:1,c:o.c?hex(o.c):[1,1,1],g:o.g||0,m:o.m||0,e:o.e||0,i:o.i||0,sig:o.sig||0,ao:1},uv=[lerp(r.u0,r.u1,o.a||0),lerp(r.v0,r.v1,o.t||0),lerp(r.u0,r.u1,o.b??1),lerp(r.v0,r.v1,o.d??1)];this.quad([x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z],m,uv);if(o.back)this.quad([x1,y0,z-.004],[x0,y0,z-.004],[x0,y1,z-.004],[x1,y1,z-.004],m,o.back==='mirror'?[uv[2],uv[1],uv[0],uv[3]]:uv)}
  // picture lying on the ground, centre, size, turn
  lay(name,x,y,z,w,d,ry=0,o={}){const r=UVR[name];if(!r)throw new Error('no art '+name);const m={l:r.l,s:1,c:o.c?hex(o.c):[1,1,1],g:o.g||0,m:0,e:0,i:0,sig:0,ao:o.ao||1},c=cos(ry),s=sin(ry),q=(a,b)=>[x+a*c+b*s,y,z-a*s+b*c];this.quad(q(-w/2,d/2),q(w/2,d/2),q(w/2,-d/2),q(-w/2,-d/2),m,[r.u0,r.v0,r.u1,r.v1])}
  get tris(){return this.ix.length/3}
  build(cx=0,cy=0,cz=0){const n=this.n,g=new THREE.BufferGeometry,p=this.P.slice(0,n*3);for(let i=0;i<n;i++){p[i*3]-=cx;p[i*3+1]-=cy;p[i*3+2]-=cz}
    g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(this.N.slice(0,n*4),4,true));g.setAttribute('uv',new THREE.BufferAttribute(this.U.slice(0,n*2),2));g.setAttribute('aCol',new THREE.BufferAttribute(this.C.slice(0,n*4),4,true));g.setAttribute('aMat',new THREE.BufferAttribute(this.M.slice(0,n*4),4,false));
    g.setIndex(new THREE.BufferAttribute(n>65535?new Uint32Array(this.ix):new Uint16Array(this.ix),1));g.computeBoundingSphere();g.computeBoundingBox();if(this.lod)g.userData.lod=this.lod;return g}
}

// ================================================================ shaders
const SUN_DIR=new THREE.Vector3(.55,1.05,.62).normalize(),SUN_COLOR='#fff4e6',SUN_POWER=2.35,HAZE=new THREE.Color('#b9cbdc'),VX={x:-115,z:-311,w:460,d:426},GX={x:115,z:-98,s:452},GX2={x:115,z:190},LMAP={x0:-180,z0:98,x1:-650,z1:690,w:740,n:512},WX={x:-104,z:-300,w:438,d:404,tk:40}; // boxes covered by the light volume, by the ground shading, and by the map of what lies under a roof (tk: metres of ground that remember tracks)
const NV={ny:12,k:3.46}; // the volume of lamp light: twelve layers, thin near the ground, up to 40 m
const VERT=`
precision highp sampler2DArray;
attribute vec4 aCol; attribute vec4 aMat;
varying vec2 vUv; varying vec4 vCol; flat varying vec4 vMat; varying vec3 vW; varying vec3 vN; varying vec3 vSC;
uniform mat4 uSM;
#ifdef WAVE
uniform float uTime;
#endif
#ifdef BANK
uniform vec4 uWx;
#endif
#ifdef USE_SHADOWMAP
 #if NUM_DIR_LIGHT_SHADOWS > 0
 uniform mat4 directionalShadowMatrix[NUM_DIR_LIGHT_SHADOWS]; varying vec4 vLC;
 #endif
#endif
void main(){
  vec4 p=vec4(position,1.); vec3 n=normal; vCol=vec4(pow(aCol.rgb,vec3(2.2)),aCol.a); vMat=aMat; vUv=uv;
  #ifdef USE_INSTANCING
    p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
    #ifdef USE_INSTANCING_COLOR
      if(aMat.x>62.5&&aMat.x<63.5){vCol.rgb*=instanceColor;vMat.x=0.;}else if(aMat.x>63.5&&aMat.z>254.5)vCol.rgb=instanceColor; // lettering that lies on the paint of the car
    #endif
  #endif
  #ifdef WAVE
   float k=aMat.w/90.,a=uTime*4.1+p.y*.6+p.x*.35; float q=sin(a-k*6.2)*.24*k+sin(a*1.7-k*9.)*.07*k; p.x+=.5*q; p.z+=.88*q; p.y+=-.16*k*k+sin(a*.6-k*3.)*.05*k; n=normalize(n+vec3(.5,0.,.88)*0.+vec3(cos(a-k*6.2)*.55,0.,-cos(a-k*6.2)*.3)); vMat.w=0.;
  #endif
  #ifdef BANK
   // snow thrown up along the curbs: grows with the depth of the snow, lumpy
   float hb=aMat.w/90.,hn=.76+.16*sin(p.x*1.31+p.z*.9)+.14*sin(p.x*.57-p.z*1.43+1.)+.07*sin(p.x*2.3+p.z*2.7+2.); p.y+=hb*.50*uWx.w*hn-.07*(1.-smoothstep(.04,.16,uWx.w)); vMat.w=0.;
  #endif
  vec4 w=modelMatrix*p; vW=w.xyz; vN=normalize(mat3(modelMatrix)*n);
  vSC=(uSM*vec4(vW+vN*.07,1.)).xyz*.5+.5;
  #ifdef USE_SHADOWMAP
   #if NUM_DIR_LIGHT_SHADOWS > 0
   vLC=directionalShadowMatrix[0]*vec4(vW+vN*.03,1.);
   #endif
  #endif
  gl_Position=projectionMatrix*viewMatrix*w; if(aMat.x>63.5)gl_Position.z-=3.2e-6*gl_Position.w; // pictures win from the wall they hang on, also far away
}`;
// ---- out on the water there are no street canyons: the sky is open, lamps are few and known, the bridge throws the only large shadow
// bridge coordinates (s along, w across), the height of its roadway, and what its deck hides of the sky above a point
const GLF=v=>{const s=String(v);return/[.e]/.test(s)?s:s+'.'};
const BRGL=`
vec2 brSW(vec2 p){vec2 d=p-vec2(${GLF(BR.x)},${GLF(BR.z)});return vec2(d.y-d.x,-d.x-d.y)*.70710678;}
float brY(float s){s=min(s,${GLF(2*BR.mid)}-s);if(s<8.)return 0.;if(s<50.)return(s-8.)*(s-8.)*.00088095;if(s<250.)return 1.554+(s-50.)*.074;if(s<330.){float u=s-250.;return 16.354+.074*u-.00015*u*u;}float u=s-330.;return 21.314+.05*u-.000125*u*u;}
float underDeck(vec3 p){vec2 q=brSW(p.xz);if(q.x<0.||q.x>${GLF(BR.len)})return 0.;float h=brY(q.x)-1.-p.y;if(h<0.)return 0.;return smoothstep(17.,9.,abs(q.y)-h*.10)*.84*26./(26.+h*1.5)*smoothstep(0.,1.5,h);}
`;
const BAYAIR=`// light of the lanterns along the shore, from a map of the ground; the far shore lies in its lower half
vec3 shoreLamps(vec3 p,vec3 n){vec2 a=(p.xz-vec2(${GLF(LMAP.x0)},${GLF(LMAP.z0)}))/${GLF(LMAP.w)},b=(p.xz-vec2(${GLF(LMAP.x1)},${GLF(LMAP.z1)}))/${GLF(LMAP.w)};vec2 u;if(a.x>0.&&a.x<1.&&a.y>0.&&a.y<.5)u=a;else if(b.x>0.&&b.x<1.&&b.y>0.&&b.y<.5)u=b+vec2(0.,.5);else return vec3(0.);return texture2D(tL,u).rgb*(.60+.40*n.y)*exp(-max(p.y-4.2,0.)*.34);}
vec4 openAir(vec3 p,vec3 n){vec4 c=vec4(2.09,2.81,3.96,.80)*mix(.52,1.10,.5+.5*n.y);c*=1.-underDeck(p);return c;}
`;
// light of the lamps on the bridge and of the floodlights at its towers, for a surface at p that looks along n
const BRLAMP=`
vec3 bridgeLamps(vec3 p,vec3 n){vec2 q=brSW(p.xz);float aw=abs(q.y),m=min(q.x,${GLF(2*BR.mid)}-q.x);if(aw>32.||m<20.)return vec3(0.);float dk=brY(q.x),h=p.y-dk;vec3 e=vec3(0.);
 vec3 l=vec3((n.z-n.x)*.70710678*(q.x>${GLF(BR.mid)}?-1.:1.),n.y,-(n.x+n.z)*.70710678*(q.y<0.?-1.:1.));
 if(aw<19.&&h>-.9&&h<9.){float i0=clamp(floor((m-45.)/30.),0.,15.);for(int i=0;i<2;i++){float sl=45.+30.*(i0+float(i));vec3 d=vec3(sl-m,brY(sl)+7.8-p.y,11.8-aw);float r2=dot(d,d);e+=vec3(1.,.78,.54)*104.*max(dot(l,d),0.)/(r2*sqrt(r2)+1.)*smoothstep(-.3,1.2,d.y);d.z=-11.8-aw;r2=dot(d,d);e+=vec3(1.,.78,.54)*104.*max(dot(l,d),0.)/(r2*sqrt(r2)+1.)*smoothstep(-.3,1.2,d.y);}
  float j=clamp(floor((m-60.)/30.+.5),0.,15.),lf=4.2*smoothstep(20.,140.,m);vec3 d=vec3(60.+30.*j-m,dk+lf+3.3-p.y,1.5-aw);float r2=dot(d,d);e+=vec3(1.,.78,.50)*26.*(max(dot(l,d),0.)+.08*sqrt(r2))/(r2*sqrt(r2)+1.)*smoothstep(-.4,.4,d.y);}
 float ds=m-${GLF(BR.t1)};if(abs(ds)<14.&&aw<27.){float side=abs(l.x)>.5?1.:.72;vec3 wc=abs(vec3(aw,aw-9.35,aw-17.85));float pools=.50+.62*(exp(-wc.x*wc.x*.07)+exp(-wc.z*wc.z*.07))+.30*exp(-wc.y*wc.y*.05);
  float up=h>-1.4?exp(-max(h,0.)*.047)*smoothstep(-1.4,2.,h)*pools:exp(-max(p.y+2.,0.)*.055)*(.55+.5*pools)*.8;float crown=.34*smoothstep(33.,46.,h);e+=vec3(1.,.88,.72)*(4.5*up+crown)*side*(n.y>.6?.22:n.y<-.4?1.15:1.);}
 if(m>${GLF(BR.a0-2)}&&m<${GLF(BR.a1+3)}&&aw>12.)e+=vec3(1.,.74,.44)*2.6*exp(-max(p.y,0.)*.10)*(n.y>.6?.2:1.);
 return e;}
`;
// light shared by every surface of the city
const LIGHT=`
precision highp float; precision highp int; precision highp sampler2DArray; precision highp sampler3D; precision highp sampler2DShadow;
#include <common>
#include <packing>
uniform sampler2DArray tT; uniform sampler2DArray tA; uniform sampler2DShadow tS; uniform sampler3D tV; uniform samplerCube tE; uniform samplerCube tE2; uniform vec3 uP0; uniform vec3 uP1; uniform float uMix; uniform sampler2D tG;
uniform vec3 uSun; uniform vec3 uSunC; uniform vec3 uHaze; uniform float uFog; uniform float uSig[28]; uniform float uBake; uniform float uTime;
// day and night: the older shadow that fades out, daylight, night sky, lamp light and where it comes from
uniform sampler2DShadow tS0; uniform mat4 uSM0; uniform float uSF; uniform vec3 uDay; uniform vec3 uSkyA; uniform float uNight; uniform sampler3D tN; uniform sampler3D tO; uniform vec3 uGlowC; uniform vec3 uSunD; uniform float uWin; uniform float uInn; uniform float uDk;
// weather: x rain, y falling snow, z how wet things are, w how deep the snow lies (1 = about 18 cm); map of roofs, tracks, middle of the tracks, lightning
// which part of the map this surface belongs to: boxes of its light volume, its roof map and its ground shading; uFar 1 = beyond the bridge
uniform vec4 uVx; uniform vec4 uWr; uniform vec3 uGrd; uniform float uFar;
uniform vec4 uWx; uniform sampler2D tC; uniform sampler2D tK; uniform vec4 uKc; uniform float uFl;
#ifdef BAY
uniform sampler2D tL; uniform sampler2D tG2; uniform sampler2DShadow tSb; uniform mat4 uSMb;
${BRGL}
${BRLAMP}
#endif
varying vec2 vUv; varying vec4 vCol; flat varying vec4 vMat; varying vec3 vW; varying vec3 vN; varying vec3 vSC;
#ifdef USE_SHADOWMAP
 #if NUM_DIR_LIGHT_SHADOWS > 0
 uniform sampler2D directionalShadowMap[NUM_DIR_LIGHT_SHADOWS]; uniform vec2 uLive; varying vec4 vLC;
 float tap(vec2 u,float z){vec2 s=u*uLive.x-.5,f=fract(s);vec2 b=(floor(s)+.5)/uLive.x,e=vec2(1./uLive.x,0.);
  vec4 d=vec4(unpackRGBAToDepth(texture2D(directionalShadowMap[0],b)),unpackRGBAToDepth(texture2D(directionalShadowMap[0],b+e)),unpackRGBAToDepth(texture2D(directionalShadowMap[0],b+e.yx)),unpackRGBAToDepth(texture2D(directionalShadowMap[0],b+e.xx)));
  vec4 c=step(vec4(z),d);return mix(mix(c.x,c.y,f.x),mix(c.z,c.w,f.x),f.y);}
 #endif
#endif
float bakedIn(sampler2DShadow m,vec3 s){ if(any(lessThan(s,vec3(.002)))||any(greaterThan(s,vec3(.998))))return 1.;
  s.z-=.00020; float tx=1./float(textureSize(m,0).x); vec2 o=vec2(.85*tx,.35*tx);
  return .25*(texture(m,s+vec3(o.x,o.y,0.))+texture(m,s+vec3(-o.y,o.x,0.))+texture(m,s+vec3(-o.x,-o.y,0.))+texture(m,s+vec3(o.y,-o.x,0.)));}
float baked(vec3 s){
#ifdef BAY
 return bakedIn(tSb,(uSMb*vec4(vW+normalize(vN)*.09,1.)).xyz*.5+.5);
#endif
 if(uFar>.5){vec2 e=abs(s.xy-.5);float k=smoothstep(.44,.49,max(e.x,e.y));float f=k>0.?bakedIn(tS0,(uSM0*vec4(vW+normalize(vN)*.16,1.)).xyz*.5+.5):1.;return k>=1.?f:mix(bakedIn(tS,s),f,k);} // near the viewer a fine picture, beyond it a coarse one
 float b=bakedIn(tS,s); if(uSF<1.)b=mix(bakedIn(tS0,(uSM0*vec4(vW+normalize(vN)*.07,1.)).xyz*.5+.5),b,uSF); return b;}
float sunlit(){
  float s=1.; bool far=true;
  #ifdef USE_SHADOWMAP
   #if NUM_DIR_LIGHT_SHADOWS > 0
   vec3 c=vLC.xyz; vec2 q=abs(c.xy-.5); float e=smoothstep(.40,.48,max(q.x,q.y));
   if(e<1.&&c.z<1.&&uBake<.5){ float l=tap(c.xy,c.z-uLive.y); 
    #ifdef BAY
    l=min(l,baked(vSC));
    #endif
    if(e<=0.)return l; return mix(l,baked(vSC),e);}
   #endif
  #endif
  return baked(vSC);}
// light of the street canyon: colour = sky plus sunshine bounced off walls, a = how much sky is visible
// light of lamps, signs and shop windows: how much there is and from which side it comes
vec3 lamps(vec3 p,vec3 n){p+=n*.55;vec3 q=vec3((p.x-uVx.x)/uVx.z,log2(1.+max(p.y,0.)*.25)/${NV.k},(p.z-uVx.y)/uVx.w);vec3 c=texture(tN,q).rgb;if(c.r+c.g<.0015)return vec3(0.);vec3 d=texture(tO,q).xyz*2.-1.;return c*1.35*(max(dot(n,d),0.)+max(1.-length(d),0.)*.25+.05);}
#ifdef BAY
${BAYAIR}#endif
vec4 canyon(vec3 p,vec3 n){
#ifdef BAY
 {vec4 c=openAir(p,n);vec3 lm=uNight>0.?shoreLamps(p,n)+bridgeLamps(p,n):vec3(0.);float k=p.x<-118.||p.x>348.?1.:smoothstep(104.5,112.,p.z);if(k<1.){vec3 q=p+n*2.4;vec4 v=texture(tV,vec3((q.x-uVx.x)/uVx.z,log2(1.+max(q.y,0.)*.25)/5.8,(q.z-uVx.y)/uVx.w));c=mix(v,c,k);if(uNight>0.)lm=mix(lamps(p,n),lm,k);}
 c.rgb=c.rgb*uDay+c.a*uSkyA+lm*uNight;if(uWx.w>0.)c.rgb*=1.+uWx.w*.34*(.55-.45*n.y);c.rgb+=c.a*uFl;return c;}
#endif
 vec3 q=p+n*2.4;vec4 c=texture(tV,vec3((q.x-uVx.x)/uVx.z,log2(1.+max(q.y,0.)*.25)/5.8,(q.z-uVx.y)/uVx.w));c.rgb=c.rgb*uDay+c.a*uSkyA;if(uNight>0.)c.rgb+=lamps(p,n)*uNight;if(uWx.w>0.)c.rgb*=1.+uWx.w*.34*(.55-.45*n.y);c.rgb+=c.a*uFl;return c;} // snow throws light back up
// how much open sky lies straight above: 0 under a roof or an awning. Small things next to a wall count as open when any side of them is
float openSky(vec3 p,vec3 n,float any){
#ifdef BAY
 if(p.z>103.)return 1.-smoothstep(.25,.5,underDeck(p));
#endif
 vec2 b=vec2(1./uWr.z,1./uWr.w),u=(p.xz+n.xz*.22-vec2(uWr.x,uWr.y))*b;if(u.x<.001||u.y<.001||u.x>.999||u.y>.999)return 1.;
 vec2 e=vec2(.23,.09)*b.x,f=vec2(-.09,.23)*b.y;vec4 s=vec4(texture2D(tC,u+e).r,texture2D(tC,u-e).r,texture2D(tC,u+vec2(-e.y,f.y)).r,texture2D(tC,u+vec2(e.y,-f.y)).r)-4.;s=1.-smoothstep(vec4(.10),vec4(.26),s-p.y);return mix(dot(s,vec4(.25)),max(max(s.x,s.y),max(s.z,s.w)),any);}
float leaves(vec3 p){
#ifdef BAY
 return 0.;
#endif
 vec2 u=(p.xz-vec2(uWr.x,uWr.y))/vec2(uWr.z,uWr.w);vec2 t=textureLod(tC,u,0.).rg;return smoothstep(1.2,2.,t.g-4.-p.y)*step(t.r-4.,p.y+.5);}
float track(vec2 p){vec2 d=abs(p-uKc.xy);float f=1.-smoothstep(16.5,19.,max(d.x,d.y));return f<=0.?0.:f*texture2D(tK,p*uKc.z).r;}
// the roadway: x distance to the lines where wheels run, y distance to the curb
vec2 lanes(vec2 p){
#ifdef BAY
 {vec2 q=brSW(p);float w=abs(q.y);if(q.x>6.||p.y>117.)return vec2(min(abs(abs(w-5.6)-.78),abs(abs(w-9.4)-.78)),13.-w);return vec2(abs(abs(p.y-111.6)-.78),min(p.y-104.,116.-p.y));}
#endif
 if(uFar>.5){vec2 r=p-vec2(${GLF(FRG.x)},${GLF(FRG.z)});float l=length(r);if(l<36.2)return vec2(abs(abs(l-${GLF((FRG.R+FRG.r)/2)})-3.7),min(36.-l,l-24.));
  float ax=1e3,aw=6.,d=9.,e=9.;${FX.map(x=>`{float a=abs(p.x-(${GLF(x)}));if(a<ax)ax=a;}`).join('')}if(abs(p.x+545.)<20.&&p.y>899.)aw=9.;float az=1e3,sw=5.;${FZ.map(z=>`{float a=abs(p.y-${GLF(z)});if(a<az){az=a;sw=${z===1070?'6.5':'5.'};}}`).join('')}
  bool A=ax<aw+.2,S=az<sw+.2;if(A)d=aw>8.?min(abs(abs(ax-1.6)-.78),abs(abs(ax-4.9)-.78)):abs(abs(ax-1.95)-.78);if(S)d=min(d,sw>6.?abs(abs(az-1.95)-.78):abs(abs(az-1.2)-.78));e=A&&S?9.:A?aw-ax:S?sw-az:9.;return vec2(d,e);}
 float ax=abs(p.x-115.*clamp(floor(p.x/115.+.5),0.,2.)),az=min(abs(p.y),min(abs(p.y+109.),abs(p.y+207.))),r=length(p-vec2(115.,-109.)),d=9.,e=9.;bool A=ax<9.2,S=az<5.2;
 if(r<36.2&&r>25.8){d=abs(abs(r-33.4)-.78);if(!A&&!S)e=min(36.-r,r-26.);}else{if(A)d=min(abs(abs(ax-1.6)-.78),abs(abs(ax-4.9)-.78));if(S)d=min(d,abs(az-.78));e=A&&S?9.:A?9.-ax:S?5.-az:9.;}return vec2(d,e);}
// rings that raindrops draw on standing water
vec2 rings(vec2 p){vec2 g=vec2(0.);for(int i=0;i<3;i++){float f=float(i);vec2 q=p*(3.3+f*1.1)+f*17.3,c=floor(q);vec3 h=fract(sin(vec3(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3)),dot(c,vec2(419.2,371.9))))*43758.5453);float t=uTime*(1.25+f*.2)+h.z*7.,k=floor(t);t-=k;h.xy=fract(h.xy+k*vec2(.618,.382));vec2 d=q-c-.32-.36*h.xy;float r=length(d),w=r-t*.30;g+=d/(r+.001)*sin(w*60.)*smoothstep(.055,.0,abs(w))*(1.-t)*(1.-t);}return g;}
vec3 mirror(vec3 R,float rough){vec3 k=vec3(.45,.225,.45);vec3 c=textureLod(tE,R*46.+clamp(vW-uP0,-60.,60.)*k,rough*7.).rgb;if(uMix>0.)c=mix(c,textureLod(tE2,R*46.+clamp(vW-uP1,-60.,60.)*k,rough*7.).rgb,uMix);return min(c,vec3(1.25));}
vec3 haze(vec3 c){vec3 d=vW-cameraPosition;float l=length(d);float f=1.-exp(-pow(l*uFog,1.25));float s=max(dot(d/l,uSunD),0.);return mix(c,uHaze+uGlowC*s*s*s,f*(1.-.35*clamp(vW.y/260.,0.,1.)));}
`;
const FRAG=LIGHT+`
void main(){
  float lay=vMat.x+.5; vec4 t; vec3 N=normalize(vN);
  if(lay<${PAGE0}.) t=texture(tT,vec3(vUv,floor(lay))); else t=texture(tA,vec3(vUv,floor(lay)-${PAGE0}.));
  #ifdef CUT
    float cut=(t.a-.42)/max(fwidth(t.a),.001)+.5; if(cut<=0.02)discard; 
  #endif
  vec3 V=vW-cameraPosition; float vd=length(V); V/=vd;
  vec3 alb=t.rgb*vCol.rgb; float ao=vCol.a, a=1., decal=0.;
  #if defined(USE_COLOR)||defined(DECAL)
   if(lay>=${PAGE0}.&&vMat.z>254.5){decal=1.;alb=mix(texture(tT,vec3(vUv,0.)).rgb*vCol.rgb,t.rgb,t.a);}
  #endif
  #ifdef GROUND
    vec4 n1=texture(tT,vec3(vW.xz*.043,float(${'NOISE'}))),n2=texture(tT,vec3(vW.xz*.9,float(${'NOISE'})));
    alb*=.80+.27*n1.r+.13*n1.g; float nr=exp(-vd*.16); alb*=1.+(n2.b-.5)*.34*nr;
    #ifdef SLABS
    vec2 cell=floor(vUv*2.); float h=fract(sin(dot(cell,vec2(12.98,78.23)))*43758.5); alb*=.9+.2*h; if(h>.93)alb*=vec3(1.16,1.15,1.12); if(h<.05)alb*=.8;
    #endif
  #endif
  #ifdef OVER
    a=(lay<${PAGE0}.?1.:t.a)*vCol.a; ao=1.; if(a<.004)discard;
  #endif
  float g=vMat.y/255.*(lay<${PAGE0}.?t.a:1.), metal=mix(vMat.z/255.,0.,decal);
  // ---- weather: cov how much snow covers this spot, wet how wet it is, pd standing water
  float cov=0.,wet=0.,pd=0.,melt=0.; vec2 rg=vec2(0.); vec4 w2=vec4(.5); bool flat_=false;
  #ifndef GLASS
  if(uWx.z+uWx.w>.002&&vMat.w<127.5){
    float up=smoothstep(.36,.74,N.y),op,s=0.; vec2 wp=vW.xz+vW.y*vec2(.37,.61),ln=vec2(9.); vec4 w1=texture(tT,vec3(wp*.19,float(${'NOISE'}))); w2=texture(tT,vec3(wp*1.43,float(${'NOISE'})));
    #if defined(GROUND)||defined(OVER)
      flat_=N.y>.5&&vW.y<.05&&vW.y>-.5;
      if(flat_&&vW.y<-.02)ln=lanes(vW.xz);
    #endif
    #ifdef BANK
      op=1.; up=1.;
    #else
      op=openSky(vW,N,flat_?0.:up);
      #ifdef CUT
        // leaves and grass: the outermost ones carry the snow, whichever way they point
        {vec2 lu=(vW.xz-vec2(uWr.x,uWr.y))/vec2(uWr.z,uWr.w);float lt=textureLod(tC,lu,0.).g-4.-vW.y; if(vMat.y>8.)lt=9.;up=max(up*.55,smoothstep(.62,.06,lt+(w2.g-.5)*1.5+(vW.y<1.2&&vW.y>.3?.10:0.))*.94); if(vW.y<.6)up=max(up,smoothstep(uWx.w*.20+.05,uWx.w*.20,vW.y)); N=normalize(mix(N,vec3(0.,1.,0.),up*.6*smoothstep(0.,.3,uWx.w)));}
      #endif
    #endif
    if(uWx.w>.002&&up*op>0.){
      s=uWx.w*op*up; float tk=0.,wl=0.,dirt=0.; vec2 tg=vec2(0.);
      if(flat_){
        s*=1.-.42*leaves(vW); if(ln.x<8.9||ln.y<8.9){wl=1.-smoothstep(.14,.52,ln.x+(w1.g-.5)*.34); s*=.74*(1.-.93*wl)*(1.-.5*smoothstep(1.4,.4,ln.x)); dirt=.30+.55*(1.-smoothstep(.2,1.5,ln.x));}
        if(uKc.w>0.&&vd<30.){tk=track(vW.xz); if(vd<14.){float o=.035;tg=vec2(track(vW.xz+vec2(o,0.))-tk,track(vW.xz+vec2(0.,o))-tk);} s*=1.-.86*tk*(1.-.93*smoothstep(.10,.36,uWx.w));}
      }
      float wn=w1.r*.55+w2.g*.45,th=wn*.24; cov=smoothstep(th,th+.05+.03*smoothstep(8.,40.,vd),s);
      #ifdef BANK
        cov=smoothstep(.05,.09,uWx.w); dirt=vCol.r*(.35+.65*smoothstep(.45,.75,w1.b))*.75; if(cov<.02)discard;
      #endif
      dirt=clamp(dirt*(.55+.9*w1.g)*(1.-.75*uWx.y),0.,.9);
      vec3 sc=mix(vec3(.885,.892,.905)*(.90+.10*w1.r+.10*(w2.b-.5)),vec3(.36,.335,.31)*(.7+.6*w2.g),dirt)*(1.-.24*tk)*mix(vec3(1.),vec3(.88,.95,1.05),tk);
      #ifdef CUT
        sc*=.60+.85*dot(t.rgb,vec3(.333));
      #endif
      alb=mix(alb,sc,cov); metal*=1.-cov; g=mix(g,.10,cov);
      float nr2=exp(-vd*.05); vec3 B=N+vec3((w2.r-.5)*.34*nr2+(w1.g-.5)*.22,0.,(w2.g-.5)*.34*nr2+(w1.b-.5)*.22); B.xz+=tg*2.1; N=normalize(mix(N,B,cov*(.5+.5*up)));
      float eg=dot(tg,vec2(.55,.83)); ao=mix(ao,max(ao,.5)*clamp(1.-.42*tk+eg*1.2-.35*length(tg),.25,1.25),cov); ao*=1.-.30*cov*(1.-cov)*4.*(1.-tk);
      melt=max(uWx.z,.35*smoothstep(.0,.2,uWx.w)*(ln.x<8.9?1.:0.));
    }
    wet=max(uWx.z,melt)*op*(1.-cov)*mix(.62,1.,up);
    if(wet>.004){
      #if defined(GROUND)||defined(OVER)
      if(flat_){
        float gt=1.-smoothstep(.0,.85,ln.y),pn=texture(tT,vec3(vW.xz*.057+.31,float(${'NOISE'}))).g*.60+w1.r*.40+gt*.24+.03*(1.-smoothstep(.0,.3,ln.x)); float pt=mix(.86,.60,clamp(uWx.z*1.05+melt*.25,0.,1.)); pd=smoothstep(pt,pt+.045,pn)*smoothstep(.12,.5,wet)*smoothstep(.55,.95,op);
        alb*=mix(1.,.62,wet)*(1.-.30*pd); g*=1.-wet;
        if(uWx.x>.01&&vd<26.&&uBake<.5)rg=rings(vW.xz)*op*min(uWx.x*1.4,1.)*exp(-vd*.10);
      }else
      #endif
      {alb*=1.-.26*wet; g=max(g,(.42+.16*up)*wet*(1.-.4*metal));}
    }
  }
  #endif
  float nl=max(dot(N,uSun),0.), sh=nl>0.?sunlit():0.;
  vec4 cn=canyon(vW,N); vec3 amb=cn.rgb*(.86+.2*N.y);
  #if defined(GROUND)||defined(OVER)
    #ifdef BAY
    if(vW.y<.05&&N.y>.5){vec2 gu=(vW.xz-vec2(${GX2.x}.,${GX2.z}.))/${GX.s}.+.5;if(gu.x>0.&&gu.y>0.&&gu.x<1.&&gu.y<1.)ao*=texture2D(tG2,gu).r;}
    #else
    if(vW.y<.02&&N.y>.5)ao*=texture2D(tG,(vW.xz-vec2(uGrd.x,uGrd.y))/uGrd.z+.5).r;
    #endif
  #endif
  amb*=1.-cov*.50*(1.-N.y); // on snow the light from above shows every slope
  #ifndef GROUND
    #ifndef BAY
    if(abs(N.y)<.5)ao*=mix(.66,1.,smoothstep(-.15,1.1,vW.y));
    #endif
  #endif
  float w=vMat.w; vec3 em=vec3(0.);
  if(w>=127.5){ // indoors: steady warm light, no sky
    amb=vec3(1.,.94,.84)*((w-128.)/127.*3.1*uInn)*(.8+.25*N.y); sh=0.; cn.a=.0;
  } else if(w>100.5){float q=uSig[int(w-100.5)]; em=alb*q*7.; if(w<124.5)alb*=.12;} else em=alb*w*.032;
  vec3 col=alb*(1.-metal)*RECIPROCAL_PI*(uSunC*nl*sh+amb*ao);
  if(g>.02){
    vec3 R=reflect(V,N); float f=pow(1.-clamp(-dot(N,V),0.,1.),5.); vec3 F=mix(vec3(.04),alb,metal); F+=(1.-F)*f*g*g*g*.8;
    vec3 env=w>=127.5?amb*.35:mirror(R,1.-g)*mix(.45,1.,clamp(cn.a*2.2,0.,1.));
    vec3 H=normalize(uSun-V); float e=exp2(2.+g*9.); col+=F*(env*ao+uSunC*sh*nl*pow(max(dot(N,H),0.),e)*(e+2.)*.06);
  }
  #if defined(GROUND)||defined(OVER)
  // wet ground is a dark mirror: a rough film that smears lights into long streaks, and clear pictures in the puddles
  if(flat_&&wet>.01){
    vec3 Nw=normalize(vec3(rg.x*(.30+.55*pd)+(w2.r-.5)*.13*(1.-pd),1.,rg.y*(.30+.55*pd)+(w2.g-.5)*.13*(1.-pd))); float fr=.022+.978*pow(1.-clamp(-dot(Nw,V),0.,1.),5.); vec3 R=reflect(V,Nw); R.y=abs(R.y);
    vec3 sm=mirror(normalize(R+vec3(0.,.08,0.)),.30)*.42+mirror(normalize(R+vec3(0.,.42,0.)),.42)*.33+mirror(normalize(R*vec3(1.,.4,1.)),.34)*.25, ev=mix(sm,mirror(R,.04),pd);
    if(uNight>0.){vec3 q=vec3((vW.x-uVx.x)/uVx.z,log2(1.55)/${NV.k},(vW.z-uVx.y)/uVx.w),d=texture(tO,q).xyz*2.-1.;ev+=texture(tN,q).rgb*uNight*pow(max(dot(R,normalize(d+1e-4)),0.),mix(7.,40.,pd))*mix(.55,1.3,pd);}
    ev+=uSunC*sh*pow(max(dot(R,uSun),0.),mix(36.,900.,pd))*mix(.10,5.,pd);
    col=mix(col,ev*mix(.5,1.,clamp(cn.a*2.2,0.,1.))*mix(.55,1.,ao),clamp(fr*mix(.70,1.,pd)+.012+.02*pd,0.,1.)*wet);
  }
  if(cov>.3&&vd<13.&&uBake<.5){vec2 c=floor(vW.xz*110.);float h=fract(sin(dot(c,vec2(12.98,78.23)))*43758.5),k=fract(h*91.7+dot(V,vec3(3.1,1.7,2.3))*1.6);col+=step(.986,h)*smoothstep(.80,1.,k)*(uSunC*sh*nl*.55+amb*.32)*(1.-vd/13.)*cov;} // glitter
  #endif
  #ifdef GLASS
    vec3 G=N; if(dot(G,V)>0.)G=-G; vec3 R=reflect(V,G); float f=.055+.945*pow(1.-abs(dot(G,V)),5.); vec4 sm=texture(tT,vec3(vUv*.35,float(${'NOISE'})));
    float glint=pow(max(dot(R,uSun),0.),1800.)*sunlit()*2.55*uSunC.g; a=clamp(f*1.15+.05+.05*sm.g*nl*sh,0.,1.);
    col=(mirror(R,.03)*f*1.15+vec3(.035,.045,.045)*amb*.5+(.02+.05*sm.g)*nl*sh*uSunC*.3+glint)/a;
  #endif
  #ifdef OVER
   a*=1.-cov*step(.5,N.y);
  #endif
  col+=em*(1.-.9*cov);
  gl_FragColor=vec4(haze(col),a);
  #ifdef CUT
    gl_FragColor.a=clamp(cut,0.,1.);
  #endif
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// Facades: one flat quad per wall. Each pixel is traced into a recessed window: jambs, sill, sash, blinds, a lit or dark room
// with ceiling lights, sky and street reflections, and the shadow the wall drops on its own glass.
const NS=8; // vec4s per style
const FACADE=styles=>LIGHT+`
uniform highp sampler2D tD;
#define RV(i) texelFetch(tD,ivec2((i)%8,(i)/8),0)
float pulse(float x,float per,float a,float b,float w){w=max(w,1e-4);vec2 e=(vec2(x-.5*w,x+.5*w)-a)/per;float d=(b-a)/per;vec2 i=floor(e)*d+min(fract(e),d);return clamp((i.y-i.x)*per/w,0.,1.);}
float h1(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
void main(){
  int id=int(vMat.x+.5)*${NS}; float cw=vMat.y, seed=vMat.z; vec3 tintW=vCol.rgb;
  vec4 S0=RV(id),S1=RV(id+1),S2=RV(id+2),S3=RV(id+3),S4=RV(id+4),S5=RV(id+5),S6=RV(id+6),S7=RV(id+7);
  vec3 N=normalize(vN), T=normalize(cross(vec3(0.,1.,0.),N)), V=vW-cameraPosition; float vd=length(V); V/=vd;
  vec2 p=vUv, fw=abs(dFdx(p))+abs(dFdy(p)); vec4 cn=canyon(vW,N); vec3 amb=cn.rgb*.9;
  vec3 Lt=vec3(dot(uSun,T),uSun.y,dot(uSun,N)); float nl=max(Lt.z,0.), sh=nl>0.?sunlit():0.;
  vec4 wt=texture(tT,vec3(p.x*S2.y,-p.y*S2.y,S2.x)), n1=texture(tT,vec3(p.x*.031+seed,-p.y*.012,float(${'NOISE'})));
  vec3 wall=wt.rgb*S3.rgb*tintW*(.86+.2*n1.r+.1*n1.g); float ch=S0.x;
  float ax=(cw-S0.y)*.5,bx=ax+S0.y,ay=S0.w,by=ay+S0.z; float cu=0.,cv=0.;
  if(cw>0.){cu=pulse(p.x,cw,ax,bx,fw.x);cv=pulse(p.y,ch,ay,by,fw.y);}
  if(uWx.z>.01){float rn=texture(tT,vec3(p.x*.23+seed,p.y*.011,float(${'NOISE'}))).g*.7+n1.r*.4;wall*=1.-uWx.z*(.16+.24*smoothstep(.35,.75,rn));}
  float ground=mix(.7,1.,smoothstep(0.,1.5,vW.y));
  vec2 cell=vec2(floor(p.x/cw),floor(p.y/ch)), f=p-cell*vec2(cw,ch);
  // bands between windows: 1 metal panel under each window, 2 dark glass band
  float sp=0.; if(cw>0.&&S2.z>.5){sp=(S2.z>1.5?1.:cu)*(1.-cv); if(S2.z>1.5){float mu=pulse(p.x,cw,ax,bx,fw.x);sp*=mu;}}
  vec3 col;
  float g=S2.w;
  // sill and lintel painted as pale stone, with a streak of dirt below
  if(cw>0.&&S7.x>0.){float su=pulse(p.x,cw,ax-.1,bx+.1,fw.x);float s=su*pulse(p.y,ch,ay-.17,ay,fw.y);float l=su*pulse(p.y,ch,by,by+.24,fw.y)*step(1.5,S7.x);
    float dirt=cu*exp(-max(ay-.17-f.y,0.)*2.2)*step(f.y,ay-.17); wall*=1.-.34*dirt*(.4+n1.g); wall=mix(wall,vec3(.50,.46,.38)*(.8+.3*n1.g),max(s,l)); }
  col=wall*RECIPROCAL_PI*(uSunC*nl*sh+amb*ground);
  if(g>.02){vec3 R=reflect(V,N);float fr=.04+.96*pow(1.-clamp(-dot(N,V),0.,1.),5.);col+=mirror(R,1.-g)*fr*g*cn.a;}
  float cov=max(cu*cv,sp); if(S2.z>1.5)cov=max(cu*cv,sp);
  if(cov>.003){
    float px=max(fw.x/cw,fw.y/ch);
    vec3 d=vec3(dot(V,T),V.y,max(-dot(V,N),.02)); vec2 sl=clamp(d.xy/d.z,-9.,9.); float dep=S1.x*(1.-smoothstep(.12,.3,px));
    bool isSp=S2.z>.5&&(f.y<ay||f.y>by); vec2 lo=vec2(ax,isSp?0.:ay), hi=vec2(bx,isSp?ch:by); if(S2.z>1.5){lo.x=ax;hi.x=bx;}
    vec2 fc=clamp(f,lo,hi), q=fc+sl*dep; vec2 ed=min(q-lo,hi-q); if(isSp)ed.y=1.;
    vec3 frame=S4.rgb; float nlr=nl*sh; vec3 win;
    vec2 qs=q+Lt.xy/max(Lt.z,.05)*dep; vec2 es=min(qs-lo,hi-qs); if(S2.z>.5&&S2.z<1.5)es.y=1.; float rv=clamp(min(es.x,es.y)/max(max(fw.x,fw.y)*1.5,.02)+.5,0.,1.);
    vec2 c2=clamp(q,lo,hi); vec2 wc=c2-lo, ws=hi-lo;
    if(isSp&&S2.z<1.5){ vec3 pt=texture(tT,vec3(wc.x/ws.x*floor(ws.x/1.4+.5),-c2.y/1.5,S7.y)).rgb*S6.rgb; win=pt*RECIPROCAL_PI*(uSunC*nlr*rv+amb*.9)*(.92+.15*n1.g); }
    else {
      vec3 hs=vec3(cell,seed*37.+float(id)); float a1=h1(hs),a2=h1(hs+7.3),a3=h1(hs+19.1);
      // sash bars
      vec2 nd=S1.zw; vec2 bars=ws/nd; float fr=S1.y; vec2 m=abs(fract(wc/bars+.5)-.5)*bars; float bw=max(fw.x,fw.y);
      float e=min(min(wc.x,ws.x-wc.x),min(wc.y,ws.y-wc.y)); float fm=1.-clamp((e-fr)/bw+.5,0.,1.);
      if(nd.x>1.5)fm=max(fm,1.-clamp((m.x-fr*.42)/bw+.5,0.,1.)); if(nd.y>1.5)fm=max(fm,1.-clamp((m.y-fr*.42)/bw+.5,0.,1.)); fm*=1.-smoothstep(.2,.6,px);
      // room behind the glass
      vec3 room=vec3(.018,.02,.022)*uDk;
      // after dark a window here and there, and on office floors whole runs of them, have the light on
      bool lit=a2<S6.w*uDk; vec3 lc=vec3(1.); if(uWin>0.){float a4=h1(hs+31.7),a5=h1(vec3(floor(cell.x/5.),cell.y,seed*11.+float(id)));bool on=mix(a4,a5,step(1.5,S2.z)*.6+.2)<uWin*1.02-.01;lit=lit||on;lc=a4*7.-floor(a4*7.)<.66?vec3(1.12,.84,.50):vec3(.92,1.,1.02);lc=mix(vec3(1.),lc,min(uWin*4.,1.));if(on&&a3>.972)lc=vec3(.42,.68,1.35)*(.75+.35*sin(uTime*7.+a2*40.)*sin(uTime*3.1+a4*9.));}
      float bl=0.;
      if(a1<S4.w){float r=a3; float len=r<.25?1.:r<.6?.45+.3*a2:.16+.2*a2; vec2 bq=c2+sl*.09; float top=(hi.y-bq.y)/ws.y; bl=clamp((len-top)*ws.y/max(fw.y,.01)+.5,0.,1.);}
      if(!isSp&&bl<.999&&px<.22){ float cy=hi.y+.28-c2.y; vec3 rc=vec3(.05,.052,.055)*uDk;
        if(sl.y>.03){float tt=cy/sl.y; vec2 cp=vec2(c2.x+cell.x*cw+sl.x*tt,tt); if(tt<9.){vec2 lp=abs(fract(cp/vec2(1.5,1.9))-.5); float on=step(lp.x,.13)*step(lp.y,.36); rc=lit?mix(vec3(.30,.29,.26),vec3(1.5,1.42,1.2),on)*lc:mix(vec3(.05),vec3(.10,.105,.11),on)*uDk; rc*=exp(-tt*.16)*(1.-smoothstep(.1,.22,px))+.2;}}
        else if(lit)rc=vec3(.26,.235,.19)*(.6+.4*a3)*lc;
        room=rc; } else if(lit)room=vec3(.3,.28,.22)*lc*mix(.5,.9,min(uWin*3.,1.));
      float slat=.93+.07*cos(c2.y*110.)*(1.-smoothstep(.004,.012,fw.y)); vec3 bc=mix(vec3(.66,.62,.54),vec3(.52,.55,.57),step(.5,a3))*slat*(.75+.3*a2);
      room=mix(room,bc*RECIPROCAL_PI*(uSunC*nlr*rv*.75+amb*.75)+(lit?bc*lc*(.09+.34*min(uWin*3.,1.)):vec3(0.)),bl);
      if(isSp)room=S6.rgb*.3*RECIPROCAL_PI*(uSunC*nlr*.6+amb);
      // reflection, every pane tilted a hair so the picture breaks up like real glass
      vec2 pane=floor(wc/bars); vec3 j=vec3(h1(hs+vec3(pane,3.1)),h1(hs+vec3(pane,9.7)),0.)-.5; vec3 Ng=normalize(N+T*j.x*.028+vec3(0.,1.,0.)*j.y*.028+T*sin(wc.x*2.1+a1*6.)*.0035);
      vec3 R=reflect(V,Ng); float cosv=clamp(-dot(Ng,V),0.,1.); float F=S5.w+(1.-S5.w)*pow(1.-cosv,5.); vec3 env=mirror(R,.02+.25*smoothstep(.1,.5,px));
      win=room*S5.rgb*(1.-F)+env*F*mix(vec3(1.),S5.rgb,.45)*mix(.5,1.,clamp(cn.a*3.,0.,1.)); win+=uSunC*pow(max(dot(R,uSun),0.),3200.)*sh*7.;
      win=mix(win,frame*RECIPROCAL_PI*(uSunC*nlr*rv+amb*.85),fm);
    }
    // the side of the hole
    float jm=clamp(min(ed.x,ed.y)/max(max(fw.x,fw.y),1e-3)+.5,0.,1.);
    if(jm<1.&&dep>.02){ vec3 jn=ed.x<ed.y?T*-sign(sl.x):vec3(0.,-sign(sl.y),0.); vec3 jc=mix(wall,wall*.8+.05,.5); float jl=max(dot(jn,uSun),0.)*sh;
      vec3 js=jc*RECIPROCAL_PI*(uSunC*jl*.8+amb*(jn.y<-.5?.5:jn.y>.5?.95:.68)); win=mix(js,win,jm); }
    if(uWx.w>.02&&S2.z<1.5&&!isSp&&cw>0.){float sn=texture(tT,vec3(p.x*.41+seed,p.y*.3,float(${'NOISE'}))).g,sh_=ay+uWx.w*(.07+.15*sn)*min(1.,dep*9.);float k=clamp((sh_-f.y)/max(fw.y,.004)+.5,0.,1.)*cu*step(ay-.02,f.y)*step(2.4,vW.y);win=mix(win,vec3(.885,.892,.905)*RECIPROCAL_PI*(uSunC*max(nlr,.0)*.8+amb*1.12),k);}
    col=mix(col,win,cov);
  }
  gl_FragColor=vec4(haze(col),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const SKYV=`varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`;
const SKYF=`varying vec3 vD;uniform vec3 uSunD;uniform vec3 uHaze;uniform vec3 uSkyZ;uniform vec3 uSkyM;uniform vec3 uCloud;uniform vec3 uGlowC;uniform vec3 uGlowH;uniform vec3 uSil;uniform vec3 uDisc;uniform float uStar;uniform float uNight;uniform float uWin;uniform float uDk;uniform float uBake;uniform float uTime;uniform float uOv;uniform float uFl;uniform vec3 uGrey;uniform sampler2DArray tT;precision highp sampler2DArray;
#include <common>
void main(){vec3 d=normalize(vD);float h=max(d.y,0.);vec3 c=mix(uSkyM,uSkyZ,smoothstep(.05,.85,h));c=mix(uHaze,c,smoothstep(-.01,.30,h));
 // the band of evening colour lies along the horizon on the side of the sun
 float az=max(dot(normalize(d.xz+1e-5),normalize(uSunD.xz+1e-5)),0.);c+=uGlowH*(pow(az,3.)*exp(-h*6.5)*.62+pow(az,14.)*exp(-h*13.)*.55);
 float s=max(dot(d,uSunD),0.);c+=uDisc*(pow(s,6.)*.10+pow(s,60.)*.22+pow(s,1400.)*5.);
 if(uStar>0.&&uBake<.5){ // stars turn with the hours; the moon stands opposite the sun
  vec3 ax=vec3(0.,.508,-.861),e=normalize(cross(vec3(1.,0.,0.),ax)),f=vec3(1.,0.,0.);float a=atan(uSunD.x,uSunD.y);vec3 g=vec3(dot(d,f),dot(d,e),dot(d,ax));g.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*g.xy;
  float st=0.;vec3 sc=vec3(0.);for(int k=0;k<2;k++){vec3 p=g*(k==0?46.:92.),i=floor(p),r=fract(sin(vec3(dot(i,vec3(127.1,311.7,74.7)),dot(i,vec3(269.5,183.3,246.1)),dot(i,vec3(113.5,271.9,124.6))))*43758.5453);vec3 o=p-i-.25-.5*r;float q=fract(r.x*17.3+r.y*5.1+r.z*3.7);float on=step(k==0?.86:.80,q),b=on*exp(-dot(o,o)*(k==0?260.:150.))*(k==0?1.5:.55)*(.55+.45*sin(uTime*(1.5+3.*r.y)+r.x*40.));sc+=b*mix(vec3(.75,.86,1.2),vec3(1.2,.95,.75),r.z);}
  c+=sc*uStar*(1.-uOv)*smoothstep(.02,.28,h);}
 {vec3 M=-uSunD;float md=dot(d,M);if(md>.96){vec3 r=normalize(cross(vec3(0.,1.,0.),M)),u=cross(M,r);vec2 q=vec2(dot(d,r),dot(d,u))/.0180;float l=dot(q,q),disc=1.-smoothstep(.90,1.05,l);vec4 mt=texture(tT,vec3(q*.12+.37,float(${'NOISE'}))),m2=texture(tT,vec3(q*.41+.11,float(${'NOISE'})));float sea=smoothstep(.46,.62,mt.r*.75+m2.g*.25);vec3 mc=vec3(1.0,.97,.88)*(1.02-.42*sea+.16*(m2.b-.5))*(1.-.28*l);float v=smoothstep(.10,-.10,uSunD.y)*(1.-smoothstep(.0,.75,uOv));c=mix(c,mc*1.05,disc*v);c+=vec3(.55,.62,.80)*(exp(-l*.10)*.16+exp(-l*.018)*.05)*v*(1.-disc);}}
 if(d.y>.04){vec2 u=d.xz/(d.y+.16);vec4 a=texture(tT,vec3(u*vec2(.055,.10)+uTime*.0002,float(${'NOISE'}))),b=texture(tT,vec3(u*vec2(.21,.37)+.3,float(${'NOISE'})));float k=smoothstep(.50,.98,a.r*.72+b.g*.34)*smoothstep(.04,.3,d.y);c=mix(c,uCloud+uGlowC*pow(s,3.)*1.4,k*.55);
  // a closed ceiling of cloud, darker and lighter in slow folds
  if(uOv>0.){vec2 q=u*.105+uTime*vec2(.00055,.0003);vec4 e=texture(tT,vec3(q,float(${'NOISE'}))),f=texture(tT,vec3(q*2.7+e.rg*.12+uTime*.0004,float(${'NOISE'}))),g=texture(tT,vec3(q*7.3+f.rg*.08,float(${'NOISE'})));float m=e.r*.52+f.g*.33+g.g*.15;vec3 z=uGrey*mix(.80,1.14,smoothstep(.28,.74,m))*mix(1.,.90,smoothstep(.2,.9,d.y));z=mix(uHaze,z,smoothstep(.03,.34,d.y));float cl=smoothstep(.62-uOv*.75,.92-uOv*.72,m);c=mix(c,z+uFl*(.5+m),cl*smoothstep(.0,.12,uOv));}}
 // far skyline, only a silhouette in the haze
 float an=atan(d.x,d.z)*95.;float i=floor(an);float r=fract(sin(i*12.9898)*43758.5453),r2=fract(sin(floor(an*.31)*78.233)*24634.6345);float top=.012+.045*r*r+.06*r2*r2*step(.35,r);top*=1.-.74*smoothstep(-.15,.5,d.z/length(d.xz));float in_=smoothstep(top+.0008,top-.0008,d.y)*step(-.02,d.y);vec3 sk=mix(uHaze,uSil,.34);if(uWin>0.){vec2 w=vec2(an*11.,d.y*620.),wi=floor(w),wf=fract(w);float on=step(1.-uWin*.75,fract(sin(dot(wi,vec2(12.9898,78.233))+r*9.)*43758.5453))*step(.22,wf.x)*step(.25,wf.y);sk+=vec3(.42,.31,.17)*on*(.35+.65*r2);}c=mix(c,sk,in_);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
const STEAMV=`attribute vec4 aA;attribute vec4 aB;varying vec2 vUv;varying float vA;varying float vL;uniform float uTime;uniform float uDense;
void main(){float t=fract(uTime*aB.y+aB.z);vec3 p=aA.xyz;float h=aB.x;p.y+=h*t;float dr=t*t;p.x+=(.22*sin(aB.z*40.+uTime*.6+t*3.)+.35)*h*dr*.55;p.z+=(.2*cos(aB.z*57.+uTime*.5+t*2.4)-.18)*h*dr*.55;
 float s=aA.w*(.35+1.5*t);vA=smoothstep(0.,.12,t)*(1.-t)*(1.-t)*aB.w*step(aB.z,uDense);vec4 v=viewMatrix*vec4(p,1.);float r=aB.z*6.28+t*1.2;vec2 q=mat2(cos(r),-sin(r),sin(r),cos(r))*position.xy;v.xy+=q*s;vUv=position.xy+.5;vL=clamp((p.y+.2)*.8,0.,1.);gl_Position=projectionMatrix*v;
 vA*=smoothstep(.25,1.1,-v.z);if(-v.z>70.||vA<=0.)gl_Position=vec4(2.,2.,2.,1.);}`;
const STEAMF=`precision highp sampler2DArray;uniform sampler2DArray tA;uniform vec4 uR;uniform float uP;uniform vec3 uStm;varying vec2 vUv;varying float vA;varying float vL;void main(){float a=texture(tA,vec3(mix(uR.xy,uR.zw,vUv),uP)).a*vA;if(a<.004)discard;gl_FragColor=vec4(vec3(.80,.82,.84)*uStm,a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
