// Sounds of the game itself, made in code, next to the sounds of the city.
import {G,random,rand,max,min,hypot} from './ctx.js';
export class GameSound{
  constructor(city){this.city=city;this.A=null;this.loops={}}
  get on(){return this.city.on}
  wake(){this.city.wake();if(!this.on)return;if(!this.A)try{const A=this.A=new(window.AudioContext||window.webkitAudioContext);this.M=A.createGain();this.M.gain.value=.5;this.M.connect(A.destination);const n=A.sampleRate*2,b=this.nz=A.createBuffer(1,n,A.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=random()*2-1}catch(e){return}if(this.A.state==='suspended')this.A.resume()}
  toggle(v){this.city.toggle(v);if(this.M)this.M.gain.setTargetAtTime(this.on?.5:0,this.A.currentTime,.1);try{localStorage.setItem('wr.snd',this.on?'on':'off')}catch(e){}if(this.on)this.wake()}
  get ok(){return this.A&&this.on&&this.A.state==='running'}
  tone(f,v,d,o={}){if(!this.ok)return;const A=this.A,t=A.currentTime+(o.at||0),s=A.createOscillator(),g=A.createGain();s.type=o.type||'triangle';s.frequency.setValueAtTime(f,t);if(o.to)s.frequency.exponentialRampToValueAtTime(o.to,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+(o.a||.008));g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(g);g.connect(this.M);s.start(t);s.stop(t+d+.05)}
  hiss(f,q,v,d,o={}){if(!this.ok)return;const A=this.A,t=A.currentTime+(o.at||0),s=A.createBufferSource(),b=A.createBiquadFilter(),g=A.createGain();s.buffer=this.nz;b.type=o.type||'bandpass';b.frequency.setValueAtTime(f,t);if(o.to)b.frequency.exponentialRampToValueAtTime(o.to,t+d);b.Q.value=q;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+(o.a||.004));g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(b);b.connect(g);g.connect(this.M);s.start(t,random());s.stop(t+d+.05)}
  cash(){this.tone(1320,.10,.12,{type:'square'});this.tone(1760,.10,.5,{at:.07});this.hiss(5200,1,.10,.12)}
  coin(){this.tone(1568,.10,.09);this.tone(2093,.10,.28,{at:.06})}
  grab(){this.hiss(1800,.8,.22,.12);this.tone(300,.12,.1,{to:520})}
  rustle(){for(let i=0;i<7;i++)this.hiss(rand(2600,5200),.7,.10,.09,{at:i*.05+random()*.03})}
  chomp(){this.hiss(900,.8,.4,.07,{at:.44});this.tone(150,.35,.09,{at:.44,to:70});for(let i=0;i<4;i++)this.hiss(700+random()*600,1,.14,.06,{at:.75+i*.21})}
  gasp(){const f=rand(420,700);this.tone(f,.10,.22,{type:'sawtooth',to:f*1.7,a:.02});this.tone(f*1.7,.09,.35,{type:'sawtooth',to:f*1.1,at:.2,a:.02})}
  whistle(){for(let i=0;i<2;i++){this.tone(2300,.10,.28,{type:'square',at:i*.34,to:2450});this.tone(2380,.06,.28,{at:i*.34})}}
  net(){this.hiss(700,.8,.35,.3,{to:2600});this.tone(120,.4,.2,{to:60,at:.25})}
  splash(v=0){this.hiss(900,.5,.5+.3*v,.5+.5*v,{to:300});this.hiss(3000,.6,.16+.12*v,.7+.5*v,{at:.05});if(v>.5)this.tone(95,.5*v,.3,{to:38})}
  good(){[523,659,784,1047].forEach((f,i)=>this.tone(f,.13,.35,{at:i*.09}))}
  bad(){[330,277,220].forEach((f,i)=>this.tone(f,.13,.3,{at:i*.14,type:'square'}))}
  tick(){this.tone(900,.07,.05,{type:'square'})}
  bump(v=1){this.hiss(180,.8,.7*v,.2);this.tone(90,.5*v,.16,{to:45})}
  bounce(v=.5){this.tone(170,.5*v,.12,{to:85,type:'sine'});this.hiss(500,1,.10*v,.05)}
  swish(){this.hiss(3800,.6,.22,.26,{to:1800})}
  pins(n){for(let i=0;i<Math.min(12,n*2+2);i++){this.tone(rand(700,1300),.10,.07,{at:random()*.4,type:'square'});this.hiss(rand(1200,2400),1.6,.22,.06,{at:random()*.4})}}
  horn(){for(const f of[392,494])this.tone(f,.13,.4,{type:'sawtooth'})}
  // sounds that go on: an engine, a siren, water from a hose, fire
  loop(n,on,o={}){if(!this.ok)return;let L=this.loops[n];if(!on){if(L){L.g.gain.setTargetAtTime(0,this.A.currentTime,.08)}return}const A=this.A;if(!L){const g=A.createGain();g.gain.value=0;g.connect(this.M);L={g};if(n==='engine'){const a=A.createOscillator(),b=A.createOscillator(),f=A.createBiquadFilter();a.type='sawtooth';b.type='square';f.type='lowpass';f.frequency.value=320;a.connect(f);b.connect(f);f.connect(g);a.start();b.start();L.a=a;L.b=b;L.f=f}else if(n==='siren'){const a=A.createOscillator(),f=A.createBiquadFilter();a.type='square';f.type='lowpass';f.frequency.value=1500;a.connect(f);f.connect(g);a.start();L.a=a}else{const s=A.createBufferSource(),f=A.createBiquadFilter();s.buffer=this.nz;s.loop=true;f.type='bandpass';f.Q.value=.6;f.frequency.value=n==='hose'?2600:n==='roll'?170:n==='rain'?1250:500;s.connect(f);f.connect(g);s.start();L.f=f}this.loops[n]=L}const t=A.currentTime;L.g.gain.setTargetAtTime(o.v??.1,t,.08);if(n==='engine'){L.a.frequency.setTargetAtTime(38+o.r*70,t,.06);L.b.frequency.setTargetAtTime(19+o.r*35,t,.06);L.f.frequency.setTargetAtTime(260+o.r*700,t,.06)}if(n==='siren')L.a.frequency.setTargetAtTime(620+Math.sin(G.time*2.6)*260,t,.05)}
  update(dt,me,walk){if(!G.room)this.city.update(dt,{x:me.x,y:me.y,z:me.z,yaw:me.yaw},G.mode==='drive'||me.st!=='free'||me.tip?0:walk);if(this.A)this.loop('rain',!!G.room&&G.wx.rain>.05,{v:.055*G.wx.rain});if(G.room&&!this.q){this.q=1;this.city.toggle(this.was=this.on)}}
}
