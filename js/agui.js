// 阿桂 · West Bay, late summer. Original geometry and original resort print.
// The rider rig faces -Z. All garment, hair and face dimensions are in metres.
import * as T from 'three';
const {sin,cos,PI,abs,pow,max,min}=Math, tau=2*PI,mix=T.MathUtils.lerp;
const skin=0xd99972, clay=0xad6049, sand=0xfff1ce, milk=0xfff8de, bronze=0xe8b56d;
const reef=0x098486, mint=0x71dcca, ink=0x163445,navy=0x14304b,surf=0x205066,sun=0xff7543;
const smooth=t=>(t=Math.max(0,Math.min(1,t)),t*t*(3-2*t));
const bump=(v,r)=>Math.exp(-(v*v)/(r*r));

function rowAt(rows,y){
 let j=0;while(j<rows.length-2&&y>rows[j+1][0])j++;
 const a=rows[j],b=rows[j+1],u=(y-a[0])/(b[0]-a[0]);
 return [mix(a[1],b[1],u),mix(a[2],b[2],u),mix(a[3]||0,b[3]||0,u)];
}
import {portrait as face,cut as hair} from './agui-head.js';

// Native canvas texture, once, included in the standalone game. No font, network or art dependency.
// Wrap runs from the front placket at 0 through centre back at 768 to the other front at 1536.
let bolt;
function xiwan(){
 if(bolt)return bolt;
 const sheet=document.createElement('canvas');sheet.width=1536;sheet.height=704;
 const pen=sheet.getContext('2d');pen.lineCap='round';pen.lineJoin='round';
 const circle=(x,y,r,c)=>{pen.beginPath();pen.fillStyle=c;pen.arc(x,y,r,0,tau);pen.fill()};
 function path(c,steps,w=0){
   pen.beginPath();pen.moveTo(...steps[0]);
   for(const p of steps.slice(1)){
     if(p.length===2)pen.lineTo(...p);
     if(p.length===4)pen.quadraticCurveTo(...p);
     if(p.length===6)pen.bezierCurveTo(...p);
   }
   if(!w){pen.closePath();pen.fillStyle=c;pen.fill()}
   else{pen.strokeStyle=c;pen.lineWidth=w;pen.stroke()}
 }
 function frond(x,y,a,n,c){
   pen.save();pen.translate(x,y);pen.rotate(a);pen.scale(n,n);
   path(c,[[0,0],[34,-99,141,-170,264,-173]],3.6);
   for(let i=0;i<16;i++){
     const t=i/16,u=(1-t),x=102*t*u*u+423*t*t*u+264*t**3,y=-297*t*u*u-510*t*t*u-173*t**3;
     const size=.29+.73*pow(sin((.07+.91*t)*PI),.7);
     path(c,[[x,y],[x+17*size,y-67*size,x+(7+82*t)*size,y-(98-t*44)*size],[x+(14+34*t)*size,y-22*size,x+5,y+1]]);
     path(c,[[x,y],[x+64*size,y-7*size,x+(94+20*t)*size,y+(8+25*t)*size],[x+34*size,y-1*size,x+2,y+5]])
   }
   pen.restore()
 }
 const base='#cfbfa3',green='#18494a',night='#203643',sea='#317a76',orange='#bd683a';
 pen.fillStyle=base;pen.fillRect(0,0,1536,704);
 for(const [x,y,r,n] of [[200,316,.13,1.5],[1464,513,-.85,1.03],[727,135,.15,1.42],[518,652,-.37,1.2],[1043,432,1.43,1.54],[1036,40,1.6,.94]])
    frond(x,y,r,n,'#b6b49b');
 // Sunset above a continuous silhouette of the two headlands of West Bay.
 circle(775,299,125,'#eba459');
 pen.save();pen.beginPath();pen.arc(775,299,125,0,tau);pen.clip();
 const gold=pen.createLinearGradient(0,174,0,387);
 gold.addColorStop(0,'#e3a55b');gold.addColorStop(.78,'#c36d44');gold.addColorStop(1,'#c45137');
 pen.fillStyle=gold;pen.fillRect(637,166,278,264);
 for(let k=0;k<6;k++){pen.fillStyle=base;pen.fillRect(637,321+k*15,280,k+1.2)}
 pen.restore();
 for(const [x,y,r] of [[805,242,1],[852,216,.72],[874,244,.63],[735,202,.5]]){
   pen.save();pen.translate(x,y);pen.scale(r,r);pen.rotate(-.19);
   path(night,[[-31,-8],[-17,-9,-8,-6,0,2],[11,-7,24,-8,32,-6],[13,-5,7,-1,0,8],[-10,-2,-22,-7,-31,-8]]);
   pen.restore()
 }
 path(green,[[387,400],[525,347,567,386],[606,357,646,354,671,368],[703,393,758,359,801,373],[857,343,901,309,953,332],[1039,351,1098,309],[1190,488],[443,524]]);
 path(night,[[431,411],[656,347,678,369],[699,381,757,400,812,390],[870,371,962,306,1106,378],[1124,493],[400,461]]);
 function tide(y,amp,phase,c){
   const points=[];
   for(let x=0;x<=1536;x+=8){
     const k=x*tau/1536;
     points.push([x,y+amp*(.66*sin(2*k+phase)+.31*sin(4*k-phase)+.19*sin(6*k+phase))])
   }
   path(c,[...points,[1536,740],[0,740]]);
 }
 tide(426,55,-.65,'#72a899');tide(439,56,-.51,'#d5c4a7');
 tide(448,52,-.48,sea);
 tide(490,47,.68,green);
 tide(515,51,.88,'#639d8e');
 tide(525,49,.95,night);
 tide(594,41,1.4,sea);
 tide(636,13,.98,night);
 // Palm cut-paper details crossing the shoulders and near the lower side seam.
 frond(437,216,.38,.94,green);frond(485,81,1.06,.88,'#167f78');
 frond(1152,88,2.28,.99,green);frond(1173,195,2.74,.88,sea);
 frond(291,542,-.48,1.06,green);frond(1346,478,-1.67,.99,sea);
 frond(525,567,-.63,.8,night);frond(900,564,-.41,.87,green);
 // Small front surf patch, not a text billboard.
 const x=1402,y=235;
 circle(x,y,34,night);circle(x,y,29,base);circle(x,y-4,17,orange);
 path(sea,[[x-28,y+4],[x-14,y-6,x-4,y+15,x+28,y+1],[x+20,y+35,x-19,y+40,x-28,y+4]]);
 path(night,[[x-26,y+9],[x-4,y+26,x+9,y+7,x+25,y+9],[x+12,y+35,x-15,y+37,x-26,y+9]]);
 // A fine slub cloth, prefiltered by the existing texture mip chain.
 let seed=7713;
 const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(let y=0;y<704;y++){
   pen.fillStyle=y%2?'rgba(63,42,32,'+(.029+.034*rnd())+')':'rgba(241,226,200,'+(.019+.045*rnd())+')';
   pen.fillRect(0,y,1536,1)
 }
 for(let x=0;x<1536;x+=2){
   pen.fillStyle='rgba(56,49,42,'+(.042+.044*rnd())+')';
   pen.fillRect(x,0,1,704);
   for(let i=0;i<9;i++){
     pen.fillStyle='rgba(255,246,220,'+(.04+.07*rnd())+')';
     pen.fillRect(x,704*rnd(),1,2+17*rnd())
   }
 }
 // White swatch for all non-printed vertices (buttons, collar and skin).
 pen.fillStyle='#fff';pen.fillRect(0,0,45,43);
 bolt=new T.CanvasTexture(sheet);bolt.colorSpace=T.SRGBColorSpace;
 bolt.anisotropy=4;bolt.wrapS=T.RepeatWrapping;return bolt
}
function print(m){
 const g=m.geometry,{position:p,color:c}=g.attributes,uv=[];
 // All cloth is built as a neutral vertex field; other meshes share the drawcall.
 for(let i=0;i<p.count;i+=3){
    const ix=[];
    for(let j=i;j<i+3;j++){
      if(abs(c.getX(j)-c.getY(j))>.00001||abs(c.getY(j)-c.getZ(j))>.00001){
        uv.push(.013,.972);continue
      }
      const y=p.getY(j),x=p.getX(j),z=p.getZ(j)-.004;
      const angle=Math.atan2(x,z*1.52);
      const u=.5+angle/tau;
      ix.push(uv.length);uv.push(u,.034+y*1.78)
    }
    if(ix.length===3&&Math.max(...ix.map(k=>uv[k]))-Math.min(...ix.map(k=>uv[k]))>.5)
       for(const k of ix)if(uv[k]<.5)uv[k]+=1;
 }
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 if(typeof document==='undefined')return;
 m.material=m.material.clone();m.material.map=xiwan();m.material.roughness=.83;m.material.metalness=0
}
function buttons({strip,oval,thread},rows,limit){
 const at=y=>{const [,d,z]=rowAt(rows,y);return z-d-.0029};
 const placket=s=>rows.filter(r=>r[0]<=limit).map(([y])=>[s*.012,y,at(y)]);
 strip(sand,placket(-1),placket(1));
 thread(0xccac79,.0015,...placket(-1));
 for(const y of [.082,.17,.258,.346]){
   if(y>limit)break;
   oval(0xc79960,0,y,at(y)-.003,.006,.006,.002);
   oval(milk,0,y+.0006,at(y)-.0038,.005,.0049,.0021)
 }
}
export function summerHem(b,rows){
 b.loft(0xffffff,rows,36,.93,(v,a,j)=>.93+.055*sin(j*2+a*7));
 b.loft(ink,[[.001,.157,.112],[.015,.164,.117],[.035,.172,.125]],36);
 buttons(b,rows,.39);
 const m=b.mesh();print(m);return m;
}
// Cut & sew in metres.  Tension folds run to the actual side seams and
// placket, rather than translating the entire circumference of a ring.
function drape(rows,n=2){
 const out=[];
 for(let i=0;i<rows.length-1;i++){
   const a=rows[i],b=rows[i+1];for(let j=0;j<n;j++)out.push(a.map((p,k)=>mix(p,b[k]||0,j/n)));
 }
 out.push(rows.at(-1));return out
}
function jacket(b){
 const {loft,strip,thread,oval}=b;
 const body=[[.012,.189,.137,.007],[.018,.189,.137,.007],[.032,.187,.135,.007],[.058,.181,.128,.007],[.082,.173,.121,.005],[.105,.165,.116,.003],[.135,.157,.114,.001],[.17,.157,.113,.002],[.198,.162,.111,.002],[.238,.174,.116,.003],[.258,.18,.12,.002],[.287,.184,.122,.001],[.309,.19,.124,0],[.346,.194,.131,-.005],[.382,.202,.132,-.004],[.408,.206,.124,-.001],[.43,.206,.115,.002],[.46,.197,.103,.004],[.479,.176,.102,.005],[.493,.137,.094,.003],[.506,.106,.081,-.001],[.519,.087,.073,-.003],[.527,.073,.068,-.009]];
 const r=drape(body);
 const ripple=(a,y)=>{
   const f=abs(cos(a)),s=Math.sign(cos(a));
   const h=(s*.56+1.17)*.5;
   const press=bump(y-.124-.034*sin(a*3+1.04),.037)*sin(y*157+5*cos(3*a));
   const hang=cos(24*a+.71*cos(y*16)+2*y)*(.5+.5*sin(7*a+17*y));
   const drag=sin(18*a+51*y+s*.9)*bump(y-.287,.068);
   const arm=sin(153*y-8*a+sin(a*11))*bump(y-.363,.067)*bump(f-.82,.28);
   const fold=sin(18*a+2*cos(y*17+3*a))*bump(y-.196,.138);
   const cross=sin(122*y-7*a+sin(4*a))*bump(y-.07,.05);
   return (.84*press+.5*hang+.43*drag+.61*arm+.67*fold+.51*cross)*smooth(f*6)*(.24+.76*smooth((y-.013)*14));
 };
 loft(0xffffff,r,64,.979,(v,a)=>{
   const [x,y,z]=v,front=max(0,-sin(a)),side=abs(cos(a)),k=smooth((.52-y)*26),t=smooth((.22-y)*8);
   const f=ripple(a,y);
   const chest=bump(y-.365,.06)*bump(abs(x)-.081,.054)*front;
   v[1]+=(.008*sin(5*a+1.33)-.007*cos(2*a)+.003*sin(9*a-1))*t;
   const hem=smooth((.12-y)*12);
   v[0]*=1+.056*hem*abs(sin(a));
   v[2]+=.007*hem*side*sin(a);
   v[0]+=.0043*f*k*cos(a);
   v[2]+=.0044*f*k*sin(a)-.009*chest;
   if(z<0)v[2]+=.025*smooth((y-.369)/.119)*smooth((.081-abs(x))/.028);
   return .94+.026*chest+.093*f*k-.064*side-.09*bump(y-.3,.035)-.15*bump(y-.418,.057)*bump(side-.922,.122)-.093*bump(y-.022,.009);
 });
 // Tendons on a tapered neck and the hollow between the collarbones.
 loft(0xbc805f,[[.444,.079,.073,-.012],[.478,.073,.068,-.014],[.495,.067,.064,-.012],[.51,.056,.055,-.012],[.518,.052,.052,-.012],[.528,.041,.047,-.012],[.536,.036,.043,-.014]],44,.984,(v,a)=>{
   const y=v[1],x=v[0],f=max(0,-sin(a)),h=bump(abs(x)-(.015+.274*(y-.473)),.01)*f;
   const spine=bump(x,.011)*max(0,sin(a));
   v[2]-=.0046*h+.0027*spine+.003*f*bump(x,.012)*bump(y-.531,.014);
   return .81+.075*h-.087*spine-.17*smooth((y-.527)*14)-.126*f*bump(x,.021)*bump(y-.493,.015)+.056*sin(3*a)
 });
 // Continuous sternum blending into the recessed neck below the jaw.
 const arc=[[.347,.003,-.143],[.369,.011,-.142],[.386,.018,-.14],[.406,.025,-.13],[.43,.036,-.117],[.45,.044,-.107],[.469,.05,-.101],[.49,.055,-.091],[.501,.055,-.082],[.506,.054,-.076],[.512,.053,-.07],[.517,.045,-.065],[.524,.038,-.06],[.534,.03,-.053]];
 const P=[],C=[],I=[],N=22,base=new T.Color(0xc38a68);
 for(let j=0;j<arc.length;j++)for(let i=0;i<=N;i++){
    const [y,w,z]=arc[j],t=i/N*2-1,x=w*t;
    const notch=bump(t,.31)*bump(y-.48,.017),tendon=bump(abs(x)-.023,.009)*bump(y-.503,.02);
    const h=smooth((y-.484)*28),d=z+.007*t*t+.02*t*t*h+.0037*notch-.002*tendon;
    P.push(x,y,d);
    const f=.9-.12*notch+.061*tendon-.14*abs(t)**3-.079*h;
    C.push(base.r*f,base.g*f,base.b*f);
    const k=P.length/3-1;if(i&&j)I.push(k-N-2,k-1,k-N-1,k-N-1,k-1,k);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();
 const normal=g.attributes.normal;
 for(let i=0;i<normal.count;i++){
   const x=P[i*3],y=P[i*3+1],blend=smooth((y-.478)/.024);
   const dir=new T.Vector3(x*14,.302,-1).normalize();
   const q=new T.Vector3().fromBufferAttribute(normal,i).lerp(dir,blend).normalize();
   normal.setXYZ(i,q.x,q.y,q.z);
   const c=g.attributes.color;
   c.setXYZ(i,mix(c.getX(i),.45,blend),mix(c.getY(i),.218,blend),mix(c.getZ(i),.126,blend))
 }
 b.geo(g,skin);
 const at=y=>{const [,d,z]=rowAt(body,y);return z-d-.0021};
 const fly=r.filter(v=>v[0]>=.018&&v[0]<=.346);
 const placket=x=>fly.map(([y])=>[x,y,at(y)-.0004*cos(89*y)]);
 strip(0xbbb097,placket(-.014),placket(.014));
 strip(0xcfc3aa,placket(-.011),placket(.013));
 thread(0xb2a58f,.0009,...placket(-.012));
 for(const y of [.067,.137,.209,.279,.345]){
   oval(0x826655,0,y,at(y)-.0018,.0054,.0054,.0018);
   oval(0xeee3c6,0,y+.0005,at(y)-.0026,.0047,.0047,.0018);
   for(const s of [-1,1])oval(0x674b3c,s*.00145,y,at(y)-.0042,.00076,.00084,.00048)
 }
 // Turned stand, doubled lapels with a narrow teal edge and a visible roll line.
 loft(0x145459,[[.48,.078,.081,.001],[.504,.079,.079,.003],[.526,.072,.077,.004],[.533,.07,.075,.004]],44,.96,(v,a)=>{
   v[1]-=.099*max(0,-sin(a))**1.67;
   v[2]+=.014*max(0,-sin(a));return .88+.076*cos(3*a)-.08*sin(a)
 });
 for(const k of [-1,1]){
   const inn=[[.344,.003,-.145],[.38,.017,-.144],[.404,.026,-.134],[.427,.036,-.123],[.449,.046,-.11],[.467,.054,-.101],[.486,.059,-.095],[.502,.059,-.087],[.517,.062,-.07],[.526,.062,-.047]];
   const out=[[.349,.016,-.145],[.39,.053,-.143],[.426,.085,-.13],[.434,.081,-.127],[.443,.074,-.125],[.452,.088,-.118],[.462,.097,-.114],[.484,.093,-.098],[.501,.085,-.079],[.515,.078,-.049]];
   const pts=(t,dz)=>inn.map(([y,x,z],i)=>[k*mix(x,out[i][1],t),mix(y,out[i][0],t),mix(z,out[i][2],t)-dz]);
   strip(0xab967f,pts(0,0),pts(.14,.003));
   strip(0xccc1aa,pts(.14,.003),pts(.38,.005));
   strip(0xdacdb4,pts(.38,.005),pts(1,.002));
   thread(0x1a5b60,.0014,...pts(.97,.003));
   thread(0x927859,.00072,...pts(.12,.0035));
   thread(0xc6a672,.00125,[k*.053,.512,-.076],[k*.042,.479,-.096],[k*.023,.429,-.118],[0,.4,-.136]);
 }
 return print
}

// Woven band and sport watch use the same dimensions in all first-person views.
export function aguiWrist(b,start,end,s){
 const at=t=>start.map((v,i)=>mix(v,end[i],t));
 const band=(c,a,d,r)=>b.rod(c,at(a),at(d),r,r,24);
 b.rod(skin,start,end,.054,.0308,32);
 if(s>0){
    band(ink,.832,.908,.0377);band(mint,.843,.852,.0381);band(sun,.871,.89,.0384);
 }else{
    band(ink,.734,.847,.039);
    const [x,y,z]=at(.79);b.oval(0x374754,x-.006,y+.035,z,.021,.007,.021);
    b.oval(0x12283d,x-.006,y+.041,z,.018,.003,.018)
 }
}
const upper=s=>({loft,thread,box,oval})=>{
 const u=.017*s;
 // Slightly pronated forearm, elbow landmarks, biceps and triceps in one skin.
 loft(skin,[
   [-.591,.029,.029,0,u],[-.576,.031,.031,0,u],[-.547,.032,.033,0,u],
   [-.506,.036,.037,0,u],[-.454,.042,.046,-.004,u+s*.001],[-.404,.047,.052,-.005,u+s*.003],
   [-.369,.05,.053,-.004,u+s*.004],[-.341,.048,.05,.001,u+s*.002],[-.325,.044,.05,.005,u],
   [-.308,.044,.051,.008,u],[-.286,.048,.052,.009,u],[-.264,.05,.058,.005,u],
   [-.228,.054,.068,.003,s*.013],[-.198,.057,.071,.004,s*.011],[-.171,.059,.071,.007,s*.01],
   [-.14,.06,.073,.008,s*.01],[-.116,.066,.075,.006,s*.009],[-.072,.077,.078,0,s*.008],
   [-.026,.074,.078,0,0],[.021,.048,.055,0,-s*.009]
 ],30,.98,(v,a)=>{
   const y=v[1],f=max(0,-sin(a)),k=bump(y+.202,.049);
   const slim=smooth((y+.546)*6.15);
   v[2]*=1-.119*slim;
   v[0]=u+(v[0]-u)*(1-.09*slim);
   v[0]+=s*.0012*cos(5*a+11*y)*bump(y+.393,.076);
   v[2]-=.005*k*f*f;
   v[0]+=s*.003*bump(y+.184,.049)*cos(a);
   return .914+.044*k-.105*bump(y+.292,.021)*f-.23*smooth((y+.174)*27)-.046*bump(y+.561,.017)+.023*cos(3*a-y*11)
 });
 loft(0xc4b297,[
  [-.137,.075,.085,.003,.011*s],[-.128,.075,.086,.003,.013*s],[-.102,.081,.091,.005,.012*s],[-.073,.087,.094,.003,.01*s],[-.042,.091,.095,.001,.004*s],[-.015,.092,.096,0,-.001*s],[.008,.089,.094,0,-.005*s],[.033,.08,.085,.001,-.009*s],[.049,.068,.075,.002,-.018*s],[.061,.052,.061,.003,-.028*s],[.069,.036,.044,.002,-.04*s],[.075,.016,.027,.001,-.053*s]
 ],30,.92,(v,a)=>{
    const y=v[1],f=smooth((y+.125)*30)*(.63*sin(7*a+62*y)+.47*sin(14*a-y*13)+.49*cos(23*a+y*47)*bump(y+.076,.051));
    v[0]+=.0033*f*cos(a);v[1]+=.0022*sin(3*a+y*22);v[2]+=.0039*f*sin(a);
    return .921+.087*f-.126*bump(y+.118,.006)-.12*bump(y+.039,.017)*bump(cos(a)+s*.62,.29);
 });
 const cuff=(c,u,v,r)=>loft(c,[[u,.075+r,.085+r,.003,.012*s],[v,.077+r,.087+r,.004,.012*s]],32);
 cuff(0x196566,-.141,-.121,.0035);cuff(0x194452,-.125,-.118,.0046);cuff(0x71ad9d,-.135,-.132,.0055);
 thread(0x9b8969,.0011,[s*.051,.051,-.024],[s*.084,.014,-.029],[s*.094,-.028,-.034],[s*.092,-.075,-.037],[s*.085,-.121,-.027]);
 // Beach-club regatta stripe, short not full-length.
 if(s>0){
   oval(ink,.096,-.065,.002,.003,.023,.023);
   oval(sun,.098,-.063,.003,.003,.019,.018);
   thread(milk,.002,[.102,-.068,-.014],[.102,-.061,-.004],[.102,-.069,.009],[.102,-.064,.019]);
   loft(ink,[[-.55,.034,.035,0,u],[-.528,.036,.037,0,u]]);
   loft(mint,[[-.534,.0365,.0375,0,u],[-.531,.0365,.0375,0,u]]);
   loft(sun,[[-.546,.035,.036,0,u],[-.541,.0355,.0365,0,u]]);
 }else{
   loft(0x152b3a,[[-.552,.035,.036,0,u],[-.517,.037,.038,0,u]]);
   oval(0x586575,u-.034,-.534,0,.009,.023,.023);
   oval(0x111e2b,u-.041,-.534,0,.004,.02,.02);
   thread(mint,.00145,[u-.046,-.543,.005],[u-.046,-.534,0],[u-.046,-.534,-.014]);
   box(bronze,u-.037,-.534,.023,.006,.008,.005)
 }
 // Preserve wrist and elbow axes; fit sleeve, cuff and badge together.
 return m=>{
  const g=m.geometry,p=g.attributes.position,col=g.attributes.color;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    if(y<-.156)continue;
    const above=smooth((y+.156)*75);
    const k=(.115+.151*smooth((y+.141)*11))*above;
    const xx=(x-s*.009)*(1-k)+s*.009-.011*s*smooth((y+.126)*6.7);
    p.setXYZ(i,xx,y-.009*smooth((y-.009)*18),z*(1-k*.58));
    const shade=.96-.16*bump(y+.131,.016)*max(0,-s*x/.075);
    col.setXYZ(i,col.getX(i)*shade,col.getY(i)*shade,col.getZ(i)*shade)
  }
 }
};
function pelvis({loft,thread}){
 loft(navy,[[-.093,.095,.061,.036],[-.062,.15,.098,.019],[-.004,.174,.124,.01],[.055,.151,.107,.009],[.096,.138,.099]],32,.85);
 loft(ink,[[.017,.169,.124,.007],[.055,.154,.108,.006]],32);
 for(const k of [-1,1]){
   thread(sand,.0028,[k*.006,.014,-.122],[k*.015,-.004,-.124],[k*.017,-.021,-.122]);
   thread(surf,.002,[k*.026,-.015,.14],[k*.086,-.022,.125],[k*.141,-.014,.105])
 }
}
const lower=s=>({loft,thread,box})=>{
 // Knees and tapered calves share the same hinge mesh with the shorts.
 loft(skin,[[-.866,.034,.037,.001],[-.833,.035,.038,.003],[-.813,.036,.04,.002],[-.795,.038,.041,.002],
   [-.778,.036,.039,.003],[-.724,.038,.045,.007],[-.671,.047,.057,.014],[-.626,.056,.064,.019],[-.589,.06,.069,.019],
   [-.555,.06,.067,.015],[-.518,.055,.06,.008],[-.482,.051,.054,.004],[-.461,.052,.054,-.002],
   [-.442,.057,.059,-.003],[-.427,.058,.061,-.003],[-.405,.056,.061,0],[-.384,.059,.066,0],[-.341,.067,.075,.001],
   [-.305,.073,.084,.004],[-.275,.075,.09,.005],[-.222,.077,.091,.005]
 ],30,.98,(v,a)=>{
   const y=v[1],k=bump(y+.43,.028),f=max(0,-sin(a));
   v[2]-=.009*k*f**3;
   v[0]+=s*.003*bump(y+.588,.057);
   return .895-.11*k-.21*smooth((y+.358)*29)-.12*bump(y+.798,.039)+.034*cos(a*3-y*9)
 });
 const hem=(v,a)=>{
    const f=sin(a*4+v[1]*14);
    v[1]+=.004*f+.006*cos(a)*s;
    return .95+.053*f
 };
 loft(navy,drape([[-.323,.083,.091,.003,s*.005],[-.299,.085,.094,.004,s*.004],[-.27,.084,.094,.005,s*.004],
   [-.224,.086,.098,.004,s*.003],[-.177,.088,.104,.004,s*.002],[-.143,.09,.109,.006],[-.079,.094,.116,.006],
   [-.04,.095,.121,.006],[.008,.091,.114,.004],[.052,.07,.075,.006]
 ],2),32,.902,(v,a)=>{
    const y=v[1],f=hem(v,a),k=.63*sin(9*a+y*32)+.51*cos(62*y+16*a)+.38*cos(132*y-8*a);
    const wave=k*bump(y+.131,.134)*smooth((y+.298)*26);
    v[2]+=.0057*wave*sin(a);v[0]+=.0048*wave*cos(a);
    const shrink=1-.096*smooth((y+.008)*27);v[0]*=shrink;v[2]*=shrink;
    return .98*f-.14*wave-.064*cos(a*7+y*14)
 });
 const stripe=(c,y1,y2,r)=>loft(c,[[y1,.085+r,.094+r,.004,.004*s],[y2,.087+r,.096+r,.004,.004*s]],32,.86,hem);
 stripe(reef,-.325,-.298,.0008);stripe(sun,-.306,-.298,.0016);stripe(sand,-.294,-.287,.0016);
 thread(reef,.009,[s*.09,-.075,.023],[s*.091,-.115,.017],[s*.09,-.227,.011],[s*.09,-.298,.006]);
 thread(mint,.0024,[s*.091,-.071,.025],[s*.093,-.115,.02],[s*.093,-.227,.017],[s*.093,-.298,.014]);
 thread(surf,.004,[s*.082,-.121,-.047],[s*.067,-.07,-.084],[s*.038,-.054,-.103]);
 if(s<0){
   loft(surf,[[-.24,.005,.051,.003,-.086],[-.229,.011,.059,.003,-.084],[-.154,.011,.06,.003,-.087],[-.146,.006,.056,.003,-.087]],16,.62);
   thread(mint,.0021,[-.095,-.177,-.05],[-.099,-.177,0],[-.094,-.177,.046]);
   box(sun,-.1,-.185,.028,.004,.022,.009)
 }
};
const shoe=s=>({loft,thread,box})=>{
 loft(0x153146,[[-.09,.048,.116,-.054],[-.085,.059,.128,-.059],[-.078,.062,.132,-.061]],24,.71);
 loft(milk,[[-.081,.061,.131,-.061],[-.075,.063,.134,-.061],[-.058,.063,.134,-.061]],24,.7);
 loft(0xe4dcc1,[[-.061,.062,.133,-.062],[-.041,.062,.13,-.061],[-.023,.061,.108,-.046],[-.012,.057,.089,-.024],[.009,.052,.063,-.006],[.023,.049,.054,.001]],24,.78);
 loft(reef,[[.011,.053,.062,-.006],[.025,.048,.056,-.001],[.032,.042,.045,0]],24,.86);
 for(let i=0;i<3;i++){
   const y=-.021+.008*i,z=-.145+.015*i;
   thread(ink,.0023,[-.031,y-.006,z+.005],[0,y,z],[.031,y-.006,z+.005]);
 }
 thread(reef,.006,[s*.057,-.045,.041],[s*.064,-.033,-.03],[s*.063,-.054,-.099]);
 thread(mint,.0027,[s*.059,-.036,.029],[s*.064,-.026,-.03],[s*.064,-.045,-.083]);
 box(ink,0,-.028,.068,.039,.046,.01);
 box(sun,0,-.019,.066,.016,.049,.011,-.21);
}
// Palm, then five tapered digit sweeps. Keep the old hand anchors & contact envelope.
const relaxed=s=>({loft,oval,thread,geo})=>{

 loft(skin,[[-.083,.011,.029,.002,0],[-.076,.016,.036,.001,.001*s],[-.065,.02,.041,0,.001*s],[-.048,.023,.041,0,.001*s],[-.033,.024,.038,-.001,.001*s],[-.02,.025,.033,-.001,0],[-.006,.025,.03,0,0],[.009,.027,.03,0,0],[.015,.026,.03,0,0]],18,.844,(v,a)=>{
    const f=max(0,s*cos(a)),y=v[1],z=v[2];
    v[0]+=s*.0024*f*bump(y+.058,.018)*cos(z*332-.4);
    return .863+.088*f-.068*bump(y+.008,.005)-.068*bump(y+.074,.01)
 });
 function finger(line,width,c,thumb=false){
   const a=new T.CatmullRomCurve3(line.map(v=>new T.Vector3(...v)));
   const N=8,K=8,grid=new T.TubeGeometry(a,N,1,K,false),p=grid.attributes.position,colors=[];
   const base=new T.Color(c);
   for(let i=0;i<=N;i++){
     const t=i/N,centre=a.getPointAt(t),r=width*(1-.21*t+.07*cos(t*PI*4.6)-.72*smooth((t-.84)*6.25));
     for(let j=0;j<=K;j++){
       const n=i*(K+1)+j,x=p.getX(n)-centre.x,y=p.getY(n)-centre.y,z=p.getZ(n)-centre.z;
       p.setXYZ(n,centre.x+r*x,centre.y+r*y,centre.z+r*z*.93);
       const shade=.84+.065*s*x-.052*cos(t*PI*4.6)-.16*(1-t)**3;
       colors.push(base.r*shade,base.g*shade,base.b*shade)
     }
   }
   grid.setAttribute('color',new T.Float32BufferAttribute(colors,3));grid.computeVertexNormals();geo(grid,c);
   const nail=a.getPointAt(.787);
   if(!thumb)oval(0xce906f,nail.x+s*width*.62,nail.y-width*.42,nail.z,width*.31,width*.47,width*.56,0,0,-s*.64);
 }
 for(let i=0;i<4;i++){
   const z=-.0288+.0191*i,f=[.116,.124,.119,.106][i],r=.0105-.00052*i;
   finger([[s*.002,-.063,z],[s*.003,-.081,z],[-s*.001,-f+.012,z+.001],[-s*.008,-f,z+.002],[-s*.022,-f-.008,z+.002]],r,skin)
 }
 finger([[-.009*s,-.023,-.017],[-.015*s,-.046,-.033],[-.019*s,-.063,-.042],[-.027*s,-.076,-.043],[-.034*s,-.087,-.039]],.0148,skin,true);
 oval(0xc58c6b,-s*.026,-.079,-.051,.0057,.0076,.0029,.25,0,-s*.55)
};

export const agui={face,hair,jacket,pelvis,
 blink(m,time){
   const t=(time+1.07)%4.31;
   m.morphTargetInfluences[0]=t>.152?0:sin(PI*t/.152)**2;
   m.morphTargetInfluences[1]=.24+.19*sin(.711*time+.47)+.045*sin(1.79*time);
 }};
for(const k of [-1,1]){
 agui['hand'+k]=relaxed(k);agui['upper'+k]=upper(k);agui['thigh'+k]=lower(k);agui['sneaker'+k]=shoe(k)
}

