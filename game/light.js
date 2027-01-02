// Lets ordinary three.js materials use the light the city worked out for itself: baked sun shadow far from the player, canyon light in the shade.
import * as THREE from 'three';
const VS='uniform mat4 uSM;varying vec3 vCW;varying vec3 vCS;\n';
// inside a room the city's light does not count
export const INSIDE={on:{value:0},amb:{value:new THREE.Color('#ffffff')}};
export function cityLit(mat,city,o={}){
  if(!mat.userData.wx)mat.userData.wx={value:new THREE.Vector2(...(o.wx||(o.back?[0,0]:[1,1])))};if(o.back)mat.userData.back=1; // how much snow stays on it, how wet it gets
  const U=city.uniforms,prev=mat.onBeforeCompile,key=mat.customProgramCacheKey?mat.customProgramCacheKey():'';
  mat.onBeforeCompile=(s,r)=>{if(prev)prev.call(mat,s,r);for(const k in city.local)s.uniforms[k]=city.local[k];for(const k of['uSM','tS','tS0','uSM0','uSF','uDay','uSkyA','uNight','uWx','tC','uOv','tL','tSb','uSMb'])s.uniforms[k]=U[k];s.uniforms.uWm=mat.userData.wx;s.uniforms.uIn=INSIDE.on;s.uniforms.uInA=INSIDE.amb;s.uniforms.uGlow=mat.userData.glow||(mat.userData.glow={value:0});
    s.vertexShader=VS+s.vertexShader.replace('#include <fog_vertex>',`#include <fog_vertex>
{vec4 cw=vec4(transformed,1.);
#ifdef USE_INSTANCING
cw=instanceMatrix*cw;
#endif
cw=modelMatrix*cw;vCW=cw.xyz;vCS=(uSM*vec4(cw.xyz+vec3(0.,.042,0.),1.)).xyz*.5+.5;}`);
    let f=s.fragmentShader;
    f=f.replace('#include <common>',`#include <common>
precision highp sampler3D;precision highp sampler2DShadow;uniform sampler2DShadow tS;uniform sampler3D tV;uniform float uGlow;uniform float uIn;uniform vec3 uInA;varying vec3 vCW;varying vec3 vCS;uniform sampler2DShadow tS0;uniform mat4 uSM0;uniform float uSF;uniform vec3 uDay;uniform vec3 uSkyA;uniform float uNight;uniform sampler3D tN;uniform sampler3D tO;uniform vec4 uWx;uniform sampler2D tC;uniform vec2 uWm;uniform float uOv;uniform sampler2D tL;uniform sampler2DShadow tSb;uniform mat4 uSMb;uniform vec4 uVx;uniform float uFar;
${city.glslBay}
float cityBaked1(sampler2DShadow m,vec3 s){if(any(lessThan(s,vec3(.002)))||any(greaterThan(s,vec3(.998))))return 1.;s.z-=.0003;vec2 o=vec2(.85,.35)/float(textureSize(m,0).x);return .5*(texture(m,s+vec3(o.x,o.y,0.))+texture(m,s+vec3(-o.x,-o.y,0.)));}
float cityBaked(vec3 s){if(uIn>.5)return 1.;if(vCW.z>103.)return cityBaked1(tSb,(uSMb*vec4(vCW+vec3(0.,.06,0.),1.)).xyz*.5+.5);float b=cityBaked1(tS,s);if(uSF<1.)b=mix(cityBaked1(tS0,(uSM0*vec4(vCW+vec3(0.,.042,0.),1.)).xyz*.5+.5),b,uSF);return b;}
// lamps, signs and shop windows, with the side they shine from
vec3 cityLamps(vec3 n){vec3 p=vCW+n*.3;vec3 q=vec3((p.x-uVx.x)/uVx.z,log2(1.+max(p.y,0.)*.25)/3.46,(p.z-uVx.y)/uVx.w);vec3 c=texture(tN,q).rgb,d=texture(tO,q).xyz*2.-1.;return c*1.35*(max(dot(n,d),0.)*.92+max(1.-length(d),0.)*.25+.20)+vec3(.080,.086,.105);}
vec3 cityAmb(vec3 n){if(uIn>.5)return uInA*(.72+.34*n.y);vec3 p=vCW+n*1.2;vec4 c=texture(tV,vec3((p.x-uVx.x)/uVx.z,log2(1.+max(p.y,0.)*.25)/5.8,(p.z-uVx.y)/uVx.w)); float by=smoothstep(104.5,112.,vCW.z)*(1.-uFar);if(by>0.)c=mix(c,openAir(vCW,vec3(0.,.3,0.)),by);vec3 r=c.rgb*uDay+c.a*uSkyA;r*=(.90+.26*n.y)*(1.+.55*uOv*(1.-uNight))*(1.+uWx.w*.34*(.55-.45*n.y));if(uNight>0.)r+=(by>0.?mix(cityLamps(n),shoreLamps(vCW,n)+bridgeLamps(vCW,n)+vec3(.080,.086,.105),by):cityLamps(n))*uNight;return r;}`);
    // sunshine: the live shadow close to the player, the baked one outside it
    let lb=THREE.ShaderChunk.lights_fragment_begin;const m=lb.match(/directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap[^;]+;/);
    if(m)lb=lb.replace(m[0],`{vec3 q=vDirectionalShadowCoord[ i ].xyz/vDirectionalShadowCoord[ i ].w;vec2 a=abs(q.xy-.5);float e=smoothstep(.40,.48,max(a.x,a.y))*(1.-uIn);float sh=1.;if(e<1.&&receiveShadow)sh=getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] );if(vCW.z>103.)sh=min(sh,cityBaked(vCS));if(e>0.)sh=mix(sh,cityBaked(vCS),e);directLight.color*=sh;}`);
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
    // rain makes it darker and shiny, snow lies on whatever points up under the open sky
    f=f.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
if(uIn<.5&&uWx.x+uWx.y+uWx.z+uWx.w>.002){vec2 wu=(vCW.xz-vec2(-104.,-300.))/vec2(438.,404.);float wt=texture2D(tC,wu).r-4.,wo=1.-smoothstep(.3,.7,wt-vCW.y);if(vCW.z>103.)wo=1.-smoothstep(.25,.5,underDeck(vCW));vec3 wn1=inverseTransformDirection(normal,viewMatrix);
 float wh=fract(sin(dot(floor(vCW.xz*31.+vCW.y*17.),vec2(12.98,78.23)))*43758.5),wm=.5+.5*sin(vCW.x*23.+vCW.z*9.)*sin(vCW.z*19.-vCW.y*13.),wd=${o.back?'uWm.x':'uWx.w*uWm.x'},ws=smoothstep(.30+.30*wm,.52+.30*wm,wn1.y*(.55+.75*wd))*smoothstep(0.,.25,wd-.10*wh)*wo,ww=${o.back?'uWm.y':'max(uWx.z*uWm.y,uWx.x*uWm.y)*wo'};
 diffuseColor.rgb*=1.-.30*ww;
#ifdef STANDARD
 roughnessFactor=mix(roughnessFactor,min(roughnessFactor,.30),ww*.8);roughnessFactor=mix(roughnessFactor,.95,ws);metalnessFactor*=1.-ws;
#endif
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.885,.892,.905)*(.92+.08*wh)*(1.-.24*uOv),ws);}`);
    f=f.replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*uGlow;\n#include <opaque_fragment>');
    s.fragmentShader=f};
  mat.customProgramCacheKey=()=>'city_'+key+(o.amb||'')+(o.back?'b':'');mat.needsUpdate=true;return mat}
