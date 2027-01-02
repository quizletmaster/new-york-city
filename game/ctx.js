// What every part of the game shares.
export const G={cash:3,food:[],bag:6,hunger:80,stam:1,place:'city',mode:'free',time:0,own:{},flags:{},acts:[],ticks:[],xp:{},furn:{},cars:[],best:{}};
export const {sin,cos,abs,min,max,hypot,PI,sqrt,floor,atan2,exp,round,random}=Math;
export const TAU=PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,damp=(a,b,k,dt)=>a+(b-a)*(1-exp(-k*dt)),ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},wrap=a=>{a=(a+PI)%TAU;return a<0?a+PI:a-PI},pick=a=>a[floor(random()*a.length)],rand=(a,b)=>a+(b-a)*random(),money=v=>'$'+(v%1?v.toFixed(2):v);
export const rng=s=>()=>(s=s*16807%2147483647)/2147483647;
const KEY='halden.croc.1',KEEP=['cash','food','bag','hunger','own','flags','xp','furn','cars','best','outfit','home','hour','day'];
export const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
export function save(){const o={};for(const k of KEEP)if(G[k]!==undefined)o[k]=G[k];store.set(KEY,JSON.stringify(o))}
export function load(){try{const o=JSON.parse(store.get(KEY)||'null');if(!o)return false;for(const k of KEEP)if(o[k]!==undefined)G[k]=o[k];return true}catch(e){return false}}
export function wipe(){try{localStorage.removeItem(KEY)}catch(e){}}
// is the straight line from a to b free of boxes? (heights count, so a low wall only hides low things)
export function sees(ax,ay,az,bx,by,bz){const C=G.city,dx=bx-ax,dy=by-ay,dz=bz-az,L=hypot(dx,dz),n=max(1,Math.ceil(L/5));let last=null;for(let i=0;i<=n;i++){const l=C.nearSolids(ax+dx*i/n,az+dz*i/n);if(l===last)continue;last=l;for(const s of l){let lo=0,hi=1;if(dx){let p=(s.minX-ax)/dx,q=(s.maxX-ax)/dx;if(p>q){const t=p;p=q;q=t}if(p>lo)lo=p;if(q<hi)hi=q}else if(ax<s.minX||ax>s.maxX)continue;if(lo>hi)continue;if(dz){let p=(s.minZ-az)/dz,q=(s.maxZ-az)/dz;if(p>q){const t=p;p=q;q=t}if(p>lo)lo=p;if(q<hi)hi=q}else if(az<s.minZ||az>s.maxZ)continue;if(lo>hi)continue;if(dy){let p=(s.minY-ay)/dy,q=(s.maxY-ay)/dy;if(p>q){const t=p;p=q;q=t}if(p>lo)lo=p;if(q<hi)hi=q}else if(ay<s.minY||ay>s.maxY)continue;if(lo<hi)return false}}return true}
// free ground for a round body
export function free(x,z,r=.5,h=1.6,at){const y=G.city.groundHeight(x,z,at);for(const b of G.city.nearSolids(x,z)){if(y+h<b.minY||y+.2>b.maxY)continue;if(hypot(x-clamp(x,b.minX,b.maxX),z-clamp(z,b.minZ,b.maxZ))<r)return false}return true}

// on a phone the hints speak about the stick and the buttons
export const TOUCH=matchMedia('(pointer:coarse)').matches;
const SAY=[['Drag to look around. W A S D to move.','Move with the stick, drag to look around.'],['tiptoe with C','use Tiptoe'],['Press F.','Press Eat.'],['Press Space, then','Press Stand, then'],['A and D to move','Stick to move'],[/W and S for speed, A and D to steer.*$/,'Stick up and down for speed, left and right to steer.'],['Press E next to it','Press Do it next to it'],['Drag or A D W S to aim. Hold Space or the mouse button to spray.','Hold your finger on the fire to spray, drag to aim.'],['A D to fly, hold Space to shoot','Stick to fly, hold Fire to shoot'],['W A S D to turn','Stick to turn'],['A D to move','Stick to move'],['Stand up with Space','Stand up'],[' H switches the siren.',''],['eat something with F','eat something']];
export const tt=s=>{if(TOUCH&&typeof s==='string')for(const[a,b]of SAY)s=s.replace(a,b);return s};
