// Xiwan · the coast, sky, surf and both feet are the live game's, not a backdrop.
import * as T from 'three';
import {studio} from './hero.js';
import {summerHem} from './agui.js';
import {range,clamp} from './simulation.js';
import {overlaps} from './contact.js';
const lerp=T.MathUtils.lerp, PI=Math.PI;
const fade=(x,a,b)=>{const q=clamp((x-a)/(b-a),0,1);return q*q*(3-2*q)};
const at=id=>document.getElementById(id);

// Celadon stoneware, a brushed gold tide mark, porcelain rim and a rosetta.
function brew(){
 const mug=new T.Group(),b=studio(),pot=studio(),skin=0xd99972,glaze=0x177278,cream=0xfff2d5,brass=0xeac285;
 const {thread,oval}=pot;
 const shapeHand=(c,x,y,z,dx,dy,dz,yaw=0,tilt=0,roll=0)=>b.geo(new T.SphereGeometry(1,32,20).scale(dx,dy,dz).rotateY(yaw).rotateX(tilt).rotateZ(roll).translate(x,y,z),c);
 const curve=(r,...p)=>b.geo(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(a=>new T.Vector3(...a))),28,r,16),skin);

 const shape=[[.026,-.046],[.03,-.046],[.0305,-.043],[.034,-.041],[.04,-.034],[.0465,-.019],[.05,.002],[.051,.034],[.0507,.044],[.048,.044],[.047,.028],[.046,.012],[.041,-.015],[.03,-.03],[0,-.03]];
 pot.geo(new T.LatheGeometry(shape.map(([r,y])=>new T.Vector2(r,y)),58),glaze);
 const ring=(r,t,y,c)=>pot.geo(new T.TorusGeometry(r,t,8,64).rotateX(PI*.5).translate(0,y,0),c);
 ring(.0495,.002,.044,cream);ring(.0509,.00098,.037,brass);ring(.048,.0008,-.012,brass);
 thread(glaze,.0061,[.048,.027,0],[.069,.029,0],[.078,.017,0],[.073,-.007,0],[.056,-.022,0],[.043,-.021,0]);
 // Inlaid sun and two lines of waves follow the bowl surface.
 oval(brass,0,.013,.0508,.007,.007,.0009);
 for(let l=0;l<2;l++)thread(cream,.00094,...Array.from({length:15},(_,i)=>{
   const x=(i-7)*.0031;return [x,.006-l*.005+.0019*Math.sin(313*x+l),Math.sqrt(.0506**2-x*x)-l*.00045]
 }));
 const shell=pot.mesh();shell.material=shell.material.clone();shell.material.roughness=.31;shell.material.side=T.DoubleSide;shell.castShadow=false;mug.add(shell);
 // An articulated right hand holds the handle between thumb and bent fingers.
 // Tailor one continuous curved palm to the cuff instead of overlapping knuckles.
 const palm=studio();palm.loft(skin,[
   [-.022,.012,.024,-.008,.098],[-.011,.019,.032,-.004,.099],[.003,.024,.038,.001,.1],
   [.017,.029,.039,.004,.102],[.028,.031,.037,.007,.103],[.04,.031,.036,.01,.106],
   [.054,.03,.034,.017,.113],[.064,.029,.032,.022,.118],[.079,.031,.032,.032,.124],
   [.092,.031,.035,.041,.131],[.105,.032,.038,.051,.135],
   [.125,.034,.041,.068,.142],...Array.from({length:16},(_,i)=>{
    const z=.125+.015*(i+1);
    return [z,.034+.089*(z-.125),.041+.107*(z-.125),.068+.842*(z-.125),.142+.343*(z-.125)]
   })],32,.95);
 // A continuous bare forearm with a woven band; no hidden cuff or overlapping caps.
 palm.loft(0x163445,[[.102,.033,.04,.0485,.134],[.125,.035,.043,.068,.142]],32,.95);
 palm.loft(0xff7543,[[.106,.0338,.041,.052,.1354],[.111,.0344,.042,.0562,.1371]],32,.95);
 palm.loft(0x71dcca,[[.118,.035,.043,.062,.13955],[.12,.0352,.0432,.0638,.14025]],32,.95);
 b.geo(palm.mesh().geometry.rotateX(PI/2),skin);

 for(let i=0;i<4;i++){
   const y=.018-i*.017,x=.074+.002*i,r=.0097-.0005*i;
   curve(r,[.107,y+.004,.014],[.099,y+.002,.004],[x+.007,y,-.015],[x-.009,y+.002,-.011],[x-.011,y+.003,.002]);
   shapeHand(skin,x-.011,y+.003,.002,r,r,r);
 }
 curve(.012,[.102,.0,.019],[.094,.016,.016],[.081,.034,.01],[.065,.033,.005]);

 shapeHand(skin,.066,.033,.005,.013,.012,.012);
 shapeHand(0xf1bc96,.064,.0435,.008,.0085,.00185,.007,.18,-.2,.06);

 const body=b.mesh();body.name='阿桂 · 右手';body.castShadow=false;body.frustumCulled=false;body.visible=false;
 const pos=body.geometry.attributes.position;
 const raw=pos.array.slice(),fingers=[],forearm=[],anchor=new T.Vector3(),inverse=new T.Quaternion();
 for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),z=pos.getZ(i);
   if(z>.126)forearm.push(i);else if(x<.122)fingers.push(i)
 }
 function openHand(open){
   // Keep the first two rows at the wrist rigid; extend the lower arm smoothly
   // to an elbow beside the reclining body, in the lounger frame, not screen space.
   inverse.copy(body.quaternion).invert();
   anchor.set(.304,.408,.784).sub(body.position).applyQuaternion(inverse);
   for(const i of forearm){
     const x=raw[i*3],y=raw[i*3+1],z=raw[i*3+2],t=clamp((z-.125)/.24,0,1),w=t*t*(1.54-.54*t);
     pos.setXYZ(i,x+(anchor.x-.22432)*w,y+(anchor.y+.27008)*w,z+(anchor.z-.365)*w)
   }
   for(const i of fingers){
     const x=raw[i*3],y=raw[i*3+1],z=raw[i*3+2],w=(1-fade(x,.066,.114))*open;
     const thumb=fade(y,.024,.036);
     pos.setXYZ(i,x+.005*w,y+w*(.019*thumb+.132*y),z-w*(.032-.026*thumb))
   }
   pos.needsUpdate=true;
 }
 const crema=document.createElement('canvas');crema.width=crema.height=256;
 const c=crema.getContext('2d'),g=c.createRadialGradient(116,135,30,128,128,128);
 g.addColorStop(0,'#d89556');g.addColorStop(.74,'#ad5f28');g.addColorStop(.89,'#763a19');g.addColorStop(1,'#552309');
 c.fillStyle=g;c.fillRect(0,0,256,256);
 c.strokeStyle='#e8b779';c.lineWidth=3;c.beginPath();c.arc(128,128,116,0,2*PI);c.stroke();
 c.fillStyle='#fff2cf';c.translate(128,128);c.rotate(-.42);
 for(let i=0;i<7;i++)for(const s of [-1,1]){
   const y=-48+i*19,w=53+17*Math.sin(i*.53)-i*5;
   c.beginPath();c.moveTo(0,y-5);c.bezierCurveTo(s*w*.47,y-8,s*w*.89,y-9,s*w,y-43);
   c.bezierCurveTo(s*(w+11),y-10,s*w*.62,y+8,0,y+6);c.fill()
 }
 c.beginPath();c.moveTo(0,-88);c.quadraticCurveTo(8,10,0,95);c.quadraticCurveTo(-8,19,0,-88);c.fill();
 const tex=new T.CanvasTexture(crema);tex.colorSpace=T.SRGBColorSpace;
 const foam=new T.Mesh(new T.CircleGeometry(.0485,56),new T.MeshStandardMaterial({map:tex,roughness:.46}));
 foam.rotation.x=-PI/2;foam.position.y=.03;mug.add(foam);

 mug.name='西湾 · 青釉拿铁';return {mug,body,openHand};
}

// Frame axes: +X is the reclining person's right, +Z the pillow. Metres.
// The rail is 0.38 m away. The parasol centre is at x=0.927 m for the inside chair.
const sideX=.596, sideZ=-.084, radius=.193, topY=.467, offset=-.028;
const basePoint=new T.Vector3(sideX+offset,topY+.009+.046,sideZ+.015);
const handleAngle=-.673;
function teak(){
 const wood=studio(),dark=0x633a23,metal=0x1f504e,brass=0xe1b67e,edge=0x96522c,ivory=0xfae6bd;
 const ring=(r,y,s,col,x=0,z=0,n=68)=>wood.geo(new T.TorusGeometry(r,s,6,n).rotateX(Math.PI*.5).translate(x,y,z),col);
 const disk=(c,r,y,h,x=0,z=0,n=62)=>wood.cyl(c,x,y,z,r,h,r,0,0,n);
 // Lacquered hardwood board, dark caulk between individual teak slats.
 disk(metal,.185,topY-.036,.018);disk(dark,.191,topY-.019,.027);
 for(let j=-6;j<=6;j++){
   const z=j*.0272,h=Math.sqrt(.1848**2-(Math.abs(z)+.004)**2);
   const col=[0xb77b4b,0xc88a50,0xb67c47,0xce8d53,0xbb7441][(j+6)%5];
   wood.box(col,0,topY-.0045,z,h*2,.009,.0263);
   for(let n=0;n<3;n++){
    const dz=z+(n-1)*.006+.0023*Math.sin(j+n*.77);
    const x=h*(.76+.14*Math.cos(j*7+n*3));
    wood.line(n===1?0xdb9a5b:0x9b6039,.00032,[-x*.874,topY+.00019,dz],[.028,topY+.00019,dz+.0018],[x*.898,topY+.00019,dz-.00082]);
   }
 }
 ring(.184,topY-.007,.009,edge);ring(.191,topY-.023,.0016,brass);
 ring(.176,topY+.0005,.00144,brass);
 for(let i=0;i<3;i++){
   const a=(i+.135)*2*PI/3,c=Math.cos(a),s=Math.sin(a);
   wood.rod(metal,[c*.146,.006,s*.146],[c*.103,topY-.044,s*.103],.014,.017,14);
   wood.cyl(dark,c*.145,.008,s*.145,.020,.036,.024,0,0,14);
   wood.cyl(brass,c*.105,topY-.058,s*.105,.019,.026,.019,0,0,14);
   wood.rod(metal,[.009*c,.145,.009*s],[.131*c,.144,.131*s],.008,.008);
 }
 disk(metal,.030,.146,.014,0,0,20);
 ring(.124,.195,.007,metal,0,0,32);
 // Glazed saucer. The middle is flat and in physical contact with the mug.
 const profile=[[0,.001],[.052,.001],[.076,.008],[.083,.012],[.084,.014],[.080,.016],[.07,.014],[.046,.009],[.032,.009],[0,.009]];
 const onTray=geom=>geom.translate(offset,topY,.015);
 wood.geo(onTray(new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),58)),ivory);
 ring(.0797,topY+.016,.00112,metal,offset,.015,60);ring(.047,topY+.0096,.00085,edge,offset,.015,48);
 // A resting teaspoon catches the rim light, safely outside the handle arc.
 wood.rod(0xbba687,[.076,topY+.003,-.116],[.109,topY+.003,.028],.0048,.0034,12);
 wood.oval(0xd2c2a2,.11,topY+.004,.043,.013,.0028,.020,.2);
 const out=wood.mesh();out.name='西湾 · 三脚柚木边桌';out.castShadow=true;out.receiveShadow=true;
 return out
}
export function beachCoffee({walk,player,camera,scene,avatar,ui,sim,rides,street,resetKeys,canEnter,command,isFirst}){
 const rig=avatar.userData.courtRig, seats=walk.loungers||[];
 const enter=at('lieDown'),leave=at('standUp'),drink=at('sip'),veil=at('beachBlink');
 enter.onclick=leave.onclick=()=>command('g');drink.onclick=()=>command('e');
 const standing=camera.clone();
 const hips=rig.pelvis.getObjectByName('pelvis');
 // Preserve the fitted first-person hem. Do not render neck/collar into the lens.
 const seam=studio(),rows=[[.012,.158,.105],[.03,.168,.121],[.065,.179,.13],[.091,.167,.119],[.129,.182,.132],[.181,.177,.125],[.27,.177,.124],[.39,.191,.131],[.47,.19,.12]];
 const jacket=summerHem(seam,rows);jacket.castShadow=false;jacket.visible=false;rig.pelvis.add(jacket);
 let first=false;
 function standView(){
   jacket.visible=false;hips.rotation.x=0;rig.chest.visible=true;body.visible=false;
   camera.position.copy(standing.position);camera.quaternion.copy(standing.quaternion);
   if(camera.fov!==standing.fov){camera.fov=standing.fov;camera.updateProjectionMatrix()}
 }
 const rack=new Map(),template=teak(),{mug:cup,body,openHand}=brew();
 const shade=studio();shade.cyl(0x8d674c,0,.0002,0,.033,.0004,.033,0,0,32);
 const contact=shade.mesh();contact.castShadow=false;
 for(const a of seats){
   const root=new T.Group(),mug=cup.clone(),desk=template.clone(),pad=contact.clone();
   root.name='西湾 · 躺椅边桌';root.position.set(a.x,a.y,a.z);root.rotation.y=PI*.5;
   desk.position.set(sideX,0,sideZ);
   mug.position.copy(basePoint);mug.rotation.y=handleAngle;
   pad.position.set(basePoint.x,topY+.009,basePoint.z);pad.name='杯底接触影';
   root.add(desk,pad,mug);scene.add(root);rack.set(a,{root,mug,pad,foam:mug.children[1]});
   // Applies the existing low furnishing mask to walking, driving and the camera.
   walk.post(a.x+sideZ,a.z-sideX,radius,'lounger')
 }
 let chair=null,back=false,age=0,t=0,pan=0,pitch=0,panGoal=0,pitchGoal=0;
 let stage=-1,exiting=false,cups=0,settled=false,pending=false;
 const duration=1.37,grasp=.734,lip=1.98,contactAt=3.594,finish=4.414;
 const say=(node,txt)=>{if(node.textContent!==txt)node.textContent=txt};
 function controls(){
   drink.disabled=back||stage>=0||t<duration||exiting;
   const phrase=stage<0?(cups?'再喝一口 E':'端起咖啡 E'):stage<grasp?'伸手拿杯':stage<1.76?'端起咖啡':stage<2.44?'喝一口':stage<contactAt?'放回边桌':'松开杯柄';
   say(drink,phrase);say(leave,exiting?'放好后起身':'起身 G');
 }
 function near(){
   if(!canEnter()||player.mode!=='foot'||player.z< -385||player.z> -186)return;
   let best,score=Infinity;
   for(const a of seats){
     const dx=Math.max(0,Math.abs(a.x-player.x)-.86),dz=Math.max(0,Math.abs(a.z-player.z)-.29);
     const d=dx*dx+dz*dz;if(d>1.57**2||d>=score)continue;
     best=a;score=d;
   }
   if(!best||walk.sample(player.x,player.z).terrain!=='sand'||sim.nearRide()?.occupiedBy)return;
   // Don't split the old G action, or put the camera in a saved vehicle.
   const bounds={...best,width:.74,length:1.94,yaw:PI/2};
   if(rides.some(o=>range(best,o)<6&&overlaps(bounds,o,.04)))return;
   return best;
 }
 function hud(){enter.hidden=!!chair||!near()}
 // Reserve a legal standing capsule, not the seat or the camera, for checkpoint/restore.
 function reserve(a){
   const valid=p=>walk.sample(p.x,p.z).terrain==='sand'&&range(walk.move(p,p,.325),p)<.02&&
      ![...rides,...street.actors,...sim.others].some(o=>range(o,p)<6&&overlaps(o,p,.002));
   if(valid(player))return true;
   const candidates=[];
   for(const side of [-1,1])for(const k of [1,1.3,1.7]){
     candidates.push({x:a.x+side*(.58+k),z:a.z},{x:a.x,z:a.z+side*k})
   }
   const p=candidates.sort((x,y)=>range(x,player)-range(y,player)).find(valid);
   if(!p)return false;
   Object.assign(player,p,{y:walk.sample(p.x,p.z).y});return true;
 }
 function begin(){
   const a=near();if(!a)return false;
   if(!reserve(a)){ui.subtitle('椅边有点挤，换一侧试试');return true}
   standing.copy(camera);first=isFirst();chair=a;back=false;age=t=pan=pitch=panGoal=pitchGoal=0;
   rack.get(chair).root.add(body);body.visible=false;stage=-1;exiting=false;pending=false;settled=false;cups=0;
   player.speed=0;resetKeys();ui.save();
   document.body.classList.add('lounging');enter.hidden=true;
   at('coffeeDeck').hidden=false;veil.hidden=false;controls();
   return true;
 }
 function rise(){reserve(chair);resetKeys();back=true}
 function action(k){
   if(k==='escape'||k==='g'){
     if(back||exiting)return;
     if(stage>=0)exiting=true;else rise();
   }else if(k==='e'&&!back&&stage<0&&t>=duration&&!exiting){
     stage=0;pending=true;settled=false
   }
   controls();
 }
 function dock(){
   const {mug,pad,foam}=rack.get(chair);
   mug.position.copy(basePoint);mug.rotation.set(0,handleAngle,0);
   pad.visible=true;foam.rotation.set(-PI/2,0,0);body.visible=false
 }
 function end(){
   if(!chair)return;
   dock();body.removeFromParent();chair=null;standView();resetKeys();
   at('coffeeDeck').hidden=veil.hidden=true;
   document.body.classList.remove('lounging');ui.save();
 }
 function tick(dt,keys){
   age+=dt;t=clamp(t+dt*(back?-1.4:1),0,duration);
   if(back&&t<=0){end();return}
   if(stage>=0){
     stage+=dt*(exiting?1.47:1);
     if(pending&&stage>=lip){ui.cue('coffee');pending=false}
     if(!settled&&stage>=contactAt){ui.cue('cup-rest');settled=true}
     if(stage>=finish){dock();stage=-1;cups++;if(exiting)rise()}
   }
   panGoal=clamp(panGoal+dt*((keys.q?1:0)-(keys.r?1:0))*.93,-.89,.89);
   const k=1-Math.exp(-dt*8);
   pan+=k*(panGoal-pan);pitch+=k*(pitchGoal-pitch);controls()
 }
 function drag(dx,dy){
   panGoal=clamp(panGoal-dx*.0047,-.89,.89);
   pitchGoal=clamp(pitchGoal+dy*.0031,-.275,.285);
 }
 function view(){
   veil.style.opacity=fade(t,0,.19)*(1-fade(t,.235,.48));
   if(t<.21){standView();return first}
   const a=chair,sit=fade(t,.21,.93),rest=fade(t,.68,duration);
   const narrow=fade(camera.aspect,1.41,.43),u=stage;
   const aim=fade(u,0,.54)*(1-fade(u,3.79,finish));
   const seek=fade(u,.016,.675)*(1-fade(u,3.711,4.401));
   const lift=fade(u,grasp,1.915)*(1-fade(u,2.403,contactAt));
   const tip=fade(u,1.631,2.087)*(1-fade(u,2.321,2.784));
   const lean=seek*(1-lift);
   const breath=Math.sin(age*1.58)*.0036*rest;
   const fov=67+14*narrow;
   const ex=.037*lean,ey=1.559-.436*sit-.143*rest+breath-.025*lean,ez=lerp(.20,.31,sit)+.375*rest-.049*lean;
   camera.position.set(a.x+ez,a.y+ey,a.z-ex);
   const tilt=.348-.126*rest+.053*narrow+(pitch*rest)*(1-aim)+.149*lean+.033*tip;
   const arc=Math.sin(PI*lift);
   const cx=lerp(basePoint.x,.05-.036*narrow,lift)+arc*lerp(.056,.031,narrow);
   const cy=lerp(basePoint.y,ey-.135+.008*tip,lift)+.086*arc;
   const cz=lerp(basePoint.z,ez-.207+.019*tip-.024*narrow,lift)-.021*arc;
   // In portrait framing the mug and the thumb must fit through the whole arc.
   // Eye-line follows the cup in physical space rather than moving the prop.
   const focus=Math.atan2(cx-ex,ez-cz)-.076+.143*lift;
   const baseYaw=lerp(.137,.431,narrow)*(1-lift)+lean*.121;
   const yaw=PI*.5+rest*(pan*(1-aim)-lerp(baseYaw,focus,aim*fade(narrow,.18,.73)));
   camera.rotation.set(-tilt,yaw,0,'YXZ');
   if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
   if(u<0)return true;
   const {mug,pad,foam}=rack.get(a);
   const grasped=fade(u,.514,grasp)*(1-fade(u,contactAt,3.826));
   mug.position.set(cx,cy,cz);
   mug.rotation.set(.026*lift+.224*tip,lerp(handleAngle,-.169,lift),.018*arc,'YXZ');
   pad.visible=lift<.012;
   foam.rotation.set(-PI/2-mug.rotation.x*.925,0,-mug.rotation.z);
   const withdraw=1-seek,loose=1-grasped;
   body.visible=true;
   body.position.copy(mug.position);body.rotation.copy(mug.rotation);
   body.position.x+=.033*loose+.062*withdraw;
   body.position.y+=.034*loose-.215*withdraw+.073*Math.sin(PI*seek);
   body.position.z+=.04*loose+.743*withdraw;
   body.rotation.z-=.15*withdraw;
   openHand(loose);
   return true;
 }
 function pose(feet){
   if(t<.21)return;
   const sit=fade(t,.21,.93),rest=fade(t,.68,duration);
   avatar.visible=true;feet.visible=false;rig.chest.visible=false;
   avatar.position.set(chair.x+.222,chair.y,chair.z);avatar.rotation.set(0,PI*.5,0);
   jacket.visible=true;jacket.rotation.x=.905*rest;hips.rotation.x=.76*rest;
   rig.pelvis.position.set(0,.944-.51*sit,0);rig.pelvis.rotation.set(0,0,0);
   for(const {side,thigh,calf,leg,foot} of rig.limbs){
     thigh.rotation.set(sit*(1.51+.19*rest+(side>0?.04:0)),-side*.061,0);
     calf.rotation.x=sit*(-1.22+.939*rest);leg.bend();
     foot.rotation.set(sit*(-.24+.013*Math.sin(age*1.24+side)),-side*.109,side*.168*rest);
   }
 }
 return {get active(){return !!chair},begin,action,hud,view,pose,tick,drag,end};
}
