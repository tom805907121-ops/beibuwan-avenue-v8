// Poses are additive to each character's own gesture and idle animation.
// Feet solve against the street plane. Local -Z is forwards; angles radians.
const clamp=(t,a,b)=>Math.max(a,Math.min(b,t)),mix=(a,b,k)=>a+(b-a)*k;
const ss=t=>(t=clamp(t,0,1),t*t*(3-2*t));
const ramp=(a,b,t)=>ss((t-a)/(b-a));
const pulse=(t,a,b,c,d)=>ramp(a,b,t)*(1-ramp(c,d,t));
export function captureRig(root){
 const body=root.children[0],chest=body.children[0],head=chest.children[0];
 const limbs=[-1,1].map((s,i)=>{
  const leg=body.children[1+i*2],arm=body.children[2+i*2];
  const knee=leg.skeleton.bones[2],elbow=arm.skeleton.bones[2],shoe=knee.children[0];
  return {s,leg,arm,knee,elbow,shoe,base:arm.position.clone(),lOrder:leg.rotation.order,
    aOrder:arm.rotation.order,sOrder:shoe.rotation.order}
 });
 return {root,body,chest,head,limbs}
}
export function freePose(rig){
 for(const l of rig.limbs){
  l.arm.position.copy(l.base);l.leg.rotation.set(l.leg.rotation.x,0,0,l.lOrder);
  l.shoe.rotation.set(l.shoe.rotation.x,l.shoe.rotation.y,0,l.sOrder);
  l.arm.rotation.order=l.aOrder
 }
}
function joint(m,x,z,flex,b){
 const [,mid,end]=m.skeleton.bones;
 m.rotation.x=mix(m.rotation.x,x,b);m.rotation.z=z*b;
 m.rotation.order='ZXY';
 end.rotation.set(mix(end.rotation.x,flex,b),0,end.rotation.z*(1-b));
 mid.quaternion.identity().slerp(end.quaternion,.5)
}
function plant(l,hip,x,z,lift,b){
 const h=Math.max(.04,hip-.076-lift),drop=Math.hypot(h,x),L=.42,R=.395;
 const d=clamp(Math.hypot(z,drop),.126,L+R-.001);
 const knee=-Math.acos(clamp((d*d-L*L-R*R)/(2*L*R),-1,1));
 const hipAngle=Math.atan2(-z,drop)+Math.acos(clamp((d*d+L*L-R*R)/(2*d*L),-1,1));
 const roll=Math.atan2(x,h);
 joint(l.leg,hipAngle,roll,knee,b);
 l.shoe.rotation.set(mix(l.shoe.rotation.x,-hipAngle-knee,b),l.shoe.rotation.y*(1-b),-roll*b,'XZY')
}
function support(l,b){
 // Roll a palm down to the pavement, hold it, push back up onto two feet.
 const sign=l.s,reach=Math.hypot(l.arm.position.y+b,.21);
 const upper=.278,lower=.35,d=clamp(reach-.012,.19,upper+lower-.003);
 const elbow=Math.acos(clamp((d*d-upper*upper-lower*lower)/(2*upper*lower),-1,1));
 const shoulder=-Math.acos(clamp((d*d+upper*upper-lower*lower)/(2*d*upper),-1,1));
 return [shoulder,sign*Math.atan2(.21,l.arm.position.y+b),elbow]
}
export function reactBody(o,t,k,distance,facing){
 const {r,hit,hand,end,timing,wait,rig,dest,origin,stage}=o;
 const {root,body,chest,head,limbs}=rig;
 const fall=r.kind==='fall',evade=r.kind==='yield',watch=r.kind==='look';
 const b=ramp(0,hit?.11:.16,t)*(1-ramp(end-.31,end,t));
 const seated=fall?pulse(t,.135,.625,1.24,2.31):0;
 const descent=fall?pulse(t,.071,.24,.41,.61):0;
 const push=fall?pulse(t,1.1,1.54,1.81,2.34):0;
 const catchPalm=fall?pulse(t,.285,.581,1.27,1.71):0;
 const brace=hit?pulse(t,0,.16,.30,.84):0;
 const trip=!fall&&hit?pulse(t,.025,.245,.39,.82):0;
 const alert=watch?.32:pulse(t,.043,.21,timing+.054,timing+.43);
 const moving=o.stuck?0:Math.sin(Math.PI*k);
 const side=hand;
 const stride=Math.ceil(Math.max(.1,dest.len)/.251)*.5;
 const cycle=2*Math.ceil(stride),beat=k*cycle;
 
 const yaw=o.yaw,c=Math.cos(yaw),s=Math.sin(yaw);
 const dx=dest.x-origin.x,dz=dest.z-origin.z;
 const dirX=(dx*c-dz*s)/root.scale.x,dirZ=(dx*s+dz*c)/root.scale.x;
 const planted=evade?Math.sin(beat*Math.PI)*moving:0;
 const sway=evade?.034*planted:.018*brace*side;
 r.lower=seated;
 r.phase=fall?(t<.16?'brace':t<.605?'lower':t<1.25?'seated':t<2.34?'rise':'balance'):
   hit?(t<.47?'stagger':'balance'):(t<wait?'notice':k<1&&evade?'step':t<end-.3?'look':'balance');
 const hip=mix(.877-.103*moving-.125*trip-.05*brace-.115*push,.169-.012*ramp(.711,1.21,t),seated);
 const weight=.074*side*catchPalm+sway;
 body.position.x=mix(body.position.x,weight,b);body.position.y=mix(body.position.y,hip,b);
 const tilt=-.062-.153*moving+.21*brace+.26*seated-.78*push;
 chest.rotation.x=mix(chest.rotation.x,tilt,b);
 chest.rotation.y=mix(chest.rotation.y,.11*side*alert-.16*side*seated+.13*planted,b);
 chest.rotation.z=mix(chest.rotation.z,-side*(.166*brace+.28*catchPalm+.075*seated+.137*trip)+.077*planted,b);
 head.rotation.y=mix(head.rotation.y,clamp(facing,-.73,.73)*(.88-.37*seated),b);
 head.rotation.x=mix(head.rotation.x,-.081*alert-.22*brace-.17*seated+.14*push,b);
 head.rotation.z=mix(head.rotation.z,-chest.rotation.z*.44,b);
 if(head.morphTargetInfluences&&hit)head.morphTargetInfluences[1]=Math.max(head.morphTargetInfluences[1]||0,pulse(t,.012,.095,.135,.225));
 for(const l of limbs){
   const lead=l.s===(dirX<0?-1:1),supporting=l.s===side;
   const shift=lead?0:1;
   const phase=(beat-shift)/2,index=Math.floor(phase),land=ss((phase-index)*2);
   const foot=clamp((2*index+shift+2*land)/cycle,0,1);
   const relative=o.stuck?0:clamp(foot-k,-.224,.224);
   const lift=(phase>=0&&beat<cycle&&phase-index<.5?Math.sin(2*Math.PI*(phase-index)):0)*.112*(1-seated);
   const lateral=clamp(dirX*relative,-.225,.225)-weight*.71+l.s*(.036*alert+.047*seated);
   const forward=mix(clamp(dirZ*relative,-.21,.21)+l.s*.064*trip,supporting?-.59:-.39,seated);
   plant(l,hip,lateral,forward,Math.max(0,lift),b);
   const guard=alert*.69+brace*.25;
   const roll=l.s*(.125+.24*guard+.24*brace+.084*seated);
   const elbow=.41+guard*.94+brace*.19+seated*.35+push*.33;
   const arm=mix(-.088+guard*(lead?.58:.4)+brace*.14-l.s*.17*planted,.39,seated);
   l.arm.position.copy(l.base).lerp(l.base.clone().applyEuler(chest.rotation),b);
   const h=supporting?catchPalm:0;
   const [x,z,knee]=h?support(l,hip):[0,0,0];
   joint(l.arm,mix(arm,x,h),mix(roll,z,h),mix(elbow,knee,h),b)
 }
}

