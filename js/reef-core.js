// Original survey renderer for the Xiwan side trip. Position in metres; sea surface y=0.
// The two sites are imaginary; no habitats or animals are inserted into the main city.
import * as T from 'three';
const {sin,cos,sqrt,max,min,abs,PI}=Math;
export const tau=2*PI,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),clamp=T.MathUtils.clamp;
export const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
export const rgb=c=>typeof c==='number'?[(c>>16)/255,((c>>8)&255)/255,(c&255)/255]:c;
export const tone=(a,b,t)=>{a=rgb(a);b=rgb(b);return a.map((v,i)=>v+(b[i]-v)*t)};
export const scale=(c,f)=>rgb(c).map(k=>f*k);

// Batched geometry: no per-polyp objects or scene traversal. Surface colors are
// sRGB paint values; the water shader applies path-dependent filtration below.
export class Batch{
 constructor(){this.p=[];this.c=[];this.f=[]}
 point(x,y,z,c){this.p.push(x,y,z);this.c.push(...rgb(c));return this.p.length/3-1}
 tri(a,b,c){this.f.push(a,b,c)}
 quad(a,b,c,d){this.f.push(a,b,c,a,c,d)}
 grid(nx,ny,fn,loop=false){
   const k=this.p.length/3,m=loop?nx:nx+1;
   for(let j=0;j<=ny;j++)for(let i=0;i<m;i++){
     fn(i/nx,j/ny,i,j);
     if(j>0&&(i>0||loop)){const b=k+j*m+i,a=i===0?b+nx-1:b-1;this.quad(a-m,b-m,b,a)}
   }
 }
 blob(x,y,z,w,h,d,c,n=10,jag=0,rot=0){
   const C=cos(rot),S=sin(rot);
   this.grid(n,max(4,Math.floor(n*.55)),(u,v)=>{
     const a=u*tau,b=(v-.5)*PI;
     const q=1+jag*(.46*sin(3*a+4*b)*cos(b)+.33*sin(7*a-b*3.4)*cos(b)+.21*sin(5*b));
     const X=cos(a)*cos(b)*q*w,Y=sin(b)*q*h,Z=sin(a)*cos(b)*q*d;
     this.point(x+X*C-Y*S,y+X*S+Y*C,z+Z,typeof c==='function'?c(a,b,u,v):scale(c,.83+.2*sin(b)+.08*q))
   },true)
 }
 pipe(points,radii,c,n=7,aspect=1){
   const ps=points.map(v=>v.isVector3?v:V(...v));let prior;
   for(let j=0;j<ps.length;j++){
     const f=j/(ps.length-1),p=ps[j],r=typeof radii==='number'?radii:radii[j];
     const dir=ps[min(ps.length-1,j+1)].clone().sub(ps[max(0,j-1)]).normalize();
     if(!prior)prior=abs(dir.y)>.88?V(1,0,0):V(0,1,0);
     const cross=V().crossVectors(dir,prior).normalize(),side=V().crossVectors(cross,dir).normalize();prior=side;
     const base=this.p.length/3;
     for(let i=0;i<n;i++){
       const a=tau*i/n,k=sin(a)*r,h=cos(a)*r*aspect;
       this.point(p.x+k*cross.x+h*side.x,p.y+k*cross.y+h*side.y,p.z+k*cross.z+h*side.z,typeof c==='function'?c(f,a,j):c);
       if(j){const m=base+i,l=base+(i+1)%n;this.quad(m-n,l-n,l,m)}
     }
   }
 }
 leaf(p,q,r,c){
   const a=this.point(...p,c),b=this.point(...q,c),k=this.point(...r,scale(c,.88));
   this.tri(a,b,k)
 }
 mesh(mat){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
   g.setIndex(this.f);g.computeVertexNormals();const m=new T.Mesh(g,mat);return m
 }
}
// Periodic rippled light caustics, grains and smooth noise are packed into one repeat tile.
let maps;
function waves(){
 if(maps)return maps;
 const n=384,r=rng(9042),data=new Uint8Array(n*n*4);
 const phases=Array.from({length:9},()=>[r()*tau,r()*tau]);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const k=(j*n+i)*4,x=tau*i/n,y=tau*j/n;
   let a=0,b=0;
   for(let o=0;o<8;o++){
     const u=(o%3)+1,v=(o*o+o+1)%6+1;
     a+=sin(x*u+v*y+phases[o][0])*.192;
     b+=cos(x*v-u*y+phases[o][1])*.192;
   }
   const m=sin(5*x+1.7*b+1.38*sin(3*y+a)),t=cos(5*y+2.7*a+1.26*cos(2*x+b));
   const f=m+t*.92+.41*sin(4*x-4*y+b);
   data[k]=Math.floor(255*Math.exp(-24*f*f));data[k+1]=Math.floor(clamp(.5+.39*a,0,1)*255);
   data[k+2]=Math.floor(r()*255);data[k+3]=Math.floor(255*clamp(.5+b*.3,0,1));
 }
 maps=new T.DataTexture(data,n,n,T.RGBAFormat);maps.wrapS=maps.wrapT=T.RepeatWrapping;
 maps.generateMipmaps=true;maps.magFilter=T.LinearFilter;maps.minFilter=T.LinearMipmapLinearFilter;maps.needsUpdate=true;return maps;
}
const vertex=`
 attribute vec3 color;uniform float clock,style;varying vec3 world,paint,n;
 void main(){
   vec3 p=position;
   if(style==2.){p.x+=.043*sin(clock*1.3+p.x*1.9+p.z*2.)*max(0.,color.g*.8);p.z+=.032*sin(clock*.94+1.64*p.x);}
   if(style==3.)p.z+=.115*min(1.,p.x*p.x*1.55)*sin(clock*4.78+p.x*3.7);
   world=(modelMatrix*vec4(p,1.)).xyz;paint=color;
   n=normalize(mat3(modelMatrix)*normal);
   gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`;
const water=`
 uniform float clock,ash;uniform sampler2D waves;
 vec3 seaColor(vec3 ray){
   float up=smoothstep(-.43,.78,ray.y);
   vec3 a=mix(vec3(.014,.126,.24),vec3(.013,.19,.204),ash);
   vec3 b=mix(vec3(.15,.73,.80),vec3(.15,.60,.59),ash);
   return mix(a,b,.12+.85*up);
 }
 float shaft(vec3 ray,vec3 p){
   float skew=.43*ray.y+ray.x;
   float u=skew*1.22+ray.z*.216+.012*sin(clock*.176)+.004*p.x;
   float k=texture2D(waves,vec2(u,.16+clock*.0039)).g;
   return smoothstep(.33,.88,k)*(.016+.05*smoothstep(-.39,.69,ray.y));
 }
`;
const fragment=water+`
 varying vec3 world,paint,n;uniform float style;
 void main(){
   vec3 view=world-cameraPosition;
   float d=length(view);vec3 ray=view/d;
   vec3 N=normalize(n);
   if(dot(N,ray)>0.)N=-N;
   vec3 col=paint;
   vec2 uv=world.xz+world.y*vec2(-.43,-.26);
   vec4 s=texture2D(waves,uv*.127+vec2(.013,.009)*clock);
   vec4 t=texture2D(waves,uv.yx*.188+vec2(.01,-.008)*clock+.048*s.ga);
   if(style==1.){
     vec2 g=world.xz;
     float grain=texture2D(waves,g*.112).b+texture2D(waves,g*.638).b-.96;
     float ridges=sin(27.*g.y+2.74*sin(g.x*1.2+world.z*.55)+s.g*.23);
     float fade=1.-smoothstep(4.5,21.,d);
     col*=1.+.21*grain+.065*ridges*fade+.032*sin(g.y*46.+.56*g.x)*fade;
     float sparkle=smoothstep(.81,.96,texture2D(waves,g*.087).b);
     col+=vec3(.15,.13,.1)*sparkle*fade;
   }else if(style!=2.){
     vec2 uv2=(world.xz+world.y*vec2(.31,.78));
     vec4 detail=texture2D(waves,uv2*.41);
     float pore=texture2D(waves,uv2*1.76).g;
     float fleck=texture2D(waves,uv2*2.17).r;
     col*=.74+.24*detail.g+.21*pore+.077*detail.b;
     col+=vec3(.078,.056,.023)*fleck*(.64+detail.a*.66);
   }
   vec3 light=normalize(vec3(.43,1.,.26));
   float lit=clamp(dot(N,light),0.,1.);
   float sheen=pow(max(dot(light,reflect(ray,N)),0.),15.);
   float caustic=(s.r*.49+t.r*.37+s.r*t.r*.32)*(.24+.76*lit)*exp(world.y*.067);
   col*=.65+.42*lit+.054*N.y+caustic;
   col+=vec3(.05,.12,.13)*sheen*(style==1.?.2:1.);
   vec3 trans=exp(-d*mix(vec3(.084,.037,.022),vec3(.084,.055,.051),ash));
   col*=mix(vec3(1.),vec3(.81,.95,.993),smoothstep(1.,11.,-world.y));
   vec3 waterTint=seaColor(ray);
   col=mix(waterTint,col,trans);
   col=mix(col,waterTint,smoothstep(11.,31.,d)*.93);
   col+=vec3(.86,1.,.96)*shaft(ray,cameraPosition)*smoothstep(1.,12.,d);
   gl_FragColor=vec4(col,1.);
 }`;
export function waterPaint(scene,ash){
 const uniforms={clock:{value:0},ash:{value:+ash},waves:{value:waves()}};
 const materials=Array.from({length:4},(_,i)=>new T.ShaderMaterial({
   vertexShader:vertex,fragmentShader:fragment,uniforms:{...uniforms,style:{value:i}},side:T.DoubleSide
 }));
 const dome=new T.Mesh(new T.SphereGeometry(67,36,18),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
   uniforms,vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:water+`
    varying vec3 dir;
    void main(){
      vec3 ray=normalize(dir),col=seaColor(ray);
      float up=smoothstep(-.016,.38,ray.y);
      vec2 q=cameraPosition.xz+ray.xz*max(.26,-cameraPosition.y)/max(.035,ray.y);
      vec4 b=texture2D(waves,q*.069+vec2(.006,-.013)*clock);
      vec4 m=texture2D(waves,q.yx*.22+vec2(.021,.014)*clock+b.ga*.088);
      float sun=pow(max(dot(normalize(vec3(.43,1.,.26)),ray),0.),28.);
      float ripple=smoothstep(.36,.82,b.g*.7+.3*m.a);
      vec3 refract=mix(vec3(.018,.236,.31),vec3(.61,.97,.93),ripple*.69+m.r*.14);
      col=mix(col,refract,up*.61);
      col+=up*sun*(.45+.34*m.g)+.18*up*pow(b.r*m.r,.57);
      col+=shaft(ray,cameraPosition)*vec3(.88,1.,1.);
      gl_FragColor=vec4(col,1.);
    }`}));
 dome.renderOrder=-10;scene.add(dome);
 scene.add(new T.HemisphereLight(0xc9ffff,0x38798a,2.18));const sun=new T.DirectionalLight(0xe0fff1,2.48);sun.position.set(4,9,3);scene.add(sun);
 scene.fog=new T.FogExp2(ash?0x206a69:0x195e83,.11);
 const count=700,pos=new Float32Array(count*3),rand=rng(192);
 for(let i=0;i<count;i++){pos[i*3]=rand()*40-20;pos[i*3+1]=-rand()*13;pos[i*3+2]=rand()*38-24}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));
 const particles=new T.Points(g,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`uniform float clock;varying float a;void main(){
    vec3 p=position+vec3(.7*sin(clock*.31+position.y),.2*cos(clock*.34+position.z),.18*clock);
    p.z=mod(p.z+24.,38.)-24.;vec4 m=modelViewMatrix*vec4(p,1.);a=.48*(1.-smoothstep(1.,12.,-m.z));
    gl_PointSize=clamp(8./-m.z,1.,3.);gl_Position=projectionMatrix*m;}`,
   fragmentShader:`varying float a;void main(){gl_FragColor=vec4(.7,1.,.97,a*(1.-smoothstep(.14,.49,distance(gl_PointCoord,vec2(.5)))));}`}));
 scene.add(particles);
 return {materials,tick(t,camera){uniforms.clock.value=t;dome.position.copy(camera.position)}}
}
