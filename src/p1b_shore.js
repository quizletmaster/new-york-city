// ================================================================ the bay and the line of the bridge: where land ends, how high the ground is, where a body may go
const WL=-2.6; // mean height of the water; the quay is at 0
const BST={z0:104,z1:116}; // Bay Street, the road along the water. North of it a sidewalk from the building line
// The bridge runs from the end of Linden Av to the south west. s: metres along the deck, w: metres across, positive on the side of the city
const BR={x:230,z:124,len:1060,t1:330,t2:730,mid:530,a0:150,a1:186,hw:13.2,rail:12.75,pw:2.6,wing:7.4,lift:4.2,pier:4.2,arch:14.5,ty:8.0,top:70.5,sag:0};
const D7=Math.SQRT1_2,brX=(s,w)=>BR.x-D7*(s+w),brZ=(s,w)=>BR.z+D7*(s-w),brS=(x,z)=>(z-BR.z-x+BR.x)*D7,brW=(x,z)=>(BR.x-x+BR.z-z)*D7;
const brP=(s,w)=>[brX(s,w),brZ(s,w)];
// height of the roadway above the street it starts from: a ramp that grows steeper, a long climb, a flat crown in the middle
function brY(s){if(s>BR.mid)s=2*BR.mid-s;if(s<8)return 0;if(s<50)return(s-8)*(s-8)*.074/84;if(s<250)return 1.554+(s-50)*.074;if(s<330){const u=s-250;return 16.354+.074*u-.00015*u*u}const u=s-330;return 21.314+.05*u-.000125*u*u}
const brLift=s=>BR.lift*sstep(20,140,s>BR.mid?2*BR.mid-s:s); // how far the walkway lies above the roadway
const brWide=s=>{const d=min(abs(s-BR.t1),abs(s-BR.t2));return lerp(BR.pw,BR.wing,clamp((23-d)/9))}; // half the width of the walkway; it opens out round the middle pier of each tower
// ---- land. Points run with the water on the left or right, it does not matter
const SHORE_BEACH=[[88,150],[98,153.5],[107,159],[113.5,167],[117,177],[118.5,187],[117.28,194.3]];
const PIER={x0:-74,x1:-58,z0:150,z1:206};
// the broad timber pier on the sunrise side of the bridge, in bridge coordinates: the place to look at the lights on the cables
const VP={s0:168,s1:384,w0:-45,w1:-89};
const LAND1=[[-2200,-60],[-2200,150],[PIER.x0,150],[PIER.x0,PIER.z1],[PIER.x1,PIER.z1],[PIER.x1,150],...SHORE_BEACH,brP(190,30),brP(206,14),brP(211,-4),brP(210,-22),brP(200,-40),brP(185,-45),brP(VP.s1,VP.w0),brP(VP.s1,VP.w1),brP(VP.s0,VP.w1),brP(VP.s0,VP.w0),brP(12,-45),[264,154],[274,150],[2200,150],[2200,-60]];
// the far side. West of the bridge the front turns into a straight quay for ships, with a basin at its end
const LAND2=[brP(858,-20),brP(858,20),[-418,689.4],[-468,689.4],[-468,664],[-722,664],[-722,604],[-748,560],[-746,506],[-986,463],[-1368,647],[-2245,1326],...[[2600,-900],[1500,-760],[1080,-600],[930,-430],[885,-260]].map(p=>brP(...p)),[-279,847],[-293,833],brP(863,-52)];
const ISLE={x:470,z:640,r:46}; // the island with the statue
const pierAt=i=>i>=18&&i<22; // and which are the edges of the timber pier
const beachAt=i=>i>=6&&i<6+SHORE_BEACH.length-1; // which edges of LAND1 are beach
const segD=(x,z,a,b)=>{const ux=b[0]-a[0],uz=b[1]-a[1],t=clamp(((x-a[0])*ux+(z-a[1])*uz)/(ux*ux+uz*uz));return hypot(x-a[0]-ux*t,z-a[1]-uz*t)};
const inPoly=(x,z,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
// signed distance to the shore (positive over water) and how much of a beach the nearest shore is
function shoreExact(x,z){let d=1e9,b=1e9;for(let i=0;i<LAND1.length-1;i++){const q=segD(x,z,LAND1[i],LAND1[i+1]);if(q<d)d=q;if(beachAt(i)&&q<b)b=q}let e=1e9;for(let i=0;i<LAND2.length;i++)e=min(e,segD(x,z,LAND2[i],LAND2[(i+1)%LAND2.length]));const f=hypot(x-ISLE.x,z-ISLE.z)-ISLE.r,land=inPoly(x,z,LAND1)||inPoly(x,z,LAND2)||f<0,m=min(d,e,abs(f));return[land?-m:m,m===e||m===abs(f)?.35:clamp(1-(b-d)/7)]}
// the same as a picture, two metres to the point: for the water shader, and for everything that asks often
const SDF={x:-760,z:96,w:1400,d:1060,nx:700,nz:530,D:null,T:null};
function shoreMap(){if(SDF.D)return;const{nx,nz}=SDF,D=SDF.D=new Float32Array(nx*nz),B=SDF.B=new Float32Array(nx*nz);
  // coarse first: far from any shore a few exact points are enough
  const C=8,cx=Math.ceil(nx/C)+1,cz=Math.ceil(nz/C)+1,Q=[];for(let j=0;j<cz;j++)for(let i=0;i<cx;i++)Q.push(shoreExact(SDF.x+(i*C+.5)*2,SDF.z+(j*C+.5)*2));
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=i/C|0,b=j/C|0,q=b*cx+a,s=[Q[q],Q[q+1],Q[q+cx],Q[q+cx+1]],u=i/C-a,v=j/C-b;let r;if(min(...s.map(e=>abs(e[0])))>46)r=[0,1].map(k=>lerp(lerp(s[0][k],s[1][k],u),lerp(s[2][k],s[3][k],u),v));else r=shoreExact(SDF.x+(i+.5)*2,SDF.z+(j+.5)*2);D[j*nx+i]=r[0];B[j*nx+i]=r[1]}}
function sdfAt(A,x,z){const{nx,nz}=SDF,u=clamp((x-SDF.x)/2-.5,0,nx-1.001),v=clamp((z-SDF.z)/2-.5,0,nz-1.001),i=u|0,j=v|0,a=u-i,b=v-j,o=j*nx+i;return lerp(lerp(A[o],A[o+1],a),lerp(A[o+nx],A[o+nx+1],a),b)}
const shoreD=(x,z)=>{if(!SDF.D)shoreMap();return sdfAt(SDF.D,x,z)};
// ---- the beach: a slope of pebbles between two stone groynes, closed on the land side by the quay wall and open at the back
const BEACH={poly:[[88,150],[147,150],[152.2,159.35],...SHORE_BEACH.slice().reverse()]},beachY=d=>{if(d>0)return max(WL-d*.17,-6);const u=clamp((d+26)/26);return WL*(.3*u+.7*u*u)};
const onBeach=(x,z)=>x>84&&x<156&&z>149&&z<204&&(inPoly(x,z,BEACH.poly)||(shoreD(x,z)>-1.5&&sdfAt(SDF.B,x,z)>.55));
const bayRoad=(x,z)=>{const s=brS(x,z),w=brW(x,z);return s>-30&&s<14&&w>-13.2&&w<17};
function landHeight(x,z){if(z<BST.z1&&z>=EDGE.z1){if(z>=BST.z0||abs(x-nearest(AVX,x))<AVE)return RY;return 0}
  if(bayRoad(x,z))return RY;const d=shoreD(x,z);if(onBeach(x,z))return beachY(d);if(d>0)return WL-3.5;return brS(x,z)>857?farHeight(x,z):0}
// y: where the asker stands. Without it the lower floor counts on land and the bridge over the water
function bayHeight(x,z,y){const s=brS(x,z),w=abs(brW(x,z));if(s>0&&s<BR.len&&w<BR.hw+.3){const m=s>BR.mid?2*BR.mid-s:s,base=brY(s),road=base+RY,up=base+brLift(s);
    const deck=w<=BR.pw+.1?up:w<brWide(s)?(y!==undefined&&y<up-2.2?road:up):road;
    if(m<=BR.a1)return deck;const d=shoreD(x,z);if(y===undefined?d<=0:y<base-3.2)return d<=0?landHeight(x,z):WL-3.5;return deck}
  return landHeight(x,z)}
// ---- where a body may stand: keeps p on the land, on the roadway or on the walkway. from: where it was a moment ago
function bayClamp(p,r,y,from){
  if(p.z<=99.2&&(!from||from.z<99.9)){p.x=clamp(p.x,EDGE.x0+1.5,EDGE.x1-1.5);p.z=max(p.z,EDGE.z0+1.5);return p}
  let s=brS(p.x,p.z),w=brW(p.x,p.z);const m=s>BR.mid?2*BR.mid-s:s,q=from?abs(brW(from.x,from.z)):abs(w),sg=w<0?-1:1,back=()=>{p.x=brX(s,w);p.z=brZ(s,w)},on=m>14&&q<BR.hw&&y>brY(s)-3.2;
  if(on){let a=abs(w);const lift=brLift(s),walk=lift>.3&&(q<=BR.pw+.05||(q<brWide(s)&&y>brY(s)+lift-2)),pier=min(abs(s-BR.t1),abs(s-BR.t2));
    a=min(a,BR.rail-r);if(lift>.3)a=walk?min(a,max(.1,brWide(s)-.25-r)):max(a,2.95+r);
    if(pier<BR.ty+.6+r&&a<BR.pier+r){const ds=abs(s-BR.t1)<abs(s-BR.t2)?s-BR.t1:s-BR.t2,ox=BR.ty+.6+r-abs(ds),ow=BR.pier+r-a;if(walk&&ox<ow)s+=(ds<0?-1:1)*ox;else a=BR.pier+r}
    w=sg*a;back();return p}
  // beside the ramp and the anchorage
  {const out=m>14&&m<BR.a0-2?BR.hw+.75:m>=BR.a0-2&&m<BR.a1+.5?17.4:0;if(out&&abs(w)<out+r&&s>-5&&s<BR.len+5){const near=m>=BR.a0-2&&BR.a1+.5-m<out-abs(w);if(near)s+=(s>BR.mid?-1:1)*(BR.a1+.5+r-m);else w=sg*(out+r);back()}}
  if(s<500)p.x=clamp(p.x,EDGE.x0+1.5,EDGE.x1-1.5);else farClamp(p,r)
  // the edge of the quay, and how far one can wade
  const lim=onBeach(p.x,p.z)?3.2:-(r+.28),d=shoreD(p.x,p.z);if(d>lim){const e=1.5,gx=shoreD(p.x+e,p.z)-shoreD(p.x-e,p.z),gz=shoreD(p.x,p.z+e)-shoreD(p.x,p.z-e),l=hypot(gx,gz)||1;p.x-=gx/l*(d-lim);p.z-=gz/l*(d-lim)}
  return p}
// solid parts of the bridge for the camera, in bridge coordinates: [s0, y0, w0, s1, y1, w1]
const BRBOX=[];
function bridgeBoxes(){if(BRBOX.length)return BRBOX;const both=(s0,y0,w0,s1,y1,w1)=>{BRBOX.push([s0,y0,w0,s1,y1,w1],[2*BR.mid-s1,y0,w0,2*BR.mid-s0,y1,w1])};
  for(let s=16;s<BR.a0;s+=12)both(s,-3,-14,s+12,brY(s)-.5,14);both(BR.a0,-6,-17,BR.a1,brY(BR.a0)+.2,17);for(let s=BR.a1;s<BR.mid;s+=18){const e=min(s+18,BR.mid),y=min(brY(s),brY(e));both(s,y-1.4,-13.2,e,y-.35,13.2)}
  const y=brY(BR.t1),t=BR.ty;both(BR.t1-9,-8,-21.5,BR.t1+9,y-1.4,21.5);both(BR.t1-t,y-1.4,-4.2,BR.t1+t,BR.top,4.2);for(const k of[-1,1])both(BR.t1-t,y-1.4,k<0?-21.3:14.5,BR.t1+t,BR.top,k<0?-14.5:21.3);both(BR.t1-t,y+33,-21.3,BR.t1+t,BR.top,21.3);return BRBOX}
function bridgeClip(a,b,r){const A=[brS(a.x,a.z),a.y,brW(a.x,a.z)],B=[brS(b.x,b.z),b.y,brW(b.x,b.z)];if(max(A[0],B[0])<0||min(A[0],B[0])>BR.len||min(abs(A[2]),abs(B[2]))>30)return 1;let t=1;const d=A.map((v,i)=>B[i]-v||1e-9);for(const q of bridgeBoxes()){if(q[3]<A[0]-16||q[0]>A[0]+16)continue;let lo=0,hi=1;for(let i=0;i<3&&lo<=hi;i++){let u=(q[i]-r-A[i])/d[i],v=(q[i+3]+r-A[i])/d[i];if(u>v){const e=u;u=v;v=e}if(u>lo)lo=u;if(v<hi)hi=v}if(lo<=hi&&lo>0&&lo<t)t=lo}return t}
