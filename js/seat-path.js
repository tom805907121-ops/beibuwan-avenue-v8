// Continuous door / character solve in the physical driver cell; all distances are metres.
// One seat owns one body. Commit the logical mode only after the latch. We never swap
// a hidden character for a separate driver or slide across from the passenger door.
import * as T from 'three';
import {offset,azimuth,clamp,range} from './simulation.js';
import {contact} from './contact.js';
import {arc} from './director.js';
import {hinge,leafAngle,knob,pull} from './harbor-sedan.js';
const {sin,cos,hypot,min,max,sqrt,abs,PI}=Math, V=(...a)=>new T.Vector3(...a),Q=()=>new T.Quaternion();
const Y=V(0,1,0),mix=(a,b,t)=>a+(b-a)*t;
function sm(a,b,t){const k=clamp((t-a)/(b-a),0,1);return k*k*(3-2*k)}
function key(rows,x){
 let j=0;while(j<rows.length-2&&x>rows[j+1][0])j++;
 const [a,b,c,d]=[rows[max(0,j-1)],rows[j],rows[j+1],rows[min(rows.length-1,j+2)]],w=c[0]-b[0],u=clamp((x-b[0])/w,0,1);
 return b.slice(1).map((v,i)=>{
   i++;const via=(a,b,c)=>a*b>0?clamp(c,-2*min(abs(a),abs(b)),2*min(abs(a),abs(b))):0;
   const dx=(c[i]-v)/w,lo=via((v-a[i])/(b[0]-a[0]||1),dx,(c[i]-a[i])/(c[0]-a[0]));
   const hi=via(dx,(d[i]-c[i])/(d[0]-c[0]||1),(d[i]-v)/(d[0]-b[0]));
   return mix(v,c[i],u*u*(3-2*u))+u*(1-u)*w*(lo*(1-u)-hi*u)
 })
}
const local=(v,p)=>{const x=p.x-v.x,z=p.z-v.z;return [x*cos(v.yaw)-z*sin(v.yaw),x*sin(v.yaw)+z*cos(v.yaw)]};
const at=(v,x,z)=>({...offset(v,x,z),y:v.y});
const openAt=q=>sm(.107,.302,q)*(1-sm(.756,.933,q));
const hinged=(p,a)=>V(...p).sub(V(...hinge)).applyAxisAngle(Y,-leafAngle*a).add(V(...hinge));
const where=[-1.362,.542],gate=[-1.44,.171];
export function spotFree(v,walk,pool){
 // The real door arc, the planted outside foot and shoulder clearance. A wall, deep water
 // or a second vehicle on this side prevents starting, not a mid-motion collision.
 function okay(x,z,r){
   const p=at(v,x,z),s=walk.sample(p.x,p.z,p.y),m=walk.move(p,p,r);
   if(s.water||!['road','walk','grass'].includes(s.terrain)||abs(s.y-p.y)>.135||range(m,p)>.025)return false;
   return !pool.some(o=>o!==v&&range(p,o)<4.3&&contact({...p,radius:r},o).d<.008)
 }
 if(!okay(...where,.33)||!okay(...gate,.302))return false;
 for(let j=1;j<=9;j++)for(const z of [-.404,.014,.349]){
   const p=hinged([-.921,0,z],j/9);
   if(!okay(p.x,p.z,.082))return false
 }
 return true
}
export function sedanTry(v,walk,pool){
 if(!spotFree(v,walk,pool))return;
 for(const [x,z] of [[-1.628,1.68],[-1.77,1.239],[-1.731,.782],[-1.45,.63]]){
   const p=at(v,x,z),s=walk.sample(p.x,p.z,v.y);
   if(!s.water&&range(walk.move(p,p,.329),p)<.01&&!pool.some(o=>o!==v&&contact(p,o).d<.02))return {...p,y:s.y,yaw:azimuth(p,at(v,...where))}
 }
}
// Exact positions of both ankles. Identical adjacent controls keep planted feet fixed,
// even while the other foot travels through the door and the pelvis turns. Reversed
// on exit: left heel reaches the asphalt, then hip and shoulder rise.
const hips=[
 [0,-1.362,.939,.542,-.88,-.023,0],
 [.102,-1.295,.856,.506,-.997,-.5,-.152],
 [.186,-1.412,.833,.569,-.502,-.337,.014],
 [.3,-1.419,.856,.298,.058,-.354,.079],
 [.379,-1.265,.814,.17,.216,-.491,.069],
 [.466,-1.046,.702,.096,.48,-.668,.02],
 [.544,-.823,.594,.053,.566,-.757,-.052],
 [.606,-.608,.555,.045,.396,-.643,.025],
 [.667,-.506,.55,.049,.153,-.432,.109],
 [.731,-.455,.554,.055,.061,-.267,.259],
 [.793,-.43,.552,.062,.014,-.163,.194],
 [.921,-.403,.554,.066,0,-.043,.022],
 [1,-.403,.554,.066,0,.02,0]
];
const ankleL=[
 [0,-1.427,.089,.478,-.88],[.167,-1.427,.089,.478,-.88],
 [.246,-1.563,.165,.28,-.32],[.312,-1.466,.09,.1,.011],
 [.362,-1.394,.12,.013,.09],[.414,-1.345,.09,-.022,.141],
 [.574,-1.345,.09,-.022,.141],[.611,-1.216,.218,-.054,.174],
 [.661,-.952,.495,-.155,.296],[.703,-.732,.455,-.287,.161],
 [.789,-.552,.316,-.438,.044],[1,-.552,.316,-.438,.044]
];
const ankleR=[
 [0,-1.297,.089,.606,-.88],[.223,-1.297,.089,.606,-.88],
 [.275,-1.243,.184,.318,-.58],[.31,-1.207,.09,.171,-.414],
 [.333,-1.207,.09,.171,-.414],[.403,-.952,.504,-.151,-.097],
 [.46,-.671,.437,-.283,.071],[.548,-.44,.317,-.435,.136],
 [.695,-.312,.318,-.466,-.021],[1,-.312,.318,-.466,-.021]
];
const palmL=[
 [0,-1.504,.764,.365],[.089,-.945,.765,.209],[.16,-1.255,.785,.159],
 [.272,-1.807,.764,-.138],[.331,-1.764,.841,-.262],[.414,-1.506,.735,-.345],
 [.541,-1.276,.729,-.428],[.724,-1.146,.692,-.432],[.848,-.874,.69,-.334],
 [.911,-.762,.693,-.308],[.956,-.634,.813,-.281],[1,-.548,.898,-.374]
];
const palmR=[
 [0,-1.21,.76,.732],[.118,-1.175,.771,.583],[.207,-1.18,.76,.483],
 [.296,-1.078,.904,.095],[.38,-.933,.85,-.236],[.48,-.683,.988,-.352],
 [.554,-.451,.978,-.407],[.733,-.274,.925,-.378],[1,-.256,.898,-.374]
];
function journey(v,person,walk,pool){
 const end=at(v,...where);
 const [x,z]=local(v,person);
 const via=f=>[at(v,1.47,f*2.72),at(v,-1.463,f*2.72)];
 const candidates=[[end],...[z>=0?1:-1,z>=0?-1:1].flatMap(f=>[[via(f)[1],end],[...via(f),end]])];
 const routes=[];
 for(const route of candidates){
   const chain=[person];let path=0,valid=true;
   for(const q of route){
    const p=chain.at(-1),n=Math.ceil(range(p,q)/.1);
    for(let j=1;j<=n;j++){
     const r={x:mix(p.x,q.x,j/n),z:mix(p.z,q.z,j/n),y:v.y};
     if(range(walk.move(r,r,.317),r)>.018||walk.sample(r.x,r.z).water||contact({...r,radius:.312},v).d<-.012||
       pool.some(o=>o!==v&&range(r,o)<4&&contact({...r,radius:.304},o).d<-.012)){valid=false;break}
    }
    if(!valid)break;
    path+=range(q,p);chain.push({...q,y:walk.sample(q.x,q.z,v.y).y,yaw:azimuth(p,q),path})
   }
   if(valid)routes.push({chain,path})
 }
 return routes.sort((a,b)=>a.path-b.path)[0]
}
export function sedanAction(v,person,walk,pool,time,oldYaw,ui,camera){
 const enter=person.mode==='foot';
 if(abs(person.speed)>(enter?1:.28)){ui.subtitle(enter?'松开方向，停稳再上车':'先刹停，再下车。');return}
 if(!spotFree(v,walk,pool)){ui.subtitle('左边开门空间不够，等车经过或换个位置。');return}
 const path=enter?journey(v,person,walk,pool):{path:0,chain:[]};
 if(!path){ui.subtitle('到海湾轿跑左门旁再上车，前面有障碍。');return}
 const dest=at(v,...where),heading=v.yaw-.88;
 const to=enter?{mode:'car',vehicleId:v.id,x:v.x,z:v.z,y:v.y,yaw:v.yaw,speed:0}:
   {...dest,mode:'foot',vehicleId:null,y:walk.sample(dest.x,dest.z,v.y).y,yaw:heading,speed:0};
 const approach=enter?max(.284,path.path/1.777+.179):.236;
 const saved=range(camera.position,v)<13?{p:camera.position.clone(),q:camera.quaternion.clone(),f:camera.fov}:null;
 const g=walk.sample(dest.x,dest.z,v.y).y-v.y-.005;
 const reserve=[[-1.512,-.432],[-1.683,-.058],[-1.396,.468]].map(([x,z])=>({...at(v,x,z),radius:.37}));
 return {sedan:true,v,enter,side:-1,k:0,walkBlend:0,start:time,phase:'approach',pivot:{...person},actor:{...person},
   from:{...person},to,approach,duration:approach+(enter?3.54:3.67),oldYaw,reserve,walk,path,saved,g,
   leaf:v.root.getObjectByName('左前车门'),p:enter?0:1,s:0,meters:0,age:0,latch:false,shut:false}
}
export function playSedan(t,time,sound){
 const {v,path,enter,approach}=t,age=time-t.start;
 const a=clamp((age-approach)/(t.duration-approach),0,1);
 const p=enter?a:1-a;
 t.p=p;t.age=age;t.k=enter?sm(.362,.724,p):1-sm(.362,.724,p);
 const door=openAt(p);t.leaf.rotation.y=-door*leafAngle;
 if(!t.latch&&door>.017){sound.play('latch');t.latch=true}
 if(t.latch&&!t.shut&&a>.665&&door<.082){sound.play('shut');t.shut=true}
 t.phase=p<.105?'handle':p<.303?'open':p<.48?'lead-foot':p<.61?'weight':p<.771?'other-foot':p<.936?'close':'seat';
 if(enter&&age<approach){
   t.phase='approach';t.meters=path.path*clamp(age/(approach-.11),0,1);
   const i=max(1,path.chain.findIndex(o=>o.path>=t.meters)),b=path.chain[i]||path.chain.at(-1),a=path.chain[i-1]||b;
   const s=clamp((t.meters-(a.path||0))/(b.path-(a.path||0)||1),0,1);
   const h=arc(t.actor.yaw??a.yaw,b.yaw,sm(0,.093,age)*.226);
   t.actor={x:mix(a.x,b.x,s),z:mix(a.z,b.z,s),y:mix(a.y,b.y,s),yaw:arc(h,v.yaw-.88,sm(approach-.24,approach,age))};
   t.walkBlend=age/approach
 }else{
   const [x,y,z,r]=key(hips,p);t.actor={...at(v,x,z),y:v.y+.018+y,yaw:v.yaw+r}
 }
 t.pivot={...t.actor,y:v.y};t.meters=min(t.meters,path.path);
 return {done:age>=t.duration,yaw:arc(t.oldYaw,enter?v.yaw:v.yaw-1.11,sm(0,t.duration,age))}
}
// Two-link IK. Work in the actual parent joint frame with a stable knee/elbow pole.
// Re-evaluate bind offsets, rather than overwriting rig lengths. The real foot is the target.
function solve(upper,lower,target,pole,l2){
 const source=lower.position,delta=target.clone().sub(upper.position),l1=source.length(),d=clamp(delta.length(),.001,l1+l2-.00001);
 const u=delta.normalize(),h=(l1*l1-l2*l2+d*d)/(2*d);
 const hinge=pole.addScaledVector(u,-pole.dot(u)).normalize().multiplyScalar(sqrt(max(0,l1*l1-h*h))).addScaledVector(u,h);
 const a=Q().setFromUnitVectors(source.clone().normalize(),hinge.clone().normalize());
 const b=Q().setFromUnitVectors(V(0,-1,0),u.multiplyScalar(d).sub(hinge).normalize());
 upper.quaternion.copy(a);lower.quaternion.copy(a).invert().multiply(b);return b
}
export function fitDriver(avatar,car,t,clock){
 const {pelvis,chest,neck,limbs}=avatar.userData.courtRig;
 const p=t?.p??1;
 if(t&&t.phase==='approach')return;
 const [x,h,z,a,pitch,bank]=key(hips,p),angle=openAt(p);
 const g=t?.g??0,feet=[key(ankleL,p),key(ankleR,p)];
 for(const leg of feet)leg[1]+=g*(1-sm(.09,.264,leg[1]));
 let y=h+g*(1-sm(.277,.577,p));
 for(let i=0;i<2;i++){
   const [ax,ay,az]=feet[i],d=(i?1:-1)*.092;
   const radial=sq(ax-x-d*cos(a))+sq(az-z+d*sin(a));
   y=min(y,ay+sqrt(max(.035,.85399**2-radial)))
 }
 const hip=V(x,y,z),atHome=offset(car,x,z);
 avatar.position.set(atHome.x,car.y+.018+y,atHome.z);
 avatar.rotation.set(0,car.yaw+a,0,'YXZ');
 pelvis.position.set(0,0,0);pelvis.rotation.set(0,0,0);
 chest.rotation.set(pitch,0,bank,'YXZ');neck.rotation.set(-pitch*.52,-a*.33,-bank*.63);
 const local=Q().setFromAxisAngle(Y,-a),upperLocal=chest.quaternion.clone().invert().multiply(local);
 for(const l of limbs){
   const {side,arm,forearm,grip,hand,leg,sleeve,calf,thigh,foot}=l;
   const [ax,ay,az,r]=feet[side===-1?0:1];
   const knee=solve(thigh,calf,V(ax,ay,az).sub(hip).applyQuaternion(local),V(side*.174,.905,-1),.423);
   foot.quaternion.copy(knee.invert()).multiply(Q().setFromAxisAngle(Y,r-a));leg.bend();
   const wanted=V(...key(side<0?palmL:palmR,p)),isOutside=sm(.045,.09,p)*(1-sm(.199,.278,p)),isInner=sm(.377,.546,p)*(1-sm(.9,.961,p));
   if(side<0)wanted.lerp(hinged(knob,angle),isOutside).lerp(hinged(pull,angle),isInner);
   const grasp=side===-1?(isOutside>.53||isInner>.65||p>.947):p>.526;
   const ori=Q().setFromEuler(new T.Euler(.26,0,side<0&&p<.946?.1:-side*1.05,'XZY')).premultiply(upperLocal);
   const pad=grasp?V(0,.01,.068).applyQuaternion(ori):V(0,.031,0);
   const wrist=wanted.sub(hip).applyQuaternion(upperLocal).add(pad);
   const elbow=solve(arm,forearm,wrist,V(side*.45,-.81,.316),.273);
   hand.visible=!grasp;grip.visible=grasp;
   if(grasp){grip.quaternion.copy(elbow.invert()).multiply(ori);grip.position.set(0,-.273,0).sub(V(0,.01,.068).applyQuaternion(grip.quaternion))}
   sleeve.bend()
 }
}
const sq=x=>x*x;
// Dedicated side tracking shot. Blend from the player's actual boom and back around,
// not through, the car. The standard follow camera continues solving during both blends.
export function followDoor(t,camera,time){
 const {v,saved,walk}=t;
 const u=sm(0,t.enter?.632:.877,time-t.start),final=sm(t.duration,t.duration+.962,time-t.start);
 if(final>=1)return false;
 const portrait=camera.aspect<.88,h=portrait?1.53:1.236,cam=at(v,portrait?-6.08:-4.284,portrait?2.49:1.966);
 const point=at(v,-.697,.084),aim=V(point.x,v.y+.94,point.z);
 let pos=V(cam.x,v.y+h,cam.z);
 for(let k=.17;k<1;k+=.03){
   const q=aim.clone().lerp(pos,k);
   if(walk.cameraBlocked(q.x,q.z,q.y,.106)){pos.lerp(aim,max(0,1.05-k));break}
 }
 const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(pos,aim,Y));
 if(!saved)t.saved={p:camera.position.clone(),q:camera.quaternion.clone(),f:camera.fov};
 const orig=final>0?camera.position:t.saved.p,ori=final>0?camera.quaternion:t.saved.q,
     fov=final>0?camera.fov:t.saved.f,w=final>0?1-final:u;
 const x=orig.x-aim.x,z=orig.z-aim.z,dx=pos.x-aim.x,dz=pos.z-aim.z;
 const heading=arc(Math.atan2(x,z),Math.atan2(dx,dz),w),r=mix(hypot(x,z),hypot(dx,dz),w);
 camera.position.set(aim.x+sin(heading)*r,mix(orig.y,pos.y,w),aim.z+cos(heading)*r);
 camera.quaternion.copy(ori).slerp(q,w);camera.fov=mix(fov,portrait?67:42,w);camera.updateProjectionMatrix();return true
}
