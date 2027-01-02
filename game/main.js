// Croc About Town: puts the city, the crocodile, the people and the jobs together and runs the clock.
import * as THREE from 'three';
import {createCity,createSound} from '../city.js';
import {G,store,save,load,wipe,sin,cos,abs,min,max,hypot,PI,clamp,atan2,random,pick,money,free,TOUCH} from './ctx.js';
import {ui} from './ui.js';
import {loadCroc} from './croc.js';
import {cityLit,INSIDE} from './light.js';
import {Crowd} from './crowd.js';
import {People} from './people.js';
import {Player,MOVE} from './player.js';
import {Wardrobe,OUTFITS} from './outfit.js';
import {World,PIGEON,wareIcon} from './world.js';
import {FOOD,foodIcon} from './food.js';
import {picture} from './kit.js';
import {Goals} from './goals.js';
import {GameSound} from './sound.js';
import * as MAPUI from './map.js';
import {Shade} from './shade.js';
import {setup as setupMore} from './more.js';
import {Clock} from './clock.js';
import {Weather} from './weather.js';
const $=ui.$,qs=new URLSearchParams(location.search);
G.bus={l:{},on(e,f){(this.l[e]||(this.l[e]=[])).push(f)},emit(e,a){for(const f of this.l[e]||[])f(a)}};
const renderer=G.renderer=new THREE.WebGLRenderer({canvas:$('#c'),antialias:true,powerPreference:'high-performance'});renderer.toneMapping=THREE.NeutralToneMapping;renderer.toneMappingExposure=1;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.info.autoReset=false;
const scene=G.scene=new THREE.Scene,cam=G.cam=new THREE.PerspectiveCamera(55,1,.08,1500);G.THREE=THREE;G.save=save;
const TIER={low:1.25,high:2},STEP=[1,.85,.72,.6];let tier=qs.get('quality')||store.get('wr.q')||'low',st=0,slow=0;if(!TIER[tier])tier='low';G.hi=tier==='high';
function size(){const w=innerWidth,h=innerHeight;renderer.setPixelRatio(max(.6,min(devicePixelRatio||1,TIER[tier])*STEP[st]));renderer.setSize(w,h,false);cam.aspect=w/h;G.fov=w<h?70:55;cam.fov=G.fov;cam.updateProjectionMatrix()}
G.setTier=t=>{tier=t;st=0;slow=0;G.hi=t==='high';if(G.croc)G.croc.detail(G.hi);store.set('wr.q',t);size();G.city.setQuality(t)};addEventListener('resize',size);
// ---------------------------------------------------------------- keys, mouse, touch
const keys=G.keys=new Set,stick=[0,0];let held=0,heldA=null,ptr=null;
G.press=k=>{if(!G.pl||G.paused)return;if(G.mini){G.mini.key&&G.mini.key(k);return}const P=G.pl;if(k==='KeyM'){MAPUI.big();return}if(k==='KeyB'){bag();return}if(k==='KeyP'||k==='Escape'){menu();return}if(k==='KeyN'){G.snd.toggle();ui.toast(G.snd.on?'Sound on':'Sound off');return}
  if(G.drive){G.drive.key(k);return}if(G.job&&G.job.key&&G.job.key(k))return;if(G.mode!=='free')return;if(k==='KeyC'&&!P.up){P.tip=!P.tip;$('#tb [data-k=KeyC]').classList.toggle('on',P.tip)}if(k==='Space')P.stand(!P.up);if(k==='KeyF')eat();if(cur&&cur.key===k&&!cur.hold)cur.f()};
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;const k=e.code;if((MOVE[k]||k==='Space'||k==='Tab')&&!ui.open)e.preventDefault();if(e.repeat)return;if(!$('#map').hidden){if(k==='KeyM'||k==='Escape')MAPUI.big(false);return}if(ui.open){if(ui.keys&&ui.keys(k))e.preventDefault();return}keys.add(k);G.press(k);if(MOVE[k])hint()});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
const cv=renderer.domElement;cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);ptr=[e.pointerId,e.clientX,e.clientY];G.point&&G.point('down',e)});cv.addEventListener('pointermove',e=>{if(G.point&&G.point('move',e))return;if(!ptr||ptr[0]!==e.pointerId||!G.pl)return;const k=cam.fov/innerHeight*PI/180*1.4,P=G.pl;P.yaw-=(e.clientX-ptr[1])*k;P.pitch=clamp(P.pitch-(e.clientY-ptr[2])*k,-1.25,.62);P.freeLook=2.2;ptr[1]=e.clientX;ptr[2]=e.clientY});for(const n of['pointerup','pointercancel'])cv.addEventListener(n,e=>{ptr=null;G.point&&G.point('up',e)});
cv.addEventListener('wheel',e=>{if(G.pl)G.pl.zoom=clamp(G.pl.zoom*exp1(e.deltaY*.0012),.45,2.1);e.preventDefault()},{passive:false});const exp1=Math.exp;
const pad=$('#pad'),knob=$('#pad i'),padMove=e=>{const r=pad.getBoundingClientRect();let x=(e.clientX-r.left-r.width/2)/44,y=(e.clientY-r.top-r.height/2)/44;const l=max(1,hypot(x,y));x/=l;y/=l;stick[0]=x;stick[1]=-y;knob.style.transform=`translate(${x*38}px,${y*38}px)`};pad.addEventListener('pointerdown',e=>{pad.setPointerCapture(e.pointerId);padMove(e)});pad.addEventListener('pointermove',e=>{if(e.buttons)padMove(e)});for(const n of['pointerup','pointercancel'])pad.addEventListener(n,()=>{stick[0]=stick[1]=0;knob.style.transform=''});
for(const b of document.querySelectorAll('#tb button')){const k=b.dataset.k;b.addEventListener('pointerdown',e=>{e.preventDefault();if(ui.open)return;if(b.dataset.t){const on=!keys.has(k);on?keys.add(k):keys.delete(k);b.classList.toggle('on',on);return}keys.add(k);if(k==='KeyE'&&cur&&cur.key)cur.f();else G.press(k)});for(const n of['pointerup','pointercancel','pointerleave'])b.addEventListener(n,()=>{if(!b.dataset.t)keys.delete(k)})}
$('#mbag').onclick=()=>bag();$('#mmap').onclick=()=>MAPUI.big();$('#mopt').onclick=()=>menu();$('#mini').onclick=()=>MAPUI.big();$('#act').onclick=()=>{if(cur){cur.f()}};
let hinted=false;const hint=()=>{if(!hinted){hinted=true;setTimeout(()=>$('#keys').classList.add('dim'),14000)}};
export const input=G.input=()=>{let x=stick[0],z=stick[1];for(const k of keys)if(MOVE[k]){x+=MOVE[k][0];z+=MOVE[k][1]}const l=hypot(x,z);if(l>1){x/=l;z/=l}return{x,z,run:keys.has('ShiftLeft')||keys.has('ShiftRight')}};
// ---------------------------------------------------------------- bag, clothes, menu
function eat(id){const P=G.pl;if(P.eat)return;if(!G.food.length){ui.toast('Nothing to eat in your bag.');return}if(G.hunger>97&&!id){ui.toast('You are full.');return}const f=id||[...G.food].sort((a,b)=>abs(100-G.hunger-FOOD[a].fill)-abs(100-G.hunger-FOOD[b].fill)).find(f=>FOOD[f].fill>0);if(!f)return;G.food.splice(G.food.indexOf(f),1);P.chomp(f);G.hunger=min(100,G.hunger+FOOD[f].fill);G.snd&&G.snd.chomp();G.bus.emit('ate',f);save()}G.eat=eat;
export function bag(){const R=renderer;ui.panel('Your bag',()=>`${G.food.length} of ${G.bag} places used, ${money(G.cash)}`,(b,draw)=>{ui.head(b,'Food');if(!G.food.length)ui.head(b,'','Empty. Your stomach noticed.');else{const c={};G.food.forEach(f=>c[f]=(c[f]||0)+1);ui.grid(b,Object.keys(c).map(id=>({img:foodIcon(R,id),name:`${c[id]} × ${FOOD[id].n}`,text:`Fills you up ${FOOD[id].fill}%, sells for ${money(FOOD[id].sell)}`,btn:[['Eat',()=>{ui.shut();eat(id)},!FOOD[id].fill||G.mode!=='free']]})))}
    ui.head(b,'Clothes');const own=Object.keys(OUTFITS).filter(o=>o==='none'||G.own[o]);ui.grid(b,own.map(o=>({img:o==='none'?null:wareIcon(o),name:o==='none'?'Just scales':OUTFITS[o].name,text:o==='none'?'Fast, quiet, and very much a crocodile.':'Stand up with Space while you wear it.',on:G.pl.outfit===o,btn:[[G.pl.outfit===o?'Wearing it':'Put on',()=>{G.pl.wear(o);if(o==='none')G.pl.stand(false);save();ui.shut()},G.pl.outfit===o||G.pl.st!=='free'||G.busy]]})));if(own.length<2)ui.head(b,'','A pigeon in a courtyard off Market Street sells coats.')})}
function menu(){ui.panel('Menu','The game saves by itself in this browser.',(b,draw)=>{const row=(t,B)=>{ui.head(b,t);const d=document.createElement('div');d.className='row';for(const[n,f,on]of B){const q=document.createElement('button');q.className='btn'+(on?'':' alt');q.textContent=n;q.onclick=()=>{f();if(!$('#panel').hidden)draw()};d.append(q)}b.append(d)};
    row('Picture',[['Smooth',()=>G.setTier('low'),tier==='low'],['Sharp',()=>G.setTier('high'),tier==='high'],['Speed readout',()=>$('#fps').hidden=!$('#fps').hidden,!$('#fps').hidden]]);row('Sound',[['On',()=>G.snd.toggle(true),G.snd.on],['Off',()=>G.snd.toggle(false),!G.snd.on]]);
    row('Weather',[['Changes by itself','auto'],['Clear','clear'],['Rain','rain'],['Snow','snow']].map(([n,k])=>[n,()=>G.wx.choose(k),G.wx.mode===k]));
    row('Stuck?',[['Go back to the den door',()=>{ui.shut();G.endBusy&&G.endBusy();G.leaveRoom&&G.leaveRoom(true);home()}],['Start a new game',()=>{ui.shut();ui.talk('New game','This wipes your money, clothes, cars and furniture. Sure?',[['Keep playing'],['Wipe and start over',()=>{wipe();G.nosave=1;location.reload()}]])}]]);
    if(!TOUCH){ui.head(b,'Keys');const p=document.createElement('p');p.className='note';p.innerHTML='<kbd>W A S D</kbd> move &nbsp; <kbd>Shift</kbd> run &nbsp; <kbd>C</kbd> tiptoe &nbsp; <kbd>Space</kbd> stand up or lie down &nbsp; <kbd>E</kbd> do things (hold for some) &nbsp; <kbd>H</kbd> hide &nbsp; <kbd>F</kbd> eat &nbsp; <kbd>B</kbd> bag &nbsp; <kbd>M</kbd> map &nbsp; <kbd>N</kbd> sound';p.style.lineHeight=2.2;b.append(p)}
    ui.head(b,'Thanks');const q=document.createElement('p');q.className='note';q.textContent='People: bodies, base clothing and hair from MakeHuman and community assets, CC0. Walks adapted from the CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu; created with funding from NSF EIA-0196217). The city and the crocodile were made in code.';b.append(q)})}
// ---------------------------------------------------------------- being caught, going home
function home(){const d=G.world.door;G.pl.put(d.x,d.z,d.dir);G.city.update(.016,cam,G.pl)}G.home2=home;
G.caught=n=>{if(G.busyCatch)return;G.busyCatch=1;const P=G.pl,lost=G.food.length;P.lock=true;P.sleep=true;P.stand(false);P.gone=true;G.snd&&G.snd.net();const net=G.netOver(P);ui.say(n,pick(['Got you, handsome!','Easy. We are taking you home.']),2);setTimeout(()=>ui.fade('Caught!',lost?`Animal control drives you back to the river and keeps your ${lost===1?'snack':lost+' snacks'}. Nobody is hurt. Your pride will heal.`:'Animal control drives you back to the river. Nobody is hurt. Your pride will heal.',()=>{G.food=[];G.people.calm();net.parent.remove(net);P.sleep=P.lock=P.gone=false;G.busyCatch=0;G.enter?G.enter('den',true):home();save();G.bus.emit('caught')},2600),900)};
G.netOver=P=>{const g=new THREE.SphereGeometry(1,28,14,0,PI*2,0,PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),a=atan2(p.getX(i),p.getZ(i)),k=1+.06*sin(a*9)*(1-y);p.setXYZ(i,p.getX(i)*k,Math.pow(max(y,0),.8),p.getZ(i)*k)}g.computeVertexNormals();const t=picture(64,64,(c,w)=>{c.clearRect(0,0,w,w);c.strokeStyle='#fff';c.lineWidth=7;c.beginPath();c.moveTo(0,0);c.lineTo(w,w);c.moveTo(w,0);c.lineTo(0,w);c.stroke()},{wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping});t.repeat.set(34,12);const m=new THREE.Mesh(g,G.lit(new THREE.MeshStandardMaterial({map:t,color:'#e8dcb8',alphaTest:.35,side:THREE.DoubleSide,roughness:1})));m.castShadow=true;m.scale.set(.62,.62,1.75);m.position.set(P.x,P.y+.01,P.z);m.rotation.y=P.dir;G.scene.add(m);return m};
// ---------------------------------------------------------------- the clock
let last=0,cur=null,fa=0,fn=0,warm=0,mk=0,sv=0;
function actions(dt){if(G.mode!=='free'||G.paused||ui.open||G.pl.lock||G.mini){cur=null;ui.act('');ui.hold(0);held=0;return}let b=null,h=null;for(const a of G.room?G.room.acts:G.acts){const r=a.find();if(!r)continue;r.pri=a.pri;if(r.key){if(!h||r.pri>h.pri)h=r}else if(!b||r.pri>b.pri)b=r}const n=b||h;cur=n;G.alt=b&&h?h:null;if(!n){ui.act('');ui.hold(0);held=0;return}ui.act(n.t,n.s||(G.alt?`H: ${G.alt.t.toLowerCase()}`:n.hold?'hold':''),n.k||'E');
  if(G.alt&&keys.has('KeyH')){keys.delete('KeyH');G.alt.f();return}if(n.key)return;if(keys.has('KeyE')){if(n.hold){held+=dt/n.hold;ui.hold(min(held,1));G.pl.giveAway(.3);if(held>=1){held=0;keys.delete('KeyE');ui.hold(0);n.f()}}else{keys.delete('KeyE');n.f()}}else{held=0;ui.hold(0)}}
let tm='';const tbs=()=>{const m=G.mode+(G.pl.up?1:0);if(m===tm)return;tm=m;const q=k=>$(`#tb [data-k=${k}]`),d=G.mode==='drive';document.body.dataset.m=G.mode;q('Space').textContent=d?'Brake':G.pl.up?'Lie down':'Stand';q('KeyE').textContent=d?'Get out':'Do it'};
export function step(dt){G.time+=dt;const P=G.pl;if(TOUCH)tbs();if(!G.paused){if(G.mini){G.mini.update(dt);if(G.mini&&G.mini.own){ui.hud();return}}
    if(G.mode==='drive')G.drive.update(dt,input());else P.update(dt,ui.open||G.mode!=='free'?{x:0,z:0}:input());
    if(!G.room){G.people.update(dt);G.world.update(dt)}else G.room.update&&G.room.update(dt);
    if(!ui.open)G.hunger=max(0,G.hunger-dt*(P.sp>3?.13:.07));for(const f of G.ticks)f(dt);G.goals.update(dt);actions(dt)}
  if(G.camera)G.camera(dt,cam);else P.camera(dt,cam,true);{const n=!G.room&&cam.position.z>112?.14:.08;if(cam.near!==n){cam.near=n;cam.updateProjectionMatrix()}}
  G.shade.update();if(!G.room){G.crowd.update(dt,cam,G.hi);G.people.carryGear();G.wx.umb.carry();G.clock.lights.update(cam);G.city.update(dt,cam,P)}G.snd.update(dt,P,P.up?P.sp:P.sp);ui.bubbles(dt,cam);ui.hud();if((mk+=dt)>.08){mk=0;if(!G.room)MAPUI.mini()}if((sv+=dt)>12){sv=0;if(!G.nosave)save()}}
export function draw(){renderer.info.reset();renderer.render(G.room?G.room.scene:scene,cam)}
function frame(now){requestAnimationFrame(frame);const dt=last?(now-last)/1000:0;last=now;if(dt<=0||dt>1.5)return;step(min(dt,.05));draw();fa+=dt;fn++;warm+=dt;if(fa>1){const f=fn/fa,i=renderer.info.render;if(!$('#fps').hidden)$('#fps').textContent=`${f.toFixed(0)} fps\n${i.calls} draw calls\n${(i.triangles/1000|0)}k triangles`;if(warm>6&&!document.hidden){slow=f<38?slow+1:0;if(slow>2){slow=0;if(st<3){st++;size()}else if(tier==='high')G.setTier('low')}}fa=fn=0}}
(async()=>{size();const small=matchMedia('(pointer:coarse)').matches&&min(screen.width,screen.height)<900;createCity.smallArt=small;createCity.moreCars=['engine','taxi','sedan','hatch','suv','van'];const res=qs.get('res')||(small?'1k':tier==='high'?'4k':'2k'),D='./data/';
  const bar=(p,t)=>{$('#bar i').style.width=p*100+'%';if(t)$('#msg').textContent=t};
  G.lit=(m,o)=>cityLit(m,G.city,o);const early={};for(const f of['croc.bin',`croc_col${res}.webp`,`croc_nor${res}.webp`,`croc_orm${res}.webp`,'crowd_suit.bin','crowd_blazer.bin','crowd_hoodie.bin','crowd_office.bin'])fetch(D+(/bin$/.test(f)?f+'.txt':f)).catch(()=>{});
  const city=G.city=await createCity(scene,renderer,tier,(p,l)=>bar(p*.8,l==='Ready'?'Waking the crocodile':l));cam.near=.08;cam.far=city.recommended.far;city.liveShadows='always';
  G.dayEnv=scene.environment;const croc=G.croc=await loadCroc(D,res,G.lit,min(renderer.capabilities.getMaxAnisotropy(),8));croc.detail(G.hi);scene.add(croc.group);bar(.86,'Calling the neighbours');
  const ward=await new Wardrobe(croc,G.lit).load(D);const crowd=G.crowd=new Crowd(scene,city,(m,c)=>cityLit(m,c));await Promise.all(['suit','blazer','office','hoodie'].map(n=>crowd.load(D,n,n,small?.5:1)));await Promise.all(['officer','vendor'].map(n=>crowd.load(D,n,'hoodie',small?.5:1)));bar(.93,'Hiding the snacks');
  const had=load();G.had=had;G.clock=new Clock;G.clock.sync(true);G.wx=new Weather;G.pl=new Player(croc,ward);G.people=new People(crowd);G.world=new World;G.snd=new GameSound(createSound(city));if(store.get('wr.snd')==='off')G.snd.toggle(false);MAPUI.make();G.goals=new Goals;await setupMore();G.shade=new Shade(croc);bar(1,'Ready');
  home();if(G.outfit&&G.own[G.outfit])G.pl.wear(G.outfit);G.pl.stand(false);for(let i=0;i<60&&G.people.walk.length<G.people.want;i++)G.people.spawn();
  // a new version reloads the page: keep the place you were standing (the rest is in the saved game)
  const hot=window.claude?.hot;if(hot){hot.snapshot(()=>{save();return G.room||G.mode!=='free'?{}:{x:G.pl.x,z:G.pl.z,d:G.pl.dir}});const d=await Promise.race([new Promise(r=>hot.ready?hot.ready(r):r(hot.data)),new Promise(r=>setTimeout(r,1500))]);if(d&&Number.isFinite(d.x)&&free(d.x,d.z,.4)){G.pl.put(d.x,d.z,d.d);city.update(.016,cam,G.pl)}}
  G.step=step;G.draw=draw;G.input=input;G.MAPUI=MAPUI;G.ui=ui;G.bagPanel=bag;window.G=G;step(.016);draw();
  const start=()=>{$('#load').classList.add('gone');ui.show(true);if(!matchMedia('(pointer:coarse)').matches)$('#keys').hidden=false;G.snd.wake();try{cv.focus({preventScroll:true})}catch(e){}G.started=true;G.goals.begin(had)};
  $('#load').innerHTML=`<h1>Croc About Town</h1><p class="big">${had?'Welcome back. The den is as you left it.':'You are a crocodile. You live behind a waterfall in the middle of the city. You are hungry, broke, and very easy to notice, at least by day.'}</p><button class="btn" id="go">${had?'Carry on':'Climb out of the drain'}</button>`;$('#go').onclick=start;$('#go').focus();window.start=start;
  addEventListener('pagehide',()=>{if(!G.nosave)save()});const wk=()=>G.snd.wake();addEventListener('pointerdown',wk);addEventListener('keydown',wk);
  if(!qs.get('manual'))requestAnimationFrame(frame);window.ready=true})().catch(e=>{console.error(e);$('#msg')&&($('#msg').textContent='Could not start: '+e.message)});
