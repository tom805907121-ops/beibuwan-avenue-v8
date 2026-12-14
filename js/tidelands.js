// West Bay surface study · all texturing generated in-engine. The original recording
// remains local: no photos, extracted material, tracking code or external service.
// A periodic four-channel geology atlas breaks up broad tones and microrelief
// separately. Its value noise is isotropic, unlike the old wind-driven sand bands.
import * as T from 'three';
export function coastAtlas(U){
 if(U.uScree)return;
 const N=1024,buf=new Uint8Array(N*N*4);
 let seed=5271803;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const layer=(M,c,gain)=>{
  const a=new Float32Array(M*M);for(let i=0;i<a.length;i++)a[i]=random()-.5;
  for(let y=0;y<N;y++){
   let v=y*M/N,j=v|0;v-=j;v*=v*(3-2*v);
   let n=j*M,d=((j+1)%M)*M;
   for(let x=0;x<N;x++){
    let u=x*M/N,i=u|0;u-=i;u*=u*(3-2*u);
    const l=(i+1)%M,b=a[n+i]+(a[n+l]-a[n+i])*u,w=a[d+i]+(a[d+l]-a[d+i])*u;
    const p=4*(y*N+x)+c;buf[p]=Math.max(0,Math.min(255,(buf[p]||128)+gain*(b+(w-b)*v)));
   }
  }
 };
 layer(7,0,180);layer(15,0,80);layer(37,0,44);layer(89,0,26);
 layer(31,1,151);layer(65,1,84);layer(152,1,65);layer(331,1,38);
 layer(161,3,146);layer(394,3,96);
 for(let i=0;i<buf.length;i+=4){
   buf[i+2]=(random()+random())*127.5;buf[i+3]=Math.min(255,Math.max(0,buf[i+3]+(random()-.5)*67));
 }
 const t=new T.DataTexture(buf,N,N);
 t.name='西湾 · 多尺度砂砾与风化';t.wrapS=t.wrapT=T.RepeatWrapping;
 t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
 t.anisotropy=4;t.needsUpdate=true;U.uScree={value:t};
}
// Keep tangent-space grain fixed to world metres, including when paths curve.
function paint(material,U,key,vars,base,rough,normal='',final=''){
 material.customProgramCacheKey=()=>'fcg8/'+key;
 material.onBeforeCompile=s=>{
   Object.assign(s.uniforms,U);
   s.vertexShader='varying vec3 scP; varying vec2 scUV;\n'+s.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nscP=position;scUV=uv;');
   s.fragmentShader='varying vec3 scP; varying vec2 scUV; uniform sampler2D uScree;\n'+vars+'\n'+s.fragmentShader
     .replace('#include <color_fragment>','#include <color_fragment>\n'+base)
     .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+rough)
     .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+normal)
     .replace('#include <opaque_fragment>',final+'\n#include <opaque_fragment>');
 };
 return material;
}
const slope=`
 vec3 scB=normalize(vec3(1.,0.,.26));
 vec3 scT=vec3(-scB.z,0.,scB.x);
 vec3 scFineNormal=mat3(viewMatrix)*(scB*(scGrain.a-.50)+scT*(scGrain.g-.48));
 normal=normalize(normal+scFineNormal*scRelief);
`;
export function beachFinish(m,U,tide){
 coastAtlas(U);m.map=null;
 return paint(m,U,'sand',tide,`
   vec2 scLoc=scP.xz;
   mat2 scRot=mat2(.815,.579,-.579,.815);
   vec4 scWash=texture2D(uScree,scLoc/83.);
   vec4 scMarl=texture2D(uScree,scRot*scLoc/21.37+scWash.rr*.088);
   vec4 scGrain=texture2D(uScree,scLoc/3.49+scMarl.rr*.021);
   vec4 scSpeck=texture2D(uScree,scRot*scLoc/1.92);
   float scEdge=-offshore(scLoc);
   float scWidth=texture2D(uCoast,vec2((scP.z+1024.5)/2048.,.5)).b*34.;
   float scTide=tidalBend(scLoc)-scEdge;
   float scDist=length(scP-cameraPosition);
   float scWetFront=scEdge+scWash.r*2.9+scMarl.g*.59+scGrain.r*.31;
   float scWet=1.-smoothstep(3.1,10.4,scWetFront);
   float scWrack=exp(-3.27*abs(scWetFront-7.46))*smoothstep(.22,.77,scMarl.r);
   float scShell=smoothstep(.71,.95,scSpeck.b)*smoothstep(.36,.65,scGrain.r);
   float scSilt=smoothstep(.22,.8,scWash.r*.7+scMarl.r*.58);
   float scPool=1.-smoothstep(.12,.33,scWash.r*.68+scMarl.r*.32);
   float scBack=1.-smoothstep(.12,1.97,scWidth-scEdge+scGrain.r*.47);
   float scDetail=1.-smoothstep(3.,32.,scDist);
   float scRelief=(.41-.23*scWet)*scDetail;
   float scFurrow=(scLoc.x+.43*scLoc.y)*25.+scMarl.r*14.5+scGrain.r*1.36;
   float scRipple=(sin(scFurrow)+.38*sin(scFurrow*2.+1.13))*(1.-smoothstep(.4,2.,fwidth(scFurrow)));
   vec3 scDry=mix(vec3(.68,.552,.382),vec3(.478,.362,.221),scSilt);
   vec3 scClay=mix(vec3(.267,.204,.141),vec3(.128,.113,.090),scSilt);
   vec3 scTone=mix(scDry,scClay,scWet);
   float scDots=(scSpeck.b-.5)*.48+(scGrain.a-.5)*.28+(scGrain.g-.5)*.19;
   diffuseColor.rgb=scTone*(.91+.17*scMarl.g+(scWash.g-.45)*.13+scDots+.046*scRipple*scDetail)
      *(1.-.41*scBack-.49*scWrack-.19*scPool*scWet)+vec3(.14,.136,.116)*scShell;
 `,`
   roughnessFactor=mix(.939,.388,scWet)+.076*(scSpeck.b-.5)-.098*scPool*scWet;
 `,slope,`
   vec3 scLook=normalize(cameraPosition-scP);
   float scGlancing=pow(1.-max(0.,scLook.y),3.);
   vec3 scSky=mix(vec3(.51,.68,.76),vec3(1.,.61,.31),uWarm);
   float scFlash=pow(max(0.,dot(scLook,reflect(-uLight,normalize(vec3(.047*(scGrain.g-.5),1.,.078*(scSpeck.a-.5)))))),75.);
   outgoingLight=mix(outgoingLight,scSky*(1.-uNight*.88),scWet*scWet*(.026+.28*scGlancing+.062*scPool));
   outgoingLight+=scSky*scFlash*scWet*.115*(1.-uNight*.86);
   if(scTide>-.82){
     float scLens=smoothstep(-.51,.19,scTide+.125*(scGrain.r-.5));
     vec3 scFoam=surge(vec3(scP.x,-1.4,scP.z),scTide);
     outgoingLight=mix(outgoingLight,scFoam,scLens);
   }
 `);
}
const mineral=`
 uniform float uNight,uWarm;
 float scJoint(vec2 q,float width){
   vec2 f=max(fwidth(q),vec2(.0001));
   vec2 tile=abs(fract(q+.5)-.5);
   vec2 a=(1.-smoothstep(vec2(width),width+f,tile))*(1.-smoothstep(.086,.59,f));
   return max(a.x,a.y);
 }
 float scVariation(vec2 id){return fract(52.982*(fract(dot(id,vec2(.06711056,.00583715)))));}
`;
export function hardFinish(m,U,kind){
 const run=kind==='track',stone=kind==='wall',floor=kind==='base';
 return paint(m,U,kind,mineral,`
   vec2 scLoc=${stone?'scUV*vec2(4.,3.16)':'scP.xz'};
   vec4 scMarl=texture2D(uScree,scLoc/24.3);
   vec4 scGrain=texture2D(uScree,scLoc/3.6);
   float scDetail=1.-smoothstep(7.,48.,length(scP-cameraPosition));
   float scRelief=.28*scDetail;
   float scSpot=scMarl.r*.52+scMarl.g*.48;
   float scWear=0.;
   ${run?`
     float scAcross=min(scUV.x,1.-scUV.x)*4.4;
     float scFade=max(.008,fwidth(scAcross));
     float scPaint=(1.-smoothstep(.017,.022+scFade,abs(scAcross-.113)))*(1.-smoothstep(.056,.24,scFade));
     float scRim=1.-smoothstep(.01,.083,scAcross);
     float scTape=smoothstep(.028,.067,abs(scAcross-.136))*smoothstep(.12,.64,scSpot);
     float scJoin=scJoint(vec2(scUV.x*3.,scUV.y*2.2),.0014)*.09;
     diffuseColor.rgb=mix(vec3(.232,.047,.049),vec3(.381,.098,.084),scSpot+.16*(scGrain.g-.5));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.824,.796,.672),scPaint*.94);
     diffuseColor.rgb*=.98-.13*scRim-.033*scTape-scJoin+.44*(scGrain.b-.50)+.17*(scGrain.a-.49);
     float scStride=exp(-7.4*abs(scAcross-.72))+.71*exp(-6.1*abs(scAcross-1.22));
     diffuseColor.rgb*=1.+.113*scStride*(.44+1.13*scMarl.r)-.08*scRim;
     scWear=.025*scTape+.14*scStride;
   `:`
     vec2 scStone=scLoc/${stone?'vec2(1.14,.48)':floor?'vec2(.83,.57)':'vec2(.923,.623)'};
     vec2 scCell=scStone;scCell.x+=.5*mod(floor(scCell.y),2.);
     float scLine=max(scJoint(scCell,.0046),scJoint(scStone*.167,.0014)*.49);
     float scVeins=texture2D(uScree,mat2(.738,.675,-.675,.738)*scLoc/7.11+scMarl.rr*.031).g;
     float scRandom=scVariation(floor(scCell))-.5;
     scWear=smoothstep(.26,.81,scSpot);
     diffuseColor.rgb*=1.+.145*scRandom+.23*(scSpot-.5)+.24*(scVeins-.5)+.41*(scGrain.b-.5)+.25*(scGrain.a-.5);
     float falloff=1.-smoothstep(.14,.48,scMarl.g+.14*scVeins);
     diffuseColor.rgb*=1.-.49*scLine-.166*falloff;
     ${floor?`
       float covered=1.-smoothstep(25.,34.,distance(scP.xz,vec2(-228.,105.)));
       float gallery=smoothstep(113.,130.,scP.z)*(1.-covered);
       diffuseColor.rgb*=1.-.23*gallery-.07*falloff;
     `:''}
     ${stone?`
       float scBasalt=1.-smoothstep(-1.37,-.60,scP.y+.25*(scMarl.r-.5)+.06*(scGrain.g-.5));
       diffuseColor.rgb*=mix(vec3(1.),vec3(.31,.382,.298),scBasalt);
     `:''}
   `}
 `,` roughnessFactor=clamp(.863-.22*scWear+.09*(scGrain.g-.5),.37,.94); `,slope);
}
// The built-in material still receives the game's directional/hemisphere lights.
export function canvasFinish(mat,U,tag){
 mat.customProgramCacheKey=()=>'fcg8/prop/'+tag;
 mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,U);
   s.vertexShader='varying vec3 strandP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nstrandP=position;');
   s.fragmentShader='varying vec3 strandP;uniform sampler2D uScree;uniform float uNight;\n'+s.fragmentShader
     .replace('#include <color_fragment>',`#include <color_fragment>
      vec2 uvS=strandP.xz+strandP.y*vec2(.219,.687);
      vec4 marble=texture2D(uScree,uvS/4.6);
      vec4 micro=texture2D(uScree,uvS/.719);
      vec4 dirt=texture2D(uScree,uvS/16.);
      float relief=length(strandP-cameraPosition);
      float fade=1.-smoothstep(3.,29.,relief);
      float thread=sin(dot(uvS,vec2(218.,71.)))*sin(dot(uvS,vec2(-71.,218.)));
      diffuseColor.rgb*=1.+.185*(dirt.r-.5)+.178*(marble.g-.5)+.30*(micro.b-.5)+.09*thread*(1.-smoothstep(.001,.013,max(fwidth(uvS.x),fwidth(uvS.y))));
      diffuseColor.rgb*=.78+.22*smoothstep(-.26,.63,strandP.y+${tag==='awning'?'1.24':'0.'});
      ${tag==='gallery'||tag==='awning'?'diffuseColor.rgb*=.88+.12*clamp(.36+marble.r,.1,1.);':''}
     `)
     .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor+.16*(marble.a-.5),.31,.97);
     `);
 };
}

export function copperFinish(mat,U,inside=false){
 return paint(mat,U,inside?'soffit':'patina',mineral,`
   vec2 panel=mat2(.878,.479,-.479,.878)*scP.xz;
   vec4 stain=texture2D(uScree,panel/13.3);
   vec4 spatter=texture2D(uScree,scP.xz/1.7);
   float scDetail=1.-smoothstep(5.,54.,length(scP-cameraPosition));
   float joints=scJoint(panel/(vec2(.332,2.63)),.009)*.84;
   float id=scVariation(floor(panel/vec2(.332,2.63)));
   diffuseColor.rgb*=.953+.124*id+.31*(stain.r-.5)+.28*(spatter.b-.5)+.18*(stain.g-.5)-joints*.49;
 `,` roughnessFactor=clamp(.66+.14*stain.g+.11*spatter.r,.42,.94); `, '',inside?`
   outgoingLight+=diffuseColor.rgb*(.34-.19*uNight);
 `:'');
}

