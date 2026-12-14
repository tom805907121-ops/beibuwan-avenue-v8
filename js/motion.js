// Fixed-clock gesture controller: one queued input, no automatic chain.
// Motion and neighbour reactions are cosmetic; only existing contact rules
// may change trust. Crossing NPCs keep their own safe walk and dialogue.
import {azimuth,clamp} from './simulation.js';
import {builder} from './street-mesh.js';
import {aguiWrist} from './agui.js';
import {clip,stage,fpPose,reactions} from './street-gestures.js';
const ramp=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
export function gestures(env){
 const {player,sim,street,ui,scene,camera}=env,near=reactions(env);
 let move=null,side=-1,index=0,pending=false,cool=0;
 let shift=0,wanted=0,hold=0;
 function shade(target){
   if(!target)return;
   // Follow at a small diagonal when two silhouettes coincide. The director
   // still performs the entire original roof / wall / traffic sweep.
   const diff=Math.sin(azimuth(player,target)-player.yaw);
   if(Math.abs(shift)<.1&&hold===0)wanted=diff>.115?-.68:.68;
   hold=move.clip.length+.119;
 }
 function cameraYaw(yaw,free){
   if(!free||Math.abs(player.speed)>.62){hold=0;shift=0;return yaw}
   return yaw+shift
 }
 function framing(dt){
   hold=Math.max(0,hold-dt);
   const goal=hold?wanted:0;
   shift+=(goal-shift)*(1-Math.exp(-dt*(hold?8.23:5.34)));
   if(Math.abs(shift)<.0001)shift=0
 }
 function start(yaw){
   if(player.mode!=='foot'||street.modal||sim.stagger>0)return;
   if(move){if(move.age>move.clip.peak*.8)pending=true;return}
   player.yaw=yaw;side=-side;
   move={age:0,index,clip:clip(index),side,hit:false,swept:false,fired:false,freeze:0,recoil:0};
   shade(near.find(true));
   index=(index+1)%3
 }
 function cancel(){
   pending=false;move=null;near.cancel();
   hold=shift=wanted=0;
   for(const {hand} of hands)hand.visible=false
 }
 function tick(dt,input){
   framing(dt);
   if(cool>0)cool=Math.max(0,cool-dt);
   if(player.mode!=='foot'||street.modal||sim.stagger>0){cancel();return input}
   if(!move){near.tick(dt);return input}
   const m=move;
   if(m.freeze>0)m.freeze-=dt;else m.age+=dt;
   if(!m.swept&&m.age>=m.clip.peak-.177){
     m.swept=true;ui.cue?.('arc');
     m.aware=near.find(true);
     near.cue(m.aware,m)
   }
   if(!m.fired&&m.age>=m.clip.peak){
     m.fired=true;
     const o=near.find(false);
     if(o&&(!m.aware||m.aware===o)){
       m.hit=true;m.freeze=.037;m.recoil=1;
       if(!m.aware)near.cue(o,m);
       const before=street.snapshot().trust;
       if(!street.act({type:'contact',actorId:o.id})){
         o.rest=1.24;o.flash=.33;o.yaw=azimuth(o,player);
       }
       o.onContact?.();ui.cue?.('tap');
       if(!cool){cool=1.8;ui.subtitle(street.snapshot().trust<before?'街坊不高兴了 · 声望 −1':'对方退开了',1.15)}
     }else if(!m.aware)near.cue(near.find(true),m);
   }
   near.tick(dt);m.recoil=Math.max(0,m.recoil-dt*5.7);
   if(m.age>=m.clip.length){
     const q=pending;pending=false;move=null;
     if(q)start(input.yaw);
     return input
   }
   const blend=ramp(m.clip.peak+.016,m.clip.length-.065,m.age);
   return {...input,x:input.x*blend,z:input.z*blend,fast:input.fast&&blend>.58}
 }
 const hands=[-1,1].map(s=>{
   const b=builder(),skin=0xd99972;
   aguiWrist(b,[s*.074,-.317,.349],[-s*.021,-.019,.017],s);
   b.oval(skin,-s*.026,0,-.012,.053,.067,.059);
   for(let i=0;i<4;i++)b.oval(skin,-s*.022,.041-i*.026,-.055,.036,.016,.024);
   b.oval(0xd09262,-s*.063,.017,-.043,.021,.041,.022);
   const hand=b.mesh();hand.visible=false;scene.add(hand);return {s,hand}
 });
 function render(avatar,close){
   const m=move;
   if(m){
     stage(avatar,m);
     if(m.recoil>0){
       camera.translateY(.019*Math.sin((1-m.recoil)*9.5)*m.recoil);
       camera.rotateZ(.0047*m.side*m.recoil)
     }
   }
   for(const {s,hand} of hands){
     hand.visible=!!m&&close;
     if(hand.visible)fpPose(hand,s,m,camera)
   }
 }
 return {start,cancel,cameraYaw,tick,render,get action(){return move}}
}

