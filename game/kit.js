// A small builder for props and rooms: coloured shapes that end up in one batch.
import * as THREE from 'three';
const {sin,cos,PI,hypot,min,max}=Math,C=new THREE.Color,V=THREE.Vector3;
export class Kit{
  constructor(){this.p=[];this.n=[];this.c=[];this.u=[];this.i=[];this.m=new THREE.Matrix4;this.st=[];this.nm=new THREE.Matrix3;this.sh=1}
  // everything drawn between push and pop is moved and turned
  push(x=0,y=0,z=0,ry=0,rx=0,rz=0,s=1){this.st.push(this.m.clone());this.m.multiply(new THREE.Matrix4().compose(new V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),new V(s,s,s)));this.nm.getNormalMatrix(this.m);return this}
  pop(){this.m=this.st.pop();this.nm.getNormalMatrix(this.m);return this}
  v(x,y,z,nx,ny,nz,c,u=0,v=0){_v.set(x,y,z).applyMatrix4(this.m);_n.set(nx,ny,nz).applyMatrix3(this.nm).normalize();this.p.push(_v.x,_v.y,_v.z);this.n.push(_n.x,_n.y,_n.z);if(c&&c.isColor)C.copy(c);else C.set(c);this.c.push(C.r,C.g,C.b);this.u.push(u,v);return this.p.length/3-1}
  quad(a,b,c,d,col,uv=[0,0,1,1]){const e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],f=[d[0]-a[0],d[1]-a[1],d[2]-a[2]],n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],q=[[...a,uv[0],uv[1]],[...b,uv[2],uv[1]],[...c,uv[2],uv[3]],[...d,uv[0],uv[3]]].map(t=>this.v(t[0],t[1],t[2],...n,col,t[3],t[4]));this.i.push(q[0],q[1],q[2],q[0],q[2],q[3]);return this}
  hexa(b,t,col){const f=(a,b_,c,d)=>this.quad(a,b_,c,d,col);f(b[3],b[2],b[1],b[0]);f(t[0],t[1],t[2],t[3]);for(let k=0;k<4;k++){const j=(k+1)%4;f(b[k],b[j],t[j],t[k])}return this}
  // centre, size, colour, turns
  box(x,y,z,w,h,d,col,ry=0,rz=0,rx=0){this.push(x,y,z,ry,rx,rz);const a=w/2,b=h/2,c=d/2;this.hexa([[-a,-b,c],[a,-b,c],[a,-b,-c],[-a,-b,-c]],[[-a,b,c],[a,b,c],[a,b,-c],[-a,b,-c]],col);return this.pop()}
  // box from corner to corner with softened edges
  soft(x,y,z,w,h,d,col,r=.02,ry=0){this.push(x,y,z,ry);const a=w/2,b=h/2,c=d/2;r=min(r,a,b,c);const P=[],q=3;for(const[sx,sz,o]of[[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]])for(let i=0;i<=q;i++){const t=(o+i/q)*PI/2;P.push([sx*(a-r),sz*(c-r),cos(t),sin(t)])}const prof=[[-b,-r,-1,0],[-b+r,0,0,1],[b-r,0,0,1],[b,-r,1,0]],N=P.length,o=this.p.length/3;for(const[y1,ins,ny,nh]of prof)for(const[px,pz,nx,nz]of P)this.v(px+nx*(r+ins),y1,pz+nz*(r+ins),nx*(nh*.8+.3),ny,nz*(nh*.8+.3),col);
    for(let j=0;j<3;j++)for(let i=0;i<N;i++){const k=(i+1)%N,A=o+j*N+i,B=o+j*N+k,D=o+(j+1)*N+i,E=o+(j+1)*N+k;this.i.push(A,D,B,B,D,E)}const t=this.v(0,b,0,0,1,0,col),u=this.v(0,-b,0,0,-1,0,col),e=[];for(const[px,pz,nx,nz]of P)e.push(this.v(px,b,pz,0,1,0,col));for(let i=0;i<N;i++)this.i.push(t,e[(i+1)%N],e[i]);const g=[];for(const[px,pz]of P)g.push(this.v(px,-b,pz,0,-1,0,col));for(let i=0;i<N;i++)this.i.push(u,g[i],g[(i+1)%N]);return this.pop()}
  // profile [radius, height] turned around the upright axis; outside is to the right when going up
  lathe(x,y,z,P,seg,col,sc=[1,1,1]){const o=this.p.length/3,m=P.length;const N=P.map((p,i)=>{const a=P[max(i-1,0)],b=P[min(i+1,m-1)],dx=b[0]-a[0],dy=b[1]-a[1],l=hypot(dx,dy)||1;return[dy/l,-dx/l]});const up=P[m-1][1]<P[0][1]?-1:1;for(let i=0;i<m;i++)for(let k=0;k<=seg;k++){const t=k/seg*2*PI,s=sin(t),c=cos(t);this.v(x+s*P[i][0]*sc[0],y+P[i][1]*sc[1],z+c*P[i][0]*sc[2],s*N[i][0]*up/sc[0],N[i][1]*up,c*N[i][0]*up/sc[2],col,k/seg,i/(m-1))}
    for(let i=0;i<m-1;i++)for(let k=0;k<seg;k++){const A=o+i*(seg+1)+k,B=A+1,D=A+seg+1,E=D+1;up>0?this.i.push(A,B,E,A,E,D):this.i.push(A,E,B,A,D,E)}return this}
  cyl(x,y,z,r0,r1,h,seg,col){const f=(r,yy,n)=>{const c=this.v(x,yy,z,0,n,0,col),e=[];for(let k=0;k<=seg;k++){const t=k/seg*2*PI;e.push(this.v(x+sin(t)*r,yy,z+cos(t)*r,0,n,0,col))}for(let k=0;k<seg;k++)n>0?this.i.push(c,e[k],e[k+1]):this.i.push(c,e[k+1],e[k])};this.lathe(x,y,z,[[r0,0],[r1,h]],seg,col);if(r1>0)f(r1,y+h,1);if(r0>0)f(r0,y,-1);return this}
  disc(x,y,z,rx,rz,col,h=.004,seg=20){const c=this.v(x,y+h,z,0,1,0,col),b=this.v(x,y,z,0,-1,0,col),e=[],d=[];for(let k=0;k<=seg;k++){const t=k/seg*2*PI,X=x+sin(t)*rx,Z=z+cos(t)*rz;e.push(this.v(X,y+h,Z,0,1,0,col));d.push(this.v(X,y,Z,0,-1,0,col))}for(let k=0;k<seg;k++)this.i.push(c,e[k],e[k+1],b,d[k+1],d[k]);return this}
  quadY(b,t,col){return this.hexa([...b].reverse(),[...t].reverse(),col)}
  ball(x,y,z,r,col,seg=14,sc=[1,1,1]){const P=[];for(let i=0;i<=seg/2;i++){const t=i/(seg/2)*PI;P.push([sin(t)*r,-cos(t)*r])}return this.lathe(x,y,z,P,seg,col,sc)}
  bar(a,b,r,col,seg=8,r2=r){const d=new V(b[0]-a[0],b[1]-a[1],b[2]-a[2]),l=d.length(),q=new THREE.Quaternion().setFromUnitVectors(new V(0,1,0),d.normalize());this.st.push(this.m.clone());this.m.multiply(new THREE.Matrix4().compose(new V(...a),q,new V(1,1,1)));this.nm.getNormalMatrix(this.m);this.cyl(0,0,0,r,r2,l,seg,col);return this.pop()}
  tube(P,r,col,seg=8){for(let i=0;i<P.length-1;i++)this.bar(P[i],P[i+1],r,col,seg);return this}
  geometry(){const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));g.setIndex(this.i);return g}
  mesh(lit=m=>m,o={}){return new THREE.Mesh(this.geometry(),lit(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.75,metalness:0,side:THREE.DoubleSide,...o})))}
}
const _v=new V,_n=new V;
// a flat picture painted on a canvas
export function picture(w,h,draw,o={}){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;Object.assign(t,o);return t}
