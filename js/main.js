import {damaoVisit} from './damao.js';
import {harborSedan} from './harbor-sedan.js';
import {sedanAction,sedanTry,playSedan,fitDriver,followDoor,spotFree} from './seat-path.js';
import {islandTrip} from './reef.js';
import {pubSession} from './tanxun.js';
import {sevenSession} from './seven.js';
import {jumping} from './jump.js';
import {beachCoffee} from './beach-coffee.js';
import {crossing} from './crossing.js';
import {buildClub} from './club.js';
import {swimmer} from "./swim.js";
import {stage,animateBoarding} from './boarding.js';
import {door} from './coachwork.js';
import {gestures} from './motion.js';
import {overlaps} from './contact.js';
import {rearView} from './reflections.js';
import {contactLight} from './shadows.js';
import {cabin} from './cabin.js';
import {director,seat,between,ease,arc} from './director.js';
import {mixer} from './mixer.js';
import {createSwap} from './swap.js';
import * as T from 'three';
import {buildWorld,sampleCenterline} from './world.js';
import {createHeroRig,createTraffic,updateTrafficOnRoads} from './fleet.js';
import {createHero} from './hero.js';
import {agui} from './agui.js';
import {createRide,RIDE_SPECS} from './vehicles.js';
import {createNeighborhood} from './neighborhood.js';
import {simulation,range,offset,azimuth,clamp,discs} from './simulation.js';
import {makeHud,uiKit} from './hud.js';

const $=id=>document.getElementById(id), canvas=$('game-canvas');
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(58,1,.085,5200);
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
const world=await buildWorld(scene),walk=world.walk,points=walk.waypoints,ui=uiKit();
if(world.goalRing)world.goalRing.visible=false;
const pt=([x,z])=>({x,z}),sample=p=>walk.sample(p.x,p.z,p.y);
const doors=walk.doors.map(d=>({...d,x:d.pos[0],z:d.pos[2]}));
const spawn=pt(points.shopOutside);
const player={...spawn,y:sample(spawn).y,yaw:azimuth(spawn,doors[0]),mode:'foot',speed:0,vehicleId:null};
const avatar=createHero(agui);scene.add(avatar);
const soundtrack=mixer(ui);
const street=createNeighborhood({scene,world,player,ui});
const rides=[],traffic=createTraffic(scene,world.osm.roads,world.missionRoute,world);
const swim=swimmer({walk,ocean:world.ocean,player,ui});
const sim=simulation({walk,player,rides,traffic,street,ui,swim});
const jump=jumping({walk,player,street,sim,rides,traffic,swim,ui});
const light=contactLight(renderer,scene,world,player,traffic);
const road=sampleCenterline(world.missionRoute,.047);
const north=road.heading+Math.PI;
let lampMap;
function darkStamp(){
 if(lampMap)return lampMap;
 const a=document.createElement('canvas');a.width=a.height=64;
 const c=a.getContext('2d'),g=c.createRadialGradient(32,32,0,32,32,31);
 g.addColorStop(0,'white');g.addColorStop(.32,'rgba(255,255,255,.69)');g.addColorStop(1,'rgba(255,255,255,0)');
 c.fillStyle=g;c.fillRect(0,0,64,64);
 return lampMap=new T.CanvasTexture(a);
}
function car(type,where,yaw,id=type){
 const isBike=type==='scooter';
 const spec=isBike?{width:.66,length:1.65,seat:[0,.74,.21],label:'青柠电驴',exit:[.9,0,0]}:RIDE_SPECS[type];
 const root=isBike?createHeroRig(scene,world.startSample):type==='sedan'?harborSedan():createRide(type);
 const p={id,type,root,kind:isBike?'bike':'car',...spec,yaw};
 if(type==='sedan'){
   p.seat=[-.403,.554,.066];p.height=1.487;p.color=0x147fa1;p.coach=true;
 }
 const candidate=pt(where);
 // Search locally for enough space to occupy and leave the parked vehicle.
 let best=Infinity;
 for(let i=0;i<180;i++){
  const d=i===0?0:Math.sqrt(i)*.65, angle=i*2.39996;
  if(d>best)break;
  const q={...p,x:candidate.x+d*Math.cos(angle),z:candidate.z+d*Math.sin(angle)},s=sample(q);
  if(s.water||['floor','steps'].includes(s.terrain)||range(q,spawn)<1.4||doors.some(o=>range(q,o)<2.2)||street.actors.some(o=>range(q,o)<1.8)||rides.some(o=>range(q,o)<(q.length+o.length)/2+1))continue;
  if(discs(q).some(a=>sample(a).water||range(a,walk.move(a,a,a.r+.08))>.045))continue;
  const cost=d+(type==='sedan'&&s.terrain!=='road'?2:0);
  if(cost<best){Object.assign(p,{x:q.x,z:q.z,y:s.y});best=cost}
 }
 if(!Number.isFinite(p.x))Object.assign(p,candidate,{y:sample(candidate).y});
 if(!isBike)scene.add(root);
 if(type==='sedan'||type==='harborMini'){
   p.cabin=cabin(p);scene.add(p.cabin);
 }
 if(!isBike){
   p.wheels=root.children.filter(o=>o.name==='wheel');
   const c=document.createElement('canvas');c.width=384;c.height=112;
   const g=c.getContext('2d');g.fillStyle='#114a97';g.fillRect(0,0,384,112);g.strokeStyle='#eee';g.lineWidth=5;g.strokeRect(7,7,370,98);
   g.textAlign='center';g.fillStyle='#fff';g.font='bold 63px sans-serif';
   g.fillText(['桂P·XW01','桂P·HA02','桂P·NW03','桂P·SB04','桂P·HW05','桂P·YC06'][rides.length],192,81);
   const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
   const tag=new T.Mesh(new T.PlaneGeometry(.413,.121),new T.MeshBasicMaterial({map:tex,toneMapped:false}));
   tag.position.set(0,type==='sedan'?.554:.55,type==='sedan'?2.231:p.length*.5+.014);root.add(tag);
   if(type==='sedan'){
     const frontPlate=tag.clone();frontPlate.rotation.y=Math.PI;
     frontPlate.position.set(0,.391,-2.256);root.add(frontPlate)
   }
   p.lamps=[];
   for(const side of [-1,1]){
     const flare=new T.Sprite(new T.SpriteMaterial({map:darkStamp(),transparent:true,color:0xff3424,opacity:0,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));
     flare.position.set(side*p.width*.317,type==='sedan'?.59:.65,p.length*.5+.066);
     flare.scale.set(.67,.33,1);root.add(flare);p.lamps.push(flare);
   }
 }
 rides.push(p);return p;
}
const bike=car('scooter',walk.home(-6.11,3.87),azimuth(spawn,pt(points.road)));
const near=pt(points.road||[road.pos.x-road.right.x*15,road.pos.z-road.right.z*15]);
const sedanPlace=offset({...near,yaw:north},0,-7);
const coupe=car('sedan',[sedanPlace.x,sedanPlace.z],north);
const back=offset({...near,yaw:north},0,7);
car('harborMini',[back.x,back.z],north);
const shuttle=sampleCenterline(world.missionRoute,.395);
car('bayShuttle',[shuttle.pos.x+shuttle.right.x*15,shuttle.pos.z+shuttle.right.z*15],shuttle.heading);
const beach=pt(points.beach);
car('reefBuggy',[beach.x+5,beach.z+4],2.9);
// Teal: parked. Orange: another driver holds the seat.
const badges=new T.Group();scene.add(badges);
const icon=new T.OctahedronGeometry(.18),iconMat=new T.MeshBasicMaterial({color:0x5affd7,toneMapped:false});
for(const r of rides){r.pin=new T.Mesh(icon,iconMat);badges.add(r.pin)}
const attention=new T.Mesh(icon,new T.MeshBasicMaterial({color:0xffa34e,toneMapped:false}));
attention.visible=false;badges.add(attention);
function fit(v){
 v.pin=new T.Mesh(icon,iconMat);badges.add(v.pin);v.wheels=[];v.lamps=[];
 if(v.kind==='car'){
   v.cabin=cabin(v);scene.add(v.cabin);
   v.shade=shadow(v.width*1.65,v.length*1.3);
   v.root.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.castShadow=true});
 }else v.root.userData.shadow.visible=true;
}
const swap=createSwap({scene,player,street,rides,traffic,sim,walk,ui,fit});
function occupied(type,where,heading,id,model,seed,label){
 const v=car(type,where,heading,id+'-ride');v.label=label;
 
 v.pin=new T.Mesh(icon,new T.MeshBasicMaterial({color:0xff8544,toneMapped:false}));badges.add(v.pin);
 swap.attach(v,id,model,seed);
}
occupied('bayShuttle',walk.home(-7.5,-2.7),north,'bay-driver','camera',4,'橙标 · 街坊观光车');
occupied('scooter',walk.home(-7.1,13.9),road.heading,'bike-driver','player',5,'橙标 · 街坊电驴');
ui.occupied=q=>jump.reserved(q)||[player,...rides,...swap.departed,...traffic].some(o=>range(q,o)<4&&overlaps(q,o,.045));
const actionFX=gestures({player,sim,street,swap,rides,traffic,ui,scene,camera});
const cross=crossing({scene,world,player,street,sim,ui,rides,traffic});
// Frame both people in the lobby. A narrow screen needs the coach offset
// to the right of the protagonist, not hidden beneath his head or offscreen.
function frameLobby(){
 const look=azimuth(player,world.hall.coach);
 player.yaw=look;yaw=look+(cam===2?0:.41);
}
const club=buildClub({scene,world,player,street,avatar,ui,camera,sim,rides,reset(){
  fromPose=null;lens.reset();actionFX.cancel();resetKeys();guide=[];modelYaw=yaw=player.yaw;tilt=.12;cam=preferredView.foot;frameLobby();
}});
const hud=makeHud({world,player,street,rides,ui,sim,swim,club,cross,jump});
const mirror=rearView(renderer,scene,rides,badges);
const lens=director({camera,world,player,street,rides,traffic});
let doorCam=null,tween=null,modelYaw=player.yaw,prevCash=street.cash;
const storage='xiwan8previewA.v7',saved=(()=>{
 try{
   const current=JSON.parse(localStorage.getItem(storage));
   if(current?.schema===7)return current;
   const v6=JSON.parse(localStorage.getItem('xiwan8previewA.v6'));if(v6?.schema===6)return v6;
   const v5=JSON.parse(localStorage.getItem('xiwan8previewA.v5'));if(v5?.schema===5)return v5;
   const old=JSON.parse(localStorage.getItem('xiwan8previewA.v4'));if(old?.schema===4)return old;
   const s=JSON.parse(localStorage.getItem('xiwan8previewA.v3.2'));
   if(s?.schema!==3)return null;
   // V3's saved local X/Z positions were reflected about the shop entrance.
   // Import to a separate key only. Never overwrite the V3 resume point.
   const move=([x,z,a,...rest])=>[...walk.migrate(x,z,a),...rest];
   if(s.pose)s.pose=move(s.pose);
   s.rides=(s.rides||[]).map(([id,...pose])=>[id,...move(pose)]);
   for(const o of s.owners||[])[o.x,o.z,o.yaw]=walk.migrate(o.x,o.z,o.yaw);
   return s;
 }catch{return null}
})();
let preview=false,phase='title',elapsed=0,cam=0,yaw=player.yaw,tilt=.12,dragging=false,lastDrag=-10,distance=0,guide=[],saveSoon=false,muted=false;
const preferredView={foot:0,vehicle:0};
let aerial=0,orbit=0,lean=0;
 function rememberView(){
   preferredView[player.mode==='foot'?'foot':'vehicle']=cam;
   saveSoon=true;
 }
 const keys={},stick={x:0,z:0},holding={};
const inside=()=>['club','shop','seafood','seven','pub'].includes(sample(player).zone);
Object.defineProperties(ui,{
 yaw:{get:()=>yaw},
 busy:{get:()=>phase!=='play'||coffee.active||!!ui.seven?.busy||!!ui.pub?.busy||!!street.modal||club.active||!!guide.length||!!tween||!$('settings').hidden||!$('atlas').hidden},
 visiting:{get:()=>preview},guiding:{get:()=>!!guide.length}
});
const coffee=beachCoffee({walk,player,camera,scene,avatar,ui,sim,rides,street,resetKeys,command:action,isFirst:()=>cam===2||closeCamera,
 canEnter:()=>!ui.busy&&!swim.state.wet&&!actionFX.action&&!(typeof jump!=='undefined'&&jump.active)});
const seven=ui.seven=sevenSession({walk,player,camera,avatar,ui,street,resetKeys,command:action,
  unlock(){fromPose=null;modelYaw=player.yaw;lens.reset();resetKeys()},
  active:()=>phase==='play'&&player.mode==='foot'&&!swim.state.wet&&!club.active&&!coffee.active&&!street.modal&&!guide.length&&!tween&&!jump.active,
  rotate(a){yaw=a;tilt=.14;cam=0;lens.reset()}});
const pub=ui.pub=pubSession({walk,player,camera,avatar,ui,street,resetKeys,command:action,
  unlock(){fromPose=null;modelYaw=player.yaw;lens.reset();resetKeys()},
  active:()=>phase==='play'&&player.mode==='foot'&&!swim.state.wet&&!club.active&&!coffee.active&&!seven.busy&&!street.modal&&!guide.length&&!tween&&!jump.active,
  track:p=>hud.track(p),morning(){setTime('day');damao.morning()},
  guideTo(path){actionFX.cancel();resetKeys();guide=path;yaw=azimuth(player,guide[0]);tilt=.105;cam=0}});
const damao=ui.damao=damaoVisit({world,scene,player,ui,camera,street,sim,rides,command:action,
  canMeet:()=>!ui.busy&&player.mode==='foot'&&!jump.active&&!swim.state.wet&&!actionFX.action,
  commit:()=>checkpoint(true),read:()=>{try{return JSON.parse(localStorage.getItem(storage))}catch{return null}}});
function checkpoint(visit=false){
 if(tween?.sedan)return;
 if(preview){saveSoon=false;return}
 if(phase==='title'||street.modal&&!(visit===true&&street.speakerId==='damao')||guide.length)return false;
 const {x,z,y}=club.active?world.hall.lobby:jump.hold||player;
 const value={schema:7,damao:damao.snapshot(),pub:pub.snapshot(),seven:seven.snapshot(),club:club.snapshot(),cross:cross.snapshot(),depth:swim.state.wet?swim.state.depth:null,flow:traffic.map(sim.impacts.snapshotFlow),cooldown:swap.rest,lens:{...preferredView},owners:swap.snapshot(),story:street.snapshot(),pose:[x,z,yaw,player.vehicleId,y??player.y],time:club.clock,rides:rides.map(o=>[o.id,o.x,o.z,o.yaw])};
 try{localStorage.setItem(storage,JSON.stringify(value));saveSoon=false;return true}catch{return false}
}
ui.save=()=>{saveSoon=true};addEventListener('pagehide',checkpoint);
function restore(){
 if(!saved)return;
 for(const k of ['foot','vehicle'])if([0,1,2].includes(saved.lens?.[k]))preferredView[k]=saved.lens[k];
 pub.restore(saved.pub);seven.restore(saved.seven);club.restore(saved.club);cross.restore(saved.cross);street.restore(saved.story);swap.restore(saved.owners,saved.flow,saved.cooldown);sim.others.splice(0,sim.others.length,...swap.departed);
 for(const [id,x,z,a] of saved.rides||[]){
  const v=rides.find(o=>o.id===id);
  if(v&&valid(x,z,a))Object.assign(v,{x,z,y:walk.sample(x,z).y,yaw:a});
 }
 sim.impacts.resume(saved.flow);
 const [x,z,a,id,h]=saved.pose||[];
 if(!id&&saved.schema>=6&&Number.isFinite(saved.depth)&&Number.isFinite(a)&&swim.valid(x,z)){
  Object.assign(player,{x,z,y:-1.4,speed:0,yaw:a,mode:'foot',vehicleId:null});
  yaw=a;swim.step(0,elapsed,{},saved.depth);
 }else if(valid(x,z,a)){
  const v=rides.find(r=>r.id===id&&!r.occupiedBy);
  Object.assign(player,{x:v?.x??x,z:v?.z??z,y:v?.y??walk.sample(x,z,h).y,yaw:v?.yaw??a,vehicleId:v?.id||null,mode:v?.kind||'foot'});yaw=a;
 }
 cam=preferredView[player.mode==='foot'?'foot':'vehicle'];
 if(['sunset','night','day'].includes(saved.time))setTime(saved.time);
}
function valid(x,z,a){
 return [x,z,a].every(Number.isFinite)&&Math.abs(x)<900&&z>=-685&&z<=820&&!walk.sample(x,z).water;
}
function resetKeys(){for(const k in keys)keys[k]=false;stick.x=stick.z=0;dragging=false;$('stick').firstElementChild.style.transform='none'}
function home(){sim.courtesy.reset();if(tween?.sedan)tween.leaf.rotation.y=0;doorCam=null;pub.reset();seven.reset();coffee.end();jump.reset();swim.reset();fromPose=null;actionFX.cancel();if(tween)door(tween.v,0);tween=null;lens.reset();tilt=.12;resetKeys();guide=[];phase='play';Object.assign(player,spawn,{y:sample(spawn).y,mode:'foot',speed:0,vehicleId:null,yaw:azimuth(spawn,doors[0])});yaw=player.yaw;cam=0;ui.banner('阳光海岸','已返回街口 · 故事进度保留');saveSoon=true}
function setTime(m){world.setTimeOfDay(m);$('day').textContent={day:'白天',sunset:'日落',night:'夜景'}[m]}
function cycle(){setTime(damao.advance());damao.clock();saveSoon=true}
function doorNear(){
 if(street.nearby()?.id===street.target?.id)return null;
 if(inside()||player.mode!=='foot')return null;
 return doors.filter(d=>range(player,d)<5&&((player.x-d.x)*d.normal[0]+(player.z-d.z)*d.normal[1])>.1).sort((a,b)=>range(a,player)-range(b,player))[0];
}
function doorway(d,enter=true){
 if(!d||player.mode!=='foot')return;
 const q=(m)=>({x:d.x+d.normal[0]*m,z:d.z+d.normal[1]*m});
 const dest=q(enter?-1.35:3.95);
 soundtrack.play('door');tilt=.105;
 guide=d.id==='pub'&&!enter?[...pub.exitPath(),q(-.8),q(0),dest]:d.id==='seven'&&!enter?[...seven.exitPath(),q(-.8),q(0),dest]:[q(enter?.84:-.8),q(0),dest];if(!enter&&d.id==='shop'&&street.bag&&!street.rounds){
   const at=walk.pub.at;guide.push(at(-5.29,7.19),at(-5.52,8.93));
   ui.subtitle('第一单 · 沿店前步道走到顾姨身边，停下按 E 交餐。方向键可接管。',4.4)
 }
 yaw=azimuth(player,dest);cam=0;resetKeys();
}
function interact(){
 if(club.near){club.begin();return}
 if(club.inHall){ui.subtitle('走到助教 Alice 身边，或按 H 回到接待区');return}
 const d=doorNear();
 if(d)doorway(d);
 else if(!street.act({type:'use'}))ui.subtitle('靠近街坊交谈，或在地图上选个目的地');
}
function action(k){
 if(phase==='title')return;
 if(pub.busy&&k!=='m'){pub.dispatch(k);return}
 if(seven.busy&&k!=='m'){seven.dispatch(k);return}
 if(coffee.active&&k!=='m'&&k!=='n'){coffee.action(k);return}
 if(club.active&&k!=='m'){club.action(k);return}
 if(tween?.sedan&&k!=='m'&&k!=='v')return;
 if(['p','escape','tab','b','rest','h','t','x','e','g','f'].includes(k))actionFX.cancel();
 if(k==='m'){soundtrack.toggle('mute');return}
 if(street.modal){
   if(k==='escape')street.act({type:'back'});
   if(['1','2','3','4'].includes(k))street.act({type:'choice',choice:+k});
   resetKeys();return;
 }
 if(!$('atlas').hidden){if(['tab','escape'].includes(k))$('atlas').hidden=true;return}
 if(k==='escape'&&document.body.classList.contains('clean'))k='v';
 if(k==='v'){document.body.classList.toggle('clean');$('restore').hidden=!document.body.classList.contains('clean');return}
 if(k==='n'){cycle();return}
 if(['music','voice','sfx'].includes(k)){soundtrack.toggle(k);return}
 if(tween&&k!=='escape')return;
 if(jump.active&&[' ','g','f','j','x','e','t','h','p'].includes(k))return;
 if(k==='p'||(phase==='vista'&&k==='escape')){phase=phase==='vista'?'play':'vista';$('settings').hidden=true;resetKeys();player.speed=0;return}
 if(phase==='vista'){if(k==='c'){aerial=(aerial+1)%3;orbit=lean=0}return}
 if(swim.state.wet){
   if(k==='e'){swim.command();return}
   if(['g','f','j','x'].includes(k))return;
 }
 if(k===' '){
   if(player.mode==='foot'&&!swim.state.wet&&!guide.length&&!actionFX.action&&$('settings').hidden)jump.start(controls(0));
   return
 }
 if(k==='y'||k==='e'&&sample(player).zone==='beach'&&!street.nearby()&&damao.near()){
   if(k==='y')actionFX.cancel();
   if(damao.near()){
     if(Math.abs(player.speed)>.2){ui.subtitle('先站稳，和老周聊聊。');return}
     resetKeys();street.act({type:'damao'});return
   }
   if(k==='y'){hud.track(damao.pin);ui.subtitle('已标记 · '+damao.pin.label);return}
 }
 if(k==='b'||k==='rest'){pub.dispatch(k);return}
 if(sample(player).zone==='pub'){
   if(k==='g'||k==='e'){actionFX.cancel();pub.dispatch(k);return}
   if(['f','h','t','j'].includes(k)){ui.subtitle('在店内先歇会儿，按 X 出门');return}
 }
 if(sample(player).zone==='seven'){
   if(k==='g'||k==='e'){actionFX.cancel();seven.dispatch(k);return}
   if(['f','h','t','j'].includes(k)){ui.subtitle('在店内先歇一会儿，按 X 出门');return}
 }
 if(k==='t'){cross.action(k);return}
 if(k==='h'||k==='x'&&club.inHall){
   if(player.mode!=='foot'||swim.state.wet)return;
   if(k==='h'&&club.near){club.begin();return}
   if(guide.length){guide=[];return}
   const leaving=k==='x',route=club.route(leaving);
   if(!route){hud.track(club.target);ui.subtitle('球馆已标记。先回到阳光海岸，沿人行道靠近后再按 H。');return}
   if(!route.length){ui.subtitle('前面有些挤。走到门前空地，再按一次。');return}
   actionFX.cancel();resetKeys();guide=route;yaw=azimuth(player,guide[0]);tilt=.105;cam=0;
   hud.track(leaving?null:club.target);ui.subtitle(leaving?'离开球馆':'沿街步行前往云飞 · 手动移动可取消',2);return
 }
 if(club.inHall&&['j','f','g'].includes(k))return;
 if(k==='j'){if(player.mode==='foot'&&!guide.length)actionFX.start(yaw);return}
 if(actionFX.action&&['g','f','e','x','tab','p','escape'].includes(k))actionFX.cancel();
 if(k==='tab'){resetKeys();hud.map();return}
 if(k==='c'){cam=(cam+1)%3;rememberView();$('cam').textContent=['跟随','高位','主视角'][cam];return}
 if(k==='e')interact();
 if(k==='x'&&inside())doorway(doors.find(d=>d.id===sample(player).zone),false);
 if(k==='g'&&coffee.begin())return;
 if(k==='g'||k==='f'){
   if(pub.offDuty&&player.mode==='foot'){ui.subtitle('今晚步行。不再开车，选「收工休息」进入下一天。');return}
   const before={...player},prev=sim.getRide();
   if(prev&&sim.impacts.moving(prev)){ui.subtitle('等车身停稳再下车');return}
   if(k==='f'&&(prev||sim.nearRide())===coupe){
     const reserved=sedanAction(coupe,player,walk,[...rides,...traffic,...street.actors,...swap.departed],elapsed,yaw,ui,camera);
     if(!reserved)return;
     tween=doorCam=reserved;ui.subtitle(' ',.05);guide=[];player.speed=0;resetKeys();fromPose=null;return
   }
   if(k==='g'){
    if(!swap.switchMode())return;
    sim.others.splice(0,sim.others.length,...swap.departed);
   }else sim.changeRide();
   if(before.mode!==player.mode){
    const v=prev||sim.getRide(),enter=!prev,wait=k==='g'?.39:0;
    // A render may precede the first fixed physics step at 60+ Hz.
    tween=stage({v,enter,wait,k:0,pivot:before,start:elapsed,walk:enter?before:{...player},from:before,to:{...player},oldYaw:yaw},walk);
    guide=[];cam=0;tilt=.12;resetKeys();lastDrag=-10;
    if(wait)soundtrack.play('swap');
    else soundtrack.play((v.kind==='bike'?'scooter':'car')+(enter?'-in':'-out'));
   }
 }
 if(k==='escape'){$('settings').hidden=true;guide=[]}
}
function start(which){
 preview=which==='strand'||which==='coupe';
 $('previewMode').hidden=!preview;
 $('previewMode').textContent=which==='coupe'?'轿跑试驾 · 不存档':'沙滩试玩 · 不存档';
 if(which==='damao'||which==='resume'||which==='seven'||which==='orders'||which==='pub'||which==='strand')restore();
 if((which==='play'||which==='vista')&&saved){street.restore(saved.story);seven.restore(saved.seven);pub.restore(saved.pub)}
 if(which==='pub'||which==='orders'){
   const tx=which==='pub',a=pt(tx?points.pubOutside:points.shopOutside);
   yaw=azimuth(a,doors.find(d=>d.id===(tx?'pub':'shop')));tilt=tx?-.081:.115;cam=0;
   Object.assign(player,a,{y:sample(a).y,yaw,mode:'foot',speed:0,vehicleId:null});swim.reset();fromPose=null;
   if(!tx)street.focusOrder();
   ui.subtitle(tx?'按 E 进探寻，B 打开跑单簿。':'按 E 进店，再按 E 找陈姨接单。交餐才结算。',3.8);
 }
 if(which==='coupe'){
   const pool=[...rides,...traffic,...street.actors,...swap.departed];
   let p=sedanTry(coupe,walk,pool);
   if(!p){
    // A private test drive begins on an unoccupied shoulder, never in a live save.
    for(const m of [220,257,341,389,419,461,507,572,616,163,140,714]){
     if(p)break;
     for(const lane of [14.95,15.81,13.28,-15.05,-13.61,24.88]){
       const a=walk.road.pose(m,lane),b=walk.sample(a.x,a.z);
       const candidate={...coupe,x:a.x,z:a.z,y:b.y,yaw:a.h+(lane<0?Math.PI:0)};
       if(b.terrain!=='road'||pool.some(o=>o!==coupe&&overlaps(o,candidate,.37))||discs(candidate).some(d=>range(walk.move(d,d,d.r+.11),d)>.01))continue;
       const start=sedanTry(candidate,walk,pool.filter(o=>o!==coupe));if(!start)continue;
       Object.assign(coupe,candidate);p=start;break
     }
    }
   }
   if(p){
     Object.assign(player,p,{mode:'foot',vehicleId:null,speed:0});yaw=coupe.yaw-1.178;tilt=.137;cam=0;
     setTime('day');ui.subtitle(matchMedia('(pointer:coarse)').matches?'点「上车」试驾，停稳再点「下车」':'试驾不写入存档 · 按 F 上车，刹停后再按 F 下车。',4.3);
   }else ui.subtitle('左侧还不能开门，请等车流通过。');
 }
 if(which==='seven'){
   const a=pt(points.sevenOutside);yaw=azimuth(a,doors.find(d=>d.id==='seven'));tilt=.11;cam=0;
   Object.assign(player,a,{y:sample(a).y,yaw,mode:'foot',speed:0,vehicleId:null});swim.reset();fromPose=null;
   ui.subtitle('按 E 进七天 · 选杯冷饮，坐在窗边看看街景',2.6);
 }
 if(which==='strand'){
   // Preserve the saved vehicle, owners and story. Choose an open patch of
   // dry sand even if the last drive left the buggy at the original spawn.
   const occupied=[...rides,...street.actors,...swap.departed];
   let q;
   for(let j=0;j<84;j++){
     const z=-325+Math.ceil(j/2)*(j%2?1:-1)*.97;
     const a={x:walk.shoreX(z)+10,z};a.y=sample(a).y;
     if(sample(a).terrain==='sand'&&range(walk.move(a,a,.39),a)<.01&&!occupied.some(o=>overlaps(a,o,.52))){q=a;break}
   }
   swim.reset();fromPose=null;const b=q||beach;
   yaw=Math.PI/2;cam=0;tilt=.12;
   Object.assign(player,{x:b.x,z:b.z,y:sample(b).y,yaw,vehicleId:null,speed:0,mode:'foot'});
   ui.subtitle(matchMedia('(pointer:coarse)').matches?'向前推摇杆游向海里，水深足够时点「潜入」':'按住 W 走进海里，游到深水处按 E 潜入',4);
 }
 if(saved&&['play','vista'].includes(which))setTime(saved.time==='day'||saved.time==='night'?saved.time:'sunset');
 damao.restore(saved?.damao,world.mode);
 if(which==='damao'){
   const p=damao.arrival();
   if(p){
     Object.assign(player,p,{mode:'foot',vehicleId:null,speed:0});swim.reset();
     modelYaw=player.yaw=azimuth(player,damao.pin);yaw=modelYaw+.36;cam=0;tilt=.18;lens.reset()
   }
   hud.track(damao.pin)
 }
 phase=which==='vista'?'vista':'play';
 $('cover').hidden=true;$('game').hidden=false;resetKeys();
 setTimeout(()=>$('hints').classList.add('soft'),7000);
 if(which==='vista')ui.banner('西湾巡游','防城港 · 北部湾大道');
 if(which==='vista')ui.subtitle('C 切换航拍高度 · 拖动环顾 · P 返回',3);
 else if(which!=='strand'&&which!=='seven'&&which!=='pub'&&which!=='orders'&&which!=='coupe'&&matchMedia('(pointer:coarse)').matches)ui.subtitle('左侧摇杆移动 · 右侧拖动环顾',2.2);
 if(which==='damao')ui.subtitle('按 Y 或点「聊老周」 · 点时段可看老周下一站',3.7);
 if(which==='resume'&&club.near&&range(player,world.hall.lobby)<.27)frameLobby();
 soundtrack.start();modelYaw=player.yaw;prevCash=street.cash;
}
function bind(id,k){$(id).onclick=()=>action(k)}
for(const [id,k] of Object.entries({mapBtn:'tab',closeMap:'escape',interact:'e',ride:'f',swap:'g',jab:'j',exit:'x',cam:'c',day:'n',mute:'m',music:'music',voice:'voice',sfx:'sfx',flight:'p',restore:'v',clean:'v'}))bind(id,k);
// Trigger on touch-down so a second thumb can jump while the stick is held.
$('jump').onpointerdown=e=>{e.preventDefault();action(' ')};
$('jump').onclick=e=>{if(!e.detail)action(' ')};
bind('dive','e');bind('goClub','h');bind('crossT','t');
$('extra').onclick=()=>{$('settings').hidden=!$('settings').hidden};
$('reset').onclick=()=>{$('settings').hidden=true;home()};
const trial=document.createElement('button');trial.id='coupeStart';trial.textContent='试驾海湾轿跑';
trial.onclick=()=>start('coupe');$('play').after(trial);
$('cover').querySelector('.tryTip').textContent='体验版单独存档 · 试驾和沙滩试玩不保存进度';
$('pubStart').onclick=()=>start('pub');$('orderStart').onclick=()=>start('orders');$('pubStart').disabled=$('orderStart').disabled=false;
$('sevenStart').onclick=()=>start('seven');$('play').onclick=()=>start('play');$('strand').onclick=()=>start('strand');$('resume').onclick=()=>start('resume');$('vista').onclick=()=>start('vista');
$('resume').hidden=!saved;
$('load').textContent='';$('sevenStart').disabled=$('play').disabled=$('vista').disabled=$('strand').disabled=false;
if(location.hash==='#sedan')start('coupe');
else if(location.hash==='#damao')start('damao');
window.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.target.type==='range'&&e.key.startsWith('Arrow'))return;
 const k=e.key.toLowerCase();
 if([' ','tab','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();
 if(!e.repeat){if(phase!=='title')soundtrack.start();keys[k]=true;action(k)}
});
window.addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
window.addEventListener('blur',()=>{resetKeys();actionFX.cancel()});
let mx=0,my=0;
canvas.onpointerdown=e=>{if(club.active||tween?.sedan)return;if(phase!=='title')soundtrack.start();canvas.setPointerCapture(e.pointerId);dragging=true;mx=e.clientX;my=e.clientY};
canvas.onpointermove=e=>{
 if(!dragging)return;
 if(pub.busy){pub.drag(e.clientX-mx);mx=e.clientX;my=e.clientY;return}
 if(seven.busy){seven.drag(e.clientX-mx);mx=e.clientX;my=e.clientY;return}
 if(coffee.active){coffee.drag(e.clientX-mx,e.clientY-my);mx=e.clientX;my=e.clientY;return}
 if(phase==='vista'){orbit-=(e.clientX-mx)*.006;lean=clamp(lean+(e.clientY-my)*.004,-.44,.68);mx=e.clientX;my=e.clientY;return}
 yaw-=(e.clientX-mx)*.006;tilt=clamp(tilt+(e.clientY-my)*.004,swim.state.wet?-.87:-.13,swim.state.wet?.97:.68);
 mx=e.clientX;my=e.clientY;lastDrag=elapsed;
};
canvas.onlostpointercapture=()=>dragging=false;
const pad=$('stick');
function padMove(e){
 if(!pad.hasPointerCapture(e.pointerId))return;
 const r=pad.getBoundingClientRect(),x=e.clientX-r.x-r.width/2,z=r.y+r.height/2-e.clientY,lim=r.width*.31;
 const norm=Math.max(lim,Math.hypot(x,z));
 stick.x=x/norm;stick.z=z/norm;
 pad.firstElementChild.style.transform='translate('+stick.x*lim+'px,'+-stick.z*lim+'px)';
}
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);padMove(e)};
pad.onpointermove=padMove;
pad.onlostpointercapture=()=>{stick.x=stick.z=0;pad.firstElementChild.style.transform='none'};
for(const b of document.querySelectorAll('[data-hold]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[b.dataset.hold]=true};
 b.onlostpointercapture=()=>keys[b.dataset.hold]=false;
}
Object.defineProperty(ui,'hideStoryMarker',{get:()=>phase!=='play'||club.active||document.body.classList.contains('clean')||!$('atlas').hidden});
document.addEventListener('visibilitychange',()=>{if(document.hidden)checkpoint()});
function controls(dt){
 let x=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+stick.x;
 let z=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0)+stick.z;
 if(keys.q)yaw+=dt*1.95;if(keys.r)yaw-=dt*1.95;
 if(x||z)guide=[];
 if(guide.length){
  if(range(guide[0],player)<.11)guide.shift();
  if(guide.length){yaw=azimuth(player,guide[0]);z=1}
  else if(club.near)frameLobby();
 }
 if(player.mode!=='foot')return {x:clamp(x,-1,1),z:clamp(z,-1,1),yaw,fast:!!keys.shift,brake:!!keys[' ']};
 const len=Math.max(1,Math.hypot(x,z));
 return {x:x/len,z:z/len,yaw,guided:guide.length>0,fast:!!keys.shift,brake:!!keys[' ']};
}
let nextSave=5,blocked=0;
function tick(dt){
 elapsed+=dt;
 if(phase!=='play')return;
 street.tick(dt);cross.tick(dt,elapsed);swap.tick(dt);club.tick(dt,elapsed);
 damao.tick(dt);sim.courtesy.tick(dt);
 const trafficPool=[player,...rides,...street.actors,...swap.departed,...(tween?.reserve||[])];
 const displaced=sim.impacts.before(dt,trafficPool,tween);
 updateTrafficOnRoads(displaced?.traffic||traffic,dt,camera,displaced?.pool||trafficPool,points,walk,elapsed);
 pub.tick(dt);if(pub.busy){if(saveSoon)checkpoint();return}
 seven.tick(dt);if(seven.busy){if(saveSoon)checkpoint();return}
 if(coffee.active){coffee.tick(dt,keys);if(saveSoon)checkpoint();return}
 if(club.active){if(saveSoon)checkpoint();return}
 const prev={x:player.x,z:player.z};
 if(tween){
   const step=tween.sedan?playSedan(tween,elapsed,soundtrack):animateBoarding(tween,elapsed,soundtrack);yaw=step.yaw;
   if(step.done&&tween.sedan){
      Object.assign(player,tween.to);saveSoon=true;resetKeys();fromPose=null;lastDrag=elapsed;
      ui.subtitle(tween.enter?matchMedia('(pointer:coarse)').matches?'已坐稳 · 推动摇杆起步':'海湾轿跑 · 已坐稳，按住 W 起步':'下车完成 · 海湾轿跑留在原地',1.6)
   }
   if(step.done){tween=null;modelYaw=player.yaw;cam=preferredView[player.mode==='foot'?'foot':'vehicle']}
 }else{
   jump.tick(dt,actionFX.tick(dt,controls(dt)));
   if(!jump.airborne)swim.step(dt,elapsed,keys);
   if(swim.state.wet&&actionFX.action)actionFX.cancel();
 }
 const moved=range(player,prev);distance+=moved;
 blocked=guide.length&&moved<.005?blocked+dt:0;
 if(blocked>.4){guide=[];blocked=0;ui.subtitle('前面有人或障碍，稍微绕一下再走')}
 if((saveSoon||elapsed>nextSave)&&!guide.length&&!street.modal){checkpoint();nextSave=elapsed+6}
}
const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128;
const brush=shadowCanvas.getContext('2d'),g=brush.createRadialGradient(64,64,0,64,64,62);
g.addColorStop(0,'rgba(0,0,0,.83)');g.addColorStop(.6,'rgba(0,0,0,.45)');g.addColorStop(1,'rgba(0,0,0,0)');brush.fillStyle=g;brush.fillRect(0,0,128,128);
const dark=new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),transparent:true,opacity:.75,depthWrite:false});
function shadow(w,l){const q=new T.Mesh(new T.PlaneGeometry(w,l),dark);q.rotation.x=-Math.PI/2;scene.add(q);return q}
const footUp=new T.Vector3(0,0,1),footNormal=new T.Vector3();
const feet=shadow(.76,.90);feet.material=dark.clone();
const peopleShadows=[...street.actors,...swap.owners].map(person=>({person,disc:shadow(.76,.92)}));
let ownerCount=swap.owners.length;
for(const v of rides)if(v.kind!=='bike')v.shade=shadow(v.width*1.7,v.length*1.42);
function actors(dt,subject){
 while(ownerCount<swap.owners.length)peopleShadows.push({person:swap.owners[ownerCount++],disc:shadow(.76,.92)});
 const focus=player.mode==='foot'&&phase==='play'&&!street.modal&&!tween?sim.nearRide():null;
 attention.visible=!!focus?.dynamic&&!!focus.occupiedBy&&focus.motion<=.08&&!document.body.classList.contains('clean');
 if(attention.visible){
  attention.position.set(focus.x,focus.y+focus.height+.45+.06*Math.sin(elapsed*2),focus.z);
  attention.rotation.y=elapsed;attention.scale.setScalar(clamp(camera.position.distanceTo(attention.position)*.095,.28,.83));
 }
 for(const {person,disc} of peopleShadows){
   disc.visible=person.root.visible&&!person.riding&&range(player,person)<40;
   if(disc.visible)disc.scale.set(1+(person.vehicleReaction?.lower||0)*.5,1+(person.vehicleReaction?.lower||0)*.35,1);
   if(disc.visible)disc.position.set(person.root.position.x,person.id==='alice'&&club.shoreline?person.root.position.y+.008:person.y+.023,person.root.position.z);
 }
 const v=sim.getRide(),foot=!v;
 const ride=tween?.v||v;
 const bodyRoll=(v?.steer||0)*Math.min(1,Math.abs(player.speed)/7)*(v?.kind==='bike'?-.14:-.024);
 const k=tween?(tween.enter?tween.k:1-tween.k):(v?1:0);
 const seated=ride&&k>.61,open=ride&&['scooter','reefBuggy','bayShuttle'].includes(ride.type);
 const pos=tween?tween.actor:v?seat(v):subject;
 // The standard world collision, not a second camera-dependent raycast.
 const grounded=foot&&!tween&&!jump.active&&!swim.state.wet&&!club.active&&!coffee.active&&!actionFX.action&&!sim.stagger;
 const underfoot=grounded?walk.sample(pos.x,pos.z,pos.y):null;
 const ground=!underfoot?null:(x,z)=>{
   if(underfoot.zone==='footbridge'||underfoot.terrain==='steps'||underfoot.terrain==='sand'||underfoot.terrain==='floor')return 0;
   const h=walk.sample(x,z,pos.y).y-pos.y;
   return Math.abs(h)<.15?h:0;
 };
 avatar.visible=(!seated||open||ride?.coach)&&(!closeCamera||phase==='vista');
 const a=Number.isFinite(modelYaw)?modelYaw:pos.yaw;modelYaw=arc(a,pos.yaw,1-Math.exp(-dt*(tween?22:16)));
 avatar.position.set(pos.x,pos.y+.012+(tween?.092*Math.sin(Math.PI*k):0),pos.z);
 avatar.rotation.set(0,seated?pos.yaw:modelYaw,sim.stagger*.35+(seated?ride.root.rotation.z:0),'YXZ');
 if(tween?.sedan&&tween.phase==='approach'){
   avatar.rotation.y=pos.yaw;
   const rem=clamp((tween.approach-tween.age)/.29,0,1);
   avatar.userData.pose(subject.metres+tween.meters,tween.meters<tween.path.path,false,subject.time,1.71,0,0,'car',()=>0,rem*rem*(3-2*rem));
 }else avatar.userData.pose(subject.metres+(tween?k*1.1:0),tween?(k>0&&k<.93||tween.walkBlend>0&&tween.walkBlend<1):foot&&subject.speed>.1,!!seated,subject.time,tween?2:Math.abs(subject.speed),clamp((modelYaw-a)/Math.max(.01,dt*5),-1,1),k,ride?.kind,ground);
 if(swim.state.wet)avatar.userData.swim(swim.state,subject.speed,subject.time);
 if(club.active)club.pose();else if(jump.active)jump.pose(avatar,subject);else actionFX.render(avatar,closeCamera);
 if(ride?.coach&&avatar.visible){
    if(tween?.phase==='approach'){
      avatar.position.set(pos.x,pos.y+.012,pos.z);avatar.rotation.y=pos.yaw;

    }else fitDriver(avatar,ride,tween,subject.time)
 }
 const air=clamp(subject.lift/1.4,0,1);
 feet.material.opacity=.75*(1-air*.78);feet.scale.setScalar(1+air*.48);
 feet.quaternion.setFromUnitVectors(footUp,footNormal.set(-(underfoot?.gx||0),1,-(underfoot?.gz||0)).normalize());
 feet.visible=avatar.visible&&k<.55&&!swim.state.wet;feet.position.set(pos.x,pos.y-subject.lift+.018,pos.z);if(club.shoreline)feet.position.copy(avatar.position);
 if(tween?.sedan){
   feet.visible=tween.p<.626;
   feet.position.y=walk.sample(pos.x,pos.z,ride.y).y+.021;
 }

 for(const r of rides){
  r.pin.visible=!tween?.sedan&&!coffee.active&&!v&&!inside()&&!street.modal&&phase==='play'&&!document.body.classList.contains('clean')&&range(r,player)<35;
  const pinDist=camera.position.distanceTo(r.root.position);
  r.pin.scale.setScalar(clamp(pinDist*.114,.22,1));
  if(pinDist<1.45)r.pin.visible=false;
  if(r.promoted&&r.driver){
    r.driver.visible=false;
    if(r.pilot)r.pilot.visible=v===r&&(!tween||k>.56);
    if(r.details)r.details.visible=pinDist<71;
    if(r.lights)r.lights.emissiveIntensity=r===v&&(keys[' ']||sim.courtesy.braking)?2.6:.52;
    for(const glow of r.glows||[])glow.material.opacity=r===v&&(keys[' ']||sim.courtesy.braking)?.40:.06;
  }
  if(r.cabin){
    r.cabin.visible=!!(v===r&&!tween&&closeCamera&&phase==='play');
    r.root.visible=!r.cabin.visible;
    if(r.cabin.visible){
      r.cabin.position.set(r.x,r.y+.018,r.z);r.cabin.rotation.y=r.yaw;
      r.cabin.userData.tick(player.speed,-(r.steer||0));
    }
  }
  r.pin.position.set(r.x,r.y+(r.height||1.2)+.44+.055*Math.sin(elapsed*2),r.z);r.pin.rotation.y=elapsed;
  r.root.position.set(r.x,r.y+.018,r.z);r.root.rotation.y=r.yaw;
  r.root.rotation.order='YXZ';r.root.rotation.z+=((r===v?bodyRoll:0)-r.root.rotation.z)*(1-Math.exp(-dt*12));
  if(r.kind==='bike'){
   const u=r.root.userData;u.occupied=r===v;
   if(u.rider)u.rider.visible=u.occupied;
   u.shadow.position.set(r.x,r.y+.016,r.z);u.shadow.rotation.y=r.yaw;
   u.headlight.intensity=r===v&&world.mode!=='day'?18:0;u.tail.visible=r===v;
   u.redLamp.material.opacity=r===v?(sim.courtesy.braking?1:.7):.1;
  }else{
   for(const part of r.wheels){
     part.rotation.order='YXZ';if(r===v)part.rotation.x-=dt*player.speed/part.userData.radius;
     if(part.userData.steer)part.rotation.y+=(((r===v?-(r.steer||0):0)*.28)-part.rotation.y)*Math.min(1,dt*12);
   }
   for(const l of r.lamps)l.material.opacity=r===v?((keys[' ']||sim.courtesy.braking)?.98:world.mode==='day'?.09:.47):.045;
   r.shade.position.set(r.x,r.y+.016,r.z);r.shade.rotation.z=r.yaw;
  }
 }
}
const highPoint=(m,y)=>{const a=walk.road.pose(m,0);return new T.Vector3(a.x,y,a.z)};
const overview=highPoint(148,27),overviewLook=highPoint(279,6);
let closeCamera=false;
function view(dt,subject){
 if(!swim.state.wet)tilt=clamp(tilt,-.13,.68);
 closeCamera=false;
 if(street.speakerId==='damao'){damao.view();closeCamera=true;return}
 if(pub.busy){closeCamera=pub.view();return}
 if(seven.busy){closeCamera=seven.view();return}
 if(coffee.active){closeCamera=coffee.view();return}
 if(club.active){closeCamera=club.view();return}
 if(phase==='title'){camera.position.copy(overview);camera.lookAt(overviewLook);return}
 if(phase==='vista'){orbit+=dt*1.74*((keys.q?1:0)-(keys.r?1:0));lens.fly(dt,aerial,orbit,lean);return}
 const v=sim.getRide();
 if(v&&!tween&&!dragging&&elapsed-lastDrag>1.1)yaw=arc(yaw,v.yaw+(cam===2?0:sim.courtesy.shoulder()),1-Math.exp(-dt*8));
 closeCamera=lens.follow({dt,subject,swim:swim.state,mode:cam,tilt,yaw:actionFX.cameraYaw(yaw,cam===0&&!dragging&&!v&&!tween&&!swim.state.wet&&!jump.active),vehicle:tween?.v||v,pivot:tween?.pivot,guide:guide.length});
 if(doorCam){
   if(followDoor(doorCam,camera,elapsed))closeCamera=false;
   else doorCam=null
 }
}
// 60Hz authoritative collision. Only interpolate *transforms*: no frame
// accumulation, history texture or translucent body. The follow camera,
// feet and pose phase all read the same presentation sample on 90/120Hz.
const fixed=1/60;
let last=performance.now(),sum=0,fromPose=null;
function presentation(){
 const v={...player,...jump.sample(),time:elapsed,metres:distance};
 if(club.active||!fromPose||phase!=='play'||tween||player.mode!=='foot'||street.modal||range(fromPose,v)>.21||Math.abs(v.y-fromPose.y)>.41)return v;
 const k=clamp(sum/fixed,0,1);
 for(const a of ['x','y','z','metres','speed','time','lift','compression','fold','push'])v[a]=fromPose[a]+(v[a]-fromPose[a])*k;
 v.yaw=arc(fromPose.yaw,v.yaw,k);
 return v;
}
const trip=islandTrip({renderer,makeHero:()=>createHero(agui),soundtrack,ui,resetKeys,
 launchable:()=>phase==='title'||(phase==='play'&&player.mode==='foot'&&!club.active&&!street.modal&&!seven.busy&&!pub.busy&&!coffee.active&&!jump.active&&!tween),
 shore:()=>phase==='play'&&player.mode==='foot'&&!ui.busy&&(swim.state.wet||sample(player).zone==='beach'),
 landing(){fromPose=null;sum=0;lens.reset()}
});
function render(now){
 const dt=clamp((now-last)/1000,0,.09);last=now;
 if(trip.draw(dt)){requestAnimationFrame(render);return}
 if($('atlas').hidden){
  sum=Math.min(sum+dt,5*fixed);while(sum+1e-10>=fixed){
   fromPose=phase==='play'&&!tween&&player.mode==='foot'?{...player,...jump.sample(),time:elapsed,metres:distance}:null;
   tick(fixed);sum=Math.max(0,sum-fixed)
  }
 }
 if(phase!=='play')swap.tick(0);const subject=presentation();subject.y+=subject.lift;world.update(elapsed);view(dt,subject);actors(dt,subject);
 if(coffee.active)coffee.pose(feet);
 if(seven.seated)seven.pose(feet);if(pub.seated)pub.pose(feet);
 const active=phase==='play'&&swim.state.wet,atEye=world.ocean.surface(camera.position.x,camera.position.z,elapsed);
 const submerged=active&&camera.position.y<atEye-.013;
 world.ocean.update({dt,t:elapsed,camera,player:subject,underwater:submerged,swimming:active&&swim.state.swimming,depth:active?swim.state.depth:0,speed:active?subject.speed:0});
 if(phase!=='title'){
   const lensName=phase==='vista'?['沿街','高空','俯瞰'][aerial]:['跟随','高位','主视角'][cam];if($('cam').textContent!==lensName)$('cam').textContent=lensName;
   document.body.classList.toggle('dialog',!!street.modal);
   document.body.classList.toggle('driving',player.mode!=='foot');
   document.body.classList.toggle('swimming',active);
   document.body.classList.toggle('boarding',!!tween);
   document.body.classList.toggle('cockpit',closeCamera&&player.mode!=='foot');
   document.body.classList.toggle('vista',phase==='vista');
   if(!coffee.active)hud.draw(yaw,phase,street.nearby(),doorNear(),elapsed);
   coffee.hud();seven.refresh();pub.refresh();damao.refresh()
   if(tween?.sedan){$('ride').hidden=true;$('interact').hidden=true;$('swap').hidden=true;$('goClub').hidden=true}
   const surface=sample(player);
   if(prevCash!==street.cash){soundtrack.play('cash');prevCash=street.cash}
   soundtrack.tick(dt,{speed:player.speed,shore:coffee.active||club.shoreline?2:player.x-walk.shoreX(player.z),phase:avatar.userData.gaitPhase,mode:coffee.active?'coffee':phase==='vista'?'vista':active?(submerged?'dive':swim.state.swimming?'swim':'wade'):player.mode,stroke:swim.state.cycle,terrain:surface.terrain,zone:surface.zone,traffic,listener:player,yaw,dialogue:club.active||!!street.modal,moving:!jump.active&&!club.active&&!tween&&!street.modal&&$('atlas').hidden&&Math.abs(player.speed)>.075});
 }
 mirror(phase==='play'&&!tween&&closeCamera?sim.getRide():null,elapsed);
 light.before(elapsed,phase==='play');renderer.render(scene,camera);light.after();requestAnimationFrame(render);
}
requestAnimationFrame(render);
