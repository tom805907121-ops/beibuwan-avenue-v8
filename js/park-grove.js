import * as T from 'three';
// 西湾林地 · one immutable park layer. Geometry is not an obstacle; height,
// paths, ridable widths, and shade are read from the live street survey.
const tau=2*Math.PI,{sin,cos,pow,floor,min,max,sqrt,abs}=Math;
const random=s=>()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296);

function compose(m,name,add){
 if(!m)return;
 const compile=m.onBeforeCompile,key=m.customProgramCacheKey();
 m.customProgramCacheKey=()=>key+'-garden-'+name;
 m.onBeforeCompile=function(s,r){compile.call(this,s,r);add(s)};
 m.needsUpdate=true;
}
function sheet(w,h=w){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 return c.getContext('2d');
}
function texture(c,repeat=false,detail=2){
 const t=new T.CanvasTexture(c.canvas);
 if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;
 t.anisotropy=detail;return t;
}
// A looping blade-height field. The RGB channels encode thatch, new growth,
// and dry fibres; a second, rotated octave keeps cut grass from tiling.
function thatch(low){
 const n=low?256:512,r=random(70931),c=sheet(n);
 c.fillStyle='#6f874a';c.fillRect(0,0,n,n);
 const colors=['#304f1788','#789244ce','#4a6f2ec1','#182f219d','#a3bc54bc','#cede96b4','#d4c178b8','#b4cc67a9','#f1d3658a'];
 c.lineCap='round';
 for(let k=0;k<n*33;k++){
   const x=r()*n,z=r()*n,dir=2.1*sin(x/n*tau*2)+1.18*cos(z/n*tau*3)+r()*2.46;
   const l=(2.7+r()*11)*n/512,a=l*cos(dir),b=l*sin(dir);
   c.strokeStyle=colors[floor(9*r()**1.38)];c.lineWidth=(.58+r()*1.51)*n/512;
   const dx=x<16?n:x>n-16?-n:0,dz=z<16?n:z>n-16?-n:0;
   c.beginPath();
   for(let i=0;i<=(dx!==0?1:0);i++)for(let j=0;j<=(dz!==0?1:0);j++){
     const u=x+i*dx,v=z+j*dz;c.moveTo(u,v);c.quadraticCurveTo(u+.6*a-.156*b,v+.5*b+.131*a,u+a,v+b)
   }c.stroke();
 }
 return texture(c,true,low?2:4);
}
// Ease the edge of the existing contact map into the static tree shade.
// Only grass receivers are touched; no extra lights or renders.
function soften(s){
 const lighting=T.ShaderChunk.lights_fragment_begin.replace(
   'directionalLightShadow.shadowIntensity,',
   'directionalLightShadow.shadowIntensity*.793*(1.-smoothstep(.276,.491,length(vDirectionalShadowCoord[ i ].xy/vDirectionalShadowCoord[ i ].w-.5))),');
 s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_begin>',lighting);
}
function ground(scene,field,uGroundNight){
 const m=scene.children.find(v=>v.geometry?.type==='ShapeGeometry'&&abs(v.position.y+.25)<.005)?.material;
 compose(m,'grass',s=>{
   soften(s);
   s.uniforms.lawnH={value:field};s.uniforms.uGroundNight=uGroundNight;
   s.fragmentShader='uniform sampler2D lawnH;uniform float uGroundNight;\n'+s.fragmentShader
    .replace('#include <color_fragment>',`
     #include <color_fragment>
     vec2 outside=turfUV*.263;
     vec3 cuts=texture2D(lawnH,outside).rgb;
     vec3 fibres=texture2D(lawnH,mat2(-.231,.973,-.973,-.231)*outside*1.673).rgb;
     vec2 leafBed=texture2D(uStreetTile,turfUV*.101).rg;
     float fadeNear=1.-smoothstep(7.,68.,length(vViewPosition));
     float lawnVariation=.57*(leafBed.g-.5)+.65*(cuts.g-.489)+.44*(fibres.r-.46);
     float dry=smoothstep(.17,.39,.77*cuts.b-.67*fibres.g+.15*leafBed.r);
     vec3 grass=mix(vec3(.746,.856,.881),vec3(1.18,.969,.791),smoothstep(.25,.75,leafBed.x));
     diffuseColor.rgb=diffuseColor.rgb*grass*clamp(1.+lawnVariation,.52,1.55);
     diffuseColor.rgb*=vec3(1.014,.984,1.103);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.322,.225,.074),dry*.33*fadeNear);
    `)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      vec3 waviness=vec3(cuts.r-cuts.g+.09,0.,fibres.b+cuts.g-.74);
      normal=normalize(normal+mat3(viewMatrix)*waviness*.44*fadeNear);`)
    .replace('#include <opaque_fragment>',`
      outgoingLight+=diffuseColor.rgb*vec3(.101,.126,.083)*(.29+.71*fadeNear)*(1.-.93*uGroundNight);
      #include <opaque_fragment>`);
 });
}
function canopyShadow(scene){
 const item=scene.children.filter(o=>o.name==='树荫')[1];if(!item)return;
 const c=sheet(384,768),r=random(21841);
 c.scale(1.5,1.5);c.lineCap='round';c.lineJoin='round';
 const stroke=(x,y,a,b,w,alpha)=>{c.strokeStyle='rgba(17,33,38,'+alpha+')';c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()};
 for(let j=0;j<3;j++)stroke(128,511,126,228,11-j*3,.078+j*.137);
 const wash=c.createRadialGradient(128,154,18,128,151,117);
 wash.addColorStop(0,'#13282159');wash.addColorStop(.61,'#112b2645');wash.addColorStop(1,'#09252a00');
 c.fillStyle=wash;c.fillRect(6,8,244,276);
 for(let k=0;k<15;k++){
   const angle=k*2.399,dist=32+r()*55;
   let x=128+cos(angle)*dist,y=144+sin(angle)*dist*1.237;
   stroke(126,215+r()*51,x,y,1+r()*2,.31);
   for(let a=0;a<11;a++){
     const az=angle+a*2.399,d=sqrt(r())*min(43,101-dist);
     const u=x+d*cos(az),v=y+d*sin(az)*1.29;
     stroke(x,y,u,v,1+r(),.315);
     const cloud=c.createRadialGradient(u,v,0,u,v,24);
     cloud.addColorStop(0,'#1b272850');cloud.addColorStop(1,'#0e252900');
     c.fillStyle=cloud;c.fillRect(u-24,v-24,48,48);
     for(let j=0;j<31;j++){
       const p=r()*tau,length=sqrt(r())*18;
       const U=u+length*sin(p),V=v+length*cos(p);
       stroke(U,V,U+cos(p)*(2.94+r()*3.7),V+sin(p)*7,1.15+r()*3,.385+r()*.367)
     }
   }
 }
 compose(item.material,'occlusion',s=>{
   s.vertexShader='varying vec2 canopyUV;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     canopyUV=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xz;`);
   s.fragmentShader='varying vec2 canopyUV;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     diffuseColor.a*=mix(.12,1.,smoothstep(9.,22.,distance(canopyUV,cameraPosition.xz)));`);
 });
 item.material.map=texture(c);item.material.map.colorSpace=T.SRGBColorSpace;item.material.needsUpdate=true;
}
function stemSkin(stem,palm){
 compose(stem,palm?'royal':'shade',s=>{
   s.vertexShader='varying vec4 botanical;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     vec2 base=instanceMatrix[3].xz;
     float phase=sin(dot(base,vec2(7.14,15.83)));
     float branchSeed=fract(phase*11437.);
     float h=position.y;
     float bend=smoothstep(.0,3.82,h);
     vec2 bendDir=vec2(.276*phase,.253*cos(base.y+phase));
     transformed.xz*=1.+(branchSeed-.5)*.32*(1.-bend);
     transformed.xz+=bend*bendDir*${palm?'0.':'1.'};
     transformed.y*=1.+${palm?'0.':'.104'}*phase;
     botanical=vec4(position.xz*length(instanceMatrix[0].xyz),transformed.y*length(instanceMatrix[1].xyz),branchSeed);`);
   s.fragmentShader='varying vec4 botanical;\n'+s.fragmentShader.replace(/float a=\.95\+\.04\*sin\(vBark\.y[^;]+; diffuseColor\.rgb=mix\(vec3\(\.69,\.64,\.55\).+?\*a;/,`
     float h=botanical.z,seed=botanical.w;
     vec2 u=botanical.xy,cell=vec2(u.x+u.y*.697+seed,h*.21);
     vec3 fissure=texture2D(cityMineral,cell*2.1).rgb;
     vec3 scratch=texture2D(cityMineral,(cell+u.yx*.43)*.961).rgb;
     float coatEdge=1.213+.391*seed+.023*sin(22.*cell.x+seed)+.05*(scratch.b-.46)+.017*(fissure.r-.41);
     float chipped=mix(.68,1.,smoothstep(.176,.354,fissure.g+.173*scratch.r));
     float clean=smoothstep(.088,.312,h)*chipped*(1.-smoothstep(coatEdge-.014,coatEdge+.01,h));
     float split=sin(141.*cell.x+.97*sin(h*3.6)+4.67*scratch.b);
     split*=.69+.27*sin(cell.x*219.+h*2.82);
     split-=smoothstep(.57,.75,1.-fissure.r)*.59;
     vec3 rind=diffuseColor.rgb*(.622+fissure.g*.57+scratch.r*.32+.167*seed+split*.128);
     vec3 lime=vec3(.719,.687,.585)*(.71+.36*scratch.g+.15*fissure.r+.062*split);
     diffuseColor.rgb=mix(rind,lime,clean);
     diffuseColor.rgb*=mix(.59,1.,smoothstep(.017,.279,h));`);
 });
}
function leafSkin(o){
 compose(o.broadleafLeafMat,'windbreak',s=>{
   s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     #ifdef USE_INSTANCING
       vec2 base=instanceMatrix[3].xz;
       float phase=sin(dot(base,vec2(7.14,15.83)));
       float seed=fract(phase*11437.);
       transformed.y*=1.+.104*phase;
       transformed.xz*=vec2(.89+.229*seed,1.071-.198*seed);
       transformed.xz+=vec2(.276*phase,.253*cos(base.y+phase));
     #endif`);
 });
 const shrubs=o.scene.getObjectByName('彩叶剪植和球冠');
 compose(shrubs?.material,'beds',s=>{
   s.vertexShader=s.vertexShader.replace('bedPt=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;',`
     bool clipped=abs(instanceMatrix[3].y-.345)<.002&&length(instanceMatrix[0].xyz)>3.14;
     if(clipped){
       float wave=sin(position.x*12.+position.y*7.+k)+cos(16.*position.z+k*.63);
       transformed.xz*=.91+.082*wave+.07*sin(k);
       transformed.y*=.94+.18*cos(k+.67)+.118*wave;
       transformed.y-=.139;
     }
     bedPt=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;`);
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 flush=texture2D(uBushAtlas,bedPt.xz*.47+bedPt.y*.88).rgb;
     float lip=1.-abs(dot(normal,normalize(vViewPosition)));
     if(lip>.44 && flush.r+.23*flush.g<.53)discard;
     outgoingLight+=diffuseColor.rgb*vec3(.166,.23,.124)*(.829+.412*flush.r);
     #include <opaque_fragment>`);
 });
}
export function coastalGarden(o,stats,show,low){
 const field=thatch(low),cluster=sprayMap(low);
 ground(o.scene,field,o.walk.bayU.uNight);canopyShadow(o.scene);
 const detail=trunks(o,low);undergrowth(o,stats,show,low);
 let attached=false;
 show.push(()=>{
   if(!attached&&o.scene.getObjectByName('西湾 · 林缘下层树冠')){
     boughs(o,low,cluster);attached=true;
   }
 });
 rootLight(o,field,stats);
 stemSkin(o.barkMat,false);stemSkin(o.palmBarkMat,true);leafSkin(o);
 bands(o,stats,show,low,detail,cluster);
}
// Fine blades and fallen leaves stay anchored to the promenade,
// never to the camera. Bounded LRU: no accumulating world-sized vegetation.
// Two intersecting, root-anchored sweeps. The texture contains actual
// tapered curved strokes and dry awns, not photos or camera-facing billboards.
function meadowAtlas(){
 const c=sheet(512,256), r=random(369417);c.scale(2,2);
 for(let k=0;k<2;k++){
   const x0=k*128;
   for(let i=0;i<44;i++){
     const root=14+r()*100, x=x0+root;
     const reach=(root-64)*.39+(r()-.5)*36;
     const h=(32+r()*88)*(1.-abs(root-64)*.0055);
     const X=x0+min(126,max(2,root+reach)),Y=128-h;
     const w=.53+r()*1.14,shade=r(),bend=(X-x)*(.12+.29*r())+(r()-.5)*8;
     const g=c.createLinearGradient(x,128,X,Y);
     g.addColorStop(0,'#708042');
     g.addColorStop(.46,shade<.049?'#947348':shade<.57?'#677d41':'#7a944f');
     g.addColorStop(1,shade<.049?'#c39d6a':shade<.57?'#899f5a':'#a4b96e');
     c.fillStyle=g;c.beginPath();c.moveTo(x-w,126+5*r());
     c.quadraticCurveTo(x+bend-w,125-h*.81,X,Y);
     c.quadraticCurveTo(x+bend+w,125-h*.79,x+w,126+5*r());
     c.closePath();c.fill();
   }
 }
 const t=texture(c,false,2);t.colorSpace=T.SRGBColorSpace;return t;
}
function carpet(){
 const pos=[],uv=[],col=[],idx=[];
 for(let j=0;j<2;j++){
   const a=j*1.23+.19,u=cos(a),v=sin(a),k=pos.length/3;
   for(let side=0;side<=1;side++)for(let up=0;up<=1;up++){
     const dx=(side-.5)*.369,dz=(j?-.028:.026)*up+(j?.053:-.032);
     pos.push(u*dx-v*dz,up*(j?.158:.177),v*dx+u*dz);
     uv.push((side+j)*.5,up);col.push(1,1,1);
   }
   idx.push(k,k+1,k+2,k+2,k+1,k+3);
 }
 return {pos,uv,col,idx};
}
function undergrowth(o,stats,show,low){
 const {scene,walk}=o,{uClock,uNight,uWarm}=walk.bayU;
 const S=4,R=low?18.4:27.8,N=low?5200:18432,m=low?11:17;
 const tiles=new Map(),box=new T.Box3();
 const flat=(x,z)=>{const q=walk.sample(x,z);return q.terrain==='grass'&&abs(q.y+.25)<.001};
 const points=stats.meadow={clumps:0,paintedStrokes:0,litter:0,cells:0,peak:0};
 function patch(leaves){
   const blanket=leaves?null:carpet();
   // One slightly curled, matte blade of litter, in its own sparse stream.
   const vertices=leaves?[-.004,.001,0,.004,.001,0,-.025,.008,.053,.022,.01,.051,0,.012,.148]:blanket.pos;
   const col=leaves?[.25,.153,.032,.31,.17,.058,.556,.297,.088,.32,.141,.041,.46,.205,.053]:blanket.col;
   const indices=leaves?[0,1,2,1,3,2,2,3,4]:blanket.idx;
   const g=new T.InstancedBufferGeometry(),data=new T.InstancedBufferAttribute(new Float32Array((leaves?1250:N)*4),4);
   g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(indices);g.computeVertexNormals();
   data.setUsage(T.DynamicDrawUsage);g.setAttribute('sprig',data);g.instanceCount=0;
   const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
   if(!leaves){g.setAttribute('uv',new T.Float32BufferAttribute(blanket.uv,2));mat.map=meadowAtlas();mat.alphaTest=.38;}
   mat.customProgramCacheKey=()=>'west-park-'+leaves+'-'+low;
   mat.onBeforeCompile=s=>{
     Object.assign(s.uniforms,{uClock,uNight,uWarm});
     s.vertexShader='attribute vec4 sprig;uniform float uClock;\n'+s.vertexShader
      .replace('#include <begin_vertex>',`
       #include <begin_vertex>
       float a=sprig.w*118.,sn=sin(a),cs=cos(a);
       vec2 base=sprig.xy;
       float range=distance(cameraPosition.xz,base);
       // A continuous, independent horizon for each clump. CPU thinning
       // begins only after the longest clump of its band is underground.
       float edge=${(R*.988).toFixed(3)}*(1.-.804*sprig.w);
       float lod=1.-smoothstep(.36*edge,edge,range);
       transformed.xz=base+mat2(cs,sn,-sn,cs)*position.xz*${leaves?'sprig.z*lod':'(.94+sprig.w*.19)'};
       transformed.y=-.25+${leaves?'.003+position.y':'-.009+position.y*sprig.z*lod'};
       ${leaves?'':`float sway=(sin(dot(base,vec2(.71,.41))+uClock*1.76)+.56*sin(uClock*1.31-base.x*1.23))*.09;
         transformed.x+=sway*position.y*lod;`}
       vColor.rgb*=mix(vec3(.77,.82,.89),vec3(1.07,1.04,.936),fract(sprig.w*37.3));
       vColor.rgb*=mix(vec3(1.),vec3(1.32,.972,.71),.49*smoothstep(.856,.973,sprig.w));`);
     if(!leaves)s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
        vec4 shoot=texture2D(map,vMapUv);
        vec3 blade=shoot.rgb/pow(max(.454,shoot.a),1.015);
        float reach=smoothstep(.03,.84,vMapUv.y);
        diffuseColor.rgb*=mix(vec3(.163,.219,.084),blade*vec3(.908,.95,.973),.43+.57*reach);
        // Feather the ends of each tuft rather than exposing a straight,
        // mown-looking stripe at the soil when viewed from above.
        diffuseColor.a*=shoot.a*(.72+.28*smoothstep(.0,.21,vMapUv.y));`);
     soften(s);
     s.fragmentShader=s.fragmentShader
      .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
        normal=normalize(mat3(viewMatrix)*vec3(.09,1.,-.037));`);
   };
   const obj=new T.Mesh(g,mat);obj.frustumCulled=false;obj.visible=false;
   obj.name=leaves?'西湾 · 风落小叶':'西湾 · 短草与禾穗';obj.receiveShadow=true;scene.add(obj);
   return list=>{
     let count=0;
     for(const group of list){const buf=leaves?group.leaves:group.ring===2?group.sparse:group.ring===1?group.middle:group.shoots;if(count+buf.length>data.array.length)break;data.array.set(buf,count);count+=buf.length}
     data.clearUpdateRanges();if(count)data.addUpdateRange(0,count);data.needsUpdate=true;obj.visible=count>0;g.instanceCount=count/4;
     if(!leaves){points.clumps=g.instanceCount;points.paintedStrokes=88*g.instanceCount;points.peak=max(points.peak,points.clumps)}else points.litter=g.instanceCount;
   };
 }
 const put=patch(false),putDry=patch(true);
 function tile(ix,iz,id){
   if(tiles.has(id)){const v=tiles.get(id);tiles.delete(id);tiles.set(id,v);return v}
   const shoots=[],leaves=[],u=ix*S,v=iz*S,rand=random((ix*213797)^Math.imul(iz,73981)^271831);
   const edge=walk.shoreX(v+2)+walk.beachWidth(v+2);
   let border=false;
   const clear=(x,z)=>flat(x,z)&&(!border||(flat(x-.257,z-.257)&&flat(x+.257,z+.257)&&flat(x-.257,z+.257)&&flat(x+.257,z-.257)));
   if(u>edge-6&&u<edge+186&&v>-533&&v<650){
     for(let j=-.25;j<4.51&&!border;j++)for(let k=-.25;k<4.51;k++)if(!flat(u+j*1.12,v+k*1.12)){border=true;break}
     for(let j=0;j<m;j++)for(let k=0;k<m;k++){
       const x=u+S*(j+rand())/m,z=v+S*(k+rand())/m;
       const wet=.48+.19*sin(x*1.92+z*.51)+.174*cos(2.67*z-1.63*x)+.114*cos(x*3.88+z*.61);
       if(rand()>.61+.43*wet||!clear(x,z))continue;
       const shade=rand()*.809+.096*wet;
       const size=.48+.493*wet+rand()*.41;
       shoots.push(x,z,size,shade);
       if(!low&&wet>.78&&rand()>.54&&clear(x+.061,z-.056))shoots.push(x+.061,z-.056,size*.68,rand()*.79+.14);
       if(rand()<.037+.04*wet)leaves.push(x,z,.293+rand()*.5,rand());
     }
   }
   const sparse=[],middle=[];
   for(let j=0;j<shoots.length;j+=4){
     if(shoots[j+3]<.545)middle.push(...shoots.slice(j,j+4));
     if(shoots[j+3]<.262)sparse.push(...shoots.slice(j,j+4));
   }
   const data={id,shoots:new Float32Array(shoots),middle:new Float32Array(middle),sparse:new Float32Array(sparse),leaves:new Float32Array(leaves)};
   if(tiles.size>=326)tiles.delete(tiles.keys().next().value);
   tiles.set(id,data);return data
 }
 let previous='';
 show.push((p,frustum,scale)=>{
   const list=[];
   if(p.y<R+1&&p.y>-.716&&p.z> -556&&p.z<675){
    const x0=floor((p.x-R)/S),x1=floor((p.x+R)/S),z0=floor((p.z-R)/S),z1=floor((p.z+R)/S);
    for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){
      box.min.set(S*x-.22,-.29,S*z-.22);box.max.set(S*(x+1)+.22,.01,S*(z+1)+.22);
      if(box.distanceToPoint(p)>R||!frustum.intersectsBox(box))continue;
      const t=tile(x,z,x*16384+z);if(t.shoots.length||t.leaves.length){t.distance=box.distanceToPoint(p);t.ring=t.distance>R*.796?2:t.distance>R*.572?1:0;list.push(t)}
    }
   }
   const key=list.map(g=>g.id*4+g.ring).join(':');if(key===previous)return;previous=key;
   if(list.length>43)list.sort((a,b)=>a.distance-b.distance);
   put(list);putDry(list);points.cells=list.length
 })
}

// A single shared stem buffer. The stem spreads into an offset fork before
// leaf height; individual colour, lean and taper use the surveyed stem seed.
function trunks(o,low){
 const item=o.scene.children.find(m=>m.isInstancedMesh&&m.material===o.barkMat);if(!item)return;
 const pos=[],idx=[];
 function branch(spine,n,flute){
   let last=new T.Vector3(1,0,0);
   for(let i=0;i<spine.length;i++){
     const [x,y,z,r]=spine[i],k=pos.length/3;
     const dir=new T.Vector3().fromArray(spine[min(i+1,spine.length-1)]).sub(new T.Vector3().fromArray(spine[max(i-1,0)])).normalize();
     const v=new T.Vector3().crossVectors(dir,last).normalize();
     const u=new T.Vector3().crossVectors(v,dir).normalize();last=u;
     for(let j=0;j<n;j++){
       const a=j*tau/n,q=r*(1+flute*sin(3*a+y*.93)+.045*cos(5*a-y*.71)),s=q*sin(a),c=q*cos(a);
       pos.push(x+u.x*c+v.x*s,y+u.y*c+v.y*s,z+u.z*c+v.z*s);
       if(i){let l=k+j,h=k+(j+1)%n;idx.push(l-n,h-n,l,l,h-n,h)}
     }
   }
 }
 branch([[0,-.15,0,.241],[0,.125,0,.20],[.021,.367,-.008,.168],[.043,1.19,.012,.145],[.024,2.295,.067,.124],[-.078,2.993,.097,.104],[-.19,3.856,.08,.064],[-.39,4.81,-.2,.021]],low?8:11,.087);
 for(let j=0;j<5;j++){
   const a=j*2.4+.114,side=1.24+.18*sin(j*3.73),u=cos(a),v=sin(a),Y=2.24+j*.224;
   if(j<4)branch([[u*.087,.161,v*.087,.089],[u*.233,.043,v*.233,.054],[u*.318,-.042,v*.318,.029]],5,.084);
   const node=[u*.52,Y+.67,v*.55,.062],fork=[u*1.02,Y+.87,v*1.05,.038];
   branch([[.043-j*.036,Y,.036+j*.017,.097],node,fork,[side*u+.269*v,Y+1.64,side*v-.269*u,.016]],4,.021);
   if(!low&&j<3)branch([node,[u*.74-v*.37,Y+.96,v*.8+u*.41,.042],[u*1.31-v*.87,Y+1.15,v*1.18+u*.71,.012]],3,.024);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
 return g;
}

// Layered sprays: branch, petiole, paired leaves, light ridge. Gaps in the
// strokes also cut the shadow map, allowing light through to the understorey.
function sprayMap(low){
 const w=low?256:512,c=sheet(w),r=random(851723);
 c.scale(w/512,w/512);c.lineCap='round';
 const stroke=(x,y,a,b,width,col)=>{
   c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke();
 };
 const palette=['#203725','#2a4528','#39582d','#476934','#56783b','#6b8b45','#88a655','#a8b966'];
 const light=['#30472f','#395330','#49663c','#608149','#6c8d49','#8ca756','#abc473','#c5ce7f'];
 for(let i=0;i<37;i++){
   const a=i*2.399+.11*r(),d=25+sqrt(r())*134,
    x=256+d*cos(a),y=254+d*sin(a)*.95,brightness=r()*.316+(255-y)*.0017;
   stroke(252,307,x,y,1.5+r()*2.5,'#514a2e');
   const count=5+floor(r()*6);
   for(let j=0;j<count;j++){
     const ang=a+(j-2)*1.85+r()*.42;
     const D=18+sqrt(r())*58,X=x+D*cos(ang),Y=y+D*sin(ang);
     stroke(x,y,X,Y,1+r(),'#445332');
     const luma=brightness+.46*r();
     for(let k=0;k<14;k++){
       const angle=k*2.4+r()*.8,dist=3+22*sqrt(r());
       const U=X+cos(angle)*dist,V=Y+sin(angle)*dist;
       const col=min(7,max(0,floor((luma+.29*r()-.21*sin(angle))*6.16)));
       const h=5+r()*8.2,b=h*(.31+.18*r());
       c.save();c.translate(U,V);c.rotate(angle+.43);
       c.beginPath();c.moveTo(-h,0);c.quadraticCurveTo(-h*.19,b*1.87,h,.22*b);
       c.quadraticCurveTo(h*.012,-b*2.18,-h,0);c.fillStyle=palette[col];c.fill();
       c.beginPath();c.moveTo(-h,0);c.quadraticCurveTo(-h*.19,b*1.87,h,.22*b);
       c.lineTo(-h,0);c.fillStyle=light[col];c.fill();c.restore();
     }
   }
 }
 const t=texture(c,false,low?2:4);t.colorSpace=T.SRGBColorSpace;return t;
}
function crowns3D(level,low){
 const xyz=[],uv=[],normal=[],ix=[],r=random(17255);
 // Each gently cupped spray has one crease, avoiding a visible vertical seam
 // that a single planar billboard produces when looked at from the ground.
 function spray(x,y,z,w,h,a,roll,bow){
   const p=xyz.length/3,s=sin(a),c=cos(a),f=cos(roll),g=sin(roll);
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j+=2){
     const u=w*i,v=j*h*f+abs(i)*bow,d=j*h*g+abs(i)*(.31*bow-.128*w);
     xyz.push(x+c*u+s*d,y+v,z-s*u+c*d);
     uv.push(.5+.5*i,.5+.5*j);
     const n=new T.Vector3(c*i*.39+s*.67,.56+j*.29,c*.67-s*i*.39).normalize();
     normal.push(n.x,n.y,n.z);
   }
   for(let j=0;j<4;j+=2){const b=p+j;ix.push(b,b+2,b+1,b+1,b+2,b+3)}
 }
 if(level==='lo'||level==='mid'){
   const n=level==='lo'?(low?3:4):3;
   for(let i=0;i<n;i++){
     const a=i*2.4;
     spray(.21*sin(a),(r()-.5)*.42,.21*cos(a),1.11+r()*.25,.77+r()*.23,a,.24+i*.37,-.12);
   }
 }else{
   const n=low?21:28;
   for(let i=0;i<n;i++){
     const a=i*2.399+(.5-r())*.64,t=(i+.5)/n;
     const rho=(1.33+.46*r())*sqrt(1.-pow(t,2.55));
     spray(rho*sin(a),3.86+t*2.34+.25*r(),rho*cos(a),1.08+r()*.49,1.03+r()*.43,a+.73*(r()-.5),.43+r()*.84,-.12-.28*r());
   }
   spray(0,4.21,0,1.66,1.51,1.17,1.14,-.13);
   spray(0,5.25,0,1.83,1.44,3.1,.57,-.21);
 }
 const g=new T.BufferGeometry();
 for(const [name,array,size] of [['position',xyz,3],['uv',uv,2],['normal',normal,3]])g.setAttribute(name,new T.Float32BufferAttribute(array,size));
 g.setIndex(ix);g.computeBoundingSphere();return g;
}
function boughs(o,low,cluster){
 const {scene,walk}=o;
 const leaf=new T.MeshLambertMaterial({map:cluster,alphaTest:.365,side:T.DoubleSide});
 const near=crowns3D('lo',low),far=crowns3D('mid',low);
 // Keep the living hedge on its own material; only replace existing lobes,
 // retaining every survey matrix, parent, tint, draw distance and shadow flag.
 scene.traverse(v=>{
   if(!v.isInstancedMesh)return;
   if(v.name==='西湾 · 林缘下层树冠'||v.name==='西湾 · 林缘下层树冠 · 中远'){
     v.geometry=v.name.endsWith('远')?far:near;v.material=leaf;
     v.computeBoundingSphere();
   }
 });
 compose(leaf,'spring',s=>{
   s.uniforms.uLeafNight=walk.bayU.uNight;s.uniforms.uClock=walk.bayU.uClock;
   s.vertexShader='uniform float uClock;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     vec3 pivot=instanceMatrix[3].xyz;
     float phase=dot(pivot.xz,vec2(.43,1.37))+uClock*1.17;
     transformed.xz+=vec2(.034,.019)*sin(phase+position.z*1.13)*smoothstep(.24,1.42,length(position));
   `);
   s.fragmentShader='uniform float uLeafNight;\n'+s.fragmentShader
     .replace('#include <color_fragment>',`
       #ifdef USE_INSTANCING_COLOR
         diffuseColor.rgb*=mix(vec3(.766,.825,.764),min(vec3(1.23),vColor.rgb*3.81),.233);
       #endif`)
     .replace('#include <opaque_fragment>',`
       outgoingLight+=diffuseColor.rgb*vec3(.312,.33,.216)*(1.-uLeafNight*.93);
       #include <opaque_fragment>`);
 });
 const fern=scene.getObjectByName('西湾 · 林下蕨叶')?.material;
 compose(fern,'fern',s=>{
   s.uniforms.uFernNight=walk.bayU.uNight;
   s.fragmentShader='uniform float uFernNight;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     outgoingLight+=diffuseColor.rgb*vec3(.426,.459,.295)*(1.-.90*uFernNight);
     #include <opaque_fragment>`);
 });
}
// Soft, individual collars of sand, dry litter and shade, kept below every
// kerbstone. Neither foot heights nor the coordinates of the path are edited.
function rootLight(o,field,stats){
 const {walk:w,scene}=o,V=[],UV=[],I=[];
 function point(x,z,u,v,t){
   V.push(x,-.243,z);UV.push(u,v,t)
 }
 for(const group of [o.broadleafPositions,o.palmPositions])for(const [x,z,s=1] of group){
   const q=w.sample(x,z);if(q.terrain!=='grass'||abs(q.y+.25)>.001)continue;
   const h=V.length/3,sz=.36+s*.465;
   for(const a of [-1,1])for(const b of [-1,1])point(x+sz*a,z+sz*b,a,b,1);
   I.push(h,h+1,h+2,h+2,h+1,h+3)
 }
 stats.meadow.groundCollars=I.length/6;
 for(const m of scene.children){
   if(m.name!=='滨海慢行环线')continue;
   const g=m.geometry.attributes.position;if(abs(g.getY(0)+.167)>.001||g.count%6)continue;
   for(let k=0;k<g.count-5;k+=6){
     for(const [a,b,c,d] of [[k,k+1,k+2,k+4],[k+1,k,k+4,k+2]]){
       const h=V.length/3;
       for(const [i,j] of [[a,b],[c,d]]){
         const x=g.getX(i),z=g.getZ(i),dx=x-g.getX(j),dz=z-g.getZ(j),t=(.36+.14*cos(z*3.1-.84*x))/Math.hypot(dx,dz);
         point(x-.035*dx,z-.035*dz,-.31,0,0);point(x+t*dx,z+t*dz,1,0,0)
       }
       I.push(h,h+1,h+2,h+2,h+1,h+3)
     }
   }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(V,3));
 g.setAttribute('falloff',new T.Float32BufferAttribute(UV,3));g.setIndex(I);
 const m=new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,depthWrite:false});
 m.forceSinglePass=true;
 m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{uLawn:{value:field},uSoilNight:w.bayU.uNight});
   s.vertexShader='attribute vec3 falloff;varying vec3 brush;varying vec2 grain;\n'+s.vertexShader
     .replace('#include <begin_vertex>','#include <begin_vertex>\n brush=falloff;grain=position.xz;');
   s.fragmentShader='varying vec3 brush;varying vec2 grain;uniform sampler2D uLawn;uniform float uSoilNight;\n'+s.fragmentShader
     .replace('#include <color_fragment>',`
       vec3 sand=texture2D(uLawn,grain*.36).rgb;
       vec3 salt=texture2D(uLawn,grain*.87).rgb;
       float edge=length(brush.xy)+.68*(sand.g-.492)+.34*(salt.r-.463);
       float near=1.-smoothstep(36.,92.,distance(cameraPosition.xz,grain));
       float ao=1.-smoothstep(.032,.96,edge);
       float d=1.-smoothstep(.166,.419,edge);
       vec3 dirt=mix(vec3(.18,.12,.051),vec3(.029,.019,.007),d);
       vec3 sun=mix(vec3(.28,.19,.081),dirt,brush.z);
       diffuseColor.rgb=sun*(.37+1.39*salt.r)*(1.-.872*uSoilNight);
       diffuseColor.a=near*ao*(.49+brush.z*.167+d*.214);
     `);
 };
 const mesh=new T.Mesh(g,m);mesh.name='西湾 · 草径沙土与根荫';mesh.renderOrder=-3;scene.add(mesh);
}

// Split only the original survey's visible stems. Keep treeBlocks' source
// untouched: it can repack the same buffer for a rear-view pass. The two
// distance bands have one matrix stream each, shared by stem and crown.
function bands(o,stats,show,low,detail,cluster){
 const {scene}=o;
 const stems=scene.children.find(v=>v.isInstancedMesh&&v.material===o.barkMat);
 const crowns=scene.children.find(v=>v.isInstancedMesh&&v.material===o.broadleafLeafMat);
 if(!stems||!crowns||!detail)return;
 const dst=[],N=stems.instanceMatrix.count,cost=stats.meadow;
 const dense=crowns3D('hi',low);
 crowns.material.map=cluster;crowns.material.alphaTest=.363;crowns.material.needsUpdate=true;
 const make=(geometry,source,label,near)=>{
   const m=new T.InstancedMesh(geometry,source.material,N);
   m.instanceMatrix.setUsage(T.DynamicDrawUsage);
   if(source.instanceColor)m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(N*3),3).setUsage(T.DynamicDrawUsage);
   m.count=0;m.visible=false;m.frustumCulled=false;m.matrixAutoUpdate=false;
   m.name='西湾 · '+(near?'近景':'远景')+label;
   if(near){
     m.castShadow=true;m.receiveShadow=true;
     // Use exactly the same bend and lean in the existing sun shadow pass.
     const depth=m.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,
       side:source.material.side,map:source.material.map,alphaTest:source.material.alphaTest});
     depth.customProgramCacheKey=()=>label+'-sun-'+low;
     depth.onBeforeCompile=(s,renderer)=>{
       const patch={vertexShader:s.vertexShader,fragmentShader:'',uniforms:s.uniforms};
       m.material.onBeforeCompile(patch,renderer);s.vertexShader=patch.vertexShader;
     };
   }
   scene.add(m);return m
 };
 for(const near of [false,true]){
   const t=make(near?detail:slender(),stems,'树干',near),c=make(near?dense:crowns.geometry,crowns,'树叶',near);
   c.instanceMatrix=t.instanceMatrix;
   dst.push({t,c,mat:t.instanceMatrix.array,col:c.instanceColor?.array,n:0,changed:false});
 }
 stems.visible=crowns.visible=false;
 const range=low?27:34,bound=new T.Sphere();
 show.push((p,frustum)=>{
   const src=stems.instanceMatrix.array,col=crowns.instanceColor?.array;
   for(const item of dst){item.n=0;item.changed=false}
   for(let i=0;i<stems.count;i++){
     const j=i*16,x=src[j+12],y=src[j+13],z=src[j+14],sx=src[j+5];
     const d=(p.x-x)**2+(p.z-z)**2;
     const near=d<range*range;
     if(!near){
       bound.center.set(x,y+3.63*sx,z);bound.radius=5.65*max(sx,Math.hypot(src[j],src[j+2]));
       if(!frustum.intersectsSphere(bound))continue;
     }
     const out=dst[near?1:0],n=out.n++,at=n*16;
     if(out.mat[at+12]===x&&out.mat[at+14]===z&&out.mat[at+5]===sx&&out.mat[at]===src[j])continue;
     out.changed=true;
     for(let k=0;k<16;k++)out.mat[at+k]=src[j+k];
     if(col)for(let k=0;k<3;k++)out.col[n*3+k]=col[i*3+k];
   }
   for(const {t,c,n,changed} of dst){
     t.count=c.count=n;t.visible=c.visible=n>0;
     if(n&&changed)for(const a of [t.instanceMatrix,c.instanceColor]){
       if(!a)continue;a.clearUpdateRanges();a.addUpdateRange(0,a.itemSize*n);a.needsUpdate=true;
     }
   }
   cost.near=dst[1].n;cost.far=dst[0].n;
 });
}
// Compact far trunk with the same base, whitewash and fork landmarks.
function slender(){
 const arr=[],ind=[];
 function stem(spine,n){
   for(let i=0;i<spine.length;i++){
     const [x,y,z,r]=spine[i],k=arr.length/3;
     for(let j=0;j<n;j++){
       const a=tau*j/n;
       arr.push(x+r*cos(a),y,z-r*sin(a));
       if(i){const l=k+j,h=k+(j+1)%n;ind.push(l-n,h-n,l,l,h-n,h)}
     }
   }
 }
 stem([[0,-.15,0,.23],[0,.32,0,.17],[.034,2.31,.067,.125],[-.14,3.85,.08,.064]],5);
 for(let i=0;i<4;i++){
   const a=i*2.4+.114,h=2.25+i*.224;
   stem([[.043-i*.036,h,.036+i*.017,.091],[cos(a)*1.17,h+1.34,sin(a)*1.16,.019]],3)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(arr,3));g.setIndex(ind);g.computeVertexNormals();return g;
}


