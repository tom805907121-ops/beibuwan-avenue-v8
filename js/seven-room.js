// 独立室内布景。对应实拍右手边的七天门脸，内部为原创可玩场景。
// 与表妹使用相同的镜像店铺坐标，单位米；x 向里，z 沿街。门洞避开车位。
import * as T from 'three';
import {studio} from './hero.js';
import {createWalker} from './walkers.js';
const pi=Math.PI;
export const drinks=[
 {name:'西湾泉水',ml:550,price:2,tint:0x458dc7,cap:0xe3f8ff,note:'冰凉清爽，喝完再去骑车。'},
 {name:'山茶柠檬',ml:450,price:4,tint:0x33875d,cap:0xfada52,note:'先有一口果酸，后面是淡淡茶香。'},
 {name:'青椰苏打',ml:330,price:5,tint:0x0d969e,cap:0xd0f8ca,note:'泡泡在舌尖炸开，带点椰子甜。'},
 {name:'红橘汽水',ml:330,price:6,tint:0xe36128,cap:0xffc048,note:'开罐一声响，冰汽水配海风。'}
];
function label(root,x,y,z,w,h,txt,bg='#114c51',fg='#fff5d8',rot=-pi/2){
 const a=document.createElement('canvas');a.width=768;a.height=Math.round(768*h/w);
 const c=a.getContext('2d');c.fillStyle=bg;c.fillRect(0,0,a.width,a.height);
 c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';c.font='800 '+Math.round(a.height*.63)+'px "PingFang SC",sans-serif';
 c.fillText(txt,384,a.height*.51,722);
 const map=new T.CanvasTexture(a);map.colorSpace=T.SRGBColorSpace;map.repeat.x=-1;map.offset.x=1;map.anisotropy=4;
 const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,toneMapped:false}));
 m.position.set(x,y,z);m.rotation.y=rot;root.add(m);
}
function drink(s,i,x,y,z,full=false){
 const {tint:c,cap}=drinks[i],n=full?20:8,C=(u,h,r,k,b=r)=>s.cyl(k,x,y+u,z,r,h,b,0,0,n);
 if(i<2){
   const liquid=i?0xad682b:0x86cddd;
   C(.074,.143,.038,liquid);C(.146,.026,.019,liquid,.038);C(.168,.022,.018,cap);
   C(.083,.071,.039,c);
   if(full){C(.019,.005,.0387,0xe0ffff);C(.127,.004,.0385,0xe4ffff);C(.112,.006,.0398,cap)}
 }else{
   C(.064,.124,.037,c);C(.127,.006,.034,0xd4dad5);C(.005,.006,.037,0xc3c4c9);
   if(full){C(.119,.009,.035,0xcbdbdc,.037);s.oval(0x4b535d,x-.01,y+.131,z,.011,.001,.007);s.oval(0x677376,x+.009,y+.131,z,.009,.001,.005)}
 }
 s.box(cap,x-.037,y+.077,z,.003,.042,.021,0,0,.12);
}
function chair(s,x,z){
 // Bent ply shell, eased solid edge, tapered tube legs, rubber glides and cross rails.
 const bronze=0x3b4a48,wood=0xc28048,brass=0xd9b474;
 const shape=new T.Shape(),a=.233,b=.228,r=.052;
 shape.moveTo(-a+r,-b);shape.lineTo(a-r,-b);shape.quadraticCurveTo(a,-b,a,-b+r);
 shape.lineTo(a,b-r);shape.quadraticCurveTo(a,b,a-r,b);shape.lineTo(-a+r,b);
 shape.quadraticCurveTo(-a,b,-a,b-r);shape.lineTo(-a,-b+r);shape.quadraticCurveTo(-a,-b,-a+r,-b);
 const cushion=(y,scale,color)=>s.geo(new T.ExtrudeGeometry(shape,{depth:.026,bevelSize:.008,bevelThickness:.007,bevelSegments:3,curveSegments:5}).rotateX(-pi/2).scale(scale,1,scale).translate(x,y,z),color);
 cushion(.502,1,wood);cushion(.534,.956,0x337167);
 for(const u of [-1,1])for(const v of [-1,1]){
   const X=x+.21*u,Z=z+.207*v;
   s.rod(bronze,[X,.128,Z],[x+.158*u,.493,z+.15*v],.014,.021,10);
   s.cyl(0x263030,X,.126,Z,.017,.029,.019);
   s.cyl(brass,X-.003*u,.154,Z-.003*v,.015,.012);
   s.rod(bronze,[x,.474,z],[x+.158*u,.487,z+.15*v],.018,.02);
 }
 for(const v of [-1,1]){
   const Z=z+v*.184;
   s.rod(bronze,[x-.19,.269,Z],[x+.19,.269,Z],.011);
   s.thread(bronze,.016,[x+.126,.47,Z],[x+.23,.526,Z],[x+.254,.669,Z],[x+.28,.955,Z]);
   s.rod(brass,[x+.25,.864,Z],[x+.296,.864,Z],.011);
 }
 s.rod(bronze,[x-.196,.235,z-.195],[x-.196,.235,z+.195],.012);
 const arc=(f,k)=>[x+.277-.085*f*f+.079*(k-.86),k,z+.262*f];
 const pts=[],idx=[];
 for(let i=0;i<=16;i++){
   const f=i/8-1,k=i*4;
   for(const u of [-1,1])for(const v of [-1,1]){
     const p=arc(f,.863+v*(.106-.016*f**4));p[0]+=.013*u;pts.push(...p);
   }
   if(i)for(const [u,v] of [[0,1],[1,3],[3,2],[2,0]])idx.push(k+u-4,k+v-4,k+u,k+u,k+v-4,k+v);
   if(!i||i===16)idx.push(k,k+2,k+1,k+1,k+2,k+3);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(idx);g.computeVertexNormals();
 s.geo(g,wood);
 for(const d of [-1,1])s.thread(0xe1a463,.012,...Array.from({length:9},(_,i)=>{const f=i/4-1;return arc(f,.863+d*(.106-.016*f**4))}));
 for(let j=0;j<8;j++)s.thread(j%2?0xae6e40:0xd69556,.0013,...Array.from({length:8},(_,i)=>{const f=i/3.5-1,p=arc(f,.788+.021*j+.005*Math.sin(i+j));p[0]+=.013;return p}));
 for(const v of [-1,1])for(const u of [-1,1])s.oval(brass,x+.25,.864+.053*u,z+.177*v,.006,.009,.009);
}
export function sevenRoom(anchor,walk){
 const group=new T.Group();group.name='七天 · 西湾街口';anchor.add(group);
 const at=(u,v)=>{const [x,z]=walk.home(u,v);return {x,z,u,v}};
 const s=studio(),B=s.box,oak=0xb67544,honey=0xe2b475,ink=0x253636,sea=0x145459,ivory=0xfff3d7,
   solid=(color,x,y,z,w,h,d,k='furniture')=>{B(color,x,y,z,w,h,d);walk.rect(x,z,w,d,k)};
 const panes=new T.MeshStandardMaterial({color:0xa7d8db,opacity:.12,side:T.DoubleSide,transparent:true,depthWrite:false,roughness:.11,metalness:.25});
 function glass(x,y,z,h,w){
   const p=new T.Mesh(new T.PlaneGeometry(w,h),panes);p.rotation.y=-pi/2;p.position.set(x,y,z);group.add(p)
 }
 // Stone tiles, grout, AO baked around each foot and under the display cases.
 const floor=document.createElement('canvas');floor.width=864;floor.height=1024;
 const c=floor.getContext('2d');c.scale(floor.width/6.8,floor.height/8.2);
 c.fillStyle='#b4b4a1';c.fillRect(0,0,6.8,8.2);
 for(let i=0;i<10;i++)for(let j=0;j<12;j++){
  c.fillStyle=['#e3ddca','#e4dfcf','#e0dccb','#ebe6d8'][(i+j+3*i*j)%4];c.fillRect(i*.695,j*.695,.69,.69);
 }
 const shade=(u,v,w,d,alpha=.47)=>{
   c.save();c.translate(u,v+11.6);c.scale(w,d);
   const fill=c.createRadialGradient(0,0,.001,0,0,1);
   fill.addColorStop(0,'rgba(42,32,21,'+alpha+')');fill.addColorStop(1,'rgba(55,34,23,0)');c.fillStyle=fill;c.fillRect(-1,-1,2,2);c.restore();
 };
 const seats=[-8.39,-6.69,-4.99].map(v=>at(1.12,v));
 for(const {u,v} of seats){
   chair(s,u,v);walk.rect(u+.015,v,.548,.55,'seat');shade(u,v,.52,.48,.36);
   for(const i of [-1,1])for(const j of [-1,1])shade(u+.21*i,v+.207*j,.086,.079,.72);
 }
 shade(.31,-6.7,.76,3.4);shade(5,-9.8,1.64,2.5);shade(6.27,-5.8,1.02,3.66);shade(3.62,-3.87,3.35,.92);
 const map=new T.CanvasTexture(floor);map.anisotropy=4;map.colorSpace=T.SRGBColorSpace;
 const ground=new T.Mesh(new T.PlaneGeometry(6.8,8.2),new T.MeshStandardMaterial({map,roughness:.52}));
 ground.rotation.x=-pi/2;ground.position.set(3.4,.111,-7.5);ground.receiveShadow=true;group.add(ground);
 B(0xe7d9be,3.4,4.954,-7.5,6.8,3.73,8.2);
 solid(0xebe0c6,6.72,1.6,-7.5,.16,3,8.2,'wall');
 for(const v of [-11.54,-3.46]){
   solid(ivory,3.38,1.6,v,6.76,3,.128,'wall');
   B(sea,3.38,.595,v< -5?v+.077:v-.077,6.75,.99,.025);
   B(honey,3.38,1.1,v< -5?v+.088:v-.088,6.75,.04,.046);
 }
 for(const [l,r] of [[-11.6,-10.93],[-9.01,-3.4]]){
   solid(ink,0,.218,(l+r)/2,.128,.25,r-l,'window');
   glass(0,1.53,(l+r)/2,2.4,r-l);
   for(const z of [l,r])B(ink,0,1.51,z,.14,3,.089);
   B(sea,0,2.87,(l+r)/2,.18,.44,r-l);
 }
 for(const v of [-7.54,-5.83])B(ink,0,1.55,v,.092,2.4,.048);
 B(ink,0,2.864,-9.97,.19,.46,1.93);
 label(group,-.108,2.85,-9.97,1.82,.331,'七天    24 H','#12605a','#fff2cc');
 B(0x54625c,.52,.117,-9.97,1,.009,1.69);B(honey,.52,.123,-9.97,.034,.006,1.44);
 for(const x of [1.7,3.9,5.84])for(const v of [-9.84,-6.12]){
   B(0xccd5c9,x,3.031,v,.246,.118,2.4);B(0xffffed,x,2.956,v,.212,.041,2.334);
 }
 // Broad oak sill and three shaded pendants. Wall brackets leave knee clearance.
 solid(honey,.339,.909,-6.665,.577,.072,4.715,'seat');
 B(oak,.637,.89,-6.665,.032,.056,4.7);
 for(let k=0;k<22;k++)B([0xdaab72,0xbc8a55,0xd9a66a][k%3],.135+k*.021,.9454,-6.7,.002,.001,4.4+.19*Math.sin(k));
 for(const {v} of seats){
   s.rod(ink,[.42,3.1,v],[.42,2.338,v],.009);
   s.cyl(sea,.42,2.311,v,.057,.171,.184,0,0,24);s.cyl(0xffedc1,.42,2.22,v,.171,.018,.166);
   s.rod(ink,[.13,.362,v+.39],[.563,.864,v+.39],.017);
   s.cyl(0x845b38,.514,.95,v+.175,.084,.006,.084,0,0,22);
 }
 for(const v of [-7.55,-5.81]){
   s.cyl(ivory,.225,1.023,v,.074,.153,.054);s.cyl(0x54402a,.225,1.102,v,.068,.004);
   for(let i=0;i<8;i++)s.oval(i%2?0x357951:0x6b9d55,.225+.059*Math.sin(i*3),1.137,v+.063*Math.cos(i*3),.038,.106,.021,.73*Math.sin(i),i,.64*Math.cos(i));
 }
 // Cashier counter, price display, contactless scanner, slatted walnut fascia.
 solid(0x935738,4.86,.548,-9.85,.866,.882,3.226);
 walk.rect(5.97,-9.91,1.41,3.16,'wall');
 B(ink,4.83,.176,-9.85,.892,.13,3.265);B(ivory,4.86,1.018,-9.85,1.011,.086,3.283);
 for(let i=0;i<41;i++)B(i%3===0?0xbb7952:0xcf8d52,4.407,.606,-11.405+i*.077,.044,.687,.056);
 label(group,4.37,.587,-9.89,1.91,.38,'七 天   ·   西 湾','#134b4c','#f9ddae');
 B(ink,4.86,1.163,-10.71,.078,.23,.094);B(ink,4.826,1.392,-10.71,.079,.31,.485,0,0,-.14);
 label(group,4.742,1.394,-10.71,.413,.199,'收 银','#102e31','#d1f39c');
 B(0x334345,4.648,1.076,-10.06,.334,.034,.271);B(0xb8eecb,4.648,1.097,-10.06,.289,.012,.244);
 for(let i=0;i<6;i++)s.cyl(i%2?0xc35126:0x254e58,4.75,1.133,-8.388-i*.103,.045,.143,.042);
 for(const v of [-9.9,-8.9])s.rod(ink,[5.06,3.11,v],[5.06,2.55,v],.008);
 label(group,5.053,2.425,-9.4,1.61,.362,'收银处  /  PAY');
 const merchant=createWalker('market',28);merchant.position.set(5.604,.112,-9.03);merchant.scale.setScalar(1.012);merchant.rotation.y=pi/2;merchant.userData.pose(0,false,false,0);group.add(merchant);
 // Hand-drawn wall edition: the white arch, fishing dinghy and dusk over the bay.
 {
   const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=576;
   const c=canvas.getContext('2d'),grad=c.createLinearGradient(0,0,0,576);
   for(const [p,k] of [[0,'#f5b880'],[.48,'#ffe8b2'],[.52,'#89b7a1'],[1,'#225b62']])grad.addColorStop(p,k);
   c.fillStyle=grad;c.fillRect(0,0,1024,576);
   c.fillStyle='#ed673f';c.beginPath();c.arc(710,169,94,0,2*pi);c.fill();
   for(let i=0;i<4;i++){
     c.fillStyle=['#f4bb79','#cd8564','#9e7258','#45736f'][i];
     c.beginPath();c.moveTo(0,296);
     for(let j=0;j<1024;j+=5)c.lineTo(j,229+18*i+23*Math.cos(j/139+i)+10*Math.cos(j/44+i*1.4));
     c.lineTo(1024,305);c.lineTo(0,305);c.fill()
   }
   c.fillStyle='#fff4c6';for(let i=0;i<44;i++)c.fillRect(705+Math.sin(i*9.68)*i*2.7,309+4*i,20+Math.sin(i*11)*17,2.2);
   c.fillStyle='#25515b';c.fillRect(0,314,1024,7);for(let i=55;i<1024;i+=110)c.fillRect(i,319,8,18);
   c.strokeStyle='#f4ebcd';c.lineWidth=9;c.beginPath();c.moveTo(323,315);c.quadraticCurveTo(608,87,873,315);c.stroke();
   c.lineWidth=2;for(let t=.05;t<1;t+=.05){const x=323+570*t-20*t*t;c.beginPath();c.moveTo(x,315-456*t*(1-t));c.lineTo(x,315);c.stroke()}
   c.fillStyle='#16414b';c.beginPath();c.moveTo(162,419);c.lineTo(388,419);c.lineTo(355,440);c.lineTo(190,440);c.fill();
   c.fillRect(231,363,4,62);c.fillRect(216,388,81,27);c.fillRect(204,380,115,8);c.fillRect(281,362,4,67);
   c.fillStyle='#113e43';c.font='bold 68px "PingFang SC",sans-serif';c.fillText('西湾日落',55,100);
   c.font='bold 26px sans-serif';c.fillText('XI WAN   /   FANGCHENGGANG',58,144);
   const map=new T.CanvasTexture(canvas);map.repeat.x=-1;map.offset.x=1;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   const piece=new T.Mesh(new T.PlaneGeometry(2.28,1.2825),new T.MeshBasicMaterial({map,toneMapped:false}));
   piece.position.set(2.61,1.935,-11.412);group.add(piece);
   B(oak,2.61,1.935,-11.447,2.34,1.35,.054);
 }
 // Entire refrigerated aisle; four products, four doors, brushed pulls, laid-in shelves.
 solid(ink,6.266,1.238,-5.879,.767,2.255,4.316);
 for(let i=0;i<4;i++){
   const v=-7.443+1.04*i,p=drinks[i];
   B(0x48696a,5.869,1.216,v,.051,1.852,.995);
   for(let k=0;k<5;k++){
     const y=.411+k*.342;
     B(0xe2ece0,5.678,y,v,.37,.023,.98);B(0x83aeae,5.486,y-.018,v,.021,.042,.985);
     for(let j=0;j<8;j++)if((k*8+j+2*i)%17!==0)drink(s,i,5.59,y+.014,v-.413+.116*j);
   }
   label(group,5.402,2.198,v,1.02,.242,p.name+'   ¥'+p.price,'#'+p.tint.toString(16).padStart(6,'0'));
   B(ink,5.449,.217,v,.9,.209,1.051);B(ink,5.636,2.211,v,.439,.304,1.044);
   glass(5.46,1.181,v,1.763,.99);
   for(const d of [-1,1]){
      B(ink,5.443,1.188,v+.501*d,.046,1.806,.03);
      B(0xd4fffb,5.481,1.188,v+.472*d,.022,1.762,.019);
   }
   s.rod(0xabbcb9,[5.386,.877,v-.389],[5.386,1.5,v-.389],.016);
   for(const y of [.877,1.5])s.rod(0xabbcb9,[5.386,y,v-.389],[5.466,y,v-.389],.014);
 }
 walk.rect(5.63,-5.88,.49,4.333);
 label(group,6.345,2.668,-5.89,2.918,.336,'冰 饮    /    COLD DRINKS');
 // Snack shelves. Keep middle 3m for the player, camera, and path to the door.
 solid(0xd3ac80,3.598,1.035,-3.637,4.518,1.837,.163);
 walk.rect(3.568,-3.866,4.514,.477);
 const colors=[0xbf5036,0xe9ae37,0x226d65,0xcc764e,0xc7a150,0xf4d684];
 for(let k=0;k<5;k++){
   const y=.287+k*.381;
   B(oak,3.593,y,-3.923,4.526,.033,.485);
   for(let j=0;j<21;j++){
     const x=1.476+j*.211,col=colors[(k+Math.floor(j/3))%6];
     B(col,x,y+.146,-3.988,.184,.238,.16,.017,0,.031*Math.sin(j));B(ivory,x,y+.182,-4.07,.126,.044,.01);
     B(0xe3cb9b,x,y+.017,-4.174,.112,.04,.02);
   }
 }
 label(group,3.555,2.239,-3.571,2.98,.373,'随手零食   /   SNACKS','#87522e','#ffedd3',pi);
 const mesh=s.mesh();mesh.name='七天 · 静态家具与货架';mesh.material=mesh.material.clone();mesh.material.side=T.DoubleSide;mesh.castShadow=false;group.add(mesh);
 const items=drinks.map((_,i)=>{const b=studio();drink(b,i,0,0,0,true);const m=b.mesh();group.add(m);m.visible=false;return m});
 walk.seven={seats,merchant,items,at,group};
}
