// Everything that lies on top of the picture: status, prompts, conversations, shop cards.
import * as THREE from 'three';
import {G,money,clamp,tt} from './ctx.js';
const $=s=>document.querySelector(s),v=new THREE.Vector3;
const esc=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
export const ui={$,open:null,last:{},
  set(k,el,val){if(this.last[k]!==val){this.last[k]=val;el(val)}},
  show(on){for(const s of['#hud','#menu','#mini'])$(s).hidden=!on},
  hud(){this.set('cash',x=>$('#cash').textContent=x,money(Math.floor(G.cash*100)/100));this.set('food',x=>{$('#food i').style.width=x+'%';$('#food').classList.toggle('low',x<22)},Math.round(G.hunger));this.set('run',x=>{$('#runb i').style.width=x+'%';$('#runb').classList.toggle('low',x<20)},Math.round(G.stam*100));this.set('bag',x=>$('#bagn').textContent=x,G.food.length+'/'+G.bag);G.clock&&G.clock.hud()},
  goal(t,s=''){s=tt(s);this.set('goal',()=>{$('#goal').hidden=!t;$('#goal').innerHTML=esc(t)+(s?`<small>${esc(s)}</small>`:'')},t+'|'+s)},
  law(t,hot){this.set('law',()=>{$('#law').hidden=!t;$('#law span').textContent=t||'';$('#law').classList.toggle('hot',!!hot)},t+'|'+hot)},
  act(t,small,key='E'){this.set('act',()=>{$('#act').hidden=!t;if(t){$('#act kbd').textContent=key;$('#act span').innerHTML=esc(t)+(small?` <small>${esc(small)}</small>`:'')}},(t||'')+'|'+(small||'')+key)},
  hold(p){this.set('hold',x=>$('#hold').style.width=x+'%',Math.round(p*100))},
  toast(t,good){t=tt(t);const d=document.createElement('div');d.textContent=t;if(good)d.className='good';const T=$('#toast');T.append(d);while(T.children.length>3)T.firstChild.remove();setTimeout(()=>d.remove(),2600+t.length*32)},
  // speech bubbles over people's heads
  bub:[],say(p,t,s=2.4){let b=this.bub.find(b=>b.p===p);if(!b){if(this.bub.length>5)return;b={p,d:document.createElement('div')};$('#say').append(b.d);this.bub.push(b)}b.t=s;b.d.textContent=t},
  bubbles(dt,cam){for(const b of[...this.bub]){b.t-=dt;if(b.t<=0||b.p.gone){b.d.remove();this.bub.splice(this.bub.indexOf(b),1);continue}v.set(b.p.x,(b.p.y||0)+(b.p.h||2.0),b.p.z);const far=v.distanceTo(cam.position);v.project(cam);const on=v.z<1&&far<40&&Math.abs(v.x)<1.1&&Math.abs(v.y)<1.1;b.d.style.visibility=on?'':'hidden';if(on)b.d.style.transform=`translate(${(v.x*.5+.5)*innerWidth}px,${(-v.y*.5+.5)*innerHeight}px) translate(-50%,-100%)`}},
  // a conversation; answers are [text, function, disabled]
  talk(name,text,ans=[['Bye']],pic){return new Promise(res=>{const T=$('#talk');this.open='talk';T.hidden=false;T.innerHTML=`<h3>${esc(name)}</h3><p>${esc(text)}</p><div class="row">${ans.map((a,i)=>`<button class="btn${i&&!a[3]?' alt':''}"${a[2]?' disabled':''}>${esc(a[0])}</button>`).join('')}</div>`;const done=i=>{if(ans[i][2])return;T.hidden=true;this.open=null;this.keys=null;res(i);if(ans[i][1])ans[i][1]()};[...T.querySelectorAll('button')].forEach((b,i)=>b.onclick=()=>done(i));this.keys=c=>{const n=/^(Digit|Numpad)([1-9])$/.exec(c);if(n&&ans[n[2]-1])done(n[2]-1);else if(c==='KeyE'||c==='Enter')done(0);else if(c==='Escape')done(ans.length-1);return true};G.keys&&G.keys.clear();T.querySelector('button').focus({preventScroll:true})})},
  // a big card; render(body) fills it and may be called again
  panel(title,sub,render,o={}){const P=$('#panel');this.open='panel';P.hidden=false;P.innerHTML=`<div class="card"><header><div><h2>${esc(title)}</h2><p></p></div><button class="btn alt" id="shut">Close</button></header><div class="body"></div></div>`;const body=P.querySelector('.body'),draw=()=>{const y=body.scrollTop;P.querySelector('header p').textContent=typeof sub==='function'?sub():sub||'';body.innerHTML='';render(body,draw);body.scrollTop=y;this.hud()};draw();const close=()=>{if(P.hidden)return;P.hidden=true;P.innerHTML='';this.open=null;this.keys=null;this.shut=null;if(o.done)o.done();$('#c').focus({preventScroll:true})};this.shut=close;P.querySelector('#shut').onclick=close;P.onclick=e=>{if(e.target===P)close()};this.keys=c=>{if(c==='Escape'||c==='KeyB'||c==='KeyP'){close();return true}return false};G.keys&&G.keys.clear();P.querySelector('#shut').focus({preventScroll:true});return close},
  item(o){const d=document.createElement('div');d.className='it'+(o.on?' on':'');d.innerHTML=`${o.img?`<img alt="" src="${o.img}">`:''}<b>${esc(o.name)}</b><span>${esc(tt(o.text||''))}</span><div class="row"></div>`;for(const[t,f,off,alt]of o.btn||[]){const b=document.createElement('button');b.className='btn'+(alt?' alt':'');b.textContent=t;b.disabled=!!off;b.onclick=f;d.querySelector('.row').append(b)}return d},
  grid(to,items){const g=document.createElement('div');g.className='grid';for(const i of items)g.append(this.item(i));to.append(g);return g},
  head(to,t,n){const h=document.createElement('h3');h.textContent=t;to.append(h);if(n){const p=document.createElement('p');p.className='note';p.textContent=n;to.append(p)}},
  async fade(big,small,mid,wait=1500){const F=$('#fade');F.innerHTML=big?`<b>${esc(big)}</b><p>${esc(small||'')}</p>`:'';F.style.opacity=1;G.paused=true;await new Promise(r=>setTimeout(r,480));try{await mid()}finally{await new Promise(r=>setTimeout(r,big?wait:60));F.style.opacity=0;G.paused=false}},
};
