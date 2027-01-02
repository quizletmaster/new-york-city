// ================================================================ the far side of the bridge: plan of its streets, how high its ground lies, where a body may go
// The bridge comes down on Anchor Circle. North of it lie the docks and the works, round it the offices, south of it the town of Juniper Hill.
const FRG={x:-545,z:899,R:36,r:24}; // the circle: outer and inner edge of its road
// avenues run north and south: middle line, half width of the road, building line, from, to
const FAVE=[{x:-652,w:6,b:11,z0:785,z1:1340},{x:-545,w:6,b:11,z0:688,z1:899},{x:-545,w:9,b:15,z0:899,z1:1340},{x:-422,w:6,b:11,z0:899,z1:1340},{x:-286,w:6,b:11,z0:851,z1:1340}];
const FSTR=[{z:790,w:5,b:9,x0:-760,x1:-545},{z:899,w:5,b:9,x0:-760,x1:-250},{z:985,w:5,b:9,x0:-760,x1:-190},{z:1070,w:6.5,b:12,x0:-760,x1:-142},{z:1148,w:5,b:9,x0:-760,x1:-124},{z:1226,w:5,b:9,x0:-760,x1:-119}];
const FX=[-652,-545,-422,-286],FZ=[790,899,985,1070,1148,1226];
const FCR=3.6,FRP={o:.35,w:1.5,d:1.25}; // corner radius; dropped curbs: distance from the corner, width, depth
const FBOX={x0:-712,x1:-236,z0:656,z1:1262}; // where the city over there is built in full
const inFar=(x,z)=>x>FBOX.x0&&x<FBOX.x1&&z>FBOX.z0&&z<FBOX.z1&&brS(x,z)>857;
// light volume, ground shading, roof map for that part, and the map of its lamps
const VXF={x:-720,z:650,w:492,d:620},GXF={x:-474,z:960,s:626},WXF={x:-714,z:654,w:480,d:610};
// is this spot on a road? The dropped curbs count as road edge
function farRoad(x,z){if(hypot(x-FRG.x,z-FRG.z)<FRG.R){return hypot(x-FRG.x,z-FRG.z)>FRG.r}
  const s=brS(x,z);if(s>1030&&s<1062&&abs(brW(x,z))<13.2)return true;
  for(const a of FAVE)if(abs(x-a.x)<a.w&&z>a.z0&&z<a.z1)return true;for(const t of FSTR)if(abs(z-t.z)<t.w&&x>t.x0&&x<t.x1)return true;return false}
const FRAMPS=[]; // dropped curbs: [x, z, inward x, inward z, half width]
function farHeight(x,z){if(farRoad(x,z))return RY;for(const r of FRAMPS){const dx=x-r[0],dz=z-r[1];if(abs(dx)+abs(dz)>4)continue;const u=dx*r[2]+dz*r[3],v=abs(dx*r[3]-dz*r[2]);if(u>=0&&u<FRP.d&&v<r[4])return RY*(1-u/FRP.d)}for(const h of FHILL)if(x>h[0]&&x<h[2]&&z>h[1]&&z<h[3]){const y=h[4](x,z);if(y!==undefined)return y}return 0}
const FHILL=[]; // raised floors over there: [x0, z0, x1, z1, height at x, z]
// the edge of the walkable part
function farClamp(p,r){p.x=clamp(p.x,-706,-252);p.z=min(p.z,1246);if(p.z>1060)p.x=max(p.x,-690);return p}
// lots with a floor of their own
const PARKW={lawn:[[-530,700],[-414,700],[-404,710],[-404,726],[-530,850]]};
const STORES={yard:[[-305,838],[-297,848],[-297,890],[-478,890],[-372,784],[-345,788]]};
const POWER={yard:[[-641,800],[-556,800],[-556,857],[-590,857],[-590,890],[-641,890]]};
const FOUND={yard:[[-641,908],[-590,908],[-590,940],[-559,940],[-559,976],[-641,976]]};
const OFFP={plaza:[[-500,908],[-433,908],[-433,976],[-530,976],[-530,940],[-516,930]]};
const LOFTB={yard:[-411,908,-297,976]},BREW={yard:[-641,994,-559,1058]};
// gardens and yards inside the blocks of the town, by the corner of the block
const TOWNB={'-646,1076.5':{yard:[-641,1082,-560,1139],m:()=>tint(MAT.paver,'#e6ddcf')},'-536,1076.5':{yard:[-530,1098,-433,1124]},'-416,1076.5':{yard:[-411,1098,-297,1124]},'-646,1153':{yard:[-638,1161,-562,1213],m:()=>tint(MAT.grass,'#eef0d8')},'-536,1153':{yard:[-530,1172,-433,1202]},'-416,1153':{yard:[-411,1172,-297,1202]}};
