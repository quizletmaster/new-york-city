// The four residents you can talk to. Close by they are the full models with their own walk and idle, further off a light double stands in.
import * as THREE from 'three';
import {bytes} from './bytes.js';
import {G,hypot,atan2,wrap,abs,PI,free,pick,money,save} from './ctx.js';
import {ui} from './ui.js';
import {loadCharacter} from './char.js';
import {PINS} from './map.js';
import {buy} from './cars.js';
const D='./data/people/',V=THREE.Vector3;
const SET=(n)=>[n+'.json',n+'_walk.json',n+'_idle.json',n+'.bin',...['cloth','clothn','skin','skinn','hair'].map(k=>`${n}_${k}.webp`)];
export const FRIENDS=[
  {id:'theo',name:'Theo',look:'suit',x:187.4,z:-214.7,yaw:0,c:'#f0a35c',t:'T',about:'Theo, apartments'},
  {id:'vince',name:'Vince',look:'blazer',x:126.6,z:57.4,yaw:-PI/2,c:'#ff9a7a',t:'V',about:'Vince, cars'},
  {id:'nadia',name:'Nadia',look:'office',x:127.4,z:-62.6,yaw:-PI/2,c:'#ff8fc0',t:'N',about:'Nadia, jobs'},
  {id:'jay',name:'Jay',look:'hoodie',x:262.4,z:-158.4,yaw:-2.2,c:'#8fe0ff',t:'J',about:'Jay, basketball'}];
export function setupFriends(){for(const f of FRIENDS){if(!free(f.x,f.z,.4))for(let k=0;k<60;k++){const a=k*2.4,r=.3+k*.06,x=f.x+Math.sin(a)*r,z=f.z+Math.cos(a)*r;if(free(x,z,.45)){f.x=x;f.z=z;break}}
    f.p=G.crowd.add(f.look,{x:f.x,z:f.z,yaw:f.yaw,sc:1});f.p.y=G.city.groundHeight(f.x,f.z);f.n=G.people.npc(f.p,'friend',{friend:1,st:'stand',home:{yaw:f.yaw},clip:'idle'});G.city.addSolid({minX:f.x-.22,maxX:f.x+.22,minZ:f.z-.22,maxZ:f.z+.22,minY:0,maxY:1.75,kind:'person'});
    PINS.push({x:f.x,z:f.z,c:f.c,t:f.t,name:f.about,when:()=>!!G.flags['met_'+f.id]})}
  G.friends=FRIENDS;G.landlord=FRIENDS[0];G.dealer=FRIENDS[1];const small=matchMedia('(pointer:coarse)').matches;
  G.ticks.push(dt=>{if(G.room)return;const P=G.pl;for(const f of FRIENDS){const d=f.d=hypot(P.x-f.x,P.z-f.z);if(d<42&&!f.load&&!small){f.load=1;full(f).catch(e=>{console.warn(f.id,e.message)})}
      const want=atan2(P.x-f.x,P.z-f.z),near=d<7;if(f.ch){const on=d<18;if(f.ch.group.visible!==on){f.ch.group.visible=on;f.p.hide=on}if(on){const off=wrap(want-f.yaw);f.ch.wantYaw=near?wrap(f.yaw+Math.max(-1.1,Math.min(1.1,off))):f.yaw;f.ch.look=near?f.eye.set(P.x+Math.sin(P.dir)*.5*(1-P.croc.up),P.y+.45+.95*P.croc.up,P.z+Math.cos(P.dir)*.5*(1-P.croc.up)):null;f.ch.update(dt)}}else{f.n.wantHead=near?Math.max(-1.1,Math.min(1.1,wrap(want-f.yaw))):0;f.p.head+=(f.n.wantHead-f.p.head)*Math.min(1,dt*5)}
      if(d<9&&!f.hey){f.hey=1;ui.say(f.n,(Math.random()<.7&&G.wx&&G.wx.chat(f.id))||pick(HEY[f.id]),3)}if(d>30)f.hey=0}});
  G.acts.push({pri:5,find:()=>{const p=G.pl;if(p.st!=='free'||G.job)return null;for(const f of FRIENDS)if(hypot(p.x-f.x,p.z-f.z)<2.5)return{t:'Talk to '+f.name,f:()=>talk(f)};return null}})}
async function full(f){const data={};await Promise.all(SET(f.look).map(async n=>{if(/bin$/.test(n)){data[n]=new Uint8Array(await bytes(D+n));return}const r=await fetch(D+n);if(!r.ok)throw new Error(n);data[n]=/json$/.test(n)?await r.json():await r.arrayBuffer()}));
  const ch=await loadCharacter(f.look,data,G.renderer.capabilities.getMaxAnisotropy());const M=new Set;ch.group.traverse(m=>{if(m.material)M.add(m.material)});for(const m of M)G.lit(m);ch.place(f.x,f.z,f.yaw);ch.group.visible=false;f.eye=new V;G.scene.add(ch.group);for(let i=0;i<6;i++)ch.update(.03);try{await G.renderer.compileAsync(ch.group,G.cam,G.scene)}catch(e){}f.ch=ch}
const HEY={theo:['Lovely street, isn’t it?','Second floor is still empty, you know.'],vince:['Psst. You drive?','Lowest prices on Bexley, my friend.'],nadia:['You look like someone who needs a job.','We are hiring. We are always hiring.'],jay:['Yo! Big fella! You got a shot?','Nice tail. Can you shoot?']};
const meet=f=>{const k='met_'+f.id,first=!G.flags[k];G.flags[k]=1;return first};
async function talk(f){const first=meet(f);G.people.calm();
  if(f.id==='nadia'){const lv=j=>G.level(j),t=first?'I find work for anybody with a uniform and a pulse. I don’t ask about the teeth. Three places are hiring: a hot dog cart, a cab company and Engine Company 46.':'Uniforms come from that pigeon off Market Street. The better you get, the better they pay.';
    const i=await ui.talk('Nadia, job agency',t,[['Hot dog cart',null],['Taxi',null],['Fire house',null],['Bye',null]]);const J=['vendor','taxi','fire'][i];if(!J)return;const T={vendor:'The cart called Half Court Hot Dogs by the park, on Linden Av. Build each hot dog the way the customer wants it, quickly.',taxi:'The cab waits at the curb just south of the falls. Pick people up, bring them where they want to go, don’t hit things.',fire:'The engine stands outside the fire house on Linden Av. Drive to the smoke, spray it wet. Mostly it’s toast.'}[J];
    G.flags.jobs=1;G.flags.pigeon=G.flags.pigeon||1;await ui.talk('Nadia, job agency',`${T} ${G.own[J]?`You are level ${lv(J)}.`:`You need the uniform first: ${money({vendor:25,taxi:70,fire:160}[J])} at the pigeon.`}`,[['Thanks']]);ui.toast('Marked on your map.',true);save()}
  else if(f.id==='vince'){G.flags.dealer=1;if(!G.lot.length){await ui.talk('Vince, cars','You bought them all. I am a rich man. Go away, I’m crying.');return}await ui.talk('Vince, cars',first?'Five cars, five prices, zero questions. My cousin once sold a van to a horse.':'Still here, still cheap. Pick one.',[['Show me the cars',()=>lot()],['Not today']])}
  else if(f.id==='theo'){if(G.own.flat){await ui.talk('Theo, landlord',pick(['The neighbours love you. They think you are Dutch.','No complaints so far. One question: who keeps filling the bath?']),[['Good to hear']]);return}
    await ui.talk('Theo, landlord',`${first?'Welcome to Stone Row. ':''}One bright apartment, second floor, city view. ${money(300)} and it is yours. Pets are not allowed, but you seem to be a tenant.`,[[`Rent it for ${money(300)}`,()=>{G.cash-=300;G.own.flat=1;G.snd.cash();ui.toast('You have an apartment! The door is right up the stairs.',true);G.bus.emit('flat');save()},G.cash<300],['Not yet']])}
  else if(f.id==='jay'){G.flags.hoops=1;await ui.talk('Jay',first?'One minute on the clock, as many as you can. Score twelve and I’ll buy you lunch. Score twenty and I’ll never speak of it.':`Your best is ${G.best.hoops||0}. ${G.best.hoops>=20?'Unreal. You don’t even have thumbs.':'Go again?'}`,[['Shoot hoops',()=>G.play('hoops')],['Later']])}}
export function lot(){ui.panel('Vince’s cars',()=>`You have ${money(Math.floor(G.cash))}`,b=>ui.grid(b,G.lot.map(c=>({img:G.carPic(c.sale),name:c.S.n+(c.sale.fast?', the fast one':''),text:c.sale.t,btn:[[money(c.sale.p),()=>{ui.shut();buy(c)},G.cash<c.sale.p]]}))))}
