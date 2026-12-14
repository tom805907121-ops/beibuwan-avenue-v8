// Independent decks prevent an overhead footpath from hijacking traffic below.
// Coordinates match the 34 rendered steps in bayDetail and the 1.08 X scale.
export function overpass(points){
 const f=(points.length-1)*.16,i=Math.floor(f),a=points[i],b=points[i+1];
 if(!b)return null;
 const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),ux=dx/len,uz=dz/len;
 const cx=a[0]+dx*(f-i),cz=a[1]+dz*(f-i),lane=21.168;
 const pos=(d,q)=>({x:cx+q*ux-d*uz,z:cz+q*uz+d*ux});
 const at=({x,z})=>({d:-(x-cx)*uz+(z-cz)*ux,q:(x-cx)*ux+(z-cz)*uz});
 const near=(x,z)=>Math.abs(x-cx)<32&&Math.abs(z-cz)<32;
 const floor=(d,q)=>{
  if(Math.abs(d)<=22.46&&Math.abs(q)<=2.052)return 6.497;
  if(q<=-2.05&&q>=-12.71&&Math.abs(Math.abs(d)-lane)<=1.145){
    const k=Math.max(0,Math.min(33,Math.round((-q-2.05)/.318)));
    return 6.3945-.181*k;
  }
  return null
 };
 function sample(x,z,y){
   if(!(y>.34)||!near(x,z))return;
   const {d,q}=at({x,z}),h=floor(d,q);
   if(h==null||Math.abs(h-y)>.34)return;
   return {y:h,zone:'footbridge',terrain:q< -2.05?'steps':'walk',water:false}
 }
 function step(from,to,r){
   if(!near(from.x,from.z)||r>.39)return;
   const A=at(from),B=at(to),h=floor(A.d,A.q),high=h!=null&&Math.abs(h-(from.y||0))<.23&&from.y>.34;
   const mouth=1.134-r-.035,edge=22.4-r-.052,border=2.01-r-.026;
   const enter=A.q< -12.69&&B.q>=-12.71&&Math.abs(Math.abs(B.d)-lane)<=mouth;
   if(!high&&!enter)return;
   const sign=A.d<0?-1:1;
   let d=Math.max(-edge,Math.min(edge,B.d)),q=Math.min(border,B.q);
   if(q< -border){
      if(A.q< -border-.001||Math.abs(Math.abs(d)-lane)<=mouth){
         d=sign*Math.min(lane+mouth,Math.max(lane-mouth,sign*d));
      }else q=-border;
   }
   if(q< -12.71)return {...pos(d,q),y:.232,blocked:false};
   const height=floor(d,q);
   if(height==null)return {...from,blocked:true};
   return {...pos(d,q),y:height,blocked:Math.abs(d-B.d)+Math.abs(q-B.q)>.0001}
 }
 function camera(x,z,y){
   if(!near(x,z))return false;
   const {d,q}=at({x,z}),h=floor(d,q);
   if(h!=null&&y>h-.55&&y<h+.16)return true;
   if(Math.abs(q)<2.45&&Math.abs(d)<19.8&&y>=8.83)return true;
   if(Math.abs(q)<2.43&&Math.abs(d)<22.59&&y>5.27&&y<6.56)return true;
   if(q< -2&&q> -12.75&&Math.abs(Math.abs(d)-lane)<1.33){
     const incline=6.4+(q+2.05)*.569;
     if(y>incline-.4&&y<incline+.18)return true;
   }
   return false;
 }
 function baseHeight(x,z){
   if(!near(x,z))return;
   const {d,q}=at({x,z});
   if(Math.abs(Math.abs(d)-lane)<1.53&&q>=-13.3&&q<=.25)return .234;
 }
 function roof(x,z,y){
   if(!near(x,z))return Infinity;
   const {d,q}=at({x,z});
   if(Math.abs(d)<22.62&&Math.abs(q)<2.54)return y>4.55?8.72:5.07;
   return Infinity;
 }
 return {at,pos,step,sample,camera,baseHeight,roof,lane,near,floor}
}
