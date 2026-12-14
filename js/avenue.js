// 北部湾大道 · 路侧层。局部坐标沿实测 OSM 中心线递增；d>0 为西湾侧。
// 双向八车道、黄绿花坛、白帆灯和分流口参考 00:03–00:51；
// 路口距离及信号周期为玩法设定。所有图案在运行时绘制，不载入录屏、照片或广告。
import * as T from 'three';
import {street} from './roads.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const tau=Math.PI*2;
function seeded(seed=36659){return ()=>((seed=seed*48271%2147483647)-1)/2147483646}
function panel(w,h){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  return c.getContext('2d',{willReadFrequently:true});
}
function tex(ctx){
  const t=new T.CanvasTexture(ctx.canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=6;
  return t;
}
// Foliage is opaque only within each spray, not a solid green disk.
export function rainTreeMap(){
  const c=panel(512,512),r=seeded(820);
  for(let i=0;i<192;i++){
    const a=i*2.399963,d=Math.sqrt((i+.3)/192)*204,
     x=256+Math.cos(a)*d+(r()-.5)*34,y=260+Math.sin(a)*d*.96+(r()-.5)*31;
    const radius=22+r()*28;
    const scallop=c.createRadialGradient(x,y,0,x,y,radius);
    scallop.addColorStop(0,'#233b23');scallop.addColorStop(.68,'#2d4b29');scallop.addColorStop(1,'#29442400');
    c.fillStyle=scallop;c.fillRect(x-radius,y-radius,radius*2,radius*2);
    const shade=Math.sin(i*6.31)*.11;
    for(let j=0;j<80;j++){
      const t=j*2.4,b=Math.sqrt(r())*radius*1.23,X=Math.sin(t)*b,Y=Math.cos(t)*b;
      const n=Math.floor((.49+.24*r()+shade-.46*Y/radius-.0006*y)*5.6);
      c.fillStyle=['#1f3623','#2c4928','#405d2d','#506e35','#658843','#85a755','#b1bf64'][Math.min(6,Math.max(n,0))];
      c.beginPath();c.ellipse(x+X,y+Y,2+r()*4.5,1.4+r()*2.1,t+.5,0,tau);c.fill();
    }
  }
  return tex(c);
}

// Stems use a trunk-space coating; no duplicate thin cylinder or Z-fighting.
export function stemFinish(mat){
  mat.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 vBark;\n'+s.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\n vBark=vec2(position.y*length(instanceMatrix[1].xyz),position.x+position.z);');
    s.fragmentShader='varying vec2 vBark;\n'+s.fragmentShader.replace('#include <color_fragment>',
     '#include <color_fragment>\n float a=.95+.04*sin(vBark.y*91.)+.075*sin(vBark.x*68.); diffuseColor.rgb=mix(vec3(.69,.64,.55),diffuseColor.rgb,smoothstep(1.45,1.47,vBark.x+.035*sin(vBark.y*24.)))*a;');
  };
}

// Directional, per-instance colour batches. Compact the visible road cells into
// one draw per primitive, rather than one mesh per lamp/signal/plant.
function batch(scene,shape,material,name,limit=1800){
  const cells=new Map(),obj=new T.Object3D(),tint=new T.Color();
  let N=0;
  function add(x,y,z,w,h,d,col,angle=0,tilt=0,roll=0){
    const key=Math.floor(x/75)+Math.floor(z/75)*65536;
    let c=cells.get(key);
    if(!c){c={ids:[],data:[],color:[],box:new T.Box3()};cells.set(key,c)}
    obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(roll,angle,tilt,'YXZ');obj.updateMatrix();
    obj.matrix.toArray(c.data,c.data.length);tint.setHex(col).toArray(c.color,c.color.length);
    c.ids.push(N++);c.box.expandByPoint(obj.position);
  }
  function bake(){
    if(!N)return;
    let mesh=new T.InstancedMesh(shape,material,N);mesh.name=name;mesh.frustumCulled=false;
    mesh.setColorAt(0,tint.setHex(0xffffff));mesh.count=0;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.instanceColor.setUsage(T.DynamicDrawUsage);
    const links=[...cells.values()];for(const c of links){
      c.box.expandByScalar(15);c.data=new Float32Array(c.data);c.color=new Float32Array(c.color);c.last=-1;
    }
    const prev=scene.onBeforeRender,clip=new T.Frustum(),matrix=new T.Matrix4();
    scene.onBeforeRender=function(renderer,sc,camera,...args){
      prev.call(this,renderer,sc,camera,...args);
      clip.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      let count=0,dirty=false;
      for(const c of links){
        if(!clip.intersectsBox(c.box)||c.box.distanceToPoint(camera.position)>limit){c.last=-1;continue}
        if(c.last!==count){
          c.last=count;dirty=true;
          mesh.instanceMatrix.array.set(c.data,16*count);mesh.instanceColor.array.set(c.color,3*count);
        }
        count+=c.ids.length;
      }
      if(dirty)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
      mesh.count=count;
    };
    scene.add(mesh);return mesh;
  }
  return {add,bake};
}
function treeShade(palm){
  const c=panel(256,512),r=seeded(12);
  const f=c.createRadialGradient(128,142,3,128,142,115);
  f.addColorStop(0,palm?'#0b131caa':'#101d2bdd');f.addColorStop(.68,palm?'#0b131c33':'#101d2b99');f.addColorStop(1,'#101d2b00');
  c.fillStyle=f;c.fillRect(0,0,256,264);c.fillStyle='#10202db3';
  c.strokeStyle='#111e2caa';c.lineWidth=7;c.beginPath();c.moveTo(128,511);c.lineTo(128,151);c.stroke();
  for(let i=0;i<(palm?17:160);i++){
    c.save();c.translate(128,144);c.rotate(i*2.4);
    const s=.55+r()*.45;c.scale(s,s);
    if(palm){
      c.lineWidth=3;c.beginPath();c.moveTo(0,0);c.lineTo(0,106);c.stroke();
      for(let j=3;j<98;j+=5){
        const a=16*Math.sin(j*.033);c.beginPath();c.moveTo(-a,j+8);c.lineTo(0,j);c.lineTo(a,j+8);c.stroke();
      }
    }else{
      c.beginPath();c.ellipse(0,r()*112,7+r()*16,6+r()*14,r(),0,tau);c.fill();
    }
    c.restore();
  }
  return tex(c);
}
function lush(){
  const c=panel(128,128),r=seeded(954);
  c.fillStyle='#a5a5a5';c.fillRect(0,0,128,128);
  for(let i=0;i<3000;i++){
    const k=Math.round(128+r()*126);
    c.fillStyle='rgb('+k+','+k+','+k+')';
    c.beginPath();c.ellipse(r()*128,r()*128,.7+r()*1.8,.5+r(),r()*tau,0,tau);c.fill();
  }
  const map=tex(c);map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(3,1.6);
  return new T.MeshStandardMaterial({map,roughness:.93});
}
function signArt(type){
  const c=panel(768,384);
  const txt=(s,x,y,k,w,color='#fff')=>{c.fillStyle=color;c.font='600 '+k+'px "PingFang SC","Microsoft YaHei",sans-serif';
    c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y,w)};
  const line=(p,q,u,v,t,color='#fff')=>{c.strokeStyle=color;c.lineWidth=t;c.beginPath();c.moveTo(p,q);c.lineTo(u,v);c.stroke()};
  if(type==='limit'){
    for(let j=0;j<3;j++){
      const x=128+256*j;
      c.fillStyle=j===2?'#255dad':'#fff';c.beginPath();c.arc(x,118,102,0,tau);c.fill();c.strokeStyle='#d7312c';c.lineWidth=16;c.stroke();
      if(j===0)txt('65',x,122,132,150,'#141a1f');
      else if(j===1){txt('◀',x,116,86,88,'#101518');line(x-27,128,x-21,157,13,'#101518');line(x-71,50,x+70,190,15,'#dc3128')}
      else {line(x-65,50,x+65,186,15,'#d5332b');line(x+65,50,x-65,186,15,'#d5332b')}
    }
    c.fillStyle='#eff2ed';c.fillRect(105,252,558,112);txt('主 车 道',384,310,77,496,'#12191c');
  }else{
    c.fillStyle=type==='road'?'#157e62':'#165390';c.fillRect(0,0,768,384);
    c.lineWidth=8;c.strokeStyle='#fff';c.beginPath();c.roundRect(12,12,744,360,21);c.stroke();
    if(type==='road'){
      txt('北部湾大道',384,155,132,680);txt('BEIBUWAN DADAO',384,289,56,680);
    }else if(type==='turn'){
      txt('南',71,68,68,70);txt('S',71,136,35,48);
      txt('防城港国际港航中心',409,53,42,530);
      txt('防城港保税物流中心',409,106,42,530);
      txt('港口区人民政府',409,159,42,530);txt('防城港市高级中学',409,212,42,530);
      line(121,249,657,249,4);txt('兴港大道',302,292,54,350);txt('Xinggang Avenue',302,342,27,350);
      line(656,345,656,259,12);line(512,291,656,291,12);line(512,291,562,264,12);line(512,291,562,318,12);
    }else{
      txt('请按方向选定车道',384,315,61,670);
      for(let i=0;i<4;i++){
        const x=120+i*174;
        line(x,229,x,62,21);line(x,60,x-36,108,17);line(x,60,x+36,108,17);
        if(i===0||i===3){const dir=i?1:-1;line(x,149,x+dir*62,149,16);line(x+dir*62,149,x+dir*32,121,13);line(x+dir*62,149,x+dir*32,177,13)}
        if(i<3)for(let y=51;y<245;y+=55)line(x+87,y,x+87,y+33,6);
      }
    }
  }
  return tex(c);
}

export function avenue(scene,axis,walk,arch,foot,palms,broad,ribbon){
  const r=seeded(),{road,crossings}=walk,full=street(axis),zero=full.at((axis.length-24)/(axis.length-1));
  const P=(m,d=0)=>m<0||m>road.end?full.pose(m+zero,d):road.pose(m,d);
  const S=(p,d,q=0)=>[p.x+Math.cos(p.h)*d-Math.sin(p.h)*q,p.z-Math.sin(p.h)*d-Math.cos(p.h)*q];
  const mineral=new T.MeshStandardMaterial({roughness:.88}), green=lush();
  const shapes=[
    batch(scene,new T.BoxGeometry(),mineral,'路缘、地面与标识'),
    batch(scene,new T.CylinderGeometry(.5,.5,1,8),mineral,'灯杆及交通杆',780),
    batch(scene,new T.SphereGeometry(.5,8,5),green,'彩叶剪植和球冠',820),
    batch(scene,new T.BoxGeometry(),green,'分隔带地被',1100),
    batch(scene,new T.CylinderGeometry(.13,.62,1,4,1,false,Math.PI*.25),mineral,'檐口与遮棚',840),
    batch(scene,new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.97,polygonOffset:true,polygonOffsetFactor:-.08,polygonOffsetUnits:-1}),'地面反光标线与路边细节',670)];
  function place(k,p,d,q,y,w,h,t,c,a=0,b=0,l=0){
    const [x,z]=S(p,d,q);shapes[k].add(x,y,z,w,h,t,c,p.h+a,b,l);
  }
  const box=(...a)=>place(0,...a),rod=(p,d,q,y,diam,h,c)=>place(1,p,d,q,y,diam,h,diam,c);
  const leaf=(...a)=>place(2,...a),bed=(...a)=>place(3,...a),paint=(...a)=>place(5,...a);
  const at=(m,d)=>{const p=P(m,d);return[p.x,p.z]};
  const clear=(p,d,pad=0)=>!walk.crossingAt(...S(p,d),pad);
  const archM=road.at(.68),footM=road.at(.16);
  const skip=(m,span=0)=>Math.abs(m-archM)<48+span||Math.abs(m-footM)<15+span;
  const fence=m=>m>935&&m<1095;
  const roadEdge=(m,s)=>!skip(m,.8)&&!(s<0&&m>52&&m<67)&&!(m>287&&m<313&&s<0)&&!(m>452&&m<478&&s===1)&&!(m>969&&m<993&&s<0);
  const asphalt=0x5f6064,stone=0xc6c3b6,steel=0xc3c8ca,ink=0x293338,cream=0xf1eee3;
  const lightState=[],plates=new Map(),facings=new Map(),planted=[],lampSpots=[];
  function board(p,d,q,y,w,h,type,s=1){
    if(type!=='limit')box(p,d,q,y,w+.05,h+.04,.135,0x99a3a7);
    if(type!=='limit')for(const dy of [-.28,.28])box(p,d,q+.10*s,y+h*dy,w,.066,.074,0x616e73);
    if(!plates.has(type))plates.set(type,new T.MeshBasicMaterial({map:signArt(type),alphaTest:.47}));
    const [x,z]=S(p,d,q-.080*s);
    let list=facings.get(type);if(!list){list=[];facings.set(type,list)}
    list.push(new T.PlaneGeometry(w,h).rotateY(p.h+(s<0?Math.PI:0)).translate(x,y,z));
  }
  // Vary the beds in three palettes: gold privet base, burgundy swashes and
  // groups of spherical green shrubs. No tall centre palms on the bay section.
  for(let m=-402;m<road.end+41;m+=2.12){
    const p=P(m);if(Math.abs(m-archM)<44.8)continue;
    const base=Math.floor((m+3000)/19)%5,shade=[0xa8be39,0x7f9d39,0x9ab439,0x91ae3c,0x688b37][base];
    if(!walk.medianGap(m)&&clear(p,0,1.10)){
      const c=fence(m);
      box(p,0,0,.266,3.65,.153,2.155,stone);
      bed(p,0,0,.442,3.22,.269,2.17,c?0x446532:shade);
      if(c){
        for(let s of [-1,1]){
          box(p,s*1.44,0,.95,.048,1.13,.067,0x126945);
          box(p,s*1.44,0,1.48,.05,.071,2.16,0x1b764b);
          box(p,s*1.44,0,.64,.05,.075,2.16,0x1b764b);
          for(let j=-5;j<=5;j++)paint(p,s*1.44,j*.197,1.04,.035,.808,.026,0x145c43);
        }
      }
      const swash=(m+1400)%28.1,ball=(m+1143)%13.6;
      if(swash<5.8){
        leaf(p,(swash-2.9)*.44,0,.68,1.40,.66,3.39,base===2?0x6f913c:0x9d334a,.42);
      }else if(!c||ball>6.4){
        const d=Math.sin(m*.18)*.79;
        const n=ball<4.1?1.02:ball<7.82?.62:.46;
        leaf(p,d,0,.59+n*.38,1.38+n*1.20,n*1.83,2.84+r()*.7,[0x48703a,0x688c34,0x375f35,0x52793e,0x719447][Math.floor(r()*5)]);
        if(base!==1&&n>.50)leaf(p,-Math.sign(d)*.96,.6,.73,.88,.77,1.61,ball<3.8?0x773143:0x769e38);
      }
    }
    for(const s of [-1,1]){
      if(s<0&&(Math.abs(m-61.1)<4.3||Math.abs(m-452.5)<4.82))continue;
      if(!clear(p,19.76*s,1.23)||!roadEdge(m,s))continue;
      box(p,19.76*s,0,.273,2.68,.244,2.14,stone);
      bed(p,19.76*s,0,.49,2.24,.27,2.155,[0x7a993c,0x59923e,0x5a833a,0x71953f,0x6a9241][base]);
      if(base===0||base===2)bed(p,20.32*s,0,.617,.95,.33,2.152,base===0?0x8f3542:0xb9c53d);
      if(m>0&&m<1200&&base===3)leaf(p,19.74*s,0,.651,1.94,.69+r()*.48,2.6,0x4e803d);
      paint(p,18.54*s,-.95,.40,.234,.012,.021,0x7e7970);
    }
  }
  // A real opening everywhere the movement model has an opening (including at
  // the store forecourt); outer strips terminate before the first paint line.
  const lensGeo=new T.SphereGeometry(.165,12,7),lensArray=[];
  for(const c of crossings) {
    for(let i=-26;i<=26;i++){
      const d=i*1.12;
      paint(c,d,0,Math.abs(d)<18.43?.257:.214,.51,.018,4.51,0xe2e0d5);
    }
    for(const s of [-1,1]){
      box(c,s*19.76,0,.184,2.90,.036,13.88,asphalt);
      paint(c,s*10.06,-s*3.82,.256,15.74,.018,.35,cream);
      paint(c,s*25,-s*3.82,.211,7.5,.015,.32,cream);
      // White approach diamonds, stop arrows and boxed tactile warning strips.
      for(const d of [3.90,8.0,12.16,16.23]){
        const a=P(c.m-22*s),D=d*s;
        for(const dx of [-1,1])for(const q of [-1,1])paint(a,D+.304*dx,q*.574,.256,.093,.017,1.33,0xd9dbd6,-q*dx*.49);
        if(!c.lights)continue;
        const b=P(c.m-11.27*s);
        paint(b,D,0,.259,.204,.015,3.37,cream);
        for(const dx of [-1,1])paint(b,D+dx*.336,s*1.13,.259,.245,.016,1.54,cream,s*dx*.462);
      }
      for(const q of [-1,1])paint(c,30.5*s,q*1.56,.175,1.76,.022,.41,0xd7ad42);
      if(!c.lights)continue;
      // One roadside cantilever per direction. Rear faces are dark steel.
      const q=s*7.93, d=19.72*s;
      rod(c,d,q,3.965,.27,7.55,steel);rod(c,d,q,.812,.425,1.34,0x79828a);
      box(c,12.08*s,q,7.53,15.55,.195,.211,steel);
      box(c,16.54*s,q,7.15,6.17,.092,.123,steel,0,.123*s);
      walk.post(...S(c,d,q),.245,'lamp');
      for(const a of [6.14,14.45]){
        box(c,a*s,q,6.57,.62,1.70,.342,0x1c2529);
        for(let i=0;i<3;i++){
          const y=7.09-i*.52;paint(c,a*s,q-.28*s,y+.20,.472,.044,.29,0x111a21);
          const [x,z]=S(c,a*s,q-.182*s);lensArray.push({x,y,z,h:c.h,id:c.id,i});
        }
      }
    }
  }
  const lights=new T.InstancedMesh(lensGeo,new T.MeshBasicMaterial({toneMapped:false}),lensArray.length);
  const dummy=new T.Object3D(),color=new T.Color();
  lights.name='北部湾大道 · 分向信号灯';
  lensArray.forEach((v,i)=>{dummy.position.set(v.x,v.y,v.z);dummy.rotation.y=v.h;dummy.scale.set(1,1,.44);dummy.updateMatrix();lights.setMatrixAt(i,dummy.matrix)});
  const update=t=>{
    let dirty=false;
    lensArray.forEach(({id,i},j)=>{
      const k=walk.signal(id,t),on=k===['red','amber','green'][i];
      if(lightState[j]===on)return;
      lightState[j]=on;dirty=true;lights.setColorAt(j,color.setHex(on?[0xff3428,0xffc327,0x26ee87][i]:[0x442322,0x37302a,0x163835][i]));
    });
    if(dirty)lights.instanceColor.needsUpdate=true;
  };
  update(0);scene.add(lights);
  // White chevrons feed a yellow-and-black splitter nose. Do not leave a
  // solid raised island in a lane exit, even when the asphalt bends.
  for(const [m,s] of [[313,-1],[452,1],[993,-1]]){
    const p=P(m);
    for(let i=0;i<9;i++)for(const side of [-1,1]){
      const w=.20+.094*i,q=1.25+i*1.85;
      paint(p,19.71*s+side*w*.50,q*s,.211,.175,.018,w*1.68,cream,side*s*.674);
    }
    for(let j=0;j<8;j++)box(p,19.72*s+(j-3.5)*.328,-.32*s,.442,.332,.33,.245,j%2?0xf6bd3c:0x302f2d);
    const dir=-s;
    rod(p,19.77*s,-2.4*s,2.61,.143,4.81,steel);
    walk.post(...S(p,19.77*s,-2.4*s),.155,'lamp');
    board(p,19.78*s,-2.4*s,4.29,3.9,1.93,'limit',dir);
  }
  // Solid dashed bands and bus markings are local to the bridge approach.
  for(const side of [-1,1]){
    for(const m of [685,699,713]){
      const p=P(side>0?m:2*archM-m);
      for(let j=0;j<3;j++)paint(p,side*10.09,j*.275,.26,15.17,.017,.132,0xe3bd68);
    }
  }
  for(const [m,s,type] of [[139,1,'lanes'],[348,-1,'lanes'],[521,1,'lanes'],[1076,1,'turn']]){
    const p=P(m);
    rod(p,s*19.78,0,4.93,.235,9.36,steel);walk.post(...S(p,19.78),.17,'lamp');
    for(const y of [7.41,8.88])box(p,14.85*s,0,y,10.06,.151,.16,steel);
    board(p,s*14.02,-s*.23,8.15,8.35,3.77,type,s);
  }
  for(const [m,s] of [[51,1],[142,-1],[359,-1],[487,1],[595,-1],[1135,1]]){
    const p=P(m);
    if(!clear(p,s*30.43,1.3))continue;
    rod(p,30.43*s,0,1.89,.134,3.59,steel);
    walk.post(...S(p,30.43*s),.18,'lamp');
    board(p,30.43*s,-s*.085,3.68,3.68,1.49,'road',s);
  }

  // OSM stops project to m≈71 and 452.5. Put the shelters on the separator
  // by the marked boarding points and clear both the signal and walk openings.
  for(const [m,name] of [[61.1,'阳光海岸三号门站'],[452.5,'桃源街口站']]){
    const p=P(m,-19.76);
    const c=panel(768,128);
    c.fillStyle='#165c55';c.fillRect(0,0,768,128);
    c.fillStyle='#e0c382';c.fillRect(0,117,768,8);
    c.fillStyle='#f1f4e8';c.font='bold 83px PingFang SC';c.textAlign='center';c.textBaseline='middle';c.fillText(name,380,61,682);
    const sign=new T.Mesh(new T.PlaneGeometry(5.43,.884),new T.MeshBasicMaterial({map:tex(c)}));
    const [X,Z]=S(p,1.13);sign.position.set(X,2.899,Z);sign.rotation.y=p.h+Math.PI/2;
    sign.name=name;scene.add(sign);
    for(const q of [-3.05,3.05]){
      rod(p,-.79,q,1.74,.136,3.03,steel);
      box(p,0,q,3.23,2.17,.118,.166,steel);
      walk.post(...S(p,-.79,q),.114,'column');
      for(const d of [-.62,.62])rod(p,d,q*.61,.532,.067,.71,steel);
    }
    box(p,0,0,.855,.59,.132,4.56,0xa47655);
    box(p,-.31,0,1.16,.082,.41,4.56,0x745b46);
    box(p,0,0,3.35,2.14,.182,7.21,0x60908a);
    box(p,0,0,3.466,2.21,.094,7.44,0xc6d0cb);
    box(p,1.07,0,2.895,.096,.89,5.56,0x1c514d);
    walk.line(S(p,0,-2.22),S(p,0,2.22),'bench',.29);
    // Replace the clipped shrub beneath the shelter with its boarding slab.
    box(p,0,0,.312,2.37,.265,7.58,0xbdbaae);
    walk.path([S(p,0,-2.93),S(p,0,2.93)],2.35,.445,'street','walk');
  }

  // Give each world-limit crossing a visible end. These are game boundaries,
  // not claims that the actual avenue is closed or under construction.
  const limitPanel=panel(768,176);
  limitPanel.fillStyle='#23414e';limitPanel.fillRect(0,0,768,176);
  limitPanel.fillStyle='#f6bb49';limitPanel.fillRect(0,0,768,11);limitPanel.fillRect(0,165,768,11);
  limitPanel.fillStyle='#fff9df';limitPanel.font='bold 75px PingFang SC';limitPanel.textAlign='center';limitPanel.textBaseline='middle';
  limitPanel.fillText('前方区域暂未开放',384,88);
  plates.set('limitPanel',new T.MeshBasicMaterial({map:tex(limitPanel)}));
  for(const [x,z,H,L,s] of [[walk.shoreX(-625)+.7,-625,0,529.3-walk.shoreX(-625),1],[walk.shoreX(814)+.7,814,0,529.3-walk.shoreX(814),-1],[530,814,Math.PI/2,1439,-1]]){
    const p={x,z,h:H};
    let last=-200;
    for(let d=1.54;d<L;d+=3.07){
      const [X,Z]=S(p,d);
      const {y,terrain}=walk.sample(X,Z),road=terrain==='road';
      if(road){
        if(d-last>30){board(p,d,.0,y+1.94,4.28,.994,'limitPanel',s);box(p,d,0,y+1.03,.118,1.74,.146,steel);last=d}
        box(p,d,0,y+.44,3.06,.87,.334,0xd7d4cb);
        for(let i=-2;i<=2;i++)box(p,d+i*.603,0,y+.484,.27,.61,.34,0xe36732,0,-.46);
        box(p,d,0,y+.9,3.07,.073,.36,0x544e49);
      }else{
        box(p,d,0,y+.49,3.12,.105,.183,0x657165);
        box(p,d,0,y+1.05,3.12,.099,.164,0x818b80);
        rod(p,d,0,y+.547,.18,1.22,0x9da597);
      }
    }
  }
  for(const [k,list] of facings){
    const mesh=new T.Mesh(mergeGeometries(list),plates.get(k));mesh.name='路牌 · '+k;scene.add(mesh);list.forEach(g=>g.dispose());
  }

  // The white asymmetric sail is on the lateral tree belts, with a pair of
  // short red banners below. Keep all shafts beyond the marked motor lanes.
  const sails=[];
  function sail(p,s){
    const a=19.73*s;
    const pts=[[a,12.34],[a-1.76*s,10.98],[a,9.07]];
    const verts=pts.flatMap(([d,y])=>{const [x,z]=S(p,d,0);return [x,y,z]});
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts.slice(0,9),3));g.computeVertexNormals();sails.push(g);
  }
  for(let m=-390;m<road.end+20;m+=32.28){
    if(skip(m,4))continue;
    const p=P(m);
    for(const s of [-1,1]){
      if(s<0&&(Math.abs(m-61.1)<5||Math.abs(m-452.5)<5))continue;
      if(!roadEdge(m,s)||!clear(p,s*19.76,6.5)||crossings.some(c=>c.lights&&Math.abs(m-c.m-7.93*s)<5.2))continue;
      const d=19.76*s,[x,z]=S(p,d);
      lampSpots.push({x,z,heading:p.h});walk.post(x,z,.207,'lamp');
      rod(p,d,0,6.49,.136,12.22,0xd1dedf);rod(p,d,0,1.09,.277,1.65,0xafbec1);
      rod(p,d,0,9.17,.161,.44,0x4285a3);
      for(const a of [-1,1]){
        const L=a===s?2.05:3.21;
        box(p,d+L*a/2,0,8.84,L,.126,.132,0xe4e8df,0,.148*a);
        box(p,d+L*a*.91,0,8.87+L*.07,1.19,.14,.27,0xdde5e3);
        box(p,d+L*a*.91,0,8.78+L*.07,1.01,.043,.23,0xfef0bf);
        if(m>198&&m<1157){
          box(p,d+a*.491,0,5.24,.78,1.19,.044,0xbd3033);
          box(p,d+.49*a,0,5.885,.909,.047,.061,steel);
        }
      }
      sail(p,s);
    }
  }
  if(sails.length){
    const flags=new T.Mesh(mergeGeometries(sails),new T.MeshStandardMaterial({color:0x239dbd,roughness:.72,side:T.DoubleSide}));
    flags.name='蓝白风帆';scene.add(flags);
  }

  // Place actual tree centers off the paths. The thin herbaceous border is
  // traversable; unlike a trunk it is not an invisible full-height obstacle.
  function plant(m,d,type,scale,stretch=1){
    const p=P(m,d),x=p.x,z=p.z;
    if(skip(m,1.25)||!clear(p,0,1.15))return;
    if(d< -18.5&&d> -21.05&&(Math.abs(m-61.1)<5.9||Math.abs(m-452.5)<5.9))return;
    if(d< -23.35&&m>=43&&m<=112)return;
    if(d>35&&m>410&&m<443&&d<46)return;
    if(m>1201&&d<0)return;
    if(d>34&&(walk.sample(x,z).terrain!=='grass'||x-walk.shoreX(z)<walk.beachWidth(z)+4))return;
    if(lampSpots.some(L=>(L.x-x)**2+(L.z-z)**2<3.55))return;
    if(walk.segments.some(o=>{
      if(!['building','lamp','pillar','column','bench','handrail','wall'].includes(o.kind))return false;
      const ax=o.a[0],az=o.a[1],u=o.b[0]-ax,v=o.b[1]-az;
      const t=Math.max(0,Math.min(1,((x-ax)*u+(z-az)*v)/(u*u+v*v||1)));
      return (x-ax-u*t)**2+(z-az-v*t)**2<2.3;
    }))return;
    const item=[x,z,scale,stretch];
    (type==='p'?palms:broad).push(item);
    planted.push({x,z,type,scale});
  }
  const trail=m=>54+8.2*Math.sin(m*.046)+3.3*Math.sin(m*.079);
  for(let m=-365;m<road.end;m+=10.45){
    if(skip(m,1.45))continue;
    for(const s of [-1,1]){
      if(roadEdge(m,s))plant(m,s*19.73,s<0&&m>285&&m<442?'b':'p',1.05+r()*.170,1.12);
      if(s===1&&m>363&&m<499)continue;
      plant(m+3.1+r(),s*(32.49+r()*.58),'b',1.56+r()*.55,.89+r()*.21);
    }
    const v=m+3.3;
    if(m<694){
      for(const d of [38+r()*3,59+r()*10,73+r()*19,96+r()*8]){
        if(Math.abs(d-trail(v))<4||d>72&&r()>.59||m>530&&d>70)continue;
        const j=v+1+r()*6;
        if(Math.abs(trail(j)-d)>4.2)plant(j,d,r()<.12?'p':'b',1.22+r()*.86,.89+r()*.28);
      }
    }else if(m>897&&m<1174)plant(v,37.7,'b',1.40+r()*.53);
    if(m<520||m>855)plant(m+6,-(41+r()*5),'b',1.34+r()*.65);
  }
  // Coastal loop is physically joined to the park path and does not end on
  // the fast lane. Use the same sampled vertices for paving and foot height.
  const loop=[];for(let m=-190;m<555;m+=3.6)loop.push(at(m,trail(m)));
  loop.push([-158,114],[-168,115.5],walk.waypoints.park);
  loop.unshift([walk.shoreX(-510)+walk.beachWidth(-510)+6,-510],at(-194,91));
  const path=(pts,w,y,tint,zone='promenade')=>{
    const g=ribbon(pts,w,y);if(!g)return;
    const mesh=new T.Mesh(g,new T.MeshStandardMaterial({color:tint,roughness:.96,side:T.DoubleSide}));
    mesh.name='滨海慢行环线';scene.add(mesh);walk.deck(g,'walk',zone);
  };
  path(loop,4.58,-.167,0xe8dcc2);path(loop,4.11,-.157,0xb4493c);
  for(const c of crossings.filter(a=>a.m<600)){
    path([S(c,31.6),S(c,39.6),at(c.m,trail(c.m))],4.36,-.170,0xd2c6ad);
  }

  // Use the existing ground classifier to plant behind the curved walks and
  // break up empty lawn. Trees never occupy a trail, old canopy or shop lane.

  for(let z=-504;z<698;z+=7.5){
    const edge=walk.shoreX(z)+walk.beachWidth(z);
    const rows=z<0?6:(z<295?8:3);
    for(let i=0;i<rows;i++){
      if(r()<(z<0?.34:.47))continue;
      const x=edge+18+i*9+r()*9,Z=z+(r()-.5)*7;
      if(z>70&&z<140&&x< -185||z>90&&z<156&&x< -152)continue;
      if(z>175&&z<245&&x< -269)continue;
      if(z< -303&&z> -347||z> -267&&z< -247)continue;
      if(z< -603||!Number.isFinite(x)||x>530||walk.sample(x,Z).terrain!=='grass')continue;
      if(![[-2,0],[2,0],[0,-2],[0,2]].every(([a,b])=>walk.sample(x+a,Z+b).terrain==='grass'))continue;
      if(walk.segments.some(o=>o.kind!=='median'&&Math.abs(o.a[0]-x)<4&&Math.abs(o.a[1]-Z)<4))continue;
      if(planted.some(a=>(a.x-x)**2+(a.z-Z)**2<26))continue;
      const type=r()<.13?'p':'b',scale=type==='p'?.91+r()*.22:1.04+r()*.95;
      (type==='p'?palms:broad).push([x,Z,scale]);planted.push({x,z:Z,scale,type});

      if(r()>.56)leaf({x,z:Z,h:0},0,0,.345,3.4,1.32,3.29,0x527739);
    }
  }
  // Shaded stalls set back from the pavement. No product logos, photographic
  // face/plate textures or captured shop images.
  for(const [m,tone] of [[537,0x175691],[541,0x806796],[545,0x285195],[549,0xc97555],[553,0x436b71]]){
    const p=P(m,-37.73);
    place(4,p,0,0,2.59,4.05,.86,4.46,tone);
    box(p,0,0,2.15,3.47,.29,3.86,tone);
    for(const d of [-1.52,1.52])for(const q of [-1.62,1.62]){
      rod(p,d,q,1.01,.056,2.54,steel);walk.post(...S(p,d,q),.067,'furniture');
    }
    box(p,1,0,.25,1.02,1.05,3.06,0x936d49);
    walk.line(S(p,1,-1.36),S(p,1,1.36),'furniture',.48);
    for(let j=-2;j<=2;j++){
      box(p,1,j*.59,.813,.94,.126,.55,0xccaa74);
      for(let k=-1;k<=1;k++)paint(p,1+k*.245,j*.59,.947,.186,.23,.36,[0x8aba42,0xe5b454,0xc75339,0xeeceb0,0xa6b750][j+2]);
    }
  }
  // Broad paved shoulders, short bollards and paired green bins seen on the
  // inland service street. Each remains outside the 21.05–29.45 m cycle lane.
  for(const [m,s] of [[130,-1],[319,-1],[357,1],[410,1],[505,-1],[599,-1],[683,1],[1024,-1]]){
    const p=P(m);if(!clear(p,s*30.4,9.6))continue;
    for(const d of [-.36,.36]){
      box(p,30.56*s,d,.62,.55,.914,.648,d>0?0x79a849:0x3a9263);
      box(p,30.56*s,d,1.12,.59,.142,.70,0x397546);
      paint(p,30.25*s,d,.896,.035,.188,.432,0x17382e);
      walk.post(...S(p,30.56*s,d),.32,'furniture');
    }
    for(let q=2.18;q<9;q+=2.24){
      rod(p,30.19*s,q,.577,.119,.825,cream);
      rod(p,30.19*s,q,.793,.123,.135,0xce4737);
      walk.post(...S(p,30.19*s,q),.071,'bollard');
    }
  }
  // Bridge footage 02:03–02:21: yellow dashed outer lane, white legends,
  // actual refuge channel between white arches and a separate red outer path.
  for(const s of [-1,1]){
    const p=P(archM);
    for(let q=-43;q<42;q+=11){
      paint(p,s*14.20,q+2.01,.272,.18,.016,4.14,0xf5cd68);
    }
    const c=panel(128,768);
    c.textAlign='center';c.textBaseline='middle';c.fillStyle='#eee9db';c.font='bold 101px PingFang SC';
    [...'公交专用'].forEach((glyph,i)=>c.fillText(glyph,64,104+183*i));
    const name=new T.Mesh(new T.PlaneGeometry(1.31,9.46).rotateX(-Math.PI/2),
      new T.MeshStandardMaterial({map:tex(c),transparent:true,alphaTest:.38,side:T.DoubleSide}));
    const [x,z]=S(p,s*16.07,-s*30.87);name.position.set(x,.276,z);name.rotation.y=p.h+(s<0?Math.PI:0);
    name.name='桥面公交道';scene.add(name);
  }
  const shadow=[];
  for(const isPalm of [true,false]){
    const map=treeShade(isPalm),mat=new T.MeshBasicMaterial({map,transparent:true,opacity:.36,depthWrite:false});
    const group=batch(scene,new T.PlaneGeometry().rotateX(-Math.PI/2),mat,'树荫',510);
    for(const {x,z,scale,type} of planted){
      if((type==='p')!==isPalm)continue;
      const l=(isPalm?14.4:9.38)*scale,w=(isPalm?8.45:6.96)*scale;
      const X=x+l*.41,Z=z-l*.282;
      const y=Math.max(walk.sample(x,z).y,walk.sample(X,Z).y);
      group.add(X,y>.14?.284:y+.018,Z,w,1,l,0xffffff,-.976);
    }
    group.bake();shadow.push(mat);
  }
  for(const group of shapes)group.bake();
  const mode=m=>{shadow.forEach((s,i)=>s.opacity=m==='night'?.096:m==='day'?(i?.42:.39):.34)};
  return {mode,update,lampSpots};
}

