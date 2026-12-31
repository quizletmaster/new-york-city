import {G} from './ctx.js';
import {PINS} from './map.js';
import {PIGEON} from './world.js';
import {setupCars,Drive,park,tow} from './cars.js';
export async function setup(){PINS.push({x:G.world.door.x,z:G.world.door.z,c:'#8fd68a',t:'D',name:'Your den'},{x:PIGEON.x,z:PIGEON.z,c:'#c9b8ff',t:'P',name:'The pigeon',when:()=>G.flags.pigeon});setupCars();G.Drive=Drive;G.park=park;G.tow=tow}
