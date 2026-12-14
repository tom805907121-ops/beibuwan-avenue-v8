import * as T from 'three';
import {studio} from './hero.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {cluster} from './streetscape.js';
// Interior study from the owner’s venue references, not a surveyed plan. Local +Z faces the
// open entrance; it shares the street's walking surface and collision grid.
export function hall(scene,w){
 const root=new T.Group(),base=w.home(12.3,33.4),lip=w.home(1.3,33.4);
 root.name='云飞羽毛球馆 · 场景化再现';root.position.set(base[0],.246,base[1]);
 root.rotation.y=Math.atan2(lip[0]-base[0],lip[1]-base[1]);scene.add(root);
 const pair=(x,z)=>w.home(12.3-z,33.4-x);
 const point=(x,z,y=0)=>{const a=pair(x,z);return {x:a[0],y:root.position.y+y,z:a[1]}};
 const frame=(p)=>{const [u,v]=w.local(p.x,p.z);return {x:33.4-v,z:12.3-u}};
 const shade=0x13293b,teal=0x125363,cream=0xf3ede2,sky=0x269aa0,amber=0xe9a45a,wood=0xb68457,ink=0x142832;
 const {box,shrub,finish}=cluster(root);
 const wall=(x,z,X,Z,k='court-wall',r=.095)=>w.line(pair(x,z),pair(X,Z),k,r);
 const material=(c,opts={})=>new T.MeshBasicMaterial({color:c,toneMapped:false,...opts});
 const add=(geo,mat,x,y,z,a=0)=>{const q=new T.Mesh(geo,mat);q.position.set(x,y,z);q.rotation.y=a;root.add(q);return q};
 const lamp=material(0xfff5db);
 function paint(x,y,z,width,height,fn,a=0,sz=1024,alpha=false){
   const cv=document.createElement('canvas');cv.width=sz;cv.height=Math.max(48,Math.round(sz*height/width));
   const c=cv.getContext('2d');fn(c,cv.width,cv.height);
   const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
   const q=add(new T.PlaneGeometry(width,height),material(0xffffff,{map:t,transparent:alpha,depthWrite:!alpha,side:alpha?T.DoubleSide:T.FrontSide}),x,y,z,a);
   return {m:q,map:t,c};
 }
 function title(c,text,x,y,px,col,align='center'){
   c.font='900 '+px+'px "PingFang SC","Microsoft YaHei",sans-serif';
   c.textAlign=align;c.textBaseline='middle';c.fillStyle=col;c.fillText(text,x,y)
 }
 function crest(c,x,y,n){
   c.save();c.translate(x,y);c.scale(n,n);c.rotate(.38);
   c.fillStyle='#ffe59c';c.beginPath();c.arc(0,.26,.137,0,Math.PI*2);c.fill();
   for(let i=-2;i<=2;i++){
     c.save();c.rotate(i*.21);c.fillStyle=i===0?'#fff9eb':'#86eee0';
     c.beginPath();c.moveTo(-.022,.121);c.lineTo(-.077,-.295);c.lineTo(.0,-.42);c.lineTo(.077,-.295);c.lineTo(.022,.121);c.fill();c.restore()
   }
   c.restore()
 }
 const poster=(c,W,H)=>{
   const g=c.createLinearGradient(0,0,W,0);g.addColorStop(0,'#143646');g.addColorStop(1,'#126062');c.fillStyle=g;c.fillRect(0,0,W,H);
   crest(c,.148*W,.5*H,H*.91);
   title(c,'云 飞 羽 毛 球 馆',W*.572,H*.405,H*.421,'#fffdf2');
   title(c,'Y U N F E I    /    B A D M I N T O N     C L U B',W*.57,H*.771,H*.116,'#f4ca69');
 };
 // The entry and the centreline remain in the V7 block. The two flanking
 // training courts fit between the back-of-shop lane and the neighbouring trees.
 const half=13.0,steel=0x46535e,rail=0x687078,navy=0x17386c,blue=0x2453a0;
 const win=0x20384b, porcelain=0xe4e7e1, zinc=0xbac1bc;
 const marks=[-8.12,0,8.12], accessories=studio();
 let seed=17339;
 const rnd=()=>{seed=Math.imul(1664525,seed)+1013904223|0;return (seed>>>0)/4294967296};
 const stick=(p,q,width,colour=steel)=>accessories.rod(colour,p,q,width,width,6);
 const lit=[],lightBox=(p,a,b)=>{
   const g=new T.BoxGeometry(1.52,.062,.49);
   g.rotateX(a);g.rotateY(b);g.translate(...p);lit.push(g)
 };
 function shine(c,x,y,rx,ry,alpha){
  c.save();c.translate(x,y);c.scale(rx,ry);
  const g=c.createRadialGradient(0,0,.01,0,0,1);
  g.addColorStop(0,'rgba(240,250,255,'+alpha+')');g.addColorStop(1,'rgba(240,250,255,0)');
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
 }
 // Street elevation is the unaltered fictional entrance, not a surveyed facade.
 box(0,-.118,13.9,15.61,.21,5.83,0xb2b9b2);
 box(0,-.265,0,26.13,.512,22.15,0x969391);
 for(let j=0;j<7;j++)box(0,-.009,11.25+j*.85,15.51,.006,.025,0x8c9b99);
 for(const k of [-1,1]){
   wall(k*half,-11,k*half,11);
   box(k*4.6,1.5,11,6.36,3.05,.18,shade);
   wall(k*1.42,11,k*half,11,'window');
   box(k*4.62,1.68,11.11,6.19,2.16,.1,0x437485);
   for(let n=0;n<5;n++)box(k*(1.43+n*1.59),1.63,11.17,.087,2.76,.12,0x9fc4c0);
   box(k*1.36,1.49,11.13,.11,3.05,.17,amber);
   box(k*4.65,.44,11.15,5.5,.25,.12,0xa8cdc7);
   for(const x of [2.19,3.7,5.24,6.92])box(k*x,5.87,11.05,1.38,3.02,.14,teal);
   box(k*10.4,4.24,11,5.25,8.53,.2,zinc);
   box(k*10.42,1.98,11.115,5.15,1.34,.06,blue);
   paint(k*4.57,1.66,11.225,5.86,.76,(c,W,H)=>{
    c.fillStyle='#122e3b';c.fillRect(0,0,W,H);title(c,k<0?'成人双打   /   热身场':'球拍借用   /   饮水区',W*.5,H*.51,H*.46,'#f3f3d9');
   });
   box(k*3.59,.36,12.06,1.26,.72,.86,0x805e45);
   shrub(k*3.59,.91,12.06,.72,.56,.51,0x357852);
   wall(k*3.08,12.06,k*4.1,12.06,'planter',.44);
 }
 wall(-half,-11,half,-11);
 box(0,5.77,11,15.71,5.55,.2,teal);
 box(0,7.6,11.25,16,.24,.52,shade);
 for(let j=0;j<55;j++)box(-7.55+j*.28,6.32,11.2,.08,2.63,.15,0x349398);
 box(0,3.04,11.65,15.84,.14,1.82,shade);
 box(0,3.04,12.55,15.88,.115,.095,amber);
 add(new T.BoxGeometry(14.4,.047,.097),lamp,0,2.934,12.18);
 paint(0,4.46,11.31,12.3,2.21,poster);
 // Rolled sheet, whitewashed brick curb, alternating stained seams. The
 // highlights are baked into this reusable texture, no moving specular noise.
 function sheet(c,W,H){
  const g=c.createLinearGradient(0,0,0,H);
  for(const [k,t] of [[0,'#777f82'],[.14,'#adb2af'],[.54,'#c0c4c3'],[.55,'#ccd0cc'],[.551,'#3265a4'],[.68,'#174787'],[.857,'#173e78'],[.858,'#d4d4c8'],[.96,'#dee0d9'],[1,'#acb4ae']])g.addColorStop(k,t);
  c.fillStyle=g;c.fillRect(0,0,W,H);
  for(let i=0;i<134;i++){
    const w=W/134,x=i*w;
    c.fillStyle='rgba(4,21,39,'+(.09+rnd()*.09)+')';c.fillRect(x,0,w*.20,H*.857);
    c.fillStyle='#ecf8fc25';c.fillRect(x+w*.2,0,w*.145,H*.857);
    if(i%6===0){c.fillStyle='#14324736';c.fillRect(x,0,1.75,H*.857)}
  }
  for(let i=0;i<2800;i++){
    const x=rnd()*W,y=H*(.86+rnd()*.14);
    c.fillStyle=i%5?'#71645510':'#ffffef22';c.fillRect(x,y,rnd()*5,1+rnd()*3)
  }
  for(let i=0;i<80;i++){
    c.fillStyle='#474f4d24';c.fillRect(rnd()*W,H*.858,1+rnd()*2.5,rnd()*H*.086);
    c.fillStyle='#212c3918';c.fillRect(rnd()*W,H*.988,rnd()*40,-rnd()*8)
  }
  for(let i=0;i<5;i++)shine(c,(i+.46)*W/5,H*.52,W*.108,H*.36,.18);
 }
 const side=paint(-12.929,4.245,0,22,8.5,sheet,Math.PI/2,1536);
 const twin=side.m.clone();twin.rotation.y=-Math.PI/2;twin.position.x=12.929;root.add(twin);
 const end=add(new T.PlaneGeometry(26,8.5),side.m.material,0,4.245,-10.89);
 for(const k of [-1,1]){
   box(k*13.03,4.245,0,.16,8.5,22.2,0xb7c3c2);
   box(k*12.925,1.225,0,.13,.069,22,0xc9c4b7);
   box(k*12.923,.06,0,.17,.12,22,0x929b99);
   box(k*12.923,2.06,0,.12,.046,22,0x9faaba);
   for(const y of [3.82,5.24,6.69,8.12])box(k*12.883,y,0,.064,.055,22,steel);
   for(const z of [-10.75,-6.48,-2.16,2.16,6.48,10.75]){
     box(k*12.83,4.2,z,.17,8.4,.179,steel);
     box(k*12.74,4.2,z,.057,8.4,.22,rail);
   }
   for(const z of [-8.6,4.32]){
     for(const j of [-1,1])stick([k*12.75,1.36,z+j*2.07],[k*12.75,7.86,z-j*2.07],.036,rail)
   }
   for(const z of [-8.55,-.04,8.52]){
     const x=k*12.775,ww=z===-.04?3.84:3.57;
     box(x,1.973,z,.069,1.496,ww,0x263644);
     for(let i=0;i<4;i++)box(x-k*.047,1.98,z+(i-1.5)*ww*.25,.02,1.42,ww*.243,[0x3d565f,0x2a444c,0x283c48,0x3d4d54][i]);
     for(const h of [1.22,1.91,2.705])box(x-k*.108,h,z,.066,.048,ww+.08,zinc);
     for(let n=0;n<=22;n++)box(x-k*.106,1.96,z-ww/2+n*ww/22,.048,1.46,n%11?.017:.065,0x9cacae)
   }
   // Equipment rests on the wall, not in either walking lane.
   for(const z of [-6.5,-3.69,3.18,7.72]){
     const x=k*12.19;
     box(x,.455,z,.47,.073,1.81,porcelain);
     for(const s of [-1,1]){
       box(x,.23,z+s*.79,.427,.44,.066,zinc);box(x,.075,z+s*.79,.46,.068,.094,navy);
     }
     wall(x,z-.82,x,z+.82,'bench',.265)
   }
 }
 box(0,4.25,-11,26.18,8.51,.14,zinc);
 for(const z of [-10.91,10.903]){
  for(let i=-3;i<=3;i++){
   const x=i*4.31;box(x,6.08,z>0?10.83:-10.786,.112,4.97,.137,steel);
   box(x,8.77,z,.074,1.9*(1-Math.min(.98,Math.abs(x)/13)),.072,steel);
  }
  for(const y of [5.52,7.3,8.11])box(0,y,z>0?10.831:-10.746,25.95,.06,.081,steel);
  for(const k of [-1,1]){
   box(k*6.5,8.285,z,13.05,1.51,.131,0x9ea7a5,0,-k*.102);
   for(const i of [-1,1])stick([k*(8.68+(i===1?0:4)),3.88,Math.sign(z)*10.68],[k*(8.68+(i===1?4:0)),8.29,Math.sign(z)*10.68],.031);
  }
 }
 // Shallow ridge and exposed paired steel bottom chords. No opaque ceiling slab.
 const ridge=x=>9.86-.105*Math.abs(x);
 for(const k of [-1,1]){
  box(k*6.55,9.265,0,13.32,.185,22.37,0x9ca6a7,0,-k*.1048);
  for(let i=1;i<=58;i++){
    const x=13*i/58;
    box(k*x,ridge(x)-.04,0,.024,.048,22.23,i%6?0x879190:0x505e64)
  }
 }
 for(const z of [-10.67,-6.46,-2.17,2.17,6.46,10.67]){
   for(const k of [-1,1]){
     box(k*6.46,9.014,z,13.09,.091,.096,steel,0,-k*.1048);
     box(k*6.46,8.4,z,13.09,.105,.114,steel,0,-k*.1048);
     for(let i=0;i<16;i++){
       const x=i*.808;
       stick([k*x,ridge(x)-(i%2?.83:.18),z],[k*(x+.808),ridge(x+.808)-(i%2?.18:.83),z],.036);
     }
     stick([k*12.72,6.69,z],[k*10.63,7.91,z],.064);
   }
 }
 // Angled LED battens run along the sides of each court, away from the serve.
 for(const x of [-12.11,-4.062,4.062,12.11]){
   box(x,Math.abs(x)>8?5.45:6.44,0,.058,.063,20.15,steel);
   for(let i=-2;i<=2;i++){
    const z=i*4.14,side=Math.sign(x),height=Math.abs(x)>8?5.24:6.21;
    for(const d of [-.49,.49])stick([x,height+.07,z+d],[x,ridge(x)-.55,z+d],.014);
    box(x,height+.15,z,.31,.103,1.57,steel);
    lightBox([x,height,z],side*.73,Math.PI/2);
   }
 }
 for(let i=-5;i<=5;i++){
   const x=i*2.24;
   stick([x,5.43,-10.24],[x,6.1,-10.71],.018);
   lightBox([x,5.46,-10.22],-.88,0)
 }
 const fixtures=new T.Mesh(mergeGeometries(lit,false),material(0xfffdf5));
 root.add(fixtures);lit.forEach(g=>g.dispose());
 // Floor is one continuous UV space so the court stripes cannot z-fight.
 const deck=paint(0,.002,0,26,22,(c,W,H)=>{
   c.fillStyle='#205ea5';c.fillRect(0,0,W,H);
   c.save();c.scale(W/26,H/22);c.translate(13,11);
   for(let i=-5;i<6;i++){
    c.fillStyle=i%2?'#2a73af':'#216bac';c.fillRect(-13,i*2,26,1.996)
   }
   for(const x of marks){
    c.save();c.translate(x,0);
    c.fillStyle='#296747';c.fillRect(-3.84,-8.15,7.68,16.30);
    c.fillStyle='#458e69';c.fillRect(-3.81,-8.116,7.62,16.23);
    const g=c.createLinearGradient(0,-8,0,8);
    for(const [t,v] of [[0,'#327652'],[.2,'#45936c'],[.5,'#528f68'],[.74,'#378058'],[1,'#3f8563']])g.addColorStop(t,v);
    c.fillStyle=g;c.fillRect(-3.8,-8.10,7.6,16.20);
    for(const s of [-1,1]){
      c.fillStyle='#1735291f';c.fillRect(s*1.905,-8,.013,16);c.fillRect(s*3.796,-8.1,.02,16.2);
    }
    c.lineWidth=.041;c.strokeStyle='#f3f3de';c.strokeRect(-3.05,-6.7,6.1,13.4);c.fillStyle='#f3f3de';
    for(const s of [-1,1]){
      c.fillRect(s*2.59-.021,-6.7,.042,13.4);
      for(const z of [1.98,5.93])c.fillRect(-3.05,s*z-.021,6.1,.042);
      c.fillRect(-.021,s>0?1.98:-6.7,.042,4.72);
      c.fillRect(s*1.14-.021,6.54,.042,.11);
    }
    c.fillStyle='#30493f15';c.fillRect(-3.82,0,7.64,.078);
    c.restore()
   }
   c.fillStyle='#a23e84';c.fillRect(3.84,-8.1,.438,16.2);
   for(const x of [-11.96,-4.28,-3.83,3.83,4.28,11.96]){
     c.fillStyle='#193f533d';c.fillRect(x-.01,-8.12,.02,16.24)
   }
   for(let i=0;i<970;i++){
    const x=(rnd()-.5)*24,z=(rnd()-.5)*16;
    c.strokeStyle=i%3?'#f7f7ec17':'#09322910';c.lineWidth=.005+rnd()*.009;
    c.beginPath();c.arc(x,z,.013+rnd()*.112,i,i+.65+rnd()*2);c.stroke();
   }
   for(const x of [-11.67,-3.95,3.95,11.67]){
     for(let n=-2;n<=2;n++)shine(c,x,n*3.85,2.83,2.21,.154);
   }
   // Footprint and furniture shadows are static; player shadow is live.
   function dark(x,z,rx,rz,a){
     c.save();c.translate(x,z);c.scale(rx,rz);
     const g=c.createRadialGradient(0,0,.03,0,0,1);g.addColorStop(0,'rgba(6,18,35,'+a+')');g.addColorStop(1,'rgba(6,18,35,0)');
     c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
   }
   for(const k of [-1,1]){
    for(const x of marks)dark(x+k*3.36,.041,.65,.28,.42);
    for(const z of [-6.5,-3.69,3.18,7.72])dark(k*12.19,z,.72,1.69,.53);
    dark(k*12.65,0,.8,17,.31);
   }
   for(const x of [-9.37,-2.2,1.62,4.34,9.18])dark(x,-9.42,2.3,1.08,.49);
   dark(0,-10.16,22,1.86,.56);dark(8.5,10.77,6,1.38,.4);dark(-8.5,10.77,6,1.38,.4);
   c.restore();
   const image=c.getImageData(0,0,W,H),arr=image.data;
   for(let i=0;i<arr.length;i+=4){
    const sc=(rnd()+rnd()-1)*10;arr[i]+=sc;arr[i+1]+=sc;arr[i+2]+=sc
   }
   c.putImageData(image,0,0)
 },0,2048);
 deck.m.rotation.x=-Math.PI/2;
 // White binding has a subtle dip at the centre. The closely woven grid is
 // mipmapped and double-sided so the playable reverse view is equally legible.
 const mesh=paint(0,1.144,0,6.21,.76,(c,W,H)=>{
   c.fillStyle='#080e184a';c.fillRect(0,0,W,H);
   c.fillStyle='#141e2ae0';
   for(let i=0;i<W;i+=4.8)c.fillRect(i,0,.93,H);
   for(let i=0;i<H;i+=4.8)c.fillRect(0,i,W,.93);
   c.fillStyle='#f4f3e7';c.fillRect(0,0,W,8);
   c.fillStyle='#15202d';c.fillRect(0,H-2.5,W,2.5)
 },0,1536,true);
 mesh.m.geometry.dispose();mesh.m.geometry=new T.PlaneGeometry(6.21,.76,28,2);
 const netPos=mesh.m.geometry.attributes.position;
 for(let j=0;j<netPos.count;j++)netPos.setY(j,netPos.getY(j)+.031*(netPos.getX(j)/3.11)**2);
 const card=(n,x,y,z)=>{
    const sign=paint(x,y,z,.355,.259,(c,W,H)=>{
     c.fillStyle='#fbf9ec';c.fillRect(0,0,W,H);c.lineWidth=4;c.strokeStyle='#176846';c.strokeRect(4,4,W-8,H-8);
     title(c,n,W*.49,H*.5,H*.81,'#0e713c');
    },-.046,192);
    sign.m.rotation.z=.11;sign.m.material.side=T.DoubleSide;
    stick([x-.073,y+.09,z],[x-.073,.78,z],.005);
    stick([x+.073,y+.106,z],[x+.073,.78,z],.005);
 };
 for(const x of marks){
   if(x){const m=mesh.m.clone();m.position.x=x;root.add(m)}
   for(const s of [-1,1]){
     const p=x+s*3.112;
     box(p,.78,0,.054,1.556,.071,0xf7d440);
     box(p,.133,0,.09,.26,.093,navy);box(p,1.34,0,.065,.04,.08,ink);
     box(p,1.572,0,.072,.074,.078,0xffd32e);
     box(p+s*.195,.077,0,.45,.107,.125,navy);
     box(p+s*.397,.111,0,.098,.146,.47,navy);
     for(const r of [-1,1])accessories.cyl(ink,p+s*.403,.056,r*.183,.046,.046,.046,0,Math.PI/2);
     wall(p,0,p+s*.406,0,'court-net',.082);wall(p+s*.395,-.18,p+s*.395,.18,'court-net',.062);
   }
   for(let n=-6;n<6;n++){
      const y=t=>1.511+.03*(t/6)**2;
      box(x+(n+.5)*.518,(y(n)+y(n+1))*.5,0,.521,.044,.029,0xfff7dc,0,Math.atan2(y(n+1)-y(n),.518));
   }
   wall(x-3.13,0,x+3.13,0,'court-net',.046)
 }
 card('9',-5.27,.636,.014);card('10',2.846,.636,.014);
 // Taut indigo wind curtains above the blue aisles; slight scalloping between
 // cables gives a changing highlight from the club doors and the far baseline.
 function drape(x,z,length,y,h,angle=0){
   const g=new T.PlaneGeometry(length,h,96,8),pos=g.attributes.position;
   for(let i=0;i<pos.count;i++){
    const u=pos.getX(i),v=pos.getY(i),k=.5-v/h;
    pos.setZ(i,.052*Math.sin(u*2.7+k)+.019*Math.sin(12.9*u)+.14*Math.cos(u*.74)*k);
    pos.setY(i,v-.14*Math.cos(u*1.44)*(.28+.52*k));
   }
   g.computeVertexNormals();const mat=curtain.m.material;
   const m=add(g,mat,x,y,z,angle);m.name='分场挡风幕';
   const h0=y+h/2+.065;stick([x-length*.5*Math.cos(angle),h0,z+length*.5*Math.sin(angle)],[x+length*.5*Math.cos(angle),h0,z-length*.5*Math.sin(angle)],.014);
   for(const a of [-.46,-.22,0,.22,.46]){
      const dx=x+a*length*Math.cos(angle),dz=z-a*length*Math.sin(angle);
      stick([dx,h0,dz],[dx,ridge(dx)-.59,dz],.01)
   }
 }
 const curtain=paint(0,0,0,12,1.8,(c,W,H)=>{
   const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#293d88');g.addColorStop(.43,'#555da7');g.addColorStop(1,'#363b8f');
   c.fillStyle=g;c.fillRect(0,0,W,H);
   for(let i=0;i<38;i++)shine(c,rnd()*W,rnd()*H,24+rnd()*55,H*.92,rnd()*.138);
   for(let i=0;i<W;i+=7){c.fillStyle='rgba(19,28,82,'+(.016+rnd()*.04)+')';c.fillRect(i,0,3,H)}
   c.fillStyle='#d6e6f23e';c.fillRect(0,1,W,2);c.fillRect(0,H-4,W,1.8);
 },0,1024);
 curtain.m.removeFromParent();curtain.m.geometry.dispose();curtain.m.material.side=T.DoubleSide;
 for(const x of [-4.06,4.06])drape(x,.73,14.65,4.48,1.75,Math.PI/2);
 for(const x of [-8.12,8.12])drape(x,8.64,7.47,4.48,1.73);
 // Service block and equipment counter. Lettering is drawn from scratch;
 // there are no reference photos, promotional boards or personal details.
 const ivory=0xe0e2dc,dark=0x3a2a28,windowBlue=0x344553;
 box(-2.1,1.31,-10.215,18.64,2.62,1.25,ivory);
 wall(-11.42,-10.21,7.23,-10.21,'counter',.62);
 box(-2.1,2.61,-10.17,18.83,.14,1.52,porcelain);
 box(-2.1,3.413,-9.622,18.61,1.572,.143,ink);
 paint(-2.1,3.414,-9.535,18.59,1.559,(c,W,H)=>{
   const g=c.createLinearGradient(0,H,W,0);
   g.addColorStop(0,'#1b1937');g.addColorStop(.43,'#24224b');g.addColorStop(.65,'#1b3e87');g.addColorStop(1,'#098dd3');
   c.fillStyle=g;c.fillRect(0,0,W,H);
   for(let i=0;i<3;i++){
     c.beginPath();c.moveTo(W*.12,H);c.bezierCurveTo(W*.38,H*(1.14-i*.17),W*.7,H*(.4+i*.084),W,H*.98);
     c.lineWidth=1+i*1.2;c.strokeStyle=['#ef845745','#63bff43d','#eef5ff34'][i];c.stroke()
   }
   for(let i=0;i<330;i++){
     const x=rnd()*W,y=H*(.84+.08*Math.sin(9*x/W)+rnd()*.146);
     c.fillStyle=i%7?'#ffe1aa55':'#ec783aad';c.fillRect(x,y,rnd()*3.2,1.24)
   }
   for(let i=0;i<4;i++)shine(c,(i+.44)*W*.25,H*.07,W*.055,H*.79,.23);
   title(c,'云  飞  羽  排',W*.635,H*.399,H*.49,'#f9faff');
   title(c,'BADMINTON & AIR VOLLEYBALL',W*.635,H*.787,H*.147,'#e4efff');
 },0,2048);
 for(const x of [-9.54,-5.45,-.15,3.26]){
   const d=x===-.15?4.34:2.68;
   box(x,1.42,-9.539,d,1.43,.09,windowBlue);
   box(x,1.431,-9.482,d-.115,1.322,.042,0x415965);
   box(x,1.58,-9.453,.055,1.679,.075,porcelain);
   for(const j of [-1,1])box(x+d*j*.5,1.48,-9.454,.079,1.718,.113,ivory);
   for(const y of [.734,2.139])box(x,y,-9.407,d+.12,.083,.28,porcelain);
   if(x===-.15||x===3.26){
     for(let i=0;i<10;i++){
       const a=x+(i-4.5)*d*.087,h=.14+.164*rnd();
       accessories.cyl([0x869eab,0xdd4b34,0x3d6484,0xccc7ab,0x4d8658][i%5],a,.78+h/2,-9.363,.056,h);
       accessories.cyl(cream,a,.791+h,-9.363,.047,.045)
     }
     box(x,1.384,-9.337,d-.1,.048,.227,zinc);
     for(let j=0;j<6;j++)box(x+(.5+j-3)*d/6.8,1.50,-9.331,d/8,.154,.114,[blue,0xf3b645,ink][j%3]);
   }
 }
 paint(3.526,2.365,-9.344,3.22,.449,(c,W,H)=>{
   c.fillStyle='#143460';c.fillRect(0,0,W,H);
   c.fillStyle='#44845b';c.fillRect(0,H*.85,W,H*.15);title(c,'装 备 补 给 区',W*.5,H*.47,H*.649,'#edf7f3');
 },0,512);
 for(const x of [-3.25,6.04]){
    box(x,1.135,-9.476,1.18,2.27,.129,dark);
    box(x,1.081,-9.382,.975,2.1,.064,0x653e30);
    for(const y of [.54,1.592]){
       box(x,y,-9.332,.836,.882,.035,0x593527);
       box(x,y,-9.308,.748,.807,.026,0x6a4730)
    }
    box(x+.386,1.06,-9.244,.043,.26,.062,0xc1935d);
    wall(x-.43,-9.41,x+.43,-9.41,'counter',.147)
 }
 // Yellow modular seats; equipment is kept off the main path.
 for(const [start,n] of [[-10.13,4],[-1.82,6]]){
   for(let j=0;j<n;j++){
     const x=start+.697*j;
     box(x,.227,-8.96,.684,.36,.683,0xda881f);
     box(x,.44,-8.91,.678,.122,.649,0xffbf36);
     box(x,.677,-9.215,.698,.584,.161,0xf1ad26);
     for(const dx of [-.24,.24])box(x+dx,.05,-8.753,.054,.095,.046,ink);
   }
   wall(start-.23,-8.937,start+(n-1)*.697+.23,-8.937,'bench',.367)
 }
 // Wire cage, axle, angled propeller blades, rubber feet.
 function fan(x,z,a){
   const at=(i,y,q)=>[x+i*Math.cos(a)+q*Math.sin(a),y,z-i*Math.sin(a)+q*Math.cos(a)];
   const rod=(i,j,r,c)=>stick(at(...i),at(...j),r,c);
   for(const r of [.148,.259,.336,.414,.445]){
     for(let n=0;n<32;n++){
       const point=t=>[r*Math.cos(t),.786+r*Math.sin(t),.106-.118*r];
       rod(point(n*Math.PI/16),point((n+1)*Math.PI/16),r>.42?.012:.005,ink)
     }
   }
   for(let n=0;n<24;n++){
     const t=n*Math.PI/12;rod([0,.786,.113],[.438*Math.cos(t),.786+.438*Math.sin(t),.054],.0047,ink)
   }
   for(let i=0;i<4;i++){
     const t=i*Math.PI/2+.3;
     accessories.oval(0x465262,...at(.216*Math.cos(t),.786+.216*Math.sin(t),-.006),.183,.078,.023,0,a,t+.24)
   }
   accessories.oval(ink,...at(0,.786,.112),.088,.087,.048,0,a);
   for(const k of [-1,1]){
      rod([k*.348,.065,0],[k*.446,.79,0],.024,ink);
      rod([k*.348,.052,-.259],[k*.348,.052,.24],.033,ink)
   }
   rod([-.347,.063,0],[.347,.063,0],.022,ink);
   w.post(...pair(x,z),.41,'fan')
 }
 fan(5.028,8.145,-2.59);fan(-10.937,-8.545,1.11);fan(11.84,-7.44,-1.02);
 function basket(x,z){
   box(x,.217,z,.716,.41,.49,0xb24267);
   for(const k of [-1,1]){
     box(x+k*.354,.408,z,.046,.067,.52,0xe2bcc0);
     box(x,.408,z+k*.248,.753,.064,.03,0xe6ced1);
   }
   for(let i=0;i<6;i++)box(x-.269+i*.11,.235,z+.251,.037,.144,.015,0x6d3253);
   wall(x-.13,z,x+.13,z,'basket',.276)
 }
 basket(9.86,-5.45);
 for(let j=0;j<68;j++){
    const x=j<12?9.86+(rnd()-.5)*.59:7.89+(rnd()-.5)*5.82;
    const z=j<12?-5.45+(rnd()-.5)*.4:-4.7+(rnd()-.5)*4.51;
    const a=rnd()*Math.PI*2,h=j<12?.43+rnd()*.067:.025;
    const r=[x,h,z],s=[x+.065*Math.cos(a),h+.01,z+.065*Math.sin(a)];
    accessories.rod(0xf5f4e1,r,s,.013,.034,7);
    accessories.oval(0xfefcee,x,h,z,.016,.016,.016);
 }
 for(const k of [-1,1]){
   const light=new T.PointLight(0xfff7e8,42,12.1,1.78);light.position.set(k*1.8,5.66,k*3.56);root.add(light)
 }
 finish();const equipment=accessories.mesh();equipment.castShadow=false;root.add(equipment);
 const mark=new T.Mesh(new T.OctahedronGeometry(.168),material(0xffce62));
 mark.visible=false;root.add(mark);
 return {root,mark,point,frame,entry:point(0,13.22),lobby:point(0,9.15),coach:point(1.68,8.12),heading:root.rotation.y,mesh};
}

