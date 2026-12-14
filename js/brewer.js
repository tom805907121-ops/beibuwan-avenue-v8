// Original fictional adult brewer. Anatomical hand and two-bone reach in metre units.
// The arm meshes are built once and retargeted to moving wrist and elbow contact points.
import * as T from 'three';
import {studio} from './hero.js';
import {spout} from './tap-list.js';
const pt=(...v)=>new T.Vector3(...v),up=pt(0,1,0),pi=Math.PI,mix=T.MathUtils.lerp;
const smooth=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t)};
const skin=0xc38b6c,light=0xd59776,crease=0x975945,brown=0x784237,rose=0xc47a5c;
const ink=0x292122,hair=0x241c1a,polo=0x5a6947,shade=0x364831,stitch=0xb3ad75,brass=0xe5b971;
const ax=(a,b)=>new T.Quaternion().setFromUnitVectors(up,b.clone().sub(a).normalize());
function build(parent,name,fn){
 const s=studio();fn(s);const m=s.mesh();m.name=name;
 m.castShadow=false;m.receiveShadow=true;m.material=m.material.clone();m.material.roughness=.92;m.material.color.setRGB(.792,.73,.739);
 parent.add(m);return m;
}
const group=(p,name,x=0,y=0,z=0)=>{const q=new T.Group();q.name=name;p.add(q);q.position.set(x,y,z);return q};
function cloth(root){
 build(root,'细织橄榄绿 polo · 明线、衣褶、左胸袋与名牌',s=>{
  s.loft(polo,[[.738,.249,.166,-.025],[.781,.279,.195,-.024],[.818,.278,.206,-.026],[.836,.285,.206,-.027],[.864,.283,.214,-.025],[.918,.299,.229,-.033],[1.017,.305,.243,-.039],[1.088,.302,.231,-.044],[1.172,.287,.219,-.037],[1.269,.278,.193,-.02],[1.337,.28,.164,-.017],[1.381,.261,.142,-.005],[1.42,.177,.108,-.01],[1.446,.127,.101,-.01]],42,.908,(v,a,k)=>{
    const u=.0022*Math.sin(13*a+k*.57)+.0017*Math.cos(23*a-k*.5);
    v[2]+=u;return .96+8*u+.04*Math.cos(k*.5+a*.8)
  });
  s.loft(shade,[[.763,.275,.192,-.027],[.774,.28,.199,-.026]],30,.88);
  s.cyl(skin,0,1.461,-.001,.096,.157,.109,0,0,26);
  s.loft(shade,[[1.394,.125,.112,-.007],[1.431,.119,.105,-.007],[1.456,.106,.097]],32);
  s.box(0x495c42,0,1.305,-.213,.032,.169,.012,.49);
  for(let i=0;i<3;i++){
    const y=1.35-.048*i,z=-.193-.021*i;
    s.oval(stitch,0,y,z-.006,.0067,.0067,.003);s.oval(shade,-.001,y,z-.009,.0018,.0018,.001)
  }
  for(const a of [-1,1]){
   s.strip(0x667958,[[a*.011,1.4,-.165],[a*.066,1.427,-.122],[a*.114,1.448,-.034]],[[a*.079,1.336,-.211],[a*.132,1.395,-.135],[a*.133,1.43,-.031]]);
   s.thread(stitch,.0014,[a*.018,1.393,-.174],[a*.076,1.343,-.209],[a*.126,1.394,-.139],[a*.131,1.43,-.035]);
   s.cyl(0x243338,a*.119,.456,.026,.118,.771,.085,0,0,18);s.oval(0x243338,0,.775,0,.25,.15,.188);
   s.oval(ink,a*.119,.061,-.046,.096,.069,.174);
  }
  s.thread(0x48593e,.0023,[-.182,1.297,-.175],[-.184,1.224,-.189],[-.134,1.187,-.226],[-.076,1.21,-.243],[-.073,1.274,-.222]);
  s.box(0x273d32,-.134,1.288,-.211,.112,.044,.015,.29,-.35);
  for(let k=0;k<3;k++)s.box(brass,-.15+.022*k,1.291,-.213-.008*k,.007,.018,.005,.38,-.35,.21);
 });
}
function portrait(p){
 const head=group(p,'朱院长 · 转头与视线',0,1.589,-.026);
 build(head,'面部 · 眉弓、眼睑、鼻翼、唇线、耳廓及鬓发',s=>{
  // Integrated eye sockets, cheek fullness, chin and nose ridge, not separate cheek spheres.
  const rows=[[-.163,.035,.047,-.06],[-.151,.074,.078,-.051],[-.129,.097,.093,-.038],[-.109,.114,.113,-.023],[-.087,.128,.126,-.014],[-.065,.135,.134,-.011],[-.044,.141,.141,-.007],[-.026,.144,.143,-.005],[-.01,.142,.142,-.005],[.002,.14,.139,-.003],[.014,.14,.14,-.003],[.027,.14,.142,-.004],[.05,.139,.142,-.003],[.084,.131,.133,.001],[.114,.114,.121,.009],[.141,.08,.094,.015],[.156,.046,.05,.014],[.16,.014,.013,.014]];
  s.loft(skin,rows,66,.945,(v,a,k)=>{
   const x=Math.abs(v[0]),y=v[1],g=(u,w)=>Math.exp(-Math.pow(u/w,2));
   let tone=.98+.025*Math.cos(a);
   if(v[2]<-.049){
    const cheek=g(x-.068,.049)*g(y+.047,.035);
    const orbit=g(x-.052,.037)*g(y-.002,.015);
    const ridge=g(x,.021)*g(y+.02,.04);
    v[2]-=.01*cheek+.018*ridge+.004*g(x-.051,.035)*g(y-.031,.013)-.005*orbit;
    tone+=.028*cheek-.14*orbit-.066*g(x-.04,.031)*g(y+.103,.021);
   }
   return tone
  });
  for(const k of [-1,1]){
   s.oval(skin,.138*k,-.027,.002,.023,.043,.025,0,0,-k*.16);
   s.oval(0xaa694f,.148*k,-.023,-.018,.008,.021,.005);
   s.thread(0xe0a17f,.0029,[.144*k,-.033,-.021],[.15*k,-.006,-.02],[.141*k,.001,-.019],[.137*k,-.018,-.02]);
   s.oval(skin,.015*k,-.04,-.151,.011,.008,.009);s.oval(0x784a3b,.012*k,-.046,-.16,.0053,.0021,.003);
   s.thread(hair,.0048,[.026*k,.029,-.15],[.046*k,.036,-.146],[.064*k,.038,-.139],[.084*k,.033,-.125]);
   s.thread(0x382320,.0024,[.032*k,.031,-.151],[.063*k,.034,-.142],[.089*k,.03,-.116]);
   s.thread(0xaa6f56,.0013,[.027*k,.012,-.145],[.052*k,.016,-.141],[.073*k,.013,-.127]);
   s.thread(0xa96851,.0014,[.033*k,-.011,-.147],[.052*k,-.014,-.144],[.069*k,-.011,-.133]);
   s.thread(0xb66a54,.0013,[.044*k,-.077,-.135],[.05*k,-.075,-.133],[.055*k,-.067,-.133]);
  }
  s.oval(light,0,-.036,-.161,.016,.012,.013);
  s.thread(0xae604b,.0045,[-.039,-.079,-.136],[-.015,-.082,-.143],[0,-.083,-.145],[.015,-.082,-.143],[.039,-.079,-.136]);
  s.thread(0x854b3f,.0026,[-.044,-.074,-.136],[-.02,-.079,-.143],[0,-.078,-.147],[.021,-.079,-.142],[.044,-.073,-.136]);
  s.thread(0xcf8d74,.0019,[-.02,-.087,-.14],[0,-.09,-.144],[.019,-.086,-.139]);
  s.loft(hair,[[.081,.134,.139,.009],[.109,.138,.142,.012],[.146,.114,.114,.013],[.166,.078,.086,.007],[.176,.029,.042,.011],[.175,.016,.016,.01]],39);
  s.oval(0x231f1c,0,.044,.072,.144,.123,.092);
  for(const k of [-1,1]){
    s.oval(hair,.128*k,.051,.007,.019,.072,.091,0,0,-.06*k);
    s.oval(0x2a201c,.134*k,.02,-.027,.012,.047,.042);
  }
  for(let j=-10;j<=10;j++){
   const u=j*.0123,edge=(j/11)**2,y=.092-.023*edge+.012*Math.sin(j*.31),z=-.13+.059*edge;
   s.oval(j%4?hair:0x302723,u-.004,y+.029,z+.008,.024,(j%3?.034:.037),.023,.15,.11,-.79);
   s.thread(0x352823,.0011,[u-.01,y+.004,z-.006],[u-.022,y+.025,z-.006],[u*.89-.024,.151-.015*edge,-.08]);
  }
 });
 const eyes=[];
 for(const k of [-1,1]){
  const pivot=group(head,'眼睑',k*.052,.001,-.136);pivot.rotation.y=-.36*k;
  build(pivot,'巩膜、虹膜与高光',s=>{
   s.oval(0xe3cfb8,0,0,-.001,.0197,.0069,.0051);
   s.oval(0x593521,-k*.001,0,-.005,.0066,.0065,.0028);s.oval(0x1b1919,-k*.001,0,-.007,.0046,.0048,.002);
   s.oval(0xfefaeb,.0013,.0021,-.009,.0015,.0015,.001);
   s.thread(0x553324,.0016,[-.02,.0003,-.004],[-.012,.005,-.006],[0,.0067,-.006],[.012,.005,-.006],[.02,0,-.003]);
  });eyes.push(pivot)
 }
 return (t,looking,tilt)=>{
  head.rotation.x=.018-.055*Math.sin(t*1.8)+tilt;
  head.rotation.y=.05*Math.sin(t*.71)+looking;
  const period=(t+1.2)%4.73,blink=Math.exp(-Math.pow((period-.15)/.066,2));
  for(const eye of eyes)eye.scale.y=1-.947*blink;
 }
}
function fingers(p,k){
 const hand=group(p,k===1?'左手 · 杯身':'右手 · 吧台');
 // Fingers point toward the guest (-Z); local Y is the back of the hand.
 build(hand,'腕、掌骨、掌缘与拇指球',s=>{
   s.oval(skin,0,-.002,-.009,.037,.03,.045);
   s.oval(light,k*.003,-.01,-.047,.049,.025,.054,-.14,.09*k);
   s.oval(skin,-k*.027,-.017,-.036,.025,.023,.035,-.12,.27*k);
   s.oval(skin,k*.031,-.013,-.052,.019,.023,.037);
   for(let j=0;j<4;j++){
    const a=k*(-.031+j*.021);
    s.oval(light,a,-.018,-.081,.012,.012,.018);
   }
 });
 const digits=[];
 // Distinct proximal, middle and distal phalanges; the thumb has two and a mobile saddle joint.
 for(let index=0;index<5;index++){
   const isThumb=index===4;
   const start=isThumb?group(hand,'拇指根',-.036*k,-.01,-.03):group(hand,['食指','中指','无名指','小指'][index],k*(-.032+index*.0213),-.019,index===3?-.074:-.082);
   const chain=[],lengths=[[.033,.026,.021],[.037,.029,.022],[.034,.025,.021],[.027,.019,.017],[.036,.03]][index];
   let parent=start;
   for(let j=0;j<lengths.length;j++){
    const len=lengths[j],radius=[.01,.0101,.0096,.0085,.013][index]*(1-j*.093);
    const q=group(parent,'关节 '+(j+1),0,0,j?-lengths[j-1]:0);
    build(q,'指节与甲面',s=>{
      s.rod(j===0?skin:light,[0,0,0],[0,0,-len],radius,radius*.89,11);
      s.oval(light,0,0,0,radius*1.04,radius*.99,radius);
      if(j===lengths.length-1){
       s.oval(skin,0,0,-len,radius*.91,radius*.86,radius*.86);
       s.oval(0xe3ae8f,0,.77*radius,-len*.818,radius*.65,radius*.17,len*.31);
       s.oval(0xf2c5a6,0,.76*radius,-len*.995,radius*.55,radius*.14,len*.063)
      }
      if(j===1)s.thread(0xb27759,.00066,[-.55*radius,.8*radius,-.002],[0,.993*radius,-.002],[.55*radius,.78*radius,-.002])
    });
    chain.push(q);parent=q
   }
   digits.push({start,chain,isThumb,index})
 }
 return {hand,animate(close,t){
  for(const {start,chain,isThumb,index:i} of digits){
    start.rotation.y=isThumb?k*mix(.78,.4,close):k*(1.41-i)*mix(.126,.023,close);
    start.rotation.z=isThumb?-k*mix(.17,.49,close):0;
    if(isThumb){
     start.position.z=mix(-.03,-.034,close);
     chain[0].rotation.x=mix(-.29,-.92,close);chain[1].rotation.x=mix(-.275,-.87,close);
     chain[1].rotation.y=-k*mix(.17,.64,close)
    }else{
     const d=i===3?.065:0;
     chain[0].rotation.x=mix(-.239-d+.032*Math.cos(.7*t+i),(i===3?-.048:i===0?.018:0),close);
     chain[1].rotation.x=mix(-.087,(i===3?-.35:i===1?-.65:-.56),close);chain[2].rotation.x=mix(-.13,(i===3?-.42:i===1?-.62:-.43),close)
    }
  }
 }};
}
function limb(root,k){
 const upper=build(root,'袖窿至肘 · 纱线收边',s=>{
  s.loft(polo,[[-.064,.026,.044],[-.047,.066,.067],[0,.088,.085],[.084,.088,.084],[.164,.08,.078],[.2,.083,.078],[.205,.079,.077]],24,.95,(_v,a,j)=>1+.039*Math.cos(a*10+j*.7));
  s.loft(shade,[[.182,.083,.08],[.207,.084,.081]],24);s.loft(stitch,[[.188,.084,.081],[.192,.084,.081]],24);
  s.loft(skin,[[.2,.068,.068],[.222,.068,.065],[.274,.058,.055],[.313,.051,.052]],20);s.oval(skin,0,.313,0,.054,.054,.054)
 });
 const lower=build(root,'尺骨至手腕 · 袖口连续',s=>{
  s.loft(skin,[[-.017,.046,.047],[0,.054,.052],[.042,.059,.055],[.092,.055,.05],[.158,.046,.044],[.222,.037,.034],[.268,.034,.029],[.289,.035,.029]],22);
  if(k<0){
    s.cyl(ink,0,.244,0,.041,.029,.04,0,0,19);s.cyl(0x956d3e,0,.24,0,.042,.004,.042,0,0,19);
    s.oval(0xdab57a,-.032,.244,0,.012,.024,.023);s.oval(0x2d393d,-.037,.244,0,.009,.019,.019);
  }
 });
 const {hand,animate}=fingers(root,k),base=pt(k*.223,1.346,-.008);
 const desired=pt(),pole=pt(),line=pt(),dir=pt(),reference=pt(0,k===1?-.071:-.051,k===1?-.098:-.092);
 return function solve(t,grip,target){
  const wave=.004*Math.sin(.78*t+k),amount=grip;
  hand.rotation.set(-.033,k*.105*(1-amount)+wave,-k*mix(.007,pi/2,amount),'YXZ');
  desired.set(k*(k===1?.269:.293)+wave,1.0685+.0003*Math.sin(t),k===1?-.431:-.472);
  if(target){
    const wr=target.clone().sub(reference.clone().applyQuaternion(hand.quaternion));
    desired.lerp(wr,amount);desired.x+=k*.071*Math.sin(pi*amount);if(k<0)desired.y+=.126*Math.sin(pi*amount);
  }
  hand.position.copy(desired);animate(amount,t);
  dir.subVectors(desired,base);const len=Math.max(.03,dir.length());dir.normalize();
  const u=.313,v=.289,proj=(u*u-v*v+len*len)/(2*len),away=Math.sqrt(Math.max(.0001,u*u-proj*proj));
  pole.set(.53*k,-1,.46);pole.addScaledVector(dir,-dir.dot(pole)).normalize();
  const elbow=line.copy(base).addScaledVector(dir,proj).addScaledVector(pole,away);elbow.y=Math.max(1.084,elbow.y);
  upper.position.copy(base);upper.quaternion.copy(ax(base,elbow));upper.scale.y=base.distanceTo(elbow)/u;
  lower.position.copy(elbow);lower.quaternion.copy(ax(elbow,desired));lower.scale.y=elbow.distanceTo(desired)/v;
 }
}
export function brewer(parent,rail,glass,tap){
 const body=group(parent,'朱院长 · 原创游戏角色');cloth(body);
 const poseHead=portrait(body),left=limb(body,1),right=limb(body,-1);
 const state={z:-14.635,x:7.272,y:1.55,wide:0,grip:0,serving:false};
 const base=pt(7.272,.115,-14.635),counter=pt(.293,1.092,-.626);
 const depth=.083;
 function step(t,busy,job){
  const f=job?.fraction??1,at=job?.tap||1,port=spout(at),action=!!job&&f<1;
  const fade=(a,b)=>smooth((f-a)/(b-a));
  const turn=action?fade(.005,.222)*(1-fade(.552,.874)):0;
  const slide=action?fade(.025,.272)*(1-fade(.59,.848)):0;
  const lift=action?fade(.525,.62)*(1-fade(.817,.911)):0;
  const grasp=action?fade(.22,.308)*(1-fade(.912,.997)):0;
  const fill=action?fade(.303,.533):1;
  const moving=Math.sin(turn*pi);
  const pivot=pt(port.x-.562,.115,port.z-.116);
  body.position.copy(base).lerp(pivot,slide);
  body.position.y+=.019*moving*Math.abs(Math.sin(24*f));
  body.rotation.y=pi*.5-pi*turn;
  const target=counter.clone();target.x-=.177*turn;target.z+=.064*turn+.137*lift;
  target.y-=.018*turn;target.y+=.18*lift;
  poseHead(t,busy?-.076:.12,action?.126+.072*grasp:.012);left(t,grasp,target);
  const handle=action?fade(.19,.301)*(1-fade(.533,.651)):0;
  const lever=pt(.116,port.y+.102,-.62+.025*handle);
  right(t,handle,handle>0?lever:null);
  for(let n=0;n<rail.handles.length;n++)rail.handles[n].rotation.z=action&&n===at-1?.238*fade(.26,.305)*(1-fade(.528,.558)):0;
  if(busy&&job){
    const q=glass.q;
    glass.set(job.item,fill,t);
    // At the tap the glass stands on a drip tray. During transport its centre follows the grip in the same parent space.
    if(f<.273)q.position.set(port.x,1.11,port.z);
    else{
      q.position.copy(target).applyQuaternion(body.quaternion).add(body.position);
      q.position.y-=depth;
      q.position.x-=.338*fade(.914,.995);q.position.y+=.021*fade(.962,.981);
    }
    q.rotation.set(0,0,0);tap.visible=f>=.298&&f<.547;
    const bottom=q.position.y+.016+.12*fill,h=Math.max(.004,port.y-bottom);
    tap.scale.y=h/.15;tap.position.set(port.x,port.y-.5*h,port.z);tap.material.color.copy(glass.q.children[3].material.color);
  }
  state.fraction=f;state.number=at;state.x=body.position.x;state.z=body.position.z;state.wide=moving;state.grip=grasp;state.serving=action;
 }
 step.state=state;step(0,false,null);return step;
}
