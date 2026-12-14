// Original 云湾 / C46 compact. Local frame: nose −Z, driver's side −X, millimetric reveals.
// Fixed pieces are merged by finish. The driver leaf is a real aperture all the way to the floor.
// No exterior overlays or opaque glass in the visible driver cell.
import * as T from 'three';
import {builder} from './street-mesh.js';
const V=(...a)=>new T.Vector3(...a),pi=Math.PI, {sin,cos,abs,pow,sqrt,max,min,sign,hypot}=Math;
const dark=0x13202b,seal=0x0f151c,steel=0x374857,chrome=0xb8d3dc,paint=0x147fa1,under=0x0b465d,
 trim=0x475864,leather=0x884b36,stitch=0xd29b73;
export const hinge=[-.895,0,-.771],leafAngle=1.045,knob=[-.945,.765,.209],pull=[-.757,.691,-.402];
const mix=(a,b,k)=>a+(b-a)*k,ss=x=>min(1,max(0,x)),sq=x=>x*x;
const axis=(v,e=.4)=>sign(v)*pow(abs(v),e);
const curve=(l,x)=>{
 let i=0;while(i<l.length-2&&l[i+1][0]<x)i++;
 const [a,b,c,d]=[l[max(0,i-1)],l[i],l[i+1],l[min(l.length-1,i+2)]],w=c[0]-b[0];
 const u=ss((x-b[0])/w),m=u*(1-u);
 return b.slice(1).map((v,j)=>{
   j++;return mix(v,c[j],u*u*(3-2*u))+w*m*((1-u)*(c[j]-a[j])/(c[0]-a[0])-u*(d[j]-v)/(d[0]-b[0]))
 })
};
function grid(m,n,get){
 const p=[],ix=[];
 for(let j=0;j<=n;j++)for(let i=0;i<=m;i++){
   const a=p.length/3;p.push(...get(i/m,j/n));
   if(j&&i)ix.push(a-2-m,a-1,a,a-2-m,a,a-1-m)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g
}
function ribbon(b,c,m,n,fn){b.geo(grid(m,n,fn),c)}
function arc(b,c,r,fn,n=16,sides=6){
 const pts=[];for(let i=0;i<=n;i++)pts.push(V(...fn(i/n)));
 b.geo(new T.TubeGeometry(new T.CatmullRomCurve3(pts),n,r,sides,false),c)
}
function cushion(b,c,x,y,z,w,h,d,e=.4,r=0){
 const g=grid(24,12,(u,v)=>{
    const a=pi*2*u,p=(v-.5)*pi;
    return [w*axis(cos(p)*cos(a),e),h*axis(sin(p),e),d*axis(cos(p)*sin(a),e)]
 });g.rotateX(r);g.translate(x,y,z);b.geo(g,c)
}
function surface(type){
 const gloss=type==='paint',glass=type==='glass',lit=type==='led'||type==='brake';
 const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:gloss?.36:glass?.1:lit?0:.16,
    roughness:gloss?.225:glass?.12:lit?.24:.47,transparent:glass,opacity:glass?.37:1,depthWrite:!glass});
 if(lit){mat.emissive.setHex(type==='brake'?0xff180c:0xaffaff);mat.emissiveIntensity=type==='brake'?.61:.94}
 if(glass||gloss){
    mat.customProgramCacheKey=()=>type+'-xiwan-3';
    mat.onBeforeCompile=s=>{
      s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',[
        'vec3 inc = normalize(vViewPosition);',
        'vec3 rr = inverseTransformDirection(reflect(-inc,normal),viewMatrix);',
        'float fr = pow(1.-clamp(dot(normal,inc),0.,1.),2.85);',
        'float a=atan(rr.z,rr.x);',
        'float col=fract(sin(floor(a*18.0)*41.471)*4123.53);',
        'float brow=.051+.044*col+.022*sin(a*3.);',
        'float mixh=smoothstep(brow-.054,brow+.048,rr.y);',
        'vec3 sky=mix(vec3(1.05,1.22,1.33),vec3(.21,.54,.91),smoothstep(.058,.91,rr.y));',
        'vec3 env=mix(vec3(.042,.058,.078)+.038*col,sky,mixh);',
        'float rim=exp(-pow(abs(rr.y-.035)*31.,2.))*mix(.45,.97,col);',
        'float fade=clamp(length(outgoingLight)*2.12,.148,1.);',
        glass?'outgoingLight=outgoingLight*.38+env*.62+rim*.07; diffuseColor.a=.24+fr*.46+.11*mixh;':
        'outgoingLight=outgoingLight*(1.09+.20*mixh)+(env*(.143+.375*fr)+rim*.116)*fade;',
        '#include <opaque_fragment>'
      ].join('\n'))
    }
 }
 return mat
}
const materials=new Map();
function finish(root,b,type='trim',tag=type){
 const m=b.mesh();if(!materials.has(type))materials.set(type,surface(type));
 m.material=materials.get(type);m.name=tag;
 if(type==='glass'||type==='led'||type==='brake'){m.castShadow=false;m.receiveShadow=false}
 root.add(m);return m
}
const length=2.213,axle=1.371,radius=.325;
const sections=[
 [-2.213,.693,.717,.195],[-2.14,.801,.743,.204],[-2.02,.883,.766,.213],[-1.79,.924,.79,.201],[-1.38,.947,.847,.186],[-1.1,.929,.868,.187],
 [-.77,.906,.876,.191],[-.34,.897,.886,.192],[.35,.906,.908,.193],[.75,.922,.932,.19],[1.355,.952,.968,.194],
 [1.69,.942,.959,.199],[1.934,.913,.948,.208],[2.11,.869,.922,.235],[2.212,.727,.873,.27]
];
function profile(z){return curve(sections,z)}
const width=(z,f)=>profile(z)[0]*(.983+.024*sin(pi*f)-.025*Math.exp(-sq((f-.26)*7))+.028*Math.exp(-sq((f-.845)*9)));
const sideAt=(s,z,y)=>{const [w,hi,lo]=profile(z);return [s*width(z,ss((y-lo)/(hi-lo))),y,z]};
const arch=(z,r=.361)=>{
 const d=abs(abs(z)-axle);
 return d<r?.323+sqrt(max(0,r*r-d*d)):0
};
function fender(s,z,k){
 const [,hi,lo]=profile(z),base=max(lo,arch(z));
 const y=mix(base,hi,k);
 return sideAt(s,z,y)
}
function rim(b,s,z){
 const c=builder(),a=seal,rr=.325;
 const rings=[[-.116,.220],[-.114,.289],[-.098,.319],[-.084,.326],[.085,.326],[.104,.315],[.112,.282],[.111,.226],[.105,.217]];
 ribbon(c,0x151b21,48,12,(u,v)=>{
   const [x,y]=curve(rings.map(([x,r],i)=>[i,x,r]),v*(rings.length-1));
   return [s*x,y*cos(2*pi*u),y*sin(2*pi*u)]
 });
 const hoop=(col,x,r,w)=>c.geo(new T.TorusGeometry(r,w,6,48).rotateY(pi*.5).translate(s*x,0,0),col);
 for(const d of [-.052,-.021,.021,.052])hoop(0x0d1216,d,.325,.003);
 hoop(0x283137,.112,.281,.0033);hoop(0x232d32,.113,.251,.004);
 c.cyl(dark,s*.061,0,0,.216,.08,.216,0,pi*.5,48);
 c.cyl(0x78848d,s*.088,0,0,.173,.015,.173,0,pi*.5,48);
 c.cyl(0x363d42,s*.095,0,0,.091,.019,.091,0,pi*.5,32);
 cushion(c,0xd84923,s*.1,.012,-.14,.014,.068,.035,.66);
 hoop(chrome,.111,.225,.011);hoop(0x747e85,.114,.212,.006);
 for(let i=0;i<5;i++){
   const a=2*pi*i/5;
   for(const d of [-1,1]){
     const g=grid(8,2,(u,v)=>{
       const r=.034+.185*u,theta=a+d*(.055+.174*u)+(.021+.015*u)*(v-.5)*2/r;
       return [s*(.115-.013*sin(pi*u)+.005*v),r*cos(theta),r*sin(theta)]
     });c.geo(g,d<0?0xcddbe0:0x94aab0)
   }
   c.cyl(steel,s*.128,.038*cos(a),.038*sin(a),.008,.015,.008,0,pi*.5,8);
 }
 c.cyl(chrome,s*.117,0,0,.066,.022,.066,0,pi*.5,28);
 c.cyl(dark,s*.13,0,0,.033,.008,.033,0,pi*.5,24);
 const part=finish(b,c,'trim','wheel');
 part.position.set(s*.807,rr,z);part.userData={radius:rr,steer:z<0}
}
function grille(b,l,r){
 const nose=x=>-2.242+.014*sq(x/.704)+.185*pow(ss((x-.712)/.204),1.865);
 const led=(s,q)=>{const x=.319+.553*q;return [s*x,.601+.082*q-.029*sin(pi*q),nose(x)]};
 for(const s of [-1,1]){
   ribbon(b,seal,35,7,(u,v)=>{const [x,y,z]=led(s,u);return [x+s*.018*(.44-v),y+(.747-v)*(.129-.052*u),z+.011+.003*v]});
   for(const t of [0,1])arc(b,steel,.0044,u=>{const [x,y,z]=led(s,u);return [x+s*.018*(.44-t),y+(.747-t)*(.129-.052*u),z+.009]},31);
   arc(l,0xeaffff,.0095,p=>led(s,p),19);
   arc(l,0xeaffff,.0078,p=>{let [x,y,z]=led(s,p*.74);return [x,y+.031-.014*p,z-.001]},16);
   for(let i=0;i<3;i++){
      const [x,y,z]=led(s,.145+i*.132);cushion(b,0x5f8c9d,x,y+.054,z+.003,.024,.018,.015,.49)
   }
   for(let i=0;i<4;i++){
      const [x,y,z]=led(s,.746+.045*i);b.box(0xffaa40,x,y+.031,z-.003,.009,.023,.009)
   }
   const red=(u,v)=>[s*(.193+.671*u),.724+.06*u-.035*sin(pi*u)+v,2.233-.117*pow(u,3)];
   ribbon(b,0x441f25,18,5,(u,v)=>red(u,.06-v*.111));
   arc(r,0xff3832,.014,u=>red(u,.034),21);
   arc(r,0xf43621,.008,u=>red(.04+.88*u,-.009),19);
   for(let i=0;i<7;i++)arc(r,0xfa362b,.005,t=>red(.68+.041*i-.021*t,.011-.043*t),3);
   arc(b,0x34383b,.014,u=>red(u,-.058),21);
   for(const back of [-1,1]){
     const z=back===1?2.186:-2.206,edge=back===1?.69:.672;
     cushion(b,dark,s*edge,.367,z,.111,.087,.038,.49);
     for(let i=-1;i<=1;i++)b.box(steel,s*edge,.367+.034*i,z+back*.048,.159,.012,.016);
   }
   b.box(0xba2021,s*.66,.433,2.181,.17,.021,.009);
   for(let i=0;i<3;i++) b.box(0x283237,s*(.276+i*.071),.246,2.129,.025,.088,.198,-.143);
   arc(b,chrome,.0076,t=>[s*(.54+.21*t),.304-.018*sin(t*pi),2.221-.051*t],12);
   arc(b,chrome,.008,t=>[s*(.05+.055*t),.727-.037*t,2.236],4)
 }
 for(let i=0;i<5;i++)b.box(0x394752,0,.299+i*.044,-2.241,.932+.037*sin(pi*i/4),.014,.011);
 for(let i=-7;i<=7;i++)b.box(steel,.063*i,.384,-2.234,.01,.162,.008);
 arc(b,steel,.006,t=>[.661*(2*t-1),.563+.019*sq(t*2-1),-2.229+.006*sq(t*2-1)],24);
 cushion(b,0x0b141b,0,.39,-2.202,.527,.111,.029,.35);
 cushion(b,seal,0,.318,2.188,.744,.068,.034,.42);
 arc(b,seal,.019,u=>[1.598*(u-.5),.219+.027*sq(2*u-1),-2.249+.075*pow(2*u-1,6)],28);
 arc(b,chrome,.0043,u=>[1.492*(u-.5),.234+.029*sq(2*u-1),-2.26+.061*pow(2*u-1,7-1)],24);
 arc(b,chrome,.008,u=>[1.22*(u-.5),.489,-2.225+.05*pow(2*u-1,4)],19);
 for(const k of [-1,1])arc(b,chrome,.01,t=>[k*.086*t,.655-.041*(1-t),-2.229],4);
}
export function harborSedan(){
 const root=new T.Group();root.name='云湾 C46 · 海湾轿跑';
 const c=builder(),b=builder(),glass=builder(),front=builder(),back=builder(),inside=builder();
 const leaf=new T.Group();leaf.name='左前车门';leaf.position.set(...hinge);root.add(leaf);
 const d=builder(),e=builder(),pane=builder();
 for(const s of [-1,1]){
   for(const z of [-axle,axle]){
     rim(root,s,z);
     const round=(t,r,w=0)=>[s*(width(z-r*cos(t*pi),.633)+w),.323+sin(pi*t)*r,z-r*cos(pi*t)];
     arc(b,seal,.018,t=>round(t,.353,-.012),40);
     arc(c,paint,.013,t=>round(t,.365,.003),40);
     ribbon(b,0x11171d,40,3,(u,v)=>round(u,.36,-.012-v*.239));
     for(const sign of [-1,1])arc(c,paint,.012,t=>[s*width(z+sign*.361,.321),.193+.13*t,z+sign*.361],5)
   }
   const hingeZ=hinge[2],rear=.364;
   for(const [a,h] of [[-length,-axle-.361],[-axle-.361,-axle+.361],[-axle+.361,hingeZ],[hingeZ,rear],[rear,axle-.361],[axle-.361,axle+.361],[axle+.361,length]]){
     const moving=a===hingeZ&&s<0,bb=moving?d:c,line=moving?e:b;
     const fn=(u,v)=>{const z=mix(a,h,u);return fender(s,z,v)};
     ribbon(bb,paint,32,13,fn);
     if(h<=-1 || a>=1 || a===hingeZ || a===rear || a<-.8){
       arc(line,under,.0039,t=>{const z=mix(a,h,t),[,hi,lo]=profile(z),[x,y]=sideAt(s,z,mix(lo,hi,.885));return [x+s*.003,y,z]},23)
     }
     if(a===hingeZ||a===rear){
       arc(line,seal,.005,t=>fn(0,t),18);
       arc(line,chrome,.009,t=>fn(t,1),22)
     }
   }
   // Extruded lamp shoulders at the returns, panel end caps and the solid sill.
   for(const z of [-length,length]){
     ribbon(c,paint,26,12,(u,v)=>{const [x,y]=fender(s,z,v);return [x*u,y+v*(.04*(1-u*u)+.014*sin(u*pi*1.72)*u),z+sign(z)*.004*(1-u)]})
   }
   const trimB=s<0?e:b;
   arc(b,under,.038,u=>[s*.884,.19,mix(-1.005,1.005,u)],16);
   arc(b,seal,.014,u=>[s*.897,.16,mix(-1.014,1.014,u)],16);
   arc(b,chrome,.005,u=>[s*.905,.203,mix(-.946,.973,u)],16);
   // Door edge and opening return: matte seals face the passenger, never a black plane across the hole.
   for(const z of [hingeZ,rear]){
     ribbon(b,0x23333b,12,3,(u,v)=>{const [x,y]=fender(s,z,u);return [x-s*(.009+.14*v),y,z+(z<0?-.003:.003)]});
     if(s<0)ribbon(e,under,12,4,(u,v)=>{const [x,y]=fender(s,z,u);return [x-s*.089*v,y,z+(z<0?.002:-.002)]});
   }
   cushion(trimB,0x234759,s*.824,.54,-.183,.036,.322,.539,.32);
   cushion(trimB,0x293644,s*.795,.635,-.155,.033,.056,.404,.49);
   trimB.rod(chrome,[s*.751,.688,-.424],[s*.751,.692,-.221],.014);
   trimB.rod(leather,[s*.756,.643,-.065],[s*.756,.645,.145],.021);
   for(let i=0;i<4;i++)trimB.box(steel,s*.751,.644,-.296+i*.041,.012,.016,.033);
   for(const [z,book] of [[.206,trimB],[.868,b]]){
     const y=z<.4?.764:.815;
     cushion(book,0x193141,s*.928,y,z,.013,.026,.107);
     cushion(book,chrome,s*.944,y+.004,z,.016,.015,.095)
   }
   // Frameless front glass rolls slightly inboard, parallel to the quarter glass.
   const forward=t=>[s*mix(.893,.688,t),mix(.868,1.391,t)+.037*sin(pi*t),mix(-.983,-.318,t)];
   const frame=t=>[s*mix(.899,.691,t),mix(.904,1.439,t),.374+.018*t];
   const rearward=t=>[s*mix(.909,.696,t),mix(.956,1.38,t)+.026*sin(pi*t),mix(1.579,.718,t)];
   arc(c,paint,.037,forward,18);arc(b,seal,.043,frame,16);
   arc(c,paint,.063,rearward,23);
   for(const [f,g,gl] of [[forward,frame,s<0?pane:glass],[frame,rearward,glass]]){
     ribbon(gl,0x608898,13,14,(u,v)=>{
       const a=f(v),b=g(v),x=mix(a[0],b[0],u)+s*.019*sin(pi*v),y=mix(a[1],b[1],u)+.013*sin(pi*u),z=mix(a[2],b[2],u);
       return [x,y+v*(g===frame?.03:.015)*sin(pi*u),z]
     });
     arc(gl===pane?e:b,seal,.014,u=>[mix(f(0)[0],g(0)[0],u),mix(f(0)[1],g(0)[1],u),mix(f(0)[2],g(0)[2],u)],18)
   }
   // Mounted side mirrors travel with their leaf.
   trimB.rod(dark,[s*.871,.901,-.61],[s*1.002,.944,-.665],.024);
   cushion(trimB,seal,s*1.015,.978,-.62,.107,.053,.068,.59);
   cushion(s<0?d:c,paint,s*1.014,1.003,-.638,.109,.038,.077,.63);
   cushion(trimB,0x9ab5be,s*1.019,.975,-.552,.084,.032,.006,.49);
   trimB.box(0xffdfac,s*1.082,.977,-.695,.046,.007,.011)
 }
 // Bonnet, boot, windshield, roof, rear screen. Curved shoulders flow continuously into each glass seam.
 const top=(z,u)=>{const [w,hi]=profile(z),d=abs(u);return [u*width(z,1),hi+.04*(1-u*u)+.014*sin(d*pi*1.72)*d,z]};
 for(const [a,z] of [[-length,-.983],[1.579,length]]){
   ribbon(c,paint,34,27,(u,v)=>top(mix(a,z,v),u*2-1));
   for(const s of [-1,1])arc(b,under,.004,t=>top(mix(a,z,t),s*(.65+t*.16)),16)
 }
 const curveRoof=(x,t)=>[x*mix(.688,.696,t),mix(1.391,1.381,t)+.067*sin(pi*t)+.043*(1-x*x),mix(-.318,.718,t)];
 ribbon(c,paint,32,27,(u,v)=>curveRoof(2*u-1,v));
 for(const s of [-1,1])arc(c,paint,.024,u=>curveRoof(s,u),24);
 for(const s of [-1,1]){
   const front=s<0,za=front?-.983:1.579,zb=front?-.318:.718;
   const wind=(u,v)=>{
     const a=top(za,u),b=curveRoof(u,front?0:1);
     return [mix(a[0],b[0],v),mix(a[1],b[1],v)+(front?.037:.026)*sin(pi*v),mix(za,zb,v)+s*.088*(1-u*u)*sin(pi*v)]
   };
   ribbon(glass,0x7599a2,24,19,(u,v)=>wind(u*2-1,v));
   for(const t of [0,1])arc(b,seal,.016,u=>wind(u*2-1,t),21);
   if(front)for(const k of [-.23,.36])arc(b,dark,.008,u=>wind(k-.44+u*.68,.067+.018*u),8);
   else for(let i=0;i<9;i++)arc(b,0x38454c,.0018,u=>wind(1.7*(u-.5),.12+.087*i),14)
 }
 // Cabin floor, tunnel, dark kick panels, bucket bolsters, stitched pads, headrests and console.
 inside.box(0x21282e,0,.182,.05,1.734,.08,2.69);
 inside.box(seal,0,.414,-1.488,1.44,.39,1.184);
 inside.box(seal,0,.435,1.5,1.53,.52,1.217);
 inside.box(0x19212a,0,.76,1.324,1.66,.233,.661);
 inside.box(steel,0,.337,-.082,.168,.263,1.52);
 inside.box(leather,0,.489,.149,.164,.057,.351);
 for(const s of [-1,1]){
    const x=s*.403;
    for(const z of [.052,.922]){
      const front=z<.4;
      cushion(inside,dark,x,.38,z,.286,.066,.266,.5);
      cushion(inside,leather,x,.445,z-.052,.253,.043,.234,.58);
      cushion(inside,leather,x,.671,z+.19,.254,.264,.069,.5,.126);
      cushion(inside,dark,x,.701,z+.24,.246,.27,.048,.49,.126);
      for(const k of [-1,1]){
        cushion(inside,0x5b362f,x+k*.226,.476,z-.03,.041,.055,.223,.59);
        cushion(inside,0x704335,x+k*.198,.691,z+.145,.047,.254,.053,.61,.126);
        inside.rod(chrome,[x+k*.071,.891,z+.212],[x+k*.071,1.025,z+.22],.008);
        if(front)arc(inside,stitch,.0029,u=>[x+k*.165,.501+.36*u,z+.096+.054*u],8)
      }
      cushion(inside,leather,x,1.064,z+.225,.133,.089,.065,.61,.12);
    }
    inside.box(seal,.83*s,.266,-.131,.113,.083,1.42);
    inside.box(chrome,.854*s,.314,-.11,.08,.007,.81);
 }
 cushion(inside,dark,0,.703,-.751,.819,.119,.196,.38);
 inside.box(steel,0,.785,-.56,1.62,.019,.027);
 inside.box(0x050e17,0,.798,-.551,.254,.147,.016);
 for(let i=0;i<4;i++)inside.box(i===2?0x92bdbf:0x325464,-.067,.752+i*.023,-.541,.064,.009,.006);
 inside.rod(steel,[-.402,.689,-.598],[-.402,.853,-.381],.032);
 inside.geo(new T.TorusGeometry(.152,.017,9,40).rotateX(-.39).translate(-.402,.87,-.363),dark);
 inside.oval(dark,-.402,.872,-.363,.057,.052,.021);
 for(const s of [-1,1])inside.rod(chrome,[-.402,.87,-.363],[-.402+s*.14,.878,-.364],.012);
 inside.rod(steel,[0,1.395,-.288],[0,1.291,-.266],.009);inside.box(steel,0,1.29,-.27,.218,.06,.02);
 grille(b,front,back);
 finish(root,c,'paint','连续车身');finish(root,b,'trim','车身附件');finish(root,inside,'trim','座舱');
 finish(root,glass,'glass');finish(root,front,'led');finish(root,back,'brake');
 for(const [parts,kind] of [[d,'paint'],[e,'trim'],[pane,'glass']]){
    const m=finish(leaf,parts,kind);m.position.set(-hinge[0],0,-hinge[2])
 }
 return root
}
