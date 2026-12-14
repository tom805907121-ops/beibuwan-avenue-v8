import {offset,clamp,azimuth,range} from './simulation.js';
import {seat,arc,between,ease} from './director.js';
import {door} from './coachwork.js';
const fraction=(from,to,t)=>ease(clamp((t-from)/(to-from),0,1));
export function sideOf(v,p){
  return ((p.x-v.x)*Math.cos(v.yaw)-(p.z-v.z)*Math.sin(v.yaw))<0?-1:1
}
export function stage(t,walk){
 const {v,enter,walk:cur,wait}=t,side=sideOf(v,cur),bike=v.kind==='bike';
 const plate=offset(v,side*(v.width*.5+(bike?.434:.512)),v.seat[2]+(bike?.014:.364));
 const hit=walk.move(cur,plate,.32);
 t.side=side;
 t.mark=(range(plate,hit)<.1&&!walk.sample(hit.x,hit.z).water)?{...plate,y:hit.y,yaw:azimuth(plate,v)}:cur;
 t.duration=wait?(bike?1.72:2.94):bike?.74:.888;
 t.walkBlend=0;t.phase='approach';t.actor=enter?cur:seat(v);
 t.k=0;t.pivot=t.from;
 return t
}
export function animateBoarding(t,elapsed,sound){
 const age=elapsed-t.start,{v,wait,enter,duration}=t,steal=!!wait,bike=v.kind==='bike';
 const p=clamp(age/duration,0,1);
 const begin=steal?(bike?.395:.514):.146,end=steal?(bike?.837:.795):.865;
 t.k=fraction(begin,end,p);
 const seatBlend=enter?t.k:1-t.k;
 const doorOpen=fraction(steal?.134:.026,steal?.297:.219,p)*(1-fraction(steal?.785:.79,steal?.916:.987,p));
 door(v,doorOpen,t.side);
 if(steal&&!bike&&p>.139&&!t.latch){t.latch=true;sound.play('latch')}
 if(steal&&p>begin&&!t.cued){t.cued=true;sound.play(bike?'scooter-in':'brush')}
 if(steal&&!bike&&p>.893&&!t.shut){t.shut=true;sound.play('shut')}
 t.phase=p<(steal?.15:.05)?'approach':p<begin?(p>.298?'handover':bike?'brace':'opening'):p<end?'seat':p>.922?'follow':bike?'balance':'shut';
 t.walkBlend=enter?fraction(0,steal?.217:.18,p):1-fraction(.82,1,p);
 const standing=between(t.walk,t.mark,t.walkBlend);
 t.actor=between(standing,seat(v),seatBlend);
 t.actor.y+=(bike?.166:.052)*Math.sin(seatBlend*Math.PI);
 t.actor.yaw=arc(standing.yaw,v.yaw,fraction(.12,.856,seatBlend));
 t.pivot=between(t.from,t.to,fraction(.01,.875,p));
 t.pivot.y=v.y;
 const sideYaw=v.yaw+t.side*(bike?.93:1.237);
 const display=steal?arc(t.oldYaw,sideYaw,fraction(0,.243,p)):t.oldYaw;
 const yaw=arc(display,v.yaw,fraction(steal?.631:0,1,p));
 return {yaw,done:p>=1}
}
