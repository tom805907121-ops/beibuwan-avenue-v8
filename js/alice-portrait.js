import * as T from 'three';
import {n,q,packed,pigment} from './alice-cage.js';
import {studio} from './hero.js';
const sat=v=>Math.min(1,Math.max(0,v)),mix=(a,b,u)=>a+(b-a)*u,pi=Math.PI,V=(...p)=>new T.Vector3(...p),G=(x,s)=>Math.exp(-((x/s)**2));
// One Catmull-Clark subdivision, smooth all shape targets and base normals.
function surface(){
 const bytes=Uint8Array.from(atob(packed),s=>s.charCodeAt(0)),data=new DataView(bytes.buffer),pts=[],faces=[],cells=[],eb=[],neighbours=[],ec=new Map(),centres=[],weights=[];
 const mixv=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t)),mean=ids=>{
  let v=new Array(21).fill(0);for(let i of ids)for(let j=0;j<21;j++)v[j]+=pts[i][j]/ids.length;return v
 };
 for(let i=0;i<n;i++){
   const off=i*26,r=[];for(let j=0;j<3;j++)r.push(data.getInt16(off+j*2,true)/20000);
   r[1]+=5.6;r[2]+=.4;
   for(let j=0;j<2;j++)r.push(data.getUint16(off+6+j*2,true)/65535);
   for(let j=0;j<12;j++)r.push(data.getInt8(off+10+j)/1100);
   for(let j=0;j<4;j++)r.push(data.getUint8(off+22+j)/255);
   pts.push(r);neighbours.push([]);centres.push([]);
 }
 for(let i=0;i<q;i++){
   const k=new Array(4).fill(0).map((_,j)=>data.getUint16(n*26+i*8+j*2,true));
   const centre=pts.push(mean(k))-1;
   cells.push(k);
   for(let j=0;j<4;j++){
     const a=k[j],b=k[(j+1)%4],key=Math.min(a,b)*n+Math.max(a,b);
     if(!ec.has(key)){
       const edge=[a,b];ec.set(key,eb.length);eb.push(edge);
       neighbours[a].push(b);neighbours[b].push(a)
     }
     eb[ec.get(key)].push(centre);centres[a].push(centre)
   }
 }
 for(const e of eb)pts.push(mean(e.length===4?e:e.slice(0,2)));
 const smoothed=[];
 for(let i=0;i<n;i++){
   let N=centres[i].length;
   const e=mean(neighbours[i]),c=mean(centres[i]),v=pts[i];
   smoothed[i]=N>2&&N===neighbours[i].length?v.map((x,j)=>(x*(N-2)+e[j]+c[j])/N):v
 }
 for(let i=0;i<n;i++)pts[i]=smoothed[i];
 const E=(a,b)=>n+q+ec.get(Math.min(a,b)*n+Math.max(a,b));
 for(let i=0;i<q;i++){
   let k=cells[i];for(let j=0;j<4;j++){
    let a=k[j],b=E(a,k[(j+1)%4]),c=n+i,d=E(k[(j+3)%4],a);
    faces.push(a,b,c,c,d,a)
   }
 }
 const base=[],rest=[],uv=[],tone=[],targets=[[],[],[],[]];
 for(let r of pts){
  const [x,y,z,u,v]=r;
  let neck=1-sat((y-4.49)/.39);neck*=sat((.95-z)*6);
  // The three-quarter cheek, upper lids and jaw have their own rest profile.
  // Keep the neutral pigment independent of the anatomical displacement so
  // every expression follows the same painted mouth and eyelid coordinates.
  // Retain the full submental surface. Narrow only below the jaw; a soft
  // counter-turn at the base keeps the neck in the shoulders on head turns.
  const small=sat((.91-z)*6),lower=small*sat((4.927-y)*2.9);
  const xx=x*(1-.020*G(y-5.58,.225)-.15*lower-.035*neck+.01*G(y-5.10,.224));
  const yy=y-.25*neck+.034*G(y-4.794,.236)*sat((z-.78)*3.08)-.049*G(y-4.779,.127)*G(z-.846,.117);
  const zz=z-.084*neck+.031*small*G(y-4.683,.129)*sat((z-.202)*2.5)-.055*neck*(z-.13);
  rest.push(xx,yy,zz);
  const front=sat((z-.85)*3.1),d=Math.abs(x),gy=y-5.785-.008*Math.sign(x);
  const lid=G(d-.278,.164)*G(gy,.089)*front;
  const peak=G(d-.358,.168)*G(gy-.174,.094)*front;
  const cheek=G(d-.405,.189)*G(y-5.535,.127)*front;
  const jaw=G(y-5.181,.19)*sat((z-.54)*1.99);
  const corner=G(d-.184,.104)*G(y-5.181,.087)*front;
  base.push(xx*(1+.003*jaw-.018*cheek-.013*G(y-5.182,.088)*G(d-.154,.162)*front),yy-.048*gy*lid+.013*peak+.006*corner+.0019*G(y-5.173,.092)*G(d-.12,.092)*Math.sign(x)-.015*G(y-5.471,.174)*G(d,.166)*front,
    zz+.007*cheek+.005*peak-.014*G(d-.105,.098)*G(y-5.418,.056)*front+.012*front*G(d,.101)*G(y-5.598,.20)-.004*lid-.033*G(d,.132)*G(y-5.454,.124)*front-.022*G(d,.177)*G(y-5.158,.129)*front+.015*G(d,.181)*G(y-4.94,.092)*front);uv.push(u,v);
  for(let j=0;j<4;j++)targets[j].push(r[5+j*3],r[6+j*3]*(j===1?1-.123*lid:1),r[7+j*3]);
  const a=Math.abs(x),flush=.14*G(a-.462,.162)*G(y-5.609,.123);
  const oral=1-.98*(1-sat((z-1.192)/.082))*G(a,.145)*G(y-5.162,.096)*sat((z-1)*7);
  const occ=oral*Math.max(.085,r[17])*(1-.31*G(a,.23)*G(y-5.40,.03)*sat((z-1.264)/.08))*(.78+.22*sat((y-4.7)*5));
  const upper=.15*G(a-.28,.16)*G(y-5.83,.066);
  tone.push(occ*(1.04+flush-.10*r[18]-.26*r[19]),occ*(1.0-flush*.61-.22*r[18]-.40*r[19]-upper),occ*(.99+.02*r[18]-.33*r[19]-upper*.47));
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(base,3));geo.setIndex(faces);
 geo.setAttribute('restP',new T.Float32BufferAttribute(rest,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setAttribute('color',new T.Float32BufferAttribute(tone,3));
 geo.computeVertexNormals();
 geo.morphTargetsRelative=true;
 geo.morphAttributes.position=targets.map(a=>new T.Float32BufferAttribute(a,3));
 geo.morphAttributes.normal=targets.map(x=>{
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(base.map((v,i)=>v+x[i]),3));g.setIndex(geo.index);g.computeVertexNormals();
   const arr=g.attributes.normal.array;for(let j=0;j<arr.length;j++)arr[j]-=geo.attributes.normal.array[j];
   return g.attributes.normal
 });
 return geo
}
import {face8} from './alice-albedo.js';
const faceMaterial=()=>{
 const skin=new T.TextureLoader().load(pigment);skin.colorSpace=T.SRGBColorSpace;skin.anisotropy=4;
 const source=new T.TextureLoader().load(face8);
 source.colorSpace=T.SRGBColorSpace;source.anisotropy=4;
 const m=new T.MeshStandardMaterial({map:skin,vertexColors:true,roughness:.57,side:T.FrontSide,toneMapped:false});
 const light={value:new T.Vector3(1,.96,.92)};
 m.userData.fill=light;m.userData.headToKit={value:new T.Matrix4()};
 m.onBeforeCompile=s=>{
  s.uniforms.headToKit=m.userData.headToKit;s.uniforms.fill8=light;s.uniforms.hist={value:source};
  s.vertexShader='attribute vec3 restP; varying vec3 atlasP;varying vec3 toKit; uniform mat4 headToKit;\n'+s.vertexShader.replace('#include <begin_vertex>', `
    #include <begin_vertex>
    atlasP=restP;
    vec3 joint=(headToKit*vec4(position,1.)).xyz;
    float base=(1.-smoothstep(4.34,5.11,restP.y))*(1.-smoothstep(.67,.98,restP.z));
    vec3 anchor=(headToKit*vec4(.0,restP.y,.226,1.)).xyz;
    vec3 motion=(vec3(0.,.556+.108085*(restP.y-4.78),-.023)-anchor)*base;
    toKit=joint+motion;
    // Give the low neck a shared elliptical seat under the clavicle ring.
    // This is a smooth union, not a hard clipping plane or a second collar.
    vec2 section=toKit.xz+vec2(0.,.019);
    float flare=clamp((.539-toKit.y)/.04,0.,1.);
    vec2 radii=vec2(.056,.045)+vec2(.055,.016)*flare*flare;
    radii*=mix(.651,1.,smoothstep(.501,.531,toKit.y));
    float normR=length(section/radii);
    float attach=(1.-smoothstep(.523,.567,toKit.y))*smoothstep(.19,.69,normR);
    toKit.xz+=section*(1./max(.30,normR)-1.)*attach;
    transformed+=inverse(mat3(headToKit))*(toKit-joint);
  `);
  s.fragmentShader='varying vec3 atlasP;varying vec3 toKit;uniform vec3 fill8; uniform sampler2D hist;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 N=normalize(normal); vec3 a=atlasP;float x=abs(a.x),y=a.y,z=a.z;
    float front=smoothstep(.86,1.03,z);
    float neck=(1.-smoothstep(4.86,5.22,y))*(1.-smoothstep(.751,1.13,z));
    vec3 tint=diffuseColor.rgb;
    vec3 skinCol=vec3(.728,.422,.303)*(.758+.084*smoothstep(4.52,4.84,y));
    tint=mix(tint,skinCol,neck);
    float underEye=exp(-pow(length(vec2((x-.29)*7.9,(y-5.727)*29.)),2.));
    float blush=exp(-pow(length(vec2((x-.439)*5.94,(y-5.588)*10.7)),2.))*front;
    tint+=vec3(.037,-.014,-.005)*blush;
    tint*=1.+.05*underEye;
    float nostril=exp(-pow(length(vec2((x-.082)*41.,(y-5.408+(.080-x)*.14)*99.)),2.))*smoothstep(1.306,1.352,z);
    tint*=1.-.76*nostril;
    float chin=exp(-pow(length(vec2(x*6.5,(y-5.026)*23.)),2.))*front;
    tint*=1.-.103*chin;
    float phil=exp(-pow(length(vec2(x*29.,(y-5.323)*25.)),2.))*front;
    tint*=1.-.11*phil;
    // The texture is fictional and camera independent. Blend along the natural
    // zygomatic and forehead falloff; the ears and eyelids retain their own UV.
    float sy=y-.0086*sin(a.x*5.6);
    float mapY=548.-(sy-5.786)*600.;
    if(sy<5.786)mapY=548.+(5.786-sy)*574.;
    if(sy<5.408)mapY=764.97+(5.408-sy)*503.;
    if(sy<5.16)mapY=889.7+(5.16-sy)*647.;
    float mouthFall=(1.-smoothstep(.22,.29,x))*(1.-smoothstep(.084,.183,abs(sy-5.181)));
    float mapX=(633.+a.x*(547.+mouthFall*71.-(1.-smoothstep(.46,.667,x))*16.*smoothstep(5.95,6.20,sy)))+mouthFall*3.6;
    vec2 plane=vec2(mapX/1254.,1.-mapY/1254.);
    vec3 realPigment=texture2D(hist,plane).rgb;
    float edge=1.-smoothstep(.516,.649,x);
    edge*=smoothstep(.919,1.16,z);
    edge*=1.-smoothstep(6.208,6.443,sy+.32*x*x);
    edge*=smoothstep(4.831,5.04,sy+.001);
    float portal=length(vec2((x-.276)/.145,(sy-(5.781+.092*(x-.276)))/.047));
    edge*=smoothstep(.956,1.27,portal);
    float upperSocket=exp(-pow(length(vec2((x-.276)/.15,(sy-5.843)/.028)),2.));
    float lipDepth=1.-smoothstep(1.218,1.295,z);
    edge*=1.-lipDepth*mouthFall;
    float upperLip=exp(-pow(length(vec2(x*5.8,(sy-5.197)*32.)),2.));
    float transition=smoothstep(.141,.193,x)*(1.-smoothstep(.186,.237,x))*(1.-smoothstep(.011,.059,abs(sy-5.195)));
    float noseWing=exp(-pow(length(vec2((x-.08)*22.,(sy-5.411)*36.)),2.));
    float red=exp(-pow(length(vec2((x-.411)*5.,(sy-5.604)*10.)),2.));
    vec3 calibrated=realPigment*vec3(1.033,1.029,1.055)+vec3(.009,.002,.001);
    float brow=smoothstep(5.865,5.924,sy)*(1.-smoothstep(6.008,6.093,sy))*smoothstep(.061,.17,x)*(1.-smoothstep(.51,.62,x));
    float hairs=1.-smoothstep(.029,.193,realPigment.g);
    calibrated*=1.-.21*upperSocket-.48*brow*hairs;
    calibrated+=vec3(.043,-.016,-.009)*red;
    float eyeBag=exp(-pow(length(vec2((x-.30)/.19,(sy-5.709)/.059)),2.));
    float gleam=exp(-pow(length(vec2((x-.39)/.17,(sy-5.621)/.068)),2.));
    calibrated+=vec3(.081,.063,.044)*eyeBag+vec3(.032,.027,.017)*gleam;
    calibrated+=vec3(.061,.001,.004)*red;
    tint=mix(tint,calibrated,edge*.935);
    tint*=1.-.1*noseWing;
    tint=mix(tint,vec3(.635,.333,.228),.12*exp(-pow(length(vec2((x-.463)*6.4,(sy-5.49)*4.34)),2.))*front);
    tint=mix(tint,vec3(.364,.135,.136)*.95,transition*.651);
    tint=mix(tint,tint*vec3(1.118,.715,.756),upperLip*.92);
    float petal=exp(-pow(length(vec2(x/.162,(sy-5.124)/.047)),2.))*smoothstep(1.237,1.296,z);
    tint=mix(tint,tint*vec3(1.116,.867,.950),petal);
    float eyeliner=exp(-pow((abs(sy-5.784-.092*(x-.277)-.045*sqrt(max(.0,1.-pow(abs(x-.276)/.144,2.))))/.011),2.));
    tint*=1.-.35*eyeliner*smoothstep(.127,.22,x)*(1.-smoothstep(.37,.444,x))*front;
    tint*=1.-.09*smoothstep(.427,.666,x)*smoothstep(5.715,6.05,y);
    tint*=1.-.115*smoothstep(.24,.58,x)*smoothstep(5.85,6.31,y);
    float hairline=smoothstep(6.169,6.41,y+.64*x*x+.032*exp(-pow(abs(a.x-.11)/.227,2.)));
    // Under the scattered roots, a soft temporal shadow instead of a cutout.
    tint=mix(tint,vec3(.089,.044,.033),.56*hairline);
    tint*=1.-.22*hairline;
    tint*=1.-.075*(1.-smoothstep(4.27,4.765,y));
    diffuseColor.rgb=tint;
    vec3 eyeL=normalize(vec3(-.71,.57,.485));
    float pores=fract(sin(dot(floor(atlasP.xy*560.),vec2(117.7,56.2)))*44832.3)-.5;
    float minify=1.-smoothstep(.002,.006,fwidth(atlasP.x)+fwidth(atlasP.y));
    diffuseColor.rgb*=1.+.047*pores*minify;
    float wk=clamp(dot(N,eyeL)*.67+.42,.15,1.);
    float cheek=max(0.,N.z);
    float wrap=.37+.44*wk+.14*cheek;
    vec3 bounce=fill8*diffuseColor.rgb*wrap;
    outgoingLight=.84*bounce+.15*outgoingLight*min(vec3(1.04),tint/max(vec3(.02),vColor.rgb*texture2D(map,vMapUv).rgb));
    float oil=pow(max(0.,dot(N,normalize(vec3(-.25,.4,1.)))),34.);
    outgoingLight+=fill8*.019*oil;
    float crease=exp(-pow(length(vec2((x-.183)*46.,(sy-5.188)*110.)),2.))*smoothstep(1.202,1.233,z);
    outgoingLight=mix(outgoingLight,.715*vec3(.289,.110,.101),crease*.594);
    float border=(1.-smoothstep(.2,.24,x))*(1.-smoothstep(.02,.115,abs(sy-5.165)));
    float cavity=(1.-smoothstep(1.195,1.237,z))*border;
    outgoingLight=mix(outgoingLight,vec3(.083,.019,.023),cavity);
    float corner=(1.-smoothstep(.012,.058,abs(sy-5.188)))*smoothstep(.116,.173,x)*(1.-smoothstep(.185,.227,x));
    outgoingLight=mix(outgoingLight,vec3(.312,.089,.086),.49*corner);
    float throat=(1.-smoothstep(4.745,5.268,y))*(1.-smoothstep(.589,.976,z));
    float across=abs(toKit.x);
    float tendon=exp(-pow(abs(across-.020-.315*(toKit.y-.50))/.010,2.));
    float depth=smoothstep(.016,.068,-toKit.z);
    float occ=exp(-pow(abs((toKit.y-.564)-.32*across)/.021,2.));
    float pearl=.903-.390*smoothstep(.477,.563,toKit.y)+.025*cos(across*62.)
        -.011*tendon-.127*occ*depth+.043*smoothstep(.53,.589,toKit.y)*smoothstep(0.,.05,toKit.z);

    throat=max(throat,(1.-smoothstep(.512,.586,toKit.y))*(1.-smoothstep(.597,.927,z)));
    throat=max(throat,(1.-smoothstep(4.933,5.411,sy))*(1.-smoothstep(.034,.522,z)));
    float underJaw=exp(-pow(length(vec2((y-4.902-.8*(.54-z))*5.2,(z-.667)*2.2)),2.));
    pearl*=1.-.141*underJaw;
    float strap=exp(-pow(abs(x-.343-.488*(y-4.801))/.104,2.));
    float throatSide=smoothstep(.398,.936,z)*(1.-smoothstep(.67,1.03,z));
    pearl*=1.+.095*strap*(1.-smoothstep(4.799,5.192,y))*throatSide;
    float contour=exp(-pow(abs(y-4.873-.49*(1.059-z))/.153,2.))*(1.-smoothstep(.012,.197,abs(z-.634)));
    outgoingLight*=1.-.065*contour;
    float hollow=exp(-pow(abs(y-4.778-.53*(1.-z))/.116,2.))*(1.-smoothstep(.283,.535,abs(z-.66)));
    pearl*=1.-.114*hollow;
    float cheekBounce=exp(-pow(length(vec2((x-.31)*4.1,(sy-5.536)*6.23)),2.))*front;
    outgoingLight+=vec3(.014,.004,.002)*cheekBounce;
    float chinLine=exp(-pow(abs(y-4.781)/.056,2.))*smoothstep(.887,1.15,z);
    outgoingLight*=1.-.186*chinLine;
    outgoingLight=mix(outgoingLight,fill8*vec3(.703,.407,.306)*pearl,throat);
    #include <opaque_fragment>
   `);
 };
 return m
}
function addEyes(h){
 const eyes=[];
 for(let side of [-1,1]){
  const s=new T.SphereGeometry(.153,54,34);
  let m=new T.MeshBasicMaterial({toneMapped:false,color:0xffffff});
  m.onBeforeCompile=sh=>{
   sh.vertexShader='varying vec3 sphereP;\n'+sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nsphereP=position;');
   sh.fragmentShader='varying vec3 sphereP;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 xy=sphereP.xy;float r=length(xy);
    float angle=atan(xy.y,xy.x);
    vec3 warm=vec3(.522,.464,.421);
    float darkening=smoothstep(.042,.131,abs(xy.x));
    vec3 eyeball=mix(warm,vec3(.32,.152,.124),darkening);
    vec3 amber=mix(vec3(.206,.09,.037),vec3(.024,.011,.005),.36+.45*smoothstep(-.043,.02,xy.y)+.10*sin(angle*45.));
    amber*=1.-.5*smoothstep(.042,.055,r);
    vec3 iris=mix(vec3(.009,.006,.005),amber,smoothstep(.025,.03,r));
    iris*=1.-.46*smoothstep(.044,.058,r);
    outgoingLight=mix(iris,eyeball,smoothstep(.053,.0568,r))*(.47+.396*smoothstep(.042,-.025,xy.y));
    outgoingLight+=vec3(1.,.96,.89)*.78*(1.-smoothstep(.0031,.0109,length(xy-vec2(-.016,.017))));
    outgoingLight+=vec3(.43,.50,.60)*.5*(1.-smoothstep(.0027,.0076,length(xy-vec2(.012,.021))));
    outgoingLight+=vec3(.18,.2,.23)*.17*(1.-smoothstep(.008,.022,length(xy-vec2(-.012,.024))));
    #include <opaque_fragment>
   `.replace('smoothstep(.042,-.025,xy.y)','(1.-smoothstep(-.025,.042,xy.y))'));
  };
  const eye=new T.Mesh(s,m);h.add(eye);eye.position.set(side*.278,5.785+side*.008,1.097);eyes.push(eye);
 }
 const dark=new T.Mesh(new T.SphereGeometry(1,24,12),new T.MeshBasicMaterial({color:0x512627}));
 dark.scale.set(.227,.099,.099);dark.position.set(0,5.156,1.136);h.add(dark);
 const tooth=new T.Mesh(new T.SphereGeometry(1,34,14),new T.MeshBasicMaterial({color:0xeee1d9}));
 tooth.name="上颌";tooth.scale.set(.159,.025,.071);tooth.position.set(0,5.178,1.193);const teeth=new T.MeshBasicMaterial({color:0xf6eae2,toneMapped:false});
 teeth.onBeforeCompile=sh=>{
    sh.vertexShader='varying vec3 enamel;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nenamel=position;');
    sh.fragmentShader='varying vec3 enamel;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
       float interdental=pow(1.-abs(sin(6.25*enamel.x)),10.);
       float back=pow(abs(enamel.x),1.55);
       float lum=(.426-.082*enamel.y-.234*back)*(1.-.097*interdental);
       outgoingLight=vec3(.89,.766,.692)*lum;
       #include <opaque_fragment>`);
 };
 tooth.material=teeth;h.add(tooth);eyes.tooth=tooth;
 return eyes
}
function haircut(h){
 // A closed dark underlayer and broad combed locks, all in head coordinates.
 // The part is off centre and curves back to the tie. Each bank follows its
 // own streamline rather than lines of longitude on a helmet.
 let sd=512;
 const rng=()=>{sd=(Math.imul(1664525,sd)+1013904223)>>>0;return sd/4294967296};
 const co=[],rgb=[],idx=[],fibres=[];
 function grid(n,m,fn){
  const stride=n+1,k=co.length/3;
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   const [x,y,z,c]=fn(i/n,j/m);co.push(x,y,z);fibres.push(i/n+(k%61),j/m,n>10?1:0);rgb.push(c*1.26,c*.866,c*.738);
   if(i&&j){const d=k+j*stride+i,b=d-stride;idx.push(b-1,b,d-1,d-1,b,d)}
  }
 }
 const part=v=>-.228-.176*v+.028*Math.sin(9*v)+.009*Math.sin(26*v);
 function point(a,v,L=0){
   const s=Math.sin(a),c=Math.cos(a),w=Math.acos(c),fade=G(w-1.24,.279);
   const edge=6.354-.378*w*w/(1+.166*w*w)+.03*G(a+.208,.147)-.064*G(a-.098,.321)+.018*G(w-.65,.193)-.108*fade;
   const yy=Math.max(5.353+.09*G(w-2.08,.437)+.012*Math.sin(a*13),edge)+.211*G(w-1.65,.265)+.008*Math.sin(a*16+.47)+.013*Math.sin(a*9+.947);
   const p=Math.asin((yy-5.83)/1.048),u=mix(p,pi*.5,v),r=Math.cos(u);
   const seat=(1-sat((v+.012)/.102))*(.012+.006*G(w-1.33,.58));
   const bank=G(v-.31,.274)*(.043*G(a-.34,.48)+.015*G(a+.549,.39))-.009*G(a-part(v),.058)*G(v-.192,.25);
   const lift=L+bank-seat, y=5.83+(1.048+lift)*Math.sin(u)+.054*v;
   const z=.423+r*(.938+lift)*c+.048*c*G(y-6.256,.24)+.256*G(y-5.319,.348)*sat(-1.93*c);
   return [s*r*(.75+lift)+.012*v+.024*G(a-.525,.355)*G(v-.305,.222),y,z]
 }
 function flow(a,v){
   const d=a+.22,k=Math.sign(d),lead=(k>0?.536:.424)*Math.sin(pi*v*.95)*G(d,.986);
   return part(v)+d+k*(.083*Math.sin(4*v)+lead)*(1-Math.exp(-6*Math.abs(d)))+.028*Math.sin(a*6.1)*Math.sin(7*v);
 }
 grid(136,34,(u,v)=>{
   const a=(u-.5)*pi*2;
   return [...point(a,v),.0107+.0018*Math.sin(a*39-6*v)+.005*v]
 });
 // Sliver of root colour between two raised banks, fading out at the crown.
 grid(6,18,(x,v)=>{
   const t=.014+.466*v,d=(x-.5)*(.036-.024*v),a=part(t)+d;
   return [...point(a,t,.003),.016+.063*(1-v)**1.45*Math.sin(pi*x)]
 });
 for(let i=0;i<81;i++){
   const a=-.22+2*pi*((i+.49)/81-(i>40?1:0)),hue=.009+.008*rng();
   const pitch=.073+.016*rng(),tip=.773+.166*rng(),relief=.003+.006*rng();
   grid(4,19,(x,v)=>{
     const t=tip*v-.017*(1-v),d=flow(a+(x-.5)*pitch,t);
     const f=Math.sin(pi*x)**.84*Math.sin(pi*v)**.54;
     const glow=.84+.22*Math.sin(pi*x)+.42*G(v-.34-.071*Math.sin(a*7.5),.15)+.067*Math.sin(x*20);
     return [...point(d,t,.002+f*relief),hue*glow]
   })
 }
 const up=studio(),bb=studio();
 function strand(b,points,r,c,segments=17,sides=5,fall=.74){
    const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)));
    const tube=new T.TubeGeometry(curve,segments,1,sides,false),p=tube.attributes.position;
    for(let i=0;i<=segments;i++){
      const t=i/segments,v=curve.getPointAt(t),w=r*(.012+.988*Math.sin(pi*t**fall)**.72);
      for(let j=0;j<=sides;j++){
       const k=i*(sides+1)+j;p.setXYZ(k,v.x+(p.getX(k)-v.x)*w,v.y+(p.getY(k)-v.y)*w,v.z+(p.getZ(k)-v.z)*w)
      }
    }
    tube.computeVertexNormals();b.geo(tube,c)
 }
 // Flat tapered swept wisps make a softer transition than upright blunt ends.
 for(const k of [-1,1]){
   const d=k>0?1.55:1.028;
   for(let i=0;i<13;i++){
     const t=i/12,start=.012+.56*t+.038*rng(), drop=(k>0?.095:.064)*(1-t),sweep=d*(.74+.25*rng());
     const height=.011+.013*rng(), tint=.011+rng()*.006,drift=.03*rng();
     grid(5,19,(x,u)=>{
       const a=part(start)+k*(.008+drift*.41+sweep*(.688*u+.312*u*u));
       const v=start*(1-u)**1.16-drop*Math.sin(u*pi)+.022*G(u-.254,.174)+.042*u+(x-.5)*(.019+.048*Math.sin(pi*u));
       const ridge=.0039*Math.sin(pi*x)*Math.sin(pi*u);
       return [...point(a,v,-.007+height*Math.sin(pi*u)**.56+ridge),tint*(.87+.36*Math.sin(pi*x)+.22*G(u-.44,.19))]
     })
   }
   for(let i=0;i<53;i++){
     const t=i/53,start=.001+.623*t+.026*rng(),sweep=d*(.758+.263*rng());
     const height=.019+.018*rng(),drop=(k>0?.132:.064)*(1-t);
     const pts=Array.from({length:8},(_,j)=>{
       const u=j/7, a=part(start)+k*(.001+sweep*(.686*u+.314*u*u));
       const v=start*(1-u)**1.11-drop*Math.sin(u*pi)+.03*u;
       return point(a,v,.001+height*Math.sin(pi*u)**.87)
     });
     strand(up,pts,.0014+.0019*rng(),[0x362724,0x231b19,0x432e23,0x261a19][i%4],13,4)
   }
   for(let i=0;i<82;i++){
     const a=-.22+k*(.018+(i+rng())/82*(k>0?1.85:1.38)),gap=.005+.009*rng(),end=.47+.335*rng();
     const pts=Array.from({length:7},(_,j)=>{
       const u=j/6,t=end*u-.019*(1-u);
       return point(flow(a,t),t,.001+gap*Math.sin(pi*u)+.007*G(t-.08,.126))
     });
     strand(up,pts,.0018+.0023*rng(),[0x2d211c,0x231a19,0x32231f,0x463229,0x291d1c][i%5],12,4)
   }
   // Broken temple locks curve in front of the ear with a few escaping hairs.
   for(let i=0;i<14;i++){
     const t=i/14,b=.042*rng(),reach=.16*rng();
     strand(up,[point(k*(.791+.093*t),.202,.024),point(k*(1.03+.15*t),.085,.025),
       [k*(.643+.031*t),6.018-b,.89-.094*t],[k*(.675+.008*t),5.822-b,.742-.079*t],
       [k*(.680-.015*t),5.624+reach,.602-.053*t]],.0045+.0085*rng(),i%4?0x251b19:0x392822,16,5);
   }
   for(let i=0;i<5;i++){
     const j=i*.006;
     strand(up,[point(k*.58,.202+j,.011),point(k*.927,.062+j,.032),
       [k*(.639+j),6.073,.926-j],[k*(.682+j),5.88,.782-j],
       [k*(.672+j),5.684-.144*rng(),.696-j*2]],.0024+.0028*rng(),i%3?0x281b18:0x403029,17,4)
   }
   for(let j=0;j<17;j++){
     const a=k*(2.13+.997*j/17);
     strand(up,[point(a,.18,.014),point(a-.12*k,.096,.016),point(a-.112*k,.015,.009),point(a-.101*k,-.018-.074*rng(),-.006)],
       .0054+.0036*rng(),j%4?0x231a18:0x362220,9,4)
   }
   up.oval(0xe6c995,.674*k,5.422,.420,.024,.024,.025);
 }
 // Tuck short wisps across the part. Their roots are staggered so the part
 // does not end in a square edge when seen from the front.
 for(let j=0;j<29;j++){
   const t=.009+j*.016,k=j%2?1:-1,drift=.016*rng();
   strand(up,[point(part(t)+.008*k,t,.004),point(part(t)+.054*k,t+.008,.009+drift),
     point(part(t)+.164*k,t+.034,.017+drift),point(part(t)+.421*k,t+.064,.009),
     point(part(t)+.561*k,t+.069,-.005)],.002+.0017*rng(),j%4?0x251b19:0x3f2a23,11,4)
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(co,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.setIndex(idx);geo.computeVertexNormals();
 geo.setAttribute('fibre',new T.Float32BufferAttribute(fibres,3));
 const top=new T.Mesh(geo,new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.78,vertexColors:true}));h.add(top);
 top.material.onBeforeCompile=sh=>{
   sh.vertexShader='attribute vec3 fibre; varying vec3 comb;\n'+sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ncomb=fibre;');
   sh.fragmentShader='varying vec3 comb;\n'+sh.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     // Brush coordinates follow each lock. Fade unresolved fibres before
     // they alias against the bright sky when the camera pulls back.
     float u=comb.x*mix(53.,2800.,comb.z)+.73*sin(comb.y*6.+comb.x*2.);
     float field=sin(u)+.48*sin(u*.54)+.32*sin(u*1.91);
     float fade=1.-smoothstep(.45,3.14,fwidth(u));
     diffuseColor.rgb*=1.+.185*fade*field;
   `)
 };
 up.oval(0x231919,0,6.528,-.24,.24,.154,.218);up.oval(0x1e9294,0,6.538,-.384,.204,.187,.122);
 up.oval(0xea715c,.009,6.539,-.431,.209,.194,.083);
 up.oval(0x211817,0,5.664,-.069,.389,.358,.153);
 // The ponytail follows a soft S in profile. Independent tips break at
 // different lengths; a tapered core prevents daylight between the locks.
 bb.loft(0x201718,[[-1.51,.01,.009,-.401,.147],[-1.34,.065,.055,-.353,.135],[-1.12,.117,.099,-.347,.101],[-.904,.154,.126,-.393,.065],[-.693,.179,.134,-.457,.043],[-.49,.184,.14,-.486,.02],[-.311,.184,.139,-.464,.015],[-.167,.177,.156,-.372,.008],[-.076,.174,.162,-.277,.004],[.016,.163,.16,-.199,.009],[.083,.111,.112,-.165,.007],[.132,.031,.045,-.166,.002]],38,.99);
 for(let j=0;j<59;j++){
   const a=j/59*pi*2,x=Math.sin(a),z=Math.cos(a),strandlet=j%3===0;
   const f=.83+.28*rng(),length=1.335+.402*rng(),tip=.079+.203*rng();
   const pts=[[.12*x,0,.078*z],[.159*x,.009+.158*z,-.185],
    [.175*x+.004,-.125+.119*z,-.349+.088*z],[.191*x*f+.01,-.264+.064*z,-.446+.134*z*f],[.193*x*f+.02,-.471,-.478+.145*z*f],
    [.172*x*f+.05,-.712,-.455+.141*z*f],[.137*x*f+.093,-.991,-.37+.119*z*f],
    [.127*x*f+.147,-(length+.991)*.5,-.329+.106*z*f],[tip+x*.11,-length,-.371+.099*z-.055*rng()]];
   strand(bb,pts,strandlet?.009+.009*rng():.025+.023*rng(),[0x261b19,0x211718,0x2b1d1a,0x36251f,0x281b18][j%5],26,6,.52);
 }
 h.add(up.mesh());const tail=bb.mesh();tail.position.set(0,6.53,-.372);h.add(tail);return tail
}
export function yunfeiPortrait(){
 const head=new T.Mesh(surface(),faceMaterial());
 head.name='Alice · 眉眼、口型与轮廓';
 const eyes=addEyes(head),tail=haircut(head),face=head.morphTargetInfluences;
 head.rotation.y=pi;head.scale.set(.1105/.802,.1016/.94,.100/.899);
 head.position.set(0,-.009-.1016*4.78/.94,.042);
 let last=-Infinity,joy=0,breath=0,jaw=0,soften=0;
 function animate(t,run,talk,level,light,beach,smile=0,hop=0,move=1,beat){
   // Release the jaw first, then the cheek and brow. Real seconds, not frames.
   const dt=t-last,reset=dt<0||dt>.55||!move;
   const approach=(a,b,rate)=>reset?b:mix(a,b,1-Math.exp(-dt*rate));
   last=t;
   joy=approach(joy,(beach?.315:talk?.201:.143)+smile,joy>smile+.19?6.1:9.6);
   breath=approach(breath,(talk?.211+.036*Math.sin(t*4):.086)+.35*smile,8.6);
   jaw=approach(jaw,talk?Math.min(.569,.578*(level??.39)):smile*move*.217,24);
   soften=approach(soften,smile,7.7);
   const fade=head.material.userData.fill.value;
   fade.set(...(light==='night'?[.68,.716,.82]:beach?[.87,.68,.56]:[1.,.97,.954]));
   // Three uneven intervals, a short lower-lid lift, and quick glances
   // followed by a fixation. No randomized expression changes on frame rate.
   let phase=(t+.49)%10.33;
   const pulse=phase<2.92?phase:phase<7.14?phase-2.92:phase-7.14;
   const sharp=pulse<.071?pulse/.071:1-(pulse-.071)/.108;
   const blink=sharp>0?Math.sin(pi*.5*sharp)**1.47:0;
   const squint=(beat?.watch?.054:beach?.143:.125)+soften*.174+.019*move*(.5+.5*Math.cos(t*1.52));
   face[0]=jaw;face[1]=mix(squint,.985,blink);face[2]=sat(joy);face[3]=sat(breath);
   eyes.tooth.visible=face[0]>.144;eyes.tooth.scale.y=.011+.02*face[0];eyes.tooth.position.y=5.183-.012*face[0];
   const glance=move*(beach?.33:1.)*(.019*Math.tanh(5*Math.sin(1.463*t))+.021*Math.tanh(6*Math.sin(.746*t+.71))+.009*Math.cos(t*.89));
   for(let eye of eyes){
     eye.rotation.y=(beat?.watch?beat.eyeX:glance)-Math.sign(eye.position.x)*.023;
     eye.rotation.x=beat?.watch?-beat.eyeY:beach?-.063+.009*Math.cos(t*1.94):.003+.017*Math.cos(t*1.41)+.026*hop+.062*G(phase-5.15,.51);
     eye.position.z=1.097-.025*blink
   }
   tail.rotation.z=.023*Math.cos(t*2.7)+move*(run*.133*Math.sin(t*9.3)+.063*soften*Math.sin(t*3.6));
   tail.rotation.x=.084+.013*Math.sin(t*2.18)+move*(.126*hop+.027*run*(1+Math.sin(t*8.2)));
 }
 return {head,tail,animate}
}
