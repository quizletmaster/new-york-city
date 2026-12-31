// Lets ordinary three.js materials use the light the city worked out for itself: baked sun shadow far from the player, canyon light in the shade.
import * as THREE from 'three';
const VS='uniform mat4 uSM;varying vec3 vCW;varying vec3 vCS;\n';
// inside a room the city's light does not count
export const INSIDE={on:{value:0},amb:{value:new THREE.Color('#ffffff')}};
export function cityLit(mat,city,o={}){
  const U=city.uniforms,prev=mat.onBeforeCompile,key=mat.customProgramCacheKey?mat.customProgramCacheKey():'',V=city.volume;
  mat.onBeforeCompile=(s,r)=>{if(prev)prev.call(mat,s,r);for(const k of['uSM','tS','tV','tS0','uSM0','uSF','uDay','uSkyA','uNight','tN','tO'])s.uniforms[k]=U[k];s.uniforms.uIn=INSIDE.on;s.uniforms.uInA=INSIDE.amb;s.uniforms.uGlow=mat.userData.glow||(mat.userData.glow={value:0});
    s.vertexShader=VS+s.vertexShader.replace('#include <fog_vertex>',`#include <fog_vertex>
{vec4 cw=vec4(transformed,1.);
#ifdef USE_INSTANCING
cw=instanceMatrix*cw;
#endif
cw=modelMatrix*cw;vCW=cw.xyz;vCS=(uSM*vec4(cw.xyz+vec3(0.,.042,0.),1.)).xyz*.5+.5;}`);
    let f=s.fragmentShader;
    f=f.replace('#include <common>',`#include <common>
precision highp sampler3D;precision highp sampler2DShadow;uniform sampler2DShadow tS;uniform sampler3D tV;uniform float uGlow;uniform float uIn;uniform vec3 uInA;varying vec3 vCW;varying vec3 vCS;uniform sampler2DShadow tS0;uniform mat4 uSM0;uniform float uSF;uniform vec3 uDay;uniform vec3 uSkyA;uniform float uNight;uniform sampler3D tN;uniform sampler3D tO;
float cityBaked1(sampler2DShadow m,vec3 s){if(any(lessThan(s,vec3(.002)))||any(greaterThan(s,vec3(.998))))return 1.;s.z-=.0003;vec2 o=vec2(.85,.35)/float(textureSize(m,0).x);return .5*(texture(m,s+vec3(o.x,o.y,0.))+texture(m,s+vec3(-o.x,-o.y,0.)));}
float cityBaked(vec3 s){if(uIn>.5)return 1.;float b=cityBaked1(tS,s);if(uSF<1.)b=mix(cityBaked1(tS0,(uSM0*vec4(vCW+vec3(0.,.042,0.),1.)).xyz*.5+.5),b,uSF);return b;}
// lamps, signs and shop windows, with the side they shine from
vec3 cityLamps(vec3 n){vec3 p=vCW+n*.3;vec3 q=vec3((p.x-(${V.x}.))/${V.w}.,log2(1.+max(p.y,0.)*.25)/3.46,(p.z-(${V.z}.))/${V.d}.);vec3 c=texture(tN,q).rgb,d=texture(tO,q).xyz*2.-1.;return c*1.35*(max(dot(n,d),0.)*.92+max(1.-length(d),0.)*.25+.20)+vec3(.080,.086,.105);}
vec3 cityAmb(vec3 n){if(uIn>.5)return uInA*(.72+.34*n.y);vec3 p=vCW+n*1.2;vec4 c=texture(tV,vec3((p.x-(${V.x}.))/${V.w}.,log2(1.+max(p.y,0.)*.25)/5.8,(p.z-(${V.z}.))/${V.d}.)); vec3 r=c.rgb*uDay+c.a*uSkyA;r*=.90+.26*n.y;if(uNight>0.)r+=cityLamps(n)*uNight;return r;}`);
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
radiance*=uIn>.5?clamp(dot(am,vec3(.333))*1.1,.15,1.2):mix(clamp(dot(am,vec3(.333))*1.1,.15,1.2),1.15,uNight);
#endif
}`);
    f=f.replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*uGlow;\n#include <opaque_fragment>');
    s.fragmentShader=f};
  mat.customProgramCacheKey=()=>'city_'+key+(o.amb||'');mat.needsUpdate=true;return mat}
