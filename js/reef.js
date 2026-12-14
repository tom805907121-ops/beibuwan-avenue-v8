import * as T from 'three';
import {V,clamp,waterPaint} from './reef-core.js';
import {habitat,sites} from './reef-habitat.js';
import {life} from './reef-life.js';
const {sin,cos,abs,min,max,hypot,atan2,exp}=Math,$=id=>document.getElementById(id);
const chooseKey='xiwan8previewA.reef-log.1';
const mk=(tag,id,html,parent=document.body)=>{
 const el=document.createElement(tag);el.id=id;el.innerHTML=html;parent.append(el);return el
};
const text=(id,s)=>{const e=$(id);if(e.textContent!==s)e.textContent=s};
function lightbox(){
 const el=mk('aside','reefSelect',
   '<div><header><div><small>XI WAN　 /　 南洋潜旅</small><h2>今天去哪里潜水？</h2></div><button id="reefCancel" aria-label="关闭">返回</button></header>'+
   '<div id="reefCards">'+sites.map((s,i)=>'<button data-site="'+i+'"><small>0'+(i+1)+'　'+s.en+'</small><strong>'+s.title+'</strong><b>'+s.kind+'　↗</b><p>'+s.blurb+'</p></button>').join('')+'</div>'+
   '<p>菲律宾生态灵感 · 虚构潜点，非西湾实景。仅观察，不触碰或追逐。</p><div id="reefCollection"></div></div>');
 el.hidden=true;return el
}
function dashboard(){
 const h=mk('aside','reefDive',
  '<header><div><small id="reefMeta"></small><strong id="reefTitle"></strong><span id="reefDepth"></span></div>'+
  '<nav><button id="reefLens">换视角 C</button><button id="reefMap">换潜点</button><button id="reefLeave">返回西湾 X</button></nav></header>'+
  '<div id="reefStops"></div>'+
  '<div id="reefAim"></div><div id="reefCaption" role="status"></div>'+
  '<footer><div id="reefLog"><small id="reefScore"></small><strong id="reefNote"></strong></div><div id="reefButtons">'+
    '<button id="reefNext">下一站 F</button><button class="sun" id="reefRecord">记录 E</button></div></footer>'+
  '<div id="reefControl">WASD 游动　拖动环顾　Z 下潜　空格上浮　1–4 观察点　C 切换视角　X 返回</div>'+
  '<div id="reefStick"><i></i></div><div id="reefButtonsV"><button data-vertical=" ">↑ 上浮</button><button data-vertical="z">↓ 下潜</button></div>'+
  '<div id="reefFade"></div>');
 h.hidden=true;return h
}
export function islandTrip({renderer,makeHero,soundtrack,ui,resetKeys,launchable,shore,landing}){
 const css=document.createElement('link');css.rel='stylesheet';css.href='./reef.css';document.head.append(css);
 const cover=mk('button','reefStart','菲律宾潜旅',$('cover').querySelector('main .row'));
 $('strand').after(cover);
 const fromMap=mk('button','reefAtlas','菲律宾潜旅　↗',$('atlas').querySelector('article .row'));
 const fromShore=mk('button','reefShore','南洋潜旅　↗');fromShore.hidden=true;
 const menu=lightbox(),hud=dashboard(),seen=new Set();
 try{for(const k of JSON.parse(localStorage.getItem(chooseKey)||'[]'))if(Number.isInteger(k)&&k>=0&&k<8)seen.add(k)}catch{}
 const worlds=[],cam=new T.PerspectiveCamera(60,1,.034,100);
 const player=V(),cameraTarget=V(),keys=new Set(),pad={x:0,z:0};
 let current=null,avatar,selected=0,index=0,yaw=0,pitch=.18,look=true,focus=false,t=0,pose=0,cycle=0,swim=0,vel=0,
   timer=0,notice=0,canRecord=false,tt=0,contact,fx=0;
 const hint=(s,seconds=2.2)=>{text('reefCaption',s);notice=t+seconds};
 const paused=()=>!!current||!menu.hidden;
 function reset(){
   keys.clear();pad.x=pad.z=0;contact=null;$('reefStick').firstElementChild.style.transform='none';
   resetKeys()
 }
 function menuOpen(){
    if(!current&&!launchable())return;
    reset();menu.hidden=false;$('atlas').hidden=true;fromShore.hidden=true;
    document.body.classList.add('reefSelecting');$('reefCollection').textContent='观察簿　'+seen.size+' / 8　'+(seen.size?sites.flatMap((s,j)=>s.marks.map((m,k)=>seen.has(j*4+k)?m[0]:null)).filter(Boolean).join(' · '):'按 E 记录见过的生物');
 }
 function menuClose(){
    menu.hidden=true;document.body.classList.remove('reefSelecting');reset()
 }
 function exit(){
    menuClose();hud.hidden=true;document.body.classList.remove('reefPlaying');current=null;
    fx=0;reset();landing();ui.cue?.('shallows')
 }
 const stops=()=>{const a=current.terrain.marks;
   $('reefStops').innerHTML=a.map((m,j)=>'<button data-mark="'+j+'" aria-pressed="'+(j===index)+'"><span>'+(seen.has(m.key)?'✓':'0'+(j+1))+'</span> '+m.name+'</button>').join('');
   for(const btn of $('reefStops').children)btn.onclick=()=>go(+btn.dataset.mark)
 };
 function start(i){
   menuClose();soundtrack.start();ui.stopVoice?.();ui.cue?.('plunge');
   if(!worlds[i]){
      const scene=new T.Scene(),art=waterPaint(scene,i===1),terrain=habitat(scene,art,i),animals=life(scene,art,terrain);
      worlds[i]={scene,art,terrain,animals}
   }
   if(!avatar)avatar=makeHero();
   current=worlds[i];current.scene.add(avatar);selected=i;
   document.body.classList.add('reefPlaying');hud.hidden=false;fromShore.hidden=true;
   text('reefMeta','虚构潜旅　/　'+sites[i].en);
   text('reefTitle',sites[i].title+' · '+sites[i].kind);
   timer=t=tt=pose=swim=vel=cycle=0;turnTo(0,false);
   if(!i){
     // Three-quarter approach through the cleaner central sand lane.
     player.set(0,-2.73,5.26);pitch=.201;look=false
   }else{player.set(-2,-3.73,5.45);pitch=.414;look=false}
   hint('按 1–4 看特写，或直接游过去。',2.9)
 }
 function turnTo(j,locked=true){
   const m=current.terrain.marks[j];index=j;focus=locked;look=locked;tt=0;fx=.48;
   player.copy(m.pos);player.z+=m.range;player.y+=m.range*m.pitch;
   player.y=max(player.y,current.terrain.floor(player.x,player.z)+.46);
   pitch=atan2(player.y-m.pos.y,m.range);yaw=0;vel=swim=0;canRecord=false;reset();stops();
   if(locked)hint(m.name+'　/　'+sites[selected].kind,1.16);
 }
 function go(j){turnTo((j+4)%4)}
 function record(){
   if(!canRecord){hint('先靠近并让它进入画面，或点左侧观察点。');return}
   const m=current.terrain.marks[index];
   if(seen.has(m.key)){hint(m.name+' 已记在观察簿里。');return}
   seen.add(m.key);try{localStorage.setItem(chooseKey,JSON.stringify([...seen]))}catch{}
   stops();ui.cue?.('shutter');hint(seen.size===8?'观察簿完成 · 8 种生物都见到了！':m.name+'　已记录　'+seen.size+' / 8',2.53)
 }
 function key(k){
   if(!menu.hidden){
     if(k==='1'||k==='2')start(+k-1);
     else if(k==='escape'||k==='x'||k==='tab')menuClose();
     return
   }
   if(!current)return;
   if(k==='x'||k==='escape'){exit();return}
   if(k==='f')go(index+1);
   else if(k==='e')record();
   else if(k==='c'){look=!look;focus=false;hint(look?'第一视角':'跟随阿桂',1.1)}
   else if(k==='m')soundtrack.toggle('mute');
   else if(k==='tab'||k==='l')menuOpen();
   else if(/^[1234]$/.test(k))go(+k-1)
 }
 cover.onclick=fromMap.onclick=fromShore.onclick=$('reefMap').onclick=menuOpen;
 $('reefNext').onclick=()=>key('f');$('reefLens').onclick=()=>key('c');$('reefRecord').onclick=record;$('reefLeave').onclick=exit;
 $('reefCancel').onclick=menuClose;
 for(const el of $('reefCards').children)el.onclick=()=>start(+el.dataset.site);
 for(const method of ['keydown','keyup'])window.addEventListener(method,e=>{
    if(!paused()||e.metaKey||e.ctrlKey||e.altKey)return;
    if(e.key==='Enter'&&e.target instanceof HTMLButtonElement)return;
    e.stopImmediatePropagation();e.preventDefault();
    const k=e.key.toLowerCase();
    if(method==='keyup')keys.delete(k);else if(!e.repeat){keys.add(k);key(k)}
 },true);
 window.addEventListener('blur',()=>{if(paused())reset()});
 const stick=$('reefStick');
 function hold(e){
   const b=stick.getBoundingClientRect(),x=(e.clientX-b.x-b.width*.5)/31,y=(b.y+b.height*.5-e.clientY)/31,d=max(1,hypot(x,y));
   pad.x=x/d;pad.z=y/d;stick.firstElementChild.style.transform='translate('+pad.x*28+'px,'+(-pad.z*28)+'px)'
 }
 stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);hold(e)};
 stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))hold(e)};
 stick.onlostpointercapture=()=>{pad.x=pad.z=0;stick.firstElementChild.style.transform='none'};
 for(const b of $('reefButtonsV').children){
   b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.vertical)};
   b.onlostpointercapture=()=>keys.delete(b.dataset.vertical)
 }
 hud.onpointerdown=e=>{if(e.target!==hud)return;contact={id:e.pointerId,x:e.clientX,y:e.clientY};hud.setPointerCapture(e.pointerId)};
 hud.onpointermove=e=>{
    if(contact?.id!==e.pointerId)return;
    const dx=e.clientX-contact.x,dy=e.clientY-contact.y;contact.x=e.clientX;contact.y=e.clientY;
    yaw-=dx*.0044;pitch=clamp(pitch+dy*.0039,-1.12,1.17)
 };
 hud.onlostpointercapture=e=>{if(e.pointerId===contact?.id)contact=null};
 function drive(dt){
   const {terrain}=current;
   const down=k=>keys.has(k)?1:0;
   const X=down('d')+down('arrowright')-down('a')-down('arrowleft')+pad.x,Z=down('w')+down('arrowup')-down('s')-down('arrowdown')+pad.z;
   yaw+=dt*1.65*(down('q')-down('r'));const dy=down(' ')-down('z');
   const len=max(1,hypot(X,Z)),mag=min(1,hypot(X,Z)),speed=keys.has('shift')?3.51:2.08;
   if((mag>.031||dy)&&focus){focus=false;hint('自由潜游',.86)}
   const vx=(X*cos(yaw)-Z*sin(yaw))/len,vz=(-X*sin(yaw)-Z*cos(yaw))/len;
   swim+=(speed*mag-swim)*(1-exp(-dt*8));vel+=(-dy*1.63-vel)*(1-exp(-dt*8));
   if(!focus){
     let x=clamp(player.x+dt*speed*vx,-11,11),z=clamp(player.z+dt*speed*vz,terrain.ash?-9.61:-14,9.1);
     const rad=look?.28:.8,clear=look?.44:1.08;
     let minY=terrain.bottom(x,z,rad)+clear;
     if(terrain.ash){
       const snake=terrain.marks[2].pos;
       // Keep a quiet exclusion zone around the banded krait and the offshore shark lane.
       if(hypot(x-snake.x,z-snake.z)<2.7){x=player.x;z=player.z;minY=terrain.bottom(x,z,rad)+clear}
     }
     if(minY-player.y<.43){player.x=x;player.z=z}
     const yMin=terrain.bottom(player.x,player.z,rad)+clear;
     player.y=clamp(max(yMin,player.y-dt*vel),-17,look?-.46:-1.32);
     if(mag&&minY-player.y>=.43&&t>notice)hint('礁石挡住了去路，先上浮一点。',1.61)
   }
   pose+=swim*dt;cycle+=dt*(.289+.31*swim+.19*abs(vel));
   avatar.visible=!look;
   if(!look){
     avatar.position.copy(player);avatar.position.y-=1.006;
     avatar.rotation.y=yaw;avatar.userData.pose(pose,swim>.04,false,t,swim);
     avatar.userData.swim({amount:1,depth:-player.y,vel,cycle},swim,t);
   }
 }
 function frame(dt){
   const {terrain,art,animals,scene}=current;
   const ar=innerWidth/innerHeight,coarse=ar<.94;
   cam.aspect=ar;cam.fov=(focus?(index===3?52:45):61)+(coarse?23:0);cam.updateProjectionMatrix();
   const ray=V(-sin(yaw)*cos(pitch),-sin(pitch),-cos(yaw)*cos(pitch));
   cam.position.copy(player);cameraTarget.copy(player).addScaledVector(ray,look?1:2.4);
   if(!look){
     cam.position.addScaledVector(ray,-3.42);cam.position.x+=.89*cos(yaw);cam.position.z-=.89*sin(yaw);cam.position.y+=.76;cam.position.y=min(-.27,max(cam.position.y,terrain.bottom(cam.position.x,cam.position.z,.12)+.32));
     cameraTarget.y+=.26
   }else cam.position.y+=sin(t*1.66)*.008;
   cam.lookAt(cameraTarget);
   // Free exploration discovers a closer subject automatically if it is actually in view.
   if(!focus){
     const gaze=cam.getWorldDirection(V());let candidate=-1,best=1.13;
     for(let j=0;j<4;j++){
       const p=terrain.marks[j],v=p.pos.clone().sub(cam.position),d=v.length();
       if(!animals.present(j,t)||d>p.range*1.7+2.67)continue;
       const a=gaze.dot(v.normalize()),score=(1-a)*4+d/(p.range+2.78);
       if(a>.81&&score<best){candidate=j;best=score}
     }
     if(candidate>=0&&candidate!==index){index=candidate;stops()}
   }
   const q=terrain.marks[index],d=q.pos.distanceTo(player);
   const los=q.pos.clone().sub(cam.position).normalize().dot(cam.getWorldDirection(V()));
   canRecord=(focus||animals.present(index,t))&&d<q.range*1.52+1.19&&los>.857;
   const gaze=focus&&index===3?tt+4.13:null;
   animals.tick(t,gaze);art.tick(t,cam);
   renderer.render(scene,cam);
   if(timer<t){
     timer=t+.085;
     text('reefDepth',(-player.y).toFixed(1)+' m');
     text('reefLens',look?'跟随 C':'第一视角 C');
     text('reefScore','观察簿　'+seen.size+' / 8　　'+q.name+'　'+d.toFixed(1)+' m');
     text('reefNote',canRecord?q.note:'向观察点游近，或点名称切到观测视角。');
     text('reefRecord',seen.has(q.key)?'已记录 ✓':'记录 E');
     $('reefRecord').classList.toggle('sun',canRecord&&!seen.has(q.key));
     $('reefAim').classList.toggle('ready',canRecord&&!seen.has(q.key));
   }
   if(t>notice)text('reefCaption','');
   fx=max(0,fx-dt);$('reefFade').style.opacity=String(fx*1.8);
   soundtrack.tick(dt,{mode:'dive',terrain:'water',zone:'sea',moving:swim>.15,stroke:cycle,speed:swim,shore:1})
 }
 function draw(dt){
   if(!current){fromShore.hidden=!menu.hidden||!shore();return !menu.hidden}
   if(!menu.hidden)return true;
   t+=dt;tt+=dt;
   drive(dt);frame(dt);return true
 }
 return {draw}
}
