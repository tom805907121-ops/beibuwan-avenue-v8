import {sidePair} from './side-pair.js';
import {coach,bindRacket,birdie} from './club-player.js';
import {walkToClub} from './club-path.js';
import {pages,relationship} from './club-story.js';
import {rally} from './rally.js';
import {azimuth,range,clamp} from './simulation.js';
const $=id=>document.getElementById(id);
const text=(id,str)=>{if($(id).textContent!==str)$(id).textContent=str};
export function buildClub({scene,world,player,street,avatar,ui,camera,sim,rides,reset}){
 const hall=world.hall,walk=world.walk,actors=street.actors;
 const {root,animate}=coach(),drawBird=birdie(hall.root);
 const npc={id:'alice',label:'Alice',external:true,still:true,rest:0,root,yaw:hall.heading+Math.PI, ...hall.coach};
 actors.push(npc);scene.add(root);root.visible=false;
 const practice=sidePair({hall,player,actors,scene,ui});
 const own=bindRacket(avatar),other=bindRacket(root);
 const panel=document.createElement('div');
 panel.id='court';panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');
 panel.setAttribute('aria-label','云飞羽毛球馆 · 星期四的约定');
 panel.innerHTML='<div id="court-top"><div><small>阿桂　/　云飞羽毛球馆　/　10 号场</small><b id="court-title"></b></div><button id="court-close">休息 Esc</button></div>'+
 '<article id="coach-talk"><h3>Alice <span>成人班助教 · 27 岁</span></h3><p id="line" aria-live="polite"></p><div id="replies" aria-label="阿桂的回答"></div></article>'+
 '<section id="playbar" hidden><div id="calls"><b id="call"></b><small id="combo"></small></div><div id="timing"><i id="node"></i></div><div id="stroke"><button id="hitLeft">← 左场 A</button><button id="hitCentre">回球　空格</button><button id="hitRight">右场 D →</button></div></section>'+
 '<article hidden id="memento"><small id="record"></small><h3 id="ending"></h3><p id="memory"></p><button id="keepsake">收好纪念卡 · 1</button></article>';
 document.body.append(panel);
 let dayBefore=null,endAt=0;
 let state=relationship(),mode='',match=null,frame=null,t=0,talkAt=0,dir=0,pace=0,lastX=0,side=0;
 const target={...hall.lobby,id:'club',label:'云飞羽毛球馆 · Alice'};
 const meet=()=>player.mode==='foot'&&walk.sample(player.x,player.z,player.y).zone==='club'&&range(player,hall.coach)<2.72&&sim.clearLine(player,hall.coach,.14);
 const lobby=()=>{
   Object.assign(player,hall.lobby,{mode:'foot',vehicleId:null,speed:0,yaw:azimuth(hall.lobby,hall.coach)});
   Object.assign(npc,hall.coach,{yaw:azimuth(hall.coach,hall.lobby)});
   frame=null;match=null;drawBird(null);own.show(false);other.show(false);reset()
 };
 function show(key){
   mode=key;panel.hidden=!key;
   document.body.classList.toggle('clubOpen',!!key);panel.classList.toggle('rally',key==='rally');
   $('coach-talk').hidden=key!=='talk';$('playbar').hidden=key!=='rally';$('memento').hidden=key!=='end';
   $('court-close').textContent=key==='rally'?'中场休息 Esc':'返回球馆 Esc';
   ui.stopVoice?.();ui.save();
 }
 function leave(){
   if(dayBefore){world.setTimeOfDay(dayBefore);dayBefore=null}
   const pause=mode==='rally'&&state.returns>0;
   show('');lobby();
   if(pause)ui.subtitle('保留了 '+state.returns+' 次回球。再和 Alice 说话就能继续。');
   else if(ui.visiting)ui.subtitle('沙滩试玩不写入正式存档');
 }
 function chat(key){
   state.page=key;show('talk');lobby();talkAt=t;
   const [title,words,answers]=pages[key];text('court-title',title);text('line',words);
   const row=$('replies');row.replaceChildren();
   answers.forEach(([label,k],i)=>{
     const button=document.createElement('button');button.dataset.choice=i+1;
     const index=document.createElement('i');index.textContent=i+1;
     button.append(index,(k==='play'&&state.returns?'继续 · 已接 '+state.returns+' 球':label));
     button.onclick=()=>action(String(i+1));row.append(button)
   });
   ui.voice?.('alice-'+key,words,'alice');
 }
 function finish(medal){
   state.medal=medal;const friends=medal==='friends';
   state.page=friends?'partners':'together';show('end');lobby();
   endAt=t;
   if(!friends){
      dayBefore=world.mode;
      if(world.mode!=='sunset')world.setTimeOfDay('sunset');
   }
   text('court-title',friends?'星期四的约定 · 终章':'星期日 · 西湾落日');
   text('record','阿桂 × Alice  /  云飞 10 号场   ·   最长连续 '+state.best+' 拍');
   text('ending',friends?'每周四，老地方':'恋人 · 两个人的西湾');
   const colour=medal==='blue'?'海蓝色':'晚霞橘';
   text('memory',friends?'Alice 把写着「阿桂」的场地预约单递给你。上面写着「周四，双打。输的人请咸柠茶。」以后你们还是球搭子。':'从红色步道走到潮水边，Alice 轻轻叫了声「阿桂」，把手递给了你。下次再约球，两支拍子都要缠上'+colour+'的手胶。');
   ui.cue?.('point');
 }
 function start(){
   show('rally');lastX=0;side=0;pace=0;
   match=rally(state.stage,state.returns,k=>{
     ui.cue?.(k);
     if(k==='hit'){
       const s=match.s;
       state.best=Math.max(s.best,state.best);
       state.returns=Math.min(s.goal-1,s.hits);ui.save()
     }
   });
   own.tint(state.medal);other.tint(state.medal);
   $('hitLeft').hidden=$('hitRight').hidden=!state.stage;
   $('hitCentre').hidden=!!state.stage;
   frame=match.scene();places();reset();score()
 }
 function action(k){
   if(!mode)return;
   if(k==='escape'){leave();return}
   if(mode==='rally'){
     if(['a','arrowleft'].includes(k))match.swing(-1);
     if(['d','arrowright'].includes(k))match.swing(1);
     if(k===' ')match.swing(0);
     return;
   }
   if(!['1','2','3','4'].includes(k))return;
   if(mode==='end'){if(k==='1')leave();return}
   const choice=pages[state.page][2][Number(k)-1]?.[1];if(!choice)return;
   if(choice==='leave')leave();
   else if(choice==='play')start();
   else if(['blue','orange','friends'].includes(choice))finish(choice);
   else chat(choice)
 }
 function score(){
   const s=match.s,u=clamp(s.t/s.duration,0,1),incoming=s.phase==='receive',sweet=incoming&&u>=.55&&!s.confirmed;
   const prompt=s.aim===-1?'← 左场':s.aim===1?'右场 →':'回球';
   let label=s.phase==='ready'?'跟着球，等圆点进青色区':s.phase==='drop'?'再来，分数保留':s.phase==='finish'?'合练完成！':s.phase==='return'?'好球！':sweet?'现在！ '+prompt:'准备 · '+prompt;
   if(s.flash>.1)label=s.feedback;
   text('court-title',['热身练习','左右调动','九球挑战'][s.stage]+'　'+s.hits+' / '+s.goal);
   text('call',label);text('combo','连拍 '+s.streak+'  ·  最佳 '+Math.max(s.best,state.best));
   $('call').className=s.flash>.1?s.score>0?'success':'miss':'';
   $('node').style.left=(incoming?u*100:0)+'%';$('timing').classList.toggle('off',!incoming);
   for(const [id,n] of [['Left',-1],['Right',1],['Centre',0]])$('hit'+id).classList.toggle('ready',sweet&&s.aim===n);
 }
 function places(){
   Object.assign(player,hall.point(frame.hero,4.5),{speed:0,yaw:hall.heading});
   Object.assign(npc,hall.point(frame.alice,-4.5),{yaw:hall.heading+Math.PI});
   drawBird(frame)
 }
 function tick(dt,elapsed){
   t=elapsed;practice(dt,elapsed,mode);
   if(match){
     match.step(dt);frame=match.scene();
     if(match.s.phase==='done'){
       state.returns=0;
       if(state.stage===2){state.extra=Math.min(9999,state.extra+1);chat('extra')}
       else {state.stage++;chat(state.stage===1?'thanks':'open')}
     }else{
       side=clamp((frame.hero-lastX)/dt*.3,-1,1);lastX=frame.hero;
       dir=clamp((frame.alice-hall.frame(npc).x)/dt*.3,-1,1);pace+=Math.abs(dir)*dt*2.22;
       places();score()
     }
   }
   root.visible=range(player,npc)<65;
   const mark=hall.mark;
   mark.visible=root.visible&&!mode&&!ui.hideStoryMarker&&range(player,hall.coach)<27;
   if(mark.visible){mark.position.set(1.68,2.12+.075*Math.sin(t*3),8.12);mark.rotation.y=t*1.4}
   if(!root.visible)return;
   if(!mode)npc.yaw=meet()?azimuth(npc,player):hall.heading+Math.PI-.46;
   else if(!match)npc.yaw=azimuth(npc,hall.point(1.99,9.50));
   root.position.set(npc.x,npc.y+.014,npc.z);root.rotation.y=npc.yaw;
   const run=match?Math.abs(dir):0;
   root.userData.pose(pace,run>.08,false,t,run*2.28,0);
   animate(t,run,mode==='talk'&&(ui.speaking||t-talkAt<2.95),ui.voiceLevel?.('alice'),world.mode,mode==='end'&&!!dayBefore,mode==='talk'?state.page:'',t-talkAt,match?.s,still,match?frame:null);
   if(match)other.pose(frame.aliceSwing,-dir,t,match.s.phase==='receive'&&!match.s.confirmed?match.s.aim:0,-frame.alice)
 }
 // A short cutaway: present the two models by the tide without moving
 // their authoritative bodies, vehicles, street quest, or saved clock.
 function seaside(lateral,back,up){
   const z=-324,d=2.12,a=Math.PI/2+.242;
   const p={x:walk.shoreX(z)+d+Math.cos(a)*lateral+Math.sin(a)*back,z:z-Math.sin(a)*lateral+Math.cos(a)*back};
   p.y=walk.sample(p.x,p.z).y+up;return p
 }
 const still=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 // The keepsake starts wide, then holds a shared glance. No camera loop or
 // change to the pose/clock saved in the street. Reduced motion stays wide.
 const soften=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
 const look=v=>still?0:soften((v-1.23)/1.72)*(1-soften((v-5.98)/2.46));
 function pose(){
   if(mode==='end'&&dayBefore){
     const v=t-endAt;
     for(const who of [-1,1]){
       const model=who===1?root:avatar;
       const b=seaside(who*.307,0,.015),turn=look(v-(who>0?0:.21));
       model.position.set(b.x,b.y,b.z);model.rotation.set(0,Math.PI/2+.242+who*(.026+.183*turn),0);
       const {limbs,neck,chest}=model.userData.courtRig;
       const hold=limbs[who===1?0:1];
       chest.rotation.z=who*(.036-.02*turn);chest.rotation.y=who*(who===1?.485:.365)*turn;
       neck.rotation.y=who*((.17+.18*Math.sin(v*.97))*(1-turn)+(who===1?.878:.998)*turn);
       neck.rotation.x=(who*.091+.027*Math.sin(v*3.17))*turn;
       neck.rotation.z=(who===1?-.072:-.167)*turn;
       hold.arm.rotation.set(.04+.114*turn,0,-who*((who===1?.252:.179)-.054*turn));
       hold.forearm.rotation.set(.15+.059*turn,0,0);hold.sleeve.bend();
     }
     return
   }
   if(!match)return;
   avatar.rotation.set(0,hall.heading,0);avatar.position.set(player.x,player.y+.012,player.z);
   own.pose(frame.heroSwing,side,t,0,frame.hero)
 }
 function view(){
   const short=innerHeight<=510&&innerWidth>innerHeight,slim=camera.aspect<.81;
   if(mode==='end'&&dayBefore){
     const v=t-endAt;
     const close=look(v),gap=slim?4.5:3.61;
     const x=still?-.34:(-.54+.63*Math.sin(v*.19))*(1-close)-.066*close;
     const back=gap+((slim?2.78:short?Math.max(2.02,3.70/camera.aspect):1.53)-gap)*close;
     const from=seaside(x,back,still?1.60:1.57+.069*Math.cos(v*.37));
     // A landscape phone has a right-hand chapter card. Work in the camera
     // plane so both faces stay in the clear portion at every viewport ratio.
     const rotate=short?Math.atan((.5-.214)*2*camera.aspect*Math.tan(Math.PI/8)):0;
     const lateral=short?x+back*Math.tan(Math.atan2(-x,back)+rotate):0;
     const to=seaside(lateral,0,slim?.98+.28*close:short?1.495:1.13+.312*close);
     if(short)to.y=seaside(0,0,1.495).y;
     camera.fov=slim?48:45;camera.updateProjectionMatrix();camera.position.set(from.x,from.y,from.z);camera.lookAt(to.x,to.y,to.z);
     return false
   }
   const angle=match?clamp(2*Math.atan(.404/Math.max(.32,camera.aspect))*180/Math.PI,short?54:49,102):slim?51:34;
   if(camera.fov!==angle){camera.fov=angle;camera.updateProjectionMatrix()}
   const from=match?hall.point(0,9.95,short?3.76:slim?3.93:3.31):hall.point(2.23,slim?10.29:9.84,1.563);
   const to=match?hall.point(0,1.2,short?-.85:slim?.97:Math.min(.85,.51+(innerHeight-720)*.001)):hall.point(1.68+(short?.45:slim?.095:0),8.12,short?1.4:slim?1.214:1.29);
   camera.position.set(from.x,from.y,from.z);camera.lookAt(to.x,to.y,to.z);
   return !match
 }
 for(const [name,k] of [['Left','a'],['Right','d'],['Centre',' ']])$('hit'+name).onclick=()=>action(k);
 $('court-close').onclick=leave;$('keepsake').onclick=leave;
 return {tick,pose,view,action,target,
   begin(){if(meet())chat(state.page)},route(leaving){return walkToClub({hall,player,walk,street,sim,rides},leaving)},
   get clock(){return dayBefore||world.mode},
   get shoreline(){return mode==='end'&&!!dayBefore},
   get active(){return !!mode},get near(){return !mode&&meet()},get finished(){return !!state.medal},
   get label(){return state.medal?state.medal==='friends'?'球友 · 周四加练':'恋人 · 周四加练':state.stage?'星期四的约定 · 续章':'星期四的约定'},
   get inHall(){return walk.sample(player.x,player.z,player.y).zone==='club'},
   get local(){const p=hall.frame(player);return p.x> -13&&p.x<39&&p.z> -11&&p.z<19.7},
   snapshot(){return {...state}},restore(data){state=relationship(data||{})}
 }
}
