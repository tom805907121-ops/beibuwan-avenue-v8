// Xiwan: compact 2D rigid-body response for four-wheeled vehicles. The
// existing swept, rounded yaw boxes in contact.js remain authoritative.
// Only contacted bodies leave their route, and rejoin it in world space.
import {contact,sweep} from './contact.js';
const {sin,cos,abs,min,max,hypot,exp}=Math;
const clamp=(v,a,b)=>max(a,min(b,v));
const shortest=a=>Math.atan2(sin(a),cos(a));
const mass={sedan:1.42,suv:2.12,harborMini:1.08,bayShuttle:1.74,reefBuggy:.86};
const car=v=>v?.kind==='car'&&v.width>0&&v.length>0;
const dynamic=v=>v.dynamic&&!v.promoted;
// Two corners may contact distinct bodies in the same sweep slice.
// Keep the earliest time of contact, not the first entry in the registry.
export function vehicleSweep(a,b,pool){
 let hit=sweep(a,b,pool);
 if(!hit||!car(a))return hit;
 for(const o of pool){
   if(o===a||o===hit.body||abs(a.x-o.x)>6.5||abs(a.z-o.z)>6.5||contact(hit.pose,o).d>=-.000001)continue;
   const h=sweep(a,b,[o]);
   if(h&&h.fraction<hit.fraction)hit=h;
 }
 return hit;
}
const snapshot=o=>({x:o.x,y:o.y,z:o.z,yaw:o.yaw});
const reach=(v,x,z)=>.5*(v.width*abs(x*cos(v.yaw)-z*sin(v.yaw))+v.length*abs(x*sin(v.yaw)+z*cos(v.yaw)));
const inertia=(v,m)=>m*(v.width*v.width+v.length*v.length)/12;
const constrain=(v,n)=>{const m=hypot(v.x,v.z);if(m>n){v.x*=n/m;v.z*=n/m}};
function lanePose(v,m){
 const p=v.road.pose(m,v.lane);
 return {x:p.x,z:p.z,yaw:p.h+(v.dir<0?Math.PI:0)};
}
function station(v,p){
 // Project on the curved lane, not on the centre of the avenue.
 let m=v.offset;
 for(let i=0;i<2;i++){
   const q=lanePose(v,m);
   m=clamp(m-((p.x-q.x)*sin(q.yaw)+(p.z-q.z)*cos(q.yaw))*v.dir,v.lo||0,v.hi||v.road.end);
 }
 return m;
}
function sync(v){
 if(!dynamic(v))return;
 v.mesh.position.set(v.x,v.y+.038,v.z);v.mesh.rotation.y=v.yaw;
 if(v.lights)v.lights.emissiveIntensity=2.2;
 for(const glow of v.glows||[])glow.material.opacity=.32;
}
export function vehicleImpacts({walk,player,traffic,rides,ui,getRide}){
 const loose=new Map();
 let slide=null,lock=null,clock=0,quiet=0;
 const belongs=v=>car(v)&&(traffic.includes(v)||rides.includes(v));
 const sample=q=>walk.sample(q.x,q.z,q.y);
 // Constrain the full footprint, not just its centre, to the driveable strip.
 // An object already on a loading bay cannot be pushed farther onto a
 // pavement, shelter, bridge or beach.
 const road=q=>{const a=sample(q);return a.terrain==='road'&&!a.water&&abs(a.y-q.y)<.38};
 function clear(v,p){
   if(!road(p)||walk.roomFor&&!walk.roomFor(p))return false;
   const c=cos(p.yaw),s=sin(p.yaw),hw=v.width*.5-.035,hl=v.length*.5-.055;
   for(const i of [-hw,hw])for(const j of [-hl,0,hl]){
     if(!road({x:p.x+i*c+j*s,z:p.z-i*s+j*c,y:p.y}))return false
   }
   return true;
 }
 function velocity(v){
   const saved=loose.get(v);if(saved)return saved;
   const drive=getRide()===v,speed=drive?player.speed:dynamic(v)?v.motion||0:0;
   const extra=drive&&slide?.v===v?slide:null;
   return {x:-sin(v.yaw)*speed+(extra?.x||0),z:-cos(v.yaw)*speed+(extra?.z||0),w:extra?.w||0,idle:0};
 }
 function respond(v,k){
   constrain(k,16);
   k.w=clamp(k.w,-.72,.72);
   if(getRide()===v){
     // Preserve tangential movement. The powertrain owns forward speed;
     // residual sideways slip/yaw is damped, not reapplied as throttle.
     const s=sin(v.yaw),c=cos(v.yaw);
     const forward=-k.x*s-k.z*c;
     player.speed=clamp(forward,min(-2.4,player.speed),max(1.4,player.speed));
     slide={v,x:k.x+forward*s,z:k.z+forward*c,w:k.w};
   }else{
     k.idle=0;loose.set(v,k);
     v.motion=hypot(k.x,k.z);
   }
 }
 function impulse(a,b,n,reported=0){
   if(!belongs(a)||!belongs(b)||a===b||a===lock||b===lock)return false;
   // Physical centre of the overlap along the tangent, not the nearest end.
   const tx=-n.z,tz=n.x,delta=(b.x-a.x)*tx+(b.z-a.z)*tz;
   const r1=reach(a,tx,tz),r2=reach(b,tx,tz);
   const l=.5*(max(-r1,delta-r2)+min(r1,delta+r2)),r=l-delta;
   const A=velocity(a),B=velocity(b);
   const rel=(B.x-A.x)*n.x+(B.z-A.z)*n.z+B.w*r-A.w*l;
   if(rel<=.0001)return true;
   const ma=mass[a.type]||1.45,mb=mass[b.type]||1.45;
   const ia=inertia(a,ma),ib=inertia(b,mb);
   const bounce=.137*clamp((rel-.76)/3,0,1);
   const j=(1+bounce)*min(rel,25)/(1/ma+1/mb+.56*(l*l/ia+r*r/ib));
   A.x+=j*n.x/ma;A.z+=j*n.z/ma;A.w+=.56*l*j/ia;
   B.x-=j*n.x/mb;B.z-=j*n.z/mb;B.w-=.56*r*j/ib;
   respond(a,A);respond(b,B);
   if((a===getRide()||b===getRide())&&quiet<=clock&&max(reported,rel)>.85){
     quiet=clock+.74;ui.cue?.(rel>2.3?'bump':'brush');ui.save?.()
   }
   return true;
 }
 function steer(v,p,dt){
   if(!slide||slide.v!==v){slide=null;return p}
   const proposed={...p,x:p.x+slide.x*dt,z:p.z+slide.z*dt,yaw:p.yaw+slide.w*dt};
   if(clear(v,proposed))Object.assign(p,snapshot(proposed));
   else slide.x=slide.z=slide.w=0;
   const drag=exp(-4.1*dt);
   slide.x*=drag;slide.z*=drag;slide.w*=exp(-3.9*dt);
   if(abs(slide.x)+abs(slide.z)+abs(slide.w)<.015)slide=null;
   return p;
 }
 function block(s){s.x=s.z=s.w=0}
 function advance(v,k,dt,pool){
   if(v===getRide()||!belongs(v)){loose.delete(v);return}
   if(v===lock){block(k);v.motion=0;return}
   const flow=dynamic(v);
   let q=snapshot(v),returning=false,done=false;
   if(hypot(k.x,k.z)+abs(k.w)*1.7>.048){
     q.x+=dt*k.x;q.z+=dt*k.z;q.yaw+=dt*k.w;
   }else{
     block(k);k.idle+=dt;
     if(!flow){loose.delete(v);v.motion=0;return}
     if(k.idle<.28){v.motion=0;return}
     // No teleport on release: approach the exact projected lane transform
     // with bounded speed and re-check every body before accepting a move.
     returning=true;
     const b=lanePose(v,v.offset),dx=b.x-v.x,dz=b.z-v.z;
     const turn=shortest(b.yaw-v.yaw),gap=hypot(dx,dz);
     const alpha=min(1-exp(-4.7*dt),1.49*dt/max(.001,gap));
     done=gap<.005&&abs(turn)<.002;
     q.x+=dx*(done?1:alpha);q.z+=dz*(done?1:alpha);
     q.yaw+=done?turn:clamp(turn*(1-exp(-4.1*dt)),-.59*dt,.59*dt);
   }
   const body={...q,width:v.width,length:v.length,height:v.height,kind:v.kind};
   const hit=vehicleSweep(v,body,pool);
   if(hit){q=hit.pose;done=false}
   if(!clear(v,{...body,...q})){
      // A failed move never resets the body to an earlier lane sample.
      block(k);v.motion=0;if(done)loose.delete(v);return;
   }
   const moved=hypot(q.x-v.x,q.z-v.z);
   v.x=q.x;v.z=q.z;v.yaw=q.yaw;v.y=sample(v).y;
   if(flow&&!returning)v.offset=station(v,v);
   if(hit&&!returning){
     const other=hit.body;
     if(!impulse(v,other,hit))block(k);
     else if(hypot(k.x,k.z)>0&&moved<.00001){
       // No energy buildup in a closed queue with a blocked front vehicle.
       const u=min(0,k.x*hit.x+k.z*hit.z);
       k.x-=u*hit.x;k.z-=u*hit.z;k.w*=.45;
     }
   }
   const f=-sin(v.yaw)*k.x-cos(v.yaw)*k.z;
   const settle=clamp((.94-hypot(k.x,k.z))/.81,0,1)*4.2;
   const drag=exp(-((flow?1.56:2.05)+settle)*dt),grip=exp(-((flow?2.76:3.22)+settle)*dt);
   k.x=k.x*grip-f*sin(v.yaw)*(drag-grip);
   k.z=k.z*grip-f*cos(v.yaw)*(drag-grip);k.w*=exp(-3.12*dt);
   v.motion=returning?moved/dt:hypot(k.x,k.z);
   if(done){loose.delete(v);v.motion=0}
   sync(v);
 }
 function before(dt,pool,tween){
   clock+=dt;lock=tween?.v||null;
   if(slide&&slide.v!==getRide())slide=null;
   if(!loose.size)return null;
   // The player's car is already in rides. Never treat its seat as a
   // pedestrian; story actors and pedestrians remain solid, but passive.
   const colliders=[...pool.filter(q=>q!==player||player.mode==='foot'),...traffic];
   for(const [v,k] of [...loose])advance(v,k,dt,colliders);
   const held=traffic.filter(v=>loose.has(v));
   return held.length?{traffic:traffic.filter(v=>!loose.has(v)),pool:pool.concat(held)}:null
 }
 function snapshotFlow(v){
   const k=loose.get(v);
   return k?[v.id,v.offset,0,v.x,v.z,v.yaw]:[v.id,v.offset,v.motion]
 }
 function resume(list){
   if(!Array.isArray(list))return;
   for(const row of list){
     if(!Array.isArray(row)||row.length!==6)continue;
     const [id,m,,x,z,yaw]=row,v=traffic.find(o=>o.id===id);
     if(!v||!car(v)||![x,z,yaw].every(Number.isFinite)||m!==v.offset||hypot(x-v.x,z-v.z)>13)continue;
     const q={...v,x,z,yaw};if(!clear(v,q))continue;
     q.y=sample(q).y;
     Object.assign(v,snapshot(q));v.motion=0;
     loose.set(v,{x:0,z:0,w:0,idle:0});sync(v)
   }
 }
 function reset(){slide=null;for(const v of loose.keys())v.motion=0;loose.clear();clock=quiet=0}
 function moving(v){return !!v&&(loose.has(v)&&abs(v.motion)>.08 || (slide?.v===v&&hypot(slide.x,slide.z)>.24))}
 return {impulse,steer,before,snapshotFlow,resume,reset,moving,get size(){return loose.size}};
}

