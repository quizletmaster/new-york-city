// Loads everything that sits on top of the core: friends, cars, jobs, rooms and games.
import * as THREE from 'three';
import {G} from './ctx.js';
import {PINS} from './map.js';
import {PIGEON} from './world.js';
import {setupCars,Drive,park,tow} from './cars.js';
import {setupFriends} from './friends.js';
import {setupJobs} from './jobs.js';
import {setupRooms,ITEMS} from './rooms.js';
import {setupPlay} from './play.js';
import {setupLanes} from './lanes.js';
import {Kit} from './kit.js';
import {icon} from './food.js';
export async function setup(){PINS.push({x:G.world.door.x,z:G.world.door.z,c:'#8fd68a',t:'D',name:'Your den'},{x:PIGEON.x,z:PIGEON.z,c:'#c9b8ff',t:'P',name:'The pigeon',when:()=>G.flags.pigeon});setupCars();setupFriends();setupJobs();setupRooms();setupPlay();setupLanes();G.Drive=Drive;G.park=park;G.tow=tow;
  G.itemPic=id=>icon(G.renderer,'i_'+id,()=>{const k=new Kit;ITEMS[id].make(k);return new THREE.Mesh(k.geometry(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7,side:THREE.DoubleSide}))});
  G.carPic=()=>null}
