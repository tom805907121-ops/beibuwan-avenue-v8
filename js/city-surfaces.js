import * as T from 'three';

// Original tileable RGB data: aggregate, weathering field, fine seal/cut mask.
// One texture object, with a neutral fallback until decode. Geometry, signage
// and the existing night/fog shaders are not dependent on texture success.
function mineralPack(low,stats){
  const neutral=new T.DataTexture(new Uint8Array([128,128,143,255]),1,1);
  neutral.needsUpdate=true;
  const mineral={value:neutral},ready=new Promise(resolve=>{
    new T.TextureLoader().load('./data/city-v8/mineral.webp',t=>{
      t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=low?2:4;
      t.colorSpace=T.NoColorSpace;mineral.value=t;neutral.dispose();stats.texture='mineral';resolve();
    },undefined,()=>{stats.texture='neutral';resolve();});
  });
  return {mineral,ready};
}
const position=/* glsl */`
  vec4 cityLoc=vec4(transformed,1.);
  #ifdef USE_INSTANCING
    cityLoc=instanceMatrix*cityLoc;
  #endif
  cityPoint=(modelMatrix*cityLoc).xyz;
  #include <project_vertex>
`;
function surface(m,key,mineral,patch){
  if(!m||m.userData.citySurface)return;
  m.userData.citySurface=key;
  const prev=m.onBeforeCompile,tag=m.customProgramCacheKey();
  m.customProgramCacheKey=()=>tag+'-city-8-'+key;
  m.onBeforeCompile=function(s,r){
    prev.call(this,s,r);
    s.uniforms.cityMineral=mineral;
    s.vertexShader='varying vec3 cityPoint;\n'+s.vertexShader.replace('#include <project_vertex>',position);
    s.fragmentShader='uniform sampler2D cityMineral; varying vec3 cityPoint;\n'+s.fragmentShader;
    patch(s);
  };m.needsUpdate=true;
}
const roadGlsl=/*glsl*/`
    vec2 streetUV=cityPoint.xz;
    vec3 cityFine=texture2D(cityMineral,streetUV*.25).rgb-.5;
    vec3 cityBig=texture2D(cityMineral,vec2(streetUV.x+streetUV.y*.31,streetUV.y-streetUV.x*.31)/16.16).rgb;
    float cityPaint=smoothstep(.135,.33,diffuseColor.g);
    float cityClose=1.-smoothstep(11.,64.,length(vViewPosition));
    float rub=abs(abs(fract(vMapUv.x*CITY_LANES+.023*(cityBig.g-.5))-.5)-.207);
    float tire=(1.-smoothstep(.02,.125,rub))*(.75+.25*cityClose);
    float side=1.-smoothstep(.001,.023,min(vMapUv.x,1.-vMapUv.x));
    float crack=clamp(.39-cityBig.b,0.,.34)*cityClose;
    float age=(1.+cityFine.r*.61+(cityBig.g-.5)*.47-tire*(.11+.125*cityBig.g)-.285*side-crack*.95);
    vec3 aggregate=diffuseColor.rgb*vec3(.65,.745,.855)*age;
    diffuseColor.rgb=mix(aggregate,diffuseColor.rgb*(.985+.22*cityFine.r-.9*crack),cityPaint);
`;
function road(m,key,n,pack,low){
  surface(m,key,pack,s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+roadGlsl.replace('CITY_LANES',n.toFixed(1)))
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor-.068-.108*tire+.110*cityFine.r+.068*cityBig.g,.56,1.);
      `);
    if(!low)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      vec2 gritDeriv=vec2(dFdx(cityFine.r),dFdy(cityFine.r));
      normal=normalize(normal+vec3(gritDeriv*.064*cityClose,0.));`);
  });
}
function canopy(m,palm,pack,low){
  surface(m,palm?'frond':'leaf',pack,s=>{
    if(!low)s.vertexShader=s.vertexShader.replace('vec4 cityLoc=vec4(transformed,1.);',`
      #ifdef USE_INSTANCING
        float citySeed=dot(instanceMatrix[3].xz,vec2(.53,.84));
        vec2 f=transformed.xz-vec2(${palm?'.38':'0.'},0.);
        float amt=smoothstep(.66,${palm?'3.4':'2.0'},length(f));
        transformed.y+=amt*(.235*sin(citySeed+dot(f,vec2(.89,.63)))+.12*cos(citySeed+f.y*1.98));
        transformed.xz+=amt*f*(.045*cos(citySeed+f.x*.91));
      #endif
      vec4 cityLoc=vec4(transformed,1.);`);
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 leafUV=cityPoint.xz+cityPoint.y*vec2(.67,-.89);
      vec3 leafG=texture2D(cityMineral,leafUV*.216).rgb;
      float sunlit=smoothstep(.1,.85,leafG.g);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.21,.71,.08))),.15);
      diffuseColor.rgb*=mix(vec3(.75,.78,.84),vec3(1.34,1.21,1.05),sunlit);
      diffuseColor.rgb+=vec3(.012,.013,.002)*sunlit;
      diffuseColor.rgb*=1.+(leafG.r-.5)*.45;
      diffuseColor.a=clamp(diffuseColor.a+(leafG.r-.5)*.12,0.,1.);
    `);
  });
}
export function surfaces(o,low,stats){
  const {scene,world,roadMats:m,palmLeafMat,broadleafLeafMat,palmBarkMat,barkMat}=o;
  const {mineral:tex,ready}=mineralPack(low,stats);
  road(m.trunkRoadMat,'trunk',4,tex,low);road(m.majorRoadMat,'major',2,tex,low);
  road(m.minorRoadMat,'minor',1,tex,low);road(scene.getObjectByName('辅路与非机动车道')?.material,'service',2,tex,low);
  surface(m.sidewalkMat,'pavers',tex,s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 setts=texture2D(cityMineral,cityPoint.xz/4.57).rgb;
      diffuseColor.rgb*=vec3(.897,.879,.850)*(1.+.37*(setts.r-.5)+.39*(setts.g-.5)-.7*max(0.,.42-setts.b));
    `);
  });
  for(const stem of [barkMat,palmBarkMat])surface(stem,'cambium',tex,s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 scar=texture2D(cityMineral,vec2(cityPoint.x*.98+cityPoint.z*.77,cityPoint.y*.32)).rgb;
      diffuseColor.rgb*=mix(vec3(.5,.51,.44),vec3(.98,.91,.81),smoothstep(.15,1.43,cityPoint.y))*(.68+.47*scar.g+.24*scar.r);
    `);
  });
  canopy(palmLeafMat,true,tex,low);canopy(broadleafLeafMat,false,tex,low);
  for(const [i,mat] of world.facadeMats.entries())surface(mat,'render'+i,tex,s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      vec2 surfaceUV=vec2(cityPoint.x+cityPoint.z*.93,cityPoint.y);
      vec3 wall=texture2D(cityMineral,surfaceUV*vec2(.21,.042)).rgb;
      float baseDirt=1.-smoothstep(.3,2.5,cityPoint.y);
      float runoff=(1.-smoothstep(.23,.59,wall.g))*(1.-windowMask)*smoothstep(.69,1.,cell.y);
      diffuseColor.rgb*=1.+(.23*(wall.g-.5)+.17*(wall.r-.5)-.14*runoff-.18*baseDirt)*(1.-windowMask);
      vec2 pod=floor(vMapUv*uGrid);
      float occ=fract(sin(dot(pod,vec2(127.1,311.7)))*37.345);
      float shade=1.-smoothstep(.0,.018,cell.y-(.16+.51*occ));
      float blinds=shade*step(.62,occ)*windowMask*(1.-smoothstep(54.,142.,length(vViewPosition)));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.19,.166,.138),blinds*.52);
      roughnessFactor=mix(roughnessFactor,.365,windowMask*.8);
    `);
  });
  return {ready,tex};
}

