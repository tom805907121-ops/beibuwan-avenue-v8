import * as T from 'three';
import {kit} from './city-craft.js';

// Primary movie 02:03–02:21. Local orthogonal bridge stationing rather than
// guessed GIS: existing spline, collision planes and bridge elevation stay fixed.
function deckFinish(material,pack,kind){
 const old=material.onBeforeCompile,tag=material.customProgramCacheKey();
 material.customProgramCacheKey=()=>tag+'-deck-'+kind;
 material.onBeforeCompile=function(s,r){
   old.call(this,s,r);s.uniforms.deckPack=pack;
   s.vertexShader='varying vec3 deckPt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ndeckPt=position;');
   s.fragmentShader='uniform sampler2D deckPack;varying vec3 deckPt;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 deckUV=deckPt.xz+deckPt.y*vec2(.49,.105);
      vec3 fleck=texture2D(deckPack,deckUV*.357).rgb;
      vec3 apron=texture2D(deckPack,deckUV/12.03).rgb;
      float v8Age=.98+.392*(fleck.r-.5)+.32*(apron.g-.5);
      ${kind==='walk'?`
        float grate=smoothstep(.0,.47,abs(deckPt.z)-1.553);
        float check=abs(fract((deckPt.x+17.)/1.50)-.5)*2.;
        float heel=smoothstep(.947,.991,check);
        v8Age*=(1.-.294*grate-.158*heel);
        float shadow=(1.-smoothstep(.08,.62,abs(fract((deckPt.x+16.9+1.3)/2.6)-.5)*2.6));
        v8Age*=1.-.134*shadow;
      `:kind==='side'?`
        v8Age*=.88+.12*smoothstep(17.26,17.77,abs(deckPt.x));
      `:`
        v8Age*=mix(.724,1.,smoothstep(.05,.86,deckPt.y));
      `}
      diffuseColor.rgb*=v8Age;
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor+.177*(fleck.g-.5),.31,.98);
    `);
 };material.needsUpdate=true;
}
export function bridges(o,stats,show,tex){
 const {foot,arch,plaza}=o,stone=0x959a97,fog=0xb6c3c7,sky=0x6d94a6,iron=0x43535d,zinc=0xa6b3b8,ivory=0xf3ebd9;
 const web=kit(foot,'天桥承重和排水',stats,show,183);
 const tread=kit(foot,'栏杆、压条与踏步',stats,show,62);
 const bridge=kit(arch,'拱桥构造和慢行带',stats,show,293);
 const fix=kit(arch,'护栏、缆索卡箍与反光条',stats,show,77);
 const terrace=kit(plaza,'广场石基及泛光槽',stats,show,93);
 // Central and flanking bearings, full underside bracing and pipe sleeves.
 for(const s of [-1,1]){
   const y=5.444;
   for(const k of [-1,1]){
     const z=k*1.78;
     web.b(9.10*s,y+.12,z,18.2,.178,.172,iron);
     web.b(9.10*s,y+.02,z,18.2,.038,.285,0x9ba9b1);
     web.b(9.10*s,y+.203,z,18.2,.037,.283,0x86989f);
     for(const x of [3.6,7.2,10.8,14.4]){
        web.b(x*s,5.567,z,.136,.377,.293,zinc);
        web.rail([(x-1.78)*s,5.527,z],[(x+1.78)*s,5.527,-z],.116,.081,0x657881);
     }
   }
   for(const x of [-18.2,0,18.2]){
      web.b(x,5.139,s*1.316,.881,.081,1.038,iron);
      web.b(x,5.236,s*1.316,.941,.116,1.083,zinc);
      web.b(x,5.419,s*1.33,1.228,.046,1.364,0x6a818b);
      web.r(x,1.943,s*1.742,.097,3.289,.097,0x788189);
      web.r(x,4.457,s*1.742,.11,1.786,.11,0x788189);
      for(const u of [.684,2.023,3.672,4.721]){
        web.r(x,u,s*1.742,.163,.094,.163,zinc);
        web.b(x,u,s*1.665,.121,.091,.139,iron);
      }
   }
   web.b(0,6.517,s*1.987,37.86,.05,.079,0x454f58);
   web.b(0,6.534,s*1.899,37.86,.032,.042,0xedce84);
   web.b(0,7.63,s*2.057,37.961,.057,.097,0x688794);
   for(let j=0;j<14;j++){
     const x=-16.9+2.6*j;
     web.b(x,6.576,s*2.041,.165,.175,.217,zinc);
     web.b(x,6.685,s*2.263,.478,.108,.144,iron);
     for(const d of [-.176,.176])tread.r(x+d,6.746,s*2.271,.059,.051,.059,0xced3ca);
     tread.b(x,7.610,s*2.059,.153,.105,.081,zinc);
     tread.b(x,7.371,s*2.046,.047,.47,.037,iron);
   }
   for(let j=-22;j<=22;j++){
     const x=j*.836;
     tread.b(x,6.505,s*1.818,.738,.012,.103,0x64747f);
     for(let i=-2;i<=2;i++)tread.b(x+i*.127,6.517,s*1.821,.055,.014,.087,0x344145);
   }
   for(let i=0;i<34;i++){
      const x=19.6*s,z=2.05+.318*i,y=6.30-.181*i;
      tread.b(x,y+.099,z+.076,2.184,.01,.024,0x677174);
      tread.b(x,y+.101,z-.021,2.184,.01,.021,0x737e80);
      tread.b(x,y-.027,z+.163,2.209,.097,.012,0x818987);
      if(i%3===0)for(const d of [-1.056,1.056])tread.b(x+d,y+.121,z,.115,.064,.084,iron);
   }
   for(const x of [-9.5,8.5])for(const d of [-.047,.047])web.b(x+d,6.507,s*1.035,.027,.014,1.867,0x8a8983);
 }
 // Only the bay side uses the crimson pavement. A second thin sealing line
 // separates it from the black service ribbon, as in the 127-second aerial.
 for(const s of [-1,1]){
   // The jamb on the GLB parapet is y=1.275 m. Sleeve each existing
   // spindle into a base plate; sit the side reflectors on the crash plinth.
   bridge.b(s*17.25,.214,0,.192,.052,88,0x70797e);
   bridge.b(s*14.208,.286,0,.354,.198,87.97,0x859195);
   bridge.b(s*14.204,.375,0,.351,.014,87.95,0xa0abb1);
   for(let i=-43;i<=43;i+=2){
     fix.b(s*17.289,1.289,i,.102,.052,.14,0x7d8b92);
     for(const d of [-.39,.39]){
       fix.b(s*17.214,1.2835,i+d,.096,.024,.128,0x555e62);
       fix.r(s*17.21,1.322,i+d,.084,.075,.084,0x7c8b91);
     }
   }
   const paint=s>0?0xae403d:0xb3ab9d;
   bridge.b(s*19.087,.194,0,3.429,.035,88,paint);
   for(const x of [17.532,20.641])bridge.b(s*x,.218,0,.069,.014,87.98,ivory);
   bridge.b(s*15.676,.207,0,3.041,.032,87.97,0x424953);
   for(const x of [14.439,17.081])bridge.b(s*x,.226,0,.059,.015,87.99,ivory);
   bridge.b(s*.656,.596,0,.115,.023,88,0xf4f7e9);
   bridge.b(s*.619,.502,0,.139,.186,88,0x738e95);
   bridge.b(s*.695,.363,0,.099,.134,88,0x405b66);
   for(let j=0;j<29;j++){
     const z=-42+j*3.;
     bridge.b(s*19.081,.216,z,3.346,.006,.019,s>0?0x773a35:0x837d72);
     if(j%2===0){
       bridge.b(s*.727,.465,z,.045,.147,.249,0x505f65);
       bridge.b(s*.751,.482,z,.013,.051,.155,0xffdd87);
     }
     if(j%4===1){
       fix.b(s*16.932,.237,z,.214,.014,.977,iron);
       for(let t=-3;t<=3;t++)fix.b(s*16.932,.248,z+t*.126,.226,.011,.042,zinc);
     }
   }
   for(let z of [-39,-14,14,39]){
     const x=14.39*s;
     bridge.b(x,6.287,z,.063,.061,1.73,iron);
     for(const t of [-1,1]){
      bridge.b(x,5.738,z+t*.473,.031,1.041,.712,t===1?0xac2934:0xb23236);
      bridge.b(x,5.218,z+t*.473,.041,.027,.713,0xd4bb87);
     }
   }
   for(const z of [-42,-14,14,42]){
     for(let j=0;j<7;j++)fix.b(s*13.77,.918,z-.896+.302*j,1.651,.717,.033,0x879193);
     fix.b(s*13.75,.344,z,1.71,.12,2.49,0x758388);
   }
   for(const m of [-28,0,28])for(let k=-4;k<=4;k++){
      const z=m+2.76*k,top=.2+15.8*(1-k*k/25);
      for(const y of [1.591,top-.856]){
        fix.r(13.8*s,y,z,.144,.088,.144,0x5d6970);
        fix.b(13.8*s,y,z,.23,.063,.056,0x9fa9aa);
        for(const q of [-.087,.087])fix.r(13.8*s+q,y+.045,z,.032,.046,.032,0xbcc4c4);
      }
   }
 }
 // Plaza fittings stay entirely inside the existing grass-and-letter plinth.
 for(let j=-5;j<=5;j++){
    const z=j*1.382;
    terrace.b(0,.543,z,2.092,.283,1.337,j%3?0x7a7468:0x918577);
    terrace.b(0,.712,z,2.15,.063,1.353,0xb8aea0);
    if(j%2)for(const s of [-1,1]){
       terrace.b(s*.878,.783,z,.25,.081,.324,iron);
       terrace.b(s*.898,.84,z,.188,.043,.264,0xffdf9e);
    }
 }
 const a=web.finish({metalness:.23,roughness:.51}),b=tread.finish({metalness:.19,roughness:.57});
 const c=bridge.finish({metalness:.08,roughness:.82});
 fix.finish({metalness:.17,roughness:.58});terrace.finish();
 deckFinish(a.material,tex,'steel');deckFinish(c.material,tex,'side');
 let remaining=2,gotDeck=false,gotPath=false;
 show.push(()=>{
   if(!remaining)return;
   if(!gotDeck)for(const g of foot.children)if(g.isGroup){
     const m=g.children.find(o=>o.material?.name==='BridgeDeck');if(!m)continue;
     m.material.roughness=.71;deckFinish(m.material,tex,'walk');gotDeck=true;remaining--;break;
   }
   if(!gotPath)for(const g of arch.children)if(g.isGroup){
     const m=g.children.find(o=>o.material?.name==='BridgeRedPath');if(!m)continue;
     // The old rectangular GLB sat 15 cm above walk.sample(). Lower it into
     // the service deck, but do not move the rail, piers or road spline.
     m.position.y=-.139;m.updateMatrixWorld(true);m.material.color.setHex(0x4f5b61);
     gotPath=true;remaining--;break;
   }
   stats.bridgeMaterials={gotPath,gotDeck};
 });
}

