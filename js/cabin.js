import * as T from 'three';
import {builder} from './street-mesh.js';

// An interior-only mesh for the two enclosed vehicles. The exterior LOD has
// solid reflective windows, so it must never be rendered from inside the cab.
export function cabin(v){
 const van=v.type==='harborMini'||v.type==='suv', [driver,seat,z]=v.seat, w=v.width*.453;
 const dark=0x1f2931, graphite=0x34434a, alloy=0x9babad, cocoa=0x553933, trim=van?0x568ec2:0xb13945;
 const b=builder(),{box,rod,hull}=b;
 const roof=van?1.63:1.386,dash=van?.90:.82,base=van?-1.25:-1.03;
 hull(trim,[[van?-1.59:-2.18,.4,van?.78:.69,w*.88,w*.90],[base,.38,dash-.04,w,w]]);
 box(dark,0,dash-.091,base+.19,w*2,.18,.54);
 box(graphite,0,dash-.164,base+.49,w*2,.28,.19,.14);
 box(alloy,0,dash-.113,base+.598,w*1.97,.015,.018);
 box(dark,0,roof+.023,z+.32,w*1.77,.067,van?1.22:1.36);
 box(dark,0,seat-.328,z,w*2,.51,v.length*.55);
 for(const side of [-1,1]){
   rod(graphite,[w*side,dash,base],[w*.86*side,roof,z-.38],.053,.047,10);
   rod(dark,[w*side,dash,base+.004],[w*.87*side,roof,z-.36],.029,.027,10);
   box(dark,w*side,dash-.18,z,.105,.43,2.12);
   box(alloy,w*side,dash+.039,z,.115,.015,2.0);
   box(dark,side*w*.88,roof-.05,z+.39,.072,.14,1.51);
   box(graphite,side*w*.965,1.01,z+.41,.085,.85,.135);
   box(cocoa,side*.33,seat+.175,z+.21,.48,.632,.112,.088);
   box(cocoa,side*.33,seat+.532,z+.23,.24,.139,.094);
   box(dark,side*w*.74,dash-.086,base+.603,.155,.077,.023);
   for(let n=-1;n<2;n++)box(alloy,side*w*.74,dash-.086+.02*n,base+.622,.149,.006,.009);
 }
 const hub=[driver,dash-.065,z-.399],plain=new T.MeshStandardMaterial({color:0x222a30,roughness:.62});
 const rim=new T.Group();rim.position.set(...hub);rim.rotation.x=-.36;
 rim.add(new T.Mesh(new T.TorusGeometry(.16,.017,10,48),plain));
 const hubBuilder=builder();
 for(const d of [-1,1]){
   hubBuilder.rod(alloy,[0,0,0],[d*.149,.026,0],.021);
   hubBuilder.rod(dark,[d*.054,0,.012],[d*.142,.024,.01],.017);
 }
 hubBuilder.rod(alloy,[0,-.142,0],[0,0,0],.018);
 hubBuilder.oval(graphite,0,-.015,.018,.078,.062,.028);
 rim.add(hubBuilder.mesh());
 rod(dark,[driver,dash-.177,base+.254],hub,.039,.049);
 const dashX=driver,dashZ=z-.668;
 box(dark,dashX,dash+.084,dashZ,.363,.144,.075,-.14);
 const screen=document.createElement('canvas');screen.width=640;screen.height=208;
 const panel=new T.CanvasTexture(screen);panel.colorSpace=T.SRGBColorSpace;panel.anisotropy=4;
 const dial=new T.Mesh(new T.PlaneGeometry(.33,.107),new T.MeshBasicMaterial({map:panel,toneMapped:false}));
 dial.position.set(dashX,dash+.087,dashZ+.044);dial.rotation.x=-.14;
 const c=screen.getContext('2d');let lastSpeed=null;
 const root=new T.Group();root.add(b.mesh(),dial,rim);
 root.userData.tick=(speed,steer)=>{
   rim.rotation.z=steer*.89;
   const reading=Math.round(speed*3.6);
   if(reading===lastSpeed)return;lastSpeed=reading;
   c.fillStyle='#07151e';c.fillRect(0,0,640,208);
   c.textAlign='center';c.fillStyle='#c1efe8';c.font='bold 120px system-ui';c.fillText(Math.abs(reading),318,134);
   c.fillStyle='#ffc94e';c.font='bold 30px system-ui';c.fillText(reading<0?'R':'D',68,105);
   c.font='24px sans-serif';c.fillStyle='#9ac0cb';c.fillText('KM/H',319,173);c.fillText('XI WAN',548,105);
   for(let i=0;i<32;i++){
     c.fillStyle=i<Math.abs(reading)*.43?'#73efd4':'#254452';
     c.fillRect(17+i*19,14,14,14);
   }
   panel.needsUpdate=true;
 };
 root.visible=false;return root;
}
