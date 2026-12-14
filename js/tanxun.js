// Taproom transaction and table service. No ability reward attaches to alcohol.
import * as T from 'three';
import {taps,spout,menuDate,mark} from './tap-list.js';
import {board,oldSlots,satchel} from './tanxun-room.js';
import {dispatchNote,dispatchLog} from './last-order.js';
const $=k=>document.getElementById(k),clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const v3=(...v)=>new T.Vector3(...v);
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const az=(o,t)=>Math.atan2(o.x-t.x,o.z-t.z);
function uiNode(parent,tag,id,html){const o=document.createElement(tag);o.id=id;o.innerHTML=html;o.hidden=true;parent.append(o);return o}
export function pubSession({walk,player,camera,avatar,ui,street,resetKeys,command,unlock,active,track,guideTo,morning}){
 const {at,tap,glass,seats,barback,keepsakes,door}=walk.pub;
 const bag=satchel(avatar);
 let mode='',chair=null,turn=0,swig=0,cup=-1,selected=oldSlots,time=0,pour=0,span=1,fov=50,tasted=0,after=false,serve='',last=false,finished=false,held=-1;
 const inside=()=>walk.sample(player.x,player.z,player.y).zone==='pub';
 const dist=p=>Math.hypot(p.x-player.x,p.z-player.z);
 const nearest=()=>seats.reduce((a,b)=>dist(a)<dist(b)?a:b);
 const seatBtn=uiNode($('actions'),'button','pubChair','去窗边 G');
 const ordersBtn=uiNode($('task'),'button','pubOrders','跑单簿 B');
 const restBtn=uiNode($('actions'),'button','pubFinish','收工休息');
 const listCard=(d,i)=>'<button data-pub="'+(i+1)+'" aria-pressed="false" aria-label="'+mark(d.number)+' '+d.name+' · '+d.brand+' · '+d.kind+' · ABV '+d.abv+' · 游戏试饮 ¥'+d.price+'"'+(d.recent?' class="tx-recent"':'')+'><em>'+mark(d.number)+'</em><span>'+d.short+'<small>'+d.abv+(d.recent?' · 新':'')+'</small></span><b>'+d.price+'</b></button>';
 const menu=uiNode(document.body,'aside','pubList','<div class="tx-cap">探寻 · 金海湾打酒站 <span id="pubCash"></span></div><h2>朱院长 · 酒单 <time datetime="2026-12-13">'+menuDate+'</time></h2><div class="tx-sub"><span>游戏试饮价　/　虚拟零钱</span><button id="pubBoard" data-pub="board">看完整酒单 ↗</button></div><div id="pubTaps">'+taps.map(listCard).join('')+'</div><button id="pubSoda" data-pub="soda">另备 · 0.0% 青柠海盐苏打　¥2</button><div id="pubRates"></div><div id="pubDetail" role="status"></div><div class="tx-foot"><button data-pub="escape">返回</button><button data-pub="b">跑单簿</button><button id="pubBuy" data-pub="e"></button></div>');
 const blackboard=uiNode(document.body,'aside','pubChalk','<header>探寻·精酿酒馆（金海湾打酒站） · '+menuDate+' <button data-pub="board">收起 Esc</button></header><div id="txFrame"></div><small>各酒头按小程序排列。省略号沿用原酒单。点单面板仅显示游戏试饮价，不是门店售价。</small>');
 $('txFrame').append(walk.pub.rail.art);
 const lounge=uiNode(document.body,'aside','pubSeat','<div><small id="pubWhere"></small><div id="pubMood" role="status"></div></div><button id="pubSip" data-pub="e">尝一口 E</button><button data-pub="g">起身 G</button>');
 const bill=uiNode(document.body,'aside','pubLog','<div class="tx-cap">西湾跑单簿 <span id="pubTotal"></span></div><h2 id="pubChapter"></h2><p id="pubBrief"></p><div id="pubSteps"></div><div id="pubMsg"></div><div class="tx-foot"><button data-pub="escape">返回</button><button data-pub="pub">标记酒馆</button><button id="pubFocus" data-pub="e">跟随订单 E</button></div>');
 seatBtn.onclick=()=>command('g');ordersBtn.onclick=()=>command('b');restBtn.onclick=()=>command('rest');
 for(const b of document.querySelectorAll('[data-pub]'))b.onclick=()=>command(b.dataset.pub);
 const list=Array.from($('pubTaps').children),dialogue=()=>street.rounds>=7?'天气要转凉了，忙完最后一趟就歇会儿。':street.rounds>=3?'你来啦。苏婆婆的纸燕和林奶奶的白鹭，我都贴上墙了。':street.rounds===2?'纸燕收到啦。林奶奶说，还差一张白鹭照片。':street.rounds?'顾姨拿到水杯了吗？今天的麦香刚好。':'没带零钱？先去陈姨那儿拿餐，慢慢送，不赶时间。';
 function enter(next){
  if(!mode){fov=camera.fov;turn=0}
  mode=next;player.speed=0;resetKeys();$('settings').hidden=true;
  document.body.classList.add('pubBusy');menu.hidden=next!=='shop';lounge.hidden=next!=='seat';bill.hidden=next!=='log';
 }
 function stop(){
  if(!mode)return;mode='';camera.fov=fov;camera.updateProjectionMatrix();document.body.classList.remove('pubBusy');
  blackboard.hidden=menu.hidden=lounge.hidden=bill.hidden=true;tap.visible=false;glass.q.visible=false;
  chair=null;cup=-1;swig=0;pour=0;finished=false;unlock();ui.save();
 }
 function tickets(){
   enter('log');const i=street.rounds,t=dispatchNote({round:i,carrying:street.bag}),taking=street.bag,arr=dispatchLog(i);
   $('pubTotal').textContent='已送 '+i+' 单 · ¥'+street.cash;
   $('pubChapter').textContent=t.active?t.title:'沿海续单';
   $('pubBrief').textContent=taking?'已取餐 · '+(t.active?t.food+' → '+t.where:street.objective)+'。到身边停好车，按 E 交餐。':'去表妹便利店找陈姨，按 E 进店，再按 E 取餐。送达才收钱，不限时。';
   $('pubSteps').innerHTML=arr.map((p,j)=>'<div class="'+(j===i?'on':j<i?'done':'')+'"><i>'+(j<i?'✓':'0'+(j+1))+'</i><strong>'+p.title+'</strong><span>'+p.food+' · '+p.where.split(' · ')[0]+'</span><b>¥'+p.pay+'</b></div>').join('');
   $('pubMsg').textContent=i>=3?'朱院长：贴纸墙上的两只鸟，就等你来看看。':i===2?'纸燕已经挂好。把柠檬茶送到文化园，就能带回白鹭照片。':'路上不抢时间。跑满三单，酒馆墙上会多两张纪念画。';
   $('pubFocus').textContent=taking?'跟踪送达 E':'去找陈姨 E';
 }
 function choose(){
  const d=board[selected],lack=d.price>street.cash;
  $('pubCash').textContent='零钱 ¥'+street.cash;
  list.forEach((b,i)=>{b.setAttribute('aria-pressed',String(i+oldSlots===selected));b.disabled=held>=0});
  $('pubSoda').disabled=held>=0;$('pubSoda').setAttribute('aria-pressed',String(selected===7));
  $('pubBoard').disabled=!!pour;
  const desc=[d.brand,d.kind===d.name?'':d.kind,d.abv&&('ABV '+d.abv)].filter(Boolean).join(' · ');
  const detail=$('pubRates');
  detail.textContent=(d.number?mark(d.number)+'　':'')+d.name+(d.recent?'　最近更新':'')+'\n'+desc;
  if(!d.number&&selected!==7)detail.textContent+='　·　旧版已付款的留杯';
  $('pubDetail').textContent=held>=0?(pour?'朱院长正在接杯…':'已付清。去窗边坐坐吧。'):(lack?'还差 ¥'+(d.price-street.cash)+'，可去找陈姨送餐。':d.alcohol?'试饮后步行，或收工到次日。':'无酒精 · 0.0%');
  $('pubBuy').disabled=!!pour||held<0&&lack;
  $('pubBuy').textContent=held>=0?(pour?'接杯中':'去窗边 E'):'试饮 ¥'+d.price+' E';
 }
 function showBar(){
  enter('shop');if(held>=0)selected=held;
  if(selected<oldSlots&&held<0&&selected!==7)selected=oldSlots;
  choose();
  if(selected>=oldSlots)list[selected-oldSlots].scrollIntoView({block:'nearest'});
 }
 function occupy(){
  chair=nearest();enter('seat');cup=held;finished=false;
  $('pubWhere').textContent='探寻  /  窗边 '+(seats.indexOf(chair)+1)+' 号　·　灯下潮汐';
  $('pubMood').textContent=cup<0?'听会儿琴，看看街上的车。':board[cup].name+' · '+board[cup].flavour;
  $('pubSip').hidden=cup<0;
 }
 // A short walk through the same collision grid as normal play; manual input interrupts.
 function route(goal){
   const [u,v]=walk.local(player.x,player.z),q=at(u,v),cells=[q,goal];
   const clear=(a,b)=>{let m=walk.move(a,b,.348);return !m.blocked&&Math.hypot(m.x-b.x,m.z-b.z)<.035};
   if(clear(q,goal))return [goal];
   for(const x of [1.94,2.085,3.05,4.28,4.75,5.42,6.06,7.86]){
    for(const z of [-12.49,-14.17,-15.86,-17.46,-17.91,-18.01,-19.35]){
     let p=at(x,z);if(clear(p,p))cells.push(p)
    }
   }
   let queue=[0],from=new Map([[0,0]]);
   for(let k of queue){
    if(k===1)break;
    for(let j=1;j<cells.length;j++)if(!from.has(j)&&clear(cells[k],cells[j])){from.set(j,k);queue.push(j)}
   }
   if(!from.has(1))return [];
   let path=[];for(let k=1;k;k=from.get(k))path.unshift(cells[k]);return path
 }
 function trip(kind){
   if(kind==='seat'&&dist(nearest())<1.57)return occupy();
   const goal=kind==='seat'?at(2.097,nearest().v):at(4.29,-14.46);
   if(kind==='shop'&&dist(goal)<2.82)return showBar();
   const path=route(goal);
   if(!path.length){ui.subtitle('前面有桌椅，绕到过道再试。');return}
   serve=kind;guideTo(path);
 }
 function dispatch(k){
   if(mode==='log'){
    if(['escape','x','b'].includes(k))stop();
    else if(k==='pub'||k==='e'||k==='enter'){
     const back=inside();stop();const pub=k==='pub';
     if(!pub)street.focusOrder();track(pub?{...at(-1.68,door),label:'探寻精酿酒馆'}:null);
     ui.subtitle(back?'按 X 走出酒馆，再跟随地图标记。':pub?'探寻已标记，位于游戏街区七天便利店旁。':street.bag?'按雷达金色标记送达，停车后 E 交餐。':'按雷达去表妹便利店，向陈姨取餐。',3.42);
    }
    return
   }
   if(mode==='shop'){
    if(!blackboard.hidden){
      if(k==='board'||k==='escape'||k==='x'){blackboard.hidden=true;menu.hidden=false}
      return
    }
    if(k==='escape'||k==='x'){stop();return}
    if(pour)return;
    if(k==='board'){blackboard.hidden=false;menu.hidden=true;return}
    if(k==='b'){tickets();return}
    if(held<0&&k==='soda'){selected=7;choose();return}
    if(held<0&&/^(?:[1-9]|1[0-5])$/.test(k)){selected=oldSlots + Number(k)-1;choose();list[selected-oldSlots].scrollIntoView({block:'nearest'});return}
    if(held<0&&['arrowup','arrowdown','arrowleft','arrowright'].includes(k)){
      const delta={arrowup:-1,arrowdown:1,arrowleft:-5,arrowright:5}[k];
      const i=selected>=oldSlots?selected-oldSlots:0;
      selected=oldSlots+(i+delta+taps.length)%taps.length;
      choose();list[selected-oldSlots].scrollIntoView({block:'nearest'});return
    }
    if(k==='e'||k==='enter'){
      if(held>=0){stop();trip('seat');return}
      if(street.payPub(board[selected].price)){
        held=selected;const number=board[selected].number;
        span=number?3.34+Math.abs(spout(number).z+14.635)*.46:.73;
        pour=span;ui.save()
      }
      choose()
    }
    return
   }
   if(mode==='seat'){
    if(swig)return;
    if(k==='g'||k==='escape'||k==='x'){stop();return}
    if(k==='e'&&cup>=0&&held>=0){
     swig=1.9;held=-1;tasted+=1;if(board[cup].alcohol)after=true;
     $('pubSip').hidden=true;$('pubMood').textContent=board[cup].taste;ui.save()
    }
    return
   }
   if(!active())return;
   if(k==='b'){tickets();return}
   if(k==='rest'&&after){after=false;morning();ui.subtitle('隔天清晨 · 又到送餐的时候了。');ui.save();return}
   if(!inside())return;
   if(k==='g')trip('seat');else if(k==='e')trip('shop')
 }
 function tick(dt){
   time+=dt;const here=inside();
   if(!here&&mode&&mode!=='log'){stop();return}
   if(serve&&!ui.guiding){
    const prev=serve;serve='';
    if(here&&dist(prev==='seat'?nearest():at(4.29,-14.46))<(prev==='seat'?1.58:.825))prev==='seat'?occupy():showBar()
   }
   if(dist(seats[1])<26){
    const atBar=mode==='shop'&&held>=0,number=atBar?board[held].number:0;
    const f=1-pour/span;
    barback(time,mode==='shop',atBar&&number?{fraction:f,item:held,tap:number}:null);
    keepsakes[0].visible=street.rounds>=2;keepsakes[1].visible=street.rounds>=3;
    if(atBar){
     if(!number){glass.set(held,1,time);glass.q.position.set(6.57,1.123,-14.94);glass.q.rotation.set(0,0,0);tap.visible=false}
     if(pour){
       if(number&&f<.3&&f+dt/span>=.3)ui.cue?.('pour');
       pour=Math.max(0,pour-dt);
       if(!pour){ui.cue?.('cup-rest');choose()}
     }
    }else if(mode!=='seat')glass.q.visible=tap.visible=false;
   }
   if(here&&!last)ui.subtitle('朱院长：'+dialogue(),3.4);last=here;
   if(swig>0){if(swig>=.91&&swig-dt<.91)ui.cue?.('coffee');swig=Math.max(0,swig-dt);if(!swig){ui.cue?.('cup-rest');finished=true;$('pubMood').textContent=after?'放下杯子。今晚步行，或选「收工休息」到次日。':'杯子放回桌上。起身 G，按 X 出门。'}}
 }
 function view(){
   const shop=mode==='shop',portrait=camera.aspect<1;
   if(mode==='log')return true;
   const sign=chair&&chair.v> -18?-1:1;

   const s=barback.state,f=s.fraction;
   const aspect=camera.aspect,tight=aspect<1.29;
   // Keep an unobstructed insert of the actual tap and fingers, even for positions 1 and 15.
   if(shop&&s.serving&&f>=.27&&f<.587){
     const sp=spout(s.number),delta=portrait?.00:-.207;
     const a=at(7.975,sp.z+.68),b=at(8.208+delta,sp.z);
     camera.position.set(a.x,1.776,a.z);
     camera.lookAt(b.x,portrait?1.167:1.456,b.z);
     const lens=portrait?63:44;
     if(camera.fov!==lens){camera.fov=lens;camera.updateProjectionMatrix()}
     return true
   }
   const focal= Math.max(-16.228,s.z);
   const a=shop?at(5.028-.26*s.wide,focal+.25+turn):at(1.04+turn,chair.v+sign*1.853);
   const b=shop?at(7.215,s.z-(portrait?0:Math.min(aspect*.402,.944))):at(1.08,chair.v);
   camera.position.set(a.x,shop?1.796:1.638,a.z);camera.lookAt(b.x,shop?(portrait?.746:1.673):1.186,b.z);
   const target=shop?(portrait?66:tight?44:39)+1.85*s.wide:portrait?72:56;
   if(camera.fov!==target){camera.fov=target;camera.updateProjectionMatrix()}return shop;
 }
 function hud(){
   for(const k of ['ride','swap','crossT','goClub'])$(k).hidden=true;
   $('interact').hidden=false;$('interact').textContent=held>=0?'查看订单 E':'找朱院长 E';
   $('mission').textContent=held>=0?'窗边留了杯 '+board[held].name:'探寻精酿酒馆 · 朱院长';
   $('target').textContent=ui.guiding?'沿过道行走，方向键可接管':'E 看酒单 · G 坐窗边 · X 出门';
   $('speed').textContent='';
 }
 function refresh(){
   const ready=!mode&&active()&&!ui.busy,here=inside();
   bag.visible=!!street.bag&&!mode&&!here&&(player.mode==='bike'||player.mode==='foot'&&!document.body.classList.contains('inHall')&&!document.body.classList.contains('swimming')&&!document.body.classList.contains('lounging')&&!ui.seven?.seated);
   seatBtn.hidden=!ready||!here;ordersBtn.hidden=!ready;restBtn.hidden=!ready||!after;
   ordersBtn.textContent='跑单簿 '+Math.min(7,street.rounds)+'/7　B';
   document.body.classList.toggle('pubIn',here)
 }
 function pose(feet){
   const {pelvis,chest,neck,limbs}=avatar.userData.courtRig;
   const facing=at(0,chair.v),phase=swig>0?(1-swig/1.9):0;
   const lift=smooth((phase-.105)/.315)*smooth((.89-phase)/.29),breath=Math.sin(time*1.85);
   const tip=.92*smooth((phase-.34)/.15)*smooth((.66-phase)/.13);
   const reach=smooth(phase/.12)*smooth((1-phase)/.12);
   const H=.165;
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
       // Two-bone contact solve: glass rim meets mouth and fingers follow the glass, not a timed pose.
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
   if(cup<0)glass.q.visible=false;
   if(cup>=0){
      glass.set(cup,finished?0:1-smooth((phase-.37)/.33),time);const m=glass.q;
      m.position.set(chair.u+bottom.z,.656+bottom.y,chair.v+bottom.x);
      m.rotation.z=-tip;
   }
 }

 return {dispatch,view,tick,refresh,hud,pose,reset(){stop();serve=''},
  exitPath(){return route(at(1.26,door))},
  get busy(){return !!mode},get seated(){return mode==='seat'},get offDuty(){return after},
  drag(dx){turn=clamp(turn+dx*.003,-.575,.81)},
  snapshot(){return {held,tasted,after}},
  restore(q){held=Number.isInteger(q?.held)&&board[q.held]?q.held:-1;after=q?.after===true;tasted=Number.isInteger(q?.tasted)?clamp(q.tasted,0,99999):0}
 }
}
