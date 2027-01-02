// ================================================================ the bay at run time: meshes of shore and bridge, their shadows and lamp light, the thin lines of the hangers, lights seen from afar
// Hangers, stays and distant cables: ribbons that turn to the viewer. They never get thinner than a pixel, they only grow fainter, so the web does not flicker
const RIBV=`attribute vec4 iA;attribute vec4 iB;varying vec4 c;varying vec3 vW;uniform float uPx;uniform float uTr;uniform vec3 uSun;uniform vec3 uSunC;uniform vec3 uDay;uniform vec3 uSkyA;uniform float uNight;
void main(){vec3 a=iA.xyz,b=iB.xyz,p=mix(a,b,position.y*.5+.5),t=p-cameraPosition;float d=length(t),r=iA.w,w=max(r,uPx*d*.62),k=iB.w;vec3 ax=normalize(b-a),s=normalize(cross(ax,t));
 float cv=min(r/w,1.);if(k>1.5)cv*=smoothstep(90.,130.,d);if(cv<.01){gl_Position=vec4(2.,2.,2.,1.);return;}
 vec3 n=-normalize(t-ax*dot(ax,t));float nl=max(dot(n,uSun)*.5+.5*sqrt(max(0.,1.-dot(ax,uSun)*dot(ax,uSun)))*.6,0.);vec3 al=k>1.5?vec3(.27,.245,.20):vec3(.30,.275,.235);
 vec3 l=uSunC*nl+vec3(1.7,2.3,3.2)*uDay*.8+uSkyA*.8;l+=vec3(1.,.74,.44)*uNight*(k>1.5?1.5:.55);c=vec4(al*.3183*l,cv);p+=s*position.x*w;vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
const HAZEG=`uniform vec3 uHaze;uniform vec3 uGlowC;uniform vec3 uSunD;uniform float uFog;
vec3 hazeAt(vec3 c,vec3 w){vec3 d=w-cameraPosition;float l=length(d),f=1.-exp(-pow(l*uFog,1.25)),s=max(dot(d/l,uSunD),0.);return mix(c,uHaze+uGlowC*s*s*s,f*(1.-.35*clamp(w.y/260.,0.,1.)));}
`;
const RIBF=HAZEG+`varying vec4 c;varying vec3 vW;void main(){gl_FragColor=vec4(hazeAt(c.rgb,vW),c.a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
// The row of lights on the cables: seen over kilometres, so a spot keeps a least size on the screen and loses strength instead
const BULBV=`attribute vec4 iP;attribute vec3 iC;varying vec2 q;varying vec3 c;uniform float uNight;uniform float uFog;uniform float uPx;uniform float uMir;
void main(){vec4 v=viewMatrix*vec4(iP.xyz,1.);float d=max(-v.z,.01);if(uNight<.004||d<1.){gl_Position=vec4(2.,2.,2.,1.);return;}float s0=3.1*iP.w,s=max(s0*(1.+d*.0016),uPx*d*mix(3.4,2.2,uMir));
 q=position.xy;v.xy+=q*s;v.xyz*=1.-min(.6/d,.3);float k=pow(s0/s,.50);c=iC*uNight*1.55*k*exp(-pow(d*uFog,1.25)*.85)*mix(1.,7.,uMir);gl_Position=projectionMatrix*v;}`;
const BULBF=`varying vec2 q;varying vec3 c;void main(){float r=dot(q,q);if(r>1.)discard;float e=1.-r;gl_FragColor=vec4(c*(exp(-r*64.)*2.1+exp(-r*10.)*.30*e+.055*e*e),1.);}`;
const TRUSSF=()=>LIGHT+`uniform float uTr;
void main(){vec3 N=normalize(vN),V=vW-cameraPosition;float vd=length(V);vec2 u=vUv;float px=max(fwidth(u.x)*5.,fwidth(u.y)*5.)+1e-4;
 vec3 q=abs(fract(vec3(u.x-u.y,u.x+u.y,u.x)*2.+.5)-.5)*2.5*vec3(.73,.73,1.);vec3 w=vec3(.065,.065,.10),cv=clamp((w-q)/px+.5,0.,1.)*min(vec3(1.),2.*w/px+.35),mean=vec3(.085,.085,.09);
 cv=mix(cv,mean,smoothstep(.5,1.5,px));float a=1.-(1.-cv.x)*(1.-cv.y)*(1.-cv.z);a*=smoothstep(uTr-27.,uTr-17.,vd);if(a<.01)discard;
 float nl=max(dot(N,uSun),0.);vec4 cn=canyon(vW,N);gl_FragColor=vec4(haze(vCol.rgb*.3183*(uSunC*nl+cn.rgb*(.86+.2*N.y))),a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
function makeBay({add,M,U,group,light}){const api={},own={uPx:{value:.001},uTr:{value:110},uMir:{value:0}},R=3; // R: the layer of what is mirrored in the water
  const mir=m=>{if(m)m.layers.enable(R);return m},ms=[];
  // ---- the ground first, the bridge after it
  const ground2=new Geo;for(const G of[BAYG.road,BAYG.soft]){const o=ground2.n;while(ground2.cap<o+G.n)ground2.grow(ground2.cap*2);for(const[k,c]of[['P',3],['N',4],['U',2],['C',4],['M',4]])ground2[k].set(G[k].subarray(0,G.n*c),o*c);for(const i of G.ix)ground2.ix.push(i+o);ground2.n=o+G.n}
  const floor1=add(ground2,M.broad,{order:6}),floor2=add(BAYG.walk,M.bwalk,{order:6}),walls=mir(add(BAYG.solid,M.bsolid,{order:3})),far=mir(add(BAYG.far,M.bsolid,{order:4}));
  const big=mir(add(SPAN.big,M.bsolid,{order:3})),tower=mir(add(SPAN.tower,M.bsolid,{order:3})),cable=mir(add(SPAN.cable,M.bsolid,{order:3})),deck=add(SPAN.deck,M.broad,{order:3});
  const trM=new THREE.ShaderMaterial({uniforms:{...THREE.UniformsUtils.clone(THREE.UniformsLib.lights),...U,...own},vertexShader:VERT,fragmentShader:TRUSSF(),defines:{...NOISE_DEF(),BAY:1},lights:true,transparent:true,depthWrite:false}),truss=mir(add(SPAN.truss,trM,{order:22}));truss.receiveShadow=false;
  const segs=SPAN.segs.map(g=>{LODSORT(g.base);const c=g.p;return{s:g.s,p:c,base:add(g.base,M.bsolid,{c,order:1}),fine:add(g.fine,M.bsolid,{c,order:1}),over:add(g.over,M.bover,{c,order:21})}});ms.push(walls,far,big,tower,cable,deck);
  const quad=(ix=[0,1,2,0,2,3])=>{const g=new THREE.InstancedBufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex(ix);return g},inst=(g,n,a,s)=>g.setAttribute(n,new THREE.InstancedBufferAttribute(new Float32Array(a),s));
  // near a tower the strings of the web stand close: the list is long, but each is only two triangles
  const gr=quad();inst(gr,'iA',RIBS.flatMap(r=>[r[0],r[1],r[2],r[6]]),4);inst(gr,'iB',RIBS.flatMap(r=>[r[3],r[4],r[5],r[7]]),4);gr.instanceCount=RIBS.length;
  const ribs=mir(new THREE.Mesh(gr,new THREE.ShaderMaterial({uniforms:{...U,...own},vertexShader:RIBV,fragmentShader:RIBF,transparent:true,depthWrite:false,side:THREE.DoubleSide})));ribs.frustumCulled=false;ribs.renderOrder=23;group.add(ribs);
  const gb=quad();inst(gb,'iP',BULBS.flatMap(b=>b.slice(0,4)),4);inst(gb,'iC',BULBS.flatMap(b=>b.slice(4,7)),3);gb.instanceCount=BULBS.length;
  const bulbs=mir(new THREE.Mesh(gb,new THREE.ShaderMaterial({uniforms:{...U,...own},vertexShader:BULBV,fragmentShader:BULBF,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,toneMapped:false})));bulbs.frustumCulled=false;bulbs.renderOrder=28;group.add(bulbs);
  // ---- lamp light on the ground: two fields of 740 x 370 m, one for each shore
  {const n=LMAP.n,c=LMAP.w/n,A=new Float32Array(n*n*3);for(const l of LAMPS){const[x,y,z]=l.p,rr=l.R||18;if(y>9||z<96)continue;for(const[x0,z0,o]of[[LMAP.x0,LMAP.z0,0],[LMAP.x1,LMAP.z1,n/2]]){const i0=max(0,floor((x-rr-x0)/c)),i1=min(n-1,Math.ceil((x+rr-x0)/c)),j0=max(0,floor((z-rr-z0)/c)),j1=min(n/2-1,Math.ceil((z+rr-z0)/c));for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const dx=x0+(i+.5)*c-x,dz=z0+(j+.5)*c-z,d2=dx*dx+dz*dz+y*y,w=1-(d2-y*y)/(rr*rr);if(w<=0)continue;const E=l.I*w*w/d2*(.25+.75*y/sqrt(d2)),k=((j+o)*n+i)*3;for(let e=0;e<3;e++)A[k+e]+=E*l.c[e]}}}
   api.lampAt=(x,z)=>{const s=brS(x,z);if(s>20&&s<BR.len-20&&abs(brW(x,z))<BR.hw)return .75;for(const[x0,z0,o]of[[LMAP.x0,LMAP.z0,0],[LMAP.x1,LMAP.z1,n/2]]){const i=floor((x-x0)/c),j=floor((z-z0)/c);if(i<0||i>=n||j<0||j>=n/2)continue;const k=((j+o)*n+i)*3;return A[k]*.3+A[k+1]*.55+A[k+2]*.15}return 0};
   const H=new Uint16Array(n*n*4);for(let i=0;i<n*n;i++){for(let e=0;e<3;e++)H[i*4+e]=THREE.DataUtils.toHalfFloat(A[i*3+e]);H[i*4+3]=THREE.DataUtils.toHalfFloat(1)}const t=new THREE.DataTexture(H,n,n,THREE.RGBAFormat,THREE.HalfFloatType);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;U.tL.value=t}
  // ---- shadows: one picture from the sun that follows the camera over the shore and the bridge
  const H=92,cam=new THREE.OrthographicCamera(-H,H,H,-H,1,620),at=new THREE.Vector3(1e9,0,0),dir=new THREE.Vector3,want=new THREE.Vector3;let shT=null,sceneS=null,cast=[],R0=null,water=null,tier='low',SN=0,mk=null;
  api.shadow=()=>{const r=R0;cam.position.copy(at).addScaledVector(dir,330);cam.up.set(0,1,0);cam.lookAt(at);cam.updateMatrixWorld(true);cam.matrixWorldInverse.copy(cam.matrixWorld).invert();for(const c of cast)c.m.visible=!c.at||hypot(c.at[0]-at.x,c.at[1]-at.z)<c.r+H+45;
    const rt=r.getRenderTarget(),ac=r.autoClear,sa=r.shadowMap.autoUpdate,sn=r.shadowMap.needsUpdate;r.autoClear=false;r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=false;r.setRenderTarget(shT.shell);r.clear(true,true,false);r.render(sceneS,cam);r.setRenderTarget(rt);r.autoClear=ac;r.shadowMap.autoUpdate=sa;r.shadowMap.needsUpdate=sn;U.uSMb.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)};
  api.prepare=({renderer,cutDepth,plainDepth,chunks,blocks,fleet,target,farFloors})=>{R0=renderer;mk=target;sceneS=new THREE.Scene;const put=(m,mat,a,r)=>{if(!m)return;const c=new THREE.Mesh(m.geometry,mat);c.matrixAutoUpdate=false;c.matrix.copy(m.matrix);c.frustumCulled=false;sceneS.add(c);cast.push({m:c,at:a,r})};
    for(const k of chunks)if(k.z>100){for(const n of['base','fine'])put(k.m[n],plainDepth,[k.x,k.z],18+k.ext*.4);put(k.m.cut,cutDepth,[k.x,k.z],22)}for(const g of segs)put(g.base,plainDepth,[g.p[0],g.p[2]],30);for(const b of blocks)if(b.far){const s=b.box,at=[(s[0]+s[2])/2,(s[1]+s[3])/2],r=hypot(s[2]-s[0],s[3]-s[1])/2+min(160,b.top*.9);put(b.w,plainDepth,at,r);put(b.t,plainDepth,at,r)}for(const m of farFloors)put(m,plainDepth,[GXF.x,GXF.z],330);for(const m of[big,tower,cable,walls,floor1,deck])put(m,plainDepth);const cg=fleet.bakeMesh(plainDepth);if(cg){sceneS.add(cg)}
    want.set(0,0,140);api.tier(tier)};
  api.tier=t=>{tier=t;own.uTr.value=t==='high'?165:105;water?.tier(t);const n=min(t==='high'?4096:2048,R0?R0.capabilities.maxTextureSize:2048);if(R0&&n!==SN){SN=n;shT?.shell.dispose();shT?.tex.dispose();shT=mk(n);U.tSb.value=shT.tex;at.x=1e9}};
  const follow=(p,force)=>{const s=brS(p.x,p.z),w=brW(p.x,p.z),on=s>10&&s<BR.len&&abs(w)<16&&p.y>2;want.set(clamp(p.x,-740,420),on?brY(s):0,clamp(p.z,146,1290));if(force||hypot(want.x-at.x,want.z-at.z)>22||abs(want.y-at.y)>6||dir.angleTo(U.uSun.value)>.011){at.copy(want);dir.copy(U.uSun.value);api.shadow()}};
  // ---- what is drawn in detail
  api.see=(p,lod,hi,hidden,far)=>{const near=hi?165:105;let any=false;for(const g of segs){const d=hypot(p.x-g.p[0],(p.y-g.p[1])*.8,p.z-g.p[2]),v=d<near+19;if(g.base){g.base.visible=v;if(v)lod(g.base,max(0,d-19),hi)}if(g.fine)g.fine.visible=d<(hi?62:46);if(g.over)g.over.visible=d<150}
    // is the water in sight at all? Down a street it is enough that one end of it is open
    any=p.y>20||(p.z>96&&!far);if(far&&!any){any=p.z<900;for(let x=-700;x<-230&&!any;x+=12)any=!hidden(x,x>-390?700:655);any=any||!hidden(brX(BR.t2,0),brZ(BR.t2,0))}else if(!any)for(let x=-170;x<400&&!any;x+=9)any=!hidden(x,166);api.open=any;for(const m of[big,tower,cable,deck,truss,ribs,bulbs])m.visible=any||p.y>6||(p.z>40&&!far)};
  api.probe=(on,p)=>{bulbs.visible=!on&&api.open;if(on){ribs.visible=false;water.mesh.visible=p.z>90&&!!water.uniforms.tB0.value;water.place(p)}};
  // the air is clearer over the water than between the houses
  api.air=(p,day)=>{const c=sstep(50,128,p.z)+sstep(24,60,p.y),k=lerp(1,.40,min(1,c));if(abs(k-(day.clear??1))>.004){day.clear=k;day.bay=min(1,c);day.apply()}};
  water=api.water=makeWater({U,group,M,light,add,R,own,mir});
  api.update=(dt,t,camera,f,day,tr,scene)=>{const h=R0.getDrawingBufferSize(new THREE.Vector2).y;own.uPx.value=2*Math.tan(camera.fov*PI/360)/h;if(camera.position.z>30||api.open)follow(f&&f.z>60?f:camera.position);water.update(dt,t,camera,day,api.open,scene,R0)};
  api.meshes={floor1,floor2,walls,far,big,tower,cable,deck,truss,segs,ribs,bulbs};
  api.swim=water.swim;
  return Object.assign(api,{api:{height:water.height,normal:water.normal,boats:water.boats,shore:shoreD,level:WL,bridge:BR,brS,brW,brP,brY,onBeach,meshes:api.meshes,water}})}
