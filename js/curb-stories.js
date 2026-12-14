// 三个路口、三种做法。Independent of the birdwatchers, campaign, vehicle
// ownership and cash. Props never join the circulating fleet or swap registry.
import * as T from 'three';
import {corners,makePair} from './corner-pairs.js';
import {curbActors} from './curb-actors.js';
import {curbLines} from './curb-lines.js';
import {azimuth,range,clamp,discs} from './simulation.js';
import {contact,sweep} from './contact.js';

const defs=[
 {key:'feet',title:'盛姨不服气',at:'pass-1',place:'阳光海岸 · 海侧',spot:[32.94,-1.48],
  entries:[[30.53,.53],[30.83,-1.98]],pose:Math.PI/2,go:[[27.43,.53]],exit:[[30.86,.53]],
  pace:1.13,back:1.28,call:'提醒看灯',start:'盛姨正要抢着过街',tip:'站在路边，提醒她看灯',answer:'退回人行道等灯',end:'两人在路边等绿灯',finish:'回到人行道',
  lines:['signal','accent'],thanks:'agree',skip:'hold'},
 {key:'roll',title:'缓坡在哪儿',at:'pass-2',place:'北侧辅路 · 城侧',spot:[-31.98,-3.76],
  entries:[[-27.49,-8.45]],pose:0,go:[[-27.49,-1.31]],exit:[[-27.78,-.78],[-28.72,.16],[-30.09,.54],[-31.58,.6]],
  pace:.99,back:.95,call:'指引缓坡',start:'孙姨推轮椅走反了',tip:'从人行道指向缓坡',answer:'沿低坡返回人行道',end:'曹叔和孙姨上了人行道',finish:'找到缓坡',
  lines:['slope'],thanks:'ramp',skip:'slow',last:'turn'},
 {key:'auto',title:'我顺着家走',at:'pass-4',place:'滨海步道 · 海侧',spot:[31.38,5.52],
  entries:[[24.23,14.86]],pose:Math.PI,go:[[24.23,7.47]],exit:[[24.11,6.69],[23.54,5.7],[22.81,4.69],[22.57,3.65],[22.57,2.67]],
  pace:1.47,back:.96,call:'示意靠边',start:'非法改装代步车逆行',tip:'站在人行道示意停车',answer:'打双闪，缓慢靠边',end:'高姨停好车，等家人来接',finish:'已停驶 · 等家人',
  lines:['retort'],thanks:'pullin',skip:'park',last:'admit'}
];
const arc=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
function guidance(scene,trail,tint){
 const g=new T.Group(),mat=new T.MeshBasicMaterial({color:tint,side:T.DoubleSide,transparent:true,opacity:.76,depthWrite:false,toneMapped:false});
 const b=new T.BufferGeometry();
 b.setAttribute('position',new T.Float32BufferAttribute([-.176,0,.114,0,0,-.069,0,0,-.165,0,0,-.165,-.176,0,.013,-.176,0,.114,0,0,-.165,0,0,-.069,.176,0,.114,0,0,-.165,.176,0,.114,.176,0,.013],3));
 for(let i=0;i<trail.length-1;i++){
   const a=trail[i],c=trail[i+1],n=Math.max(1,Math.round(range(a,c)/.8));
   for(let j=0;j<n;j++){
    const f=(j+.5)/n,m=new T.Mesh(b,mat);
    m.position.set(a.x+(c.x-a.x)*f,Math.max(.241,a.y+.045,c.y+.045),a.z+(c.z-a.z)*f);
    m.rotation.y=azimuth(a,c);g.add(m);
   }
 }
 g.visible=false;scene.add(g);
 return (show,t)=>{g.visible=show;if(show)mat.opacity=.6+.29*Math.sin(6*t)}
}
// The wheelchair follows a flush low apron at the end of the existing stripe.
// Register the same triangular surface with the movement grid, not a painted
// arrow above an invisible step. The apron is wholly inside the curb opening.
function apron(scene,walk,at){
 const rows=[[-30.56,.163],[-30.36,.17],[-29.43,.227],[-28.83,.227]],pts=[],col=[];
 function vertex(i,q){
   const [d,h]=rows[i],p=at([d,q]);pts.push(p.x,h,p.z);
   const edge=q<-.315||q>1.45,c=new T.Color(edge?0xb0aaa0:i===2?0x70a9a3:0x669991);
   col.push(c.r,c.g,c.b)
 }
 const spans=[-.5,-.307,1.444,1.636];
 for(let i=0;i<rows.length-1;i++)for(let j=1;j<spans.length;j++){
    const a=spans[j-1],b=spans[j];
    vertex(i,a);vertex(i+1,a);vertex(i,b);vertex(i,b);vertex(i+1,a);vertex(i+1,b)
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.computeVertexNormals();
 const m=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.94,side:T.DoubleSide}));
 m.name='北侧辅路 · 无障碍缓坡';m.receiveShadow=true;scene.add(m);walk.deck(geo,'walk');
}
function episode(env,def,tag,birds){
 const {scene,world,player,street,sim,ui,rides,traffic}=env;
 const walk=world.walk,c=walk.crossings.find(m=>m.id===def.at),co=Math.cos(c.h),si=Math.sin(c.h);
 const foot=def.key==='feet'||def.extra,wheel=def.key==='roll',car=def.key==='auto';
 const at=([d,q])=>{
   const x=c.x+co*d-si*q,z=c.z-si*d-co*q;
   const surface=walk.sample(x,z);
   return {x,z,y:Math.max(surface.y,Math.abs(q)<2.27&&Math.abs(d)<29.5?.221:surface.y)}
 };
 if(wheel)apron(scene,walk,at);
 const target={...at(def.spot),id:'curb-'+def.key,label:'支线 · '+def.title+' · '+def.place};
 const ahead=def.go.map(at),retreat=def.exit.map(at);
 const guide=guidance(scene,[...ahead,...retreat],wheel?0x42f5ce:0xffcb65),badge=tag(scene);
 const parties=(def.extra?makePair(def):curbActors(def.key)).map((r,i)=>{
   const home=at(def.entries[i]),yaw=c.h+(i?Math.PI:def.pose);
   const a={...r,...home,yaw,id:'curb-'+def.key+'-'+i,kind:'neighbor',external:true,rest:1e6,still:true,velocityX:0,velocityZ:0,distance:0,home};
   a.root.name=a.label;a.root.visible=false;if(!def.extra)scene.add(a.root);street.actors.push(a);return a
 });
 const primary=parties[0];
 // Legacy saves can be parked on a new story's home mark. On the first
 // frame choose a free starting pose, never move the saved player or car.
 let initial=true;
 function initialPose(){
   const everyone=[player,...street.actors,...rides,...traffic,...sim.others];
   for(const a of parties){
    if(!everyone.some(o=>o!==a&&contact(a,o).d<.025))continue;
    for(const k of [-1.2,1.2,-2.6,2.6,-4.4,4.4,-6.6,6.6]){
     const q={...a,x:a.x-si*k,z:a.z-co*k};
     if(occupied(a,q,everyone.filter(o=>o!==a&&contact(a,o).d>.001))||
         everyone.some(o=>o!==a&&contact(q,o).d<.19))continue;
     place(a,{x:q.x,z:q.z,y:walk.sample(q.x,q.z).y},q.yaw);break
    }
   }
   initial=false
 }
 let farAge=0;
 let state='idle',age=0,time=0,credit=false,pending=false,help=false,finished=false,visited=false;
 let voice='',voiceAge=99,queue=[],watch=0,stop=0,trail=[],paused=0;
 function quiet(){return !ui.busy&&!ui.visiting&&!ui.hideStoryMarker&&!street.modal&&player.mode==='foot'&&Math.abs(primary.y-player.y)<1.09}
 // Keep traffic events audible only on foot. Visual reactions while driving
 // do not spend the visit, advance dialogue, enable T or award anything.
 function listening(){return range(player,primary)<20.8&&quiet()&&walk.sample(player.x,player.z,player.y).zone==='street'}
 function audible(){
   if(!listening())return false;
   // A single caption and a single T intent on the shop side. Giving the
   // photographer time to turn back must not lock the whole promenade.
   if(def.corner&&birds.phase!=='idle'&&birds.phase!=='done'&&birds.target&&range(player,birds.target)<10.3)return false;
   return true
 }
 function chatter(dt){
   voiceAge+=dt;paused=Math.max(0,paused-dt);
   if(!queue.length||paused||ui.speaking||voiceAge<(curbLines[voice]?.[2]||0)+.247)return;
   if(!audible())return;
   voice=queue.shift();voiceAge=0;
   const [person,line,duration]=curbLines[voice];
   ui.subtitle(person+'：'+line,duration+.2);ui.voice?.('cross-'+voice,line,'cross')
 }
 function place(a,p,angle){
   Object.assign(a,p,{yaw:angle,distance:0,velocityX:0,velocityZ:0});
   a.root.position.set(p.x,p.y,p.z);a.root.rotation.y=angle;
 }
 function landing(a){
   return a===primary?retreat.at(-1):a.home
 }
 function restart(safe=false){
   initial=true;state=safe?'done':'idle';farAge=0;age=0;watch=0;queue=[];voice='';voiceAge=99;stop=0;paused=0;trail=[];help=false;
   for(const a of parties){
    const p=safe?landing(a):a.home;
    place(a,p,c.h+(a!==primary?.32:safe&&wheel?Math.PI/2:def.pose))
   }
   guide(false,time);badge(primary,primary,0,false)
 }
 const inScene=()=>state!=='idle'&&(state!=='done'||age<1.1||queue.length>0||voiceAge<(curbLines[voice]?.[2]||0)+.33);
 const show=()=>inScene()&&audible();
 function begin(){
   state=(def.key==='feet'||def.lights)&&walk.signal(c.id,time)==='red'?'curb':'approach';age=0;stop=0;trail=[...ahead];
   if(state==='approach')queue.push(...def.lines,...(pending?[def.thanks]:[]));
   else if(!def.extra)queue.push('signal');
   help=pending;
   ui.banner(def.title,state==='curb'?'过街口 · 留意行人灯':def.start)
 }
 // Always use the same U-shaped, curb-side exit; the user's signal shortens
 // exposure. A missed encounter never forces walking into the opposing stream.
 function turn(){
   const d=wheel?3.65:car?4.39:2.13;
   if(state!=='approach'||!help&&age<(def.extra?7.9:10.8))return;
   if(!trail.length||age>d&&(!wheel&&!car||stop>1.22)){
    state='retreat';age=0;stop=0;trail=[...retreat];
    if(!help&&def.skip)queue.push(def.skip);
   }
 }
 function ready(){return state==='approach'&&age>.48&&!help&&audible()}
 function signal(){
   if(!ready())return false;
   help=pending=true;queue.push(def.thanks);
   ui.banner(def.title,'阿桂 · '+def.call+'　✓');ui.save();
   return true
 }
 function finish(){
   if(state!=='retreat')return;
   state='done';age=0;finished=true;pending=false;
   // The save hook runs synchronously; set the one-shot bit before awarding.
   const award=help&&!credit&&!def.extra;if(award){credit=true;street.adjustTrust(1)}
   if(audible()){
     if(def.last)queue.push(def.last);
     ui.banner(def.title,def.end+(award?' · 声望 +1':''))
   }
   ui.save()
 }
 function occupied(a,p,obs){
   if(sweep(a,p,obs))return true;
   for(const o of obs){
    if(o===a||Math.abs(o.x-p.x)>6||Math.abs(o.z-p.z)>6)continue;
    const h=contact(p,o).d;
    if(h<(o.dynamic?.26:.105)&&h<contact(a,o).d-.000001)return true
   }
   // All three footprints have to fit the same solid world as the player.
   for(const d of discs(p)){
     const r=a.width?d.r:a.radius;
     if(range(d,walk.move(d,d,r))>.018)return true;
   }
   return false
 }
 function step(dt){
   const a=primary;
   if(a.vehicleReaction||a.gestureReaction)return false;
   while(trail.length&&range(a,trail[0])<.043)trail.shift();
   if(!trail.length)return false;
   const next=trail[0],d=range(a,next),desired=azimuth(a,next),remain=arc(a.yaw,desired);
   // A visitor can leave a parked scooter on the line. Never walk through
   // it, and never step out in front of a moving vehicle. Looking and
   // pausing counts as an approach, but never as a successfully crossed road.
   if(def.extra&&state==='approach'&&Math.abs((a.x-c.x)*co-(a.z-c.z)*si)<29.85&&
      traffic.some(v=>Math.abs((v.x-a.x)*co-(v.z-a.z)*si)<3.9&&range(v,a)<2.4+(v.length||1.8)*.5+Math.abs(v.motion||0)*.75)){
      stop+=dt;return false
   }
   const rate=car?1.24:wheel?2.45:4.7;
   const yaw=a.yaw+clamp(remain,-dt*rate,dt*rate);
   const pace=state==='approach'?def.pace:def.back;
   const ds=Math.min(d,dt*pace*clamp(Math.cos(remain),0,1)*clamp(age*3,0,1)*(car&&trail.length===1?clamp(d*1.6,.17,1):1));
   const x=a.x+(next.x-a.x)*ds/d,z=a.z+(next.z-a.z)*ds/d;
   const dg=(x-c.x)*co-(z-c.z)*si,dq=-(x-c.x)*si-(z-c.z)*co;
   const floor=at([dg,dq]),p={...floor,yaw,width:a.width,length:a.length,height:a.height,radius:a.radius,kind:a.kind};
   const obs=[player,...street.actors,...sim.others,...rides,...traffic];
   if(occupied(a,p,obs)){stop+=dt;return false}
   stop=0;
   a.velocityX=(x-a.x)/dt;a.velocityZ=(z-a.z)/dt;
   Object.assign(a,{x,z,y:p.y,yaw,distance:a.distance+ds});
   return ds>.00008
 }
 function pose(a,moving,dist){
   a.root.visible=dist<(def.extra?57:65);
   if(def.extra){
     if(a.root.visible&&!a.root.parent)scene.add(a.root);
     if(!a.root.visible&&a.root.parent===scene)scene.remove(a.root);
   }
   if(!a.root.visible||a.vehicleReaction||a.gestureReaction)return;
   // Skin nearby hands every tick; update the idle silhouette less often at range.
   if(def.extra&&dist>24&&!moving&&time<(a.nextPose||0))return;
   a.nextPose=time+(dist>38?.122:.068);
   const line=curbLines[voice],who=line?.[0],talk=line&&voiceAge<line[2]&&(wheel||who===a.label||car)?voiceAge:0;
   const face=azimuth(a,a===primary?player:primary);
   if(a!==primary)a.yaw+=arc(a.yaw,face)*.156;
   else if(foot&&state==='done')a.yaw+=arc(a.yaw,face)*.087;
   const look=clamp(arc(a.yaw,face),-.61,.61)*(talk?.94:moving?.16:.59);
   a.root.position.set(a.x,a.y+.009,a.z);a.root.rotation.y=a.yaw;
   a.pose(time,a.distance,moving,talk,talk?ui.voiceLevel?.('cross'):0,look,who,
     state==='idle'&&def.extra&&dist<23&&player.mode!=='foot'?'approach':state)
 }
 function tick(dt,now){
   time=now;age+=dt;const d=range(player,target),r=range(player,primary);
   if(initial)initialPose();
   if(state==='done'){
     // A second visit needs time AND a genuine trip away. No re-triggering
     // by circling a doorway or camping on a trigger boundary.
     farAge=d>61?farAge+dt:0;
     if(farAge>4&&age>=(def.extra?112:88)){visited=false;restart()}
   }
   if(d>74&&(state==='idle'||state==='done')&&!primary.root.visible){primary.lookOver=false;queue=[];watch=0;return}
   if(state==='idle'){
     // A sideways glance or walking past a corner should be enough. No
     // activation through a wall, from upstairs, in a cutscene or in a car.
     let engaged=false;
     if(d<17.2&&audible()){
       const forward=Math.cos((ui.yaw??player.yaw)-azimuth(player,primary));
       const along=-(player.x-c.x)*si-(player.z-c.z)*co;
       const heading=Math.cos(player.yaw-azimuth(player,primary));
       const moving=Math.abs(player.speed)>.16;
       const strolling=moving&&(heading>-.26||d<9.2);
       const near=def.corner?(along>1.12&&(d<6.4||strolling||forward>.16)):(d<7.2||strolling||forward>-.03);
       // The short hedge at the gate blocks feet, not eye contact. Restrict
       // this exception to the open public strip between the shops and kerb.
       const lateral=(player.x-c.x)*co-(player.z-c.z)*si;
       const cornerSight=def.corner&&lateral> -34.5&&lateral< -26&&along>1.12&&along<20;
       engaged=near&&Math.abs(player.y-target.y)<.9&&(cornerSight||sim.clearLine(player,primary,.08)||sim.clearLine(player,target,.08))
     }
     // Retain a short grace through a thin post or the edge of a lamp.
     watch=engaged?watch+dt:Math.max(0,watch-dt*1.6);
     if(watch>.155)begin()
   }
   if(state==='curb'&&walk.signal(c.id,time)!=='red'){state='approach';age=0;queue.push(...def.lines.slice(def.extra?0:1),...(pending?[def.thanks]:[]))}
   let moving=false;
   primary.velocityX=primary.velocityZ=0;
   if(state==='approach'){
     moving=step(dt);
     turn();
   }else if(state==='retreat'){
     if(age>.26)moving=step(dt);
     if(!trail.length&&range(primary,landing(primary))<.071)finish()
   }
   // A parked obstruction is never passed through or teleported over on screen.
   if(d>69&&state!=='idle'&&state!=='done'&&stop>3)restart();
   if(d>23&&queue.length)queue=[];
   chatter(dt);
   for(const a of parties)pose(a,moving&&a===primary,range(a,player));
   const visible=show();
   primary.lookOver=visible&&r>1.8&&Math.cos((ui.yaw??player.yaw)-azimuth(player,primary))>.39;
   const title=state==='done'?def.finish:state==='curb'?'过街口 · 留意灯色':state==='retreat'?def.answer:stop>.62?'先停下，留出位置':def.start;
   const line=state==='done'?def.end:state==='curb'?'等下一次灯色变化':state==='retreat'||help?def.finish:stop>.62?'等前方让出空间':def.tip;
   badge(primary,primary,r,visible&&r>1.45&&title,line,state==='approach'?'#ffb178':'#67efcc');
   guide(visible&&help&&state!=='done',time)
 }
 restart();
 return {tick,signal,target,ready,show,def,
    get state(){return state},get paid(){return credit},
    get tip(){return state==='done'?def.end:state==='curb'?'留意路口灯色':stop>.62?'前方有阻挡 · 让出空间':state==='retreat'||help?def.answer:def.tip},
    snapshot:()=>({credit,finished,pending}),
    restore(data){credit=!!data?.credit;finished=!!data?.finished;pending=!!data?.pending;visited=false;restart(finished&&!pending)}
 }
}
export function curbStories(env,tag,birds){
 const routes=[...defs,...corners].filter(d=>env.world.walk.crossings.some(c=>c.id===d.at)).map(d=>episode(env,d,tag,birds));
 const selected=()=>routes.find(r=>r.show());
 const stops=()=>[birds.target,...routes.map(r=>r.target)].filter(Boolean);
 return {
   tick(dt,t){birds.tick(dt,t);for(const r of routes)r.tick(dt,t)},
   action(k){return k==='t'&&(selected()?.signal()||birds.action(k))},
   snapshot(){return {...birds.snapshot(),curb:{version:1,...Object.fromEntries(routes.map(r=>[r.def.key,r.snapshot()]))}}},
   restore(s){birds.restore(s);for(const r of routes)r.restore(s?.curb?.version===1?s.curb[r.def.key]:null)},
   get phase(){return selected()?.state||birds.phase},
   get hint(){const r=selected();return r?(r.ready()?'T '+r.def.call:''):birds.hint},
   get title(){return selected()?.def.title||'白鹭不等灯'},
   get button(){return selected()?.def.call||'提醒靠边'},
   get tip(){return selected()?.tip},
   get original(){return birds.target},
   get stops(){return stops()},
   get target(){
     const active=selected();if(active)return active.target;
     if(birds.target&&birds.phase!=='idle'&&range(birds.target,env.player)<15)return birds.target;
     const near=routes.find(r=>r.state!=='done'&&range(r.target,env.player)<27&&
        (!r.def.corner||!birds.target||range(r.target,env.player)<range(birds.target,env.player)));
     return near?.target||birds.target||null
   }
 }
}
