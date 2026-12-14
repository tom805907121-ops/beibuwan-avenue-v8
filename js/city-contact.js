import * as T from 'three';

// Shadows are calculated from the existing world, not a painted photograph.
// A single packed atlas stores contact (r), midday (g) and dusk (b). Local
// lamp and tree shadows remain separate; no new lights or shadow passes.
function penumbra(o,low,stats){
 const W=low?512:1024,H=low?768:1536,r=W/1024;
 const image=document.createElement('canvas');image.width=W;image.height=H;
 const ctx=image.getContext('2d',{alpha:false});
 ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);ctx.globalCompositeOperation='lighter';
 ctx.setTransform(r,0,0,r,550*r,640*r);ctx.lineJoin='round';
 let buildings=0,trees=0;
 function outline(pts,dx=0,dz=0){
   ctx.beginPath();for(const [x,z] of pts)ctx.lineTo(x+dx,z+dz);ctx.closePath();
 }
 function inCorridor(x,z){
   if(x<-548||x>470||z<-636||z>893)return false;
   for(let i=1;i<o.axis.length;i++){
     const [x0,z0]=o.axis[i-1],[x1,z1]=o.axis[i];
     if(z<Math.min(z0,z1)||z>Math.max(z0,z1)||z0===z1)continue;
     const d=x-x0-(x1-x0)*(z-z0)/(z1-z0);
     return d>=28&&d<=232;
   }
   return false;
 }
 for(const b of o.world.osm.buildings){
   const p=b.pts;if(p.length<3||!inCorridor(p[0][0],p[0][1]))continue;
   buildings++;
   const h=Math.min(59,Math.max(3,b.h||7));
   outline(p);ctx.fillStyle='#730000';ctx.fill();
   for(const [w,k] of [[9,'#230000'],[4,'#460000'],[1.7,'#3f0000']]){ctx.lineWidth=w;ctx.strokeStyle=k;ctx.stroke();}
   for(const [dx,dz,ink] of [[.721*h,-.451*h,'#00b600'],[2.481*h,-2.155*h,'#000095']]){
     ctx.beginPath();
     let area=0;for(let i=0;i<p.length;i++){const [x,z]=p[i],[X,Z]=p[(i+1)%p.length];area+=x*Z-z*X;}
     for(const [x,z] of p)ctx.lineTo(x+dx,z+dz);ctx.closePath();
     for(let i=0;i<p.length;i++){
       const [x,z]=p[i],[X,Z]=p[(i+1)%p.length];
       if(((Z-z)*dx-(X-x)*dz)*area<0)continue;
       ctx.moveTo(x,z);ctx.lineTo(X,Z);ctx.lineTo(X+dx,Z+dz);ctx.lineTo(x+dx,z+dz);ctx.closePath();
     }
     ctx.fillStyle=ink;ctx.fill();
   }
 }
 for(const set of [o.broadleafPositions,o.palmPositions]){
   for(const [x,z,k=1] of set){
     if(!inCorridor(x,z))continue;
     trees++;
     const a=set===o.palmPositions?3.14:3.68;
     for(const [dx,dz,w,h,ink] of [[0,0,1.1,1,'#790000'],[0,0,2.65,2.5,'#3b0000'],[5.26,-3.18,1.16*a,.81*a,'#008e00'],[10.42,-8.56,1.63*a,.86*a,'#00008f']]){
       ctx.beginPath();ctx.ellipse(x+dx*k,z+dz*k,w*k,h*k,-.66,0,2*Math.PI);ctx.fillStyle=ink;ctx.fill();
     }
   }
 }
 const map=new T.CanvasTexture(image);map.flipY=false;
 map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
 stats.contact={buildings,trees,texture:W+'x'+H};
 return {value:map};
}
export function shadows(o,stats,show,low,pack){
 const {scene,world}=o;
 const turf=scene.children.find(m=>m.geometry?.type==='ShapeGeometry'&&Math.abs(m.position.y+.25)<.005);
 if(turf?.material){
   const map=penumbra(o,low,stats),time={value:new T.Vector3()};
   show.push(()=>{
      if(world.mode==='night')time.value.set(.42,.023,.026);
      else if(world.mode==='sunset')time.value.set(.578,.004,.481);
      else time.value.set(.461,.511,.003);
   });
   const m=turf.material,old=m.onBeforeCompile,tag=m.customProgramCacheKey();
   m.customProgramCacheKey=()=>tag+'-street-blend';
   m.onBeforeCompile=function(s,r){
      old.call(this,s,r);s.uniforms.uStreetSoft=map;s.uniforms.uTimeWeights=time;s.uniforms.uStreetTile=pack;
      s.vertexShader='varying vec2 turfUV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nturfUV=position.xz;');
      s.fragmentShader='varying vec2 turfUV;uniform sampler2D uStreetSoft,uStreetTile;uniform vec3 uTimeWeights;\n'+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 projectPt=(turfUV+vec2(550.,640.))/vec2(1024.,1536.);
        vec3 weight=texture2D(uStreetSoft,projectPt).rgb;
        vec3 blurred=texture2D(uStreetSoft,projectPt,1.37).rgb;
        float includeSoft=step(.0001,min(projectPt.x,projectPt.y))*(1.-step(.999,max(projectPt.x,projectPt.y)));
        float occlusion=clamp(dot(uTimeWeights,mix(weight,blurred,.416)),0.,.649)*includeSoft;
        vec3 salt=texture2D(uStreetTile,turfUV*.025).rgb;
        float grime=.91+.17*salt.g;
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.936,.94,.918)*grime,includeSoft);
        diffuseColor.rgb*=1.-occlusion*vec3(.978,1.,.931);
      `);
   };m.needsUpdate=true;
 }
 const leaves=scene.getObjectByName('彩叶剪植和球冠')?.material;
 if(leaves){
   const old=leaves.onBeforeCompile,tag=leaves.customProgramCacheKey();
   leaves.customProgramCacheKey=()=>tag+'-hedge';
   leaves.onBeforeCompile=function(s,r){
     old.call(this,s,r);s.uniforms.uBushAtlas=pack;
     s.vertexShader='varying vec3 bedPt;varying float localStem;\n'+s.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       float k=dot(instanceMatrix[3].xz,vec2(.727,.439));
       localStem=position.y;
       float sphere=step(.4,length(instanceMatrix[1].xyz));
       transformed*=1.+sphere*(.044*sin(k+7.*position.z+3.*position.x)+.054*cos(k*.41+position.y*5.91));
       transformed.y+=.043*sphere*sin(position.x*5.+k);
       bedPt=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
     `);
     s.fragmentShader='varying vec3 bedPt;varying float localStem;uniform sampler2D uBushAtlas;\n'+s.fragmentShader.replace('#include <color_fragment>',`
       #include <color_fragment>
       vec2 foliage=bedPt.xz+vec2(.64,-.53)*bedPt.y;
       vec3 spring=texture2D(uBushAtlas,foliage*1.193).rgb;
       float j=.874+.52*(spring.g-.5)+.27*spring.r;
       diffuseColor.rgb*=mix(vec3(.423,.467,.429),vec3(1.17,1.091,.946),smoothstep(-.4,.45,localStem))*j;
     `);
   };leaves.needsUpdate=true;
 }
}

