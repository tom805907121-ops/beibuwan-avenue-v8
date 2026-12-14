// Players and walkers use an upright capsule. Vehicles use a rounded,
// heading-aligned footprint, not three isolated points. All units are metres.
export const radius=o=>o.radius??o.bodyRadius??.325;
const clamp=(q,a,b)=>Math.min(b,Math.max(a,q));
const ht=o=>o.height||1.73;
const bottom=o=>Number.isFinite(o.y)?o.y:0;
export const layersTouch=(a,b)=>bottom(a)<bottom(b)+ht(b)-.045&&bottom(b)<bottom(a)+ht(a)-.045;
const outline=o=>{
 const c=Math.cos(o.yaw||0),s=Math.sin(o.yaw||0);
 const round=Math.min(o.kind==='bike'?.218:.143,o.width*.44);
 return {c,s,r:round,w:o.width*.5-round,l:o.length*.5-round}
};
function pointBox(a,b){
 const {c,s,w,l,r}=outline(b),dx=a.x-b.x,dz=a.z-b.z;
 const u=dx*c-dz*s,v=dx*s+dz*c;
 const x=u-clamp(u,-w,w),z=v-clamp(v,-l,l),h=Math.hypot(x,z);
 let qx,qz,gap=h;
 if(h>1e-9){qx=x/h;qz=z/h}
 else if(Math.abs(u)-w>Math.abs(v)-l){qx=u<0?-1:1;qz=0;gap=Math.abs(u)-w}
 else{qx=0;qz=v<0?-1:1;gap=Math.abs(v)-l}
 return {d:gap-r-radius(a),x:qx*c+qz*s,z:-qx*s+qz*c};
}
function boxes(a,b){
 const A=outline(a),B=outline(b),dx=a.x-b.x,dz=a.z-b.z;
 let best={d:-Infinity,x:0,z:0};
 const support=(o,x,z)=>o.w*Math.abs(x*o.c-z*o.s)+o.l*Math.abs(x*o.s+z*o.c)+o.r;
 function test(x,z){
   const proj=dx*x+dz*z,sep=Math.abs(proj)-support(A,x,z)-support(B,x,z);
   if(sep>best.d){const k=proj<0?-1:1;best={d:sep,x:x*k,z:z*k}}
 }
 test(A.c,-A.s);test(A.s,A.c);test(B.c,-B.s);test(B.s,B.c);return best
}
const none={d:Infinity,x:0,z:0};
export function contact(a,b){
 if(!layersTouch(a,b))return none;
 if(a.width&&b.width)return boxes(a,b);
 if(b.width)return pointBox(a,b);
 if(a.width){const r=pointBox(b,a);return {d:r.d,x:-r.x,z:-r.z}}
 const dx=a.x-b.x,dz=a.z-b.z,h=Math.hypot(dx,dz);
 return {d:h-radius(a)-radius(b),x:h?dx/h:1,z:h?dz/h:0}
}
export const overlaps=(a,b,pad=0)=>contact(a,b).d<pad-1e-6;
// Called even for a long frame: no corner travels over 7 cm per sweep slice.
export function sweep(start,end,list){
 const dx=end.x-start.x,dz=end.z-start.z,dy=(end.y??start.y??0)-(start.y||0);
 const a=start.yaw||0,delta=(end.yaw??a)-a;
 const turn=Math.atan2(Math.sin(delta),Math.cos(delta));
 const reach=(start.length||0)*.57;
 const n=Math.max(1,Math.ceil((Math.hypot(dx,dz)+reach*Math.abs(turn))/.068));
 const near=list.filter(o=>o!==start&&Math.abs(o.x-start.x)<6+Math.abs(dx)&&Math.abs(o.z-start.z)<6+Math.abs(dz));
 if(!near.length)return;
 const at=t=>({x:start.x+t*dx,z:start.z+t*dz,y:(start.y||0)+t*dy,
   width:start.width,length:start.length,height:start.height,kind:start.kind,yaw:a+turn*t,radius:radius(start)});
 for(let i=1;i<=n;i++){
   const q=at(i/n);
   for(const o of near){
    const touch=contact(q,o);
    if(touch.d>=-1e-6)continue;
    const prior=contact(start,o);
    if(prior.d<0&&touch.d>=prior.d-1e-6)continue;
    let lo=(i-1)/n,hi=i/n;
    for(let step=0;step<6;step++){
     const mid=(lo+hi)*.5;
     if(overlaps(at(mid),o))hi=mid;else lo=mid;
    }
    const pose=at(lo),n0=contact(pose,o);
    return {...n0,body:o,pose,fraction:lo,normalSpeed:-(dx*n0.x+dz*n0.z)}
   }
 }
}
// Side preference stays consistent for both parties of a head-on encounter.
export function steerPedestrian(a,peers,vx,vz){
 const speed=Math.hypot(vx,vz);
 if(speed<.018)return [vx,vz];
 const fx=vx/speed,fz=vz/speed;
 let bypass=0,slow=0;
 for(const b of peers){
   if(a===b||!layersTouch(a,b))continue;
   const x=b.x-a.x,z=b.z-a.z,d=x*fx+z*fz,lateral=x*fz-z*fx;
   if(d<-.16||d>1.82||Math.abs(lateral)>radius(a)+radius(b)+.23)continue;
   const danger=(1-clamp((d-.42)/1.38,0,1))*(1-clamp((Math.abs(lateral)-.19)/.73,0,1));
   const side=Math.abs(lateral)<.16?1:lateral>0?-1:1;
   bypass+=side*danger;slow=Math.max(slow,danger*.72)
 }
 const drift=clamp(bypass,-1,1)*Math.min(1,speed*1.42);
 return [vx*(1-slow)+fz*drift,vz*(1-slow)-fx*drift]
}
// Slab test of a finite static obstacle in local car space. Inflating the
// obstacle for poles also covers near-parallel contacts with door jambs.
export function segmentTouches(v,wall){
 const {c,s}=outline(v),x=wall.a[0]-v.x,z=wall.a[1]-v.z;
 const dx=wall.b[0]-wall.a[0],dz=wall.b[1]-wall.a[1];
 let a=0,b=1;
 function slab(pos,dir,half){
  if(Math.abs(dir)<1e-8)return Math.abs(pos)<half;
  const lo=(-half-pos)/dir,hi=(half-pos)/dir;
  a=Math.max(a,Math.min(lo,hi));b=Math.min(b,Math.max(lo,hi));return a<b;
 }
 return slab(x*c-z*s,dx*c-dz*s,v.width*.5+wall.radius-.025)&&slab(x*s+z*c,dx*s+dz*c,v.length*.5+wall.radius-.025);
}
