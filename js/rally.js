// A cooperative badminton rally, not a score awarded by clicking a menu.
// One simulation clock governs shuttle, contact window, swing and landing.
import {clamp} from './simulation.js';
const smooth=u=>{u=clamp(u,0,1);return u*u*(3-2*u)};
const levels=[
 {goal:3,pattern:[-.93,1.21,.06,1.42,-1.4],flight:1.51},
 {goal:4,pattern:[1.29,-1.42,-.56,1.18,-1.13,.45],flight:1.34},
 {goal:9,pattern:[1.45,-1.53,-.43,1.62,.04,-1.43,1.45,-1.32],flight:1.20}
];
export function rally(stage,initial,feedback){
 const cfg=levels[stage],s={stage,goal:cfg.goal,hits:initial,streak:0,best:0,
   phase:'ready',attempt:0,t:0,duration:1.6,aim:0,dir:0,feedback:'',flash:0,score:0,miss:0,adaptive:0,repeat:0};
 let hero=0,alice=0,fromH=0,toH=0,fromA=0,toA=0,shuttle={};
 const f=t=>t%1,lerp=(a,b,u)=>a+(b-a)*u;
 function route() {
   const index=(s.attempt+stage)%cfg.pattern.length;
   fromH=hero;fromA=alice;
   toH=cfg.pattern[index];toA=0;
   s.aim=stage?([1,-1,-1,1,-1,1,1,-1][s.attempt%8]):0;
   s.dir=0;s.wrong=false;s.confirmed=false;s.attempt++;
   phase('receive',cfg.flight+s.adaptive);
   feedback('bird');
 }
 function phase(k,len){s.phase=k;s.t=0;s.duration=len}
 function message(text,kind){s.feedback=text;s.score=kind;s.flash=1}
 function swing(dir=0) {
   if(s.phase!=='receive'||s.confirmed||s.repeat>0)return;
   s.repeat=.13;
   const at=s.t/s.duration;
   if(at<.55){
     message('还早一点，等球进青色区',-1);feedback('air');return;
   }
   s.dir=dir;s.confirmed=true;
   if(s.aim&&dir!==s.aim){
     s.wrong=true;
     message(dir?'方向反了，下次看箭头':'这一轮用 A / D 选落点',-1);
   }else{
     s.wrong=false;
     message(at>.76&&at<.955?'正中甜区！':'接到了！',1);
   }
 }
 function step(dt){
   s.flash=Math.max(0,s.flash-dt*1.17);
   s.repeat=Math.max(0,s.repeat-dt);
   s.t=Math.min(s.duration,s.t+dt);
   const k=clamp(s.t/s.duration,0,1);
   if(s.phase==='receive'){
     hero=lerp(fromH,toH,smooth(k*1.49));alice=lerp(fromA,toA,smooth(k));
   }else if(s.phase==='return'){
     hero=lerp(fromH,toH,smooth(k));alice=lerp(fromA,toA,smooth(k*1.41));
   }
   if(k<1-1e-7)return;
   if(s.phase==='ready'||s.phase==='drop'){route();return}
   if(s.phase==='receive'){
     if(!s.confirmed||s.wrong){
       if(!s.confirmed)message('球落地了，下一球早一点',-1);
       s.miss++;s.streak=0;s.adaptive=Math.min(.49,s.adaptive+.14);
       phase('drop',1.19);feedback(s.wrong?'net':'air');return;
     }
     s.streak++;s.hits++;s.best=Math.max(s.best,s.streak);s.adaptive*=.75;
     fromH=hero;fromA=alice;toH=hero*.29;
     toA=(s.dir||Math.sign(hero)||1)*1.41;
     phase('return',.93);feedback('hit');
     return;
   }
   if(s.phase==='return'){
     if(s.hits===cfg.goal){phase('finish',.72);feedback('point')}
     else route()
   }else if(s.phase==='finish')phase('done',.01);
 }
 function scene(){
   const u=s.t/s.duration,at=k=>s.phase===k;
   // Group origin is court centre. Both rackets use the same sweet-spot offset.
   const start={x:fromA-.29,y:1.8,z:-3.68},end={x:toH+.29,y:1.8,z:3.68};
   let a=start,b=end,k=u,h=1.91,show=true;
   if(at('return')){
    a={x:fromH+.29,y:1.8,z:3.68};b={x:toA-.29,y:1.8,z:-3.68};h=1.38;
   }
   if(at('ready')||at('finish')||at('done')){a=b={x:alice-.29,y:1.78,z:-3.68};h=0}
   if(at('drop')){
    a=end;b={x:hero+.45,y:.04,z:5.28};h=0;k=clamp(u*2.5,0,1);show=u<.84;
   }
   shuttle={x:lerp(a.x,b.x,k),y:lerp(a.y,b.y,at('drop')?k*k:k)+4*h*k*(1-k),z:lerp(a.z,b.z,k),dy:4*h*(1-2*k)+b.y-a.y,dz:b.z-a.z,show};
   return {hero,alice,shuttle,u,landing:at('receive')?end:null,
    heroSwing:at('receive')?(s.confirmed?smooth((u-.73)*3.75):.19*smooth(u)):at('return')||at('drop')&&s.wrong?1-smooth(u*2.34):0,
    aliceSwing:at('return')?smooth((u-.7)*3.33):at('receive')?1-smooth(u*3):at('ready')?smooth((u-.68)*3.13):at('finish')?1-smooth(u*2):0}
 }
 return {s,swing,step,scene}
}

