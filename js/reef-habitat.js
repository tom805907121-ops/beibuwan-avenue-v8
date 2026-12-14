import * as T from 'three';
import {Batch,V,tau,clamp,tone,scale,rng} from './reef-core.js';
const {sin,cos,sqrt,max,min,abs,PI,exp,hypot}=Math;
const colorRock=(h,r,ash)=>ash?tone(0x273239,0x616054,r*.48+h*.26):tone(0x486553,0xb1986c,r*.42+h*.39);
// Seven swimming species plus a small nudibranch. Distinct bottom slopes are
// designed, not charted depths. Full visibility corridors lie south of each stop.
export const sites=[
 {title:'锡基霍尔',en:'SIQUIJOR',kind:'浅礁花园',blurb:'从海草间游向浅色沙道，看海龟与砗磲。',marks:[
  ['海龟','海草上方，等它慢慢划过。',0,0,5.1,2.42,0.25],
  ['小丑鱼','两条小丑鱼藏在海葵触手之间。',-4.8,1.8,1.76,.77,.18],
  ['砗磲','看波浪壳缘里发亮的蓝绿色外套膜。',4.35,1.5,2.17,.51,.41],
  ['海狼群','海狼就是梭鱼。看它们怎样整群转弯。',3,-8.35,6.5,2.99,.1]
 ]},
 {title:'道因',en:'DAUIN',kind:'火山黑沙坡',blurb:'沿黑沙坡找微距生物，再向外礁远眺。',marks:[
  ['海鳗','礁缝里的海鳝轻轻开合嘴巴。',-2,0,2.7,.77,.18],
  ['海蛞蝓','黑沙上的微型访客，留意一对触角和背鳃。',3.25,2.6,.97,.13,.46],
  ['环纹海蛇','远看黑白环纹和侧扁的尾巴，不要靠近。',4.1,-3.75,4.2,1.88,.17],
  ['礁鲨','虚构外礁的偶遇镜头。保持距离，等它游过。',-.4,-13,6.6,3.42,.1]
 ]}
];
export function habitat(scene,art,i){
 const site=sites[i],ash=i===1,r=rng(701+i),sand=new Batch(),rock=new Batch(),beds=new Batch(),reeds=new Batch(),bounds=[];
 const base=ash?-7.23:-5.86,slope=ash?.264:.129;
 const floor=(x,z)=>base+slope*clamp(z,-23,12)+.12*cos(x*1.13+z*.36)+.125*sin(z*1.53+x*.33)+.16*cos(x*.37-z*.54)+.043*sin(x*2.67-z*1.66);
 const marks=site.marks.map(([name,note,x,z,range,delta,pitch],j)=>({name,note,key:i*4+j,range,delta,pitch,pos:V(x,floor(x,z)+delta,z)}));
 const addBound=(x,z,y,R)=>bounds.push([x,z,y,R]);
 const center=i=>marks[i].pos;
 function mound(x,y,z,w,h,d,tint){
   rock.blob(x,y,z,w,h,d,(a,b)=>{
     const k=.54+.21*sin(5*a-1.6*b)+.21*cos(9*a+5*b)+.16*sin(13*b+3*a);
     return scale(tint||colorRock(sin(b),k,ash),.83+.19*k+.15*sin(b));
   },w>.39?17:9,.31,r()*.27-.135)
 }
 // Angular arborescent Acropora with pale axial tips.
 function staghorn(x,y,z,h,wide,col){
   for(let j=0;j<7;j++){
     const a=j*2.398,b=(.31+r()*.43)*h*wide,Y=h*(.57+r()*.53);
     const X=x+cos(a)*b,Z=z+sin(a)*b;
     beds.pipe([[x,y,z],[(x+X)/2,y+Y*.32,(z+Z)/2],[X,y+Y*.7,Z],[X+.028,y+Y,Z-.021]],[h*.066,h*.049,h*.041,.004],(f)=>tone(col,0xffdfa8,f**4),5);
     for(let k=0;k<3;k++){
       const angle=a+k*2.06,jx=X+.176*h*cos(angle),jz=Z+.176*h*sin(angle);
       beds.pipe([[X,y+Y*.61,Z],[jx,y+Y*.78,jz],[jx+.03,y+Y*(.89+r()*.25),jz+.02]],[.031*h,.029*h,.003],f=>tone(col,0xf9d2bf,f**5),5)
     }
   }
 }
 function plates(x,y,z,h,tint){
   for(let k=0;k<7;k++){
     const q=k*2.41,X=x+cos(q)*h*.36,Z=z+sin(q)*h*.36,R=h*(.69-.037*k);
     beds.grid(32,6,(u,v)=>{
       const a=u*tau,rad=R*(.022+.979*v)*(1+.111*sin(a*5+q)+.08*cos(3*a+.52*q));
       beds.point(X+rad*cos(a),y+h*(.095*k+.06*sin(a*4+k)*v**2+.19*v*v+.059*v*cos(a))+v*h*.036,Z+rad*sin(a),tone(tint,0xf6ce94,v**8*.93))
     },true)
   }
 }
 function brain(x,y,z,h,tint){
   const w=h*.95,d=.79*h,ht=h*.8;
   const bulb=(a,b,k=1)=>[x+k*w*cos(a)*cos(b),y+k*ht*sin(b),z+k*d*sin(a)*cos(b)];
   beds.blob(x,y,z,w,ht,d,scale(tint,.59),17);
   for(let n=0;n<10;n++){
     const path=[];
     for(let j=0;j<=38;j++){
       const a=tau*j/38,b=.135*n+.046*sin(7*a+2*n)+.021*sin(a*13+n);
       path.push(bulb(a,b,1.009))
     }
     beds.pipe(path,.036*h,tint,4)
   }
 }
 function plumes(x,y,z,h,tint){
   for(let k=0;k<12;k++){
     const a=k*2.396,X=x+cos(a)*h*.32,Z=z+sin(a)*h*.32,H=(.53+r()*.52)*h;
     const end=[X+.067,y+H,Z];
     reeds.pipe([[x,y,z],[X,y+H*.37,Z],[X-.053,y+H*.66,Z],end],[.061*h,.055*h,.041*h,.027*h],f=>tone(tint,0xffbd78,f*f*.68),6);
     reeds.blob(...end,.05*h,.073*h,.05*h,tone(tint,0xfcdba6,.6),6)
   }
 }
 function sponge(x,y,z,h){
   for(let j=0;j<5;j++){
     const X=x+h*.284*cos(j*2.3),Z=z+h*.27*sin(j*2.3),H=h*(.5+r()*.52),R=h*(.078+r()*.09);
     beds.grid(10,4,(u,v,k,b)=>{
       const a=tau*u,k0=[.55,.9,1,.76,.56][b],shade=[0x853638,0xc56443,0xffac5f,0xf6ba60,0x592638][b];
       beds.point(X+R*k0*cos(a)+v*.033,y+H*([0,.69,.96,.99,.61][b])+.015*sin(3*a),Z+R*k0*sin(a),shade)
     },true)
   }
 }
 function grass(x,z,size,tufts=14){
   for(let j=0;j<tufts;j++){
     const X=x+(r()-.5)*size*1.2,Z=z+(r()-.5)*size,Y=floor(X,Z)-.036,h=(.14+r()*.45)*size,a=r()*tau;
     reeds.grid(1,4,(u,f)=>{
       const w=(u-.5)*(.069-.066*f),off=h*(.28*f*f+.18*sin(a+f*3.9)*f);
       reeds.point(X+off*cos(a)+w*sin(a),Y+h*f,Z+off*sin(a)-w*cos(a),tone(0x22523d,j%3?0x95bb52:0x5fa260,f))
     })
   }
 }
 const keepClear=(x,z,w)=>marks.some(m=>{
   const dz=z-m.pos.z,front=dz>=-.28&&dz<m.range+1.52;
   return hypot(m.pos.x-x,dz)<w+1.4||front&&abs(x-m.pos.x)<w+1.23
 });
 // Stone shoulders around a central sand channel, and clean approach lanes.
 for(let j=0;j<(ash?96:156);j++){
   const x=(r()-.5)*34,z=r()*27-18.3,w=.46+r()*(ash?1.38:1.55);
   if(keepClear(x,z,w)||abs(x)<1.82&&z>-.5)continue;
   const y=floor(x,z),h=w*(.35+r()*.46);mound(x,y-.06,z,w,h,w*.83);
   let main=0;
   if(!ash||r()<.26){
     const kind=j%6,H=.42+r()*.82;
     const X=x+.15*cos(j),Y=y+h*.79,Z=z+.15*sin(j);
     if(kind===0||kind===1)staghorn(X,Y,Z,H,.91,kind?0xd77966:0xe49b4b);
     if(kind===2)plates(X,Y,Z,H,0xa45140);
     if(kind===3)brain(X,Y,Z,H*.82,0xb1b955);
     if(kind===4)plumes(X,Y,Z,H*.77,0xa65174);
     if(kind===5)sponge(X,Y,Z,H*.83);
     main=H;
   }
   addBound(x,z,y+h+main,w+.09)
 }
 for(let j=0;j<650;j++){
   const x=(r()-.5)*30,z=r()*25-16.5,y=floor(x,z),w=.029+r()**3*(ash?.242:.21);
   mound(x,y,z,w,.55*w,w*.76)
 }
 for(let j=0;j<(ash?31:83);j++){
   const x=(r()-.5)*26,z=r()*22-14;
   if(!keepClear(x,z,.18))grass(x,z,.52+r()*.99,14)
 }
 function garden(x,z,h,k){
   const y=floor(x,z);mound(x,y,z,.72*h,.47*h,.65*h);addBound(x,z,y+1.42*h,.77*h);
   switch(k){
    case 0:staghorn(x,y+.36*h,z,h,1.02,0xc67765);break;
    case 1:plates(x,y+.35*h,z,h,0xb24b4c);break;
    case 2:brain(x,y+.24*h,z,h*.77,0xc0ba61);break;
    case 3:plumes(x,y+.39*h,z,h,0x9b467e);break;
    case 4:sponge(x,y+.31*h,z,h);break;
   }
 }
 if(!ash){
   for(const [x,z,H,k] of [[-2.5,1,1.2,0],[-3.14,2.21,.97,1],[2.72,.24,1.25,2],[2.65,2.12,.94,4],[-2.13,-1.4,1.13,3],[1.84,-1.96,1.28,1],[5.49,1,.87,0],[-5.95,.47,1.1,3],[-5.8,2.46,.69,4],[-3.77,.75,.8,2],[3.55,.22,.92,1],[4.91,.24,.69,3],[1.71,3.1,.79,0],[-2.2,3.58,.77,2],[-1.45,-3.6,1.3,0],[-.42,-5.9,1.66,1],[5.67,-5.18,1.72,3],[-7.1,-2.8,1.51,0]])garden(x,z,H,k);
   for(const [x,z] of [[-.7,1],[.35,.37],[1.1,2],[-1.3,2.2],[3.38,1.64],[5.32,2.54],[-3.49,1.69]])grass(x,z,1.13,35);
   // A sheltered anemone for the clownfish, not a hard coral.
   const {x,y,z}=center(1);
   mound(x,y-.737,z,.71,.385,.67,0x866453);
   for(let k=0;k<148;k++){
     const q=k*2.4,radius=sqrt((k+1)/148)*.57,rx=cos(q)*radius,rz=sin(q)*radius;
     const X=x+rx,Z=z+rz,Y=y-.205+r()*.136-.17*radius;
     const tint=k%3===0?0xf1969b:0xe97c66;
     reeds.pipe([[x+rx*.83,y-.572,z+rz*.83],[X-.024,y-.32,Z],[X+.02,Y-.05,Z],[X,Y,Z]],[.029,.027,.021,.024],f=>tone(0x783c51,tint,f),5);
     reeds.blob(X,Y,Z,.032,.046,.032,0xffd092,6)
   }
   addBound(x,z,y,.82);
   const shell=center(2);addBound(shell.x,shell.z,shell.y+.11,.69)
 }else{
   const {x,y,z}=center(0);
   // Hiding recess instead of a free-floating eel.
   for(const [a,b,c,w,h,d] of [[-.71,-.27,-.2,.81,.67,.7],[.68,-.26,-.21,.74,.65,.58],[-.23,.38,-.43,1.07,.42,.59],[0,-.31,.15,.88,.25,.39],[-.1,.07,-.76,.7,.59,.5]]){
      mound(x+a,y+b,z+c,w,h,d,b===.07?0x181a21:0x55534a)
   }
   addBound(x,z,y+.84,1.37);sponge(x-.67,y+.47,z-.35,.58);staghorn(x+.89,y+.244,z-.35,.39,.85,0xb76458);
   for(const [u,v,h,k] of [[-3.45,.83,.56,3],[-.34,.11,.42,4],[6.67,-3.34,.58,3],[2.35,-4.76,.87,2],[1.99,1.6,.31,4],[3.89,2.1,.29,3],[-3.28,-10.8,.69,0],[4.22,-9.33,.99,3]])garden(u,v,h,k);
   for(const [u,v] of [[1.15,2.72],[3.03,1.92],[5.37,-3.69],[-.7,.9],[-3.05,1.5]])grass(u,v,.61,20);
 }
 // Low-frequency bed relief and baked, soft proximity darkening.
 const xx=188,zz=164;
 sand.grid(xx,zz,(u,v)=>{
   const x=u*62-31,z=v*57-34,y=floor(x,z);
   let ao=1;
   for(const [a,b,_,w] of bounds){
     if(abs(x-a)>3*w||abs(z-b)>3*w)continue;
     ao=min(ao,1-.57*exp(-1.17*((x-a)**2+(z-b)**2)/(w*w)));
   }
   if(!ash)ao=min(ao,1-.73*exp(-2.85*((x-4.35)**2+2*(z-1.5)**2)));
   const k=clamp(.51+.18*sin(x*2.2+y*.55+cos(z))+.14*cos(z*.76)+.20*r(),0,1);
   sand.point(x,y,z,scale(ash?tone(0x2e363b,0x665d56,k):tone(0x928768,0xffedc2,k),ao))
 });
 for(const [b,n] of [[sand,1],[rock,0],[beds,0],[reeds,2]])if(b.p.length)scene.add(b.mesh(art.materials[n]));
 function bottom(x,z,pad=0){
   let y=floor(x,z);
   for(const [a,b,h,w] of bounds){
     if(abs(a-x)>w+pad||abs(b-z)>w+pad)continue;
     if((a-x)**2+(b-z)**2<(w+pad)**2)y=max(y,h)
   }
   return y
 }
 return {site,marks,floor,bottom,ash}
}
