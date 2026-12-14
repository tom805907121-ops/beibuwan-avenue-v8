import * as T from 'three';
import {drinks} from './seven-room.js';
const $=id=>document.getElementById(id),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const az=(o,t)=>Math.atan2(o.x-t.x,o.z-t.z);
const add=(parent,tag,id,content)=>{const e=document.createElement(tag);e.id=id;e.hidden=true;e.innerHTML=content;parent.appendChild(e);return e};
export function sevenSession({walk,player,camera,avatar,ui,street,resetKeys,command,unlock,active,rotate}){
 const {merchant,items,seats,at}=walk.seven;
 let mode='',chair=null,selected=0,pack=[],time=0,opened=0,turn=0,swig=0,cup=-1,fov=0,receipt=false;
 const v3=(...v)=>new T.Vector3(...v);
 const start=add($('actions'),'button','sevenRest','坐下 G');
 const tray=add(document.body,'aside','sevenTray',
 '<header><b>七天便利店</b><span id="sevenMoney"></span></header><div id="sevenFlavors">'+
 drinks.map((d,i)=>'<button data-seven="'+(i+1)+'" aria-pressed="false"><i style="--liquid:#'+d.tint.toString(16).padStart(6,'0')+';--lid:#'+d.cap.toString(16).padStart(6,'0')+'"></i><span>'+d.name+'<small>'+(i+1)+'　/　'+d.ml+' mL</small></span><b>¥'+d.price+'</b></button>').join('')+
 '</div><p id="sevenNote" role="status"></p><footer><button data-seven="escape" id="sevenBack">返回</button><button class="sun" data-seven="e" id="sevenBuy"></button></footer>');
 const relax=add(document.body,'aside','sevenRelax','<div><small id="sevenMoment"></small><div id="sevenWords" role="status"></div></div><button data-seven="e" class="sun" id="sevenSip">喝一口 E</button><button data-seven="g">起身 G</button>');
 const choose=[...tray.querySelectorAll('button[data-seven]')].slice(0,4);
 start.onclick=()=>command('g');
 for(const btn of document.querySelectorAll('[data-seven]'))btn.onclick=()=>command(btn.dataset.seven);
 const inside=()=>walk.sample(player.x,player.z,player.y).zone==='seven';
 const dist=o=>Math.hypot(o.x-player.x,o.z-player.z);
 const nearest=()=>{const q=seats.reduce((a,b)=>dist(a)<dist(b)?a:b);return dist(q)<1.85?q:null};
 function hud(){
   const q=nearest();
   for(const key of ['ride','swap','crossT','goClub'])$(key).hidden=true;
   $('interact').hidden=false;$('interact').textContent='选饮料 E';
   $('mission').textContent=pack.length?'随身带着 '+drinks[pack[0]].name+(pack.length>1?' 等 '+pack.length+' 瓶':''):'七天 · 买杯冷饮';
   $('target').textContent=q?'窗边按 G 坐下，坐好后按 E 喝饮料':'朝落地窗走，靠近椅子按 G 休息';
   $('speed').textContent='';
 }
 function refresh(){
   const allowed=!mode&&inside()&&active();
   start.hidden=!allowed||!nearest();
   document.body.classList.toggle('sevenInside',allowed);
 }
 function enter(next){
   fov=camera.fov;turn=0;mode=next;opened=time;player.speed=0;resetKeys();
   $('settings').hidden=true;document.body.classList.add('sevenBusy');
   tray.hidden=mode!=='shop';relax.hidden=mode!=='rest';
 }
 function stop(){
   if(!mode)return;
   for(const item of items)item.visible=false;
   camera.fov=fov;camera.updateProjectionMatrix();chair=null;mode='';cup=-1;swig=0;
   document.body.classList.remove('sevenBusy');tray.hidden=relax.hidden=true;
   unlock();ui.save();
 }
 function showOrder(){
   const d=drinks[selected],lack=street.cash<d.price;
   choose.forEach((e,i)=>e.setAttribute('aria-pressed',String(i===selected)));
   $('sevenMoney').textContent='零钱 ¥'+street.cash;
   $('sevenNote').textContent=receipt?'已付 ¥'+d.price+'，'+d.name+' 放进包里了。':pack.length>=6?'包已满，先去窗边喝一瓶吧。':lack?'零钱不够，换一款试试。':'已选 '+d.name+' · '+d.ml+' mL';
   $('sevenBuy').textContent=receipt?'收好 E':'结账 ¥'+d.price+'　E';
   $('sevenBuy').disabled=!receipt&&(lack||pack.length>=6);
 }
 function arrange(){
   items.forEach((m,i)=>m.visible=i===cup);
   if(cup>=0)items[cup].position.set(.514,.954,chair.v+.175);
   $('sevenMoment').textContent='西湾街口   /   窗边 '+(seats.indexOf(chair)+1)+' 号';
   $('sevenWords').textContent=cup<0?'坐一会儿，看看街上的车来车往。':drinks[cup].name+' · 冰镇刚好';
   $('sevenSip').hidden=cup<0;
 }
 function dispatch(k){
   if(mode==='shop'){
     if(k==='escape'||k==='x'){stop();return}
     if('1234'.includes(k)&&k.length===1){selected=+k-1;receipt=false;showOrder();return}
     if(k==='arrowup'||k==='arrowdown'){selected=(selected+(k==='arrowup'?3:1))%4;receipt=false;showOrder();return}
     if(k==='e'||k==='enter'){
       if(receipt){stop();ui.subtitle('按 G 坐到窗边，按 E 喝饮料。',2.5);return}
       if(pack.length<6&&street.paySeven(drinks[selected].price)){
         pack.push(selected);receipt=true;opened=time;
       }
       showOrder()
     }
     return;
   }
   if(mode==='rest'){
     if(k==='g'||k==='escape'||k==='x'){stop();return}
     if(k==='e'&&!swig&&cup>=0){
       swig=1.9;pack.shift();ui.save();$('sevenSip').hidden=true;$('sevenWords').textContent=drinks[cup].note;
     }
     return;
   }
   if(!active()||!inside())return;
   if(k==='e'){receipt=false;enter('shop');showOrder()}
   if(k==='g'){
     chair=nearest();
     if(!chair){ui.subtitle('到落地窗旁的木椅边，按 G 坐下。');return}
     enter('rest');cup=pack[0]??-1;arrange();
   }
 }
 function tick(dt){
    time+=dt;
    if(dist(seats[1])<18){
      merchant.userData.pose(0,false,false,time);
      const talk=mode==='shop'&&time-opened<1.25;
      merchant.userData.speak(talk?.32:0,time,talk?Math.abs(Math.sin(time*11))*.41:0);
    }
    if(!mode)return;
    if(!inside()){stop();return}
    if(swig>0){
       if(swig>=.92&&swig-dt<.92)ui.cue?.('coffee');
       swig=Math.max(0,swig-dt);
       if(!swig){
         cup=pack[0]??-1;arrange();
         if(cup<0)$('sevenWords').textContent='喝完了。再坐会儿，还是去海边？'
       }
    }
 }
 function view(){
   const shop=mode==='shop',portrait=camera.aspect<1,wide=camera.aspect>1.96;
   const sign=chair&&chair.v>-5.8?-1:1;
   const a=shop?at(1.93,-8.18+turn):at(.99+turn,chair.v+sign*(wide?2.21:1.9));
   const b=shop?at(5.32,portrait?-9.25:-9.48):at(1.084,chair.v);
   const y=shop?1.79:1.63+.024*Math.sin(time*1.2);
   camera.position.set(a.x,y,a.z);camera.lookAt(b.x,shop?1.53:1.065,b.z);
   const target=shop?(portrait?77:52):portrait?72:57;
   if(camera.fov!==target){camera.fov=target;camera.updateProjectionMatrix()}
   return shop;
 }
 function pose(feet){
   const {pelvis,chest,neck,limbs}=avatar.userData.courtRig;
   const facing=at(0,chair.v),phase=swig>0?(1-swig/1.9):0;
   const lift=smooth((phase-.105)/.315)*smooth((.89-phase)/.29),breath=Math.sin(time*1.85);
   const tip=.92*smooth((phase-.34)/.15)*smooth((.66-phase)/.13);
   const reach=smooth(phase/.12)*smooth((1-phase)/.12);
   const H=cup<2?.178:.131;
   const bottom=v3(.175-.151*lift,.298+(.628-H*Math.cos(tip)-.298)*lift,-.606+(.448-H*Math.sin(tip))*lift);
   const centre=bottom.clone().add(v3(0,.48*H*Math.cos(tip),.48*H*Math.sin(tip)));
   avatar.position.set(chair.x,.30,chair.z);avatar.rotation.set(0,az(chair,facing),0);
   avatar.visible=true;feet.visible=false;
   pelvis.position.set(0,.546,0);pelvis.rotation.set(0,0,0);
   chest.rotation.set(-.063+.012*breath+.03*lift,0,0);neck.rotation.set(.03-.126*lift,.13*(1-lift)*Math.sin(time*.54),0);
   for(const l of limbs){
     const {side,thigh,calf,leg,arm,forearm,hand,grip,foot,sleeve}=l;
     thigh.rotation.set(1.5,-side*.12,0);calf.rotation.set(-1.5,0,0);leg.bend();foot.rotation.set(0,-side*.054,0);
     const right=side===1?reach:0;
     arm.rotation.set(.33,0,side*.105);forearm.rotation.set(1.19,0,-side*.152);
     hand.rotation.set(0,0,0);hand.visible=right<.56;grip.visible=right>=.56;
     if(right>0){
       // Two-bone contact solve: can rim meets mouth and fingers follow the can, not a timed pose.
       const localQ=chest.quaternion.clone().invert();
       const gripQ=new T.Quaternion().setFromEuler(new T.Euler(.32+tip*.49,.52,-Math.PI/2,'YXZ')).premultiply(localQ);
       const wrist=centre.clone().add(v3(.018,0,0)).applyQuaternion(localQ).add(v3(0,.01,.068).applyQuaternion(gripQ)).sub(arm.position);
       const a=forearm.position.length(),b=.273,d=clamp(wrist.length(),.001,a+b-.001);
       const along=wrist.clone().normalize(),proj=(a*a-b*b+d*d)/(2*d),pole=v3(.56,-1,.19);
       const elbow=pole.addScaledVector(along,-pole.dot(along)).normalize().multiplyScalar(Math.sqrt(Math.max(0,a*a-proj*proj))).addScaledVector(along,proj);
       const upperQ=new T.Quaternion().setFromUnitVectors(forearm.position.clone().normalize(),elbow.clone().normalize());
       const lowerQ=new T.Quaternion().setFromUnitVectors(v3(0,-1,0),wrist.sub(elbow).normalize());
       arm.quaternion.slerp(upperQ,right);forearm.quaternion.slerp(upperQ.invert().multiply(lowerQ),right);
       grip.quaternion.copy(lowerQ.invert()).multiply(gripQ);
       grip.position.set(0,-b,0).sub(v3(0,.01,.068).applyQuaternion(grip.quaternion));
     }
     sleeve.bend()
   }
   if(cup>=0){
      const m=items[cup];
      m.position.set(chair.u+bottom.z,.656+bottom.y,chair.v+bottom.x);
      m.rotation.z=-tip;
   }
 }
 function exitPath(){
   const [u,v]=walk.local(player.x,player.z);
   return v< -9.2?[at(2.25,-9.97)]:[at(2.32,v),at(2.32,-9.97)];
 }
 return {dispatch,hud,refresh,pose,view,tick,exitPath,reset:stop,
   get busy(){return !!mode},get seated(){return mode==='rest'},
   drag(dx){turn=clamp(turn+dx*.003,-.72,1.24)},
   snapshot:()=>({pack:[...pack]}),restore(value){pack=Array.isArray(value?.pack)?value.pack.filter(i=>Number.isInteger(i)&&drinks[i]).slice(0,6):[]}
 };
}
