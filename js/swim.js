// West Bay game-only swim zone. No timed breath mechanic or forced rescue:
// float, move and change depth independently. XZ uses the same player body.
import {clamp,range} from './simulation.js';
const blend=(a,b,x)=>{const k=clamp((x-a)/(b-a),0,1);return k*k*(3-2*k)};
const minZ=-438,maxZ=-163,maxD=105;
export function swimmer({walk,ocean,player,ui}){
 const {surface,floor,offshore,boat}=ocean;
 const state={};
 function reset(){
  Object.assign(state,{wet:false,swimming:false,under:false,amount:0,depth:0,limit:0,
   goal:0,auto:false,vel:0,cycle:0,depthFull:0,d:0,remain:0,offBoat:false});
 }
 reset();
 const inBounds=(x,z)=>z>=minZ&&z<=maxZ&&offshore(x,z)<=maxD+.001;
 const valid=(x,z)=>Number.isFinite(x)&&Number.isFinite(z)&&inBounds(x,z)&&offshore(x,z)>=0;
 function say(s){
  if(!state.remain){ui.subtitle(s,1.8);state.remain=2.5}
 }
 function command(){
   if(!state.wet)return;
   if(state.auto||state.depth>.1&&state.goal>.04){
     state.goal=0;state.auto=false;
   }else if(state.limit<.69){
     say('水还浅，往浮标方向再游几米');return;
   }else {
     state.auto=true;state.goal=state.limit;ui.cue?.('plunge')
   }
   ui.save();
 }
 function move(p,to,r){
   if(!state.wet&&(to.z<minZ||to.z>maxZ||to.x>walk.shoreX(to.z)+1.5))return walk.move(p,to,r);
   let {x,z}=to;
   if(z<minZ||z>maxZ||offshore(x,z)>maxD){
     z=clamp(z,minZ,maxZ);x=Math.max(x,walk.shoreX(z)-maxD);
     say('浮标是游玩边界 · 往回游吧')
   }
   if(boat){
    const d=range(boat,{x,z}),inside=d<boat.r;
    if(inside&&state.depth<1.58){
     const a=Math.atan2(z-boat.z,x-boat.x);
     x=boat.x+Math.cos(a)*(boat.r+.001);z=boat.z+Math.sin(a)*(boat.r+.001);
     say('前方有船 · 绕过船身')
    }else if(inside&&state.offBoat){
      const a=Math.atan2(z-boat.z,x-boat.x),edge=Math.min(boat.r+.002,range(p,boat)+.038);
      x=boat.x+Math.cos(a)*edge;z=boat.z+Math.sin(a)*edge;
    }
   }
   // Keep terrain and obstacles authoritative; only this caller is granted water access.
   const q=walk.move(p,{x,z},r,true);
   if(offshore(q.x,q.z)>maxD+.015||offshore(q.x,q.z)>0&&!inBounds(q.x,q.z))return {...p,blocked:true};
   if(state.depth>.2&&floor(q.x,q.z)>p.y+.16)return {...p,blocked:true};
   return q;
 }
 function cap(x,z,water){
   let ledge=floor(x,z);
   if(water-ledge>1.7)for(const [a,b] of [[0,.8],[0,-.8],[.8,0],[-.8,0]])ledge=Math.max(ledge,floor(x+a,z+b));
   return clamp(-1.4-ledge-1.58,0,8.5);
 }
 function step(dt,t,keys={},resume){
   const {x,z}=player,s=state;
   if(player.mode!=='foot'||!valid(x,z)){
    if(s.wet){ui.cue?.('shallows');ui.save();reset()}
    return;
   }
   const fresh=!s.wet,w=surface(x,z,t),f=floor(x,z),col=-1.4-f;
   s.wet=true;s.d=offshore(x,z);s.depthFull=col;s.remain=Math.max(0,s.remain-dt);
   if(fresh&&resume===undefined){ui.cue?.('shallows');ui.save()}
   const old=s.swimming;s.amount=blend(.66,1.42,col);
   s.swimming=col>(old?1.06:1.22);
   s.limit=cap(x,z,w);
   if(resume!==undefined){
     s.goal=s.depth=clamp(Number.isFinite(resume)?resume:0,0,s.limit);s.vel=0;
     if(boat&&range(player,boat)<boat.r)s.depth=s.goal=Math.max(1.64,s.depth)
   }else if(!old&&s.swimming){ui.cue?.('splash')}
   if(keys.z||keys[' ']){
     s.auto=false;
     if(keys.z&&s.limit<.18)say('向深水处游，出现「潜入」后再试');
     s.goal=clamp(s.goal+(keys[' ']?-2.27:2.05)*dt,0,s.limit);
   }
   if(s.limit<.12)s.auto=false;
   s.goal=s.auto?Math.min(7.9,s.limit):Math.min(s.goal,s.limit);
   s.offBoat=!!(boat&&range(player,boat)<boat.r&&s.goal<1.64);
   if(s.offBoat)say('正在游离船底，随后上浮');
   const safe=s.offBoat?1.64:0;
   const dest=Math.max(safe,s.goal);
   const err=dest-s.depth;
   s.vel+=(clamp(err*4.3,-2.33,2.11)-s.vel)*(1-Math.exp(-9*dt));
   const delta=s.vel*dt;
   s.depth=clamp(Math.sign(delta)===Math.sign(err)&&Math.abs(delta)>Math.abs(err)?dest:s.depth+delta,safe,s.limit);
   if(Math.abs(err)<.004&&Math.abs(s.vel)<.04){s.depth=dest;s.vel=0}
   const was=s.under;
   s.under=s.depth>(was?.15:.32);
   if(s.under!==was&&resume===undefined){ui.cue?.(s.under?'bubble':'splash');ui.save()}
   player.y=Math.max(f,w-1.33-s.depth);
   if(s.amount>.001)s.cycle+=dt*(.39+.21*player.speed+.055*Math.abs(s.vel));
   if(s.amount===0)s.cycle=0;
 }
 function speed(normal){
   if(!state.wet)return normal;
   const stroke=normal*(normal>2.3?.63:.82);
   return normal+(stroke-normal)*blend(.06,1.14,state.depthFull)
 }
 return {state,valid,move,step,reset,command,speed};
}

