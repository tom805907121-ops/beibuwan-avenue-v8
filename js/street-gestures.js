// West Bay | an additive stage-gesture layer on existing, fictional game rigs.
// No physical root impulses. Keep wardrobe, controller, walk cycles and story separate.
import {azimuth,range,clamp,offset} from './simulation.js';
import {contact} from './contact.js';

const mix=(a,b,x)=>a+(b-a)*x;
const smooth=x=>(x=clamp(x,0,1),x*x*(3-2*x));
const rise=(a,b,x)=>smooth((x-a)/(b-a));
const arc=t=>Math.atan2(Math.sin(t),Math.cos(t));
const PI=Math.PI;
// Each row is a visual key, not a simulation impulse: phase, chest yaw/lean/bank,
// arm pitch/width, sleeve curve, wrist roll, centre dip and shoulder offset.
const clips=[
 {name:'flash',length:.612,peak:.254,
  frames:[[0,0,0,0,.18,.13,.52,0,0,.00],
     [.125,-.41,-.085,-.095,.26,.55,1.73,-.09,.12,-.035],
     [.254,.549,-.135,.057,1.418,.221,.137,.18,.09,.053],
     [.321,.646,-.113,.071,1.476,.232,.169,.18,.071,.055],
     [.48,.03,-.018,.015,.55,.296,1.38,.031,.047,.004],
     [.612,0,0,0,.22,.18,.86,0,0,.00]]},
 {name:'sail',length:.735,peak:.333,
  frames:[[0,0,0,0,.16,.12,.44,0,0,0],
     [.147,-.50,-.046,-.108,.05,.89,1.47,-.18,.146,-.055],
     [.231,-.18,-.107,-.035,.931,1.16,1.19,-.159,.145,-.017],
     [.333,.622,-.122,.143,1.434,.445,.562,.177,.103,.04],
     [.408,1.02,-.061,.185,1.438,.27,.69,.203,.086,.05],
     [.552,.377,-.005,.043,.793,.364,1.03,.126,.057,.012],
     [.735,0,0,0,.23,.15,.68,0,0,0]]},
 {name:'swell',length:.748,peak:.311,
  frames:[[0,0,0,0,.12,.16,.414,0,0,0],
     [.137,-.28,-.219,.186,-.33,.42,1.56,-.26,.25,-.039],
     [.225,.02,-.239,.15,.46,.43,1.33,-.11,.196,-.007],
     [.311,.48,-.099,-.074,1.282,.199,.941,.035,.021,.047],
     [.409,.54,.006,-.123,1.514,.15,1.085,.123,.01,.032],
     [.576,.12,-.017,-.048,.842,.25,1.24,.075,.074,.011],
     [.748,0,0,0,.15,.13,.73,0,0,0]]}
];
export const clip=i=>clips[i%clips.length];
function spline(rows,t){
 let j=0;
 while(j<rows.length-2&&t>rows[j+1][0])j++;
 const a=rows[j],b=rows[j+1],c=j?rows[j-1]:a,d=rows[j+2]||b;
 const len=b[0]-a[0],u=clamp((t-a[0])/len,0,1);
 return a.map((q,i)=>{
  const m=len*(b[i]-c[i])/(b[0]-c[0]),n=len*(d[i]-a[i])/(d[0]-a[0]);
  return mix(q,b[i],smooth(u))+u*(1-u)*(m*(1-u)-n*u)
 })
}
export function stage(avatar,m){
 const rig=avatar.userData.courtRig;if(!rig)return;
 const {pelvis,chest,neck,limbs}=rig;
 const c=m.clip,t=m.age,s=m.side,k=rise(0,.117,t)*(1-rise(c.length-.188,c.length,t));
 const [,yaw,lean,bank,pitch,span,curve,roll,dip,shift]=spline(c.frames,t);
 const bend=k*dip;
 pelvis.position.y-=.848*(Math.cos(.099)-Math.cos(.099+bend));
 chest.rotation.y+=s*yaw*k;chest.rotation.x+=lean*k;chest.rotation.z+=s*bank*k;
 neck.rotation.y-=s*yaw*k*.77;neck.rotation.x-=lean*k*.64;neck.rotation.z-=s*bank*k*.76;
 for(const {side,arm,forearm,sleeve,hand,grip,leg,thigh,calf,foot} of limbs){
  const active=side===s;
  thigh.rotation.x+=bend;calf.rotation.x-=2*bend;foot.rotation.x+=bend;leg.bend();
  arm.rotation.x=mix(arm.rotation.x,active?pitch:.49+.16*shift,k);
  arm.rotation.y=mix(arm.rotation.y,active?s*(roll*.61):side*-.12,k);
  arm.rotation.z=mix(arm.rotation.z,side*(active?span:.248),k);
  forearm.rotation.x=mix(forearm.rotation.x,active?curve:1.869,k);
  forearm.rotation.z=mix(forearm.rotation.z,-side*(active?.10:.321),k);
  if(k>.32){
   hand.visible=false;grip.visible=true;grip.position.set(0,-.305,-.027);
   grip.rotation.set(-.23,side*(active?roll:.29),-side*(active?.99+roll:.78),'ZXY')
  }
  sleeve.bend()
 }
}
export function fpPose(hand,side,m,camera){
 const t=m.age,k=rise(0,.14,t)*(1-rise(m.clip.length-.192,m.clip.length,t));
 const a=side===m.side,v=m.index;
 const f=a?rise(m.clip.peak-.164,m.clip.peak,t)*(1-rise(m.clip.peak+.043,m.clip.length-.08,t)):0;
 const sweep=a&&v===1?k-f:0,drop=a&&v===2?k-f:0;
 hand.position.copy(camera.position);hand.quaternion.copy(camera.quaternion);
 hand.translateX(side*(.194-(v===1?.149:.097)*f+.095*sweep));
 hand.translateY(-.412+.233*k+(v===2?.126:.091)*f-.119*drop);
 hand.translateZ(-.362-(v===2?.194:.272)*f);hand.rotateZ(-side*(.172+.42*sweep+.093*drop));
 hand.rotateX(v===2&&a?.36*f:0)
}
// A walker is reposed by its own animator every fixed tick. Nothing is added
// in render(), so extra camera frames cannot accumulate turn / material drift.
function brace(w,a,player,r,seat=false,assist=false){
 const body=w.children[0],torso=body?.children[0],head=torso?.children[0];
 if(!body||!head||!body.children[2]?.skeleton||!body.children[4]?.skeleton)return;
 const t=r.age,s=r.side,dodge=r.kind===1,dip=r.kind===2;
 const k=rise(0,.156,t)*(1-rise(.39,r.until,t));
 const jerk=rise(.039,.178,t)*(1-rise(.199,.497,t));
 const sway=Math.sin(PI*clamp((t-.125)/.46,0,1));
 const turn=arc(azimuth(a,player)-a.yaw);
 // The wheelchair remains on its route and the shopper keeps her basket.
 if(!seat&&!assist){
  w.rotation.y+=clamp(turn,-1.94,1.94)*k;
  const lean=(dodge?.091:.043)*k,back=(dip?.082:.032)*jerk;
  body.position.x+=s*lean;body.position.z+=back;
  body.position.y-=(dip?.065:dodge?.045:.029)*jerk;
 }
 const scale=seat||assist?.56:1;
 torso.rotation.y+=s*(dodge?.517:.194)*k*scale;
 torso.rotation.x+=(dip?.313:.173)*jerk*scale;
 torso.rotation.z+=s*(dodge?-.293:.129)*k*scale;
 head.rotation.y+=clamp(turn*.38,-.45,.45)*k-s*.184*jerk;
 head.rotation.x-=.221*k+.052*jerk;head.rotation.z+=s*.079*sway;
 if(head.morphTargetInfluences?.length>1)head.morphTargetInfluences[1]=Math.max(head.morphTargetInfluences[1],.91*rise(.017,.082,t)*(1-rise(.186,.339,t)));
 for(const sign of [-1,1]){
  const raised=!dodge||sign===s;
  const i=sign<0?2:4,arm=body.children[i],end=arm.skeleton.bones[2];
  if((a.id==='curb-feet-0'||assist)&&sign<0)continue;
  const z=seat?.73:1;
  arm.rotation.x=mix(arm.rotation.x,(raised?.97:.396)+.077*sway,k*z);
  arm.rotation.y=mix(arm.rotation.y,sign*.221,k);
  arm.rotation.z=mix(arm.rotation.z,sign*(raised?.287:.76),k);
  end.rotation.x=mix(end.rotation.x,raised?1.863:.941,k*z);
  end.rotation.z=mix(end.rotation.z,-sign*(raised?.43:.271),k);
  arm.skeleton.bones[1].quaternion.identity().slerp(end.quaternion,.5);
  if(!seat&&!assist){
   const leg=body.children[i-1],joint=leg.skeleton?.bones[2],foot=joint?.children[0];
   if(!joint||!foot)continue;
   const h=rise(.025,.17,t)*(1-rise(.27,.6,t));
   const swing=(sign===s?.105:-.038)*(dodge?1.4:1)*h;
   const crouch=(dip?.286:dodge?.215:.144)*jerk,roll=s*(dodge?.091:.048)*k;
   leg.rotation.x+=crouch+swing;leg.rotation.z=roll;
   joint.rotation.x-=2*crouch;leg.skeleton.bones[1].quaternion.identity().slerp(joint.quaternion,.5);
   foot.rotation.x+=crouch-swing;foot.rotation.z=-roll;
  }
 }
}
function resetTilt(a){
 // These are the only two channels an ordinary pedestrian's walk cycle
 // does not write each frame. They must never survive a camera / state cut.
 if(a.width)return;
 const body=a.root?.children?.[0];
 for(const i of [1,3]){
  const leg=body?.children?.[i];
  if(!leg?.skeleton)continue;
  leg.rotation.z=0;const foot=leg.skeleton.bones[2]?.children?.[0];if(foot)foot.rotation.z=0
 }
}
export function reactions({street,swap,player,rides,traffic,sim}){
 const live=new Set();
 function clear(a){
   if(!a.vehicleReaction)resetTilt(a);
   live.delete(a);delete a.gestureReaction
 }
 function cancel(){for(const a of live)clear(a)}
 function find(padded){
  let nearest=null,score=Infinity;
  for(const a of [...street.actors,...swap.departed]){
   if(a.riding||a.time<1.55||a.id==='alice'||a.vehicleReaction||!a.root?.visible||
       (!a.root.userData.pose&&a.id!=='curb-roll-0')||Math.abs(player.y-a.y)>.52)continue;
   const chair=a.id==='curb-roll-0';
   if(!padded&&(a.rest>0||chair||a.id?.startsWith?.('curb-')))continue;
   const p=chair?offset(a,0,.41):a;
   const d=range(player,p),cos=Math.cos(azimuth(player,p)-player.yaw);
   if(d>(padded?(chair?1.91:1.67):1.12)||cos<(padded?.56:.72))continue;
   const s=d+.46*(1-cos);
   if(s>=score||!sim.clearLine(player,p,.11))continue;
   const mid={x:mix(player.x,p.x,.55),z:mix(player.z,p.z,.55),y:player.y,radius:.122};
   if([...rides,...traffic].some(v=>range(v,player)<4.9&&contact(mid,v).d<0))continue;
   nearest=a;score=s
  }
  return nearest
 }
 function cue(a,m){
  if(!a||a.vehicleReaction)return;
  live.add(a);
  a.gestureReaction={age:0,kind:m.index,side:-m.side,until:[.757,.811,.74][m.index]}
 }
 function tick(dt){
  if(street.modal||player.mode!=='foot'){cancel();return}
  for(const a of live){
   const r=a.gestureReaction;
   if(!r||!a.root.visible||a.riding||a.vehicleReaction||(r.age+=dt)>=r.until){clear(a);continue}
   if(a.id==='curb-roll-0'){
     const people=a.root.children.filter(o=>o.userData.pose);
     if(people.length===2){brace(people[0],a,player,r,true);brace(people[1],a,player,r,false,true)}
   }else brace(a.root,a,player,r)
  }
 }
 return {find,cue,cancel,tick}
}

