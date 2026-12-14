import * as T from 'three';
import {builder} from './street-mesh.js';
const steel=0x232d36,alloy=0xb9c4c9,rubber=0x17212a;
const halves=new Map();
export function detailCar(c){
 const s=c.suv,w=c.width*.5,z=c.length*.5,h=s?.96:.761,y=s?.65:.511;
 const group=new T.Group(),key=s?'utility':'sedan';
 if(!halves.has(key)){
    const b=builder(),{box,rod,cyl}=b;
    // Vented rear valance and split lenses cast a shadow under the belt line.
    box(steel,0,h,z+.038,1.755,.132,.021);
    box(0x792325,0,h-.042,z+.053,1.707,.014,.016);
    box(alloy,0,h+.061,z+.054,1.688,.013,.011);
    box(steel,0,s?.45:.33,z+.027,1.744,.088,.034);
    box(0x202e37,0,y,z+.044,.517,.169,.016);
    box(0xe2e2cc,0,y+.077,z+.057,.185,.012,.014);
    for(const side of [-1,1]){
      for(let i=0;i<5;i++){
        box(i===4?0xf57b29:0xe61b23,side*(.451+.085*i),h+.009,z+.057,.076,.069,.015);
        box(i===4?0xffb645:0xff633e,side*(.451+.085*i),h+.034,z+.065,.067,.014,.006)
      }
      rod(alloy,[side*.094,h+.024,z+.064],[0,h-.023,z+.064],.011);
      box(steel,side*.662,s?.399:.284,z+.039,.252,.084,.032);
      box(alloy,side*.662,s?.399:.284,z+.064,.211,.061,.014);
      box(rubber,side*.662,s?.399:.284,z+.074,.182,.039,.012);
      const x=side*(w+.012),hi=s?1.086:.847;
      box(steel,x,hi-.23,.419,.012,.497,.014);
      box(steel,x,hi-.456,.09,.012,.016,2.01);
      for(const j of [-.29,.85])box(alloy,x,hi-.101,j,.022,.032,.193);
      for(const a of [-1,1]){
        const X=x+side*.012,Z=a*(s?1.44:1.36),Y=s?.38:.33;
        cyl(rubber,X,Y,Z,Y*.742,.047,Y*.742,0,Math.PI*.5,24);
        cyl(0x717e88,X+side*.028,Y,Z,Y*.64,.022,Y*.64,0,Math.PI*.5,20);
        cyl(steel,X+side*.041,Y,Z,Y*.543,.017,Y*.543,0,Math.PI*.5,18);
        for(let k=0;k<5;k++)box(alloy,X+side*.058,Y,Z,.021,Y*.082,Y*1.19,k*Math.PI/5);
        cyl(0x536069,X+side*.074,Y,Z,.057,.014,.057,0,Math.PI*.5,10)
      }
      if(s){
       box(steel,.68*side,1.778,.314,.046,.051,1.768);
       box(0xbb2937,.35*side,1.738,1.816,.707,.024,.069);
       box(steel,.32*side,1.209,1.847,.622,.019,.025,-.028)
      }
    }
    halves.set(key,b.mesh())
 }
 group.add(halves.get(key).clone());
 const c2=document.createElement('canvas');c2.width=384;c2.height=114;
 const g=c2.getContext('2d');
 g.fillStyle=c.serial%4?'#143e91':'#308c58';g.fillRect(0,0,384,114);
 g.lineWidth=5;g.strokeStyle='#f0f3ed';g.strokeRect(7,7,370,100);g.fillStyle='#fff';
 g.textAlign='center';g.font='bold 68px sans-serif';g.fillText('桂P·湾'+(101+c.serial),192,83);
 const tex=new T.CanvasTexture(c2);tex.colorSpace=T.SRGBColorSpace;
 const plate=new T.Mesh(new T.PlaneGeometry(.455,.128),new T.MeshBasicMaterial({map:tex,toneMapped:false}));
 plate.position.set(0,y,z+.061);group.add(plate);
 c.root.add(group);c.details=group;return group;
}
// A hinged panel follows the side used by the on-screen character. The aperture
// is a dark inset behind the open panel, not another copy of the vehicle shell.
function panel(v,side){
 const z=v.seat[2]-.719,w=v.width*.5,roof=v.height-.05,base=v.suv?.506:.363,belt=v.suv?1.101:.858;
 const paint=v.color||(v.type==='harborMini'?0x5489bb:0xb1303c);
 const pivot=new T.Group(),b=builder(),{box,rod}=b,length=v.type==='harborMini'?.911:1.11;
 const span=length*.5;
 box(paint,0,(belt+base)*.5,span,.086,belt-base,length);
 box(steel,-side*.052,(belt+base)*.5,span,.023,belt-base-.04,length-.043);
 box(0x3c4650,-side*.076,belt-.121,span,.053,.045,length*.76);
 box(0xe3e1c8,-side*.087,belt-.062,length*.68,.032,.021,.185);
 box(alloy,side*.049,belt-.09,length*.79,.044,.022,.172);
 box(0xa92820,-side*.073,base+.065,length*.9,.024,.042,.082);
 box(steel,0,belt,span,.058,.052,length);
 rod(paint,[0,belt,.017],[0,roof,.291],.031);
 rod(steel,[0,belt,length-.035],[0,roof,length-.035],.028);
 rod(paint,[0,roof,.291],[0,roof,length-.035],.031);
 const glass=new T.Mesh(new T.BoxGeometry(.011,roof-belt-.03,length-.362),new T.MeshStandardMaterial({color:0x73aac5,transparent:true,opacity:.26,roughness:.13,depthWrite:false}));
 glass.position.set(0,(roof+belt)*.5,(length+.247)*.5);
 pivot.add(b.mesh(),glass);pivot.position.set(side*(w+.025),0,z);
 const inset=new T.Mesh(new T.BoxGeometry(.021,belt-base,length-.028),new T.MeshStandardMaterial({color:0x17222d,roughness:.75}));
 inset.position.set(side*(w+.019),(belt+base)*.5,z+span);
 v.root.add(pivot,inset);return {side,pivot,inset};
}
export function door(v,k,side){
 if(!v||v.kind==='bike'||v.type==='bayShuttle'||v.type==='reefBuggy')return;
 if(k>0){v.panels||={};v.panels[side]||=panel(v,side)}
 if(v.panels)for(const q of Object.values(v.panels)){
    const open=q.side===side&&k>.008;
    q.pivot.visible=q.inset.visible=open;
    q.pivot.rotation.y=q.side*k*1.04;
 }
}
// Replace the boxed body panels of the low-poly LOD with curved continuous
// profiles. Each row is [longitudinal z, lower y, upper y, lower w, upper w].
function loft(rows){
 const v=[],ix=[],ring=24;
 const axis=q=>Math.sign(q)*Math.pow(Math.abs(q),.43);
 for(const [z,y0,y1,w0,w1=w0] of rows){
   const count=v.length/3;
   for(let j=0;j<ring;j++){
     const theta=j*2*Math.PI/ring,k=(axis(Math.sin(theta))+1)*.5;
     v.push(axis(Math.cos(theta))*(w0+k*(w1-w0)),y0+k*(y1-y0),z)
   }
   if(count)for(let j=0;j<ring;j++){
     const a=count+j,b=count+(j+1)%ring;
     ix.push(a-ring,b-ring,a,b-ring,b,a)
   }
 }
 for(const rear of [false,true]){
   const k=v.length/3;
   v.push(...v.slice(rear?-ring*3:0,rear?undefined:ring*3));
   for(let j=1;j<ring-1;j++)if(rear)ix.push(k,k+j,k+j+1);else ix.push(k,k+j+1,k+j)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();return g.toNonIndexed();
}
export function shell(name,s){
 switch(name){
 case 'BodyMain':case 'SuvBody':
  return loft(s?[
   [-2.36,.547,.927,.844,.836],[-2.285,.439,.995,.932,.904],[-2.118,.392,1.039,.957,.958],[-1.75,.39,1.078,.994,.988],[-1.41,.39,1.116,.982,1.03],[-1,.396,1.104,.948,.987],[-.76,.39,1.099,.959,.964],[.64,.386,1.099,.947,.974],[1.366,.39,1.142,.979,1.032],[1.817,.42,1.139,.989,1.01],[2.166,.433,1.118,.966,.95],[2.29,.443,1.087,.928,.93],[2.36,.49,1.055,.884,.899]
  ]:[
   [-2.26,.39,.739,.798,.826],[-2.21,.329,.779,.877,.887],[-2.047,.299,.808,.901,.923],[-1.625,.305,.883,.929,.961],[-1.36,.311,.901,.926,.965],[-.97,.312,.875,.894,.933],[-.71,.312,.851,.88,.902],[.42,.304,.864,.892,.909],[.89,.312,.898,.911,.944],[1.438,.309,.933,.931,.971],[1.872,.311,.903,.908,.937],[2.151,.321,.883,.893,.902],[2.223,.337,.856,.869,.884],[2.26,.388,.839,.837,.85]
  ]);
 case 'Cabin':case 'SuvCabin':
  return loft(s?[[-1.334,1.03,1.145,.811,.814],[-.91,1.04,1.621,.91,.805],[-.794,1.04,1.719,.923,.852],[.682,1.04,1.72,.922,.86],[1.59,1.04,1.701,.929,.843],[1.827,1.04,1.559,.865,.828],[2.012,1.04,1.126,.811,.796]]:
  [[-1.095,.818,.905,.741,.745],[-.52,.80,1.306,.861,.686],[-.337,.812,1.406,.864,.701],[.413,.812,1.42,.868,.716],[.81,.82,1.373,.874,.702],[1.235,.819,1.17,.852,.739],[1.663,.878,.943,.746,.707]]);
 case 'RoofCap':case 'SuvRoof':
  return loft(s?[[-.953,1.636,1.687,.774,.773],[-.781,1.66,1.756,.842,.816],[-.173,1.69,1.789,.865,.836],[1.38,1.67,1.777,.867,.839],[1.712,1.636,1.741,.818,.79],[1.899,1.631,1.682,.774,.767]]:
  [[-.576,1.278,1.315,.659,.641],[-.369,1.358,1.412,.712,.698],[-.121,1.383,1.455,.743,.687],[.445,1.373,1.459,.751,.732],[.8,1.318,1.399,.736,.718],[1.133,1.214,1.246,.664,.657]]);
 }
}

