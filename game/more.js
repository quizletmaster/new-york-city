// Loads everything that sits on top of the core: friends, cars, jobs, rooms and games.
import * as THREE from 'three';
import {G} from './ctx.js';
import {PINS} from './map.js';
import {PIGEON} from './world.js';
import {setupCars,Drive,park,tow} from './cars.js';
import {setupFriends} from './friends.js';
import {setupJobs} from './jobs.js';
import {setupRooms,ITEMS,PICS} from './rooms.js';
import {setupPlay} from './play.js';
import {setupLanes} from './lanes.js';
import {Kit,picture} from './kit.js';
import {icon} from './food.js';
export async function setup(){PINS.push({x:G.world.door.x,z:G.world.door.z,c:'#8fd68a',t:'D',name:'Your den'},{x:PIGEON.x,z:PIGEON.z,c:'#c9b8ff',t:'P',name:'The pigeon',when:()=>G.flags.pigeon});setupCars();setupFriends();setupJobs();setupRooms();setupPlay();setupLanes();G.wx.setup();G.Drive=Drive;G.park=park;G.tow=tow;
  G.itemPic=id=>icon(G.renderer,'i_'+id,()=>{const k=new Kit;const I=ITEMS[id];(I.ic||I.make)(k);const m=new THREE.Mesh(k.geometry(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7,side:THREE.DoubleSide}));if(I.pic){const[a,b,c,w,h,n]=I.pic,q=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:picture(Math.round(w*300),Math.round(h*300),PICS[n]),roughness:.7}));q.position.set(a,b,c+.01);m.add(q)}return m},ITEMS[id].pic||ITEMS[id].ic?{yaw:.25,pitch:.1}:{});
  // a photo of the car as it stands in the row, taken with the game's own picture
  const shots=new Map;G.carPic=l=>{if(shots.has(l))return shots.get(l);const c=[...G.lot,...G.fleet].find(c=>c.sale===l||c.o===l);if(!c)return null;const R=G.renderer,e=R.domElement,k=new THREE.PerspectiveCamera(33,e.width/e.height,.1,400);k.position.set(c.x-8.2,1.5,c.z-6.4);k.lookAt(c.x,.55,c.z);k.updateMatrixWorld();const h=G.croc.group.visible,nt=!G.clock.day;if(nt)G.city.setTime(11,true);G.city.setWeather({ov:0,rain:0,snow:0,wet:0,depth:0,dim:0,wind:1,thunder:0},true);G.croc.group.visible=false;G.city.update(0,k,{x:c.x,z:c.z,y:0});R.render(G.scene,k);G.croc.group.visible=h;G.wx.send(true);if(nt)G.clock.sync(true);G.city.update(0,G.cam,G.pl);const v=document.createElement('canvas');v.width=360;v.height=204;const hh=e.height*.52,ww=hh*360/204;v.getContext('2d').drawImage(e,(e.width-ww)/2,e.height*.24,ww,hh,0,0,360,204);const u=v.toDataURL('image/jpeg',.88);shots.set(l,u);return u}}
