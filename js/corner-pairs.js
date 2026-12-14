// 《街角人家》· Six couples with individual routines; no cash/trust for crowd farming.
// The map uses the existing road frame (cross-section, distance along its tangent).
// Negative d = shops, positive d = coastal side. Only the front walker approaches.
import {builder} from './street-mesh.js';
import {createWalker} from './walkers.js';
const cast=[
 ['lane','我家门口儿',1,'七天便利店转角',-1,12.55,'锦姨','宋叔','院子可没这么多车','请她退回便道','提醒靠边','留在人行道上说笑','yard','laughed',0],
 ['tea','一壶热茶',3,'天桥南侧 · 城侧',-1,-.95,'钱大爷','何姨','赶茶局，没看清灯','提醒他看过街灯','提醒看灯','两位决定等下一轮灯','cool','brew',1],
 ['shade','树荫底下',5,'公园北口 · 海侧',1,5.46,'梁姨','赵叔','想从旁边抄个近道','指一指斑马线','指人行道','沿树荫走向斑马线','point','steps',2],
 ['dance','广场舞的拍子',6,'桃源街 · 城侧',-1,.65,'闫大爷','冯姐','听见舞曲，脚步抢了拍','示意停一拍','招手等灯','等灯时也能练两步','beat','rhythm',3],
 ['kite','风筝越线了',8,'拱桥北 · 海侧',1,-4.8,'顾婶','杨叔','风筝飘向车道','提醒先让车','示意等车','两人留在路边等风小些','wait','caught',4],
 ['bus','不赶这一趟',11,'西湾广场 · 城侧',-1,.85,'韩叔','曲姨','赶车，差点错看灯色','提醒别赶这一趟','提醒看灯','慢慢走，下一班也来得及','next','nod',5]
];
export const corners=cast.map(([key,title,id,place,s,q,lead,mate,start,tip,call,end,reply,thanks,index])=>{
 const corner=index===0,lights=[3,6,11].includes(id),heading=corner?-1:q>2?-1:1;
 const at=(lane,along)=>[s*lane,q+along*heading];
 const went=lights?27.52:corner?27.56:27.92;
 return {key,title,at:'pass-'+id,place,spot:at(corner?31.73:32.24,1.33),
   entries:[at(30.54,0),at(30.38,-1.91)],pose:s*Math.PI/2,
   go:[at(29.28,.09),at(went,.38)],exit:[at(29.54,.61),at(30.67,.93),...((index===2||index===4)?[at(30.8,2.72)]:[])],
   pace:1.08+(index%3)*.105,back:1.19,call,start,tip,answer:'走回路边',end,finish:'已回到便道',
   lines:[key,reply],thanks,skip:null,lead,mate,index,corner,lights,extra:true}
});
const wardrobe=[
 // shirt tint, signature, cap or scarf, height modulation.
 [0xffafb3,0x8d293f,0xbed382,.998],[0xb9ccff,0x344561,0xf7e6b7,.965],
 [0xffe8b0,0x6c4f2a,0x427676,.984],[0xf6cffb,0x9e3943,0xf8df98,.989],
 [0x98dec9,0x246355,0xe6b074,.974],[0xfff4dc,0x3f6ea1,0xc3b390,1.02],
 [0xffd4ab,0x8a3c32,0xf1b362,.966],[0xf5b8e5,0x8e3964,0xdce6ca,1.01],
 [0xf7eaca,0x815a41,0xeeb95d,.953],[0xa2d4e5,0x16435c,0x9bc788,.977],
 [0xc3e6a9,0x27554a,0xc2cca6,.954],[0xffc4bc,0xb34242,0xccdae6,.997]
];
const cream=0xf8ebd4,ink=0x353b3e;
function pedestrian(def,i){
 const j=2*def.index+i,man=j%4===1||j%4===2;
 const [tint,edge,accent,scale]=wardrobe[j];
 const role=man?['fan',5]:[['market',3],['resident',8],['sunhat',4],['dance',6],['camera',21],['market',9]][def.index];
 const root=createWalker(...role),body=root.children[0],torso=body.children[0],head=torso.children[0];
 const trim=builder(),hat=builder(),shoulder=builder();
 root.scale.multiplyScalar(scale);root.scale.x*=1.02+Math.sin(j)*.047;
 const fabric=torso.material.clone();fabric.color.setHex(tint);
 for(const k of [0,2,4])body.children[k].material=fabric;
 // Keep the hand free for open-palm signals. Never reparent a skinned limb.
 for(const k of [2,4]){
  const wrist=body.children[k].skeleton.bones[2];
  for(const o of [...wrist.children])if(o.isMesh)wrist.remove(o)
 }
 if(man){
   hat.oval(edge,0,.181,.005,.114,.049,.116);
   if(j===5||j===9)hat.oval(edge,0,.158,.005,.146,.012,.147);
   else hat.oval(edge,0,.164,-.085,.095,.011,.088);
   hat.oval(accent,0,.202,-.083,.022,.012,.006);
   for(let k=0;k<5;k++)hat.oval(j===6?0x877969:0xc3c3b7,(k-2)*.008,.056-Math.abs(k-2)*.001,-.109,.007,.004,.004);
   for(let k=-1;k<=1;k++)trim.box(edge,.099,.322+.013*k,-.131,.064,.005,.007);
 }else{
   for(const side of [-1,1]){
    hat.oval(0xfedaaa,side*.103,.073,-.013,.005,.009,.005);
    hat.oval(accent,side*.102,.059,-.012,.005,.007,.005);
    trim.rod(edge,[side*.084,.479,-.044],[0,.361,-.144],.014,.023);
   }
   trim.rod(edge,[0,.369,-.142],[.053,.26,-.149],.019,.011);
   trim.oval(cream,.007,.367,-.163,.012,.011,.006);
   if(j===0||j===8)for(let k=-3;k<=3;k++)hat.oval(accent,k*.019,.181,-.083+Math.abs(k)*.005,.012,.006,.008)
 }
 const strap=j%2===0?1:-1;
 // A canvas crossbody pouch, a lidded tea flask, a woven dance bag, a kite reel.
 shoulder.rod(edge,[-strap*.14,.439,-.116],[strap*.21,.045,-.141],.012,.013);
 shoulder.box(edge,strap*.204,.02,-.099,.092,.159,.153,0,0,strap*.07);
 shoulder.box(accent,strap*.204,.072,-.102,.096,.044,.156);
 shoulder.oval(cream,strap*.206,.053,-.185,.008,.008,.004);
 if(j===2||j===9){
   shoulder.cyl(0x779596,strap*.228,.117,-.101,.042,.175,.04);
   shoulder.cyl(cream,strap*.228,.202,-.101,.045,.018,.045);
 }
 if(j===8){
   for(const x of [.247,.296])shoulder.cyl(accent,x,.022,-.122,.068,.014,.068,0,Math.PI*.5);
   shoulder.cyl(cream,.273,.022,-.122,.049,.04,.049,0,Math.PI*.5);
 }
 head.add(hat.mesh());torso.add(trim.mesh(),shoulder.mesh());
 const phase=j*.73;
 function pose(time,d,moving,speech,level,look,who,state){
   const t=time+phase;
   root.userData.pose(d,moving,false,t);
   head.rotation.y+=look;
   if(speech>0)root.userData.speak(1,speech,level);
   if(!moving){
    const speaking=speech>0,stopping=i&&state==='approach',dance=def.index===3&&state==='done';
    const arm=body.children[strap>0?2:4];
    if(stopping||speaking){
     const amount=stopping?.88:.64+.11*Math.sin(t*5.3);
     arm.rotation.x=amount;arm.rotation.z=-strap*(stopping?.42:.19);
     const [,elbow,wrist]=arm.skeleton.bones;
     wrist.rotation.set(stopping?.66:1.09,0,0);
     elbow.quaternion.identity().slerp(wrist.quaternion,.5);
     head.rotation.x+=.047*Math.sin(t*5.4);
    }
    if(dance){body.rotation.z=.036*Math.sin(t*4.1);body.position.y+=.012*Math.sin(t*8.2)}
   }
 }
 return {root,pose,label:i?def.mate:def.lead,radius:man?.346:.35}
}
export function makePair(def){return [pedestrian(def,0),pedestrian(def,1)]}
