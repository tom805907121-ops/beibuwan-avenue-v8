// Distances follow the game's measured centre line, not an axis-aligned gate.
// The local crossings and their phase offsets are gameplay design, not a survey
// of every existing pedestrian light.
import {street} from './roads.js';
const locations=[
 [78.61,'阳光海岸',1],[156,'北侧辅路'],[275,'天桥南侧',1],[378,'滨海步道'],
 [491,'公园北口'],[573,'桃源街',1],[648,'文化园'],[750,'拱桥北'],
 [919,'拱桥南',1],[1103,'广场北侧'],[1195,'西湾广场',1]
];
export function corridor(axis){
 const road=street(axis);
 const crossings=locations.filter(([m])=>m<road.end-4).map(([m,label,lights],i)=>({
   ...road.pose(m,0),m,label,lights:!!lights,half:5.3,id:'pass-'+(i+1),offset:(i*7)%30
 }));
 const table=new Map(crossings.map(c=>[c.id,c]));
 const spans=crossings.map(c=>({...c,cos:Math.cos(c.h),sin:Math.sin(c.h)}));
 function find(x,z,extra=0){
   for(const a of spans){
     const dx=x-a.x,dz=z-a.z;
     if(Math.abs(dx)>47||Math.abs(dz)>47)continue;
     if(Math.abs(dx*a.cos-dz*a.sin)>35.6)continue;
     if(Math.abs(dx*a.sin+dz*a.cos)<a.half+extra)return a;
   }
 }
 const signal=(id,t=0)=>{
   const c=table.get(id);if(!c?.lights)return 'green';
   const tick=(t+c.offset)%30;
   return tick<9.5?'red':tick<27.2?'green':'amber';
 };
 return {road,crossings,signal,find,crossingAt:find,open:(x,z)=>!!find(x,z),
   medianGap:m=>crossings.some(c=>Math.abs(c.m-m)<c.half)};
}
