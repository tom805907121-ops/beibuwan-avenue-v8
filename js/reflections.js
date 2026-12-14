import * as T from 'three';
// One small rear scene pass supplies both sides of the handlebar, or a single
// panoramic cabin mirror. The rear camera looks along +Z; UVs must be reversed.
export function rearView(renderer,scene,rides,badges){
 const coarse=matchMedia('(pointer:coarse)').matches;
 const rear=new T.PerspectiveCamera(35,3.25,.12,5200);
 const texture=new T.WebGLRenderTarget(coarse?260:416,coarse?80:128);
 const glass=new T.MeshBasicMaterial({map:texture.texture,color:0xc3dfeb});
 const rim=new T.MeshBasicMaterial({color:0x242d35});
 const cold=new T.MeshBasicMaterial({color:0x7c9aa9});
 const mirrors=[];
 function makeScreen(root,geo,x,y,z,side,always){
  const uv=geo.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setX(i,side?(side>0?.535:1)-uv.getX(i)*.535:1-uv.getX(i));
  const panel=new T.Mesh(geo,cold);panel.position.set(x,y,z);
  root.add(panel);mirrors.push({panel,root,always});
 }
 const fitted=new WeakSet();
 function fit(v){
  if(!v||fitted.has(v))return;
  fitted.add(v);
  if(v.kind==='bike'){
   for(const side of [-1,1]){
    // Rest directly against the convex face of the existing mirror housing.
    const geo=new T.SphereGeometry(1,32,16,0,Math.PI);
    const {position,uv}=geo.attributes;
    for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)*.5,.5+position.getY(i)*.5);
    makeScreen(v.root,geo.scale(.0658,.0429,.0225),side*.302,1.231,-.333,side,true);
   }
  }else if(v.cabin){
   const [x,y,z]=v.seat,h=y+(v.type==='sedan'?.767:.84),at=z-.604;
   const mount=new T.Mesh(new T.BoxGeometry(.27,.083,.027),rim);
   mount.position.set(x+.37,h,at-.017);v.cabin.add(mount);
   const stalk=new T.Mesh(new T.BoxGeometry(.022,.29,.044),rim);
   stalk.position.set(x+.37,h+.157,at-.027);v.cabin.add(stalk);
   makeScreen(v.cabin,new T.PlaneGeometry(.249,.066),x+.37,h,at,0,false);
  }
 }
 for(const v of rides)fit(v);
 let prior=null,last=-1;
 return (v,elapsed)=>{
   fit(v);
   const active=v?.cabin||((v?.kind==='bike')?v.root:null);
   if(prior!==active){
    for(const {panel,root} of mirrors)panel.material=root===active?glass:cold;
    prior=active;last=-1;
   }
   if(!active||elapsed-last<(coarse?.103:.064))return;
   last=elapsed;
   const x=Math.sin(v.yaw),z=Math.cos(v.yaw),d=v.kind==='bike'?.36:.63;
   rear.position.set(v.x+x*d,v.y+(v.kind==='bike'?1.27:1.33),v.z+z*d);
   rear.lookAt(rear.position.x+x,rear.position.y-.066,rear.position.z+z);
   // Avoid drawing the sampled texture into itself, even when near a wall.
   const old=renderer.getRenderTarget(),hidden=badges.visible;
   active.visible=false;badges.visible=false;
   try{renderer.setRenderTarget(texture);renderer.render(scene,rear)}
   finally{renderer.setRenderTarget(old);active.visible=true;badges.visible=hidden}
 }
}
