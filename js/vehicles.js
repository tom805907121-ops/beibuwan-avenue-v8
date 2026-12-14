import * as T from 'three';
import {builder} from './street-mesh.js';
function spec(label,width,length,height,seat){return {label,width,length,height,seat,exit:[-width/2-.48,0,seat[2]]}}
export const RIDE_SPECS={
 sedan:spec('海湾轿跑',1.92,4.46,1.39,[-.39,.57,.02]),
 reefBuggy:spec('浪花沙滩车',1.72,3.22,1.56,[-.38,.61,.12]),
 bayShuttle:spec('西湾观光车',1.52,3.65,1.94,[-.36,.69,-.67]),
 harborMini:spec('港口小货车',1.59,3.25,1.69,[-.34,.64,-.39])
};
const tire=0x1b2026,dark=0x283039,glass=0x304654,edge=0xc9d1ce,light=0xfff2c6,red=0xff4132,gold=0xffb33e,cream=0xffecd0;
const prefab=new Map();
export function createRide(type='sedan'){
 if(!RIDE_SPECS[type])type='sedan';
 if(prefab.has(type))return prefab.get(type).clone();
 const b=builder(),{rod,box,cyl,hull}=b,{length:L,width:W,seat}=RIDE_SPECS[type],z=L/2,w=W/2;
 const dune=type==='reefBuggy',bus=type==='bayShuttle',van=type==='harborMini',coupe=type==='sedan';
 const paint=dune?0xf77c32:bus?0x32bba9:van?0x5489bb:0xb1303c;
 const radius=dune?.373:bus?.264:van?.285:.331,axle=dune?1.11:bus?1.22:van?1.02:1.408;
 const wheels=[];
 const track=w-(dune?.197:coupe?.123:.150);
 box(dark,0,.375,0,W-.43,.167,L-.27);
 for(const side of [-1,1]){
  for(const a of [-1,1]){
   const wheel=builder(),{cyl,box}=wheel;
   const p=side*track,t=a*axle,th=dune?.31:.215;
   cyl(tire,p,radius,t,radius,th,radius,0,Math.PI/2,20);
   const out=p+side*(th/2+.003);
   cyl(dune?paint:edge,out,radius,t,radius*.604,.018,radius*.604,0,Math.PI/2,16);
   cyl(dark,out+side*.011,radius,t,radius*.49,.018,radius*.49,0,Math.PI/2,16);
   for(let k=0;k<5;k++)box(edge,out+side*.024,radius,t,.016,.028,radius*.96,k*Math.PI/5);
   cyl(tire,out+side*.029,radius,t,.053,.02,.053,0,Math.PI/2,10);
   if(dune)for(let k=0;k<14;k++){
    const phi=k*2*Math.PI/14;box(tire,p,radius+.371*Math.cos(phi),t+.371*Math.sin(phi),.282,.032,.087,phi)
   }
   const shape=wheel.mesh();shape.geometry.translate(-p,-radius,-t);shape.position.set(p,radius,t);
   shape.name='wheel';shape.userData={radius,steer:t<0};wheels.push(shape);
  }
 }
 function chair(x,y,z,col){
  box(col,x,y-.054,z,.52,.104,.47);
  box(col,x,y+.198,z+.212,.52,.493,.116,.105);
  box(col,x,y+.5,z+.245,.32,.161,.115,.105);
 }
 if(coupe){
  hull(paint,[[-2.19,.32,.663,.86,.876],[-1.65,.27,.782,.914,.876],[-.97,.26,.849,.914,.871],[.95,.26,.867,.915,.863],[2.13,.325,.801,.877,.86],[2.196,.39,.783,.81,.83]]);
  hull(glass,[[-1.031,.829,.859,.849,.842],[-.372,.836,1.32,.85,.672],[.697,.842,1.316,.839,.666],[1.515,.838,.869,.807,.799]]);
  hull(paint,[[-.389,1.301,1.32,.676,.667],[-.12,1.31,1.383,.683,.639],[.61,1.309,1.379,.677,.641],[.808,1.258,1.282,.694,.68]]);
  for(const s of [-1,1]){
   rod(paint,[s*.84,.838,.281],[s*.673,1.322,.281],.047);
   rod(paint,[s*.84,.84,-1.04],[s*.664,1.315,-.38],.024);
   rod(paint,[s*.817,.836,1.515],[s*.677,1.303,.697],.063);
   box(dark,s*.878,.917,-.583,.154,.073,.202);
   box(edge,s*.888,.802,.185,.031,.028,.207);
   box(dark,s*.895,.32,0,.054,.056,2.11)
  }
  box(dark,0,.518,-2.195,1.451,.217,.04);box(dark,0,.583,2.194,1.637,.17,.035);
  for(const side of [-1,1]){
    for(let i=0;i<4;i++)box(0xffb686,side*(.539+i*.046),.602,2.235,.032,.043,.008);
    box(dark,side*.67,.348,2.169,.279,.077,.069);
    box(edge,side*.67,.341,2.21,.215,.044,.013);
    box(dark,side*.67,.341,2.22,.181,.031,.011);
    box(tire,side*.901,.581,.296,.016,.449,.014);
    box(edge,side*.899,.764,-.403,.029,.03,.172);
    rod(edge,[side*.859,.854,-.984],[side*.839,.867,1.46],.012);
  }
  for(let i=0;i<9;i++)box(0x576669,0,.907+i*.042,1.455-i*.076,1.42-i*.019,.005,.006);
  box(0xbe2736,0,1.285,.78,.386,.029,.039);
  box(dark,0,.433,2.211,1.048,.035,.03);
  // A split rear diffuser, swept deck and curved shoulder rather than a
  // featureless vertical box. Leave the tyre edges visible below the fender.
  for(const side of [-1,1]){
    rod(0x771c24,[side*.884,.353,-1.89],[side*.892,.389,1.94],.032);
    rod(0xd65458,[side*.865,.79,1.285],[side*.829,.751,2.067],.015);
    box(0x262c33,side*.698,.281,2.167,.28,.076,.071);
    box(0x8d2029,side*.58,.866,1.996,.092,.065,.118);
    for(let i=0;i<3;i++)box(dark,side*(.106+i*.107),.316,2.171,.018,.095,.122);
    for(let i=0;i<4;i++){
      box(0x6b0808,side*(.503+i*.059),.599,2.234,.015,.079,.008);
      box(0xff5135,side*(.502+i*.059),.657,2.232,.049,.01,.011);
    }
    rod(edge,[side*.205,.535,2.22],[side*.238,.564,2.218],.009);
  }
  box(dark,0,.908,2.046,1.635,.041,.165,-.084);
  box(0xb52c38,0,.925,2.053,1.627,.021,.158,-.084);
  box(paint,0,.841,2.08,1.702,.053,.182);
 }else if(dune){
  hull(paint,[[-1.586,.392,.568,.52,.571],[-.774,.324,.748,.57,.638],[-.412,.289,.589,.57,.645],[.51,.289,.59,.588,.623],[.813,.351,.829,.574,.556],[1.54,.427,.704,.493,.561]]);
  for(const s of [-1,1]){
   chair(s*.346,.61,.106,dark);
   const rail=[[s*.574,.514,-.704],[s*.54,1.473,-.322],[s*.557,1.488,.548],[s*.579,.671,1.313]];
   for(let i=1;i<rail.length;i++)rod(tire,rail[i-1],rail[i],.046);
   rod(tire,rail[2],[s*.581,.446,.566],.046);
   rod(paint,[s*.629,.711,-.609],[s*.629,.565,.55],.041);
   for(const a of [-1,1]){
    rod(0x899297,[s*.34,.38,a*1.114],[s*.67,.374,a*1.114],.06);
    box(paint,s*.684,.818,a*1.111,.293,.044,.586);
   }
  }
  box(dark,0,1.511,.109,1.127,.05,.896);
  for(const s of [-1,1])rod(tire,[s*.54,1.428,.522],[-s*.54,.64,.552],.034);
  box(tire,0,.55,1.549,1.18,.139,.111);
  box(tire,0,.47,-1.554,1.118,.119,.107);
  for(let i=0;i<6;i++)box(dark,0,.748-i*.013,1.01+i*.066,.678,.025,.034)
 }else if(bus){
  box(paint,0,.407,0,1.387,.23,3.58);
  box(cream,0,.506,.058,1.409,.091,3.241);
  for(const r of [-.67,.258,1.176]){
   box(dark,0,.56,r,1.201,.16,.34);
   box(cream,0,.643,r,1.301,.11,.47);
   box(cream,0,.876,r+.207,1.295,.416,.09,.088);
   for(const s of [-1,1])rod(dark,[s*.592,.58,r+.26],[s*.592,1.079,r+.276],.023);
  }
  for(const s of [-1,1]){
   for(const t of [-1.516,-.288,.619,1.532])rod(dark,[s*.672,.476,t],[s*.672,1.841,t< -1?t+.276:t],.027);
   box(edge,s*.69,.286,.05,.135,.062,1.791)
  }
  box(paint,0,1.871,0,1.511,.124,3.478);box(cream,0,1.818,0,1.515,.043,3.492);
  box(paint,0,.664,-1.532,1.394,.436,.493);box(dark,0,.875,-1.394,1.314,.091,.293);
  box(paint,0,.612,1.672,1.371,.302,.258);
 }else{
  hull(paint,[[-1.598,.34,.847,.692,.684],[-1.198,.288,.844,.724,.715],[-.032,.297,.851,.713,.72]]);
  hull(glass,[[-1.279,.821,.861,.687,.686],[-.897,.841,1.612,.701,.648],[-.076,.84,1.622,.704,.658]]);
  box(cream,0,1.644,-.512,1.411,.087,.902);
  box(paint,0,1.205,-.059,1.385,.856,.064);box(glass,0,1.312,-.019,1.064,.398,.026);
  box(0x383c40,0,.524,.803,1.424,.141,1.533);
  for(const s of [-1,1]){
   rod(cream,[s*.689,.837,-1.259],[s*.666,1.631,-.909],.039);
   box(paint,s*.708,.731,.789,.062,.339,1.555);
   box(dark,s*.732,1.015,-1.053,.099,.172,.083);
   for(const t of [.114,.777,1.452])box(edge,s*.742,.74,t,.021,.329,.061)
  }
  box(paint,0,.704,1.548,1.454,.362,.072);
  for(const t of [.404,1.035])for(const s of [-1,1]){
   box(s<0?gold:0x588584,s*.334,.756,t,.56,.325,.513);
   for(let j=0;j<4;j++)box(dark,s*.334,.759, t-.259+j*.171,.388,.076,.017)
  }
 }
 if(dune||bus){
  const [x,y,t]=seat;
  rod(tire,[x,y+.102,t-.503],[x,y+.343,t-.412],.025);
  const center=[x,y+.34,t-.412],radius=.142;
  // Hollow steering wheel with hand grips, instead of a solid polygon cap.
  const rim=new T.TorusGeometry(radius,.017,9,40).rotateX(-.442).translate(...center);
  b.geo(rim,dark);
  for(const side of [-1,1]){
    rod(edge,center,[x+side*.136,y+.357,t-.419],.012);
    rod(dark,[x+side*.044,y+.342,t-.397],[x+side*.13,y+.357,t-.404],.015)
  }
  rod(edge,center,[x,y+.212,t-.35],.012);
  cyl(0x373c41,x,y+.34,t-.413,.053,.045,.053,1.128,0,20);

 }
 if(coupe||van){
  const nose=van?-1.605:-2.216;
  box(tire,0,.53,nose,.658,.155,.017);
  for(let i=-1;i<=1;i++)box(edge,0,.53+i*.039,nose-.011,.595,.009,.009);
  for(const k of [-1,1])box(dark,k*.599,.421,nose,.263,.047,.016)
 }
 if(bus){
  box(cream,0,.532,-1.782,1.302,.049,.014);
  for(let i=-2;i<=2;i++)box(dark,.05*i,.647,-1.782,.02,.103,.015)
 }
 const yl=dune?.613:bus?.68:van?.668:.59;
 for(const s of [-1,1]){
  box(light,s*w*.643,yl,-z+.04,dune?.191:.351,.094,.078);
  box(red,s*w*.635,yl,z-.041,dune?.167:.273,.092,.081);
 }
 box(edge,0,yl-.084,z-.035,.284,.081,.064);
 const root=new T.Group();root.name=type;const body=b.mesh();
 body.material=body.material.clone();body.material.roughness=.27;body.material.metalness=.2;
 // Sky / horizon sheen, stronger on the carriage glazing at grazing angles.
 body.material.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',[
    'float facing=clamp(dot(normal,normalize(vViewPosition)),0.,1.);',
    'vec3 skyRay=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);',
    'float isGlass=1.-smoothstep(.005,.048,distance(vColor.rgb,vec3(.0296,.0612,.0931)));',
    'float fres=.017+.18*pow(1.-facing,2.);',
    'float band=smoothstep(-.07,.13,skyRay.y);',
    'vec3 gloss=mix(vec3(.023,.028,.03),mix(vec3(.96,.58,.31),vec3(.19,.39,.61),smoothstep(.18,.93,skyRay.y)),band);',
    'outgoingLight+=gloss*(fres+isGlass*.27)*min(1.,.28+length(outgoingLight)*2.);',
    '#include <opaque_fragment>'
   ].join('\n'));
 };
 root.add(body,...wheels);prefab.set(type,root);return root.clone();
}
