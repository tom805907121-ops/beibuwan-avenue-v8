import {overlaps} from './contact.js';
import {sideOf} from './boarding.js';
import {seat,between,ease} from './director.js';
import {createWalker} from './walkers.js';
import {offset,range,discs} from './simulation.js';
import {positionTraffic} from './fleet.js';

// A single object owns each serial. The same mesh moves from the circulation
// list to the player's drivable list. Never respawn a copy after a transfer.
export function createSwap({scene,player,street,rides,traffic,sim,walk,ui,fit}){
 let rest=0;
 const departed=[],owners=[],slots=new Map(traffic.map(v=>[v.occupiedBy,v]));
 const nearby=()=>{
   const v=sim.nearRide();
   return player.mode==='foot'&&v?.occupiedBy?v:null;
 };
 function attach(v,id,model,seed){
   const root=v.rider||createWalker(model,seed);
   if(!root.parent)scene.add(root);
   const d={id,vehicle:v,root,x:v.x,z:v.z,y:v.y,yaw:v.yaw,riding:true,time:0};
   owners.push(d);v.occupiedBy=id;
   root.userData.pose(0,false,true,0,0,0,1,v.kind);
   return d;
 }
 function promote(v){
   const i=traffic.indexOf(v);
   if(i<0||!v.dynamic||rides.includes(v))return;
   const d=attach(v,v.occupiedBy,v.serial%5===1?'fan':'commuter',v.serial%5===1?5:v.serial%16);
   traffic.splice(i,1);rides.push(v);v.motion=0;v.promoted=true;
   v.mesh.visible=true;if(v.rider)v.rider.visible=true;if(v.driver)v.driver.visible=false;
   fit(v);return d;
 }
 function safe(v){
   const candidates=[];
   for(const sign of [-1,1])for(const dz of [0,.72,-.72,1.25,-1.25]){
     const q=offset(v,sign*(v.width*.5+(v.kind==='bike'?.94:1.05)),dz),s=walk.sample(q.x,q.z);
     if(s.water||['floor','sand','steps'].includes(s.terrain)||!sim.clearLine(v,q,.34))continue;
     if([player,...street.actors,...departed,...traffic,...rides].some(o=>o!==v&&range(o,q)<4.5&&overlaps({...q,y:s.y},o,.156)))continue;
     candidates.push({...q,y:s.y,yaw:Math.atan2(q.x-v.x,q.z-v.z),score:(s.terrain==='road'?1:0)+Math.abs(dz-1.25)+(sign===sideOf(v,player)?0:2.4)});
   }
   return candidates.sort((a,b)=>a.score-b.score)[0]
 }
 function leave(d,p,age=0){
   const v=d.vehicle;
   Object.assign(d,p,{riding:false,time:age,origin:seat(v)});
   departed.push(d);v.occupiedBy=null;
 }
 function switchMode(){
   const v=nearby();
   if(!v){ui.subtitle('靠近停稳的车，按 G 换乘');return false}
   if(Math.abs(player.speed)>.18||Math.abs(v.motion||0)>.08){ui.subtitle('等车停稳，再按 G 换乘');return false}
   if(rest>0){ui.subtitle('先冷静一下 · '+Math.ceil(rest)+' 秒');return false}
   const p=safe(v);
   if(!p){ui.subtitle('车旁没有落脚处，暂时不能换乘');return false}
   const d=owners.find(o=>o.id===v.occupiedBy)||promote(v);
   if(!d)return false;
   leave(d,p);sim.changeRide(v);
   if(player.vehicleId!==v.id)throw Error('Uncommitted vehicle transition');
   rest=3.2;
   street.act({type:'swap',actorId:v.dynamic?(v.kind==='bike'?'bike-driver':'bay-driver'):d.id});
   ui.banner(v.label,'临时换乘 · 声望 −2');ui.save();return true;
 }
 function tick(dt){
   rest=Math.max(0,rest-dt);
   for(const d of owners){
     const {vehicle:v,root}=d;
     if(d.riding){
       const [x,y,z]=v.seat,q=offset(v,x,z);
       root.position.set(q.x,v.y+y,q.z);root.rotation.y=v.yaw;root.userData.pose(0,false,true,d.time,0,0,1,v.kind);
     }else{
       d.time+=dt;d.rest=Math.max(0,(d.rest||0)-dt);root.visible=range(d,player)<90;
       if(!root.visible)continue;
       if(d.time<3)d.yaw=Math.atan2(d.x-player.x,d.z-player.z);
       const bike=v.kind==='bike';
       const k=ease(Math.min(1,Math.max(0,(d.time-(bike?.175:.785))/(bike?.498:.763))));
       const pos=between(d.origin,d,k);
       root.position.set(pos.x,pos.y+.09*Math.sin(k*Math.PI),pos.z);
       root.rotation.y=pos.yaw;root.rotation.z=d.time<2.45?.13*Math.sin(k*Math.PI)+.031*Math.sin(d.time*7):0;
       if(d.flash>0){d.flash=Math.max(0,d.flash-dt);root.rotation.z+=.15*Math.sin(d.flash/.33*Math.PI)}
       root.userData.pose(k*1.6,k<.99,k<.5,d.time,k<1?2.5:0,0,1-k,v.kind);
       root.userData.speak?.(Math.max(0,Math.min(1,3.5-d.time)),d.time,ui.voiceLevel?.(v.kind==='bike'?'bike-driver':'bay-driver'));
     }
   }
 }
 function snapshot(){return departed.map(({id,x,z,yaw})=>({id,x,z,yaw}))}
 function restore(saved,flow,remaining){
   rest=Number.isFinite(remaining)?Math.min(3.2,Math.max(0,remaining)):0;
   for(const p of saved||[]){
     if(!p||![p.x,p.z,p.yaw].every(Number.isFinite)||Math.abs(p.x)>530||p.z< -625||p.z>814)continue;
     const s=walk.sample(p.x,p.z);if(s.water)continue;
     const d=owners.find(o=>o.id===p.id)||(slots.has(p.id)&&promote(slots.get(p.id)));
     if(!d||!d.riding)continue;
     leave(d,{x:p.x,y:s.y,z:p.z,yaw:p.yaw},8);
   }
   const byID=new Map(traffic.map(r=>[r.id,r]));
   for(const tuple of flow||[]){
     if(!Array.isArray(tuple))continue;
     const [id,m,speed]=tuple,v=byID.get(id);
     if(!v||!Number.isFinite(m)||m<(v.lo||0)||m>(v.hi||v.road.end))continue;
     v.offset=m;v.motion=Number.isFinite(speed)?Math.max(0,Math.min(v.speed,speed)):0;
     positionTraffic(v,walk);
   }
 }
 return {attach,nearby,departed,switchMode,tick,snapshot,restore,owners,get rest(){return rest}};
}
