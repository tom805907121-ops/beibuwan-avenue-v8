import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const surface=new T.MeshStandardMaterial({vertexColors:true,roughness:.67,metalness:.07});
const up=new T.Vector3(0,1,0);
export function builder(){
 const list=[];
 function add(g,c,x,y,z,rx=0,ry=0,rz=0){
  if(g.index) g=g.toNonIndexed();
  g.deleteAttribute('uv');
  if(!g.attributes.color){
   const rgb=new T.Color(c),buf=new Float32Array(3*g.attributes.position.count);
   for(let i=0;i<buf.length;i+=3)rgb.toArray(buf,i);
   g.setAttribute('color',new T.BufferAttribute(buf,3));
  }
  g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);list.push(g);
 }
 return {
 geo:(g,c)=>add(g,c,0,0,0),
 box:(c,x,y,z,w,h,l,...a)=>add(new T.BoxGeometry(w,h,l),c,x,y,z,...a),
 oval:(c,x,y,z,w,h,l,...a)=>add(new T.SphereGeometry(1,10,6).scale(w,h,l),c,x,y,z,...a),
 cyl:(c,x,y,z,r,h,b=r,rx=0,rz=0,n=12)=>add(new T.CylinderGeometry(r,b,h,n),c,x,y,z,rx,0,rz),
 rod:(c,a,b,r,s=r,n=8)=>{
  const start=new T.Vector3(...a),dir=new T.Vector3(...b).sub(start),mid=start.addScaledVector(dir,.5);
  const g=new T.CylinderGeometry(s,r,dir.length(),n);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,dir.normalize()));add(g,c,...mid.toArray());
 },
 hull:(c,sections)=>{
  // Each row describes [z, low, high, lower half-width, upper half-width].
  const pts=[],faces=[];
  for(const [z,l,h,w,t=w] of sections){
   const k=pts.length/3;pts.push(-w,l,z,w,l,z,t,h,z,-t,h,z);
   if(k)for(let i=0;i<4;i++){const a=k+i,b=k+(i+1)%4;faces.push(a-4,b-4,a,b-4,b,a)}
  }
  const q=pts.length/3-4;faces.push(0,2,1,0,3,2,q,q+1,q+2,q,q+2,q+3);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(faces);
  const flat=g.toNonIndexed();flat.computeVertexNormals();add(flat,c,0,0,0);
 },
 mesh:()=>{const m=new T.Mesh(mergeGeometries(list),surface);m.castShadow=m.receiveShadow=true;return m}
 }
}

