import * as T from 'three';
import {cluster} from './streetscape.js';
// Reference 08 confirms the orange front & blue canopy. Both interiors and the
// extra noodle counter are invented playable sets, not copies of private rooms.
export function rooms(parent,w,sign){
  const {box,shrub,finish}=cluster(parent);
  const ink=0x333837,warm=0xd6be9d,teal=0x276769,oak=0xbb8556;
  const solid=(x,y,z,a,b,c,col,kind)=>{box(x,y,z,a,b,c,col);w.rect(x,z,a,c,kind);};
  function panel(x,y,z,width,height,label,bg,fg,rotation=0){
    const tex=sign(label,bg,fg,null,768,200,70);
    tex.repeat.x=-1;tex.offset.x=1;
    const mesh=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:tex,toneMapped:false}));
    mesh.rotation.y=rotation;mesh.position.set(x,y,z);parent.add(mesh);
  }
  const glass=new T.MeshStandardMaterial({color:0x87bad2,roughness:.18,metalness:.15,opacity:.20,transparent:true,depthWrite:false,side:T.DoubleSide});
  for(const [l,r,door,d,trim] of [[2.7,10.3,5.35,6.4,ink],[11,19,15,7,teal]]){
    const z=(l+r)/2,food=l===11;
    box(d/2,.1,z,d,.02,r-l,food?0xd8bd93:0xe3dfd1);
    box(d/2,3.22,z,d,.21,r-l,0xe3dbc7);
    box(d/2,food?3.93:4.29,z,d,food?1.32:2.23,r-l,food?0xd1b78f:0xe3cbb0);
    for(const end of [l,r]){
      solid(d/2,1.58,end,d,3.15,.16,warm,'wall');
      box(d/2,.54,end+(end===l?.09:-.09),d,.87,.04,trim);
    }
    solid(d,1.57,z,.18,3.14,r-l,warm,'wall');
    for(const [a,b] of [[l,door-.90],[door+.90,r]]){
      const mid=(a+b)/2;
      solid(0,.28,mid,.18,.52,b-a,trim,'window');
      box(0,2.76,mid,.17,.6,b-a,trim);
      for(const q of [a,b,mid])box(0,1.53,q,.16,2.9,.088,trim);
      const pane=new T.Mesh(new T.PlaneGeometry(b-a,2.2),glass);
      pane.rotation.y=-Math.PI/2;pane.position.set(0,1.46,mid);parent.add(pane);
    }
    box(0,2.82,door,.24,.6,1.84,trim);
    panel(-.13,2.8,door,1.62,.39,food?'堂 食  ·  入 口':'欢 迎 光 临',food?'#265956':'#ba4b2a','#fff6c9',-Math.PI/2);
    for(let i=.8;i<d;i+=.8)box(i,.112,z,.012,.003,r-l,0xa09682);
    for(let i=l+.8;i<r;i+=.8)box(d/2,.112,i,d,.003,.012,0xa09682);
    for(let i=l+1.6;i<r;i+=2.25){
      box(d/2,3.08,i,2.8,.058,.26,0xfff0bb);
      const lamp=new T.Mesh(new T.BoxGeometry(2.67,.05,.19),new T.MeshBasicMaterial({color:0xfff2d1}));
      lamp.position.set(d/2,3.04,i);parent.add(lamp);
    }
    const light=new T.PointLight(food?0xffd38e:0xffefce,18,6.5,1.7);
    light.position.set(3.1,2.8,door);parent.add(light);
  }
  // Real aisle widths: main facing door, cold case in back, till and product racks.
  solid(3.73,.57,3.95,1.02,.94,2.15,0xb55731);
  box(3.73,1.09,3.95,1.08,.075,2.21,0xe5d7ba);
  box(3.71,1.29,3.89,.19,.33,.42,ink);box(3.603,1.32,3.89,.018,.23,.34,0x83b19e);
  panel(3.19,.68,3.95,1.60,.41,'收银台 · 结账','#bc3b28','#fffef2',-Math.PI/2);
  panel(6.29,2.72,5.5,4.4,.56,'冷 饮   ·   凉 茶   ·   酸 嘢','#185976','#fffce0',-Math.PI/2);
  const packs=[0xe0a143,0xb43428,0x307769,0x4477aa,0xffdb88,0xfff6df,0x97634d];
  for(const [x,z,len,height] of [[5.82,6.72,5.2,1.98],[3.44,7.86,2.62,1.47],[1.17,8.28,2.7,1.6]]){
    solid(x,.56,z,.71,.92,len,0x546266);
    box(x+.28,height/2+.1,z,.08,height,len,0x344544);
    for(let k=0;k<height-.1;k+=.4){
      box(x,k+.17,z,.79,.057,len,0xe5d8bf);
      for(let j=0;j<Math.floor(len/.21);j++){
        const col=packs[(j+Math.floor(k*10))%packs.length],p=z-len/2+.14+j*.21;
        box(x-.18,k+.35,p,.24,.30,.163,col);
        box(x-.303,k+.37,p,.008,.061,.14,0xffecce);
      }
    }
  }
  // Guard booth, parked scooter silhouettes, threshold poles.
  w.rect(1.2,0,2.7,2.7,'booth');
  w.rect(-1.35,-6.52,1.5,4.45,'scooters');w.rect(-2.45,.45,3.8,.87,'hedge');
  w.rect(-.8,.1,.18,3.4,'gate');
  for(const f of [3.2,6.5,9.8])w.post(...w.home(-2.35,f),.065,'pole');
  // Bay-side noodle bar: timber frames, tiled counter, menu and service bowls.
  panel(-.12,3.78,15,7.66,1.21,'湾 口 海 鲜 粉  ·  鲜 煮','#155354','#fff1bb',-Math.PI/2);
  box(-.055,3.81,15,.12,1.39,7.91,oak);
  box(-.65,2.95,15,1.5,.12,8.10,teal);
  solid(5.12,.61,15.7,.99,.98,5.93,teal);
  box(5.12,1.13,15.7,1.16,.13,6.04,0xd7c39c);
  panel(6.88,2.10,15.17,5.22,1.12,'白灼虾    花甲粉    鲜鱼粥\n柠檬茶    海鸭蛋    糖水','#243d38','#ffedc5',-Math.PI/2);
  for(const z of [12.56,17.55]){
    solid(2.49,.78,z,1.25,.098,1.32,oak);
    box(2.49,.48,z,.19,.7,.19,ink);
    for(const x of [1.38,3.61]){
      solid(x,.53,z,.54,.1,.53,0xab5936);
      box(x,.31,z,.21,.42,.21,ink);
      box(x+(x>2?.27:-.27),.79,z,.08,.69,.52,0x895533);
    }
    box(2.35,.96,z-.38,.20,.26,.16,0xb84924);
    box(2.60,.96,z-.38,.16,.26,.16,0x5c492d);
  }
  for(let i=0;i<6;i++){
    const bowl=new T.Mesh(new T.CylinderGeometry(.19,.09,.13,10),new T.MeshStandardMaterial({color:0xeee4ca}));
    bowl.position.set(4.93,1.26,13.25+i*.69);parent.add(bowl);
  }
  // Hand-painted displays and interior contact shading. Local -X faces the customer.
  function art(x,y,z,width,height,paint,angle=-Math.PI/2){
    const canvas=document.createElement('canvas');
    canvas.width=height>width?256:height<.1?2048:1024;canvas.height=Math.min(1024,Math.max(height<.1?35:144,Math.round(canvas.width*height/width)));
    const c=canvas.getContext('2d');paint(c,canvas.width,canvas.height);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    // Unmirror the glyphs on every product, receipt, mat and painting without
    // reversing wall normals, which must still face visitors inside the room.
    map.repeat.x=-1;map.offset.x=1;
    const m=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map,toneMapped:false}));
    m.rotation.y=angle;m.position.set(x,y,z);parent.add(m);return m
  }
  function floorArt(x,z,w,d,paint){
    const m=art(x,.116,z,w,d,paint,0);m.rotation.x=-Math.PI/2;
    const tex=m.material.map;tex.repeat.set(1,-1);tex.offset.set(0,1);
    return m;
  }
  const cloth=(c,W,H)=>{
   c.fillStyle='#20464a';c.fillRect(0,0,W,H);
   for(let y=0;y<H;y+=6){c.fillStyle='#274d52';c.fillRect(0,y,W,2)}
   c.strokeStyle='#e3bd7a';c.lineWidth=4;c.strokeRect(18,18,W-36,H-36);
   c.textAlign='center';c.fillStyle='#f2e4b7';c.font='bold 82px sans-serif';c.fillText('欢 迎 光 临',W/2,H/2+30);
  }
  for(const z of [5.35,15])floorArt(.52,z,.87,1.7,(c,W,H)=>{c.translate(W,0);c.rotate(Math.PI/2);cloth(c,H,W)});
  // Ceramic bowls, fresh lime, herb and shrimp; chopstick crocks and condiment sets.
  for(let i=0;i<6;i++){
   const z=13.25+i*.69;
   box(4.93,1.20,z,.47,.016,.55,0x87623a);
   shrub(4.93,1.31,z,.169,.024,.169,0xce8d3e);
   for(let j=0;j<5;j++)shrub(4.93+.068*Math.sin(j*2),1.333,z+.091*Math.cos(j*2),.041,.018,.035,j%2?0x74ae45:0xe78d4a);
   for(let j=0;j<2;j++)box(4.755,1.23,z+.025*j,.013,.019,.395,0x4c3021);
  }
  for(const z of [12.56,17.55]){
    box(2.81,.97,z-.38,.18,.28,.17,0x285451);
    for(let k=0;k<6;k++)box(2.81+.062*Math.sin(k),1.16,z-.38+.052*Math.cos(k),.014,.36,.014,0xa8683d,0,.081*(k-2));
    box(2.45,.916,z+.41,.34,.18,.19,0xd1bf90);
    box(2.45,1.04,z+.41,.21,.11,.023,0xfff8ee);
    box(2.49,2.66,z,.022,.94,.022,0x212e2b);
    for(let j=0;j<5;j++)box(2.49,2.21+.045*j,z,.43-.05*j,.048,.43-.05*j,0x235857);
    box(2.49,2.171,z,.36,.032,.36,0xffdb88);
    const lamp=new T.PointLight(0xffb864,2.6,2.75,2);lamp.position.set(2.49,2.06,z);parent.add(lamp);
  }
  for(let j=0;j<30;j++)box(4.612,.595,12.85+j*.196,.03,.91,.159,0x397874);
  box(4.568,.198,15.7,.066,.115,5.94,0x674e31);
  box(4.54,1.049,15.7,.047,.045,5.95,0xd89858);
  for(const z of [11.11,18.89]){
    for(let j=0;j<24;j++)box(.20+j*.271,.64,z,.23,1.04,.04,0x8c5d41);
    box(3.5,1.19,z,6.94,.075,.087,0xb68555);
  }
  art(2.8,2.05,11.15,3.65,1.38,(c,W,H)=>{
    const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#d09761');g.addColorStop(.6,'#ffd395');g.addColorStop(1,'#ffe0ae');
    c.fillStyle=g;c.fillRect(0,0,W,H);c.fillStyle='#ffedb1';c.beginPath();c.arc(742,195,89,0,7);c.fill();
    for(let i=0;i<4;i++){
     c.fillStyle=['#916c54','#345b62','#246474','#0d3c4a'][i];c.beginPath();c.moveTo(0,H);
     for(let x=0;x<W+10;x+=5)c.lineTo(x,204+i*45+Math.sin(x/65+i*3)*11+Math.sin(x/125+i*2)*31);
     c.lineTo(W,H);c.fill();
    }
    c.fillStyle='#f7c783';for(let i=0;i<30;i++)c.fillRect(730+Math.sin(89*i)*45,240+i*5,45*Math.sin(i),2);
    c.font='bold 64px serif';c.fillStyle='#233a40';c.fillText('西湾 · 暮色',64,115);
    c.strokeStyle='#604838';c.lineWidth=24;c.strokeRect(0,0,W,H);
  },0);
  // Register, paper rolls, POS receipt, spice jars, shelf price strips.
  const leaf=(x,y,z)=>{
    box(x,y,z,.195,.22,.19,0xae5539);
    for(let j=0;j<9;j++)shrub(x+.125*Math.sin(j*2),y+.20+.075*Math.sin(j),z+.118*Math.cos(j*2),.081,.15,.079,j%2?0x528638:0x3c733d);
  };
  leaf(3.6,1.24,3.14);leaf(5.21,1.305,18.34);
  box(3.65,1.147,3.89,.26,.04,.32,0x343538);
  box(3.65,1.21,3.89,.067,.17,.084,0x5e5752);
  const display=art(3.592,1.318,3.89,.356,.211,(c,W,H)=>{
    c.fillStyle='#163236';c.fillRect(0,0,W,H);
    c.fillStyle='#afebd1';c.font='bold 117px sans-serif';c.fillText('表妹便利店',70,152);
    c.font='213px monospace';c.fillText('¥ 0.00',80,457);
  });
  for(let j=0;j<5;j++){
   const z=4.54+j*.098;
   box(3.45,1.223,z,.16,.19,.089,[0xb8673b,0xe1a835,0x578d86][j%3]);
   box(3.45,1.343,z,.129,.05,.072,0xede1b8);
   box(3.364,1.232,z,.014,.06,.065,0xffe3a2);
  }
  for(let i=0;i<3;i++){
    const [x,z,len,height]=[[5.82,6.72,5.2,1.98],[3.44,7.86,2.62,1.47],[1.17,8.28,2.7,1.6]][i];
    for(let k=0;k<height-.1;k+=.4){
      // One atlas strip per row: original packaging illustrations and folded seams.
      const packs=Math.floor(len/.21),stride=.21;
      art(x-.314,k+.349,z-len*.5+.14+(packs-1)*stride*.5,packs*stride,.30,(c,W,H)=>{
        const palette=['#bd3d30','#f1ab39','#285651','#297884','#cc6949','#377256','#d69d46'];
        c.clearRect(0,0,W,H);
        for(let j=0;j<packs;j++){
          c.save();c.translate(j*W/packs,0);c.scale(W/packs/100,H/160);
          const id=(i+Math.floor(j/3)+Math.floor(k*13))%7;
          c.fillStyle=palette[id];c.fillRect(1,0,98,160);
          c.fillStyle='#fff4d4';c.fillRect(3,9,94,3);c.fillRect(3,141,94,4);
          c.fillStyle='#ffce71';c.beginPath();c.arc(48,100,23,0,7);c.fill();
          c.fillStyle='#fff1dd';c.beginPath();c.arc(38,96,14,0,7);c.fill();
          c.fillStyle='#325641';c.beginPath();c.ellipse(56,80,15,6,-.8,0,7);c.fill();
          c.fillStyle='#fffbe5';c.textAlign='center';c.font='bold 27px sans-serif';
          c.fillText(['凉茶','青柠','乌龙','海盐','芒果','香柚','椰乳'][id],50,48);
          c.font='bold 11px sans-serif';c.fillText('XI WAN',50,64);
          const g=c.createLinearGradient(0,0,97,0);
          g.addColorStop(0,'#141d3055');g.addColorStop(.15,'#fff3');g.addColorStop(.67,'#fff0');g.addColorStop(1,'#14182066');
          c.fillStyle=g;c.fillRect(1,0,98,160);c.restore();
        }
      });
      art(x-.401,k+.167,z,len,.065,(c,W,H)=>{
        c.fillStyle='#d59032';c.fillRect(0,0,W,H);
        for(let a=5;a<W;a+=Math.floor(W/Math.floor(packs/2))){
          c.fillStyle='#f8e5b6';c.fillRect(a,2,Math.round(W/Math.floor(packs/2))*.84,H-4);c.fillStyle='#8f3325';c.font='bold '+Math.round(H*.64)+'px sans-serif';c.fillText('¥'+((a+i+Math.round(k*5))%7+2)+'.00',a+9,H*.75);

        }
      });
    }
  }
  for(const [x,z,b,d] of [[3.73,3.95,1.02,2.15],[5.12,15.7,.99,5.93],[5.82,6.72,.71,5.2],[3.44,7.86,.71,2.62],[1.17,8.28,.71,2.7],[2.49,12.56,1.4,1.32],[2.49,17.55,1.4,1.32]]){
    const m=floorArt(x,z,b+.46,d+.46,(c,W,H)=>{
      c.clearRect(0,0,W,H);for(let i=0;i<15;i++){
       const k=i*W*.012;c.fillStyle='rgba(36,20,12,.047)';c.fillRect(k,k,W-2*k,H-2*k);
      }
    });m.material.transparent=true;m.material.depthWrite=false;
  }
  finish();
}

