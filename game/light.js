// Lets ordinary three.js materials use the light the city worked out for itself: baked sun shadow far from the player, canyon light in the shade.
import * as THREE from 'three';
const VS='uniform mat4 uSM;varying vec3 vCW;varying vec3 vCS;\n';
// inside a room the city's light does not count
export const INSIDE={on:{value:0},amb:{value:new THREE.Color('#ffffff')}};
export function cityLit(mat,city,o={}){
  const U=city.uniforms,prev=mat.onBeforeCompile,key=mat.customProgramCacheKey?mat.customProgramCacheKey():'',V=city.volume;
  mat.onBeforeCompile=(s,r)=>{if(prev)prev.call(mat,s,r);for(const k of['uSM','tS','tV'])s.uniforms[k]=U[k];s.uniforms.uIn=INSIDE.on;s.uniforms.uInA=INSIDE.amb;s.uniforms.uGlow=mat.userData.glow||(mat.userData.glow={value:0});
    s.vertexShader=VS+s.vertexShader.replace('#include <fog_vertex>',`#include <fog_vertex>
{vec4 cw=vec4(transformed,1.);
#ifdef USE_INSTANCING
cw=instanceMatrix*cw;
#endif
cw=modelMatrix*cw;vCW=cw.xyz;vCS=(uSM*vec4(cw.xyz+vec3(0.,.042,0.),1.)).xyz*.5+.5;}`);
    let f=s.fragmentShader;
    f=f.replace('#include <common>',`#include <common>
precision highp sampler3D;precision highp sampler2DShadow;uniform sampler2DShadow tS;uniform sampler3D tV;uniform float uGlow;uniform float uIn;uniform vec3 uInA;varying vec3 vCW;varying vec3 vCS;
float cityBaked(vec3 s){if(uIn>.5)return 1.;if(any(lessThan(s,vec3(.002)))||any(greaterThan(s,vec3(.998))))return 1.;s.z-=.0003;vec2 o=vec2(.85,.35)/float(textureSize(tS,0).x);return .5*(texture(tS,s+vec3(o.x,o.y,0.))+texture(tS,s+vec3(-o.x,-o.y,0.)));}
vec3 cityAmb(vec3 n){if(uIn>.5)return uInA*(.72+.34*n.y);vec3 p=vCW+n*1.2;vec3 c=texture(tV,vec3((p.x-(${V.x}.))/${V.w}.,log2(1.+max(p.y,0.)*.25)/5.8,(p.z-(${V.z}.))/${V.d}.)).rgb;return c*(.90+.26*n.y);}`);
    // sunshine: the live shadow close to the player, the baked one outside it
    let lb=THREE.ShaderChunk.lights_fragment_begin;const m=lb.match(/directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap[^;]+;/);
    if(m)lb=lb.replace(m[0],`{vec3 q=vDirectionalShadowCoord[ i ].xyz/vDirectionalShadowCoord[ i ].w;vec2 a=abs(q.xy-.5);float e=smoothstep(.40,.48,max(a.x,a.y))*(1.-uIn);float sh=1.;if(e<1.&&receiveShadow)sh=getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] );if(e>0.)sh=mix(sh,cityBaked(vCS),e);directLight.color*=sh;}`);
    f=f.replace('#include <lights_fragment_begin>',lb);
    f=f.replace('#include <lights_fragment_maps>',`#include <lights_fragment_maps>
{vec3 wn=inverseTransformDirection(normal,viewMatrix);vec3 am=cityAmb(wn);
#if defined( RE_IndirectDiffuse )
irradiance=am*${(o.amb||1.08).toFixed(2)};
#endif
#if defined( USE_ENVMAP ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV )
iblIrradiance=vec3(0.);
#endif
#if defined( RE_IndirectSpecular )
radiance*=clamp(dot(am,vec3(.333))*1.1,.15,1.2);
#endif
}`);
    f=f.replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*uGlow;\n#include <opaque_fragment>');
    s.fragmentShader=f};
  mat.customProgramCacheKey=()=>'city_'+key+(o.amb||'');mat.needsUpdate=true;return mat}
