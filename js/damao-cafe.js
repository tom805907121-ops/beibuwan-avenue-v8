// Original, fictional walk-up counter on dry sand, not a registered business.
// Its collision footprint is behind the couple and clear of the public ramp.
import * as T from 'three';
import {studio} from './hero.js';
export function breakfast(walk,scene,p){
 const a=studio(),s=new T.Group(),c=0x174a46,ivory=0xfff7da,oak=0x985e35,gold=0xcda777,steel=0x606c70;
 const {box:B,rod:R,cyl:C,oval:O}=a;
 s.name='小满咖啡 · 西湾露天店';
 const x=p.x+1.67,z=p.z,y=walk.sample(x,z).y;
 s.position.set(x,y,z);s.rotation.y=Math.PI;scene.add(s);
 B(c,0,.477,0,.875,.928,2.48);B(oak,0,.967,0,1.024,.07,2.61);
 B(0xf0dec2,0,.098,0,.904,.064,2.52);
 for(let i=-12;i<=12;i++)B(i%2?0x3c796a:0x225d51,.445,.524,.098*i,.029,.729,.077);
 for(const end of [-1,1]){
  R(oak,[.269,.958,1.143*end],[.269,2.236,1.143*end],.04);
  R(gold,[.269,1.758,1.143*end],[.65,2.158,1.143*end],.024);
  B(ivory,0,.521,end*1.249,.891,.72,.044);
  B(c,0,.521,end*1.278,.799,.649,.017);
 }
 for(let i=0;i<13;i++){
  const k=i%2?0xf5e4b9:0x28705e,w=.226,v=(i-6)*w;
  B(k,0,2.283,v,1.711,.08,w+.001,0,0,-.073);
  B(k,.826,2.128,v,.028,.14,w);
  O(k,.826,2.065,v,.014,.082,w*.495);
 }
 // Lever machine, brass pipes, ceramic demitasses, jars and a chalk-board.
 B(steel,-.083,1.218,-.415,.548,.423,.722);B(0x273333,.17,1.177,-.415,.11,.221,.684);
 B(gold,.254,1.307,-.415,.081,.072,.739);
 for(let j=-1;j<=1;j++){
   const v=-.415+j*.219;C(ivory,.285,1.078,v,.054,.108,.041);
   C(0x593319,.285,1.131,v,.046,.005);R(gold,[.237,1.274,v],[.282,1.191,v],.014);
   O(0xb7f0b5,.204,1.383,v,.015,.014,.014);
 }
 for(let i=0;i<3;i++){
   const v=.346+i*.259;C(i===2?oak:ivory,-.019,1.144,v,.105,.28,.11);
   C(steel,-.019,1.289,v,.112,.026);B(c,.095,1.132,v,.014,.099,.121)
 }
 for(let i=0;i<5;i++)C(ivory,.285,1.073+i*.034,.82,.06,.102,.046);
 const board=document.createElement('canvas');board.width=896;board.height=232;
 const u=board.getContext('2d');
 u.fillStyle='#123f37';u.fillRect(0,0,896,232);u.lineWidth=4;u.strokeStyle='#d5b582';u.strokeRect(10,10,876,212);
 u.textAlign='center';u.fillStyle='#fff3d6';u.font='800 113px "PingFang SC",sans-serif';u.fillText('小 满 咖 啡',448,124);
 u.font='600 37px serif';u.fillText('X I A O M A N     /     W E S T   B A Y',448,187);
 const map=new T.CanvasTexture(board);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const sign=new T.Mesh(new T.PlaneGeometry(1.78,.461),new T.MeshBasicMaterial({map,toneMapped:false}));
 sign.position.set(.502,.51,0);sign.rotation.y=Math.PI/2;s.add(sign);
 const upper=sign.clone();upper.position.set(-.472,.53,0);upper.rotation.y=-Math.PI/2;s.add(upper);
 // Facing the sand as well as the street.
 const header=sign.clone();header.position.set(.288,1.876,0);header.scale.setScalar(.875);s.add(header);
 const back=header.clone();back.rotation.y=-Math.PI/2;back.position.x=.26;s.add(back);
 const shape=a.mesh();shape.castShadow=false;s.add(shape);
 const oc=document.createElement('canvas');oc.width=oc.height=48;
 const cc=oc.getContext('2d'),gr=cc.createRadialGradient(24,24,1,24,24,24);
 gr.addColorStop(0,'rgba(28,23,17,.69)');gr.addColorStop(.59,'rgba(28,23,17,.36)');gr.addColorStop(1,'rgba(28,23,17,0)');
 cc.fillStyle=gr;cc.fillRect(0,0,48,48);
 const occlusion=new T.Mesh(new T.PlaneGeometry(2.33,4.4),new T.MeshBasicMaterial({map:new T.CanvasTexture(oc),transparent:true,depthWrite:false}));
 occlusion.rotation.set(-Math.PI/2,-.011,.0064);occlusion.position.y=.027;s.add(occlusion);
 walk.line([x,z-.85],[x,z+.85],'furniture',.485);
 return s
}

