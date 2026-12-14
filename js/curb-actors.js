// Original stage props, metres, -Z forward. One collision body covers a complete
// wheelchair group; an occupied microcar is a scene character, never a ride.
import * as T from 'three';
import {builder} from './street-mesh.js';
import {createWalker} from './walkers.js';
const ink=0x202832,steel=0xadbbc1,sun=0xf2bf65,linen=0xfff0cd,teal=0x276558,plum=0xa04b52;
const tor=(b,c,x,y,z,r,t,rx=0,ry=0,n=28)=>b.geo(new T.TorusGeometry(r,t,6,n).rotateX(rx).rotateY(ry).translate(x,y,z),c);
const map=(v,a,b)=>Math.max(a,Math.min(b,v));
function actor(id,tone){
 const [kind,n]=[['market',3],['fan',5],['resident',8],['fan',5],['sunhat',4]][id];
 const p=createWalker(kind,n),b=p.children[0],head=p.getObjectByName('portrait'),body=b.children[0];
 if(id===1||id===3){
   const cap=builder(),c=id===1?0x936338:0x26566b;
   cap.oval(c,0,.181,.002,.112,.049,.113);cap.oval(c,0,.168,-.087,.095,.009,.082);
   cap.oval(linen,0,.23,.006,.011,.006,.011);cap.box(linen,0,.197,-.107,.036,.011,.005);
   head.add(cap.mesh());
   p.scale.multiplyScalar(id===3?.953:.972)
 }
 if(id===0||id===4){
   const bead=builder();
   for(const s of [-1,1]){
    bead.oval(0xf7cd8a,s*.101,.071,-.009,.0048,.011,.005);
    bead.oval(0xe1eab9,s*.101,.056,-.012,.006,.009,.006);
   }
   const c=id===4?0x347767:0x8e3143;
   for(const k of [-1,1]){
    bead.rod(c,[0,.142,-.098],[k*.085,.13,-.071],.0023);
    tor(bead,c,k*.038,.108,-.088,.028,.0022,0,k*-.36,18)
   }
   head.add(bead.mesh())
 }
 if(tone){
   const fabric=body.material.clone();fabric.color.setHex(tone);body.material=fabric;
   for(const i of [2,4])b.children[i].material=fabric;
 }
 // Prevent a generic hand prop from being attached to the push handles.
 for(const i of [2,4]){
   const end=b.children[i].skeleton.bones[2];
   for(const o of [...end.children])if(o.isMesh)end.remove(o);
 }
 return p
}
function walkPose(w,moving,d,t,seat,speech,level,look=0){
 w.userData.pose(d,moving,seat,t);
 const a=w.children[0],h=a.children[0].children[0];
 h.rotation.y+=look;
 if(speech>0)w.userData.speak(1,speech,level);
 return a
}
function fold(arm,top,elbow,out=0){
 arm.rotation.x=top;arm.rotation.z=out;
 const [base,mid,end]=arm.skeleton.bones;
 end.rotation.set(elbow,0,0);mid.quaternion.identity().slerp(end.quaternion,.5)
}
function walkers(){
 const lady=actor(0),uncle=actor(1,0xe4d7be);
 const scarf=builder(),rose=0xc33551;
 for(const s of [-1,1])scarf.rod(rose,[s*.084,.475,-.031],[s*.015,.376,-.137],.019,.026);
 scarf.oval(sun,.016,.374,-.146,.019,.018,.008);scarf.rod(rose,[0,.361,-.145],[.064,.275,-.133],.021,.016);
 lady.children[0].children[0].add(scarf.mesh());
 const bag=builder();
 for(let i=0;i<7;i++)bag.cyl(i%2?0xbb773b:0xd39153,0,-.078+i*.025,0,.131+i*.007,.026,.123+i*.007,0,0,20);
 for(let j=-2;j<=2;j++){
   const x=j*.05;bag.oval(j%2?0xe28742:0xb1b934,x,.089,.041,.044,.039,.04);
   bag.rod(0x3d7f49,[x,.05,0],[x*1.4,.162+.024*Math.cos(j),-.018],.012,.007)
 }
 for(const k of [-1,1])bag.rod(0x774a29,[0,.101,k*.148],[0,.236,0],.009);
 const basket=bag.mesh();basket.position.set(-.322,.081,0);lady.children[0].add(basket);
 const animate=(w,t,d,m,talk,level,look)=>{
   const b=walkPose(w,m,d,t,false,talk,level,look);
   if(w===lady){
     fold(b.children[2],.014,.22,-.156);basket.rotation.x=.087*Math.cos(t*4);
     if(talk)fold(b.children[4],.35+.15*Math.sin(6*t),1.42,.24);
   }else if(talk)fold(b.children[2],1.25,.24,-.26);
 };
 return [{root:lady,pose:(...v)=>animate(lady,...v),label:'盛姨',radius:.39},
         {root:uncle,pose:(...v)=>animate(uncle,...v),label:'佟大爷',radius:.342}]
}
function wheel(r,x,y,z,chair=false){
 const b=builder();tor(b,ink,0,0,0,r*(chair?.935:.806),r*(chair?.064:.19),0,Math.PI/2);
 tor(b,steel,0,0,0,r*(chair?.84:.586),.012,0,Math.PI/2);
 if(chair)tor(b,0xd6dbd2,.041*Math.sign(x),0,0,r*.786,.009,0,Math.PI/2);
 else b.cyl(0x465262,0,0,0,r*.596,.119,r*.596,0,Math.PI/2,22);
 b.cyl(steel,0,0,0,.037,chair?.079:.157,.037,0,Math.PI/2,16);
 for(let i=0;i<(chair?14:6);i++){
   const a=i*2*Math.PI/(chair?14:6),dx=chair?0:.073*Math.sign(x);
   const len=r*(chair?.849:.592);
   b.rod(chair?steel:linen,[dx,0,0],[dx,Math.cos(a)*len,Math.sin(a)*len],chair?.003:.011);
 }
 const m=b.mesh();m.position.set(x,y,z);m.userData.r=r;return m
}
function chair(){
 const root=new T.Group(),b=builder(),wheels=[];
 const rider=actor(3,0xa3cbe1),escort=actor(2,0xffdae1);
 // Black rubber handrims, casters and a woven back. Both people move with
 // the same transform; the passenger speaks and chooses the ramp.
 for(const s of [-1,1]){
   const x=s*.242;
   b.rod(steel,[x,.148,-.54],[x,.924,.07],.018);
   b.rod(steel,[x,.25,.068],[x,.487,-.547],.018);
   b.rod(steel,[x,.474,-.529],[x,.475,.06],.019);
   b.rod(steel,[x,.24,.05],[x,.974,.104],.018);
   b.rod(ink,[x,.951,.074],[x,.957,.335],.021);
   b.rod(steel,[x,.31,-.397],[x,.696,-.405],.013);
   b.box(ink,x,.69,-.207,.065,.036,.401);
   b.rod(steel,[x,.468,-.523],[s*.17,.109,-.644],.015);
   b.box(ink,s*.125,.106,-.676,.217,.026,.202);
   wheels.push(wheel(.304,s*.299,.304,.004,true),wheel(.099,s*.235,.099,-.535,true));
 }
 b.box(0x2b4851,0,.476,-.217,.48,.076,.517);
 b.box(0x2b4851,0,.655,.068,.466,.38,.045,-.06);
 b.box(0x57767c,0,.758,.099,.415,.015,.027);
 b.box(sun,0,.634,.108,.215,.034,.01);
 b.rod(steel,[-.198,.27,.058],[.21,.265,-.517],.015);
 b.rod(steel,[.198,.27,.058],[-.21,.265,-.517],.015);
 rider.position.set(0,.546,-.084);escort.position.set(0,0,.68);
 root.add(b.mesh(),...wheels,rider,escort);
 function pose(t,d,m,speech,level,look,who,phase){
   wheels.forEach(w=>w.rotation.x=-d/w.userData.r);
   const a=walkPose(rider,false,0,t,true,who==='曹叔'?speech:0,level,look);
   const h=walkPose(escort,m,d,t+.53,false,who==='孙姨'?speech:0,level,look);
   h.children[0].rotation.x-=.093;
   for(const s of [-1,1]){
    const i=s===-1?2:4;
    const y=(.956-h.position.y*escort.scale.y)/escort.scale.y;
    const elbowY=h.children[i].position.y-y,reach=.461,half=Math.acos(map(Math.hypot(elbowY,reach)/.568,-1,1));
    fold(h.children[i],Math.atan2(reach,elbowY)-half,half*2,s*.116);
    fold(a.children[i],s===-1&&who==='曹叔'&&speech?.844:.185,1.133,s*.127);
   }
 }
 return [{root,pose,label:'孙姨和曹叔',width:.91,length:2.04,height:1.73}]
}
function little(){
 const root=new T.Group(),b=builder(),wheels=[],lamps=builder(),red=0xb94e3f,body=0xe87850;
 const driver=actor(4,0xe8efff);driver.position.set(-.069,.646,.213);
 b.hull(red,[[-1.092,.224,.49,.329,.392],[-1.03,.165,.59,.501,.505],[-.786,.141,.655,.578,.558],[.811,.144,.677,.575,.567],[1.018,.216,.652,.506,.504]]);
 b.hull(body,[[-1.067,.441,.566,.461,.417],[-.905,.51,.685,.541,.473],[-.595,.608,.735,.579,.543],[.789,.61,.739,.565,.55],[1.014,.578,.696,.528,.515]]);
 b.box(ink,0,.274,-1.068,.884,.083,.083);
 b.box(0x25373d,0,.39,-1.087,.431,.119,.021);
 for(let j=0;j<4;j++)b.box(0x607778,0,.349+j*.028,-1.099,.384,.009,.012);
 b.box(0x295b59,0,.222,-1.108,.262,.107,.013);
 b.box(0xead7a5,0,.224,-1.119,.192,.018,.006);
 b.box(0x444e53,0,.231,1.028,.936,.088,.067);
 b.box(0x9e3e2e,0,.565,1.014,.959,.075,.018);
 for(const s of [-1,1]){
   b.rod(ink,[s*.41,.664,-.643],[s*.434,1.536,-.269],.034);
   b.rod(linen,[s*.457,.625,.884],[s*.444,1.541,.758],.058);
   b.rod(ink,[s*.473,.687,.445],[s*.469,1.536,.473],.035);
   b.rod(ink,[s*.536,.7,-.565],[s*.538,.701,.801],.022);
   b.rod(ink,[s*.457,.726,-.535],[s*.642,.918,-.472],.015);
   b.oval(ink,s*.65,.939,-.47,.078,.051,.048);
   b.oval(steel,s*.65,.941,-.448,.064,.041,.031);
   b.box(linen,s*.576,.516,.103,.02,.069,.798);
   b.box(ink,s*.577,.585,.319,.029,.03,.146);
   b.oval(ink,s*.353,.47,-1.041,.108,.102,.042);
   b.oval(linen,s*.353,.47,-1.074,.082,.075,.034);
   b.box(0xe6422a,s*.402,.513,1.032,.091,.211,.049);
   b.box(0x81472d,s*.477,.367,-1.058,.081,.039,.037);
   lamps.box(0xffad30,s*.477,.367,-1.079,.079,.032,.023);
   lamps.box(0xffb32e,s*.399,.624,1.066,.086,.061,.032);
   lamps.box(0xffac27,s*.591,.525,-.435,.029,.04,.075);
   for(const z of [-.684,.642]){
     wheels.push(wheel(.232,s*.556,.232,z));
     for(let j=0;j<12;j++){
       const k=j*Math.PI/12-.12,kk=k+Math.PI/12;
       b.rod(ink,[s*.598,.22+.258*Math.sin(k),z+.256*Math.cos(k)],[s*.598,.22+.258*Math.sin(kk),z+.256*Math.cos(kk)],.022);
     }
   }
 }
 b.box(linen,0,1.535,.215,1.023,.079,1.302);
 b.oval(0xf9e7b6,0,1.566,.203,.543,.063,.735);
 b.box(ink,0,1.487,.247,.908,.026,1.16);
 b.box(0x3e5b5a,0,.579,.202,.784,.152,.497);
 b.box(0x3e5b5a,0,.816,.477,.824,.48,.096);
 b.rod(ink,[-.069,.661,-.398],[-.069,.885,-.195],.021);
 tor(b,ink,-.069,.892,-.153,.147,.016,-.43);
 b.box(ink,0,.778,-.536,.899,.092,.155);
 // A woven fish charm and striped fabric sun visor mark this particular car.
 b.rod(sun,[.187,1.516,-.332],[.187,1.293,-.341],.004);
 b.oval(0xc24736,.187,1.27,-.341,.033,.047,.015);
 for(let i=0;i<11;i++)b.box(i%2?red:linen,(i-5)*.093,1.472,-.435,.094,.061,.034);
 const glass=new T.Mesh(new T.PlaneGeometry(.84,.838),new T.MeshBasicMaterial({color:0xb4dbde,transparent:true,opacity:.15,side:T.DoubleSide,depthWrite:false}));
 glass.position.set(0,1.112,-.442);glass.rotation.x=.404;
 const flash=lamps.mesh();flash.material=new T.MeshBasicMaterial({color:0xffc24b,toneMapped:false});
 root.add(b.mesh(),flash,...wheels,driver,glass);
 return [{root,label:'高姨的代步车',width:1.48,length:2.31,height:1.67,
   pose(t,d,m,speech,level,look,who,phase){
    flash.visible=phase!=='idle'&&(t%1.06)<.525;
    wheels.forEach(w=>w.rotation.x=-d/w.userData.r);
    const a=walkPose(driver,false,0,t,true,speech,level,map(look,-.69,.69));
    for(const k of [2,4])fold(a.children[k],.416,.98,k===2?-.08:.16);
    if(speech>0)fold(a.children[4],.524,1.715,.26)
   }}]
}
export const curbActors=kind=>kind==='feet'?walkers():kind==='roll'?chair():little();
