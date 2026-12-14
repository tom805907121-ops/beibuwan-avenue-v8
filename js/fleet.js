import {detailCar,shell} from './coachwork.js';
import {builder} from './street-mesh.js';
import {createWalker} from './walkers.js';
import {street} from './roads.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { sampleCenterline } from './world.js';

// Soft tyre occlusion and lamp bloom, generated once, shared across vehicles.
const stamp=document.createElement('canvas');stamp.width=stamp.height=128;
const brush=stamp.getContext('2d'),falloff=brush.createRadialGradient(64,64,0,64,64,64);
for(const [t,a] of [[0,1],[.35,.76],[.72,.23],[1,0]])falloff.addColorStop(t,'rgba(255,255,255,'+a+')');
brush.fillStyle=falloff;brush.fillRect(0,0,128,128);
const feather=new THREE.CanvasTexture(stamp);
function decal(w,h,alpha,x,z,color=0x080812,glow=false){
 const plane=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color,transparent:true,map:feather,opacity:alpha,depthWrite:false,blending:glow?THREE.AdditiveBlending:THREE.NormalBlending,toneMapped:false}));
 plane.rotation.x=-Math.PI/2;plane.position.set(x,0,z);return plane
}
function normalizeGLBModel(root, targetH, rotY, offsetPos) {
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  const scale = targetH / Math.max(0.01, size.y);
  root.scale.setScalar(scale);
  root.position.set(
    -center.x * scale + offsetPos.x,
    -box.min.y * scale + offsetPos.y,
    -center.z * scale + offsetPos.z
  );
  const wrap = new THREE.Group();
  wrap.add(root);
  wrap.rotation.y = rotY;
  wrap.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return wrap;
}

/**
 * 加载主角（西湾街坊 + 电动踏板车 .glb），精准出生在真实北部湾大道起点
 */
let scooterSource;
export function createHeroRig(scene, startSample, onLoaded,ambient=false) {
  const rig = new THREE.Group();
  const spawn = startSample.pos.clone().addScaledVector(startSample.right, 3.8);
  rig.position.set(spawn.x, 0.12, spawn.z);
  rig.rotation.y = startSample.heading;
  scene.add(rig);

  const placeholder = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 0.85, 1.75),
    new THREE.MeshStandardMaterial({ color: 0xffcc00 })
  );
  body.position.y = 0.55;
  placeholder.add(body);
  rig.add(placeholder);

  const loader = new GLTFLoader();
  let loadedCount = 0;

  function checkDone() {
    loadedCount++;
    if (loadedCount === 1) {
      rig.remove(placeholder);
      // Retain the painted colours of the helmet against the sunset.
      rig.traverse(o=>{
        if(o.isMesh && o.material?.isMeshStandardMaterial && o.material.map){
          o.material.emissiveMap=o.material.map;
          o.material.emissive.setHex(0xffffff);
          o.material.emissiveIntensity=.16;
        }
      });
      if (onLoaded) onLoaded();
    }
  }

  scooterSource??=loader.loadAsync('./models/scooter.glb');
  scooterSource.then((gltf) => {
    // 旋转 -Math.PI/2 使车头严格朝向 -Z（前行方向），车尾「桂P·8866」面向追尾镜头
    const scooter = normalizeGLBModel(gltf.scene.clone(), 1.28, -Math.PI / 2, new THREE.Vector3(0, 0, 0));
    rig.add(scooter);
    checkDone();
  }, () => checkDone());

  // 车头 LED 远光灯（日落/夜景自动照亮前方北部湾大道路面）+ 红色尾灯
  const headlight = ambient?new THREE.Group():new THREE.SpotLight(0xfff4d6, 0, 58, Math.PI * 0.28, 0.55, 1.2);
  headlight.position.set(0,.77,-.617);
  const hlTarget = new THREE.Object3D();
  hlTarget.position.set(0, 0.05, -24);
  rig.add(hlTarget);
  headlight.target = hlTarget;
  rig.add(headlight);

  const redLamp=new THREE.Sprite(new THREE.SpriteMaterial({map:feather,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,color:0xff2b18,opacity:.64,toneMapped:false}));
  redLamp.position.set(0,.603,.785);redLamp.scale.set(.43,.25,1);rig.add(redLamp);
  const shadow=new THREE.Group();
  shadow.add(decal(1.35,2.65,.72,0,0),decal(.39,.72,.93,0,.59),decal(.39,.72,.93,0,-.59),decal(1.62,3.26,.24,-.39,.25));
  const tail=decal(.48,2.35,.42,0,1.48,0xff2416,true);shadow.add(tail);
  scene.add(shadow);Object.assign(rig.userData,{shadow,tail,redLamp});
  const plateCanvas=document.createElement('canvas');
  plateCanvas.width=256;plateCanvas.height=72;
  const pc=plateCanvas.getContext('2d');pc.fillStyle='#0b4393';pc.fillRect(0,0,256,72);
  pc.fillStyle='#fff';pc.textAlign='center';pc.font='bold 54px sans-serif';pc.fillText('桂P·8866',128,54);
  const tex=new THREE.CanvasTexture(plateCanvas);tex.colorSpace=THREE.SRGBColorSpace;
  const plate=new THREE.Mesh(new THREE.PlaneGeometry(.225,.085),new THREE.MeshBasicMaterial({map:tex}));
  plate.position.set(0,.488,.776);rig.add(plate);
  rig.userData.headlight = headlight;


  return rig;
}

/**
 * 34 辆真实 OSM 路网动态车流（使用 Blender 5.3 工程建模的 car_sedan.glb + car_suv.glb，带多色车漆、轮毂、LED 灯组与桂P牌！）
 */
// Interior silhouettes for the circulating cars. Merge pillars, trim, seats,
// wheel and occupant into one draw. Share four variants per vehicle class.
function driverCab(suv,i){
 const b=builder(),{box,rod,oval}=b;
 const belt=suv?1.13:.89,w=suv?.874:.807,roof=suv?1.69:1.395;
 const steel=0x262c33,seat=0x403b38,up=suv?1.51:1.244;
 const face=[0xba8667,0xb1795e,0xc98c68,0xc38c71,0xd29a73][i],shirt=[0x35556b,0x6e4f31,0x9c6561,0x424452,0x1b3545][i];
 const hair=i===1?0x47413b:0x241e1d;
 const d=suv?.383:.36;
 for(const k of [-1,1]){
  const x=k*d;
  box(seat,x,belt+.075,.26,.523,.249,.131,.116);
  box(seat,x,belt+.248,.283,.25,.155,.105,.116);
  const a=k*w,t=k*(suv?.866:.653);
  rod(steel,[a,belt,suv?-.908:-.902],[t,roof,suv?-.891:-.395],.038,.033);
  rod(steel,[a,belt,.397],[t,roof,.397],.046,.044);
  rod(steel,[a,belt,suv?1.782:1.31],[t,roof,suv?1.772:.808],.055,.057);
  rod(0x45515b,[a,belt+.009,-.9],[a,belt+.009,suv?1.788:1.283],.012);
 }
 box(steel,0,belt+.009,-.654,w*1.87,.105,.357);
 box(steel,0,belt+.033,suv?1.245:1.026,w*1.85,.143,.199);
  const interior=b.mesh(),person=builder();
 const x=-d;
 person.oval(shirt,x,up-.254,.051,.224,.174,.141);
 person.oval(face,x,up-.004,-.032,.098,.121,.111);
 person.oval(hair,x,up+.052,-.012,.108,.093,.117);
 person.oval(hair,x,up+.004,.03,.102,.107,.072);
 if(i===1||i===3)person.oval(hair,x,up+.071,.102,.068,.062,.064);
 if(i===2)person.box(steel,x,up+.012,-.137,.174,.029,.03);
 for(const k of [-1,1]){
  person.rod(shirt,[x+k*.172,up-.211,-.008],[x+k*.172,up-.286,-.176],.051,.045);
  person.rod(face,[x+k*.172,up-.286,-.176],[x+k*.12,up-.183,-.353],.036,.03);
 }
  person.geo(new THREE.TorusGeometry(.143,.017,5,16).rotateX(-.34).translate(x,up-.257,-.369),steel);
  return {interior,occupant:person.mesh()};
}
export function createTraffic(scene, osmRoads, route, world) {
  // Put both directions on the measured carriageways instead of arbitrary side streets.
  const road=street(route),cars=[];
  const colors=[0xe3e1dc,0x272c33,0xac302d,0x386383,0x87989d,0xd0bf97,0x205856,0xfff8eb];
  for(let i=0;i<34;i++){
    const group=new THREE.Group(),dir=i%2===0?1:-1;
    scene.add(group);
    const lane=dir>0?(i%6===4?10.65:5.35):(i%4===1?-5.4:-11.75);
    const offset=(Math.floor(i/2)*road.end/17+(dir>0?52:91))%road.end;
    const suv=i%3===1;
    cars.push({id:'flow-'+i,occupiedBy:'local-'+i,serial:i,dynamic:true,root:group,
       type:suv?'suv':'sedan',kind:'car',label:suv?'滨海越野车':'街坊轿车',
       width:suv?2:1.88,length:suv?4.72:4.52,height:suv?1.78:1.45,
       seat:suv?[-.38,.742,.02]:[-.36,.599,.02],exit:[-1.5,0,0],
       mesh:group,road,dir,lane,offset,speed:(dir>0?11.2:(i%4===1?12.5:10.2))+.69*Math.sin(i*2.41),color:colors[(i*5+1)%8],suv:i%3===1});
  }
  // A stable registry survives promotion. A late GLB callback must attach the
  // model to the very same object, never spawn a second copy after load.
  const pool=cars.slice(),loader=new GLTFLoader();
  for(const suv of [false,true]){
    const build=gltf=>{
      const parts=new Map();
      gltf.scene.updateMatrixWorld(true);
      gltf.scene.traverse(o=>{
        if(!o.isMesh)return;
        if(/^(Hood|Trunk|Rail_|GrilleChrome)/.test(o.name))return;
        const custom=shell(o.name,suv);
        const g=custom||(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone());
        for(const key of Object.keys(g.attributes))if(!['position','normal'].includes(key))g.deleteAttribute(key);
        if(!g.attributes.normal)g.computeVertexNormals();
        if(!custom)g.applyMatrix4(o.matrixWorld);
        if(!parts.has(o.material))parts.set(o.material,[]);
        parts.get(o.material).push(g);
      });
      const members=pool.filter(c=>c.suv===suv);
      const drivers=[0,1,2,3,4].map(i=>driverCab(suv,i));
      for(const [mat,list] of parts){
        const geometry=mergeGeometries(list);
        const paint=/CarPaint|SuvPaint/.test(mat.name);
        const common=mat.clone();
        if(/TailLED/.test(mat.name)){common.emissive.setHex(0xff1d08);common.emissiveIntensity=1.65;common.color.setHex(0xd0170c)}
        if(/Glass|Windshield/.test(mat.name)){
          common.transparent=true;common.opacity=.39;common.side=THREE.FrontSide;
          common.depthWrite=false;common.color.setHex(0x476073);
        }
        if(paint){common.metalness=.14;common.roughness=.36}
        for(const car of members){
          const m=paint||/TailLED/.test(mat.name)?common.clone():common;
          if(/TailLED/.test(mat.name))car.lights=m;
          if(paint)m.color.setHex(car.color);
          if(paint||/Glass|Windshield/.test(mat.name)){
            const windowGlass=!paint;
            m.roughness=paint?.29:.15;m.metalness=paint?.18:.29;
            m.customProgramCacheKey=()=>windowGlass?'car-window':'car-base';
            m.onBeforeCompile=shader=>{
              shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',[
               'vec3 eye=normalize(vViewPosition);vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);',
               'vec3 paintSky=mix(vec3(.025,.033,.047),vec3(.32,.49,.69),smoothstep(-.055,.174,ray.y));',
               'float edge=.09+.82*pow(1.-clamp(dot(normal,eye),0.,1.),2.);',
               'outgoingLight+=paintSky*edge*'+(windowGlass?'1.26;':'.47;'),
               '#include <opaque_fragment>'
              ].join('\n'))
            }
          }
          car.mesh.add(new THREE.Mesh(geometry,m));
        }
      }
      for(const [idx,c] of members.entries()){
        const {interior,occupant}=drivers[idx%4];
        c.driver=occupant.clone();c.mesh.add(interior.clone(),c.driver);
        c.driver.visible=!!c.occupiedBy;
        c.pilot=drivers[4].occupant.clone();c.pilot.visible=false;c.mesh.add(c.pilot);
        detailCar(c);
        world?.city?.coachwork?.(c);
        const shade=decal(3.3,6.7,.86,0,0);shade.position.y=-.007;c.mesh.add(shade);
        for(const x of [-.68,.68]){
          const glow=decal(.4,2,.24,x,2.9,0xff3721,true);(c.glows??=[]).push(glow);glow.position.y=-.008;c.mesh.add(glow);
        }
      }
    };
    if(suv)loader.load('./models/car_suv.glb',build);else loader.load('./models/car_sedan.glb',build);
  }
  if(world){
    const runs=[
      // The end sections with arch piers and shop parking are never used
      // as cycleways. Recycle only beyond the immediate player view.
      [112,-13.47,14,206],[48,15.85,14,206],
      [295,26.9,269,748],[380,-26.9,269,748],[545,26.9,269,748],[707,-26.9,269,748],
      [985,26.9,923,1198],[1149,-26.9,923,1198]
    ];
    for(const [offset,lane,lo,hi] of runs){
      const serial=cars.length,dir=Math.sign(lane);
      const root=createHeroRig(scene,world.startSample,null,true);
      const rider=createWalker('player',serial);scene.add(rider);
      const stripe=[0x4476ba,0x9a4035,0xe5c875,0x55967e][serial%4];
      const shell=new THREE.Mesh(new THREE.BoxGeometry(.303,.021,.28),new THREE.MeshStandardMaterial({color:stripe,roughness:.37}));
      shell.position.set(0,.574,.604);root.add(shell);
      cars.push({serial,dynamic:true,id:'flow-'+serial,occupiedBy:'local-'+serial,label:'街坊电驴',
       mesh:root,root,rider,road,dir,lane,offset,lo,hi,type:'scooter',kind:'bike',
       width:.66,length:1.65,height:1.64,seat:[0,.74,.21],exit:[.9,0,0],speed:5.4+.45*(serial%4)});
    }
  }
  for(const car of cars)positionTraffic(car,world?.walk);
  return cars;
}
export function positionTraffic(v,walk){
 const {x,z,h}=v.road.pose(v.offset,v.lane);
 const y=walk?.sample(x,z)?.y??.24;
 Object.assign(v,{x,y,z,yaw:h+(v.dir<0?Math.PI:0)});
 v.mesh.position.set(x,y+(v.kind==='bike'?.018:.038),z);v.mesh.rotation.y=v.yaw;
}
// Yield at every marked crossing, not just at the starting shop.
// Unmarked movement is still physical: reserve a local envelope around pedestrians.
export function updateTrafficOnRoads(cars,dt,camera,obstacles=[],points,walk,elapsed=0){
 const user=obstacles[0],approach=walk&&user?.mode==='foot'?walk.crossingAt(user.x,user.z,1.45):null;
 const reserve=approach&&Math.hypot(user.x-approach.x,user.z-approach.z)<(user.speed>.12?31:22)?approach:null;
 const stops=walk?walk.crossings.filter(c=>reserve?.id===c.id||walk.signal(c.id,elapsed)!=='green'):[];
 for(const car of cars){
  const {mesh,road,dir,lane,speed}=car,bike=car.kind==='bike';
  const now=road.pose(car.offset,lane),heading=now.h+(dir<0?Math.PI:0);
  const sin=Math.sin(heading),cos=Math.cos(heading);
  const lo=car.lo||0,hi=car.hi||road.end,total=hi-lo;
  let free=Infinity;
  for(const cross of stops){
   const span=(cross.m-car.offset)*dir;
   if(span>cross.half+.55&&span<49)free=Math.min(free,span-cross.half-car.length*.5-.57);
  }
  for(const p of obstacles){
   if((p.y||0)>car.y+car.height)continue;
   const x=p.x-now.x,z=p.z-now.z,ahead=-x*sin-z*cos;
   if(ahead<-.75||ahead>32)continue;
   const lateral=Math.abs(x*cos-z*sin);
   const a=heading-(p.yaw||0),f=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a));
   const hl=p.length?p.length*.5:.40,hw=p.width?p.width*.5:.40;
   if(lateral<car.width*.5+.23+f*hw+s*hl)
    free=Math.min(free,ahead-car.length*.5-.666-hl*f-hw*s);
  }
  for(const o of cars){
   if(o===car||o.lane!==lane||o.lo!==car.lo||o.hi!==car.hi)continue;
   const gap=((o.offset-car.offset)*dir+total)%total;
   free=Math.min(free,gap-(car.length+o.length)*.5-(bike?1.16:1.73));
  }
  if(user?.mode==='foot'&&Math.hypot(now.x-user.x,now.z-user.z)<(bike?2.5:3.74)&&car.motion<.7)car.dwell=1.3;
  car.dwell=Math.max(0,(car.dwell||0)-dt);
  const limit=car.dwell?0:Math.min(speed,Math.sqrt(2*(bike?3.8:4.8)*Math.max(0,free-.1))),v0=car.motion??limit;
  car.motion=Math.min(limit,v0+dt*3.55);
  const stop=car.motion<1||v0-car.motion>dt*.45;
  if(car.lights){
   car.lights.emissiveIntensity=stop?2.2:.51;
   for(const glow of car.glows||[])glow.material.opacity=stop?.32:.08;
  }
  const next=car.offset+dir*dt*car.motion;
  if(next>hi||next<lo){
   const at=dir>0?lo:hi,dest=road.pose(at,lane);
   const blocked=obstacles.some(p=>Math.hypot(p.x-dest.x,p.z-dest.z)<(p===user?25:3.6));
   if(blocked||Math.hypot(user.x-now.x,user.z-now.z)<19)car.motion=0;
   else car.offset=at;
  }else car.offset=next;
  positionTraffic(car,walk);
  const eyeDist=mesh.position.distanceToSquared(camera.position);
  mesh.visible=eyeDist<(bike?135*135:330*330);
  if(car.details)car.details.visible=eyeDist<71*71;
  if(car.driver)car.driver.visible=eyeDist<112*112;
  if(bike){
   const root=car.root,u=root.userData,who=car.rider;
   u.shadow.position.set(car.x,car.y+.016,car.z);u.shadow.rotation.y=car.yaw;u.shadow.visible=mesh.visible;
   u.redLamp.material.opacity=stop?.79:.21;u.tail.visible=stop&&mesh.visible;
   who.visible=mesh.visible;
   if(who.visible){
    who.position.set(car.x+Math.sin(car.yaw)*.21,car.y+.753,car.z+Math.cos(car.yaw)*.21);
    who.rotation.y=car.yaw;who.userData.pose(0,false,true,elapsed,car.motion,0,1,'bike');
   }
  }
 }
}
