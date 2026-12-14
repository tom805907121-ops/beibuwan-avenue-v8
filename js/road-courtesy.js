// Original West Bay ambient roadcraft. Predict the approach, never a collision.
// The only path into a stumble or a fall is the simulation's physical sweep.
import {contact,radius,layersTouch} from './contact.js';
import {reactBody,freePose,captureRig} from './yield-pose.js';
const sat=n=>Math.max(0,Math.min(1,n)),smooth=t=>(t=sat(t),t*t*(3-2*t));
const arc=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const point=p=>({x:p.x,y:p.y,z:p.z});
const norm=(x,z)=>{const d=Math.hypot(x,z)||1;return {x:x/d,z:z/d}};
const sign=x=>x<0?-1:1;
function pedestrian(a){
 // Only street walkers with this articulated rig. No artificial motion on
 // the bundled pushchair, parked story car, shop counter, or indoor court.
 if(a.width||a.riding||a.gestureReaction||!a.root?.visible||!a.root.userData.pose)return false;
 if(a.vehicle&&a.time<1.08)return false;
 const links=a.root.children[0]?.children;
 return !!links?.[3]?.skeleton?.bones?.[2] && !!links?.[4]?.skeleton?.bones?.[2];
}
export function roadCourtesy({player,street,walk,rides,traffic,others,getRide,ui}){
 let time=0,brake=0,direction=1,quiet=0;
 const active=new Map(),last=new WeakMap();
 const ground=a=>walk.sample(a.x,a.z,a.y);
 const outside=p=>p&&!p.water&&['street','beach'].includes(p.zone)&&!['floor','steps'].includes(p.terrain);
 const moving=()=>getRide()&&Math.abs(player.speed)>.32;
 function clear(a,state){
   freePose(state.rig);delete a.vehicleReaction;
   active.delete(a);last.set(a,time+(state.hit?1.35:1.1))
 }
 function reset(){
   for(const [a,s] of active)clear(a,s);
   brake=quiet=0
 }
 function peers(a){
   const arr=[];
   for(const list of [street.actors,others,traffic,rides])for(const q of list){
     if(q!==a&&Math.abs(q.x-a.x)<8&&Math.abs(q.z-a.z)<8&&layersTouch(a,q))arr.push(q);
   }
   return arr
 }
 // Solid-world validation is used both to choose and to execute a step.
 // Nobody clips through the sea railing, crosses a barrier, walks into a
 // closing lane, or steps from a kerb onto the road to escape a parked car.
 function safe(a,from,q,near,start){
   const foot=radius(a),to=walk.move(from,q,foot+.017);
   if(dist(q,to)>.012||Math.abs(to.y-from.y)>.208)return false;
   const s=ground(to);
   if(!outside(s)||(start.terrain!=='road'&&s.terrain==='road'))return false;
   q.y=to.y;q.radius=foot;
   for(const p of near){
    const pad=p.width?.156:.085;
    const d=contact(q,p).d;
    if(d<pad && (d<-.0001||d<contact(from,p).d-.00002))return false;
    // Account for local traffic moving towards the chosen refuge.
    if(p.dynamic&&p.motion>.5&&rangeSoon(q,p)<.16)return false;
   }
   return true
 }
 function rangeSoon(q,p){
   const l=Math.min(3,p.motion*.55),dx=q.x-p.x,dz=q.z-p.z,s=Math.sin(p.yaw),c=Math.cos(p.yaw);
   const t=Math.min(l,Math.max(0,-dx*s-dz*c));
   return contact(q,{x:p.x-s*t,z:p.z-c*t,y:p.y,yaw:p.yaw,width:p.width,length:p.length,kind:p.kind}).d
 }
 function aim(a,v,away,side,space,hit){
   const g=ground(a),near=peers(a),start=point(a);
   const lateral=norm(side.x,side.z);
   let best={x:a.x,z:a.z,y:a.y,len:0,score:0};
   const signals=hit?[[1,.26],[1,-.31],[1,.83],[1,-.9],[1,0]]:[[.18,1],[.43,1],[0,1],[.19,-1],[.45,-1]];
   for(const [f,t] of signals){
     const dir=norm(away.x*f+lateral.x*t,away.z*f+lateral.z*t);
     const requested=space/Math.max(.73,hit?(dir.x*away.x+dir.z*away.z):Math.abs(dir.x*lateral.x+dir.z*lateral.z));
     const n=Math.ceil(requested/.135);
     let end={...start,radius:radius(a)};
     for(let i=1;i<=n;i++){
       const d=requested*i/n,q={x:start.x+d*dir.x,z:start.z+d*dir.z,y:end.y};
       if(!safe(a,end,q,near,g))break;
       end=q;
     }
     const length=dist(start,end),sideGain=(end.x-a.x)*lateral.x+(end.z-a.z)*lateral.z;
     if(length<.075)continue;
     const gain=hit?contact(end,v).d-contact(a,v).d:sideGain;
     if(!hit&&gain<0&&Math.abs((a.x-v.x)*lateral.x+(a.z-v.z)*lateral.z)>.23)continue;
     const score=(hit?gain:Math.abs(gain))+.16*(ground(end).terrain!=='road')-.064*length-(t<0?.058:0);
     if(score>best.score)best={...end,len:length,score}
   }
   return best
 }
 function start(a,v,kind,dest,hand,impact=0){
   const prev=active.get(a),hit=kind==='fall'||kind==='stagger';
   const origin=point(a),yaw=prev?.yaw??a.root.rotation.y;
   const timing=kind==='look'?.54:kind==='yield'?Math.max(.56,Math.min(.948,dest.len/2.23+.157)):kind==='fall'?.59:.48;
   const r={age:0,kind,phase:hit?'brace':'notice',side:hand,lower:0};
   const s={a,v,r,hit,origin,stage:origin,dest,yaw,impact,hand,timing,rig:prev?.rig||captureRig(a.root),startYaw:yaw,
     end:kind==='fall'?2.88:kind==='stagger'?1.20:timing+.64,wait:hit?0:.115,stuck:false};
   a.vehicleReaction=r;active.set(a,s);
   return s
 }
 function approach(a,v){
   if(active.has(a)||!pedestrian(a)||(last.get(a)||0)>time||!layersTouch(a,v)||Math.abs(a.y-v.y)>.52)return;
   const speed=Math.abs(player.speed),forward=sign(player.speed),s=Math.sin(v.yaw),c=Math.cos(v.yaw);
   const fx=-s*forward,fz=-c*forward;
   const dx=a.x-v.x,dz=a.z-v.z;
   const ahead=dx*fx+dz*fz,aside=dx*c-dz*s;
   const gap=ahead-v.length*.5-radius(a),w=v.width*.5+radius(a);
   if(ahead<0||gap>Math.min(13.3,.73+speed*1.46)||Math.abs(aside)>w+1.04)return;
   const surface=ground(a);
   if(!outside(surface))return;
   const sep=contact(a,v);
   if(!Number.isFinite(sep.d)||sep.d<-.001)return;
   if(sep.x*fx+sep.z*fz<.025&&gap<-.11)return;
   const side= Math.abs(aside)>.049?sign(aside):((a.id?.length||0)%2?-1:1);
   const delta=w+.52-Math.abs(aside);
   const need=delta>.06&&gap<.62+speed*1.35;
   if(!need&&Math.abs(aside)<=w+.46&&gap>0)return;
   if(!need&&gap>.5+speed*.84)return;
   const target=need?aim(a,v,{x:fx,z:fz},{x:c*side,z:-s*side},Math.min(1.95,delta),false):{...point(a),len:0};
   const handed=(target.x-a.x)*c-(target.z-a.z)*s;
   start(a,v,target.len>.06?'yield':'look',Math.abs(handed)>.03?target:{...point(a),len:0},handed?sign(handed):side)
 }
 function update(a,s,dt){
   const {r,v,dest,origin,hit}=s;
   if(!a.root?.visible||a.gestureReaction||a.riding||dist(a,s.stage)>.29||!layersTouch(a,s.stage)){clear(a,s);return}
   r.age+=dt;const t=r.age;
   if(t>=s.end){clear(a,s);return}
   // Story programs may have taken a tentative step this tick; the reaction
   // owns the actual feet only for its short duration. No change to the task.
   Object.assign(a,s.stage);
   const k=smooth((t-s.wait)/s.timing);
   if(!s.stuck&&dest.len>.001&&t>s.wait){
     const next={x:origin.x+(dest.x-origin.x)*k,z:origin.z+(dest.z-origin.z)*k,y:a.y};
     if(dist(a,next)>.00001){
       if(safe(a,a,next,peers(a),ground(origin))){
         s.stage=point(next);Object.assign(a,s.stage)
       }else s.stuck=true
     }
   }
   const distMoved=dist(origin,s.stage);
   const desired=Math.atan2(a.x-v.x,a.z-v.z);
   // The gaze follows the approach, not a receding car in the next block.
   if(t<(hit?.49:.65)&&dist(a,v)<14){
     const aimYaw=desired+(hit?0:r.side*.16);
     const limit=dt*(hit?8.65:4.57);
     s.yaw+=Math.min(limit,Math.max(-limit,arc(s.yaw,aimYaw)))
   }
   const facing=arc(s.yaw,desired);
   a.yaw=s.yaw;a.velocityX=a.velocityZ=0;
   const root=a.root;
   root.position.set(a.x,a.y+(a.id?.startsWith('curb-')?.009:0),a.z);
   root.rotation.y=s.yaw;
   reactBody(s,t,k,distMoved,facing)
 }
 function tick(dt){
   time+=dt;quiet=Math.max(0,quiet-dt);brake=Math.max(0,brake-dt);
   const v=getRide();
   if(!v)brake=0;
   if(v&&moving()){
     for(const list of [street.actors,others])for(const a of list){
       if(Math.abs(a.x-v.x)<17&&Math.abs(a.z-v.z)<17)approach(a,v)
     }
   }
   for(const [a,s] of active)update(a,s,dt)
 }
 function onSweep(a,v,hit,impact){
   if(!v||!pedestrian(a)||!outside(ground(a)))return false;
   if(active.get(a)?.hit)return true;
   if((last.get(a)||0)>time&&impact<.52)return true;
   if(Math.abs(player.speed)<.23)return true;
   const away={x:-hit.x,z:-hit.z},hand=sign((a.x-v.x)*Math.cos(v.yaw)-(a.z-v.z)*Math.sin(v.yaw)||1);
   const target=aim(a,hit.pose,away,{x:-away.z*hand,z:away.x*hand},impact>=2.95?1.02:.53,true);
   const fall=impact>=2.95&&target.len>.73&&contact(target,hit.pose).d>.68;
   const s=start(a,v,fall?'fall':'stagger',target,hand,impact);
   brake=fall?2.51:.86;direction=sign(player.speed);
   if(quiet<=0){
     ui.cue?.(fall?'bump':'brush');ui.subtitle(fall?'已刹停 · 等行人站稳再走':'已刹停 · 让行人先过',1.85);
     quiet=1.95
   }
   return true
 }
 function shoulder(){
   // Keep the stopped pedestrian visible beyond the roof in chase view.
   // Human input and first person always win. The existing boom handles walls.
   if(!brake||direction<0||Math.abs(player.speed)>.21)return 0;
   for(const s of active.values())if(s.hit&&s.v===getRide()){
     const peak=s.r.kind==='fall'?1.125:.5;
     return s.hand*peak*smooth(s.r.age/.315)*smooth(brake/.43)
   }
   return 0
 }
 return {tick,reset,onSweep,shoulder,get braking(){return brake>0},
   hold(input){return brake>0&&(input.z||0)*direction>=0}}
}

