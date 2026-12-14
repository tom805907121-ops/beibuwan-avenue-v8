import {episodes,schedule,ledger,firstGift,lines} from './damao-story.js';
import {breakfast} from './damao-cafe.js';
import {friends} from './damao-players.js';
import {azimuth,offset,range,clamp} from './simulation.js';
import {overlaps} from './contact.js';

const $=id=>document.getElementById(id);
const v=(x,z)=>({x,z});
const smooth=t=>(t=clamp(t,0,1),t*t*(3-2*t));
const arc=(a,b,w)=>a+w*Math.atan2(Math.sin(b-a),Math.cos(b-a));
const blend=(a,b,k)=>a+(b-a)*k;
const angle=(a,b,k)=>Math.abs(b-a)<=k?b:a+Math.sign(b-a)*k;
const clockId='damao-hour';
export function damaoVisit({world,scene,player,ui,camera,street,sim,rides,command,canMeet,commit,read}){
 const walk=world.walk,ground=p=>walk.sample(p.x,p.z,p.y);
 const models=friends(scene);
 const actor=(id,label,radius,height,root)=>{
   const o={id,label,root,radius,height,still:true,external:true,rest:0,velocityX:0,velocityZ:0,phase:0,distance:0,x:0,z:0,yaw:0,y:0};
   root.visible=false;street.actors.push(o);return o
 };
 const man=actor('damao','老周',.345,1.76,models.man),pup=actor('dm-corgi','短腿柯基',.273,.49,models.pup);
 const pair=[man,pup],pub=(u,w)=>walk.pub.at(u,w);
 const coast=(d,z)=>v(walk.shoreX(z)+d,z);
 const place={
   cafe:{...coast(11.75,-312.6),yaw:1.08},
   beach:{...coast(6.8,-313.45),yaw:1.27},
   fish:{...coast(1.93,-314.77),yaw:1.675},
   pub:{...pub(4.322,-16.41),yaw:azimuth(pub(4.322,-16.41),pub(2.8,-15.28))}
 };
 const cafe=breakfast(walk,scene,place.cafe);
 const door=pub(0,-14.17);
 let state=ledger(),time=0,dest,pass=null,seated=0,talk=0,wave=0,pace=0,focus=0;
 let tip=0,uncommitted=false;
 const current=()=>schedule(state.slot,state.meet);
 const chat=document.createElement('button');
 chat.id='talkDamao';chat.textContent='聊老周 Y';chat.className='sun';chat.hidden=true;
 chat.onclick=()=>command('y');$('interact').before(chat);
 const slate=document.createElement('aside');slate.id=clockId;slate.hidden=true;
 slate.style.cssText='pointer-events:none;position:fixed;inset:0;z-index:24;background:#07202c;color:#ffe8b0;display:grid;place-content:center;font-weight:800;letter-spacing:.11em;text-align:center;font-size:clamp(19px,3.6vw,36px)';
 slate.innerHTML='<div></div><small style="color:#a1dec9;font-size:14px;margin-top:10px"></small>';
 document.body.append(slate);
 const pin={id:'damao',get label(){const s=current();return '老周 · '+s.label},get x(){return (pass?dest:man).x},get z(){return (pass?dest:man).z},get y(){return ground(this).y}};
 const safe=(p,r=.34,ignorePlayer=false)=>{
   const terrain=ground(p),q={x:p.x,y:terrain.y,z:p.z,radius:r};
   if(terrain.water||!['pub','beach'].includes(terrain.zone)||range(walk.move(q,q,r),q)>.013)return false;
   for(const list of [ignorePlayer?[]:[player],street.actors,rides,sim.others]){
     for(const other of list)if(!pair.includes(other)&&range(q,other)<6&&overlaps(q,other,.065))return false
   }
   return true
 };
 const put=(a,p,dt=0)=>{
   const q=ground(p),dx=p.x-a.x,dz=p.z-a.z;
   a.x=p.x;a.z=p.z;a.y=q.y;
   a.velocityX=dt?dx/dt:0;a.velocityZ=dt?dz/dt:0;
   if(dt)a.distance+=Math.hypot(dx,dz);
   if(Number.isFinite(p.yaw))a.yaw=p.yaw
 };
 function findSpot(p,r,origin,ignorePlayer=false){
   for(let i=0;i<130;i++){
    const d=.167*Math.sqrt(i),a=i*2.4,q={...p,x:p.x+Math.cos(a)*d,z:p.z+Math.sin(a)*d};
    if(origin&&range(q,origin)<.72||ground(q).zone!==ground(p).zone||!safe(q,r,ignorePlayer))continue;
    return q
   }
   return p
 }
 function locate(){
   const s=place[current().slot];dest=findSpot(s,.37);
   const offsetDog=current().slot==='pub'?pub(3.562,-17.06):v(dest.x+.18,dest.z-.91);
   dest.pup=findSpot(offsetDog,.289,dest);
 }
 function settle(){
   pass=null;put(man,dest);put(pup,dest.pup);pup.yaw=azimuth(pup,man);seated=current().slot==='beach'?1:0;
   pace=0;talk=0;focus=1;wave=0;slate.hidden=true;
 }
 function clock(){
   const s=current();
   $('day').textContent=s.button;$('day').title=s.clock+'  ·  按 N 切换时段';
 }
 function restore(saved,mode){
   state=ledger(saved);if(episodes[state.slot].light!==mode)state.slot=mode==='night'?3:mode==='day'?0:2;
   locate();settle();clock();paint(0)
 }
 function arrival(){
   const s=current().slot;
   const plan=s==='pub'?[pub(2.58,-15.53),pub(2.14,-16.27)]:[offset(man,.84,-1.97),offset(man,1.94,-.69),offset(man,1.4,1.54),offset(man,2.04,-.18)];
   for(const p of plan){
     if(safe(p,.375,true)&&range(p,pup)>.78&&range(p,man)>.78){
        const q={...p,y:ground(p).y};if(sim.clearLine(q,man,.09))return q
     }
   }
 }
 function shift(k){
   const previous=current().slot,wasPub=previous==='pub';
   if(!k)state.meet=false;
   state.slot=k;locate();clock();
   const next=current(),nowPub=next.slot==='pub';
   const jumpTime=wasPub!==nowPub||!!pass;
   if(jumpTime){
    // The player explicitly advanced several in-game hours. During that time
    // lapse the ONE party follows the door, marked crossing and ramp; the
    // accelerated leg is not drawn, and its capsules never sweep live cars.
    const west=walk.crossings[0],lane=x=>v(west.x+x*Math.cos(west.h),west.z-x*Math.sin(west.h));
    const road=[pub(2.61,-15.43),pub(1.1,-14.17),door,pub(-4.38,-14.17),pub(-5.76,1.55),lane(-25),lane(0),lane(35),v(11,-325),coast(21,-325),coast(13,-325)];
    const route=[v(man.x,man.z),...(wasPub?road:road.reverse()),dest];
    const chain=[0];
    for(let i=1;i<route.length;i++)chain[i]=chain[i-1]+range(route[i-1],route[i]);
    const show=player.mode==='foot'&&!ui.busy&&Math.min(range(player,man),range(player,dest))<52;
    pass={age:0,previous,show,route,chain,dx:pup.x-man.x,dz:pup.z-man.z};
    slate.firstElementChild.textContent=next.clock+'　'+next.button;
    slate.lastElementChild.textContent='老周和柯基  ·  '+next.label+'  /  '+next.verb;
    slate.style.opacity='0';slate.hidden=!show;
   }
   ui.subtitle(next.clock+'  ·  老周和柯基在'+next.label+(next.slot==='fish'?'钓鱼':next.slot==='beach'?'歇脚':''),3.1);
   return next.light
 }
 function lapse(dt){
   const q=pass;q.age+=dt;
   const fade=q.show?.3:.01,t=(q.age-fade)/.62;
   slate.style.opacity=String(smooth(Math.min(q.age/fade,(.62+2*fade-q.age)/fade)));
   if(t>0&&!q.inTransit){
     q.inTransit=true;
     for(const a of pair){
       const i=street.actors.indexOf(a);if(i!==-1)street.actors.splice(i,1);
       a.root.visible=false
     }
   }
   if(t>=0&&t<1){
     const d=smooth(t)*q.chain.at(-1);let i=1;
     while(i<q.chain.length-1&&q.chain[i]<d)i++;
     const a=q.route[i-1],b=q.route[i],f=(d-q.chain[i-1])/Math.max(.001,q.chain[i]-q.chain[i-1]);
     put(man,{x:blend(a.x,b.x,f),z:blend(a.z,b.z,f),yaw:azimuth(a,b)});
     const h=smooth(t);
     put(pup,{x:man.x+blend(q.dx,dest.pup.x-dest.x,h),z:man.z+blend(q.dz,dest.pup.z-dest.z,h)});
   }
   if(t>=1&&!q.arrived){
     q.arrived=true;locate();settle();pass=q;slate.hidden=!q.show;
     for(const a of pair)if(!street.actors.includes(a))street.actors.push(a)
   }
   if(q.age>=.62+2*fade){pass=null;slate.hidden=true}
 }
 function near(){
   if(!dest||pass||pace>.17||!canMeet()||range(man,player)>2.84||Math.abs(man.y-player.y)>.65)return false;
   return ground(player).zone===ground(man).zone&&sim.clearLine(player,man,.09)
 }
 function choose(page,s){
   if(!page||page==='bye')return;
   const valid=/^case[0-3]$/.test(page),slot=current().slot;
   let note='';
   if(page==='invite'||page==='cancel'){
     state.meet=page==='invite';if(!ui.visiting)commit()
   }
   if(valid&&ui.visiting)note='试玩不存档。正式漫游时再来坐坐。';
   if(valid&&!ui.visiting&&(state.gift===null||uncommitted)){
      const prior=read(),old=ledger(prior?.damao);
      if(old.gift!==null&&state.gift===null){
        state.gift=old.gift;
        if(Number.isSafeInteger(prior?.story?.cash)&&prior.story.cash>=0)s.cash=prior.story.cash
      }else{
        state.gift??=firstGift();
        const before=s.cash;
        s.cash=Math.min(9999999,s.cash+state.gift);
        // Save outcome + wallet in one write, even before the reader leaves
        // this panel. A failed write is not credited; retries reuse the draw.
        uncommitted=false;uncommitted=!commit();
        if(uncommitted){s.cash=before;note='本机暂时不能存档，未入账。恢复后再聊。'}
        else if(s.cash>before)note='老周：这杯咖啡算我的。　游戏金币 ＋'+(s.cash-before)+'　·　已入账'
      }
   }
   return lines(slot,state,page,note)
 }
 function step(a,p,rate,dt){
   const d=range(a,p);if(d<.01)return 0;
   const look=azimuth(a,p),k=Math.min(1,dt*rate/d),r=a===man?.34:.26;
   // If a player is standing on the dog's path, look a step ahead and
   // stay on one side of their shoes, rather than vibrating in place.
   const dir=a.veer||1,ahead=Math.min(.35,d);
   for(const e of [0,.52,-.52,.97,-.97,1.34,-1.34,1.63,-1.63,1.92,-1.92]){
     const turn=dir*e;
     if(ahead>d*k){
       const path=v(a.x-Math.sin(look+turn)*ahead,a.z-Math.cos(look+turn)*ahead);
       if(range(player,path)<r+.405)continue
     }
     const q=v(a.x-Math.sin(look+turn)*k*d,a.z-Math.cos(look+turn)*k*d);
     if(!safe(q,r)||range(q,a===man?pup:man)<.644)continue;
     if(turn!==0)a.veer=Math.sign(turn);
     a.yaw=arc(a.yaw,look+turn,1-Math.exp(-10*dt));
     put(a,q,dt);return d*k/dt
   }
   a.velocityX=a.velocityZ=0;return 0
 }
 function paint(dt){
   const distance=range(man,player);
   const visible=distance<79&&(!pass||!pass.inTransit||pass.arrived);
   cafe.visible=range(player,cafe.position)<92;
   man.root.visible=pup.root.visible=visible;
   if(!visible)return;
   for(const a of pair){
     a.root.position.set(a.x,a.y,a.z);a.root.rotation.y=a.yaw
   }
   const slot=pass&&!pass.arrived?pass.previous:current().slot;
   models.pose(dt,{time,slot,man,pup,pace,seated,talk,focus,wave});
 }
 function tick(dt){
   time+=dt;
   if(pass){lapse(dt);paint(dt);return}
   const slot=current().slot,chatting=street.speakerId==='damao',was=range(man,dest),nearby=range(man,player)<3.8;
   const sitting=slot==='beach'&&was<.05?1:0;
   seated=angle(seated,sitting,dt*1.44);
   let speed=0;
   if(!chatting&&was>.01&&seated<.03&&range(pup,man)<1.58){
     speed=step(man,dest,Math.min(1.45,.36+was*1.7),dt);
     if(!speed&&was>.28){tip+=dt;if(tip>.75){tip=0;locate()}}else tip=0
   }
   pace=blend(pace,speed,1-Math.exp(-13*dt));
   const moving=was>.05&&seated<.03;
   let target=was>.05?v(man.x+.18,man.z-.91):dest.pup;
   if(range(target,player)<.76)target=findSpot(target,.289,man);
   if(!moving||range(man,pup)>.589)step(pup,target,Math.min(2.02,.3+3.38*range(pup,target)),dt);
   const face=chatting||nearby;
   if(!moving)man.yaw=arc(man.yaw,face&&slot!=='beach'&&(chatting||slot!=='fish')?azimuth(man,player):dest.yaw,1-Math.exp(-4.5*dt));
   if(range(pup,target)<.06)pup.yaw=arc(pup.yaw,azimuth(pup,face?player:man)+.12*Math.sin(time*1.81),1-Math.exp(-5*dt));
   wave=blend(wave,face?1:0,1-Math.exp(-4*dt));
   talk=blend(talk,chatting?1:0,1-Math.exp(-10*dt));
   focus=blend(focus,moving||chatting?0:1,1-Math.exp(-6*dt));
   paint(dt)
 }
 function view(){
   const wide=camera.aspect>1.53&&innerHeight<520,sit=smooth(seated);
   const h=man.y+1.545-.415*sit;
   const eye=offset({...man,yaw:seated>.5?dest.yaw:azimuth(man,player)},.282,-1.635);
   camera.position.set(eye.x,h+.016,eye.z);
   const aim=offset({x:man.x,z:man.z,yaw:azimuth(eye,man)},wide?.558:0,0);
   camera.lookAt(aim.x,h-(wide?.082:.25),aim.z);
   camera.fov=wide?42:48;camera.updateProjectionMatrix()
 }
 function refresh(){
   chat.hidden=!near();
   if(!chat.hidden&&current().slot!=='pub'&&!street.nearby())$('interact').hidden=true
 }
 return {tick,near,view,refresh,clock,arrival,pin,restore,menu:()=>lines(current().slot,state),choose,
   snapshot:()=>({...state,gift:uncommitted?null:state.gift}),
   advance:()=>pass?current().light:shift((state.slot+1)%4),morning:()=>shift(0)}
}

