
// ================================================================ parked vehicles. All fronts point the way the traffic runs: north on the avenue, west on the street
function park(type,x,z,ry,color){const S=SHAPE[type==='taxi'?'cab':type],l=S.wb+S.fo+S.ro,hw=S.W/2,s=sin(ry),c=cos(ry),mid=(S.fo-S.ro)/2;CARS.push({type,x,y:RY,z,ry,color:type==='taxi'?'#f2b008':color,ex:s*l*.45,ez:c*l*.45});
  push(x,RY,z,ry);here();solid(-hw,mid-l/2,hw,mid+l/2,0,S.top[3][1]+.05,'car');K.over.lay('blob',0,.004,mid,hw*2+1,l+1.1);const side=(n,w,y0,z0,dy=0)=>{const h=w/UVR[n].r;for(const s2 of[-1,1]){push(s2*(hw+.006),y0,z0,s2*PI/2);K.over.pic(n,-w/2,0,w/2,h,0);pop()}};if(type==='van'&&color==='#eeeeea')side('vanside',2.5,.98,-1.1);pop()}
function vehicles(){
  const C=['#1d2024','#e9e9e6','#8c9196','#33475e','#6b1f1f','#c9ccce','#2f3a33','#4a4d52'],N=PI,W=-PI/2,X=7.86,Z=3.88,r=rng(88);const j=()=>(r()-.5)*.16;
  // avenue, west curb (cart corner, hydrant and crossings stay free)
  [['taxi',-36.5],['sedan',-42.6,0],['suv',-54,4],['taxi',-60.3],['hatch',-72,3],['sedan',-78.2,1],['van',-90,'#eeeeea'],['suv',-96.4,0],['taxi',20.5],['sedan',27,2],['taxi',33.4],['suv',52.6,1],['taxi',66],['sedan',72.4,4],['hatch',78.3,7],['taxi',90.5],['suv',96.6,3]].forEach(([t,z,c])=>park(t,-X+j(),z,N+j()*.12,typeof c==='string'?c:C[c||0]));
  // avenue, east curb
  [['suv',-50.6,0],['sedan',-57,1],['taxi',-63.2],['hatch',-69,3],['sedan',-82,6],['taxi',-88.2],['suv',-95.6,1],['taxi',-37.8],['sedan',22.6,1],['suv',29,7],['taxi',35.2],['taxi',57.2],['sedan',63.6,3],['van',71,'#3b4a5c'],['hatch',84.5,2],['taxi',90.4],['sedan',96.6,0]].forEach(([t,z,c])=>park(t,X+j(),z,N+j()*.12,typeof c==='string'?c:C[c||0]));
  // side street, both curbs
  [['sedan',-20.4,2],['suv',-33.4,3],['hatch',-39.4,4],['taxi',-45.2],['sedan',-57.6,0],['suv',-64,1],['van',-71.4,'#eeeeea'],['sedan',-84.4,5],['hatch',-90.4,2],['sedan',-96.4,3],['taxi',22],['sedan',28.3,0],['suv',41.2,5],['hatch',47.2,1],['sedan',61.4,6],['taxi',67.8],['suv',80.6,0],['sedan',87,3],['van',93.6,'#8a8f94']].forEach(([t,x,c])=>park(t,x,-Z+j()*.6,W+j()*.12,typeof c==='string'?c:C[c||0]));
  [['taxi',-20.6],['sedan',-27,5],['suv',-39.6,2],['suv',-73.4,0],['taxi',-79.8],['sedan',-92.2,2],['sedan',21.4,3],['suv',27.8,1],['taxi',37.6],['hatch',49.6,5],['sedan',55.8,0],['taxi',62.2],['suv',74.8,6],['sedan',88,1]].forEach(([t,x,c])=>park(t,x,Z+j()*.6,W+j()*.12,C[c||0]));
  // beyond the edge, simple versions carry on
  for(const s of[-1,1])for(let i=0;i<7;i++){const z=124+i*7.2+(i>2?14:0);for(const t of[-1,1]){const q=r();if(q<.85&&t<0)farCar(q<.34?'taxi':pick(r,['sedan','suv','hatch']),s*X,t*z,N,pick(r,C))}}
  for(const s of[-1,1])for(let i=0;i<8;i++)for(const t of[-1,1])if(r()<.86){const x=t>0?EDGE.x1+6+i*6.8:EDGE.x0-6-i*6.8;for(const SZ of STZ){const ry=SZ===-109?PI/2:W;if(SZ===0||r()<.8)farCar(r()<.24?'taxi':pick(r,['sedan','suv','hatch']),x,SZ+s*Z,ry,pick(r,C))}};
  // the white truck, unloading on the side street near the hardware store
  push(-50.4,RY,3.78,W);here();truck();pop()}
function farCar(type,x,z,ry,color){const S=SHAPE[type==='taxi'?'cab':type],l=S.wb+S.fo+S.ro;CARS.push({type,x,y:RY,z,ry,color:type==='taxi'?'#f2b008':color,ex:sin(ry)*l*.4,ez:cos(ry)*l*.4,far:1})}

// ================================================================ street furniture on the other blocks. The furniture strip is the first metre and a half behind the curb
const T9=9.75;
function pit(x,z,seed,h,fall){place(x,z,0,()=>{treePit();tree(seed,h,fall)})}
function pitS(x,z,seed,h,fall){place(x,z,PI/2,()=>{treePit();tree(seed,h,fall)})}
function streetRest(){
  // ---- signals. North east, south west, south east corners, plus a mast for the side street
  place(T9,-10.9,0,()=>signalPole({side:[[[4,5,6],PI/2,3.6]],ped:[[[9,10],0],[[7,8],-PI/2]],blades:[['ss_ave',-PI/2+PI,3.32,.95,.2],['ss_st',0,3.58,.95,.2]],plates:[['ow_l',0,3.0,.62,.21]]}));
  place(-T9,10.9,0,()=>signalPole({side:[[[1,2,3],0,3.6]],ped:[[[9,10],PI],[[7,8],PI/2]],blades:[['ss_ave',PI/2,3.32,.95,.2],['ss_st',PI,3.58,.95,.2]],plates:[['ow_r',PI/2,3.0,.62,.21]]}));
  place(T9,10.9,0,()=>signalPole({side:[[[1,2,3],0,3.6]],ped:[[[9,10],PI],[[7,8],-PI/2]],plates:[['ow_l',0,3.0,.62,.21]]}));
  place(-14.1,5.5,0,()=>signalPole({arm:{ry:PI,len:5.3,heads:[[2.6,[4,5,6],PI/2],[5,[4,5,6],PI/2]]}}));
  // ---- avenue, west side: north west block beyond the coffee shop, then the south west block
  pit(-T9,-51,13,7.2,.5);place(-9.7,-56,PI/2,()=>signPost([['r_stand',2.6,.32,.48,0]]));place(-9.6,-60,PI/2,()=>lampPost());pit(-T9,-65,14,7.6,.35);place(-9.75,-69.5,0,()=>basket(8));place(-9.7,-73.6,PI/2,()=>hydrant());
  place(-10.45,-80,-PI/2,()=>hotDogCart('Midtown Red Hots',{cooler:'#2a5a9a'}));place(-9.6,-86,PI/2,()=>lampPost());pit(-T9,-91,15,7,.6);place(-9.95,-96,PI/2,()=>rack(2,['#2f6a4a',0]));
  place(-9.75,14,0,()=>basket(5));place(-9.7,16.6,PI/2,()=>hydrant());place(-9.6,20,PI/2,()=>lampPost());place(-9.75,23.4,-PI/2,()=>{newsbox(-.8,'nb4','#2d6a45');newsbox(-.25,'nb1','#b3231c');newsbox(.3,'nb3','#d99a12')});pit(-T9,27.6,16,7.4,.4);place(-9.72,32,PI/2,()=>trashBags(6,3));
  place(-10.62,37.4,-PI/2,()=>coffeeCart('Morning Star Coffee & Bagels'));place(-9.6,41.6,PI/2,()=>lampPost());place(-9.75,43.6,0,()=>basket(6));place(-10.05,49.4,-PI/2,()=>newsstand(3.4));place(-9.6,54,PI/2,()=>signPost([['r_stand',2.6,.32,.48,0]]));place(-10.7,58.6,-PI/2,()=>halalCart('Nile Street Chicken & Rice'));place(-9.6,63.4,PI/2,()=>lampPost());
  pit(-T9,69.4,17,7.2,.5);place(-9.95,75.6,PI/2,()=>rack(3,['#1f4f9a','#b3261e',0]));pit(-T9,82,18,7.5,.45);place(-9.6,87,PI/2,()=>lampPost());place(-9.7,90.6,-PI/2,()=>mailbox());pit(-T9,95,19,7,.6);
  // ---- avenue, east side
  place(9.75,-14.2,0,()=>basket(9));place(9.7,-17.4,-PI/2,()=>hydrant());place(9.6,-21,-PI/2,()=>lampPost());place(10.45,-28,PI/2,()=>hotDogCart('Frankie & Son Hot Dogs',{cooler:'#e9e6da'}));place(9.75,-33.4,PI/2,()=>{newsbox(-.8,'nb2','#1d4a86');newsbox(-.25,'nb4','#2d6a45');newsbox(.3,'nb1','#b3231c')});place(9.6,-42.4,-PI/2,()=>signPost([['r_truck',2.6,.32,.48,0]]));
  pit(T9,-77,22,7.4,.45);place(9.6,-81.6,-PI/2,()=>lampPost());place(9.7,-85,PI/2,()=>mailbox());pit(T9,-91,23,7.1,.55);place(9.75,-95.4,0,()=>basket(10));
  place(9.75,13.4,0,()=>basket(11));place(10.42,17,PI/2,()=>nutCart('Golden Pretzel & Nuts'));place(9.6,21.6,-PI/2,()=>lampPost());place(9.95,26,-PI/2,()=>rack(4,['#d9d9d4','#c8501e',0,'#23272b']));pit(T9,31,24,7.4,.4);
  place(9.92,44.6,-PI/2,()=>busShelter());place(9.6,40.2,-PI/2,()=>signPost([['busstop',2.55,.36,.6,0]]));place(9.6,50.4,-PI/2,()=>lampPost());place(9.75,53,0,()=>basket(12));pit(T9,59,25,7.2,.5);place(9.7,65.2,-PI/2,()=>hydrant());place(9.75,69.4,PI/2,()=>newsbox(0,'nb3','#d99a12'));pit(T9,76,26,7.6,.35);place(9.6,81.4,-PI/2,()=>lampPost());place(9.7,86.6,PI/2,()=>trashBags(5,8));pit(T9,93,27,7,.6);
  // ---- side street, north sidewalk (the brick side) then south
  pitS(-36.4,-5.85,31,6.4,.5);place(-42.3,-5.72,0,()=>basket(14));place(-48.4,-5.7,PI/2,()=>rack(1,['#7a2430']));place(-50.8,-5.7,PI/2,()=>rack(1,['#e0b020']));place(-52.4,-5.5,PI,()=>lampPost(1.6));pitS(-60.8,-5.85,32,6.7,.45);place(-67.6,-5.7,0,()=>trashBags(5,5));place(-76.6,-5.62,0,()=>hydrant());pitS(-80.6,-5.85,33,6.5,.55);place(-87.4,-5.5,PI,()=>lampPost(1.6));place(-93.4,-5.55,PI/2,()=>signPost([['r_park',2.6,.32,.48,0]]));
  pitS(24.8,-5.85,34,6.3,.5);place(34.6,-5.62,0,()=>hydrant());place(31.2,-5.5,PI,()=>lampPost(1.6));place(44.4,-5.72,0,()=>basket(15));place(54,-5.55,PI/2,()=>signPost([['r_truck',2.6,.32,.48,0]]));pitS(57.6,-5.85,35,6.6,.4);place(64.6,-5.5,PI,()=>lampPost(1.6));place(71.4,-5.7,PI/2,()=>rack(1,['#2f6a8a']));place(74,-5.7,0,()=>trashBags(4,9));pitS(84,-5.85,36,6.4,.5);place(90.6,-5.5,PI,()=>lampPost(1.6));
  place(-23.8,5.5,0,()=>lampPost(1.6));place(-33.4,5.62,PI,()=>hydrant());pitS(-30.2,5.85,37,6.4,.5);place(-43.8,5.55,-PI/2,()=>signPost([['r_truck',2.6,.32,.48,0]]));place(-50,5.7,PI/2,()=>rack(1,['#b3261e']));pitS(-68.4,5.85,38,6.2,.5);place(-76.6,5.5,0,()=>lampPost(1.6));place(-83.6,5.7,0,()=>trashBags(5,12));pitS(-87,5.85,39,6.5,.45);
  place(16.6,5.55,-PI/2,()=>signPost([['ow_l',2.6,.62,.21,PI/2]]));place(33,5.5,0,()=>lampPost(1.6));place(31.5,5.72,0,()=>basket(16));pitS(43.6,5.85,40,6.5,.5);place(58.6,5.7,PI/2,()=>rack(1,['#4a4d52']));place(68.4,5.5,0,()=>lampPost(1.6));place(70.4,5.7,0,()=>trashBags(6,14));pitS(85.6,5.85,41,6.6,.45);place(90,5.62,PI,()=>hydrant());
  // ---- plaza: planters, benches, trees and a painted steel sculpture
  place(-22.6,39.4,0,()=>planter(5.4,1.5,.55,2));place(-22.6,60.8,0,()=>planter(5.4,1.5,.55,3));for(const[x,z,ry]of[[-22.6,41,0],[-22.6,59.2,PI],[-19.4,54.6,PI/2],[-26.6,53.6,-PI/2]])place(x,z,ry,()=>bench(2.2));
  for(const[x,z,s]of[[-26.9,41.8,51],[-26.9,58.4,52],[-19.2,61.6,53]])pit(x,z,s,7.8,.4);place(-21.4,51,.5,sculpture);place(-15.6,62.8,0,()=>basket(20));for(const z of[46,48.4,53.2,55.6])place(-28.1,z,PI/2,()=>planter(.8,.8,.62,round(z)));
  subway();
  // ---- steam pipe in the road with cones round it
  place(4.1,-15.6,0,()=>steamStack(),RY);for(const[x,z]of[[3.1,-14.5],[5.1,-14.6],[3,-16.8],[5.2,-16.7]])place(x,z,0,()=>cone(),RY);
  for(const[x,z]of[[-5,-21],[1.8,-34]]){const n=x<0?7:5;STEAM.push({x,y:RY+.02,z,n,s:.7,h:1.7,v:.2,a:.2,r:.2})}}
function sculpture(){const G=K.base,m=tint(MAT.paint,'#c8371a',{g:.4});G.box(-1.5,0,-1,1.5,.34,1,tint(MAT.granite,'#6a625e'),'y');const ring=(cx,cy,r,w,rz,ry,z=0)=>{push(cx,cy,z,ry,0,rz);const n=26,t=.13;for(let i=0;i<n;i++){const a=i/n*5.4,b=(i+1)/n*5.4,P=(q,R,s)=>[sin(q)*R,cos(q)*R,s];const A=r,B=r-t;G.quad(P(b,A,w),P(a,A,w),P(a,A,-w),P(b,A,-w),m);G.quad(P(a,B,w),P(b,B,w),P(b,B,-w),P(a,B,-w),m);G.quad(P(a,A,w),P(b,A,w),P(b,B,w),P(a,B,w),m);G.quad(P(b,A,-w),P(a,A,-w),P(a,B,-w),P(b,B,-w),m)}pop()};ring(-.35,1.6,1.3,.36,.4,.2);ring(.45,2.45,1.05,.3,2.4,1.1);ring(-.1,3.45,.72,.22,4.2,2.2);solid(-1.5,-1,1.5,1,0,4,'sculpture');K.over.lay('blob',0,.003,0,4.4,3.4)}

// ================================================================ past the edges: simpler blocks so the streets never end
