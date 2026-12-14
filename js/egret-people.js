import * as T from 'three';
import {createWalker} from './walkers.js';
import {studio} from './hero.js';
import {portraits} from './egret-sculpt.js';
function load(s,type){return new type(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer)}
const sat=(t)=>Math.min(1,Math.max(t,0)),b=(x,w)=>Math.exp(-((x/w)**2));
// Procedural, authored portrait finish. Coordinates are calibrated in mm to the
// underlying skull; texture, eyebrows and wrinkles move with the same skin.
const TAU=Math.PI*2;
function noise(seed){return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
function surfaceMap(i,v,hair=false){
 const canvas=document.createElement('canvas');canvas.width=hair?1024:768;canvas.height=hair?512:896;
 const c=canvas.getContext('2d'),rand=noise((i+2)*82+(hair?913:0));
 const fork=(x,y,u,w,r,a,t)=>{
  c.globalAlpha=a;c.lineWidth=r;c.strokeStyle=t;c.beginPath();c.moveTo(x,y);
  c.quadraticCurveTo((x+u)/2,(y+w)/2-.22,u,w);c.stroke()
 };
 c.fillStyle='#fff';c.fillRect(0,0,canvas.width,canvas.height);c.lineCap='round';
 if(hair){
  for(let k=0;k<2270;k++){
   const x=rand()*1024,y=rand()*750-260,l=75+rand()*370;
   c.globalAlpha=.08+rand()*.49;c.strokeStyle=rand()>.7?'#4f4145':'#8c7c74';c.lineWidth=.24+rand()*1.74;
   c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x-4,y+l*.32,x+5,y+l*.7,x+(rand()-.5)*9,y+l);c.stroke()
  }
 }else{
  const [ex,ey]=v.eye;
  c.scale(4,-4);c.translate(96,-198);
  // Scattered faint mottling, freckles and beard shadow.
  for(let k=0;k<13400;k++){
   const x=rand()*166-83,y=rand()*193;
   const stubble=!i&&(y<v.lip-8||Math.abs(y-v.lip-9)<5)&&Math.abs(x)<44;
   const r=rand()*.29+(k<510?.65:0);
   fork(x,y,x+.18,y+(stubble?.48:.2),r,rand()*(stubble?.32:k<460?.18:.13),stubble?'#443731':'#915f40');
  }
  for(const side of [-1,1]){
   const x=(q)=>q*side;
   // Fine individual hairs run outward from each brow, with denser centres.
   for(let k=0;k<355;k++){
    const t=rand(),d=12+43*t,y=ey+(i?10:12.35)+Math.sin(t*3.11)*(i?5.3:4.25)+(side>0?1:0);
    const f=Math.sin(.16+t*2.94),r=(i?2.05:2.95)*Math.pow(f,.66);
    const h=(rand()-.5)*2*r;
    fork(x(d),y+h,x(d+2+2.7*t),y+h+(1-t*1.24)*3.47-.5,.22+rand()*.48,
        .22+rand()*.56,i?'#3e211d':rand()<.2?'#ab8a74':'#292525')
   }
   for(let k=0;k<32;k++){
    const n=rand(),y=ey+.92+1.06*Math.sin(n*3.14);
    fork(x(ex-10+22*n),y,x(ex-9+23*n),y+.73+rand()*.57,.23,rand()*.38,'#3a1c1e')
   }
   for(let j=-1;j<=1;j++){
    const y=ey+j*2-1;
    fork(x(ex+14),y,x(ex+25),y+2.31*j+.9,.31,.27,'#5d413c')
   }
   for(let j=0;j<2;j++){
    const d=6+j*2;
    c.beginPath();c.moveTo(x(ex-8),ey-d);c.quadraticCurveTo(x(ex),ey-d-5,x(ex+14),ey-d+2);
    c.lineWidth=.43;c.globalAlpha=i?.14:.19;c.strokeStyle='#875345';c.stroke()
   }
   const a=ey-.4;
   for(let j=0;j<2;j++)fork(x(3+j*4),a+16,x(4+j*5),a+24-j*.79,.48,.21,'#8d5b4c')
  }
  if(!i)for(let j=0;j<3;j++){
   const y=ey+25+j*8;
   c.beginPath();c.moveTo(-23-j*4,y);c.bezierCurveTo(-6,y-1,8,y+.96,23+j*5,y+.42);
   c.lineWidth=.47;c.globalAlpha=.18;c.strokeStyle='#9c6a57';c.stroke()
  }
 }
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;return tex
}
const colorData=v=>Float32Array.from(load(v.c,Uint8Array),n=>Math.pow((n/255+.055)/1.055,2.4));
const positionData=v=>Float32Array.from(load(v.p,Int16Array),n=>n*.00001);
function coiffure(i,v){
 const h=v.hair,{seg,rows}=h,p=positionData(h),g=new T.BufferGeometry(),uv=[],index=[];
 for(let j=0;j<rows;j++)for(let k=0;k<seg;k++){
  const n=k+j*seg,m=(k+1)%seg+j*seg;
  if(j<rows-1)index.push(n,n+seg,m,m,n+seg,m+seg);
  uv.push(k/seg,j/(rows-1))
 }
 g.setAttribute('position',new T.BufferAttribute(p,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setAttribute('color',new T.BufferAttribute(colorData(h),3));g.setIndex(index);g.computeVertexNormals();
 const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,map:surfaceMap(i,v,true),roughness:.56,side:T.DoubleSide}));
 m.name=i?'梅姨 · 侧梳发髻':'范大爷 · 银灰短发';m.castShadow=true;m.receiveShadow=true;
 return m
}
function expressions(g,p,v){
 const [ex,ey,ez]=v.eye,lip=v.lip;
 const uv=[],jaw=new Float32Array(p.length),blink=new Float32Array(p.length);
 for(let j=0;j<p.length;j+=3){
  const x=Math.abs(p[j])*1e3,y=p[j+1]*1e3,z=p[j+2]*1e3;
  const front=sat((-z-21)/28);
  uv.push(.5+p[j]*1e3*front/192,front?(y+26)/224:0);
  // The mouth seam follows the lip line, not a rigid translation.
  const seam=lip+.0062*x*x-.87*b(x-20,10);
  const m=front*sat((seam+1.6-y)/3.3)*sat((27.75-x)/13.65)*sat((y+14)/13);
  jaw[j+1]=-.0089*m;jaw[j+2]=.0017*m;
  const upper=y-(ey-.8+.107*(x-ex));
  const w=front*b(x-ex,13.3)*sat((14-Math.abs(upper))/8)*sat((-z+ez+3)/14);
  blink[j+1]=-.001*w*(upper>0?6.1:-2.8);blink[j+2]=-.00125*w
 }
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.morphTargetsRelative=true;
 g.morphAttributes.position=[new T.BufferAttribute(jaw,3),new T.BufferAttribute(blink,3)]
}
function fittings(i,v,d){
 const [ex,ey,ez]=v.eye.map(n=>n*.001);
 const shine=0xb38d5e;
 if(i){
  for(const s of [-1,1]){
   d.oval(shine,s*.077,.063,.001,.005,.006,.004);
   d.oval(0xe2e0c6,s*.078,.057,0,.0054,.006,.0054)
  }
  d.geo(new T.SphereGeometry(1,26,21).scale(.052,.044,.048).rotateX(-.29).rotateZ(.065).translate(-.008,.138,.088),0x3d3234);
  for(let k=0;k<12;k++){
   const q=(k-5.5)/6,h=Math.sqrt(1-q*q);
   d.thread(k%3?0x514547:0x685758,.0028,[-.008+q*.046,.138+.044*h,.089],[-.009+q*.051,.136,.088+.048*h],[-.008+q*.047,.139-.041*h,.095]);
  }
  d.rod(0xb28545,[-.079,.112,.083],[.054,.156,.102],.003,.003);
  d.oval(0x48786e,.055,.157,.103,.009,.008,.008);
 }else{
  // Narrow prescription frames, spring hinges, nose pads and curved temple tips.
  const z=ez-.024;
  for(const s of [-1,1]){
   const arc=[],curve=(u,p)=>Math.sign(u)*Math.abs(u)**p;
   for(let k=0;k<=26;k++){
    const a=TAU*k/26,x=ex+.0262*curve(Math.cos(a),.83),y=ey-.003+.0155*curve(Math.sin(a),.83);
    arc.push([s*x,y,z+.0072*(x/.057)**2])
   }
   d.thread(0x464646,.00117,...arc);
   d.thread(0x423e3d,.00177,[s*.057,ey+.003,z+.007],[s*.071,ey+.004,z+.028],[s*.076,ey+.007,-.034],[s*.081,ey+.007,-.002],[s*.081,ey-.013,.017]);
   d.box(shine,s*.060,ey+.003,z+.009,.005,.0034,.006);
   d.oval(0xaea496,s*.0075,ey-.006,z+.0028,.002,.004,.002)
  }
  d.thread(0x554c46,.00165,[-.007,ey,z],[0,ey+.004,z-.002],[.007,ey,z])
 }
}

// Procedural cotton weave, shaped field pockets, flower embroidery and a
// waterproof watch. Clone before tinting so passing walkers keep their outfits.
function tailor(root,i){
 const body=root.children[0],torso=body.children[0],collar=studio();
 const fabric=document.createElement('canvas');fabric.width=fabric.height=512;
 const ctx=fabric.getContext('2d'),rng=noise(i+93);
 ctx.fillStyle='#ffffff';ctx.fillRect(0,0,512,512);
 for(let k=0;k<512;k+=2){
  ctx.globalAlpha=.12+rng()*.08;ctx.fillStyle='#b9ae96';
  ctx.fillRect(k,0,1,512);ctx.fillRect(0,k,512,1)
 }
 if(i){
  for(let j=0;j<9;j++)for(let n=0;n<8;n++){
   const x=64*(n+.22+rng()*.35),y=57*(j+.14+rng()*.54);
   ctx.save();ctx.translate(x,y);ctx.rotate(rng()*TAU);
   ctx.globalAlpha=.55;ctx.fillStyle='#a64452';ctx.strokeStyle='#831a49';ctx.lineWidth=1.3;
   ctx.beginPath();ctx.moveTo(-17,7);ctx.bezierCurveTo(-12,0,-7,-2,2,0);ctx.stroke();
   ctx.beginPath();ctx.ellipse(-12,2,6.8,2.9,.23,0,TAU);ctx.fill();
   for(let k=0;k<5;k++){
    ctx.beginPath();ctx.ellipse(0,-5.8,3.6+rng(),6.8,0,0,TAU);
    ctx.fillStyle=k%2?'#fca5ca':'#ffbe8c';ctx.fill();ctx.rotate(1.256637)
   }
   ctx.fillStyle='#fca333';ctx.beginPath();ctx.arc(0,0,2.7,0,TAU);ctx.fill();ctx.restore()
  }
 }else{
  for(let j=0;j<512;j+=36){
   ctx.fillStyle='#726850';ctx.globalAlpha=.17;ctx.fillRect(0,j,512,1);ctx.fillRect(j,0,1,512)
  }
 }
 ctx.globalAlpha=1;ctx.fillStyle='#fff';ctx.fillRect(0,505,7,7);
 const map=new T.CanvasTexture(fabric);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 for(const node of [torso,body.children[2],body.children[4]]){
  const g=node.geometry=node.geometry.clone(),p=g.attributes.position,color=g.attributes.color,uv=[];
  for(let j=0;j<p.count;j++){
   const x=p.getX(j),y=p.getY(j),z=p.getZ(j);
   const r=color.getX(j),q=color.getY(j),b=color.getZ(j);
   const top=i?(r>.259&&r<.67&&q<.115&&b>.04):(q>r&&q>b);
   if(top){
    const a=node===torso?x:x+(node===body.children[2]?-.23:.23);
    const y0=node===torso?y:y+.398;
    const line=Math.abs(Math.sin(17*y0+5*a)*Math.sin(18*a+7*y0));
    const thread=.92+.13*Math.cos(52*y0+19*a)+.08*line-.08*Math.cos(21*a);
    if(i)color.setXYZ(j,r*1.47*thread,q*1.66*thread,b*1.44*thread);
    else color.setXYZ(j,r*1.24*thread,q*1.13*thread,b*1.24*thread);
    uv.push(.5+a*1.51,.19+y0*1.54);
   }else{
    if(r>.61&&q>.22&&q<.52&&b<.45){
     const tone=node===torso?.69:.86;
     color.setXYZ(j,r*tone,q*tone,b*tone)
    }
    uv.push(.006,.006)
   }
  }
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  node.material=node.material.clone();node.material.map=map;node.material.roughness=.83;
 }
 const trim=i?0x8e3f50:0x445945,lining=i?0xea947b:0x879474;
 collar.loft(trim,[[.428,.137,.116,-.009],[.439,.138,.113,-.009],[.463,.124,.102,-.012],[.482,.09,.081,-.014],[.489,.078,.077,-.015]],34,.93,
   (p,a,j)=>{p[1]+=.004*Math.cos(2*a+j*.8);return .85+.08*Math.cos(6*a+j)+.035*j});
 collar.loft(lining,[[.483,.094,.088,-.017],[.487,.093,.086,-.017]],34,.93);
 if(!i){
  for(const s of [-1,1]){
   const x=r=>s*r;
   const front=[ [x(.006),.442,-.143],[x(.031),.414,-.143],[x(.083),.386,-.141],[x(.111),.363,-.133] ];
   const back=[ [x(.071),.49,-.093],[x(.11),.461,-.096],[x(.126),.432,-.108],[x(.113),.363,-.134] ];
   collar.strip(0x687b60,front,back);collar.thread(0x8b9d79,.0017,...front);
   const pocket=[[.177,.137,.111],[.196,.139,.112],[.26,.146,.119],[.303,.154,.122],[.325,.155,.122]];
   const l=pocket.map(([y,a])=>[x(.036),y,-a]),r=pocket.map(([y,a,b])=>[x(.135),y,-b]);
   collar.strip(0x657659,l,r);collar.thread(0x445945,.00231,...l.reverse());collar.thread(0x445945,.00231,...r);
   collar.thread(lining,.0027,[x(.036),.182,-.137],[x(.085),.172,-.128],[x(.135),.185,-.113]);
   const flap=[[x(.035),.28,-.155],[x(.085),.269,-.149],[x(.137),.28,-.125]];
   collar.strip(0x52674f,flap,[[x(.035),.329,-.159],[x(.085),.329,-.153],[x(.137),.329,-.126]]);
   collar.thread(lining,.0019,...flap);
   collar.oval(0xb7a881,x(.086),.291,-.153,.0056,.0056,.0029);
  }
  collar.thread(lining,.00185,[.04,.336,-.157],[.087,.335,-.151],[.123,.333,-.133])
 }else{
  collar.thread(0xeac994,.0025,[-.065,.47,-.106],[0,.439,-.138],[.052,.46,-.126],[.091,.445,-.108]);
  collar.oval(0xdac481,.067,.459,-.126,.011,.011,.004);
  collar.oval(0x3e8d76,.067,.459,-.13,.0078,.008,.004);
  collar.thread(0xd2ab7c,.0024,[.056,.46,-.124],[.046,.438,-.133],[.034,.403,-.143],[.014,.38,-.149]);
  collar.oval(0xdac481,.014,.38,-.149,.007,.007,.004)
 }
 const clothes=collar.mesh();clothes.name=i?'梅姨 · 海棠小衫':'范大爷 · 观鸟衬衫';torso.add(clothes);
 const wrist=body.children[2].skeleton.bones[2],watch=studio();
 if(!i){
  watch.loft(0x553427,[[-.223,.035,.036],[-.207,.0355,.037]],20);
  watch.oval(0xcbc4a1,-.035,-.213,-.006,.0064,.0196,.0196);
  watch.oval(0x283636,-.041,-.213,-.006,.003,.016,.016);
  watch.rod(0xedddc7,[-.044,-.21,-.016],[-.044,-.214,-.004],.00125)
 }else for(let j=0;j<16;j++){
  const angle=j*TAU/16;
  watch.oval(j%4?0x6f9b85:0xc7985b,.035*Math.sin(angle),-.209,.036*Math.cos(angle),.0068,.0072,.0068)
 }
 wrist.add(watch.mesh())
}
function elder(i){
 const root=new T.Group(),v=portraits[i],g=new T.BufferGeometry(),p=positionData(v);
 g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('color',new T.BufferAttribute(colorData(v),3));g.setIndex(new T.BufferAttribute(load(v.f,Uint16Array),1));g.computeVertexNormals();
 expressions(g,p,v);
 const skin=new T.MeshStandardMaterial({vertexColors:true,roughness:.76,map:surfaceMap(i,v)});
 const face=new T.Mesh(g,skin);face.name=i?'梅姨 · 笑纹与颧骨':'范大爷 · 眉骨与下颌';face.receiveShadow=face.castShadow=true;
 const [ex,ey,ez]=v.eye.map(n=>n*.001),decor=studio(),look=studio();
 for(const s of [-1,1]){
  const x=s*(ex-.0009);
  decor.geo(new T.SphereGeometry(.0151,24,16).translate(s*ex,ey,ez),0xc6b3a0);
  decor.oval(0x34241d,x,ey-.001,ez-.0142,.0062,.006,.00143);
  decor.oval(0x684830,x,ey-.001,ez-.0151,.005,.005,.0011);
  decor.oval(0x1a1312,x,ey-.001,ez-.016,.0038,.0038,.0007);
  decor.oval(0xeee4dd,x-.00169,ey+.00076,ez-.0168,.00092,.00092,.00043);
  decor.oval(0xb5a49d,x+.0022,ey-.003,ez-.0166,.00054,.00046,.00037);
 }
 const iris=decor.mesh();iris.geometry.translate(0,-ey,0);iris.position.y=ey;
 const cavity=studio();cavity.oval(0x441f1e,0,v.lip*.001-.0028,v.mouth[2]*.001+.010,.024,.0087,.0075);
 cavity.oval(0xd7b498,0,v.lip*.001+.0003,v.mouth[2]*.001+.0101,.0165,.0024,.0074);
 fittings(i,v,look);
 const hair=coiffure(i,v);root.add(face,hair,iris,cavity.mesh(),look.mesh());
 return {root,face,iris}
}
export function birder(i){
 const root=i?createWalker('camera',21):createWalker('fan',5),head=root.getObjectByName('portrait');
 tailor(root,i);const ed=elder(i);head.add(ed.root);head.material=head.material.clone();head.material.visible=false;
 root.userData.detail=(dist,t,phase,amount,clock,level,age,moving)=>{
  ed.root.visible=dist<39;head.material.visible=!ed.root.visible;
  if(!ed.root.visible)return;
  const [jaw,blink]=head.morphTargetInfluences;
  root.children[0].children[0].rotation.x+=i?-.024:-.068;
  head.rotation.x+=i?.013:.045;
  root.children[0].children[2].rotation.x+=i?.075:.041;
  ed.face.morphTargetInfluences[0]=jaw;
  ed.face.morphTargetInfluences[1]=blink;
  ed.iris.scale.y=1-.27*blink;
  ed.iris.position.x=.00063*Math.sin(2.7*t+4*i);
 };
 return root;
}
