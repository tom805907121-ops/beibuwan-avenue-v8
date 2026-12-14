// West Bay residents • curved tailoring, individual hairstyles, hand props, natural gait.
import {createHero,studio,rigPart,palm} from './hero.js';
import * as T from 'three';
const palette=[0xad414d,0x246460,0x6e5179,0x42628b,0xdb744b,0x527255,0xb4496b,0x41849a];
const dark=0x242c37,cream=0xf3e8cf,straw=0xe6ba80,zip=0xbe7445,tea=0x637c6a;
const tau=2*Math.PI,pi=Math.PI,mix=T.MathUtils.lerp,clamp=T.MathUtils.clamp;
const cache=new Map();
const tint=(c,t)=>new T.Color(c).multiplyScalar(t).getHex();
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
export function portrait(p){
 const {n,skin,bob,bun,visor,chef,hat,male,glasses,top}=p;
 const b=studio(),{oval,line,loft,box,cyl,thread,strip}=b;
 const hair=p.coach?0x28202a:male?0x575557:chef?0x413739:[0x948781,0x6d6163,0x8a8280,0xb4ada4,0x433e42,0x504347,0x928986,0xa29e96][(n*3+(n>10?2:1))%8];
 const gray=tint(hair,1.24),brow=tint(hair,.46),rouge=tint(skin,.56);
 const cheek=male?.096:.09+(n%3)*.003;
 const shape=[[.007,.026,.034,-.043],[.014,.046,.058,-.026],[.032,.067,.073,-.018],[.049,.08,.085,-.011],[.064,cheek-.004,.091,-.008],[.078,cheek,.094,-.006],[.091,cheek+.001,.095,-.005],[.105,cheek,.096,-.004],[.121,cheek-.004,.096,-.003],[.14,.089,.096,0],[.166,.084,.087,.006],[.187,.065,.068,.008],[.199,.038,.046,.01]];
 const bulge=(x,y)=>-.017*Math.exp(-((x/.012)**2+((y-.076)/.019)**2))-.005*Math.exp(-((x/.018)**2+((y-.071)/.007)**2));
 loft(skin,shape,32,.88,(v,a)=>{
  const [x,y]=v;
  if(Math.sin(a)<0){v[2]+=bulge(x,y);return .95-.13*smooth((y-.122)*30)-.1*smooth((.038-y)*29)+.06*Math.cos(x*63)}
  return .83
 });
 // Inlaid, almond-shaped eyes and smile creases follow the cheek rather than floating.
 const front=(x,y)=>{
  let j=0;while(j<shape.length-2&&shape[j+1][0]<y)j++;
  const a=shape[j],b=shape[j+1],t=(y-a[0])/(b[0]-a[0]);
  return mix(a[3],b[3],t)-mix(a[2],b[2],t)*Math.max(0,1-Math.abs(x/mix(a[1],b[1],t))**(2/.88))**.44+bulge(x,y)
 };
 const mark=(color,start,end,mid,r,depth=.0025)=>{
  const u=[],d=[];
  for(let i=0;i<=8;i++){
   const t=i/8,x=mix(start,end,t),y=mid(t),h=Math.sin(t*pi)**.5*r;
   d.push([x,y-h,front(x,y-h)-depth]);u.push([x,y+h,front(x,y+h)-depth])
  }
  strip(color,u,d)
 };
 for(const k of [-1,1]){
  oval(skin,k*(cheek+.001),.085,0,.014,.026,.016);
  if(!male&&!chef){
   oval(0xa88755,k*.098,.066,-.007,.006,.007,.006);
   oval(cream,k*.1,.057,-.009,.0075,.009,.008)
  }
  mark(cream,k*.019,k*.057,t=>.101+.0025*Math.sin(pi*t),.0049);
  mark(0x33231f,k*.031,k*.043,t=>.103,.005,.004);
  mark(0x3f2e2a,k*.018,k*.058,t=>.101+.006*Math.sin(pi*t)-.001*t,.0016,.0047);
  mark(brow,k*.015,k*.067,t=>.119+.005*Math.sin(pi*t)-.004*t,male?.0042:.0031);
  if(!p.coach)mark(rouge,k*.028,k*.059,t=>.091-.0015*Math.sin(pi*t)+.002*t,.0009);
  if(!p.coach)mark(rouge,k*.058,k*.069,t=>.099-.004*t,.001);
  mark(rouge,k*.004,k*.013,t=>.068+.001*t,.001);
  if(!p.coach)mark(rouge,k*.018,k*.034,t=>.066-.018*t,.00093);
  if(glasses){
   const rim=[];
   for(let j=0;j<=12;j++){
    const a=j*pi/6,x=k*(.043+.034*Math.cos(a)),y=.101+.022*Math.sin(a);
    rim.push([x,y,-.116+.011*Math.cos(a)])
   }
   line(0x513b34,.0029,...rim);line(0x513b34,.0028,[k*.077,.107,-.105],[k*.094,.104,-.062],[k*.1,.099,0])
  }
 }
 if(glasses)line(0x513b34,.003,[-.009,.104,-.127],[0,.107,-.127],[.009,.104,-.127]);
 const smile=t=>.046+.006*(2*t-1)**2;
 mark(male?0xa96650:0xb9675e,-.024,.024,smile,.0036);
 mark(0x6d3534,-.025,.025,t=>smile(t)+.0004,.0011,.0035);
 if(male){
  for(const k of [-1,1])mark(brow,k*.001,k*.03,t=>.059-.005*t,.0032);
 }
 // A low nape, brushed side part, flyaway highlights, then a hairstyle for this resident.
 loft(hair,[[.044,.049,.036,.057],[.063,.076,.049,.055],[.092,.093,.063,.048],[.117,.098,.086,.028],[.137,.104,.105,.01],[.158,.105,.114,.003],[.183,.099,.11,.006],[.204,.082,.092,.01],[.219,.051,.061,.014],[.224,.023,.032,.016]],22,.92,(v,a,j)=>{
  v[1]+=.021*Math.max(0,-Math.sin(a))*smooth((.188-v[1])*20)+.004*Math.sin(3*a+j*.28);
  if(male||chef)v[1]-=.012*smooth((v[1]-.153)*15);
  return .96+.064*Math.sin(11*a+j*.63)
 });
 for(const k of [-1,1]){
  loft(hair,[[.085,.009,.01,-.024,.087*k],[.111,.014,.028,-.027,.087*k],[.15,.014,.042,-.018,.084*k],[.172,.012,.026,-.01,.08*k]],10);
  if(bob){
   loft(hair,[[.051,.014,.037,.031,k*.087],[.068,.024,.051,.029,k*.086],[.107,.029,.065,.022,k*.083],[.161,.028,.065,.008,k*.08],[.193,.02,.045,.007,k*.072],[.213,.01,.023,.006,k*.054]],12);
   thread(gray,.002,[k*.105,.07,.029],[k*.112,.118,.017],[k*.106,.159,.004],[k*.089,.186,-.021]);
  }
 }
 if(bun){
  oval(hair,0,.166,.113,.061,.062,.057);
  oval(tint(top,.78),0,.164,.084,.065,.058,.011);
  for(const k of [-1,1])thread(gray,.0024,[k*.032,.127,.137],[k*.05,.165,.145],[k*.035,.201,.145])
 }
 if(hat||visor){
  const base=visor?cream:straw;
  const brim=visor?.168:.218;
  loft(base,[[.154,brim-.003,.187,visor?-.052:-.009],[.161,brim,.19,visor?-.052:-.009],[.171,brim-.035,.169,visor?-.05:-.009],[.186,.12,.116,-.005]],26,.97,(v,a,j)=>{
   if(visor&&Math.sin(a)>0){v[2]*=.81;v[0]*=.78}
   v[1]+= (visor?.019:.012)*Math.sin(a)+.008*Math.cos(3*a);return .82+.08*j
  });
  loft(base,[[.168,.126,.122],[.187,.119,.117],[.229,.11,.103],[.244,.098,.093],[.25,.081,.08]],24);
  loft(top,[[.18,.126,.122],[.201,.12,.115]],24);
  if(!visor){
   oval(tint(top,1.15),.122,.189,.022,.025,.022,.028);
   for(let i=0;i<5;i++)oval(cream,.135,.189+.014*Math.sin(i*1.26),.022+.014*Math.cos(i*1.26),.005,.01,.009)
  }
 }
 if(chef){
  loft(cream,[[.139,.113,.114],[.17,.116,.113],[.196,.115,.114],[.216,.132,.124],[.243,.139,.133],[.263,.119,.116],[.27,.09,.087]],32,.92,
   (v,a,j)=>{const r=.006*Math.sin(12*a);if(j>2){v[0]+=r*Math.cos(a);v[2]+=r*Math.sin(a)}return .95+.07*Math.cos(12*a)});
  loft(tea,[[.151,.116,.117],[.16,.117,.117]],22)
 }
 const head=b.mesh();head.name='portrait';
 // Two small, independent morphs: jaw opening for dialogue, and blink.
 const g=head.geometry,pos=g.attributes.position,jaw=pos.clone(),eyes=pos.clone();
 for(let i=0;i<pos.count;i++){
  const x=Math.abs(pos.getX(i)),y=pos.getY(i),z=pos.getZ(i);
  if(z>-.074)continue;
  if(x<.04&&y<.054){
   const f=1-smooth((x-.011)*36);
   jaw.setY(i,y-.009*f*(1-smooth((y-.045)*192)))
  }
  if(x<.061&&x>.014&&y>.094&&y<.111&&z>-.11)eyes.setY(i,mix(y,.101,.87))
 }
 g.morphAttributes.position=[jaw,eyes];head.updateMorphTargets();return head
}

function buildTorso(p){
 const {market,dance,chef,fan,hat,visor,camera,male,n,skin,top,width:w,depth:d}=p;
 const b=studio(),{loft,line,box,oval,thread,strip,rod,cyl}=b;
 const trim=tint(top,.64),accent=tint(top,1.38),hem=hat?-.096:market?-.077:-.062;
 // The hem clears both thighs, including during a stride. Darts, placket and piping
 // stay on a common cylindrical pattern, so buttons don't hang in front of a blouse.
 const rows=[[hem,.213,d+.035,.004],[hem+.028,.209,d+.026,.004],[.026,.199,d+.016,.006],[.083,.192,d+.009,.005],[.151,w-.003,d-.002,.003],[.229,w-.008,d-.008,.002],[.302,w,d+.004,-.006],[.351,w+.004,d+.003,-.005],[.391,w+.004,d-.009,-.003],[.423,w-.004,.108,0],[.452,w-.03,.094,.001],[.474,.096,.08,-.01],[.485,.075,.072,-.016]];
 loft(top,rows,20,.86,(v,a,j)=>{
  const f=Math.sin(6*a+.021*j),w=smooth((.31-v[1])*2.9);
  v[1]+=.007*Math.cos(4*a)*w;
  v[2]+=.004*f*w;return .95+.053*f*w-.13*smooth((Math.abs(v[0])-.123)*13)-.09*smooth((v[1]-.412)*16)
 });
 loft(trim,[[hem-.003,.215,d+.038,.004],[hem+.011,.214,d+.037,.004]],20,.86,(v,a)=>{v[1]+=.007*Math.cos(4*a);return 1});
 loft(skin,[[.442,.07,.068,-.014],[.474,.064,.065,-.018],[.519,.058,.059,-.024],[.556,.062,.062,-.032]],14);
 if(!dance&&(!market||chef||n===3)){
  const edge=chef?tea:tint(top,.57);
  loft(edge,[[.45,.154,.111,-.006],[.463,.129,.099,-.01],[.476,.103,.09,-.014],[.492,.082,.08,-.019]],20,.93,(v,a)=>{v[1]-=.012*smooth(-Math.sin(a));return .95});
  loft(chef?cream:tint(top,1.38),[[.481,.096,.088,-.016],[.488,.087,.083,-.018]],20,.93,(v,a)=>{v[1]-=.012*smooth(-Math.sin(a));return 1});
 }
 const seam=rows.slice(1,-2).map(([y,w,d,z])=>[0,y,z-d-.006]);
 if(fan||visor||market){
  thread(trim,.004,...seam);
  for(let i of [3,4,5,6,7]){
   const [x,y,z]=seam[i];oval(cream,x,y,z-.002,.007,.007,.004)
  }
 }
 if(chef||n===3){
  const apron=chef?0x30776e:0x9d5649;
  const ap=[[-.116,.158,-d-.037],[-.064,.163,-d-.039],[.026,.158,-d-.029],[.139,.14,-d-.016],[.247,.126,-d-.013],[.32,.119,-d-.028],[.354,.115,-d-.023]];
  for(const s of [-1,1]){
   strip(apron,ap.map(([y,,z])=>[0,y,z]),ap.map(([y,x,z])=>[s*x,y,z+.02]));
   thread(apron,.013,[s*.092,.348,-d],[s*.099,.389,-.128],[s*.087,.462,-.076],[s*.083,.478,-.014],[s*.09,.452,.078]);
  }
  line(cream,.003,[-.119,.354,-d-.004],[0,.354,-d-.024],[.119,.354,-d-.004]);
  loft(apron,[[.12,w+.011,d+.008,.004],[.15,w+.006,d+.006,.004]],20,.86);
  line(cream,.003,[-.089,.11,-d-.013],[0,.11,-d-.025],[.089,.11,-d-.013]);
  line(cream,.0025,[-.089,.11,-d-.013],[-.083,.014,-d-.021],[0,.002,-d-.036],[.083,.014,-d-.021],[.089,.11,-d-.013]);
  box(cream,.038,.291,-d-.021,.048,.028,.006,0,.14,-.06);
  box(zip,.038,.293,-d-.026,.029,.007,.004,0,.14,-.06)
 }
 if(dance||market&&!chef&&n!==3){
  const scarf=dance?(n===8?0xf4c783:0xd64545):0xf0c47d;
  loft(scarf,[[.404,.121,.112,-.016],[.428,.133,.116,-.012],[.456,.126,.109,-.012],[.477,.101,.098,-.014],[.489,.096,.091,-.014]],18,.89,(v,a,j)=>{v[1]+=.009*Math.sin(2*a+j*.46);return .8+.09*j});
  const tail=[[-.06,.451,-.123],[-.053,.388,-d-.01],[-.061,.329,-d-.021],[-.074,.286,-d-.011],[-.094,.208,-d+.006],[-.117,.148,-d+.011]];
  strip(scarf,tail.map(([x,y,z])=>[x-.035,y,z+.015]),tail.map(([x,y,z])=>[x+.034,y-.019,z-.007]));
  thread(tint(scarf,1.15),.003,...tail);
  oval(scarf,-.06,.422,-.118,.043,.034,.029)
 }
 if(hat||visor||dance){
  // Embroidery along one shoulder, warm centre with four petals.
  for(const [x,y,z] of [[.096,.369,-d+.001],[.115,.349,-d+.013],[.088,.33,-d-.004]]){
   for(let a=0;a<4;a++)oval(cream,x+.009*Math.sin(a*pi/2),y+.009*Math.cos(a*pi/2),z,.005,.005,.003);
   oval(straw,x,y,z-.002,.005,.006,.003)
  }
 }
 if(camera){
  for(const k of [-1,1])thread(dark,.008,[k*.067,.198,-d-.055],[k*.097,.334,-d-.018],[k*.106,.438,-.093],[k*.088,.471,-.015],[k*.093,.429,.103]);
  box(dark,0,.23,-d-.048,.173,.101,.072);
  box(0x595c5d,0,.275,-d-.051,.172,.018,.072);
  box(dark,.012,.287,-d-.054,.061,.021,.048);
  box(0xceb587,-.061,.285,-d-.049,.025,.009,.029);
  for(const [c,z,r,l] of [[0x42494e,.093,.046,.031],[0x77777b,.111,.049,.006],[0x1b252f,.119,.047,.017],[0x304555,.13,.037,.008],[0x102435,.135,.026,.003]])cyl(c,.008,.228,-d-z,r,l,r,pi/2,0,18);
  oval(0x88b8be,.019,.239,-d-.137,.007,.004,.003)
 }
 const m=b.mesh();m.name='tailoring';
 const g=m.geometry,pos=g.attributes.position,stretch=pos.clone();
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
  const k=smooth((.055-y)*8.45);
  stretch.setZ(i,z*(1+k*.48));stretch.setX(i,x*(1+k*.052))
 }
 g.morphAttributes.position=[stretch];m.updateMorphTargets();return m
}
function accessory(p,s){
 const {fan,market,chef,male,dance,n,top}=p;
 const b=studio(),{loft,oval,rod,cyl,thread,line,strip,box}=b;
 if(fan&&s===1){
  if(male){
   box(0x31363b,0,-.031,0,.037,.14,.021,.06);
   box(0x717a80,0,.032,-.004,.035,.014,.025,.06);
   rod(0x878e8f,[0,.027,0],[0,.107,-.011],.006)
  }else{
   // A silk round fan with bamboo rim, silk tassel and a little plum branch.
   const z=-.024;
   rod(0xa26e3d,[0,-.087,0],[0,.136,z],.007,.006);
   oval(straw,0,.178,z,.123,.133,.009);oval(cream,0,.178,z-.003,.115,.126,.008);
   line(0x815439,.003,[-.062,.078,z-.008],[-.039,.138,z-.013],[.014,.189,z-.014],[.034,.231,z-.013]);
   line(0x815439,.002,[-.039,.138,z-.013],[-.033,.173,z-.014],[-.068,.205,z-.013]);
   for(const [x,y] of [[-.065,.205],[-.03,.181],[.004,.188],[.038,.229],[.023,.212]]){
    oval(0xe48979,x,y,z-.014,.013,.014,.003);
    oval(0xb34347,x+.001,y-.002,z-.017,.005,.005,.002)
   }
   thread(zip,.004,[0,-.086,.001],[.009,-.098,0],[.004,-.144,-.003])
  }
 }else if(market&&s===-1&&!chef&&n!==3){
  const x=-.067;
  for(const k of [-1,1])thread(0xbb854f,.009,[0,0,0],[x*.74,-.064,.097*k],[x,-.145,.129*k]);
  loft(0xd3a05e,[[-.326,.1,.112,0,x],[-.313,.115,.122,0,x],[-.2,.133,.142,0,x],[-.153,.135,.149,0,x]],18,.87,(v,a)=>.94+.08*Math.cos(12*a));
  for(let i=0;i<6;i++){
   const t=i/5,y=mix(-.317,-.152,t),w=mix(.116,.144,t),d=mix(.126,.156,t);
   loft(i===5?0x956538:0xb37b49,[[y,w,d,0,x],[y+(i===5?.013:.006),w+.001,d+.001,0,x]],18,.87)
  }
  for(const [c,u,v] of [[0x709149,.04,.066],[0xe88845,-.061,.048],[0xa6b751,.039,-.068],[0xdd6951,-.045,-.068]])oval(c,x+u,-.148,v,.054,.053,.053);
  for(const k of [-1,1])oval(0x557d45,x+.013*k,-.103,.046,.019,.052,.024,.33,0,k*.6)
 }else if(dance&&s===1){
  const left=[],right=[];
  for(let i=0;i<=11;i++){
   const t=i/11,w=.018+.047*Math.sqrt(t),x=.018*Math.sin(t*5),z=-.044*t+.025*Math.sin(t*8);
   left.push([x-w,-t*.368,z-.01]);right.push([x+w,-t*.368-.009,z+.016])
  }
  strip(0xcc3141,left,right);strip(0xdc4252,left,right,[0,0,1]);thread(straw,.0025,...left);thread(straw,.0025,...right)
 }else return null;
 const m=b.mesh();m.name='accessory';return m
}

function make(type,n){
 const fan=type==='fan',market=type==='market',hat=type==='sunhat'&&n!==4,visor=type==='sunhat'&&n===4,dance=type==='dance',camera=type==='camera'&&n!==4,chef=market&&n===12,male=fan&&n===5;
 const color=(n+(n>10?3:0))%8,top=chef?0xfff4dd:palette[color],pants=[0x3f3641,0x323b4c,0x453a35][n%3];
 const skin=[0xd79a75,0xecaf85,0xe7ab81,0xca8d6c][n%4],width=market?.199:male?.195:camera?.186:.171+(n%3)*.004,depth=market?.146:male?.136:camera?.134:.119;
 const p={n,skin,top,fan,market,hat,visor,dance,camera,chef,male,width,depth,bun:dance||visor||fan&&!male,bob:camera||market&&!chef,glasses:camera||fan&&n!==14||n===11};
 const parts={head:portrait(p),torso:buildTorso(p),limbs:[],width};
 for(const s of [-1,1]){
  const leg=studio(),foot=studio(),arm=studio(),hand=studio();
  leg.loft(pants,[[-.811,.057,.058],[-.787,.063,.065],[-.732,.064,.064,.004],[-.641,.065,.069,.008],[-.551,.071,.075,.013],[-.493,.066,.073,.007],[-.457,.068,.071,.002],[-.42,.071,.071],[-.391,.07,.072],[-.349,.074,.076],[-.266,.078,.082],[-.17,.086,.093,.006],[-.09,.087,.098,.005],[.03,.08,.094]],14,.91,(v,a)=>.92+.073*Math.cos(5*a));
  leg.loft(tint(pants,.75),[[-.807,.062,.063],[-.783,.065,.067]],12);
  foot.loft(cream,[[-.073,.054,.108,-.042],[-.068,.061,.118,-.046],[-.05,.062,.118,-.046]],14,.76);
  foot.loft(visor||dance?tint(top,.72):dark,[[-.051,.062,.117,-.046],[-.032,.061,.116,-.045],[-.018,.058,.102,-.038],[.009,.054,.081,-.021],[.029,.052,.061,.001]],14,.78);
  foot.line(cream,.004,[s*.055,-.036,.026],[s*.06,-.018,-.037],[s*.055,-.039,-.122]);
  const x=s*.023,lower=market||chef;
  arm.loft(top,[[-.267,.051,.053,.002,x],[-.256,.057,.058,.002,x],[-.214,.06,.062,.002,x],[-.171,.064,.064,0,s*.02],[-.113,.068,.072,0,s*.015],[-.058,.07,.076,0,s*.009],[-.021,.069,.074],[.012,.065,.07,0,-s*.009],[.035,.052,.058,0,-s*.021],[.048,.031,.045,0,-s*.033]],14,.94);
  arm.loft(tint(top,.73),[[-.246,.06,.061,0,x],[-.228,.062,.063,0,x]],14);
  arm.loft(lower?top:skin,[[-.516,.028,.03,0,x],[-.491,.032,.033,0,x],[-.437,.036,.038,0,x],[-.372,.044,.046,0,x],[-.33,.048,.05,.003,x],[-.305,.049,.052,.002,x],[-.278,.051,.052,0,x],[-.252,.05,.05,0,x],[-.231,.046,.043,0,x]],14);
  if(lower)arm.loft(tint(top,.73),[[-.498,.034,.036,0,x],[-.467,.037,.039,0,x]],12);
  else if(s<0)arm.loft(n%2?0x709983:straw,[[-.502,.034,.035,0,x],[-.492,.035,.036,0,x]],12);
  palm(hand,s,skin,true,(s>0&&(fan||dance))||(s<0&&market&&!chef&&n!==3));arm.geo(hand.mesh().geometry.translate(x,-.513,0),skin);
  const thigh=leg.mesh(),shoe=foot.mesh(),upper=arm.mesh();
  thigh.name='trousers'+s;shoe.name='sneaker'+s;upper.name='sleeve'+s;
  parts.limbs.push({s,thigh,shoe,upper,item:accessory(p,s)})
 }
 return parts
}
export function createWalker(type='player',seed=0){
 if(type==='player')return createHero();
 const n=Math.trunc(seed)>>>0,key=type+':'+n;
 if(!cache.has(key))cache.set(key,make(type,n));
 const parts=cache.get(key),root=new T.Group(),body=new T.Group(),torso=parts.torso.clone(),head=parts.head.clone();
 root.name=type;
 const scale=type==='fan'&&n===5?.995:.894+((n*5)%7)*.012;
 root.scale.setScalar(scale);root.add(body);body.add(torso);torso.add(head);head.position.set(0,.492,-.033);
 head.scale.set(1+.027*(n%3-1),.98+.025*((n+1)%4),1);
 // Child order remains torso, left leg/arm, right leg/arm for the street dialogue system.
 const links=parts.limbs.map(({s,thigh,shoe,upper,item})=>{
  const leg=rigPart(thigh,0,-.42,.107),arm=rigPart(upper,s*.023,-.278,.083),foot=shoe.clone(),prop=item?.clone();
  leg.m.position.x=s*.091;arm.m.position.set(s*(parts.width+.006),.398,0);body.add(leg.m,arm.m);
  leg.end.add(foot);foot.position.y=-.395;
  if(prop){arm.end.add(prop);prop.position.set(-s*.019,-.291,-.003)}
  return {s,leg,arm,foot,prop}
 });
 let previous=-1,amount=0;
 const fan=type==='fan',dance=type==='dance',market=type==='market',male=fan&&n===5;
 const cycleLength=1.065+.018*(n%5);
 root.userData.pose=(meters=0,moving=false,seated=false,time=0,speed,turn,seatBlend=seated?1:0,kind='car')=>{
  const dt=previous<0||time<previous?1:clamp(time-previous,0,.14);previous=time;
  const sit=clamp(seatBlend,0,1);
  amount+=((moving&&!seated?1:0)-amount)*(1-Math.exp(-dt*11));
  const walk=amount*(1-sit),cycle=(meters/(cycleLength*scale)%1+1)%1;
  const swing=Math.cos(tau*cycle)*walk,beat=Math.sin(time*2.26+n),hip=.881-.076*walk*Math.cos(tau*(cycle-.04))**2;
  body.position.set(.015*walk*Math.sin(tau*cycle),hip*(1-sit),0);
  torso.rotation.set(-.019-.034*((n*3)%5)/4-.024*walk+.009*Math.sin(time*1.9+n),-.091*swing,.013*beat);
  torso.morphTargetInfluences[0]=Math.max(walk*(.6+.4*Math.abs(swing)),sit);
  head.rotation.set(.018*Math.sin(1.55*time+n)-.007,.062*swing+.087*Math.sin(time*.87+n),-.012*beat);
  head.morphTargetInfluences[0]=0;
  const blink=((time+.313*n)%4.31+4.31)%4.31;
  head.morphTargetInfluences[1]=blink<.145?Math.sin(pi*blink/.145):0;
  for(const {s,leg,arm,foot,prop} of links){
   const u=(cycle+(s===1?0:.5))%1,stance=.583,support=u<stance,t=support?u/stance:(u-stance)/(1-stance);
   const dz=walk*cycleLength*.5*stance*(support?2*t-1:Math.cos(pi*t)+.12*Math.sin(tau*t));
   const pitch=(support?.092*(1-smooth(t/.2))-.244*smooth((t-.71)/.29):-.244+.336*smooth(t)-.14*Math.sin(pi*t))*walk;
   const clearance=.073*Math.cos(pitch)+Math.max(.067*Math.sin(pitch),-.164*Math.sin(pitch));
   const down=hip-clearance-(support?0:.071*Math.sin(pi*t)**2*walk),L=.42,R=.395;
   const dist=clamp(Math.hypot(dz,down),.15,L+R-.0001);
   const knee=-Math.acos(clamp((dist*dist-L*L-R*R)/(2*L*R),-1,1));
   const angle=Math.atan2(-dz,down)+Math.acos(clamp((dist*dist+L*L-R*R)/(2*dist*L),-1,1));
   leg.m.rotation.x=mix(angle,1.385,sit);leg.end.rotation.x=mix(knee,-1.116,sit);leg.bend();
   foot.rotation.x=mix(pitch-angle-knee,-.269,sit);foot.rotation.y=-s*.052*(1-walk);
   const fanArm=fan&&s>0&&!male,basket=market&&s<0&&prop,rest=1-walk;
   const wave=dance?(.65+.32*Math.sin(time*2.12+s*.74+n))*(rest+.35*walk):0;
   const upper=fanArm?-.061+.09*beat:-.167-s*swing*(basket?.105:.32)+.031*rest*beat;
   const elbow=fanArm?1.717+.19*Math.sin(time*3.81+n):basket?.218:.354-.08*s*swing+.19*wave;
   arm.m.rotation.set(mix(upper,.56,sit),0,s*mix(.082+wave+.029*walk,-.025,sit));
   arm.end.rotation.set(mix(elbow,1.789,sit),0,-s*mix(.061,.205,sit));arm.bend();
   if(prop){
    prop.visible=sit<.3;
    prop.rotation.x=fanArm?-upper-elbow+.245*Math.sin(time*4.42+n):basket?-upper-elbow+.08*swing:.12*beat;
    prop.rotation.z=dance?.119*Math.sin(time*3.2+n):-.05*s;
    prop.rotation.y=fanArm?-.14+.23*beat:0
   }
  }
 };
 root.userData.speak=(level,t,jaw)=>{
  const k=clamp(level,0,1);
  head.morphTargetInfluences[0]=k*(jaw??(.15+.85*Math.abs(Math.sin(13.8*t)*Math.cos(2.93*t))));
  head.rotation.x+=k*.037*Math.sin(5.5*t);head.rotation.y*=1-.71*k
 };
 root.userData.pose();return root
}

