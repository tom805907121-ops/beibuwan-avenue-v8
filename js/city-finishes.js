import * as T from 'three';

// The windows use a cheap parallax proxy in local shop coordinates: the
// pavement/awning band and opposite street silhouette, no real-world imagery.
const shared=/*glsl*/`
uniform sampler2D cityMineral;uniform float cityDay,cityDusk;
varying vec3 fitLocal;varying vec3 fitNormal;
float shopAO(vec2 uv,vec2 radius,float blur){return 1.-smoothstep(0.,blur,length(max(abs(uv)-radius,vec2(0.))));}
`;
function coat(m,label,mineral,day,dusk,patch){
 if(!m||m.userData.cityFinish)return;
 const old=m.onBeforeCompile,key=m.customProgramCacheKey();
 m.userData.cityFinish=label;
 m.customProgramCacheKey=()=>key+'-fit-'+label;
 m.onBeforeCompile=function(s,r){
  old.call(this,s,r);
  s.uniforms.cityMineral=mineral;s.uniforms.cityDay=day;s.uniforms.cityDusk=dusk;
  s.vertexShader='varying vec3 fitLocal;varying vec3 fitNormal;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfitLocal=position;fitNormal=normal;');
  s.fragmentShader=shared+s.fragmentShader;
  patch(s);
 };m.needsUpdate=true;
}
const interior=/*glsl*/`
 vec3 l=fitLocal;
 vec3 surfaceDir=abs(normalize(fitNormal));
 vec2 faceUV=surfaceDir.y>.7?l.zx:vec2(surfaceDir.x>.7?l.z:l.x,l.y);
 bool isSeafood=l.z>10.89;
 float west=abs(l.z-(isSeafood?11.08:2.78)),east=abs(l.z-(isSeafood?18.92:10.22));
 float sidewall=min(west,east),rear=abs((isSeafood?6.91:6.31)-l.x);
 float corner=min(sidewall,rear);
 vec3 mineral=texture2D(cityMineral,faceUV*.467).rgb;
 vec3 broad=texture2D(cityMineral,faceUV*.154).rgb;
 float wood=(1.-smoothstep(1.02,1.24,l.y))*step(.18,l.y);
 float stone=(1.-step(.189,l.y))*surfaceDir.y;
 float paint=step(1.28,l.y)*(1.-step(.16,corner));
 vec2 grainUV=faceUV*vec2(.35,4.9);
 grainUV.y+=.107*(broad.g-.5)+.046*cos(4.7*grainUV.x+.55*grainUV.y);
 vec3 woodline=texture2D(cityMineral,grainUV).rgb;
 float ring=.5+.5*cos(11.36*grainUV.y+3.51*woodline.g+3.47*broad.g);
 float sealed=1.+.19*(mineral.r-.5)+.29*(mineral.g-.5)+.17*(broad.g-.5);
 float grain=.917+.132*ring+.38*(woodline.g-.5)+.206*(mineral.r-.5);
 float tint=mix(sealed,grain,wood);
 float yBottom=smoothstep(.08,.315,l.y);
 float rain=paint*.12*max(.0,.84-mineral.g)*(1.-smoothstep(1.24,1.94,l.y));
 diffuseColor.rgb*=vec3(1.,.996,.986)*(tint-rain);
 float plateDist=length(vViewPosition);
 float farCoat=smoothstep(18.,74.,plateDist);
 float against=1.-.252*(1.-smoothstep(.0,.38,abs(l.y-3.116)))*(1.-surfaceDir.y);
 against*=1.-.36*(1.-smoothstep(.0,.188,corner))*surfaceDir.y;
 against*=mix(.658,1.,yBottom+stone*(1.-yBottom));
 float border=min(sidewall,rear);
 float roomFade=smoothstep(-1.49,1.2,l.x);
 float ceilingShade=surfaceDir.y*(1.-smoothstep(.0,.65,abs(l.y-3.12)));
 float roomAO=1.-roomFade*(.165+.074*ceilingShade+.05*smoothstep(2.4,5.5,l.x));
 float soffit=1.-smoothstep(.0,.20,abs(l.y-1.064));
 float fascia=step(3.15,l.x)*step(l.x,5.68);
 float downwash=(1.-smoothstep(.0,.6,sidewall))*smoothstep(1.12,1.95,l.y);
 vec3 roomTone=mix(vec3(.88,.913,.982),vec3(.975,.956,.9),smoothstep(-.5,5.,l.x));
 float overhang=1.-smoothstep(-2.8,-.65,l.x);
 vec3 passage=mix(vec3(.86,.85,.84),vec3(1.),overhang);
`;
const shade=/*glsl*/`
 float ao=(against*roomAO);
 ao*=1.-soffit*.142*(1.-surfaceDir.y)*fascia;
 ao*=1.-.13*downwash;
 if(l.x>0.&&l.y<3.12){
   vec2 floorUV=l.xz;
   float floorShade=shopAO(floorUV-vec2(3.82,3.942),vec2(.518,1.085),.395)+
    shopAO(floorUV-vec2(5.936,6.75),vec2(.444,2.688),.315)+
    shopAO(floorUV-vec2(5.20,15.72),vec2(.565,2.951),.532);
   float kick=.23*floorShade*stone;
   float lightWell=smoothstep(.52,1.55,abs(l.z-(isSeafood?15.:5.35)));
   float falloff=1.-smoothstep(-.2,4.53,l.x);
   kick+=stone*lightWell*falloff*.201;
   float posterShadow=shopAO(vec2(l.x-4.427,l.y-1.913),vec2(.689,.749),.097)+
    shopAO(vec2(l.x-2.817,l.y-1.752),vec2(.546,.704),.094);
   kick+=posterShadow*.248*(1.-smoothstep(.0,.051,west))*surfaceDir.z*(isSeafood?0.:1.);
   float menuShadow=shopAO(vec2(l.z-15.24,l.y-2.007),vec2(2.613,.567),.122);
   kick+=menuShadow*.285*(1.-smoothstep(.0,.081,rear))*surfaceDir.x*(isSeafood?1.:0.);
   float shelving=shopAO(vec2(l.z-12.054,l.y-1.924),vec2(.404,.583),.281)
     +shopAO(vec2(l.z-18.377,l.y-1.924),vec2(.413,.578),.28);
   kick+=shelving*.218*(1.-smoothstep(.0,.112,rear));
   ao*=1.-min(.43,kick);
 }
 float hot=exp(-3.51*pow(abs(l.x-2.8)*.49,2.0));
 float sunSpill=(1.-smoothstep(-.6,3.12,l.x))*(.12+.211*cityDay);
 vec3 wash=(mix(roomTone,passage,1.-roomFade)*ao);
 vec3 ceilingLight=vec3(1.,.864,.674)*(.036+.055*ceilingShade)*hot;
 vec3 coatColor=(outgoingLight+diffuseColor.rgb*(ceilingLight+sunSpill*vec3(.73,.84,.938)))*wash;
 float fres=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
 float gloss=wood*.024+stone*.08+.025*paint;
 coatColor+=vec3(.845,.824,.755)*(gloss*fres+step(.4,stone)*.015*hot);
 // Countertop contact along the lip and under the baskets. No global exposure changes.
 outgoingLight=mix(coatColor,outgoingLight,farCoat*.72);
`;
function finishShop(s){
 s.fragmentShader=s.fragmentShader
 .replace('#include <color_fragment>','#include <color_fragment>\n'+interior)
 .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   roughnessFactor=clamp(.795+.11*(mineral.g-.5)-.103*wood-.24*stone+.05*paint,.42,.96);`)
 .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   vec2 tooth=vec2(dFdx(tint),dFdy(tint));normal=normalize(normal+vec3(tooth*.144,0.));`)
 .replace('#include <opaque_fragment>',shade+'\n#include <opaque_fragment>');
}
function glazing(s){
 s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
  vec3 V=normalize(vViewPosition);
  vec3 R=normalize(inverseTransformDirection(reflect(-V,normal),viewMatrix));
  float fres=pow(1.-clamp(dot(normal,V),0.,1.),3.0);
  vec2 at=vec2(dot(R.xz,vec2(.32,.945)),R.y)/(.29+abs(dot(R.xz,vec2(.945,-.32))));
  float sh=texture2D(cityMineral,vec2(at.x*.57,.67)).g-.5;
  float crown=1.-smoothstep(.018,.059,at.y-.122-sh*.64);
  float pavement=1.-smoothstep(-.15,-.057,at.y);
  vec3 env=mix(vec3(.45,.69,.835),vec3(.89,.557,.316),cityDusk);
  env=mix(env,vec3(.078,.168,.139),crown);
  env=mix(env,vec3(.233,.257,.26),pavement);
  env*=.31+.93*cityDay;
  float line=.5+.5*cos(23.*at.x+2.);
  float LED=(1.-smoothstep(.003,.018,abs(at.y-.473)))*(.62+.25*line);
  vec3 glow=vec3(.16,.251,.27)*(.1+.27*fres);
  outgoingLight=env*(.55+.74*fres)+glow+vec3(1.,.91,.747)*LED*.59;
  diffuseColor.a=clamp(.165+.41*fres+.135*LED+.068*line,.12,.56);
  #include <opaque_fragment>`);
}
// Rounded bullnose. Corners wrap 32 real facets around each slab instead of
// using a flat edge stripe; thin steel inlay below catches the room light.
function bullnose(x,y,z,w,h,d,r,material,parent,name,show){
 const g=new T.BoxGeometry(w,h,d,8,8,8);
 const p=g.attributes.position,n=g.attributes.normal,t=new T.Vector3(),q=new T.Vector3(),a=new T.Vector3(w/2-r,h/2-r,d/2-r),mn=a.clone().negate();
 for(let i=0;i<p.count;i++){
   t.fromBufferAttribute(p,i);
   for(const axis of ['x','y','z']){
     const center=a[axis],value=t[axis],u=Math.abs(value)/(center+r);
     t[axis]=Math.sign(value)*(u<=.5?u*2*center:center+r*(u-.5)*2);
   }
   q.copy(t).clamp(mn,a);t.sub(q).normalize();
   n.setXYZ(i,t.x,t.y,t.z);
   q.addScaledVector(t,r);p.setXYZ(i,q.x+x,q.y+y,q.z+z);
 }
 const m=new T.Mesh(g,material);m.name=name;parent.add(m);m.updateWorldMatrix(true,false);g.computeBoundingBox();
 const bounds=g.boundingBox.clone().applyMatrix4(m.matrixWorld);
 show.push((cam,f,k)=>{m.visible=bounds.distanceToPoint(cam)<44*k&&f.intersectsBox(bounds);});
}
export function fitOut({world,shopAnchor:a},stats,show,tex,low){
 const day={value:.67},dusk={value:1};
 const update=()=>{day.value=world.mode==='day'?1:world.mode==='night'?.035:.60;dusk.value=world.mode==='sunset'?1:0;};
 show.push(update);update();
 const coatPart=(m,key,op)=>coat(m,key,tex,day,dusk,op);
 stats.finishes={interior:0,glass:0,sign:0,cladding:0};
 const fit=stats.finishes;
 for(const m of a.children){
   if(!m.isMesh)continue;
   const g=m.geometry,v=m.material;
   if(v?.isMeshStandardMaterial&&v.transparent&&v.opacity===.20){
     coatPart(v,'store-glass',glazing);fit.glass++;continue;
   }
   if(v?.isMeshStandardMaterial&&v.vertexColors&&!v.map){
      g.computeBoundingBox();const b=g.boundingBox;
      if(b.min.z>=2.0&&b.max.z>18&&b.max.x>6&&b.max.y<5.6){
        coatPart(v,'interior',finishShop);fit.interior++;
      }else if(b.max.z>=7&&b.max.y>2.5){
        coatPart(v,'exterior',s=>{
         s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
           #include <color_fragment>
           vec2 q=vec2(fitLocal.z+fitLocal.x,fitLocal.y);
           vec3 mineral=texture2D(cityMineral,q*vec2(.59,.28)).rgb;
           float foot=1.-smoothstep(.15,.69,fitLocal.y);
           float eave=1.-smoothstep(.08,.66,abs(3.33-fitLocal.y));
           diffuseColor.rgb*=(.984+.32*(mineral.g-.5)+.16*(mineral.r-.5))*(1.-.19*eave-.27*foot);`);
        });fit.cladding++;
      }
   }
   if(v?.isMeshBasicMaterial&&v.map&&m.position.y>2.55&&m.position.x<0){
      coatPart(v,'fascia',s=>{
       s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 st=vMapUv;
        float shade=(.77+.185*smoothstep(.0,.194,min(st.y,1.-st.y)));
        float lamp=(.55+.45*cos(18.82*st.x))*(1.-smoothstep(.0,.81,1.-st.y));
        diffuseColor.rgb*=mix(.79+.24*lamp,shade,cityDay);`);
      });fit.sign++;
   }
 }
 for(const group of a.children){
   if(!group.name.startsWith('城市构件'))continue;
   if(group.name.endsWith('冷柜玻璃')){coatPart(group.children[0].material,'cold-glass',glazing);fit.glass++;}
   if(/陈列|雨檐/.test(group.name))coatPart(group.children[0].material,'hardware',s=>{
      s.fragmentShader=s.fragmentShader
       .replace('#include <color_fragment>',`
          #include <color_fragment>
          vec2 fuv=vec2(fitLocal.z+fitLocal.x*.84,fitLocal.y);
          vec3 fibres=texture2D(cityMineral,fuv*vec2(.86,7.21)).rgb;
          float steelTone=1.-smoothstep(.035,.13,abs(diffuseColor.b-diffuseColor.r));
          float low=1.-smoothstep(.1,.65,fitLocal.y);
          diffuseColor.rgb*=mix(.74+.406*fibres.g+.157*fibres.r,.728+.439*fibres.r,steelTone)*(1.-low*.125);`)
       .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
          roughnessFactor=mix(.688,.397,steelTone)+.081*(fibres.g-.5);`)
       .replace('#include <opaque_fragment>',`
          float f=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.52);
          outgoingLight+=vec3(.64,.742,.828)*f*.115*steelTone;
          #include <opaque_fragment>`);
   });
 }
 const wood=new T.MeshStandardMaterial({color:0xb57949,roughness:.44});
 const slate=new T.MeshStandardMaterial({color:0xd3c9b6,roughness:.49});
 for(const [m,t] of [[wood,'grain'],[slate,'quartz']]){
   coatPart(m,t,s=>{
     s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
       #include <color_fragment>
       vec2 coords=vec2(fitLocal.z+fitLocal.y*.41,fitLocal.x+fitLocal.y);
       vec3 stain=texture2D(cityMineral,coords*.388).rgb;
       float bump=.04*sin(7.3*coords.x)+.026*(stain.g-.5);
       vec3 grain=texture2D(cityMineral,vec2(.375*coords.x,(coords.y+bump)*6.)).rgb;
       float wood=.62+.61*grain.g+.19*(grain.b-.5)+.13*(stain.r-.5);
       float stone=.99+.47*(stain.r-.5)+.36*(stain.g-.5)-.51*max(0.,.47-stain.b);
       float upper=smoothstep(0.,1.,fitNormal.y);
       float c= ${t==='grain'?'wood':'stone'};
       float shade=0.;
       if(fitLocal.z<6.){
        shade+=shopAO(fitLocal.xz-vec2(3.46,4.738),vec2(.073,.244),.076);
        shade+=shopAO(fitLocal.xz-vec2(3.43,4.244),vec2(.112,.088),.079);
        shade+=shopAO(fitLocal.xz-vec2(3.669,3.887),vec2(.129,.165),.097);
        shade+=shopAO(fitLocal.xz-vec2(3.405,3.465),vec2(.126,.130),.084);
        shade+=shopAO(fitLocal.xz-vec2(3.613,3.135),vec2(.097,.091),.117);
        shade+=shopAO(fitLocal.xz-vec2(3.919,3.281),vec2(.087,.222),.094);
       }else if(fitLocal.x>4.4){
        float offset=clamp(floor((fitLocal.z-13.25)/.69+.5),0.,5.);
        shade+=shopAO(fitLocal.xz-vec2(4.958,13.25+offset*.69),vec2(.229,.268),.064);
        shade+=shopAO(fitLocal.xz-vec2(5.153,12.918),vec2(.179,.188),.082);
        shade+=shopAO(fitLocal.xz-vec2(5.169,17.813),vec2(.197,.175),.088);
       }else{
        float z=fitLocal.z<15.?12.56:17.55;
        shade=shopAO(fitLocal.xz-vec2(2.823,z-.37),vec2(.088,.089),.077)
         +shopAO(fitLocal.xz-vec2(2.463,z+.398),vec2(.161,.091),.089);
       }
       diffuseColor.rgb*=c*(.76+.195*upper)*(1.-.374*min(1.,shade)*upper);`)
       .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
         normal=normalize(normal+vec3(dFdx(c),dFdy(c),0.)*.099);`)
       .replace('#include <opaque_fragment>',`
         float f=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.41);
         outgoingLight+=vec3(1.,.89,.76)*(.092*f+.016*upper);
         #include <opaque_fragment>`);
   });
 }
 const inox=new T.MeshStandardMaterial({color:0xb5c3c6,metalness:.41,roughness:.32});
 bullnose(3.73,1.089,3.95,1.135,.082,2.282,.028,wood,a,'木质收银台',show);
 bullnose(5.12,1.128,15.70,1.225,.143,6.12,.032,slate,a,'石英台面',show);
 bullnose(5.12,1.06,15.70,1.21,.033,6.11,.013,inox,a,'不锈钢踢边',show);
 for(const z of [12.56,17.55])bullnose(2.49,.78,z,1.296,.102,1.376,.021,wood,a,'餐桌包边',show);
}

