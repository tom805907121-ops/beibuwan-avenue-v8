import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// All imagery here is procedurally painted. No copies of the location photographs.
function canvas(w,h){
  const c=document.createElement('canvas'); c.width=w; c.height=h;
  return c.getContext('2d',{willReadFrequently:true});
}
function texture(ctx,repeat=false){
  const t=new T.CanvasTexture(ctx.canvas);
  t.colorSpace=T.SRGBColorSpace;
  if(repeat) t.wrapS=t.wrapT=T.RepeatWrapping;
  t.anisotropy=4;
  return t;
}
const clamp=x=>Math.min(1,Math.max(0,x));
const mix=(a,b,t)=>a+(b-a)*t;
let seed=38573;
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const grid=Float32Array.from({length:256*256},rand);
function noise(x,y){
  const i=Math.floor(x), j=Math.floor(y);
  const sx=x-i, sy=y-j, u=sx*sx*(3-2*sx),v=sy*sy*(3-2*sy);
  const k=((j&255)<<8)+(i&255), n=((j+1&255)<<8)+(i&255);
  return mix(mix(grid[k],grid[(k&65280)|((i+1)&255)],u),mix(grid[n],grid[(n&65280)|((i+1)&255)],u),v);
}
// High, wind-stretched cirrus over separate broken banks of lower cumulus.
let clouds;
function cloudAtlas(){
  if(clouds)return clouds;
  clouds=new Float32Array(1536*300);
  for(let y=0;y<300;y++)for(let x=0;x<1536;x++){
    const u=x/55,v=y/20;
    let a=0;
    for(let i=1;i<=32;i*=2)a+=(noise(u*i,v*i)-.5)/Math.pow(i,.72);
    clouds[y*1536+x]=a;
  }
  return clouds;
}
export function sky(mode) {
  const day=mode==='day',night=mode==='night';
  const ctx=canvas(1536,768);
  const g=ctx.createLinearGradient(0,0,0,768);
  const colors=day?['#316493','#5592c9','#92c5df','#d5e1df','#b5d0da']:
    night?['#020716','#0b152c','#14223c','#33425d','#0d1930']:
    ['#224776','#5680a6','#a4b5c0','#ffd3a0','#8a7576'];
  [0,.26,.42,.50,.60].forEach((v,i)=>g.addColorStop(v,colors[i]));
  ctx.fillStyle=g;ctx.fillRect(0,0,1536,768);
  const data=ctx.getImageData(0,84,1536,300), a=cloudAtlas();
  for(let p=0;p<a.length;p++){
    const row=Math.floor(p/1536), diffuse=clamp((a[p]+.06)*2.2)*clamp((299-row)*.046)*clamp(row*.03);
    const lit=clamp((a[Math.min(a.length-1,p+6144)]-a[p])*.9+.5);
    const c=day?[225+30*lit,232+23*lit,237+18*lit]:night?[29,36,54]:[126+128*lit,130+80*lit,149+40*lit];
    for(let k=0;k<3;k++) data.data[p*4+k]=mix(data.data[p*4+k],c[k],diffuse*.83);
  }
  ctx.putImageData(data,0,84);
  if(!night){
    // SphereGeometry u=0 faces -X; sunset sits southwest, above the bay.
    const x=191,y=day?215:349;
    const glow=ctx.createRadialGradient(x,y,3,x,y,day?85:260);
    glow.addColorStop(0,'rgba(255,251,226,1)');glow.addColorStop(.045,'rgba(255,226,156,.85)');
    glow.addColorStop(.29,'rgba(255,195,114,.39)');glow.addColorStop(1,'rgba(255,183,82,0)');
    ctx.fillStyle=glow;ctx.fillRect(0,0,1536,768);
    ctx.beginPath();ctx.arc(x,y,7,0,Math.PI*2);ctx.fillStyle='#fffce5';ctx.fill();
  }else{
    for(let i=0;i<540;i++){ctx.fillStyle='rgba(221,232,255,'+(.16+rand()*.6)+')';ctx.fillRect(rand()*1536,rand()*320,1.1,1.1);}
  }
  // Blend both edges of the equirectangular sky over 18 degrees.
  const seam=ctx.getImageData(0,0,1536,768);
  for(let y=0;y<768;y++)for(let x=0;x<83;x++){
    const i=(1536*y+x)*4,j=(1536*y+1535-x)*4,t=.5*(1-x/83)**2;
    for(let c=0;c<3;c++){
      const d=(seam.data[j+c]-seam.data[i+c])*t;
      seam.data[i+c]+=d;seam.data[j+c]-=d;
    }
  }
  ctx.putImageData(seam,0,0);
  return texture(ctx);
}

export function roadFinish(ctx,major) {
  const tile=ctx.getImageData(0,0,512,512);
  for(let i=0;i<512*512;i++){
    const x=i%512, y=i>>9;
    const p=i*4;
    const stripe=tile.data[p]>155;
    const dirt=noise(x/35,y/32)*8+noise(x/8,y/10)*10+(rand()-.5)*25;
    const rut=Math.cos((x-23)*Math.PI/39)*3;
    if(stripe){
      const fade=rand()>.956?.57:.91;
      for(let k=0;k<3;k++)tile.data[p+k]*=fade;
    } else {
      let v=major?91:97;
      v+=dirt+rut-16*clamp((Math.abs(x-256)-195)/45);
      tile.data[p]=v-1;tile.data[p+1]=v;tile.data[p+2]=v+2;
    }
  }
  ctx.putImageData(tile,0,0);
  if(major){
    // Outdoor dry asphalt, not a citywide amber shoulder.
    ctx.fillStyle='#48484a';ctx.fillRect(0,0,6,512);ctx.fillRect(507,0,5,512);
    for(let i=0;i<12;i++){
      const x=rand()*512,y=rand()*512;
      ctx.strokeStyle='rgba(33,36,40,.36)';ctx.lineWidth=.6;
      ctx.beginPath();ctx.moveTo(x,y);for(let j=1;j<=6;j++)ctx.lineTo(x+rand()*4+2*j,y+j*4);
      ctx.stroke();
    }
  }
}
export function pavement(){
  const c=canvas(384,768);
  for(let j=0;j<24;j++)for(let i=0;i<8;i++){
    const b=164+Math.floor(18*rand());
    c.fillStyle='#796e66';c.fillRect(i*48,j*32,48,32);
    c.fillStyle='rgb('+(b+14)+','+(b+6)+','+(b-4)+')';c.fillRect(i*48,j*32,47,31);
    c.fillStyle='rgba(244,234,210,.5)';c.fillRect(i*48,j*32,47,1);
  }
  c.fillStyle='#d6af55';c.fillRect(101,0,22,768);c.fillRect(333,0,6,768);
  for(let i=0;i<5;i++){c.fillStyle='#a17e47';c.fillRect(103+i*4,0,1,768);}
  for(let i=0;i<28000;i++){
    c.fillStyle=i%2?'rgba(55,50,42,.12)':'rgba(255,253,237,.19)';c.fillRect(rand()*384,rand()*768,1,2);
  }
  const t=texture(c,true);t.repeat.set(1,1.5);return t;
}

// Indexed geometries are merged by zone. Use material vertex tint so hundreds of
// mullions, railing posts, curb joints and drain bars cost one draw per zone.
export function cluster(parent){
  const items=[];
  function push(geo,c,x,y,z,ry=0,rz=0) {
    geo.rotateZ(rz).rotateY(ry).translate(x,y,z);
    const tint=new T.Color(c), a=new Float32Array(geo.attributes.position.count*3);
    for(let i=0;i<a.length;i+=3){
      tint.toArray(a,i);
      if(geo.type==='SphereGeometry'){
        const f=.68+rand()*.49+clamp(geo.attributes.position.getY(i/3))*.11;
        a[i]*=f; a[i+1]*=f; a[i+2]*=f;
      }
    }
    geo.setAttribute('color',new T.BufferAttribute(a,3));
    items.push(geo);
  }
  return {
    box:(x,y,z,w,h,d,c,ry=0,rz=0)=>push(new T.BoxGeometry(w,h,d),c,x,y,z,ry,rz),
    shrub(x,y,z,w,h,d,c){
      const g=new T.SphereGeometry(1,7,5), p=g.attributes.position;
      for(let i=0;i<p.count;i++){
        const u=p.getX(i), v=p.getY(i), q=p.getZ(i), n=1+.12*Math.sin(87*u+37*v+119*q);
        p.setXYZ(i,w*u*n,h*v*n,d*q*n);
      }
      push(g,c,x,y,z);
    },
    finish(){
      const m=new T.Mesh(mergeGeometries(items,false),new T.MeshStandardMaterial({vertexColors:true,roughness:.78}));
      m.receiveShadow=true; parent.add(m);items.forEach(g=>g.dispose());
    }
  };
}

function storefrontTexture(){
  const c=canvas(1024,384);
  const g=c.createLinearGradient(0,0,0,384);
  g.addColorStop(0,'#8c9493');g.addColorStop(.35,'#3a4041');g.addColorStop(1,'#202634');
  c.fillStyle=g;c.fillRect(0,0,1024,384);
  c.fillStyle='#f3d191';for(let j=0;j<5;j++)c.fillRect(j*205+30,25,145,5);
  for(let y=120;y<350;y+=47){
    for(let x=0;x<1024;x+=16){
      if(x>377&&x<600)continue;
      const h=15+rand()*22;
      c.fillStyle=['#c55036','#eecc81','#568f8a','#97827a','#e1e1c9','#708548'][Math.floor(rand()*6)];
      c.fillRect(x,y-h,12,h);c.fillStyle='#e7d4be';c.fillRect(x,y-h*.6,12,4);
    }
    c.fillStyle='#382d28';c.fillRect(0,y,1024,6);
  }
  c.fillStyle='rgba(158,200,214,.18)';
  for(const x of [10,339,733]){c.beginPath();c.moveTo(x,0);c.lineTo(x+140,0);c.lineTo(x+10,384);c.lineTo(x-130,384);c.fill();}
  return texture(c);
}

export function shops(parent){
  const {box,shrub,finish}=cluster(parent);
  const cream=0xdbc8ae,stone=0x836858,black=0x33383b;

  box(6,.01,0,21,.16,44,0xc5b397);
  // Tiled apron for the front and a marked scooter bay. Coordinates here are
  // relative to the arcade, whose ground plane is 19cm above the city datum.
  box(-8.25,-.119,0,7.5,.26,44,0x999890);
  const forecourt=pavement();forecourt.repeat.set(2.55,7.45);
  const slab=new T.Mesh(new T.PlaneGeometry(7.5,44),new T.MeshStandardMaterial({map:forecourt,color:0xb5b4ac,roughness:.85}));
  slab.rotation.x=-Math.PI/2;slab.position.set(-8.25,.012,0);parent.add(slab);
  for(const [start,end] of [[-20,-16],[-11,-6],[-4.6,-1.6],[7.4,9.6],[10.2,12.8],[16.7,19.7]]){
    for(const z of [start,end])box(-5.93,.016,z,2.52,.005,.042,0xf0e5c5);
    box(-4.7,.016,(start+end)*.5,.041,.005,end-start,0xf0e5c5);
  }
  for(const z of [-17.75,-10,1.7,11.4,17.74]) {
    box(-11.85,.014,z,.253,.005,.905,0x484b4c);
    for(let j=0;j<12;j++)box(-11.85,.018,z-.391+.071*j,.243,.004,.019,0x777a76);
  }
  for(let n=0;n<59;n++)box(-4.518,.039,-21.6+n*.744,.055,.103,.733,n%2?0xa7a599:0xb4ad9d);
  box(8,.11,0,25,.04,5.5,0x696d70);
  // 08: staggered limestone upper floors over the two shops and red-tile guard booth.
  for(const [z,base,wall,w] of [[6.5,5.4,cream,7.6],[-7.5,6.8,stone,8.2]]){
    // 七天采用真实可步行的门面，拆掉原来整张橱窗贴图。
    for(let k=0;k<3;k++){
      const y=base+1.57+k*3.14;
      box(4.5,y,z,8.44,3.14,w,wall);
      box(4.37,y+1.5,z,9.2,.22,w+.22,cream);
      for(const edge of [-1,1])box(0,y,z+edge*(w/2-.35),.66,3.12,.64,wall);
      for(let j=0;j<5;j++){
        const f=z+(j-2)*1.19;
        box(.23,y+.15,f,.16,1.93,1.18,black);
        box(.105,y+.14,f,.10,1.84,1.07,[0x45515b,0x76797b,0x354452,0x586974][(j+k)%4]);
        box(.015,y+.58,f,.1,.055,1.1,black);
      }
      box(-.16,y-.91,z,.91,.14,6.4,cream);
      if(k!==1){
        box(-.57,y-.02,z,.08,.08,6.39,black);
        for(let a=-3;a<=3;a+=.34)box(-.57,y-.46,z+a,.04,.91,.038,black);
      }
    }
    for(let k=0;k<6;k++)box(-.11,base-.54-k*.65,z+w*.46,.24,.024,.62,0x504744);
  }
  for(let j=0;j<23;j++)box(-2.55,2.66,3.06+j*.312,.075,.16,.31,j%2?0x345986:0x274674);
  for(const f of [3.3,6.5,9.7])box(-1.29,2.82,f,2.75,.065,.06,0xb5bfc1,0,.18);
  for(let j=0;j<4;j++){
    const z=-4.8-j*1.15;
    box(-1.43,.84,z,.97,.13,.52,0x332f30);
    box(-1.87,1.05,z,.10,.55,.10,0x484c4c);
    box(-1.87,1.31,z,.12,.08,.78,0x282a31);
    box(-1.98,1.08,z,.09,.15,.25,0xf4dbb1);
  }
  for(let i=0;i<9;i++)shrub(-1.2-i*.36,.46,.45,.55,.48,.55,i%2?0x648736:0x446732);
  for(const f of [-3,3]){
    box(-3,.49,f,.18,.85,.18,black);
    box(-3,.7,f,.19,.12,.19,0xeed86c);
  }
  finish();
}

// 03: ring-lit footbridge and 10: white arches, outer cycle railing, blue crash panels.
export function bridgeDetails(foot,arch) {
  const a=cluster(foot);
  for(const s of [-1,1]){
    for(let i=-18;i<=18;i+=1.5)a.box(i,7.04,s*2.12,.055,1.2,.08,0x9aa7b4);
    for(const h of [6.58,7,7.46])a.box(0,h,s*2.12,38,.035,.066,0xe2e7e9);
    a.box(0,5.74,s*2.22,38,.085,.09,0x344b5c);
    a.box(0,6.25,s*2.22,38,.08,.09,0xc7d1da);
    for(let i=-18;i<=18;i+=1.5)a.box(i,5.98,s*2.22,.068,.46,.08,0x617487);
    for(const x of [-18.2,0,18.2]){
      a.box(x,.56,s*1.3,1.12,.7,1.13,0x909493);
      a.box(x,4.96,s*1.3,.92,.27,.92,0xa4a8aa);
      for(const y of [.95,1.18])a.box(x,y,s*1.3,.89,.10,.89,0xe4c170);
    }
  }
  a.finish();
  const b=cluster(arch);
  b.box(0,.105,0,34.8,.20,88,0x747b80);
  b.box(0,.41,0,1.45,.36,88,0xd0d4d6);
  for(const s of [-1,1]){
    for(let i=-43;i<=43;i+=2){
      b.box(s*12.98,.57,i,.17,.58,.96,0xe7ebef);
      b.box(s*17.29,1.35,i,.055,.83,.07,0xdbe0df);
      b.box(s*12.84,.92,i,.035,.08,.26,0xf3c46f);
    }
    for(const h of [1.44,1.72])b.box(s*17.29,h,0,.07,.065,88,0xe9eded);
    for(const z of [-42,-14,14,42]){
      b.box(s*13.75,.81,z,1.74,1.24,2.54,0xadb7b9);
      b.box(s*13.75,1.45,z,1.87,.15,2.73,0xe5e8e9);
    }
    for(const z of [-43,43])b.box(s*6.9,.25,z,11.5,.018,.18,0x4d5050);
  }
  b.finish();
}

export function weatherMap(){
  const c=canvas(512,512),pix=c.createImageData(512,512);
  for(let y=0;y<512;y++)for(let x=0;x<512;x++){
    const a=(y*512+x)*4;
    const n=noise(x/67,y/52)*.46+noise(x/20,y/21)*.34+noise(x/5,y/5)*.2;
    const v=52+165*clamp((n-.34)*3.5)+rand()*24;
    pix.data.set([v,v,v,255],a);
  }
  c.putImageData(pix,0,0);
  const t=texture(c,true);t.colorSpace=T.NoColorSpace;return t;
}


