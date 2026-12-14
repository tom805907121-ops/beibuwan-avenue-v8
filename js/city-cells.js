import {coastalGarden} from './park-grove.js';
import {shadows} from './city-contact.js';
import {blocks} from './city-blocks.js';
import {bridges} from './city-bridges.js';
import {automotive} from './city-coach.js';
import {fitOut} from './city-finishes.js';
import {kit,atlas} from './city-craft.js';
import {retail} from './city-retail.js';
import * as T from 'three';
import {surfaces} from './city-surfaces.js';

// A fixed group of fill buffers per primitive. Cell occupancy controls the
// upload; moving the camera inside a stable set reuses the previous uploads.
function pool(scene,shape,mat,name,stats){
 const grid=new Map(),tmp=new T.Object3D(),tint=new T.Color(),N=28;
 let size=0;
 const add=(x,y,z,w,h,d,color,a=0,b=0,c=0)=>{
   const X=Math.floor(x/N),Z=Math.floor(z/N),key=X+4096*Z;
   let cell=grid.get(key);
   if(!cell){
     cell={matrices:[],colors:[],bounds:new T.Box3(),active:false};
     grid.set(key,cell);
   }
   tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(b,a,c,'YXZ');tmp.updateMatrix();
   cell.matrices.push(...tmp.matrix.elements);tint.set(color);cell.colors.push(tint.r,tint.g,tint.b);
   const extent=Math.max(w,h,d)*.75;
   cell.bounds.expandByPoint({x:x-extent,y:y-extent,z:z-extent});
   cell.bounds.expandByPoint({x:x+extent,y:y+extent,z:z+extent});size++;
 };
 function done(range){
   if(!size)return ()=>{};
   const cells=Array.from(grid.values());
   for(const cell of cells){
     cell.matrices=Float32Array.from(cell.matrices);cell.colors=Float32Array.from(cell.colors);
   }
   stats.cells+=cells.length;stats.instances+=size;
   const mesh=new T.InstancedMesh(shape,mat,size);mesh.name='城市近景 · '+name;
   mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(size*3),3);
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.instanceColor.setUsage(T.DynamicDrawUsage);
   mesh.count=0;mesh.frustumCulled=false;mesh.visible=false;mesh.matrixAutoUpdate=false;scene.add(mesh);
   return (cam,f,level)=>{
     let changed=false;
     for(const cell of cells){
       const active=cell.bounds.distanceToPoint(cam)<range*level&&f.intersectsBox(cell.bounds);
       if(active!==cell.active){changed=true;cell.active=active;}
     }
     if(!changed)return;
     let n=0;for(const c of cells)if(c.active){
       mesh.instanceMatrix.array.set(c.matrices,n*16);
       mesh.instanceColor.array.set(c.colors,n*3);n+=c.colors.length/3;
     }
     mesh.count=n;mesh.visible=n>0;
     if(n){
       for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
         attr.clearUpdateRanges?.();attr.addUpdateRange?.(0,n*attr.itemSize);attr.needsUpdate=true;
       }
     }
     stats.visible[name]=n;
   };
 }
 return {add,done};
}
function engineering(o,box,disc,fine,stats){
  const {walk,boulevard}=o,{road}=walk,bm=road.at(.68),fm=road.at(.16);
  const common=(m,s)=>Math.abs(m-bm)>49&&Math.abs(m-fm)>16
   &&!(s<0&&m>49&&m<70)&&!(s<0&&m>284&&m<316)&&!(s>0&&m>449&&m<481)&&!(s<0&&m>966&&m<996);
  const at=(pool,p,d,q,y,w,h,t,c,a=0,b=0,r=0)=>{
    let C=Math.cos(p.h),S=Math.sin(p.h);
    pool(p.x+C*d-S*q,y,p.z-S*d-C*q,w,h,t,c,p.h+a,b,r);
  };
  const edge=(m,d,pad)=>{const p=road.pose(m,d);return !walk.crossingAt(p.x,p.z,pad);};
  const steel=0x697575,iron=0x434c4f,gutter=0x373e41,edgeCap=0xb7b4a7;
  for(let m=8;m<road.end-4;m+=22.65){
    for(const s of [-1,1]){
      const M=m+(s<0?6.35:0);if(!common(M,s)||!edge(M,18.1*s,3.95))continue;
      const p=road.pose(M,18.18*s);
      // Flush gullies sit in the running surface. Nothing upright is added
      // outside an existing curb, bollard, shop shelf or bridge guard.
      at(box,p,0,0,.244,.505,.008,1.112,0x525659);
      at(box,p,0,0,.25,.448,.009,1.032,0x272f32);
      for(let j=-5;j<=5;j++)at(fine,p,0,j*.089,.259,.454,.012,.034,steel);
      for(const dir of [-1,1])at(fine,p,.164*dir,0,.258,.023,.012,1.025,iron);
      at(fine,p,.21*s,0,.308,.026,.127,1.03,iron);
      at(fine,p,.192*s,0,.294,.008,.087,.966,0x202b2f);
      stats.gullies++;
      if(((m*11)|0)%3===0){
        const c=road.pose(M+2,12.23*s);
        at(disc,c,0,0,.244,.816,.009,.816,0x4e5558);
        at(disc,c,0,0,.25,.724,.011,.724,0x343d43);
        at(disc,c,0,0,.258,.629,.008,.629,steel);
        for(let k=-2;k<=2;k++)for(let j=-2;j<=2;j++){
          if(k*k+j*j>5)continue;
          at(fine,c,k*.097,j*.09,.263,.043,.005,.042,iron,.62);
        }
        stats.lids++;
      }
    }
  }
  for(let k=0;k<road.end/2.12;k++){
    const m=2.12*k+1;if(Math.abs(m-bm)<45||m>road.end-2)continue;
    for(const s of [-1,1]){
      if(!walk.medianGap(m)&&edge(m,1.8*s,2.56)){
        const p=road.pose(m,s*1.829);
        at(fine,p,0,0,.292,.021,.102,.013,0x655f59);
        at(fine,p,-.098*s,0,.344,.193,.007,.016,0x86837e);
        if(k%5===1){
          at(box,p,.014*s,.19,.296,.037,.09,.239,0x615f51);
          at(box,p,.034*s,.19,.297,.011,.055,.192,0xf9ba45);
          at(fine,p,.04*s,.19,.313,.003,.009,.165,0xffedaf);
        }
      }
      if(!common(m,s)||!edge(m,19.76*s,2.55))continue;
      const p=road.pose(m,18.408*s);
      at(fine,p,0,0,.323,.031,.161,.017,0x757470);
      at(fine,p,.142*s,0,.396,.291,.006,.018,0x83827b);
      if(k%4===0){
        const p=road.pose(m,17.85*s);
        at(box,p,0,0,.249,.128,.018,.14,0x9a9d93);
        at(fine,p,0,0,.261,.103,.012,.109,0xfff6ce);
      }
    }
  }
  for(const post of boulevard.lampSpots){
    const p={x:post.x,z:post.z,h:post.heading};
    at(disc,p,0,0,.706,.624,.182,.624,0x788382);
    at(disc,p,0,0,.806,.581,.045,.581,0xa0adaa);
    at(disc,p,0,0,1.923,.581,.061,.581,0x62777b);
    for(const s of [-1,1]){
      at(fine,p,s*.263,0,1.344,.03,.477,.222,0x697d82);
      at(fine,p,s*.28,0,1.344,.021,.441,.174,0xd1d8d2);
      at(fine,p,s*.292,.053,1.51,.013,.017,.021,0x33434a);
      for(const q of [-1,1])at(fine,p,.184*s,.184*q,.838,.056,.033,.056,0x64726e,.5);
      at(fine,p,.116*s,0,5.878,.07,.093,.177,0x7b8684);
    }
  }
  // Removable edge keys and bolted reflector strips stop clear of every ramp.
  for(const c of walk.crossings||[]){
    for(const s of [-1,1])for(const q of [-1,1]){
      const p=road.pose(c.m,29.9*s);
      for(let j=0;j<5;j++){
        for(let t=0;t<3;t++)at(fine,p,(t-.5)*.136*s,(.2+.41*j)*q,.177,.088,.012,.122,0xdfb04e);
      }
    }
  }
}
export function upgradeStreet(o){
 const {scene}=o;
 const low=o.low??(new URLSearchParams(location.search).get('city')==='low'||matchMedia('(pointer: coarse)').matches||navigator.hardwareConcurrency<=4);
 const stats={cells:0,instances:0,gullies:0,lids:0,solids:{},visible:{},texture:'pending'},{ready,tex}=surfaces(o,low,stats);
 const hard=new T.MeshStandardMaterial({roughness:.71,metalness:.11});
 const bx=new T.BoxGeometry(),near=pool(scene,bx,hard,'道路',stats),micro=pool(scene,bx,hard,'金属小件',stats),
 drum=pool(scene,new T.CylinderGeometry(.5,.5,1,16),hard,'井盖及柱脚',stats);
 engineering(o,near.add,drum.add,micro.add,stats);
 const show=[near.done(72),micro.done(36),drum.done(60)];
 const ink=atlas(stats);retail(o,stats,show,ink);fitOut(o,stats,show,tex,low);bridges(o,stats,show,tex);blocks(o,stats,pool,show,tex);shadows(o,stats,show,low,tex);
 coastalGarden(o,stats,show,low);
 const api={coachwork:automotive(o,stats,show,tex),level:low?'low':'high',stats,ready};
 const old=scene.onBeforeRender,frustum=new T.Frustum(),m=new T.Matrix4(),p=new T.Vector3();
 scene.onBeforeRender=function(r,s,c,...args){
   old.call(this,r,s,c,...args);
   frustum.setFromProjectionMatrix(m.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
   p.setFromMatrixPosition(c.matrixWorld);
   const ratio=api.level==='low'?.56:1;
   for(const update of show)update(p,frustum,ratio);
 };
 return api;
}

