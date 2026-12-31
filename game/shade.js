// The soft dark patch where something touches the ground: under the crocodile's feet, belly and tail, and under the residents.
import * as THREE from 'three';
import {G,exp,min,max} from './ctx.js';
const M=new THREE.Matrix4,_v=new THREE.Vector3;
// bone, how wide the part is, how dark it gets when it touches the ground
const PARTS=[['hFtL',.17,.62],['hFtR',.17,.62],['fFtL',.13,.6],['fFtR',.13,.6],['hToL',.14,.45],['hToR',.14,.45],['fToL',.11,.45],['fToR',.11,.45],['hips',.36,.5],['sp1',.36,.42],['sp2',.38,.42],['chest',.36,.45],['neck2',.27,.38],['head',.22,.34],['t0',.28,.45],['t1',.25,.45],['t2',.22,.45],['t3',.2,.45],['t4',.17,.45],['t5',.15,.45],['t6',.13,.42],['t7',.11,.4],['t8',.09,.36],['t9',.08,.3]];
export class Shade{
  constructor(croc){const N=this.N=48,g=new THREE.PlaneGeometry(2,2);g.rotateX(-Math.PI/2);this.a=new THREE.InstancedBufferAttribute(new Float32Array(N),1);this.a.setUsage(THREE.DynamicDrawUsage);g.setAttribute('aA',this.a);
    this.m=new THREE.InstancedMesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6,vertexShader:'attribute float aA;varying float vA;varying vec2 vU;void main(){vA=aA;vU=position.xz;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}',fragmentShader:'varying float vA;varying vec2 vU;void main(){float d=1.-min(1.,length(vU));gl_FragColor=vec4(0.,0.,0.,vA*d*d*(3.-2.*d));}'}),N);this.m.frustumCulled=false;this.m.renderOrder=3;this.m.count=0;croc.group.add(this.m);
    this.b=PARTS.map(([n,r,a])=>[croc.b[n],r*croc.scale,a]).filter(p=>p[0])}
  add(x,y,z,r,a){if(this.n>=this.N||a<.02)return;M.makeScale(r,1,r);M.setPosition(x,y+.012,z);this.m.setMatrixAt(this.n,M);this.a.array[this.n++]=a}
  update(){this.n=0;const P=G.pl;if(G.mode!=='drive'&&P.st!=='swim'&&P.st!=='bush')for(const[b,r,a]of this.b){_v.setFromMatrixPosition(b.matrixWorld);const g=P.ground(_v.x,_v.z);if(Math.abs(g-P.y)>.4)continue;const h=max(0,_v.y-g-r*.5);this.add(_v.x,g,_v.z,r*1.25+h*.8,a*exp(-h*2.6))}
    if(!G.room)for(const f of G.friends||[])if(f.ch&&f.ch.group.visible){const s=.15,c=Math.cos(f.yaw),q=Math.sin(f.yaw);for(const k of[-1,1])this.add(f.x+c*s*k*.8+q*.04,f.p.y,f.z-q*s*k*.8+c*.04,.2,.6);this.add(f.x,f.p.y,f.z,.52,.34)}
    this.m.count=this.n;this.m.visible=this.n>0;this.a.needsUpdate=this.m.instanceMatrix.needsUpdate=true}
}
