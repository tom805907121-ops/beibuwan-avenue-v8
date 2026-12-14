import * as T from 'three';
import {canvasFinish,hardFinish,copperFinish} from './tidelands.js';
// Direct indexed survey-local batches. Close dressings live in metre cells, not
// in an ever-growing global object; they share one lit material where possible.
const tau=2*Math.PI,{cos,sin,pow,sqrt,hypot,floor,atan2}=Math;
function rng(seed){return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
const ramp=(a,b,t)=>a+(b-a)*t;
const avg=(a,b,f=.5)=>[ramp(a[0],b[0],f),ramp(a[1],b[1],f),ramp(a[2],b[2],f)];
const hex=new Map();
const C=c=>{if(Array.isArray(c))return c;if(!hex.has(c))hex.set(c,new T.Color(c).toArray());return hex.get(c)};
function tint(c,m){const t=C(c);return [t[0]*m,t[1]*m,t[2]*m]}
const up=new T.Vector3(0,1,0),right=new T.Vector3(1,0,0);
class Pack{
 constructor(){this.p=[];this.c=[];this.i=[]}
 add(q,col){const k=this.p.length/3;this.p.push(...q);this.c.push(...C(col));return k}
 tri(a,b,c,col){this.i.push(this.add(a,col),this.add(b,col),this.add(c,col))}
 face(a,b,c,d,col,top=col){const q=this.add(a,col);this.add(b,col);this.add(c,top);this.add(d,top);this.i.push(q,q+1,q+2,q,q+2,q+3)}
 box(x,y,z,w,h,d,c,a=0,r=0){
   const u=cos(a),v=sin(a),m=cos(r),n=sin(r);
   const point=(X,Y,Z)=>{const A=X*w*.5*m-Y*h*.5*n;return [x+A*u+Z*d*.5*v,y+X*w*.5*n+Y*h*.5*m,z-A*v+Z*d*.5*u]};
   let top=[],bot=[];
   for(const [i,j] of [[1,1],[1,-1],[-1,-1],[-1,1]]){top.push(point(i,1,j));bot.push(point(i,-1,j))}
   this.face(...top,c);this.face(...bot.reverse(),tint(c,.67));bot.reverse();
   for(let i=0;i<4;i++){const j=(i+1)%4;this.face(bot[i],bot[j],top[j],top[i],tint(c,.85),c)}
 }
 pipe(a,b,r,col,n=6,end=r,caps=false){
   const axis=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a)).normalize();
   const u=new T.Vector3().crossVectors(axis,Math.abs(axis.y)>.94?right:up).normalize();
   const v=new T.Vector3().crossVectors(axis,u),k=this.p.length/3;
   for(let i=0;i<n;i++){
     const t=i*tau/n,bx=u.x*cos(t)+v.x*sin(t),by=u.y*cos(t)+v.y*sin(t),bz=u.z*cos(t)+v.z*sin(t);
     this.add([a[0]+bx*r,a[1]+by*r,a[2]+bz*r],col);
     this.add([b[0]+bx*end,b[1]+by*end,b[2]+bz*end],col);
     const j=k+2*i,q=k+2*((i+1)%n);this.i.push(j,q,j+1,q,q+1,j+1);
     if(caps&&i>0&&i<n-1)this.i.push(k,q,j,k+1,j+1,q+1)
   }
 }
 line(q,r,c,n=5){for(let k=1;k<q.length;k++)this.pipe(q[k-1],q[k],r,c,n)}
 ring(x,y,z,rx,rz,yaw,r,c,n=9){
   const q=[];for(let i=0;i<=n;i++){const a=i*tau/n,b=sin(a)*rz;q.push([x+rx*cos(a),y+b*cos(yaw),z+b*sin(yaw)])}
   this.line(q,r,c,5)
 }
 leaf(x,y,z,a,h,r,c,w=.1,lift=.66){
   const axis=[cos(a),sin(a)],l=[-axis[1]*w,axis[0]*w];
   const m=[x+axis[0]*r*.45,y+h*lift,z+axis[1]*r*.45],b=[x,y,z],p=[x+r*axis[0],y+h,z+r*axis[1]];
   const s=[m[0]+l[0],m[1]-.016,m[2]+l[1]],t=[m[0]-l[0],m[1]-.016,m[2]-l[1]];
   this.face(b,s,p,m,tint(c,.55),c);this.face(b,m,p,t,tint(c,.66),tint(c,1.13))
 }
 geom(){
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
   g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setIndex(this.i);
   g.computeVertexNormals();g.computeBoundingSphere();return g
 }
 send(scene,name,m){
   if(!this.i.length)return;
   const o=new T.Mesh(this.geom(),m);o.name=name;o.receiveShadow=true;scene.add(o);return o
 }
}
const standard=(options={})=>new T.MeshStandardMaterial({vertexColors:true,roughness:.77,side:T.DoubleSide,...options});
// Both LODs live on exactly the same keel. The section table is original to
// these 8–9 m modern West Bay skiffs, not copied geometry from the period render.

// V8.B • salt streaks and decking stay in local vessel metres while the
// hull pitches. Thin heels, rubbed edges and deck caulking do not swim.
function boatSurface(mat,U,tag){
  mat.customProgramCacheKey=()=>'fcg8/watercraft/'+tag;
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,U);
    s.vertexShader='varying vec3 deckPoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ndeckPoint=position;');
    s.fragmentShader='varying vec3 deckPoint; uniform sampler2D uScree;uniform float uWarm,uNight;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec3 dp=deckPoint;
        vec2 plank=vec2(dp.x+.27*dp.z,dp.y+.36*dp.z);
        vec2 face=vec2(dp.x+.197*dp.z,dp.y+.72*dp.z);
        vec4 salt=texture2D(uScree,vec2(face.x*.719,face.y*.153));
        vec4 stain=texture2D(uScree,plank*.39);
        vec4 fine=texture2D(uScree,plank*1.79);
        float nearBoat=1.-smoothstep(5.,48.,length(vViewPosition));
        float panel=step(1.219,dp.y)*(1.-step(1.755,dp.y));
        float glass=panel*step(.957,abs(dp.z))*(1.-step(.989,abs(dp.z)))*step(diffuseColor.r*.95,diffuseColor.b);
        float timber=smoothstep(.48,.57,dp.y)*(1.-smoothstep(.817,1.15,dp.y))*smoothstep(.13,.39,diffuseColor.r-diffuseColor.b);
        float shoal=1.-smoothstep(-.012,.274,dp.y+.15*(salt.g-.5));
        float scars=smoothstep(.65,.893,.76*salt.g+.24*fine.a)*(.63+.37*stain.r);
        float grime=smoothstep(.35,.82,.67*salt.r+.33*stain.g);
        float age=.19*(salt.g-.5)+.29*(stain.r-.5)+.28*(fine.b-.5);
        float grain=texture2D(uScree,dp.xz*vec2(.26,2.81)).a;
        float board=dp.z*6.87;
        float joint=(1.-smoothstep(.012,.039+fwidth(board),abs(fract(board+.5)-.5)))*(1.-smoothstep(.12,.62,fwidth(board)));
        diffuseColor.rgb*=1.+age*nearBoat-.13*grime;
        diffuseColor.rgb*=1.+timber*(.41*(grain-.5)-.51*joint);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.163,.095,.047),scars*.43*nearBoat);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.037,.073,.038),shoal*(.21+.48*stain.r));
        float deckAO=exp(-11.*abs(dp.y-.644))*(1.-smoothstep(.61,1.12,abs(dp.z)));
        float drip=exp(-8.*abs(dp.y-1.814))*smoothstep(.6,.88,abs(dp.z));
        diffuseColor.rgb*=1.-.21*deckAO-.30*drip;
      `)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=mix(clamp(roughnessFactor+.17*(stain.g-.5)+.16*timber-.28*shoal,.18,.91),.163,glass);
      `)
      .replace('#include <opaque_fragment>',`
        float fill=.246*(1.-.97*uNight)*(1.-.54*uWarm)*(.79+.21*clamp(dp.y+.387,0.,1.));
        outgoingLight+=fill*diffuseColor.rgb;
        vec3 wash=mix(vec3(.098,.183,.238),vec3(.249,.351,.37),smoothstep(1.259,1.78,dp.y+.05*(stain.g-.5)));
        wash+=vec3(.144,.185,.196)*smoothstep(.68,.968,salt.r+dp.x*.1)*max(.03,1.-uNight);
        outgoingLight=mix(outgoingLight,wash*(1.-.94*uNight)*(.84-.27*uWarm),.65*glass);
        #include <opaque_fragment>`);
  };
}

export function skiffs(scene,w){
 const fleet=[],count=w.v8counts,gun=0x21323b,rope=0xb89462,cream=0xe0decc,oak=0x946c46;
 const hull=standard({roughness:.59}),trim=standard({roughness:.48});
 const detail=standard({roughness:.82});
 boatSurface(hull,w.bayU,'bare');boatSurface(trim,w.bayU,'trim');boatSurface(detail,w.bayU,'cord');
 const vessels=[[-298,57,-.42,0x177076],[-240,122,1.1,0x476c8b],[-353,121,-.75,0x9d4234],[-110,163,.31,0x17525c]];
 for(const [z,off,yaw,col] of vessels){
   const ship=new T.Group(),b=new Pack(),q=new Pack(),f=new Pack();
   ship.name='西湾渔船 · 局部随浪';ship.position.set(w.shoreX(z)-off,-1.4,z);
   ship.rotation.order='YXZ';ship.rotation.y=yaw;scene.add(ship);
   const ix=fleet.length,s=ix===1?.92:ix===2?1.076:1;
   ship.scale.set(s,s,s);
   const stations=[[-3.90,.91,.68,-.37],[-3.28,1.19,.663,-.52],[-2.45,1.272,.643,-.64],[-1.22,1.287,.624,-.694],[.21,1.256,.629,-.676],[1.64,1.133,.692,-.624],[2.85,.822,.779,-.45],[3.76,.399,.935,-.19],[4.42,.032,1.089,.164]];
   const slices=stations.map(([x,r,t,h])=>[[x,r*.84,t],[x,r,t],[x,r*.952,t-.145],[x,r*.88,.033+t*.07],[x,r*.653,h+.168],[x,r*.156,h],[x,0,h-.033]]);
   const sidePoint=(v,a)=>[v[0],v[2],a*v[1]];
   for(const a of [-1,1]){
     for(let k=1;k<slices.length;k++){
       const u=slices[k-1],v=slices[k];
       for(let j=1;j<u.length;j++){
         const c=[0,gun,cream,col,0x692f26,0x5b3029,gun][j];
         b.face(sidePoint(u[j],a),sidePoint(v[j],a),sidePoint(v[j-1],a),sidePoint(u[j-1],a),tint(c,.7),c)
       }
       for(const [j,r,c] of [[1,.041,gun],[2,.021,gun],[3,.018,0xcbb98a]])q.pipe(sidePoint(u[j],a),sidePoint(v[j],a),r,c,6);
       const ca=sidePoint(u[0],a),cb=sidePoint(v[0],a);
       b.face(ca,cb,[cb[0],cb[1],0],[ca[0],ca[1],0],oak);
       for(let t=0;t<4;t++){
         const p=avg(ca,cb,t/4);f.pipe([p[0],p[1]+.012,0],[p[0],p[1]+.012,p[2]],.009,0x574130,4);
       }
       q.pipe([ca[0],ca[1]+.007,ca[2]],[cb[0],cb[1]+.007,cb[2]],.039,cream,6);
       if(k>4||k<3){
         const v1=avg(ca,cb,.12),v2=avg(ca,cb,.85);
         for(const r of [v1,v2])q.pipe(r,[r[0],r[1]+.36,r[2]],.025,gun,5);
         q.pipe([ca[0],ca[1]+.36,ca[2]],[cb[0],cb[1]+.36,cb[2]],.021,cream,5);
       }
     }
     for(const u of [slices[0],slices[8]])for(let j=1;j<7;j++){
       const m=sidePoint(u[j-1],a),n=sidePoint(u[j],a);
       b.face(m,n,[n[0],n[1],0],[m[0],m[1],0],j===2?cream:j>3?0x5f3024:col);
     }
   }
   // A sheltered wheelhouse, non-identifying equipment, non-rigid rubber and
   // sagged ropes. No components are created in absolute world coordinates.
   const cab=ix===2?-.28:-.97;
   b.box(cab,1.262,0,2.62,1.28,1.863,cream);
   b.box(cab,1.919,0,3.08,.113,2.18,col);b.box(cab,1.843,0,3.012,.055,2.113,gun);
   b.box(cab+.42,2.07,0,.654,.226,.763,cream);
   for(const a of [-1,1]){
     for(let i=0;i<3;i++){
       const x=cab+(i-1)*.814;
       b.box(x,1.461,a*.939,.72,.65,.047,gun);
       q.box(x,1.487,a*.969,.62,.524,.017,0x41656f);
       q.box(x,1.716,a*.98,.591,.068,.021,0x87a3a3);
       q.box(x,1.122,a*.984,.741,.048,.076,0xbabdb4);
       f.pipe([x-.282,1.211,a*.991],[x-.031,1.611,a*.991],.012,gun,5);
     }
     b.box(cab+1.316,1.482,a*.432,.071,.604,.75,0x213844);
     q.box(cab+1.353,1.494,a*.433,.036,.517,.665,0x42616c);
     q.box(cab+1.381,1.682,a*.433,.021,.07,.67,0x82a2a8);
     for(const [x,y,v] of [[-2.86,.406,1.225],[-.52,.409,1.293],[1.61,.425,1.168]]){
       q.ring(x,y,a*v,.214,.219,0,.076,0x22292d,12);
       f.ring(x,y,a*(v+.068),.215,.219,0,.014,0x454744,12);
       f.line([[x-.31,.705,a*(v-.28)],[x-.147,.617,a*v],[x,.57,a*(v+.043)],[x+.158,.68,a*(v-.12)]],.016,rope);
     }
     for(let j=0;j<3;j++)q.box(1.01+j*.394,.892,a*.42,.339,.345,.61,j===1?0xd48343:0x4c8580);
     q.line([[cab+.32,3.557,.03],[.76,2.071,.38*a],[2.41,.82,.73*a]],.021,gun);
     for(let k=0;k<3;k++)f.ring(-2.78,.745+k*.028,.42*a,.27,.25,Math.PI*.5,.026,rope,12);
     q.pipe([-3.37,.718,.54*a],[-3.37,.867,.54*a],.077,gun,7,.056,true);
   }
   // Sheer strakes, drying rope and sprung transom battens.
   for(const port of [-1,1]){
     for(let j=1;j<slices.length;j++){
       const a=sidePoint(slices[j-1][1],port),c=sidePoint(slices[j][1],port);
       const d=sidePoint(slices[j-1][2],port),e=sidePoint(slices[j][2],port);
       for(const p of [.29,.78]){
         const u=avg(a,d,p),v=avg(c,e,p);
         u[2]+=.008*port;v[2]+=.008*port;
         f.pipe(u,v,.012,p>.7?0x7e776b:0xc1b298,5);
       }
     }
     for(const h of [.866,.995])f.box(cab,h,.943*port,2.53,.012,.027,0x929685);
     for(let j=-1;j<=1;j++){
       const x=cab+j*.814;
       for(const side of [-1,1])f.box(x+.346*side,1.473,port*.976,.022,.602,.026,0x707c76);
       f.box(x,1.184,port*.984,.694,.027,.029,0x87928b);
       f.box(x,1.765,port*.984,.698,.026,.028,0x92988a);
     }
     f.box(-2.69,.681,.642*port,.25,.132,.185,0x41515a);
     f.box(2.39,.843,.273*port,.707,.182,.426,0x82654e);
     for(let j=0;j<4;j++)f.box(2.39,.785+.041*j,.49*port,.714,.011,.026,0xa58466);
     f.line([[cab-1.3,1.864,.917*port],[cab-1.354,1.499,.917*port],[cab-1.365,.754,.917*port]],.018,0x856949);
   }
   q.box(cab-1.362,1.172,0,.095,.985,1.082,0x454c4b);
   q.box(cab-1.423,1.454,0,.033,.361,.88,0x30424a);
   q.pipe([cab+.32,1.945,0],[cab+.32,3.761,0],.054,gun,8,.036,true);
   b.box(cab+.32,3.28,0,.067,.068,1.71,cream);
   b.box(cab+.32,2.959,0,.092,1.68,.092,gun);
   q.pipe([cab+.32,3.73,0],[cab+.32,3.938,0],.082,0xcf5638,7,.063,true);
   f.line([[3.53,.954,.12],[3.791,.872,.243],[4.224,.382,.43],[4.59,-.14,.563]],.024,rope);
   const main=b.send(ship,'西湾 · 渔船放样外壳',hull),near=q.send(ship,'西湾 · 甲板和缆绳',trim),close=f.send(ship,'西湾 · 绞索与护舷',detail);
   main.castShadow=true;fleet.push({ship,yaw,near,close});
 }
 count.skiffs=fleet.length;count.stations=9;w.fleet=fleet;
 return t=>{for(let i=0;i<fleet.length;i++){
   const {ship,yaw}=fleet[i],x=ship.position.x,z=ship.position.z;
   const h=(d,s)=>w.wave(x+cos(yaw)*d+sin(yaw)*s,z-sin(yaw)*d+cos(yaw)*s,t);
   // Four-point support is shore-locked, affected by heading rather than four
   // independent sinusoids; neighbours have different local wave phase.
   const a=h(-2,0),b=h(2,0),l=h(0,-.92),r=h(0,.92);
   ship.position.y=-1.4+.237*(a+b+l+r)+.052*h(0,0);
   ship.rotation.z=.65*atan2(b-a,4);
   ship.rotation.x=-.68*atan2(r-l,1.84);
 }}
}
// Variation in station size is built into the low-poly base; one instance
// is used for each stone. Cross-layer sizes decrease towards the water.
function stoneShape(){
 const g=new T.IcosahedronGeometry(1,0),p=g.attributes.position,cs=[];
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),s=1+.18*sin(13.21*x+2.17*y+22.7*z);
   p.setXYZ(i,x*s+.115*y,Math.min(.74,y*s),z*s+.133*x);
   const m=.72+.23*y+.13*sin(x*4.2+y*3.1+z*19.22);cs.push(m,m,m);
 }
 g.setAttribute('color',new T.Float32BufferAttribute(cs,3));g.computeVertexNormals();return g
}
function rocks(scene,name,mat,g,list){
 if(!list.length)return;
 const m=new T.InstancedMesh(g,mat,list.length),o=new T.Object3D(),c=new T.Color();
 list.forEach(([x,y,z,dx,dy,dz,rx,ry,rz,col,k],i)=>{
   o.position.set(x,y,z);o.scale.set(dx,dy,dz);o.rotation.set(rx,ry,rz);o.updateMatrix();
   m.setMatrixAt(i,o.matrix);m.setColorAt(i,c.setHex(col).multiplyScalar(k));
 });
 m.name=name;m.receiveShadow=true;m.computeBoundingSphere();scene.add(m);return m;
}
function partition(scene,name,mat,g,items,lod,max,span=75,farG=null){
  const clusters=new Map();
  for(const row of items){
    const key=floor(row[0]/span)+'/'+floor(row[2]/span);
    if(!clusters.has(key))clusters.set(key,[]);
    clusters.get(key).push(row)
  }
  for(const list of clusters.values()){
    const mesh=rocks(scene,name,mat,g,list);
    if(farG){
      const distant=rocks(scene,name+' · 中远',mat,farG,list);
      const holder=new T.Group();
      holder.name=name+' · 双层';
      scene.add(holder);holder.add(mesh,distant);
      mesh.castShadow=true;
      lod(mesh,max,distant);
    }else lod(mesh,max);
  }
  return clusters.size
}
function apron(scene,w,U,lod){
 const g=stoneShape(),rnd=rng(133907),slab=new Pack(),rails=new Pack(),stone=standard(),mat=standard({roughness:.56});
 const boulders=[],cobbles=[],c=w.coast,palette=[0x554f48,0x77685e,0x484546,0x5b5e60,0x655e58,0x343a3d];
 for(let i=1;i<c.length;i++){
   const [x,z]=c[i-1],[X,Z]=c[i];
   if(Math.min(z,Z)<20||Math.max(z,Z)>275)continue;
   const L=hypot(X-x,Z-z);if(!L)continue;
   const dx=(X-x)/L,dz=(Z-z)/L,ang=atan2(dx,dz);
   const pt=(d,y,j)=>[x+dx*j-dz*d,y,z+dz*j+dx*d];
   // Match the stone slope to the actual land edge, including the return
   // north of the pavilion. The continuous dark bed closes all voids.
   slab.face(pt(0,-.26,-.13),pt(0,-.26,L+.13),pt(3.27,-1.67,L+.13),pt(3.27,-1.67,-.13),0x4c4946,0x242e31);
   const n=Math.ceil(L/.39);
   rails.pipe(pt(0,.91,0),pt(0,.91,L),.052,0x42474a,8);
   rails.box(...pt(0,.12,L*.5),.074,.05,L+.012,0x40464b,ang);
   for(let j=0;j<n;j++){
     const s=L*j/n;
     rails.box(...pt(0,.492,s),.032,.824,.031,0x44494a,ang);
     if(j%6===0)rails.box(...pt(0,-.003,s),.197,.114,.166,0x484b49,ang);
   }
   for(let r=0;r<6;r++)for(let a=rnd()*.5;a<L;a+=.435+rnd()*.31){
     const dist=.28+.497*r+.17*(rnd()-.5),s=(.31+.268*rnd())*(1-r*.038);
     boulders.push([...pt(dist,-.241-dist*.433+.05*(rnd()-.5),a),s*(1+rnd()*.52),s*(.56+.34*rnd()),s,.3*rnd(),rnd()*tau,.49*rnd(),palette[floor(palette.length*rnd())],.79+rnd()*.44]);
     if(r>0)for(let f=0;f<2;f++){
       const q=.079+.127*rnd();
       cobbles.push([...pt(dist-.17,-.172-dist*.432+q*.34+.022*rnd(),a+.13),q*(.85+rnd()),q*.81,q,.3*rnd(),rnd()*tau,.6*rnd(),palette[floor(palette.length*rnd())],.74+rnd()*.68]);
     }
   }
 }
 const rim=slab.send(scene,'伏波岸线 · 斜置基座',stone);
 rails.send(scene,'伏波岸线 · 竖杆与扶手',mat);
 partition(scene,'伏波岸线 · 破浪砌块',stone,g,boulders,lod,252,70);
 partition(scene,'伏波岸线 · 块石填缝',stone,g,cobbles,lod,58,54);
 w.v8counts.armour=boulders.length;w.v8counts.shingle=cobbles.length;
}
function awnings(scene,w,umbrellas,U,lod){
 const fine=standard({roughness:.65}),cloth=standard({roughness:.8});
 const b=scene.getObjectByName('西湾 · 沙滩与亲水台阶');
 if(b){canvasFinish(b.material,U,'awning');b.castShadow=true;b.receiveShadow=true}
 const ivory=0xe8dccc,oak=0x895534,rope=0xede1c2,ink=0x495455,tone=0xb8af91,rnd=rng(30065);
 let count=0;
 for(const [z,c] of umbrellas){
   const x=w.shoreX(z)+15,y=w.beachY(15,34),blades=new Pack();
   let p=(a,r,h)=>[x+r*sin(a),y+h,z+r*cos(a)];
   for(let i=0;i<12;i++){
     const color=i%2?ivory:c,edge=tint(color,.69);
     for(let j=0;j<7;j++){
       const a=(i+j/7)*tau/12,h=(i+(j+1)/7)*tau/12;
       const sag=t=>1.994-.112*pow(Math.max(0,sin(t*Math.PI/7)),.74);
       const m=sag(j),n=sag(j+1);
       blades.face(p(a,2.372,m),p(h,2.372,n),p(h,2.371,2.098),p(a,2.371,2.098),tint(color,.91),color);
       blades.pipe(p(a,2.372,m),p(h,2.372,n),.0095,ivory,4);
     }
     const a=i*tau/12;
     blades.pipe(p(a,.045,2.908),p(a,2.362,2.129),.0117,tint(ivory,.93),5);
     blades.pipe(p(a,2.365,2.127),p(a,2.367,1.984),.012,edge,5);
   }
   for(const side of [-1,1]){
     const zc=z+side*.927;
     for(const d of [-1,1]){
       const zz=zc+.345*d;
       blades.pipe([x-.73,y+.061,zz],[x-.30,y+.233,zz],.027,oak);
       blades.pipe([x+.56,y+.051,zz],[x+.153,y+.23,zz],.026,oak);
       blades.pipe([x+.56,y+.169,zz],[x+.804,y+.564,zz],.024,oak);
       for(const u of [-.71,.42,.56])blades.pipe([x+u,y+.235,zz],[x+u,y+.235,zz+.035*d],.025,tone,7,.023,true);
       blades.pipe([x-.986,y+.310,zz-.042*d],[x+.322,y+.31,zz-.042*d],.0073,ivory);
     }
     for(const a of [-.71,.56])blades.box(x+a,y+.129,zc,.048,.055,.636,0x7c4e34);
     for(const n of [-1,1])blades.pipe([x+.733,y+.677,zc+n*.302],[x+.875,y+.783,zc+n*.302],.008,rope);
   }
   const clothMesh=blades.send(scene,'西湾 · 滚边与缝线',fine);lod(clothMesh,37);count+=2;
 }
 const shells=[],drift=[],g=stoneShape();
 for(let j=0;j<240;j++){
   const z=-432+rnd()*260,d=4.21+sin(.115*z)*.71+sin(.283*z)*.321+.51*rnd();
   const spread=.16+rnd()*.59;
   for(let k=0;k<9;k++){
     const p=z+(rnd()-.5)*2.61,h=d+(rnd()-.5)*spread*1.74,x=w.shoreX(p)+h,size=.012+.038*rnd()**2;
     const y=w.beachY(h,34)+.005;
     (k<6?shells:drift).push([x,y,p,size*1.22,size*.34,size*.865,rnd()*.22,rnd()*tau,rnd()*.18,
       [0xdcd1b9,0xd1c3aa,0xc4af99,0xa2896c,0x60493c,0x78645a][floor(6*rnd())],.78+rnd()*.53])
   }
 }
 partition(scene,'西湾 · 退潮碎贝',cloth,g,shells,lod,23,57);partition(scene,'西湾 · 潮线细砾',cloth,g,drift,lod,15,57);
 w.v8counts.seats=count;w.v8counts.fragments=shells.length+drift.length;
}
function arcades(scene,w,U,osm,lod){
 const detail=new Pack(),roof=new Pack(),deckMaterial=hardFinish(new T.MeshStandardMaterial({color:0x9b9a90,roughness:.89,side:T.DoubleSide}),U,'base');
 let arches=0,pilasters=0;
 const floors=w.civicFloors=[],shadeP=[],shadeUV=[],shadeI=[];
 const foot=(x,y,z,r,s)=>{
   const o=shadeP.length/3;
   for(const [a,b] of [[-1,-1],[-1,1],[1,1],[1,-1]]){
     shadeP.push(x+r*a,y,z+s*b);shadeUV.push(a,b)
   }
   shadeI.push(o,o+1,o+2,o,o+2,o+3);
 };
 const copper=copperFinish(new T.MeshStandardMaterial({color:0x665d53,roughness:.78,side:T.DoubleSide}),U);
 const slats=copperFinish(new T.MeshStandardMaterial({color:0xa2704b,roughness:.92,side:T.DoubleSide}),U,true);
 for(const b of osm.buildings.filter(b=>[1362883985,1362883987,1362883988].includes(b.id))){
   arches++;
   const pts=b.pts,shape=new T.Shape(pts.map(([x,z])=>new T.Vector2(x,-z)));
   floors.push(pts);
   const surface=new T.ShapeGeometry(shape).rotateX(-Math.PI/2);
   const shell=new T.Mesh(surface,copper);shell.position.y=3.195;
   const liner=new T.Mesh(surface,slats);liner.position.y=2.862;
   shell.receiveShadow=true;shell.name='西湾 · 风化金属板屋盖';liner.name='西湾 · 木饰吊顶';scene.add(shell,liner);
   const floorMesh=new T.Mesh(surface,deckMaterial);floorMesh.position.y=-.148;
   floorMesh.name='西湾 · 弧廊花岗岩铺地';floorMesh.receiveShadow=true;scene.add(floorMesh);
   for(let i=0;i<pts.length;i++){
     const [x,z]=pts[i],[X,Z]=pts[(i+1)%pts.length],L=hypot(X-x,Z-z),a=atan2(X-x,Z-z),N=Math.ceil(L/5);if(!L)continue;
     const bx=(x+X)/2,bz=(z+Z)/2;
     roof.box(bx,-.174,bz,.44,.134,L+.071,0x938a79,a);
     roof.box(bx,2.757,bz,.292,.067,L+.043,0xba9a76,a);
     roof.box(bx,3.118,bz,.427,.056,L+.113,0x603c32,a);
     for(let k=0;k<N;k++){
       const s=k/N,cx=x+(X-x)*s,cz=z+(Z-z)*s;pilasters++;
       foot(cx,-.138,cz,.795,.725);
       for(const [h,r,t,color] of [[.267,.222,.059,0xb3a286],[.335,.178,.038,0x6b443a],[2.474,.175,.039,0x672e26],[2.564,.186,.053,0xb69f81]])
         detail.pipe([cx,h,cz],[cx,h+t,cz],r,color,8,r,true);
       detail.box(cx,2.69,cz,.43,.12,.59,0x7f4637,a);
       detail.box(cx,2.748,cz,.455,.081,.831,0xb99567,a);
     }
   }
 }
 roof.send(scene,'西湾 · 连廊檐口',standard());
 lod(detail.send(scene,'西湾 · 红柱压圈和挑梁',standard({roughness:.69})),91);
 const x=-315.85,z=208.58,center=new Pack(),trim=new Pack(),pattern=new Pack(),bamboo=0xc6a477;
 function ring(g,r,Y,h,wid,c,n=62){
   for(let i=0;i<n;i++){
     const t=(i+.5)*tau/n;
     g.box(x+cos(t)*r,Y,z+sin(t)*r,wid,h,r*tau/n+.023,c,-t);
   }
 }
 ring(pattern,5.23,-.099,.019,.33,0x8e7969,8);ring(pattern,6.52,-.118,.022,.175,0x898072);
 ring(pattern,7.75,-.139,.021,.142,0x978972);
 for(let k=0;k<8;k++){
   const a=Math.PI/8+tau*k/8,X=x+cos(a)*4.5,Z=z+sin(a)*4.5;
   for(const [h,r,depth,col] of [[.278,.299,.087,0xb0a48a],[.391,.262,.028,0xb8ac90],[3.029,.266,.056,0xba986b],[3.314,.34,.079,0x876945]]){
     center.pipe([X,h,Z],[X,h+depth,Z],r,col,12,r,true);
   }
   foot(X,-.089,Z,.904,.84);
   const A=[X,3.225,Z],Y=3.798,R=6.04;
   center.pipe(A,[x+cos(a)*R,Y+.36,z+sin(a)*R],.085,0x67503b,8);
   const b=a+Math.PI/4;
   for(let i=0;i<=11;i++){
     const f=(i+.3)/12,P=avg([cos(a),0,sin(a)],[cos(b),0,sin(b)],f);
     const X=x+6.39*P[0],Z=z+6.39*P[2];
     const H=3.745+.54*pow(2*f-1,4);
     trim.pipe([X,H,Z],[x+6.57*P[0],H-.009,z+6.57*P[2]],.073,0x635344,8,.073,true);
     trim.pipe([x+4.31*P[0],3.36,z+4.31*P[2]],[X,H-.079,Z],.059,0x755a42,5);
   }
 }
 const m=scene.getObjectByName('伏波文化园 · 八角双檐亭与广场');
 if(m){canvasFinish(m.material,U,'pagoda');m.receiveShadow=true;m.castShadow=true}
 center.send(scene,'西湾 · 凉亭柱脚与桁架',standard());
 pattern.send(scene,'西湾 · 八角亭环形石带',standard());
 lod(trim.send(scene,'西湾 · 檐椽和瓦当',standard({roughness:.69})),85);
 const shadowG=new T.BufferGeometry();
 shadowG.setIndex(shadeI);shadowG.setAttribute('position',new T.Float32BufferAttribute(shadeP,3));
 shadowG.setAttribute('uv',new T.Float32BufferAttribute(shadeUV,2));
 const penumbra=new T.ShaderMaterial({
   uniforms:U,side:T.DoubleSide,transparent:true,depthWrite:false,
   vertexShader:`varying vec2 stepUV;void main(){stepUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform float uNight; varying vec2 stepUV; void main(){
    float q=dot(stepUV,stepUV);
    float p=exp(-4.8*q)*(1.-smoothstep(.48,1.,q));
    gl_FragColor=vec4(.039,.031,.029,p*(.58-.22*uNight));}`
 });
 const sh=new T.Mesh(shadowG,penumbra);sh.name='西湾 · 柱脚积灰与近影';scene.add(sh);
 w.v8counts.arcades=arches;w.v8counts.pilasters=pilasters;
}
function plantings(scene,w,U,lod){
 const r=rng(47193),compact=matchMedia('(pointer:coarse)').matches,dense=compact?.57:1;
 const stems=w.segments.filter(o=>o.kind==='tree').map(t=>t.a).filter(([x,z])=>{
   const d=x-w.shoreX(z)-w.beachWidth(z);
   return z>-475&&z<358&&d>=4&&d<((z>10&&z<297)?114:48)&&w.sample(x,z).terrain==='grass'
 });
 const foliage=standard({roughness:.76,emissive:0x17230a,emissiveIntensity:.71});
 foliage.onBeforeCompile=s=>{
   Object.assign(s.uniforms,U);
   s.vertexShader='uniform float uClock;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     float drift=sin(position.x*.43+position.z*.29+uClock*1.38)+sin(position.z*1.11-uClock*1.07);
     transformed.x+=.025*drift*smoothstep(-.19,2.3,position.y);
     transformed.z+=.014*drift*smoothstep(-.11,1.14,position.y);
   `)
 };
 const canopy=standard({roughness:.86,emissive:0x102010,emissiveIntensity:.4}),bushes=[],trunks=new Pack(),shade=[],beds=[];
 const near=new Map(),shadow=new Pack(),dark=0x273428;
 const cell=(x,z)=>{let k=floor(x/44)+'_'+floor(z/44);if(!near.has(k))near.set(k,new Pack());return near.get(k)};
 const tones=[0x638541,0x7b8b41,0x366842,0x446931,0x9aa358,0x537b35];
 const inside=(x,z,pts)=>{
   let hit=false;
   for(let i=0,j=pts.length-1;i<pts.length;j=i++){
     let [ax,az]=pts[i],[bx,bz]=pts[j];
     if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)hit=!hit
   }
   return hit
 };
 const masked=(x,z)=>z>29&&z<289&&(w.civicFloors||[]).some(pts=>inside(x,z,pts));
 const at=(x,z)=>w.sample(x,z).terrain==='grass'&&!masked(x,z)&&!masked(x+.64,z)&&!masked(x-.64,z)&&!masked(x,z+.64)&&!masked(x,z-.64);
 // Underplantings sit in the existing tree capsules. No opaque shrub or stem
 // intrudes into an existing traversal, accessible ramp, opening, or vault.
 function bush(x,z,a,h,n,wide){
   const p=cell(x,z),color=tones[floor(r()*tones.length)];
   for(let k=0;k<n;k++){
     const b=a+k*2.399+r()*.32,d=.54+r()*.47;
     p.leaf(x-.03*cos(b),-.239,z-.03*sin(b),b,h*d,wide*d,tint(color,.83+.39*r()),.046+r()*.036,.61+r()*.47)
   }
 }
 for(const [x,z] of stems){
   const abundance=.63+r()*.61;
   for(let k=0;k<14*dense;k++){
     const a=r()*tau,h=.58+r()*2.14,px=x+cos(a)*h,pz=z+sin(a)*h;
     if(!at(px,pz))continue;
     bush(px,pz,a,.15+abundance*.34*r(),6,.34)
   }
   // Lower lateral sprays sit on each existing planted stem, not floating cards.
   if(r()>.77)continue;
   const fall=.81+r()*.65,level=2.53+1.29*r(),tone=tones[floor(r()*tones.length)];
   const n=4+floor(r()*2);
   for(let k=0;k<n;k++){
     const a=k*2.399+r(),amp=fall*(1.1+1.5*r()),Y=level+r()*.75;
     const Q=[x+cos(a)*amp,Y+.53,z+sin(a)*amp],B=[x+.52*cos(a)*amp,Y-.11,z+.52*sin(a)*amp];
     trunks.pipe([x,level-.44,z],B,.07,0x695542,5,.048);
     trunks.pipe(B,Q,.048,0x645340,5,.022);
     for(let j=0;j<6;j++){
       const b=a+j*2.41,h=.16+.84*r();
       const X=Q[0]+h*cos(b),Z=Q[2]+h*sin(b),Y=Q[1]+.14+r()*.6;
       const sc=.43+.48*r();
       bushes.push([X,Y,Z,1.29*sc,.85*sc,sc,.2*r(),r()*tau,.4*r(),tone,.7+.47*r()]);
       const p=cell(X,Z);
       if(j%2)for(let n=0;n<7;n++){
         const theta=b+n*2.399; p.leaf(X+.71*sc*cos(theta),Y+r()*.52,Z+.69*sc*sin(theta),theta,.12+r()*.11,.28+r()*.24,tint(tone,1.18),.086,.76)
       }
     }
   }
   shade.push([x,z,2.8+fall*.9]);
 }
 // Keep scrub out of the jogging lane and the wheelchair ramp.
 for(let i=0;i<492*dense;i++){
   const z=-445+r()*786;if(Math.abs(z+325)<5||Math.abs(z+258)<5)continue;
   const d=(z>15?11.2:9.82)+r()*(z>15?12:8);
   const x=w.shoreX(z)+w.beachWidth(z)+d;
   if(!at(x,z)||w.sample(x-.28,z).terrain!=='grass'||w.sample(x+.28,z).terrain!=='grass')continue;
   for(let j=0;j<6;j++){
     const a=r()*tau,D=r()*.69,X=x+D*cos(a),Z=z+D*sin(a);
     if(!at(X,Z))continue;
     bush(X,Z,a,.096+r()*.257,7,.19+r()*.16);
   }
 }
 // Low clipped beds follow the landward side of the main path. Gaps are
 // retained at the radial walks. A soil strip and accent grass soften the hard edge.
 const bedsGeo=new Pack(),pads=[];
 const route=w.publicPath;
 for(let iz=0;iz<route.length-1;iz++){
   const [x,z]=route[iz],[X,Z]=route[iz+1],L=hypot(X-x,Z-z);if(!L||z<35||z>275)continue;
   const u=(X-x)/L,v=(Z-z)/L;
   for(let offset of [8.9,9.32,9.76,10.12,10.47,10.86]){
     for(let j=0;j<L;j+=.41){
       const x1=x+j*u+offset*v,z1=z+j*v-offset*u;
       if(!at(x1,z1)||!at(x1+.25*v,z1-.25*u)||!at(x1-.38*v,z1+.38*u))continue;
       const a=atan2(u,v),J=r()*.27,h=.094+r()*.11;
       const c=offset<9.5?0x668138:offset<10.6?0x375635:0x60563b;
       pads.push([x1,-.218,z1,.43+J,h,.39+J,.12*r(),a,r()*.18,c,.76+r()*.55]);
       if(offset<9.5||r()>.76)bush(x1,z1,r()*tau,h+.13*r(),7,.28);
     }
   }
 }
 // Bordered, low lawn strips follow the outer turn, inset from the white
 // painted line. Slots stay open at both crosswalks and the pavilion stairs.
 let bedding=0;
 for(const [a,b] of [[102,112],[139,165],[178,190],[222,231],[239,249]]){
   const curve=route.filter(([,z])=>z>a-5&&z<b+5);
   if(curve.length<3)continue;
   const path=new T.CatmullRomCurve3(curve.map(([x,z])=>new T.Vector3(x,0,z)));
   const samples=path.getSpacedPoints(Math.ceil(path.getLength()/.22)),lip=[];
   let prev=[];
   for(let j=1;j<samples.length-1;j++){
     const {x,z}=samples[j];if(z<a||z>b)continue;
     const d=samples[j+1].clone().sub(samples[j-1]).normalize();
     const width=Math.min(.79,sqrt(Math.max(.002,Math.min(z-a,b-z)))*.58);
     const point=(offset,h)=>[x+d.z*(3.36+offset),h,z-d.x*(3.36+offset)];
     const next=[point(-width,-.143),point(width,-.143)];
     if(prev.length){
       bedsGeo.face(prev[0],next[0],next[1],prev[1],0x464833);
       for(let k=0;k<2;k++)bedsGeo.pipe(prev[k],next[k],.057,0xaca89b,5);
     }
     prev=next;
     const [X,Y,Z]=point((r()-.5)*width*1.4,-.136);
     const color=r()>.54?0x496929:0x355235;
     pads.push([X,Y,Z,.26+width*.15,.126+r()*.073,.24+r()*.11,.14*r(),r()*tau,.05*r(),color,.96+r()*.51]);
     if(r()>.36)bush(X,Z,r()*tau,.28+r()*.18,7,.218);
     bedding++;
   }
 }
 bedsGeo.send(scene,'西湾 · 弧形绿带压石',standard());
 w.v8counts.bedging=bedding;
 const foliageShape=new T.IcosahedronGeometry(1,1),pos=foliageShape.attributes.position,colors=[];
 for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),q=.92+.11*sin(x*17.24+y*8.5-z*18.88);
   pos.setXYZ(i,x*q,y*(.96+.12*q),z*q);
   const sun=.81+.31*y+.11*sin(x*13.+z*11.);
   colors.push(sun*1.04,sun,sun*.87);
 }
 foliageShape.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 w.v8counts.layered=partition(scene,'西湾 · 林缘下层树冠',canopy,foliageShape,bushes,lod,47,73,stoneShape());
 if(pads.length)partition(scene,'西湾 · 绿篱绒面带',canopy,stoneShape(),pads,lod,111,65);
 w.v8counts.clipped=pads.length;

 trunks.send(scene,'西湾 · 海风下层侧枝',standard());
 for(const p of near.values())lod(p.send(scene,'西湾 · 林下蕨叶',foliage),compact?25:47);
 // A shaded, mottled base prevents newly added lower branches reading as
 // weightless at a distance beyond the dynamic contact shadow frustum.
 const mats=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
   uniforms:U,vertexShader:`varying vec2 vT;void main(){vT=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform float uNight;varying vec2 vT;void main(){
     float r=dot(vT,vT);gl_FragColor=vec4(.024,.054,.038,(1.-smoothstep(.07,1.,r))*(.27-.16*uNight));}`});
 const p=[],uv=[],idx=[];
 for(const [x,z,d] of shade){
   const n=p.length/3;
   for(const [a,b] of [[-1,-1],[-1,1],[1,1],[1,-1]]){p.push(x+a*d,-.241,z+b*d);uv.push(a,b)}
   idx.push(n,n+1,n+2,n,n+2,n+3)
 }
 if(p.length){
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
   const weight=new T.Mesh(g,mats);weight.name='西湾 · 林地近影';scene.add(weight)
 }
 w.v8counts.grove=stems.length;w.v8counts.crowns=bushes.length;w.v8counts.fernCells=near.size;
}
function lamps(scene,w,U){
 // Warm pools and flush reflectors are attached to existing perimeter posts.
 // They switch with the game clock and never spawn per-post point lights.
 const p=[],uv=[],idx=[],emit=new Pack(),metal=new Pack();
 let count=0;
 for(const f of w.segments.filter(e=>e.kind==='seawall')){
   const [x,z]=f.a,[X,Z]=f.b,d=hypot(X-x,Z-z);if(!d||Math.abs(z)>490||d<.16)continue;
   if((z<-100&&(count++%9)!==0)||z>20&&d<5)continue;
   const a=atan2(X-x,Z-z);
   const qx=x+(Z-z)*.075/d,qz=z-(X-x)*.075/d;
   metal.box(qx,.284,qz,.102,.109,.307,0x514f46,a);
   emit.box(qx+(Z-z)*.053/d,.287,qz-(X-x)*.053/d,.022,.065,.219,0xf8dcaa,a);
   const n=p.length/3;
   for(const [u,v] of [[-1,-1],[-1,1],[1,1],[1,-1]]){
     p.push(qx+cos(a)*(1+u*.93)+sin(a)*v*2.08,-.175,qz-sin(a)*(1+u*.93)+cos(a)*v*2.08);
     uv.push((u+1)*.5,v)
   }
   idx.push(n,n+1,n+2,n,n+2,n+3)
 }
 const gm=standard({emissive:0xffbf73,emissiveIntensity:0});
 emit.send(scene,'西湾 · 嵌入式堤灯',gm);metal.send(scene,'西湾 · 护栏灯座',standard());
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
 const mat=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
   vertexShader:`varying vec2 point;void main(){point=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform float uNight,uWarm;varying vec2 point;void main(){
    float r=dot(point,point);gl_FragColor=vec4(.87,.57,.31,(1.-smoothstep(.001,1.,r))*(.32*uNight+.045*uWarm));}`});
 const pool=new T.Mesh(g,mat);pool.name='西湾 · 堤灯照面';scene.add(pool);w.v8counts.lights=idx.length/6;
 return ()=>{pool.visible=U.uNight.value+U.uWarm.value>.2;gm.emissiveIntensity=U.uNight.value*2.16+U.uWarm.value*.34}
}
export function shoreScenery(scene,w,umbrellas,tracks,U){
 const cells=[],small=matchMedia('(pointer:coarse)').matches,lod=(o,d,far=null)=>{
   if(!o)return;
   if(o.isInstancedMesh)o.computeBoundingBox();else o.geometry.computeBoundingBox();
   cells.push([o,(o.isInstancedMesh?o.boundingBox:o.geometry.boundingBox).clone(),small?d*.71:d,far])
 };
 awnings(scene,w,umbrellas,U,lod);apron(scene,w,U,lod);
 const nightLight=lamps(scene,w,U);
 w.paveArcades=osm=>arcades(scene,w,U,osm,lod);
 let init=false;
 w.coastView=(camera,t)=>{
   if(!init){init=true;w.publicPath=tracks[0];
     plantings(scene,w,U,lod);
     const m=scene.getObjectByName('西湾 · 红柱弧廊与弧形花坛');
     if(m){canvasFinish(m.material,U,'gallery');m.receiveShadow=true;m.castShadow=true}
     w.v8counts.detailBatches=cells.length;
   }
   const p=camera.position;
   nightLight();
   for(const [o,b,d,far] of cells){const r=b.distanceToPoint(p);o.visible=r<d;if(far)far.visible=r>=d&&r<219;}
   for(const {ship,near,close} of w.fleet){
     const d=ship.position.distanceToSquared(p);
     near.visible=d<(small?96*96:164*164);close.visible=d<(small?32*32:68*68)
   }
 };
}
// Shallow-water ecology is an illustrative game environment, not a claim
// about a particular species at this real-world coordinate. Everything is
// deterministic and anchored to the same bathymetry as the player and camera.
export function bottomLife(group,w,rock,U,model,compact,optics){
 const r=rng(415893),patches=new Map(),m=new T.ShaderMaterial({uniforms:U,side:T.DoubleSide,
  vertexShader:`attribute vec3 color;varying vec3 point,N,tint;
    uniform float uClock;
    void main(){point=position;N=normal;tint=color;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);}`,
  fragmentShader:optics+`varying vec3 point,N,tint;
    void main(){
      float far=1.-smoothstep(17.,30.,length(point-cameraPosition));
      float sun=.64+.44*abs(dot(normalize(N),normalize(vec3(-.48,.82,.24))));
      vec3 color=diffuseWater(point,tint*sun,.97);
      gl_FragColor=vec4(mix(uSeaFog,color,far),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
 const at=(x,z)=>{const region=floor(x/28)+':'+floor(z/31);if(!patches.has(region))patches.set(region,new Pack());return patches.get(region)};
 let beds=0,shells=0,fans=0;
 const per=compact?4:8;
 for(const {x,z,rx,rz,h} of rock.rocks){
   if(x<w.shoreX(z)-112||z> -155||z< -445)continue;
   const g=at(x,z),a=r()*tau;
   for(let k=0;k<per;k++){
     const t=a+r()*2.4,scale=.62+r()*.58,X=x+rx*scale*cos(t),Z=z+rz*scale*sin(t),Y=model.floor(X,Z);
     const c=[0x97673f,0x636839,0x5c6f4a,0x75673e,0xc08b56][floor(r()*5)];
     const rad=.042+.095*r();
     // Small sessile tubes, shell rims and rust-coloured nodules group along
     // a rock's lee side and remain low enough to keep every dive path open.
     const H=rad*(.38+r()*.83);
     g.pipe([X,Y-.04,Z],[X+.027*cos(t),Y+H,Z+.027*sin(t)],rad,c,5,rad*.67,true);beds++;
     if(k===1||k===3){
       const p=[X,Y+.024,Z],q=[X+.06*cos(t),Y+.16,Z+.06*sin(t)];
       g.pipe(p,q,.025,c,4,.016);
       for(let j=-2;j<=2;j++){
         const ht=.23+r()*.17,tip=[q[0]+cos(t)*j*.095,q[1]+ht*.64,q[2]+sin(t)*j*.095];
         g.pipe(q,tip,.014,0xb67442,4,.006);
         for(const side of [-1,1]){
           const v=avg(q,tip,.54);
           g.pipe(v,[tip[0]+side*.052*cos(t),tip[1]-.032,tip[2]+side*.052*sin(t)],.009,0xca9360,4,.004);
         }
       }fans++
     }
   }
 }
 for(let i=0;i<(compact?260:470);i++){
   const z=-439+276*r(),x=w.shoreX(z)-6.5-90*r(),g=at(x,z);
   for(let k=0;k<11;k++){
     const X=x+(r()-.5)*2.7,Z=z+(r()-.5)*3.8,Y=model.floor(X,Z),t=tau*r(),d=.044+.089*r();
     const c=[0xe2ca9d,0x675649,0x84725b,0xc1946b][floor(r()*4)];
     for(let j=0;j<4;j++){
       const a=t+j*.619,b=t+(j+1)*.619;
       g.tri([X,Y+.015,Z],[X+d*cos(a),model.floor(X+d*cos(a),Z+d*sin(a))+.013+d*.24*sin(j*1.1),Z+d*sin(a)],[X+d*cos(b),model.floor(X+d*cos(b),Z+d*sin(b))+.015,Z+d*sin(b)],tint(c,.77+.28*r()));
     }shells++
   }
 }
 for(const p of patches.values()){
   const o=p.send(group,'潮下带 · 附着生物与碎贝',m);if(!o)continue;
   o.userData.compass=2;
 }
 Object.assign(w.v8counts,{beds,shells,fans,patches:patches.size});
}

