// 探寻 · private fictional shop set, not geolocated. The four photographs inform proportions only.
// No picture, face, business address, brand art, music or sampled conversation enters this module.
import * as T from 'three';
import {rail,taps,previousTaps} from './tap-list.js';
import {brewer} from './brewer.js';
import {studio} from './hero.js';
export const board=[
 ['落日小麦','小麦艾尔','麦香 · 一点橙皮','4.3%',6,0xe2a441,'像刚掰开一片橙子，尾调是烤麦香。'],
 ['西湾金浪','德式拉格','脆爽 · 淡花香','4.6%',8,0xd79820,'泡沫细得像潮水退下的白边。'],
 ['鹭过青柑','美式淡艾','青柑 · 松针','5.1%',10,0xcc701b,'先是青柑皮，回味里有一点松香。'],
 ['雨后码头','浑浊 IPA','芒果 · 柚子','5.8%',12,0xf2b638,'小口尝到柚皮的苦，后面才是热带果香。'],
 ['红树林','红艾尔','焦糖 · 坚果','4.8%',10,0x9d3c24,'像刚烘过的坚果，收尾干净。'],
 ['黑沙夜航','燕麦世涛','咖啡 · 黑巧','5.2%',12,0x46241b,'奶白泡沫下面，是一缕深烘咖啡的香。'],
 ['薄雾荔枝','荔枝酸啤','鲜荔枝 · 微酸','3.5%',9,0xc86669,'有一丝果酸，像剥开了新鲜荔枝。'],
 ['青柠海盐','无醇苏打','鲜柠 · 海盐','0.0%',2,0xb7d99a,'冰柠檬片碰着杯壁。晚风刚好。'],
 ['麦田慢拍','无醇麦饮','麦芽 · 烤面包','0.0%',4,0xbe8122,'有烤面包的暖香，是无醇的麦芽味。']
].map(([name,kind,flavour,abv,price,color,taste])=>({name,kind,flavour,abv,price,color,taste,alcohol:abv!=='0.0%'}));
// Ordered save IDs: first nine house drinks, then the earlier 15-tap rail, then the 12/13 rail.
board.push(...previousTaps);
export const oldSlots=board.length;
board.push(...taps);
const pi=Math.PI,ivory=0xf4e4c6,green=0x324836,tan=0xbd8650,dark=0x29292a,graphite=0x413934,iron=0x596260,gold=0xe6b369,oil=0x69513b;
function panel(parent,x,y,z,w,h,draw,rot=-pi/2,width=1024){
 const el=document.createElement('canvas');el.width=width;el.height=Math.round(width*h/w);
 const c=el.getContext('2d');c.scale(el.width/1000,el.height/(1000*h/w));c.textAlign='center';c.textBaseline='middle';
 const fill=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h)};
 const msg=(text,x,y,k,size,max=950,weight=700)=>{c.fillStyle=k;c.font=weight+' '+size+'px "PingFang SC","Microsoft YaHei",sans-serif';c.fillText(text,x,y,max)};
 draw(c,fill,msg,1000*h/w);
 const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;map.repeat.x=-1;map.offset.x=1;map.anisotropy=4;
 const q=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,toneMapped:false}));q.rotation.y=rot;q.position.set(x,y,z);parent.add(q);return q
}
function finish(s,parent,name){
 const q=s.mesh();q.material=q.material.clone();q.material.side=T.DoubleSide;q.castShadow=false;q.name=name;parent.add(q);return q
}
function cup(group){
 const q=new T.Group();group.add(q);q.visible=false;
 const glass=new T.MeshPhysicalMaterial({color:0xfff4d2,transparent:true,opacity:.26,depthWrite:false,roughness:.14,metalness:.15,side:T.DoubleSide});
 const g=new T.Mesh(new T.CylinderGeometry(.047,.032,.164,28,1,true),glass);g.position.y=.083;q.add(g);
 const band=new T.Mesh(new T.TorusGeometry(.047,.0021,5,24),new T.MeshBasicMaterial({color:0xfffae4}));band.rotation.x=pi/2;band.position.y=.165;q.add(band);
 const bottom=band.clone();bottom.position.y=.004;bottom.scale.setScalar(.71);q.add(bottom);
 const brew=new T.Mesh(new T.CylinderGeometry(.044,.031,.129,24),new T.MeshStandardMaterial({color:0xe69b33,roughness:.33}));
 const foam=new T.Mesh(new T.CylinderGeometry(.045,.044,.016,24),new T.MeshStandardMaterial({color:0xffedd5}));q.add(brew,foam);
 const bubbles=new T.Group();q.add(bubbles);
 for(let i=0;i<14;i++){
   const p=new T.Mesh(new T.SphereGeometry(.0019+(i%3)*.00044,6,4),band.material);
   p.position.set(Math.sin(i*2.3)*.039,.144+Math.sin(i*6)*.046,Math.cos(i*2.3)*.039);bubbles.add(p)
 }
 return {q,set(i,f,t){q.visible=i>=0;if(i<0)return;
 const amount=Math.min(1,Math.max(0,f));brew.material.color.setHex(board[i].color);brew.material.emissive.setHex(board[i].color);brew.material.emissiveIntensity=.144;
 brew.scale.y=Math.max(.005,amount);brew.position.y=.008+.0645*amount;foam.position.y=.009+.129*amount;foam.visible=bubbles.visible=brew.visible=amount>.025;
 bubbles.children.forEach((p,j)=>p.position.y=.009+((t*.22+j*.211)%1)*.131*amount);}}
}

export function taproom(anchor,walk){
 const root=new T.Group();root.name='探寻精酿酒馆 · 游戏街景';anchor.add(root);
 const at=(u,v)=>{let [x,z]=walk.home(u,v);return{x,z,u,v}};
 const s=studio(),B=s.box,R=s.rod,C=s.cyl,O=s.oval;
 const left=-11.87,right=-20.43,mid=(left+right)/2,door=-14.17,w=left-right,d=8.9,f=.111;
 const solid=(col,u,y,v,width,h,dep,kind='furniture')=>{B(col,u,y,v,width,h,dep);walk.rect(u,v,width,dep,kind)};
 const base=document.createElement('canvas');base.width=1024;base.height=1024;
 const c=base.getContext('2d');c.scale(1024/8.9,1024/8.56);
 c.fillStyle='#4a3932';c.fillRect(0,0,d,w);
 for(let i=0;i<13;i++)for(let j=0;j<12;j++){
  const x=i*.7,y=j*.747;
  c.fillStyle=['#897467','#827368','#8c7568','#816e64'][(i*3+j*7+i*j)%4];c.fillRect(x,y,.694,.74);
  c.fillStyle='#ead7bc3b';c.fillRect(x,y,.693,.006)
 }
 const shadow=(x,z,a,b,k=.53)=>{
  c.save();c.translate(x,z-right);c.scale(a,b);
  let q=c.createRadialGradient(0,0,.01,0,0,1);q.addColorStop(0,'rgba(21,14,7,'+k+')');q.addColorStop(1,'rgba(18,12,7,0)');c.fillStyle=q;c.fillRect(-1,-1,2,2);c.restore()
 };
 shadow(6.68,-15.13,1.77,3.9);shadow(.39,-18.16,1.62,3.11);shadow(4.2,-19.92,4.2,1.55);shadow(3.6,-12.19,4.9,1.23);
 const gt=new T.CanvasTexture(base);gt.anisotropy=4;gt.colorSpace=T.SRGBColorSpace;
 const floor=new T.Mesh(new T.PlaneGeometry(d,w),new T.MeshStandardMaterial({map:gt,roughness:.62}));
 floor.rotation.x=-pi/2;floor.position.set(d*.5,f,mid);floor.receiveShadow=true;root.add(floor);
 // Shop shell: left porch, clear return aisle, broad pane and narrow sash set into limewashed walls.
 solid(ivory,d,1.715,mid,.17,3.36,w,'wall');
 for(const [z,k] of [[left,-1],[right,1]]){
  solid(ivory,4.46,1.71,z,8.92,3.31,.15,'wall');
  B(0x5f392a,4.46,.611,z+.083*k,8.9,.998,.019);
  B(0x3c2b23,4.46,1.115,z+.101*k,8.93,.061,.064);
  B(0x2c2521,4.46,.163,z+.101*k,8.93,.104,.063);
 }
 solid(ivory,.026,1.7,-12.543,.194,3.24,1.34,'wall');
 solid(ivory,.026,1.7,-15.245,.21,3.24,.245,'wall');
 solid(ivory,.026,1.7,-20.251,.21,3.24,.38,'wall');
 solid(0x695846,.018,.24,-17.73,.19,.29,4.8,'window');
 for(const z of [-15.41,-20.025]){
  B(dark,.016,1.55,z,.133,2.74,.054);
  B(0x514137,.012,1.58,z+.03,.082,2.71,.067);
 }
 const pane=new T.Mesh(new T.PlaneGeometry(4.616,2.289),new T.MeshStandardMaterial({color:0xbbe6e5,roughness:.14,metalness:.29,transparent:true,opacity:.12,depthWrite:false,side:T.DoubleSide}));pane.rotation.y=-pi/2;pane.position.set(.02,1.53,-17.728);root.add(pane);
 B(ivory,.003,2.931,mid,.229,.56,w);B(dark,.024,2.704,-17.74,.13,.082,4.74);
 B(0x342c21,4.48,3.253,mid,9.03,.32,w);B(0x181919,4.45,3.031,mid,8.88,.15,w-.09);
 B(0xffefd7,4.47,3.937,mid,9.07,1.208,w);
 B(0x292c27,-.146,3.645,mid,.36,1.238,w+.055);
 panel(root,-.331,3.65,mid,8.55,1.159,(c,r,m,h)=>{
  let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#e1e2b5');g.addColorStop(.53,'#fff1cc');g.addColorStop(1,'#e7dbad');r(0,0,1000,h,g);
  c.strokeStyle='#3a493a';c.lineWidth=2.3;c.strokeRect(6,5,988,h-10);
  c.save();c.translate(88,h/2);c.fillStyle='#263f39';c.beginPath();
  for(let j=0;j<44;j++){let t=j*pi/22,r=j%2?50:56;c.lineTo(Math.cos(t)*r,Math.sin(t)*r)}c.fill();
  c.fillStyle='#edb943';c.beginPath();c.arc(0,0,44,0,2*pi);c.fill();c.fillStyle='#335754';c.beginPath();c.moveTo(-40,4);c.lineTo(-15,-22);c.lineTo(0,-2);c.lineTo(14,-28);c.lineTo(42,6);c.closePath();c.fill();
  for(let j=0;j<4;j++){c.lineWidth=4;c.strokeStyle='#257783';c.beginPath();c.moveTo(-39+j*5,11+6*j);c.lineTo(39-j*5,11+6*j);c.stroke()}c.restore();
  c.save();c.transform(1,0,-.107,1,0,0);m('探 寻 精 酿 酒 馆',420,h*.424,'#293e30',71,494,900);c.restore();
  m('鲜 啤 实 验 室    /    风 味 探 索 站',487,.808*h,'#394536',17,416,800);
  m('精酿生啤   ·   无醇饮品   ·   佐餐小食',826,h*.655,'#344036',16,278,500);
  m('T A N X U N    /    W E S T   B A Y',826,h*.815,'#39463a',11,231,600)
 },-pi/2,2048);
 // Upper section is a neutral infill; never tag this as a real-world street address.
 for(let n=0;n<3;n++){
  const h=5.99+n*3.15;
  B(0xd1b491,4.58,h,mid,8.91,3.15,w);B(0xded0ad,4.4,h+1.54,mid,9.38,.21,w+.08);
  for(let k=0;k<5;k++){
   let z=-12.85-k*1.67;B(0x544d43,.077,h,z,.14,1.97,1.388);B(0x5e7279,-.011,h,z,.048,1.782,1.25);
   B(0xa09585,-.05,h+.35,z,.06,.061,1.32);B(0xa4977e,-.05,h,z,.06,1.88,.047)
  }
 }
 // Dense acoustic ceiling grid, ivory cross members, cassette and conduits.
 for(let k=0;k<43;k++)B(0x373431,4.454,2.942,-11.996-k*.197,8.81,.048,.014);
 for(let k=0;k<45;k++)B(0x48413b,.117+k*.197,2.944,mid,.013,.048,8.394);
 for(const u of [2.68,5.52,8.45])B(0xe8d8b9,u,2.91,mid,.135,.133,w-.05);
 B(0xe9d8bd,4.435,2.869,-16.294,8.83,.155,.15);B(0xdcd3c7,4.07,2.898,-17.63,1.214,.132,1.164);
 B(0x433b34,4.07,2.827,-17.63,1.092,.042,1.051);B(0xc1b69f,4.07,2.803,-17.63,.941,.057,.92);
 for(let j=0;j<16;j++)B(0xb4ac98,3.65+j*.057,2.773,-17.63,.017,.014,.751);
 for(const v of [-12.42,-17.4])C(iron,8.54,1.54,v,.118,2.8,.118,0,0,16);
 const lightmat=new T.MeshBasicMaterial({color:0xffedb8,toneMapped:false});
 function lamp(x,z,drop,kind){
  const y=2.891-drop;R(dark,[x,2.91,z],[x,y+.19,z],.008);
  if(kind===0)C(dark,x,y+.151,z,.049,.293,.084);
  if(kind===1){C(0xaf6932,x,y+.11,z,.041,.14,.18,0,0,12);C(0xe6a459,x,y+.046,z,.168,.023,.195,0,0,16)}
  if(kind===2){C(0x73512d,x,y+.24,z,.043,.109,.058);for(let i=0;i<7;i++){let u=Math.sin(i*.8976),v=Math.cos(i*.8976);R(iron,[x+.06*u,y+.19,z+.06*v],[x+.136*u,y-.103,z+.136*v],.005,.005,5)}}
  const b=new T.Mesh(new T.SphereGeometry(kind===0?.051:.067,10,8),lightmat);b.position.set(x,y+.01,z);root.add(b)
 }
 for(const z of [-12.97,-14.65,-16.36])lamp(6.03,z,.581,1);
 for(const v of [-16.19,-17.72,-19.28])lamp(.525,v,.714,0);
 for(const u of [1.47,3.16,4.85,6.54])lamp(u,-19.41,.729,2);
 for(const [u,v,i] of [[6.524,-14.96,13.2],[3.2,-18.76,9.2]]){
  const p=new T.PointLight(0xffcb84,i,5.91,1.95);p.position.set(u,2.274,v);root.add(p);
 }
 function plant(x,v,k){
  let H=[1.4,.98,1.21,.66,1.13,.88,1.67][k];
  const clay=[0x82765c,0x889477,0xd4c8aa,0x9e654c,0x8c8262,0x655a49,0xb4b2a3][k];
  C(clay,x,.286,v,.21,.38,.154,0,0,18);C(clay,x,.467,v,.222,.049,.216,0,0,18);C(0x5e4b39,x,.121,v,.182,.022,.183,0,0,14);
  C(0x45382f,x,.484,v,.201,.018);R(0x69543a,[x,.49,v],[x+.031,H+.35,v],.026,.011);
  // Curved, tapered split blades and a pale central vein. Folded faces catch street and pendant light.
  for(let j=0;j<23;j++){
   const a=2.4*j+k,t=.158+.073*Math.sin(j*1.72),ux=Math.sin(a),uz=Math.cos(a);
   const h=.503+(H-.21)*(j+1)/23,hl=.08+.13*Math.abs(Math.sin(2.33*j)),length=.206+.09*Math.cos(7.2*j),width=[.063,.041,.059,.037,.021,.057,.07][k];
   const p=[x+.01+ux*t,h+hl,v+uz*t];
   R(0x556234,[x+.018,h,v],p,.006,.003,5);
   const dna=[],faces=[],tone=[],col=new T.Color([0x557839,0x2e6738,0x75954b,0x326333,0x324d31,0x66833b][(j+2*k)%6]);
   const core=[];
   for(let q=0;q<=6;q++){
    let d=q/6,y=p[1]+(.21+.077*Math.sin(a))*d-.237*d*d,g=width*(.01+Math.sin(pi*d)**.77),sx=p[0]+d*length*ux,sz=p[2]+d*length*uz;
    core.push([sx,y+.0015,sz]);
    for(let t=-1;t<=1;t++){
     dna.push(sx+t*uz*g,y+g*(.133*Math.abs(t)+t*.345*Math.cos(j)),sz-t*ux*g);
     const shade=(.75+.40*d)*(t===0?1.34:(t<0?.9:1.07));tone.push(col.r*shade,col.g*shade,col.b*shade);
     const n=q*3+t+1;if(q&&t<1)faces.push(n-3,n,n+1,n-3,n+1,n-2)
    }
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(dna,3));g.setAttribute('color',new T.Float32BufferAttribute(tone,3));g.setIndex(faces);g.computeVertexNormals();s.geo(g,0x547325);
   if(j%3!==0)s.line(0x9baa54,.0013,...core.slice(0,5));
  }
  walk.post(...walk.home(x,v),.254,'planter')
 }
 [-12.36,-15.52,-16.21,-16.88,-17.56,-18.41,-19.04].forEach((v,k)=>plant(-.41,v,k));
 for(let j=0;j<2;j++){
  const h=.478+j*.709;
  B(0xc0c8bd,-.355,h,-19.913,.466,.683,.932);C(0x434c4b,-.592,h,-19.825,.282,.016,.282,0,pi/2,24);
  for(let k=-7;k<=7;k++){
   const off=.035*k,span=Math.sqrt(.078-off*off);
   B(0xa6aea2,-.609,h+off,-19.825,.021,.011,span*2);B(0xb7bbb4,-.609,h,-19.825+off,.021,span*2,.009)
  }
 }
 walk.rect(-.355,-19.91,.529,1,'wall');
 R(0xb7b9a9,[-.21,.845,-20.37],[-.204,3.024,-20.37],.037);

 const railSet=rail(root,s);
 B(iron,8.384,1.082,-14.94,.6,.056,4.756);
 solid(oil,6.415,.569,-14.81,.87,.916,4.43);
 for(let k=0;k<39;k++)B([0xaf7041,0xba8050,0xa97447][k%3],5.974,.562,-12.67-k*.112,.054,.902,.104);
 B(0x75472e,6.41,1.048,-14.8,1.066,.085,4.58);
 for(let k=0;k<34;k++)B(k%4===0?0xad7141:0xd49b58,6.407,1.101,-12.61-k*.133,1.063,.043,.131);
 R(gold,[5.778,.334,-12.65],[5.778,.334,-17.02],.017);
 for(let k=0;k<4;k++){let z=-12.758-k*1.27;R(iron,[5.77,.336,z],[5.961,.336,z],.015)}
 B(graphite,6.193,1.131,-14.945,.36,.012,1.58);
 for(let i=0;i<12;i++)B(0x8c8b80,6.04+.028*i,1.14,-14.945,.007,.008,1.45);
 B(dark,6.306,1.203,-13.19,.13,.145,.329);B(graphite,6.25,1.306,-13.202,.079,.194,.345,0,0,.26);
 B(0xd7d1bd,6.25,1.275,-16.323,.064,.289,.244,0,0,-.25);
 for(let j=0;j<2;j++){
  const v=-17.62-j*.338;C(gold,6.721,1.113,v,.039,.317,.138);
  C(0xc6cbb9,6.721,1.456,v,.085,.397,.045);C(0xf2b630,6.721,1.704,v,.114,.095,.126)
 }
 solid(0x5d6060,6.762,.555,-17.914,.69,.89,1.04);B(iron,6.455,.65,-17.914,.19,.37,.83);
 function stool(u,v,back=true){
  C(0x38302b,u,.613,v,.224,.066,.225,0,0,17);C(0x895635,u,.651,v,.222,.033,.227,0,0,17);
  for(let i=0;i<4;i++){
   const ang=i*pi/2+.785,x=Math.cos(ang),z=Math.sin(ang);
   R(dark,[u+.222*x,f,v+.222*z],[u+.163*x,.603,v+.163*z],.019,.022,6);
  }
  if(back){
   for(let i of [-1,1])R(dark,[u+.153,.613,v+i*.159],[u+.216,.942,v+i*.159],.015);
   B(0x643e2e,u+.224,.928,v,.061,.207,.411,0,0,-.098)
  }
  shadow(u,v,.52,.485);walk.rect(u,v,.448,.465,'seat')
 }
 for(const v of [-12.954,-14.129,-15.441,-16.674])stool(5.382,v,false);
 solid(0x6e4533,.374,.923,-17.867,.61,.069,4.122,'seat');
 for(const v of [-16.08,-17.93,-19.707]){B(dark,.202,.509,v,.07,.826,.07);B(0x684533,.381,.868,v,.446,.042,.049)}
 const seats=[-16.762,-18.038,-19.235].map(v=>at(1.201,v));
 for(let q of seats)stool(q.u,q.v,true);
 for(let i=0;i<3;i++){
  const u=2.78+i*1.539;
  solid(0x825431,u,.86,-19.256,.942,.072,1.031,'seat');
  B(dark,u,.468,-19.256,.139,.746,.162);B(dark,u,.132,-19.256,.585,.038,.553);
  for(const v of [-18.464,-20.002])stool(u,v,false);
  for(let j=0;j<3;j++){
   const z=-19.058-.177*j;
   B(0xddd3aa,u,.903,z,.103,.012,.105);C([0x9c592b,0x444f39,0x972833][j],u,.973,z,.036,.142);
   C(0xc1bbab,u,1.044,z,.034,.008)
  }
  if(i<2)B(0xb8ac8a,u+.26,.904,-19.23,.2,.008,.311,0,.105)
 }
 for(const u of [1.757,4.26]){
  B(oil,u,1.92,-12.039,1.96,.067,.33);B(oil,u,1.46,-12.039,1.96,.06,.33);
  for(let j=0;j<7;j++){
   let x=u-.778+j*.253;C([0x89602e,0x38563e,0x845132][j%3],x,2.027,-12.064,.04,.151);
   C(0x5c5229,x,2.128,-12.064,.018,.055,.026);
   C([0xf3b855,0xe5d3b9,0x708b95][j%3],x,2.016,-12.064,.041,.068);
   C(0xdbc6a1,x,1.534,-12.057,.046,.09,.035);
  }
 }
 // Illustrated notice board with optional keepsakes unlocked by completing orders.
 function poster(c,r,m,h,which){
   r(0,0,1000,h,'#5b3c28');r(13,13,974,h-26,'#b39167');
   const colors=['#165750','#856132','#da632f','#eabe6e','#f7e2b5','#b5413e'];
   for(let k=0;k<62;k++){
    const u=70+k*271%824,v=74+k*k*233.43%(h-133),R=28+k*13%34;
    c.save();c.translate(u,v);c.rotate(Math.sin(k*3131)*.268);
    let v1=colors[k%6],v2=colors[(k+4)%6];c.fillStyle=v1;c.strokeStyle='#ebd9c5';c.lineWidth=5;
    if(k%4){c.beginPath();c.arc(0,0,R,0,2*pi);c.fill();c.stroke()}else{c.fillRect(-R,-R*.89,2*R,2.7*R);c.strokeRect(-R,-R*.89,2*R,2.7*R)}
    m(['西','湾','浪','风','ALE','HOP'][k%6],0,0,v2,R*.73,R*1.67);c.restore()
   }
 }
 panel(root,4.933,1.877,-20.322,1.849,1.249,poster,0);
 for(let j=0;j<3;j++){
  panel(root,1.464+j*.731,1.886,-20.322,.625,.881,(c,r,m,h)=>{
   const col=['#c47739','#19646c','#b74642'][j];
   r(0,0,1000,h,'#e7d1a7');r(45,45,910,h-90,col);m(['潮 汐','海 岸','晚 风'][j],500,186,'#ffeecb',138);
   c.fillStyle='#ffcb72';c.beginPath();c.arc(510,617,238,0,pi*2);c.fill();
   for(let k=0;k<5;k++){c.strokeStyle='#eedfb9';c.lineWidth=12;c.beginPath();for(let q=64;q<946;q+=11)c.lineTo(q,790+k*64+54*Math.sin(q*.011+k));c.stroke()}
   m('WEST   BAY   ·   0'+(j+1),500,h-171,'#fff0cd',69)
  },0,384)
 }
 const keepsakes=[0,1].map(j=>panel(root,4.51+j*.886,1.91,-20.303,.706,.859,(c,r,m,h)=>{
    r(0,0,1000,h,'#fff5d9');r(50,52,900,h-287,j?'#509099':'#e7a362');
    c.save();c.translate(500,490);c.rotate(-.38);c.fillStyle=j?'#fff6cc':'#ad2938';c.beginPath();c.moveTo(-386,-150);c.quadraticCurveTo(-100,-202,0,40);c.quadraticCurveTo(164,-212,379,-132);c.lineTo(0,118);c.closePath();c.fill();c.restore();
    m(j?'白鹭 · 林奶奶':'纸燕 · 苏婆婆',500,h-121,'#37382b',73)
 },0,384));
 keepsakes.forEach(k=>k.visible=false);
 const tap=new T.Mesh(new T.CylinderGeometry(.009,.009,.15,8),new T.MeshBasicMaterial({color:0xf2c07d}));tap.visible=false;root.add(tap);
 const mesh=finish(s,root,'实木台面 · 黑格天花 · 酒头与街边绿植');
 mesh.material.roughness=.79;mesh.material.metalness=.035;
 const glass=cup(root),barback=brewer(root,railSet,glass,tap);
 walk.pub={at,root,glass,tap,barback,seats,door,keepsakes,rail:railSet};
}

// Food travels with the avatar between pickup and handoff. No extra inventory or currency.
export function satchel(avatar){
 const pack=new T.Group();pack.name='海风跑单包';pack.visible=false;avatar.userData.courtRig.chest.add(pack);
 const m=studio(),dark=0x193f44,ochre=0xd57532,sun=0xf3ad3d,beige=0xffe4b7;
 m.box(dark,0,.221,.246,.386,.370,.249);
 m.box(ochre,0,.226,.268,.386,.309,.225);
 m.box(sun,0,.387,.258,.414,.070,.267);m.box(dark,0,.346,.258,.418,.022,.27);
 for(const j of [-1,1]){
  m.box(0x6d4b33,j*.188,.205,.361,.023,.329,.044);
  m.thread(dark,.016,[j*.132,.328,.196],[j*.153,.46,.088],[j*.135,.497,.009],[j*.128,.432,-.082],[j*.165,.138,-.06],[j*.153,.086,.152]);
  m.box(0xcde8d7,j*.127,.254,.379,.022,.17,.007);
 }
 m.box(dark,0,.081,.37,.363,.055,.022);m.box(beige,0,.081,.382,.312,.018,.003);
 m.thread(dark,.012,[-.067,.411,.257],[-.065,.466,.257],[.065,.466,.257],[.068,.411,.257]);
 finish(m,pack,'保温包');
 panel(pack,0,.225,.384,.202,.202,(c,r,msg,h)=>{
  c.translate(1000,0);c.scale(-1,1);r(0,0,1000,h,'#21494d');r(44,44,912,h-88,'#ffeaba');
  msg('西 湾',500,360,'#163d3c',300,809,900);msg('海 风 跑 单',500,710,'#85350f',175,807)
 },0,256);
 return pack;
}
