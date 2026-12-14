import * as T from 'three';

// Render authored solids in their anchor's local frame. Static vertex shading
// gives a little penumbra under shelves and wraps light over worn edge chamfers.
const box=new T.BoxGeometry(),round=new T.CylinderGeometry(.5,.5,1,12),
 apple=new T.SphereGeometry(.5,8,5),cone=new T.CylinderGeometry(.5,.395,1,12),
 card=new T.PlaneGeometry();
const up=new T.Vector3(0,1,0),delta=new T.Vector3();
export function atlas(stats){
 const map=new T.TextureLoader().load('./data/city-v8/quayside.webp',()=>{stats.lettering='quayside';},undefined,()=>{stats.lettering='geometry only';});
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return new T.MeshStandardMaterial({map,roughness:.84,emissiveMap:map,emissive:0x6e624f,emissiveIntensity:.61});
}
export function kit(parent,name,stats,show,radius=100){
 const group=new T.Group();group.name='城市构件 · '+name;parent.add(group);
 const p=[],n=[],c=[],uv=[],idx=[],M=new T.Matrix4(),nm=new T.Matrix3(),P=new T.Vector3(),N=new T.Vector3(),tint=new T.Color();
 const obj=new T.Object3D();let count=0;
 function append(g,col,index=-1,flip=false){
   count++;const a=g.attributes.position,b=g.attributes.normal,q=g.attributes.uv,base=p.length/3;
   M.copy(obj.matrix);nm.getNormalMatrix(M);tint.set(col);
   for(let i=0;i<a.count;i++){
     P.fromBufferAttribute(a,i);const h=P.y+.5;P.applyMatrix4(M);
     p.push(P.x,P.y,P.z);N.fromBufferAttribute(b,i).applyNormalMatrix(nm);n.push(N.x,N.y,N.z);
     const f=index>=0?1:Math.min(1,.805+.155*h+.078*N.y);
     c.push(tint.r*f,tint.g*f,tint.b*f);
     if(index>=0){
       const u=q.getX(i),v=q.getY(i);
       uv.push((index%4+.017+.966*(flip?1-u:u))*.25,(3-Math.floor(index/4)+.017+.966*v)*.25);
     }
   }
   for(let j=0;j<g.index.count;j++)idx.push(g.index.array[j]+base);
 }
 function put(g,x,y,z,w,h,d,col,ry=0,rx=0,rz=0){
   obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(rx,ry,rz,'YXZ');obj.updateMatrix();append(g,col);
 }
 function rail(a,b,width,depth,col){
    delta.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    obj.position.set((a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5);
    obj.scale.set(width,delta.length(),depth);
    obj.quaternion.setFromUnitVectors(up,delta.normalize());obj.updateMatrix();
    append(box,col);
 }
 function sign(x,y,z,w,h,index,ang=-Math.PI/2,flip=true){
   obj.position.set(x,y,z);obj.scale.set(w,h,1);obj.rotation.set(0,ang,0);obj.updateMatrix();append(card,0xffffff,index,flip);
 }
 function finish(opt={}){
   if(!idx.length)return;
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
   if(uv.length)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));else g.setAttribute('color',new T.Float32BufferAttribute(c,3));
   g.setIndex(idx);
   const mat=opt.isMaterial?opt:new T.MeshStandardMaterial({vertexColors:true,roughness:.73,...opt});
   const mesh=new T.Mesh(g,mat);mesh.name=group.name;group.add(mesh);mesh.matrixAutoUpdate=false;
   g.computeBoundingBox();g.computeBoundingSphere();group.updateWorldMatrix(true,false);
   const bounds=g.boundingBox.clone().applyMatrix4(group.matrixWorld);
   show.push((cam,f,k)=>{group.visible=bounds.distanceToPoint(cam)<radius*k&&f.intersectsBox(bounds);});
   stats.solids[name]=count;
   return mesh;
 }
 return {b:(...a)=>put(box,...a),r:(...a)=>put(round,...a),s:(...a)=>put(apple,...a),cup:(...a)=>put(cone,...a),rail,sign,finish};
}

