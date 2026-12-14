import * as T from 'three';
// Contact light only: a moving sun frustum around the player rather than a
// half-kilometre city shadow map that would smear faces or shimmer on roads.
// Restore the original sun coordinates after each draw for the ocean shader.
export function contactLight(renderer,scene,world,player,traffic){
 const sun=world.sunLight,shadow=sun.shadow,cam=shadow.camera;
 const mobile=matchMedia('(pointer:coarse)').matches;
 const res=mobile?1024:2048,extent=mobile?13:18,dir=new T.Vector3(),original=new T.Vector3();
 shadow.mapSize.set(res,res);shadow.bias=-.00022;shadow.normalBias=.022;
 Object.assign(cam,{left:-extent,right:extent,bottom:-extent,top:extent,near:1,far:125});
 cam.updateProjectionMatrix();
 scene.add(sun.target);
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.shadowMap.autoUpdate=false;
 const right=new T.Vector3(),up=new T.Vector3(),Y=new T.Vector3(0,1,0),texel=extent*2/res;
 let prior=-1,active=false;
 return {
  before(t,play){
   original.copy(sun.position);
   const enabled=play&&world.mode!=='night';
   // Reusing a 2–5 frame old shadow map projects a silhouette from an old
   // arm/leg position onto the new body. Keep today's cast and receive poses
   // in the same render, including frames between simulation ticks.
   renderer.shadowMap.needsUpdate=enabled||active||prior<0;
   if(renderer.shadowMap.needsUpdate)prior=t;
   active=enabled;
   if(!enabled&&prior>=0&&renderer.shadowMap.needsUpdate){
     sun.target.position.set(0,5000,0);sun.position.copy(sun.target.position).addScaledVector(dir.copy(original).normalize(),65);
   }
   if(!enabled)return;
   // Snap in *light space*, not in 2m world-space jumps. This keeps PCF
   // samples aligned with static geometry while the shadow box moves.
   dir.copy(original).normalize();right.crossVectors(Y,dir).normalize();up.crossVectors(dir,right);
   const center=sun.target.position.set(player.x,0,player.z);
   for(const axis of [right,up]){
     const d=center.dot(axis);center.addScaledVector(axis,texel*Math.round(d/texel)-d);
   }
   sun.position.copy(center).addScaledVector(dir,65);
   for(const t of traffic){
     const near=t.mesh.visible&&Math.abs(t.x-player.x)<23&&Math.abs(t.z-player.z)<23;
     if(t.casts===near)continue;
     t.casts=near;
     for(const l of t.mesh.children)if(!l.material?.transparent)l.castShadow=near;
   }
  },
  after(){sun.position.copy(original);sun.target.position.set(0,0,0)}
 };
}
