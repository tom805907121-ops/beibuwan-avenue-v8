import {clamp,offset,azimuth,range,discs} from './simulation.js';
import {sampleCenterline} from './world.js';
export const ease=t=>t*t*(3-2*t),lerp=(a,b,t)=>a+(b-a)*t;
export const arc=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
export function seat(v) {
 const [x,y,z]=v.seat;
 return {...offset(v,x,z),y:v.y+y,yaw:v.yaw};
}
export function between(a,b,k){
 return {x:lerp(a.x,b.x,k),y:lerp(a.y,b.y,k),z:lerp(a.z,b.z,k),yaw:arc(a.yaw,b.yaw,k)};
}
export function director({camera,world,player,street,rides,traffic}){
 const walk=world.walk;
 let arm=4,heading=player.yaw,height=player.y,prior='',previous=0,flyTime=0,cap=5,railRaise=0,lookOver=0;
 function fov(n,dt,reset=false){
  const nr=reset?n:lerp(camera.fov,n,1-Math.exp(-dt*9));
  if(Math.abs(camera.fov-nr)>.01){camera.fov=nr;camera.updateProjectionMatrix()}
 }
 function fly(dt,style=0,orbit=0,lean=0){
  // The sightline rotates gradually at the ends. No pitch flip as the route doubles back.
  prior='vista';flyTime+=dt;
  const road=walk.road,loop=flyTime*.042+.433;
  const m=92+(road.end-184)*(.5-.5*Math.cos(loop));
  const travel=Math.sin(loop),yawDrift=(1-Math.tanh(travel*4.7))*Math.PI*.5;
  const path=road.pose(m,style===2?19:3.5*Math.sin(loop*2));
  const view=path.h+yawDrift+orbit;
  const arch=1-Math.min(1,Math.abs(m-826)/102);
  const high=style===1?85:style===2?128:27+6*Math.sin(loop-.43)+12*arch;
  const look=style===1?.345:style===2?1.343:.147;
  const target=Math.tan(clamp(look+lean,-.04,1.49));
  camera.position.set(path.x,high,path.z);
  camera.lookAt(path.x-108*Math.sin(view),high-108*target,path.z-108*Math.cos(view));
  fov(style===2?54:56,dt);
 }
 function follow({dt,mode,tilt,yaw,vehicle:v,pivot,guide,subject,swim}){
  const entry=prior!=='play',p=pivot||subject||player,indoor=['shop','seven','seafood','club','pub'].includes(walk.sample(p.x,p.z).zone);
  const elevated=walk.bridge?.sample(p.x,p.z,p.y),steps=elevated?.terrain==='steps';
  const focus=street.modal&&street.actors.find(a=>a.id===street.speakerId),target=yaw;
  if(focus){
    // Character reverse shot: aim toward their eyes from the customer's side.
    const ref={...focus,yaw:azimuth(focus,player)},merchant=['chen','sun'].includes(focus.id);
    const pos=offset(ref,merchant?(focus.id==='chen'?-.40:.21):0,-(merchant?1.60:Math.min(1.54,Math.max(.74,range(player,focus)))));
    const h=focus.y+1.52*focus.root.scale.y;
    const landscape=innerHeight<510&&camera.aspect>1.45;
    const d=range(pos,focus),aim=landscape?offset({...pos,yaw:azimuth(pos,focus)},d*.44,-d):focus;
    camera.position.set(pos.x,h+.095,pos.z);
    camera.lookAt(aim.x,h-(landscape?.07:d*(camera.aspect<.84?.178:.166)),aim.z);
    fov(45,dt,true);prior='talk';return true;
  }
  const now=mode===2;
  heading=entry?target:arc(heading,target,1-Math.exp(-dt*(focus||guide?9:18)));
  height=entry?p.y:lerp(height,p.y,1-Math.exp(-dt*14));
  prior='play';
  if(swim?.wet){
    // One continuous follow arc through the waterline. Physical collisions,
    // the visible wave and the water fog use the same surface and floor.
    const {ocean}=world,t=subject.time,water=(q)=>ocean.surface(q.x,q.z,t);
    const wide=mode===1,origin={x:p.x,z:p.z,yaw:heading},a=swim.amount;
    const sub=ease(clamp((swim.depth-.1)/.96,0,1));
    const desire=now?0:wide?lerp(8.4,6.15,a):4.15;
    const h=lerp(height,p.y,.68*a),focusY=h+1.08+.14*a-.22*sub;
    const dTilt=clamp(tilt+(wide?.31:.065),-.8,.99);
    const pitch=lerp(Math.max(.044,dTilt),dTilt*.69,sub);
    const hip=water(origin)-swim.depth-.33;
    const boom=t=>offset(origin,0,t);
    const top=q=>swim.depth>1.1&&ocean.offshore(q.x,q.z)>.12?water(q)-.26:Infinity;
    const ground=q=>ocean.offshore(q.x,q.z)>0?ocean.floor(q.x,q.z):walk.sample(q.x,q.z).y;
    let allowed=desire;
    if(!now){
      for(let d=.32;d<desire+.15;d+=.28){
        const q=boom(d),e=focusY+d*pitch;
        const vessel=ocean.boat&&range(q,ocean.boat)<ocean.boat.r-.24&&e>water(q)-.93;
        const high=ground(q)+.32;
        if(vessel||high>top(q)-.08||high>e+.35||walk.cameraBlocked(q.x,q.z,e,.145)){
          allowed=Math.max(0,d-.28);break;
        }
      }
    }
    arm=entry||previous===2?allowed:Math.min(allowed,lerp(arm,allowed,1-Math.exp(-dt*7)));
    previous=mode;
    const first=now||arm<1.29;
    const eye=boom(first?0:arm),aim=boom(first?-3:-.59);
    let y=first?lerp(h+1.59,water(eye)+.205-swim.depth-.245*sub,a):focusY+pitch*arm;
    // Do not clip the water plane against the camera when treading water.
    const capAt=water(eye);
    if(swim.depth<.17)y=Math.max(y,capAt+(first?.17:.43));
    if(!first&&swim.depth>.07){
     const diveIn=ease(clamp((swim.depth-.07)/1.03,0,1));
     y=lerp(y,Math.min(y,capAt-.34),diveIn);
    }
    y=Math.max(ground(eye)+.36,Math.min(y,top(eye)));
    camera.position.set(eye.x,y,eye.z);
    camera.lookAt(aim.x,first?y-Math.tan(tilt)*3:lerp(focusY-.08,hip-.12,.62*sub),aim.z);
    fov(first?74:camera.aspect<.89?67:wide?59:56,dt,entry);
    return first;
  }
  const wide=mode===1,bike=v?.kind==='bike',portrait=camera.aspect<.89;
  // Raise the shoulder boom over the avatar's silhouette only for the nearby encounter.
  // No yaw lock or cut: the user keeps full control and the usual wall sweep.
  const frame=!indoor&&!v&&!now&&!elevated&&street.actors.some(a=>a.lookOver);
  lookOver=lerp(lookOver,frame?1:0,1-Math.exp(-dt*5.3));
  const base=v?(bike?1.11:1.24):indoor?1.24:1.08+.73*lookOver;
  const desired=now?0:elevated?(steps?wide?3.25:2.53:wide?4.8:3.54):wide?(indoor?3.3:8.4):v?(bike?4.8:6.7):indoor?2.85:4.15;
  const incline=steps?walk.bridge.at(offset({...p,yaw:heading},0,1)).q-walk.bridge.at(p).q:0;
  const pitch=clamp(tilt+(wide?.31:.065)+Math.max(0,incline)*.29,-.11,indoor?.36:.74);
  const origin={x:p.x,z:p.z,yaw:heading};
  let allowed=desired,roof=walk.cameraRoof(origin.x,origin.z,p.y);
  // Never let a pavement camera enter a lit shop through its open doorway.
  // Stop a high boom at the awning edge instead of attaching it to the ceiling.
  const streetBoom=!indoor&&!walk.cameraPortal(origin.x,origin.z),exposed=streetBoom&&!Number.isFinite(roof);
  const lateral=indoor&&!v?.28:0;
  // Sweep a near-plane-sized disc down the boom. Never interpolate through a wall.
  const point=t=>offset(origin,lateral*Math.min(1,t*.8),t);
  // The boom used to collapse to first person just after landing on
  // the sand. Only lift it over the marked low rail, never through walls.
  let raise=0;
  if(desired&&!v&&p.z>-535&&p.z< -103&&Math.abs(p.x-walk.shoreX(p.z)-walk.beachWidth(p.z))<desired*1.7+1){
    for(let d=.16;d<desired+.16;d+=.16){
      const q=point(Math.min(d,desired));
      if(!walk.beachRailAt(q.x,q.z))continue;
      raise=clamp((1.10-height-base-d*pitch)/(1+.15*d),0,1.4);
      break;
    }
  }
  railRaise=entry||!desired||v?raise:Math.max(raise,lerp(railRaise,raise,1-Math.exp(-dt*6)));
  if(desired){

   const nearby=[...rides,...traffic].filter(o=>o!==v&&range(o,p)<desired+3).flatMap(o=>discs(o).map(d=>({...d,top:(o.y||.22)+(o.height||1.58)})));
   for(let d=.16;d<desired+.16;d+=.16){
    const q=point(Math.min(d,desired));
    const h=height+base+d*pitch+railRaise*(1+.15*d);
    const ceiling=walk.cameraRoof(q.x,q.z,p.y);
    const elevation=Math.min(h,ceiling);
    if((streetBoom&&walk.cameraPortal(q.x,q.z))||(exposed&&wide&&d>2.2&&h>ceiling)||walk.cameraBlocked(q.x,q.z,elevation)||nearby.some(a=>d>.6&&range(a,q)<a.r+.14&&elevation<a.top+.18)){
     allowed=Math.max(0,d-.25);break;
    }
    roof=Math.min(roof,ceiling);
   }
  }
  arm=entry||previous===2?allowed:Math.min(allowed,lerp(arm,allowed,1-Math.exp(-dt*6.6)));
  previous=mode;
  const first=now||arm<(v?v.length*.5+.54:1.13);
  const seatView=first&&v&&!pivot;
  const eye=first?(seatView?seat(v):origin):point(arm);
  const top=first?(seatView?v.seat[1]+(bike?.665:v.type==='sedan'?.634:.67):1.59):base+Math.max(0,2.2-arm)*.225+arm*pitch;
  const ground=walk.sample(eye.x,eye.z).y;
  const roofLimit=Math.min(12,roof);
  cap=entry?roofLimit:Math.min(roofLimit,lerp(cap,roofLimit,1-Math.exp(-dt*2.3)));
  const tread=!first&&elevated?walk.bridge.at(eye):null;
  const rampEye=tread?walk.bridge.floor(tread.d,tread.q):null;
  const y=Math.min(cap,Math.max((seatView?v.y:height)+top+(first?0:railRaise*(1+.15*arm)),ground+.53,(rampEye||-99)+1.25));
  camera.position.set(eye.x,y,eye.z);
  const center=first?offset({...eye,yaw:heading},0,-3.5):offset(origin,lateral*.95,-1.6);
  const actualPitch=first?tilt:Math.min(pitch,(y-height-base)/Math.max(.12,arm));
  const aim=first?y-Math.tan(tilt)*3.5:height+base-(actualPitch-.09)*1.5+(indoor?.065:0)-.24*lookOver;
  camera.lookAt(center.x,aim,center.z);
  fov(first?74:portrait?67:indoor?66:wide?58:55,dt,entry);
  return first;
 }
 return {follow,fly,reset(){prior=''}};
}
