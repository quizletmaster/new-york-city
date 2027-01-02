// A gentle push in the right direction for the first hour. After that you do what you like.
import {G,hypot} from './ctx.js';
import {ui} from './ui.js';
import {PIGEON} from './world.js';
import {PINS} from './map.js';
const near=(x,z,r=6)=>hypot(G.pl.x-x,G.pl.z-z)<r;
export class Goals{
  constructor(){this.pin={x:0,z:0,c:'#ffc52e',t:'!',name:'What to do next',goal:1,when:()=>this.on&&!!this.on.at&&!G.job};PINS.push(this.pin);
    const jobs=()=>(G.xp.vendor||0)+(G.xp.taxi||0)+(G.xp.fire||0)>0;
    this.L=[
      {id:'out',t:'Leave the waterfall',s:'Follow the walkway through the water. Your stomach is growling.',done:()=>hypot(G.pl.x-115,G.pl.z+109)>24},
      {id:'grab',t:'Steal something to eat',s:'Yellow fans show where people look. Stay low, tiptoe with C, take food when the seller looks away.',at:()=>{let b=null,d=1e9;for(const s of G.world.src)if(!s.bin&&s.n>0&&!s.off){const q=hypot(s.x-G.pl.x,s.z-G.pl.z);if(q<d){d=q;b=s}}return b},ev:'took'},
      {id:'eat',t:'Eat it',s:'Press F. Or keep it to sell.',ev:'ate',ev2:'sold',skip:()=>G.flags.pigeon},
      {id:'pigeon',t:'Find the pigeon who buys food',s:'She has a stand in the courtyard south of Market Street.',at:()=>PIGEON,ev:'pigeon'},
      {id:'coat',t:'Save up $12 for the trench coat',s:'Sell food to the pigeon. In a coat you can walk right past people.',at:()=>PIGEON,done:()=>G.own.coat},
      {id:'stand',t:'Stand up in your coat',s:'Press Space, then walk up to somebody. Do not run. Do not eat from bins.',done:()=>G.pl.disguise()>0&&G.people.all.some(n=>n.d<4&&n.see)},
      {id:'uni',t:'Buy a hot dog uniform',s:'$25 at the pigeon. A job pays better than stealing.',at:()=>PIGEON,done:()=>G.own.vendor||G.own.taxi||G.own.fire},
      {id:'job',t:'Work your first shift',s:'The cart at Linden Courts, wearing the uniform.',at:()=>G.jobAt&&G.jobAt('vendor'),done:jobs},
      {id:'home',t:'Make the den cosy',s:'Buy something for it at home, behind the waterfall.',at:()=>G.world.door,done:()=>Object.keys(G.furn).length>0},
      {id:'car',t:'Buy a car',s:'Vince sells them on Bexley Av.',at:()=>G.dealer,done:()=>G.cars.length>0},
      {id:'flat',t:'Rent an apartment on Stone Row',s:'Theo has the keys.',at:()=>G.landlord,done:()=>G.own.flat},
      {id:'moon',t:'Catch a moonfish',s:'It bites only after dark, in the Maple Green pond. The pigeon sells rods.',at:()=>G.city.waters[0],done:()=>G.flags.moon},
      {id:'snow',t:'Build a snow crocodile',s:'When snow covers Maple Green. Dress warmly, cold makes you slow.',at:()=>G.wx.sc&&G.wx.sc.at,done:()=>G.flags.snowcroc},
      {id:'bridge',t:'Cross Halden Bridge',s:'The walkway starts where Linden Av meets the bay. Go after dark, when the cables are lit.',at:()=>{const b=G.city.bay,p=b.brP(b.brS(G.pl.x,G.pl.z)>300?b.bridge.len-30:60,0);return{x:p[0],z:p[1]}},done:()=>G.pl.st==='free'&&G.city.bay.brS(G.pl.x,G.pl.z)>860}];this.on=null}
  begin(had){this.next();if(!had)ui.toast('Drag to look around. W A S D to move.')}
  next(){const d=G.flags.goals||(G.flags.goals={});this.on=this.L.find(q=>!d[q.id]&&!(q.skip&&q.skip()))||null;if(this.on){ui.goal(this.on.t,this.on.s);for(const e of['ev','ev2'])if(this.on[e]&&!this.on['h'+e]){const q=this.on;q['h'+e]=1;G.bus.on(q[e],()=>{if(this.on===q)this.finish()})}}else ui.goal('')}
  finish(){const q=this.on;if(!q)return;G.flags.goals[q.id]=1;G.snd&&G.snd.good();ui.toast('Done: '+q.t,true);this.next();if(!this.on)ui.toast('The city is yours now. Do what you like.',true);G.save()}
  update(dt){if(!G.started||!this.on||G.paused)return;const a=this.on.at&&this.on.at();if(a){this.pin.x=a.x;this.pin.z=a.z}else if(this.on.at){this.pin.x=1e6}if(G.jobGoal)return;if(this.on.done&&this.on.done())this.finish()}
}
