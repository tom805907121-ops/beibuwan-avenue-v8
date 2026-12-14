import {range} from './simulation.js';
import {overlaps} from './contact.js';
// Local escort only. Plan through walkable ground, not on a cut-scene rail.
// Each segment is checked with the same 32.5-cm capsule as ordinary walking.
export function walkToClub({hall,player,walk,street,sim,rides},leaving){
 const target=leaving?hall.entry:hall.lobby;
 const {x,z}=hall.frame(player);
 if(x< -13||x>39||z>19.7||z< -11.4||Math.abs(player.y-target.y)>1.55)return null;
 const blockers=[...street.actors,...sim.others,...rides].filter(v=>range(player,v)<55);
 const point=(i,j)=>hall.point(i,j);
 const free=p=>!blockers.some(b=>range(b,p)<4.5&&overlaps(p,b,.16));
 function clear(a,b){
   if(!sim.clearLine(a,b,.345))return false;
   const n=Math.ceil(range(a,b)/.23);
   for(let i=1;i<=n;i++)if(!free({x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n,y:a.y}))return false;
   return true
 }
 const compact=path=>{
   let q=player,out=[];
   while(path.length){
    let i=path.length-1;
    while(i>0&&!clear(q,path[i]))i--;
    q=path[i];out.push(q);path=path.slice(i+1)
   }
   return out
 };
 if(clear(player,target))return [target];
 for(const gap of [16.3,15.4,16.9,14.72]){
   const first=point(x,gap),last=point(0,gap);
   if(clear(player,first)&&clear(first,last)&&clear(last,target))return compact([first,last,target]);
 }
 // Bounded local A* route for other entrances, the net, and parked rides.
 const open=[],seen=new Set();
 function push(i,j,p,g,prev){open.push({i,j,p,g,f:g+range(p,target),prev})}
 const initialX=Math.round(x*2),initialZ=Math.round(z*2);
 for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
   const q=point((initialX+i)*.5,(initialZ+j)*.5);
   if(clear(player,q))push(initialX+i,initialZ+j,q,range(player,q),null)
 }
 for(let n=0;open.length&&n<4200;n++){
   open.sort((a,b)=>b.f-a.f);
   const curr=open.pop(),{i,j,p,g}=curr,id=i*100+j;
   if(seen.has(id))continue;
   seen.add(id);
   if(range(p,target)<11&&clear(p,target)){
     const chain=[target];for(let cur=curr;cur;cur=cur.prev)chain.unshift(cur.p);
     return compact(chain);
   }
   for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
     const u=i+dx,v=j+dz;
     if(u< -26||u>79||v< -22||v>39||seen.has(u*100+v)||v<22&&Math.abs(u)>25&&u<27)continue;
     const q=point(u*.5,v*.5);
     if(clear(p,q))push(u,v,q,g+Math.hypot(dx,dz)*.5,curr)
   }
 }
 return [];
}
