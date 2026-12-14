import {vehicleImpacts,vehicleSweep} from './vehicle-impacts.js';
import {roadCourtesy} from './road-courtesy.js';
import {contact,overlaps as overlap,sweep,radius} from './contact.js';
// The simulation owns transforms. A road sample can seed a parking spot, never a player position.
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const range=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const azimuth=(a,b)=>Math.atan2(a.x-b.x,a.z-b.z);
export function offset(p,x,z){
 const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
 return {x:p.x+c*x+s*z,z:p.z-s*x+c*z};
}
export function discs(v){
 if(!v.width)return [{x:v.x,z:v.z,r:.325}];
 const r=v.width*.48,shift=Math.max(v.length/2-r,0);
 return [-shift,0,shift].map(z=>({...offset(v,0,z),r}));
}
// Distinct handling, independent throttle and lateral steering.
const profile=(cruise,fast,power,braking,coast,yaw,returnRate,sand=5)=>({cruise,fast,power,braking,coast,yaw,returnRate,sand});
const driveProfiles={
 scooter:profile(9.7,13.3,6.3,16.8,6.5,1.88,13.8),
 suv:profile(12.5,17.4,6.87,18.3,6.1,1.16,7.4),
 sedan:profile(13.6,19.5,8.25,20.5,6.8,1.34,8.2),
 bayShuttle:profile(8.5,12,4.6,15,5.6,1.22,7),
 harborMini:profile(11,15,5.6,16.4,6.4,1.17,7.7),
 reefBuggy:profile(11,15.5,7.2,16.5,7.3,1.63,10,6.6)
};
export function simulation({walk,player,rides,traffic,street,ui,swim}){
 let time=0,stun=0,stopped=0,cooldown=0;
 const touch=new Map();
 const getRide=()=>rides.find(r=>r.id===player.vehicleId);
 const others=[];
 const courtesy=roadCourtesy({player,street,walk,rides,traffic,others,getRide,ui});
 const impacts=vehicleImpacts({walk,player,traffic,rides,ui,getRide});
 const actors=()=>[...street.actors,...others];
 const obstacles=()=>[...actors(),...rides,...traffic];
 const indoor=q=>q.zone==='pub'||q.zone==='seven'||q.zone==='shop'||q.zone==='seafood'||q.zone==='club';
 const surface=p=>walk.sample(p.x,p.z,p.y);
 function clearLine(a,b,r=.17){
  if(Math.abs((a.y||0)-(b.y??a.y??0))>1.56)return false;
  const n=Math.ceil(range(a,b)/.19);let q=a;
  for(let i=1;i<=n;i++){
   const t={x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n};
   q=walk.move(q,t,r);
   if(range(q,t)>.07||surface(q).water)return false;
  }
  return true;
 }
 const nearRide=()=>{
  const active=getRide();if(active)return active;
  let best=null,score=Infinity;
  for(const group of [rides,traffic])for(const r of group){
    const center=range(r,player);
    if((r.motion||0)>.08&&!r.occupiedBy)continue;
    if(center>r.length*.5+2.08)continue;
    const gap=contact(player,r).d+.325;
    const cost=gap+.03*center+(r.motion>.08?2:0);
    if(gap>2.07||cost>=score||!clearLine(player,r))continue;
    best=r;score=cost;
  }
  return best;
 };
 function changeRide(selected){
   if(player.mode==='foot'){
     const v=selected||nearRide();
     if(!v){ui.subtitle('靠近空车按 F，停稳的有人车辆按 G');return}
     if(v.occupiedBy){ui.subtitle('车上有人 · 停稳后 G 换乘会降低街坊声望');return}
     if(player.speed>1){ui.subtitle('松开方向，停稳后上车');return}
     Object.assign(player,{mode:v.kind,vehicleId:v.id,x:v.x,y:v.y,z:v.z,yaw:v.yaw,speed:0});
     ui.banner(v.label,'已上车　·　F 停稳下车');stopped=.3;ui.save();return;
   }
   const v=getRide();
   if(Math.abs(player.speed)>.28){ui.subtitle('按住刹车，停稳再下车');return}
   const side=Math.max(v.width/2+.64,Math.abs(v.exit?.[0]||0));
   for(const sign of [1,-1])for(const dz of [0,.65,-.65]){
     const q=offset(v,side*sign,dz),s=surface(q);
     if(s.water||indoor(s)||!clearLine(v,q,.33)||obstacles().some(o=>o!==v&&overlap(q,o,.13)))continue;
     Object.assign(player,q,{mode:'foot',vehicleId:null,y:s.y,yaw:v.yaw,speed:0});
     ui.subtitle('已下车 · '+v.label+' 留在原地',2);stopped=.2;ui.save();return;
   }
   ui.subtitle('两侧空间不足，换个位置停车');
 }
 function bump(o,impact=1){
  player.speed=0;
  if(!o||touch.has(o))return;
  touch.set(o,time);
  if(cooldown>0)return;
  cooldown=1.17;ui.cue?.(impact<1.21?'brush':'bump');
  if(actors().includes(o)){
    stun=clamp(.13+impact*.033,.16,.39);street.act({type:'contact',actorId:o.id});
    ui.subtitle('互相让一让 · 已停下',1.5);
  }else{stun=.23;ui.subtitle(player.mode==='foot'?'注意来车，绕开车身':'已刹停 · 留出车距',1.6)}
 }
 function allowed(before,next,v){
    if(walk.roomFor&&!walk.roomFor(next)&&walk.roomFor(before))return false;
    for(const a of discs(next)){
      const s=surface(a);
      if(s.water||indoor(s)||s.terrain==='steps')return false;
      if(v.type!=='reefBuggy'&&s.terrain==='sand')return false;
      if(v.kind==='car'&&v.type!=='reefBuggy'&&!['road','walk','grass'].includes(s.terrain))return false;
      const delta={x:a.x-before.x,z:a.z-before.z};
      const prev={x:before.x+delta.x-(next.x-before.x),z:before.z+delta.z-(next.z-before.z)};
      if(range(walk.move(prev,a,a.r),a)>.035)return false;
    }
    return true;
 }
 function tick(dt,input){
  time+=dt;stun=Math.max(0,stun-dt);stopped=Math.max(0,stopped-dt);cooldown=Math.max(0,cooldown-dt);
  const v=getRide(),body=v||player;
  for(const [o,t] of touch)if(time-t>1&&range(o,body)>2.8)touch.delete(o);
  if(street.modal||stun>0||stopped>0||v&&courtesy.hold(input)){player.speed=0;return}
  const {x,z,yaw,fast,brake}=input;
  let next;
  if(!v){
    const floor=surface(player);
    const pace=fast?4.65:1.90;
    const target=input.guided?2.9:(swim?.speed(pace)??pace)*(floor.terrain==='steps'?.62:indoor(floor)?.84:1)*Math.min(1,Math.hypot(x,z));
    const speed=input.guided?2.9:player.speed+clamp(target-player.speed,-41*dt,22*dt);
    const facing=target>.015?yaw-Math.atan2(x,z):player.yaw;
    const air=input.airVelocity;
    const to=air?{x:player.x+air.x*dt,z:player.z+air.z*dt}:offset({...player,yaw:facing},0,-speed*dt);
    next=swim?swim.move(player,to,radius(player)):walk.move(player,to,radius(player));
    if(Math.abs(x)+Math.abs(z)>.02&&range(player,to)>.0001)player.yaw=azimuth(player,to);
    if(surface(next).water&&!swim?.valid(next.x,next.z)||range(player,next)>.35){player.speed=0;return}
    player.speed=range(player,next)/dt;
  }else{
    const q=surface(player),cfg=driveProfiles[v.type]||driveProfiles.sedan;
    const top=q.terrain==='road'?(fast?cfg.fast:cfg.cruise):q.terrain==='sand'?cfg.sand:4;
    const desired=brake?0:z>0?z*top:z*3;
    const accel=brake?cfg.braking:player.speed*desired<0?cfg.braking*.73:Math.abs(desired)<Math.abs(player.speed)?cfg.coast:cfg.power;
    v.steer=(v.steer||0)+(x-(v.steer||0))*(1-Math.exp(-dt*(x===0?15:cfg.returnRate)));
    player.speed+=clamp(desired-player.speed,-accel*dt,accel*dt);
    const turn=-v.steer*Math.sign(player.speed)*Math.min(1,Math.abs(player.speed)*.47)*cfg.yaw/(1+.052*Math.abs(player.speed));
    const angle=player.yaw+turn*dt,step=dt*player.speed;
    next={...v,x:player.x-Math.sin(angle)*step,z:player.z-Math.cos(angle)*step,yaw:angle};
    impacts.steer(v,next,dt);
    if(!allowed(v,next,v)){
      player.speed=0;
      if(cooldown<=0){ui.subtitle(q.terrain==='road'?'路边有障碍 · 倒车调整方向':'前方请步行 · 按 F 下车',1.7);cooldown=2}
      return;
    }
  }
  const pool=obstacles(),hit=v?vehicleSweep(v,next,pool):sweep(body,next,pool);
  if(hit){
    const {pose,body:o}=hit;
    const into=Math.max(0,hit.normalSpeed)/Math.max(.001,dt);
    let final=pose;
    if(!v){
      const vx=next.x-player.x,vz=next.z-player.z;
      const tx=vx+hit.x*hit.normalSpeed,tz=vz+hit.z*hit.normalSpeed;
      // A graze slides along the other body. Direct contact settles against
      // the surface with a short reaction instead of bouncing through it.
      if(Math.hypot(tx,tz)>.31*Math.hypot(vx,vz)){
        const slide=walk.move(pose,{x:pose.x+(1-hit.fraction)*tx,z:pose.z+(1-hit.fraction)*tz},radius(player));
        if(!sweep(pose,slide,pool))final=slide;
      }
    }
    if(v&&actors().includes(o)&&courtesy.onSweep(o,v,hit,into)){player.speed=0;touch.set(o,time)}
    else if(v&&impacts.impulse(v,o,hit,into)){final=pose}
    else if(final===pose||v){bump(o,into)}
    else{
      player.speed=range(player,final)/dt;
      if(actors().includes(o)&&!touch.has(o)){
        touch.set(o,time);street.act({type:'brush',actorId:o.id});ui.cue?.('brush');
      }
    }
    next=final;
  }
  player.x=next.x;player.z=next.z;player.y=surface(next).y;
  if(v){player.yaw=next.yaw;Object.assign(v,{x:player.x,y:player.y,z:player.z,yaw:player.yaw})}
 }
 return {others,courtesy,impacts,tick,nearRide,changeRide,getRide,clearLine,get stagger(){return stun}};
}
