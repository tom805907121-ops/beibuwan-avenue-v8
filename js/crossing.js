import {curbStories} from './curb-stories.js';
// 《白鹭不等灯》. A fleeting, optional encounter, not an objective of the club.
// An unsignalled wrong-way incident. The nearby light still displays the actual traffic clock.
import * as T from 'three';
import {builder} from './street-mesh.js';
import {birder} from './egret-people.js';
import {contact} from './contact.js';
import {azimuth,range,clamp} from './simulation.js';

const lines={
"sight": [
  "范大爷",
  "春梅，那俩白鹭，搁哪儿呢？",
  3.85
 ],
 "wrong": [
  "梅姨",
  "老范！你走反啦！快回来！",
  2.8
 ],
 "curb": [
  "阿桂",
  "大爷，您走反了，快往边上靠！",
  2.99
 ],
 "bonnet": [
  "范大爷",
  "我说这车，咋都冲我来呢？",
  2.72
 ],
 "wings": [
  "梅姨",
  "白鹭有翅膀，你也有啊？",
  1.84
 ],
 "short": [
  "范大爷",
  "我呀？我就两条腿。",
  2.47
 ],
 "board": [
  "梅姨",
  "快回来，人行道在这边儿呢！",
  2.08
 ],

 leave:['范大爷','咋还动手呢？春梅，咱走吧。',2.98]
};
const curve=t=>(t=clamp(t,0,1),t*t*(3-2*t));

// Two egrets occupy the old cross arm; crossing heads on the actual avenue
// still show traffic time. No extra red-light countdown or gate for this story.
function installPerch(scene,c,at){
 const b=builder(),p=at(-19.72,-3.55),m=at(-19.72,-7.93),pole=0x778789;
 b.rod(pole,[m.x,4.06,m.z],[p.x,4.06,p.z],.07,.063);
 b.rod(pole,[m.x,4.77,m.z],[.47*m.x+.53*p.x,4.06,.47*m.z+.53*p.z],.038);
 b.oval(0xb8bbb0,p.x,4.06,p.z,.065,.065,.065);scene.add(b.mesh());
}

// Original low-poly egrets. The first perches over the signal. A second bird
// banks past as the pair regroup, just in time for Mei's photograph.
function egret(scene){
 const body=builder(),white=0xfcfbec;
 body.oval(white,0,.015,0,.079,.096,.215,.08);
 body.rod(white,[0,.01,-.13],[0,.167,-.107],.059,.031);
 body.rod(white,[0,.167,-.107],[0,.265,-.225],.031,.026);
 body.oval(white,0,.268,-.224,.044,.046,.074);
 body.rod(0xe8af3d,[0,.263,-.285],[0,.247,-.429],.016,.001);
 for(const s of [-1,1]){
  body.oval(0x222d2e,s*.039,.272,-.24,.009,.008,.008);
  body.rod(0x293b35,[s*.028,-.04,.034],[s*.027,-.237,.069],.01,.007);
  body.rod(0xb6843b,[s*.027,-.237,.069],[s*.042,-.237,-.003],.007,.004);
 }
 const root=body.mesh(),blade=builder();
 blade.oval(white,.20,.013,.018,.239,.032,.119,.01,-.14,-.03);
 for(let i=0;i<6;i++)blade.oval(i%2?0xdce7e2:white,.478-i*.018,-.017,-.014+i*.036,.191,.023,.034,.02,-.07-i*.064,-.17);
 const right=blade.mesh(),left=right.clone();left.scale.x=-1;root.add(right,left);scene.add(root);
 return {root,pose(t,k){
  const a=(1-k)*-.14+(.23+.72*Math.sin(t*9.2))*k;
  right.scale.x=.41+.59*k;left.scale.x=-right.scale.x;
  right.rotation.set(0,(1-k)*-1.36,a,'YZX');left.rotation.set(0,(1-k)*1.36,-a,'YZX');
  root.rotation.x=-k*.12+.035*(1-k)*Math.sin(t*2.4);
 }};
}

function tag(scene){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=144;
 const ctx=canvas.getContext('2d'),tex=new T.CanvasTexture(canvas);
 tex.colorSpace=T.SRGBColorSpace;
 const mesh=new T.Sprite(new T.SpriteMaterial({map:tex,toneMapped:false,depthWrite:false}));
 scene.add(mesh);mesh.visible=false;
 let previous='';
 return (a,b,d,title,detail,color)=>{
  mesh.visible=!!title;
  if(!title)return;
  const key=title+detail;
  if(previous!==key){
   previous=key;
   ctx.clearRect(0,0,512,144);
   ctx.fillStyle='rgba(6,26,38,.87)';ctx.beginPath();if(ctx.roundRect)ctx.roundRect(13,5,486,118,24);else ctx.rect(13,5,486,118);ctx.fill();
   ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(240,123);ctx.lineTo(256,140);ctx.lineTo(272,123);ctx.fill();
   ctx.font='bold 46px "PingFang SC",sans-serif';ctx.textAlign='center';ctx.fillText(title,256,56,450);
   ctx.fillStyle='#eaf6fa';ctx.font='bold 34px "PingFang SC",sans-serif';ctx.fillText(detail,256,103,451);
   tex.needsUpdate=true;
  }
  const w=clamp((d+3.3)*.306,1.55,4.63);
  mesh.scale.set(w,w*.281,1);mesh.position.set((a.x+b.x)/2,Math.max(a.y,b.y)+1.89+w*.14,(a.z+b.z)/2);
 };
}

// The two photographers are fictional. What puts Fan in danger here is the
// direction of travel in the motor lane, not the colour of a traffic light.
// All distances below are measured in the street's local (d,q) coordinates.
export function crossing(env){return curbStories(env,tag,photographers(env))}
function photographers({scene,world,player,street,sim,ui,rides,traffic}){
 const walk=world.walk,c=walk.crossings.find(m=>m.id==='pass-1'),co=Math.cos(c.h),si=Math.sin(c.h);
 const at=(d,q)=>({x:c.x+co*d-si*q,z:c.z-si*d-co*q});
 const depth=p=>(p.x-c.x)*co-(p.z-c.z)*si, cross=p=>-(p.x-c.x)*si-(p.z-c.z)*co;
 const ground=p=>Math.max(walk.sample(p.x,p.z).y,Math.abs(cross(p))<2.26&&depth(p)>-29.43?.225:.205);
 const start=at(-30.52,-1.88),end=at(-17.49,-10.79),island=at(-19.8,-1.14),lane=-11.75;
 const route=q=>walk.road.pose(c.m+q,lane), entry=route(-9.64),finish=route(5.17);
 installPerch(scene,c,at);
 const badge=tag(scene),birds=[egret(scene),egret(scene)];
 const story='白鹭不等灯',phases=['idle','enter','rush','back','island','across','done'];
 let phase='idle',choice='',result='',age=0,now=0,flight=0,near=false,watch=0,legacy=null,previous=false;
 let bypass=[],best=1e4,lastPlan=-1;
 let banter=false,voice='',voiceAge=20,queue=[],timing=0,retreat=1.24,stuck=0;
 const pair=[['fan',5,'范大爷','哈尔滨 · 观鸟爱好者',end],['camera',21,'梅姨','哈尔滨 · 旅拍搭档',start]]
 .map(([kind,n,label,role,home],i)=>{
  const root=birder(i),a={...home,root,external:true,id:i?'cross-mei':'cross-fan',label,role,kind,home,index:i,
    y:ground(home),yaw:azimuth(home,i?end:entry),rest:0,phase:3.17*i,velocityX:0,velocityZ:0,distance:0,onContact:conflict};
  root.name=label;root.position.set(a.x,a.y,a.z);root.rotation.y=a.yaw;
  scene.add(root);street.actors.push(a);return a;
 });
 const [fan,mei]=pair;
 const audible=()=>!ui.busy&&!ui.visiting&&!street.modal&&!ui.hideStoryMarker&&player.mode==='foot'&&
   Math.min(range(player,fan),range(player,mei))<16&&walk.sample(player.x,player.z).zone==='street';
 function say(id,interrupt=false){
  if(!audible()||(!interrupt&&ui.speaking&&(!voice||voiceAge>lines[voice][2]+.3)))return false;
  const [label,text,duration]=lines[id];voice=id;voiceAge=0;
  ui.subtitle(label+'：'+text,duration+.22);ui.voice?.('cross-'+id,text,'cross');return true
 }
 function converse(dt){
  timing-=dt;
  if(!queue.length||timing>0||voiceAge<(lines[voice]?.[2]||0)+.23||ui.speaking)return;
  const key=queue.shift();if(!say(key))queue.length=0;
 }
 function enter(next){phase=next;age=0;stuck=0;ui.save()}
 function turnBack(how){
  choice=how;retreat=clamp(cross(fan),-2.08,1.1);queue.length=0;
  bypass=[];best=1e4;lastPlan=-1;enter('back');
  if(how==='talk'){say('curb',true);queue.push('bonnet');timing=.1}
  if(how==='ignore'){queue.push('board','bonnet');timing=.06}
 }
 function conflict(){
  if(choice==='conflict'||result==='conflict')return;
  // A confrontation immediately ends the exchange and never earns a reward.
  // Keep feet on the road surface until the same safe exit has been walked.
  choice='conflict';queue=['leave'];timing=.65;
  for(const a of pair)a.rest=999;
  if(phase==='idle'||phase==='done'){result=choice;enter('done')}
  else if(phase==='enter'||phase==='rush')turnBack(choice);
  queue=['leave'];street.adjustTrust(-1);ui.save();
  if(audible())ui.banner(story,'两人不愿再聊 · 街坊声望 −1');
 }
 function canTalk(){return phase==='rush'&&age>.98&&near&&audible()}
 function action(k){
  if(k!=='t'||!canTalk())return false;
  turnBack('talk');return true
 }
 function resolve(blocked=false){
  result=choice==='conflict'?'conflict':choice==='talk'?'helped':blocked?'blocked':'missed';
  // An interrupted v7 reminder and this event settle at most one reward.
  // Loading the file alone never pays. Never reward a confrontation.
  const credit=previous&&!blocked&&result!=='conflict';
  if(credit){previous=false;legacy={...legacy,phase:'done',result:'helped',away:true}}
  enter('done');
  if(result==='helped'||credit)street.adjustTrust(1);
  if(audible()&&result!=='conflict'){
   const place=blocked?'留在安全岛':'回到人行道';
   if(!blocked){ui.cue?.('shutter');if(!banter){queue.push('wings','short');timing=.28}}
   ui.banner(story,'范大爷'+place+(result==='helped'?' · 街坊声望 +1':credit?' · 上次的提醒生效 +1':''));
  }
 }
 // Local navigation uses exactly the same contact volumes as the player and
 // traffic. Never move further into contact. Prefer a short side step to a
 // hard stop. While walking AGAINST traffic, only stop, never dodge blindly.
 // The stopping point of oncoming traffic varies with the player's arrival.
 // Replan across the narrow strip if a stopped scooter closes the shorter
 // route beside the parked car. Every segment is still checked by advance().
 function exitPath(a,obs){
  const local=obs.filter(o=>o!==a&&depth(o)>-26&&depth(o)<-6&&Math.abs(cross(o))<18);
  const stride=.31,span=24,rows=51,ix=(x,z)=>x+z*span,n=span*rows;
  const point=i=>at(-17.84+(i%span)*stride,-11.7+Math.floor(i/span)*stride);
  const from=ix(clamp(Math.round((depth(a)+17.84)/stride),0,span-1),clamp(Math.round((cross(a)+11.7)/stride),0,rows-1));
  const prev=new Int16Array(n);prev.fill(-2);prev[from]=-1;
  const q=[from];let goal=-1;
  for(let k=0;k<q.length;k++){
   const at0=q[k],x=at0%span,z=Math.floor(at0/span),pos=point(at0);
   if(x<=4&&Math.abs(cross(pos)+1.14)<.95){goal=at0;break}
   for(const [dx,dz] of [[-1,0],[-1,1],[0,1],[-1,-1],[0,-1],[1,0],[1,-1],[1,1]]){
    if(x+dx<0||z+dz<0||x+dx>=span||z+dz>=rows)continue;
    const m=ix(x+dx,z+dz);if(prev[m]!==-2)continue;
    const p=point(m);p.y=ground(p);
    if(depth(p)>-11.13||local.some(o=>{
     const d=contact(p,o).d;
     return d<(o.width?.405:.175)&&d<contact(a,o).d+.001
    })){prev[m]=-3;continue}
    prev[m]=at0;q.push(m)
   }
  }
  if(goal<0)return [];
  const path=[];let prior=0;
  for(let j=goal;prev[j]>=0;j=prev[j]){
   const dir=j-prev[j];
   if(dir!==prior)path.unshift(point(j));prior=dir
  }
  return path
 }
 function advance(a,to,pace,dt,obstacles,straight=false){
  const x=a.x,z=a.z,d=range(a,to),step=Math.min(dt*pace,d);
  if(d>.012){
   const yaw=azimuth(a,to);
   for(const bend of straight?[0]:[0,-.65,.65,-1.06,1.06,-1.57,1.57]){
    const p=walk.move(a,{x:x-Math.sin(yaw+bend)*step,z:z-Math.cos(yaw+bend)*step},.325);
    if((cross(p)>5.65||cross(p)<-12.15)||depth(p)>-11.1||depth(p)<-31.36||range(p,a)>step+.003)continue;
    p.y=ground(p);
    if(obstacles.some(o=>{
     if(a===o||Math.abs(p.x-o.x)>6||Math.abs(p.z-o.z)>6)return false;
     const gap=contact(p,o).d;
     const margin=o.dynamic&&o.motion>.1?.51:o.width?(straight?1.2:.27):.112;
     return gap<margin&&gap<contact(a,o).d-1e-6
    }))continue;
    a.x=p.x;a.z=p.z;a.y=p.y;break;
   }
  }
  a.velocityX=(a.x-x)/Math.max(.001,dt);a.velocityZ=(a.z-z)/Math.max(.001,dt);
  const moved=Math.hypot(a.x-x,a.z-z);a.distance+=moved;return moved>.0001
 }
 function pose(a,moving,dt){
  const speaking=voice&&lines[voice][0]===a.label&&voiceAge<lines[voice][2],root=a.root;
  const dist=range(a,player);root.visible=dist<78;if(!root.visible)return;
  const turn=phase==='back'&&age<.45||phase==='done'&&age<1.76||speaking;
  const towards=phase==='rush'&&a===fan?finish:a===mei?fan:turn&&dist<17?player:mei;
  const face=moving?Math.atan2(-a.velocityX,-a.velocityZ):azimuth(a,towards);
  a.yaw+=Math.atan2(Math.sin(face-a.yaw),Math.cos(face-a.yaw))*(1-Math.exp(-dt*9));
  root.position.set(a.x,a.y,a.z);root.rotation.y=a.yaw;
  root.userData.pose(a.distance,moving,false,now+a.phase);
  const amount=speaking?clamp(Math.min(voiceAge*6,(lines[voice][2]-voiceAge)*4),0,1):0;
  root.userData.speak(amount,voiceAge,ui.voiceLevel?.('cross'));
  const alarm=a===mei&&['rush','enter','back'].includes(phase);
  const pointing=a===fan&&phase==='enter'?curve(age*3)*(1-curve((age-2.12)*2)):0;
  const wave=alarm?curve(age*3)*(1-curve((age-2.6)*2)):0;
  const nod=choice==='talk'&&a===fan&&phase==='back'?Math.sin(Math.PI*clamp(age/1.34,0,1)):0;
  root.children[0].children[4].rotation.x+=pointing*1.17+.20*amount+wave*1.29+nod*.91;
  root.children[0].children[4].rotation.z+=wave*(.26+.24*Math.sin(6.6*age));
  const head=root.getObjectByName('portrait');head.rotation.x-=.14*nod;
  const look=azimuth(a,towards)-a.yaw;
  head.rotation.y+=clamp(Math.atan2(Math.sin(look),Math.cos(look)),-.46,.46)*(moving?.41:.72);
  root.userData.detail?.(dist,now,phase,amount,voiceAge,ui.voiceLevel?.('cross'),age,moving);
 }
 function wildlife(dt){
  const aloft=['back','island','across','done'].includes(phase);
  if(aloft)flight+=dt;
  for(let i=0;i<2;i++){
   const bird=birds[i],t=flight-(i?2.1:4.12),k=curve((t+.12)*2.1);
   bird.root.visible=range(player,start)<65&&t<11&&(!i||t>=0);
   if(!bird.root.visible)continue;
   const r=Math.max(0,t),d=-19.72+r*(i?2.66:2.93)+(i?.78:0),q=i?-13.7+r*2.51:-4.45+r*2.28;
   const p=at(d,q);
   bird.root.position.set(p.x,4.37+(i?1.37:0)+r*.48+k*.18*Math.sin(5*t),p.z);
   bird.root.rotation.y=c.h-.2-.69*k;bird.pose(aloft?t+i*.4:now,k);
  }
 }
 function tick(dt,elapsed){
  now=elapsed;age+=dt;voiceAge+=dt;converse(dt);
  const clock=(now+c.offset)%30,vehicle=walk.signal(c.id,now),red=vehicle!=='red';

  const d=Math.min(range(player,fan),range(player,mei)),facing=Math.cos((ui.yaw??player.yaw)-azimuth(player,fan));
  near=d<14.8&&player.mode==='foot'&&Math.abs(player.y-fan.y)<1.04;
  // No dependency on a red or green light. Starting position is already in
  // range; looking OUT from the shop, not stepping into traffic, is enough.
  const engaged=near&&audible()&&(range(player,start)<9.5||range(player,end)<6.9)&&facing>.43;
  if(phase==='idle'){
   watch=engaged?watch+dt:0;
   if(watch>.34){
    enter('enter');say('sight');ui.banner(story,'阳光海岸 · 两位拍鸟的老朋友');
   }
  }
  const active=phase!=='idle'&&phase!=='done';
  const obstacles=active?[player,...street.actors,...sim.others,...rides,...traffic]:null;
  let moveFan=false,moveMei=false;
  if(phase==='enter'){
   if(age>.54){
    // Do not step into a passing rider or squeeze alongside a stopped car.
    // If there is no clear approach, the lane entry remains uncommitted.
    const along=cross(fan);
    const occupied=traffic.some(v=>v.dir<0&&v.lane< -10&&v.lane> -18&&
       Math.abs(cross(v)-along)<v.length*.5+1.9+Math.max(0,v.motion||0)*.35);
    if(!(occupied&&depth(fan)<-15))moveFan=advance(fan,entry,1.49,dt,obstacles);
    if(range(fan,entry)<.095){enter('rush');say('wrong')}
    else if(age>12){turnBack('ignore')}
   }
  }else if(phase==='rush'){
   if(age>.295&&range(fan,finish)>.06)moveFan=advance(fan,finish,1.134,dt,obstacles,true);
   if(age>10.44)turnBack('ignore')
  }else if(phase==='back'){
   const point=at(-19.83,retreat);
   if(age>.31){
    if((lastPlan<0||stuck>.57)&&age-lastPlan>.55&&depth(fan)>-17.94){
     bypass=exitPath(fan,obstacles);lastPlan=age;stuck=0;best=1e4
    }
    while(bypass.length&&range(fan,bypass[0])<.084){bypass.shift();best=1e4}
    const where=bypass[0]||point;
    moveFan=advance(fan,where,1.82,dt,obstacles);
    const left=range(fan,where);
    if(left<best-.04){stuck=0;best=left}else stuck+=dt;
    if(depth(fan)<-19.24){retreat=clamp(cross(fan),-2.0,1.38);enter('island')}
   }
  }else if(phase==='island'){
   // The only lane left is an auxiliary road. Wait for a physical gap,
   // including any vehicle the player left parked on the zebra. A clear gap and a full
   // pedestrian slot are both required here, not for the preceding incident.
   if(age>1.03&&!banter&&choice!=='conflict'&&audible()){
    banter=true;queue.push('wings','short');timing=.15
   }
   const blocked=q=>[...rides,...traffic].some(v=>depth(v)>-31&&depth(v)<-19&&
      Math.abs(cross(v)-q)<(v.length||1.5)*.5+1.1+(v.dynamic?Math.min(16,Math.abs(v.motion||0)*4):0)&&
      Array.from({length:10},(_,i)=>at(-20-i,q)).some(p=>contact(p,v).d<.17));
   const q=[-.97,-1.94,.12,1.14].find(x=>!blocked(x));
   if(q!==undefined){
    retreat=q;
    if(age>.49&&!red&&clock<2.73){enter('across')}
   }else if(age>35){resolve(true)}
  }else if(phase==='across'){
   const point=at(-30.54,retreat);
   moveFan=advance(fan,point,1.58,dt,obstacles);
   // Reaching the raised pavement, not a timer, settles the score.
   if(depth(fan)<-30.12)resolve()
  }
  if(active){
   const point=phase==='across'||phase==='back'||phase==='island'?at(-30.98,2.84):at(-30.05,-2.87);
   moveMei=advance(mei,point,1.11,dt,obstacles);
  }
  pose(fan,moveFan,dt);pose(mei,moveMei,dt);wildlife(dt);
  const show=active&&d<16&&audible();
  fan.lookOver=show&&facing>.61&&range(player,fan)>6&&depth(player)<-19.25;
  const title=phase==='enter'?'范大爷走进了机动车道':phase==='rush'?'在机动车道逆行':phase==='back'?'正往路边退':phase==='island'?(red?'已到安全岛 · 等通行':'已到安全岛'):'返回人行道';
  badge(fan,fan,range(fan,player),show&&title,phase==='rush'?'在路边喊他回来':phase==='enter'?'他只顾着找白鹭':choice==='talk'?'听见你的提醒了':'梅姨在路边接应',phase==='rush'?'#ff9476':'#ffdc79');
 }
 // Keep the original v7 outcome and reward intact. A v7 save made in the
 // middle of returning can settle the old reminder at the same safe arrival.
 // In every version: never reload a body between moving cars.
 function snapshot(){
  const current={version:1,episode:'counterflow',phase,choice,result,away:result==='blocked'};
  return legacy?{...legacy,counterflow:current}:current
 }
 function restore(save){
  const old=save?.version===1?save:{};
  legacy=old.episode==='counterflow'?null:old.result||old.counterflow||old.choice?{
   version:1,phase:old.phase,choice:old.choice,result:old.result,away:old.away===true}:null;
  previous=!!(legacy&&!legacy.result&&legacy.choice==='talk');
  const v=old.episode==='counterflow'?old:old.counterflow||{};
  result=['helped','missed','blocked','conflict'].includes(v.result)?v.result:'';
  choice=['talk','ignore','conflict'].includes(v.choice)?v.choice:'';
  phase=result?'done':choice?'island':'idle';
  flight=result?20:0;age=result?7:0;watch=0;banter=false;voice='';voiceAge=20;queue=[];near=false;
  for(const a of pair){
   const p=a===fan&&result&&result!=='blocked'?at(-30.54,-1.2):a===mei&&result?at(-30.98,2.84):a===fan&&(result||choice)?island:a.home;
   a.x=p.x;a.z=p.z;a.y=ground(p);a.rest=choice==='conflict'?999:0;a.distance=0;a.root.position.set(a.x,a.y,a.z)
  }
 }
 return {tick,action,snapshot,restore,get phase(){return phase},get hint(){return canTalk()?'T 提醒靠边':''},
 get target(){
  if(result)return null;
  const label=phase==='idle'?story+' · 迎面来车':phase==='enter'?'摄影搭档':phase==='rush'?'提醒范大爷靠边':'回到人行道';
  return {...start,id:'cross',label:'支线 · '+label};
 }};
}

