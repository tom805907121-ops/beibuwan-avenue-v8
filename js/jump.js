// Xiwan · fixed-clock jumping. The navigation y is the support layer, not
// the animated sole height: the bridge, vehicles, other people and savegame
// must never mistake a jump for walking on another floor.
import {clamp,range,azimuth} from './simulation.js';
import {overlaps,radius} from './contact.js';
const mix=(a,b,k)=>a+(b-a)*k;
const ease=v=>{v=clamp(v,0,1);return v*v*(3-2*v)};
const gravity=15.8,load=.083,recover=.17;
const marker=(l,t)=>l.top&&mix(l.top[0],l.top[1],t);
const round=(x,z)=>Math.hypot(x,z);
function closest(p,l){
 const [x,z]=l.a,dx=l.b[0]-x,dz=l.b[1]-z;
 const k=clamp(((p.x-x)*dx+(p.z-z)*dz)/(dx*dx+dz*dz||1),0,1);
 const x0=x+dx*k,z0=z+dz*k;
 return {x:x0,z:z0,d:round(p.x-x0,p.z-z0),top:marker(l,k)};
}
function atRail(p,walk,yaw){
 let hit;
 for(const l of walk.nearbyLines(p.x,p.z)){
   if(!l.top)continue;
   const q=closest(p,l);
   if(q.d>1.54||q.d<l.radius+.31||hit&&hit.d<=q.d)continue;
   const nx=(q.x-p.x)/q.d,nz=(q.z-p.z)/q.d;
   if(-nx*Math.sin(yaw)-nz*Math.cos(yaw)<.6)continue;
   // Only the dry reverse side of the tagged beach rail allows a mantle.
   const climb=l.kind==='seawall'&&walk.sample(p.x,p.z,p.y).terrain==='sand'&&nx>0;
   if(q.top-p.y>(climb?1.98:1.14)||q.top-p.y<.45)continue;
   hit={...q,nx,nz,kind:l.kind,climb}
 }
 return hit;
}
const safeStep=(s)=>!s.water&&['grass','walk','sand','ramp'].includes(s.terrain);
function plan(p,rail,walk,occupied){
 const {nx,nz,d,kind,top,climb}=rail;
 const len=1.15+.25*clamp(p.speed/4.65,0,1);
 const at=u=>({x:rail.x+u*nx,z:rail.z+u*nz});
 const end=at(len),ground=walk.sample(end.x,end.z);end.y=ground.y;
 const suitable=s=>safeStep(s)&&(kind!=='seawall'||(climb?s.zone==='promenade':s.terrain==='sand'));
 if(!suitable(ground)||ground.y-p.y>(climb?.97:.29)||p.y-ground.y>.97)return;
 // Inspect the whole bootprint, not just the centre of the landing.
 for(let i=0;i<8;i++){
   const x=end.x+.43*Math.cos(i*Math.PI/4),z=end.z+.43*Math.sin(i*Math.PI/4);
   const s=walk.sample(x,z);
   if(!suitable(s)||Math.abs(s.y-end.y)>.105)return;
 }
 const start={x:p.x,y:p.y,z:p.z},apex=top+.005;
 const prep=climb?.09+Math.max(0,d-.52)/3.75:0,launch=climb?Math.min(d,.52):d;
 const rise=climb?.62:Math.sqrt(2*(apex-p.y)/gravity),up=rise+prep;
 const down=Math.sqrt(2*(apex-end.y)/gravity),total=up+down;
 // Match velocity at the rail, with an abbreviated approach from a standing
 // start. The raised knee and trailing toe cross during the same high arc.
 const v=Math.max(4.22,launch/rise,len/down);
 function point(t){
   if(t<prep)return {...at(-mix(d,launch,ease(t/prep))),y:start.y};
   const a=t-up,span=a<0?rise:down,L=a<0?launch:len;
   const u=Math.sign(a)*L*(1-Math.pow(clamp(1-Math.abs(a)/span,0,1),v*span/L));
   const y=climb&&a<0?mix(start.y,apex,ease((t-prep)/rise)):apex-gravity*a*a*.5;
   return {...at(u),y};
 }
 const route=[];
 // Only the explicitly tagged, contiguous portion directly below the arc
 // can be crossed. All other props, posts, edges and adjacent rails are solid.
 const n=Math.ceil((d+len)/.051);
 for(let i=0;i<=n;i++){
   const u=mix(-d,len,i/n),q=at(u),s=walk.sample(q.x,q.z);
   q.y=s.y;
   if(!safeStep(s)||q.x<walk.shoreX(q.z)+.83||q.z< -624||q.z>813||q.x>529)return;
   // The life ring and the entrance plaque project above the ramp rail.
   for(const r of walk.ramps){
     const z=r.z-r.half;
     if(Math.abs(q.z-z+.67)<1.18&&Math.abs(q.x-walk.shoreX(z)-34)<.54)return;
   }
   for(const wall of walk.nearbyLines(q.x,q.z)){
     const c=closest(q,wall);
     if(c.d>=wall.radius+radius(p)+.017)continue;
     if(wall.kind!==kind||!wall.top||Math.abs(c.top-top)>.11||Math.abs(u)>.61)return;
     if(i===n)return
   }
   route.push(q);
 }
 const path={start,end,route,point,up,total,prep,rise,rail,climb,yaw:azimuth(start,end)};
 return occupied(path)?null:path;
}
function blocked(q,body){
 return Math.abs(q.x-body.x)<6&&Math.abs(q.z-body.z)<6&&overlaps(q,body,.11);
}
export function jumping({walk,player:p,street,sim,rides,traffic,swim,ui}){
 let a=null,next=1;
 // The posts are already authoritative for placement. Rim: 2.054 m minus half
 // the .139 m valance from shoreLife. Keep a running head below that edge.
 const parasols=(walk.segments||[]).filter(o=>o.kind==='sunshade')
    .map(({a:[x,z]})=>({x,z,rim:walk.sample(x,z).y+1.9845}));
 const occupied=path=>[...street.actors,...sim.others,...rides,...traffic].some(o=>
   Math.abs(path.end.x-o.x)<9&&Math.abs(path.end.z-o.z)<9&&path.route.some(q=>blocked(q,o)));
 function reset(){a=null}
 function start(input){
   if(a||p.mode!=='foot'||swim.state.wet||sim.stagger>0||street.modal||input.guided)return;
   const moving=round(input.x,input.z)>.06;
   const yaw=moving?input.yaw-Math.atan2(input.x,input.z):input.yaw;
   const rail=atRail(p,walk,yaw),path=rail&&plan(p,rail,walk,occupied);
   if(rail&&!path)ui.subtitle('落点不够空，换一段低栏试试',1.5);
   const base=walk.sample(p.x,p.z,p.y);
   if(base.water||Math.abs(base.y-p.y)>.05)return;
   const height=Math.min(.63+.12*clamp(p.speed/4.65,0,1),headroom(p));
   if(!path&&height<.09){ui.subtitle('头顶空间不够，往外走两步',1.25);return}
   const hold={x:p.x,y:p.y,z:p.z};
   a={path,hold,height,age:0,y:p.y,landed:null,side:next=-next};
   if(path)p.yaw=path.yaw;
 }
 function headroom(q){
   const s=walk.sample(q.x,q.z,q.y);
   // The footbridge samples its own level from y. Leave margin for the
   // covered superstructure, door lintels and low shop awnings.
   let h=s.zone==='footbridge'?.29:Infinity;
   if(s.terrain==='sand')for(const shade of parasols){
     const d=round(q.x-shade.x,q.z-shade.z);
     if(d>=3.52)continue;
     // A short hop under the canvas; ease the cap away outside the rim so
     // running towards it cannot snap a raised body back to the sand.
     h=Math.min(h,Math.max(.1,shade.rim-q.y-1.84)+.56*ease((d-2.67)/.85));
   }
   for(const [dx,dz] of [[0,0],[.25,0],[-.25,0],[0,.25],[0,-.25]])
     h=Math.min(h,walk.cameraRoof(q.x+dx,q.z+dz,q.y)-q.y-1.815);
   return h
 }
 function land(){
   a.landed=a.age;a.y=p.y;
   const s=walk.sample(p.x,p.z,p.y);
   if(!s.water)ui.cue?.(['sand','grass'].includes(s.terrain)?'land-soft':'land');
   if(a.path)ui.save();
 }
 function tick(dt,input){
   if(!a){sim.tick(dt,input);return}
   a.age+=dt;
   if(a.landed!==null){
     sim.tick(dt,input);a.y=p.y;
     if(a.age-a.landed>=recover||swim.state.wet)reset();
     return
   }
   const t=a.age-load;
   if(t<0){
     if(!a.path){sim.tick(dt,input);a.y=p.y;if(swim.valid(p.x,p.z)||sim.stagger>0)reset()}
     return;
   }
   if(!a.launched){
     if(a.path&&occupied(a.path)){reset();ui.subtitle('等落点空出来再跳',1.2);return}
     a.launched=true;ui.cue?.('push-off');
     a.vy=Math.sqrt(2*gravity*clamp(Math.min(a.height,headroom(p)),.05,.75));
     a.vx=-Math.sin(p.yaw)*p.speed;a.vz=-Math.cos(p.yaw)*p.speed;
   }
   if(a.path){
     // Non-player pedestrians reserve the lane via ui.occupied. A moving
     // obstruction appearing before the crest cancels the approach smoothly.
     const v=a.path;
     if(a.returnAt===undefined&&t<v.up&&occupied(v))a.returnAt=t;
     const local=a.returnAt===undefined?t:2*a.returnAt-t;
     const q=v.point(clamp(local,0,v.total));
     p.speed=range(q,p)/dt;p.x=q.x;p.z=q.z;p.y=walk.sample(q.x,q.z).y;
     a.y=q.y;
     if(local>=v.total||local<0){p.speed=0;land()}
     return;
   }
   // Preserve takeoff momentum, with a little steering rather than an
   // instant stop/reversal in mid-air. Ordinary jumps always go through
   // the usual full ground sweep, including cars, people and doors.
   const step=Math.min(t,dt),s=Math.sin(input.yaw),c=Math.cos(input.yaw);
   const pace=input.fast?4.65:1.9;
   const du=(input.x*c-input.z*s)*pace-a.vx,dv=(-input.x*s-input.z*c)*pace-a.vz;
   const k=Math.min(1,step*3.5/Math.max(.001,round(du,dv)));
   a.vx+=du*k;a.vz+=dv*k;
   const x=p.x,z=p.z;
   sim.tick(dt,{...input,airVelocity:{x:a.vx,z:a.vz}});
   a.vx=(p.x-x)/dt;a.vz=(p.z-z)/dt;
   a.y+=(a.vy-gravity*step*.5)*step;a.vy-=gravity*step;
   const cap=p.y+headroom(p);
   if(a.y>cap){a.y=cap;a.vy=Math.min(0,a.vy)}
   if(a.y<=p.y+.0001&&(a.vy<=0||a.y<p.y-.0001))land();
 }
 function sample(){
   if(!a)return {lift:0,compression:0,fold:0,push:0};
   const t=a.age-load,landing=a.landed!==null,landTime=a.age-a.landed;
   const take=1-ease((t+.041)/.065);
   const compression=landing?Math.sin(Math.PI*clamp(landTime/recover,0,1)):
     ease(a.age/.044)*take;
   const path=a.path;
   const crest=path?path.up:Math.sqrt(2*a.height/gravity);
   const local=a.returnAt===undefined?t:2*a.returnAt-t;
   const lift=Math.max(0,a.y-p.y);
   const climb=path?.climb,phase=climb?(local-path.prep)/path.rise:0;
   const push=!climb||landing?0:ease((phase+.09)/.34)*(1-ease((phase-.50)/.15));
   const fold=landing?0:ease(climb?(phase-.49)/.34:local/(crest*.77))*ease(lift/(path?.57:.36));
   return {lift,compression,fold,push}
 }
 function pose(avatar,q){
   const tuck=q.fold,crouch=q.compression,push=q.push;
   if(!a)return;
   const {pelvis,chest,neck,limbs}=avatar.userData.courtRig;
   const vault=!!a.path,lead=a.side;
   // Stop the running cycle from kicking a shoe through the wall as the
   // hands take the weight. Bring the knees up after the hips clear it.
   const rest=vault?ease(a.age/.06)*(a.landed===null?1:1-ease((a.age-a.landed)/recover)):0;
   if(tuck+crouch+push+rest<.0001)return;
   const blend=clamp(tuck+crouch,0,1);
   pelvis.position.y+=.017*crouch;
   const lean=.26*crouch+(vault?.38:.16)*tuck;
   pelvis.position.y=mix(pelvis.position.y,.94,Math.max(rest,blend))-.094*crouch;
   chest.rotation.x-=lean+.29*push;neck.rotation.x+=(lean+.29*push)*.68;
   chest.rotation.y=mix(chest.rotation.y,-lead*.21,tuck);
   pelvis.rotation.y=mix(pelvis.rotation.y,lead*.11,tuck);
   for(const {side,leg,sleeve,thigh,calf,foot,arm,forearm} of limbs){
     if(rest){
       thigh.rotation.x=mix(thigh.rotation.x,.11,rest);
       calf.rotation.x=mix(calf.rotation.x,-.22,rest);
       foot.rotation.x=mix(foot.rotation.x,.11,rest);
     }
     const front=side===lead;
     const thighUp=front?(vault?1.16:.99):(vault?.87:.17);
     const bend=front?(vault?-2.14:-1.43):(vault?-1.89:-1.03);
     thigh.rotation.x=mix(mix(thigh.rotation.x,.49,crouch),thighUp,tuck);
     thigh.rotation.z=side*(vault?.13:.06)*tuck;
     calf.rotation.x=mix(mix(calf.rotation.x,-.974,crouch),bend,tuck);
     foot.rotation.x=mix(mix(foot.rotation.x,.484,crouch),-thighUp-bend-(front?.12:.48),tuck);
     arm.rotation.x=mix(mix(arm.rotation.x,-.63,crouch),front?-.61:.95,tuck);
     arm.rotation.z=mix(arm.rotation.z,side*(vault?.68:.46),blend);
     forearm.rotation.x=mix(forearm.rotation.x,front?.52:1.02,blend);
     if(push>0){
       // Two-link reach in the character's sagittal plane; the wrist targets
       // the *same rail* during the pull-up, not a canned world-space swing.
       const rail=a.path.rail,pitch=chest.rotation.x;
       const dy=rail.top+.048-q.y-pelvis.position.y-.426*Math.cos(pitch);
       const dz=-range(q,rail)-.426*Math.sin(pitch);
       const u=.308,v=.318;
       const elbow=Math.acos(clamp((dy*dy+dz*dz-u*u-v*v)/(2*u*v),-.98,.998));
       const shoulder=Math.atan2(-dz,-dy)-Math.atan2(v*Math.sin(elbow),u+v*Math.cos(elbow))-pitch;
       arm.rotation.x=mix(arm.rotation.x,shoulder,push);
       arm.rotation.z=mix(arm.rotation.z,side*.045,push);
       forearm.rotation.x=mix(forearm.rotation.x,elbow,push);
       forearm.rotation.z*=1-push;
     }
     leg.bend();sleeve.bend();
   }
 }
 return {start,reset,tick,sample,pose,
   get active(){return !!a},get airborne(){return !!a?.launched&&a.landed===null},
   get vault(){return !!a?.path},get hold(){return a&&a.landed===null?a.hold:null},
   reserved:q=>!!a?.path&&a.landed===null&&a.path.route.some(r=>blocked(r,q)),
   preview(yaw){
     if(a||p.mode!=='foot'||swim.state.wet)return;
     const rail=atRail(p,walk,yaw);
     if(rail&&plan(p,rail,walk,occupied))return rail;
   }};

}

