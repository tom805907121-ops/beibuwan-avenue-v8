// Xiwan streetwear • metres, Y up, -Z forward. Geometry shared; poses are instance-local.
import * as T from 'three';
import {builder} from './street-mesh.js';
const pi=Math.PI,tau=2*pi,mix=T.MathUtils.lerp,clamp=T.MathUtils.clamp;
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const hair=0x171b22,litHair=0x292932,skin=0xd99972,warm=0xbc7159,lip=0x974d47;
const blue=0x284757,light=0x426173,shadow=0x1d3543,cuff=0x172834,zip=0xe08b55;
const twill=0x2b3445,edge=0x424c5a,sole=0xe7e5d9,tee=0xf2e9d6,ink=0x171e27,brass=0xcfaf7a;
const vec=(...v)=>new T.Vector3(...v);
export function studio(){
 const b=builder();
 function surface(c,pts,faces,tones){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(faces);
  if(tones)g.setAttribute('color',new T.Float32BufferAttribute(tones,3));
  g.computeVertexNormals();b.geo(g,c)
 }
 // Elliptical sweeps. Duplicate the rim for hard cap normals instead of pinching one vertex.
 function loft(c,rows,n=20,power=.91,shape){
  const pts=[],faces=[],colors=[],base=new T.Color(c);
  const bend=v=>Math.sign(v)*Math.abs(v)**power;
  for(let j=0;j<rows.length;j++){
   const [y,w,d,z=0,x=0]=rows[j];
   for(let i=0;i<n;i++){
    const a=i*tau/n, v=[x+w*bend(Math.cos(a)),y,z+d*bend(Math.sin(a))];
    const tone=shape?.(v,a,j)??1;
    pts.push(...v);colors.push(base.r*tone,base.g*tone,base.b*tone);
    if(j){const u=j*n+i,k=j*n+(i+1)%n;faces.push(u-n,u,k-n,k-n,u,k)}
   }
  }
  const k=pts.length/3;
  for(const from of [0,k-n])for(let j=from*3;j<(from+n)*3;j++){pts.push(pts[j]);colors.push(colors[j])}
  for(let i=1;i<n-1;i++)faces.push(k,k+i,k+i+1,k+n,k+n+i+1,k+n+i);
  surface(c,pts,faces,colors)
 }
 function thread(c,r,...p){
  const curve=new T.CatmullRomCurve3(p.map(a=>vec(...a)));
  const g=new T.TubeGeometry(curve,Math.max(3,(p.length-1)*3),r,6,false);
  b.geo(g,c)
 }
 function line(c,r,...pts){for(let i=1;i<pts.length;i++)b.rod(c,pts[i-1],pts[i],r,r,6)}
 // Ribbon, oriented to the viewer vector. Useful for woven bands, fabric and inset eyelids.
 function strip(c,left,right,front=[0,0,-1]){
  const pts=[],faces=[];
  for(let i=0;i<left.length;i++){
   pts.push(...left[i],...right[i]);
   if(i){
    const k=i*2,v=vec(...right[i-1]).sub(vec(...left[i-1])),w=vec(...left[i]).sub(vec(...left[i-1]));
    if(v.cross(w).dot(vec(...front))>0)faces.push(k-2,k-1,k,k-1,k+1,k);
    else faces.push(k-2,k,k-1,k-1,k,k+1)
   }
  }
  surface(c,pts,faces)
 }
 return {...b,loft,line,thread,strip}
}
// Continuous skinned sleeves/trouser legs: the central bone preserves elbow and knee volume.
// Geometry positions are relative to the shoulder/hip; the two outside bones share a hinge.
export function rigPart(source,jx,jy,span){
 const g=source.geometry;
 if(!g.attributes.skinIndex){
  const p=g.attributes.position,index=[],weight=[];
  for(let i=0;i<p.count;i++){
   const u=clamp((jy-p.getY(i))/span,-1,1),b=Math.abs(u);
   index.push(1,u<0?0:2,0,0);weight.push(1-b,b,0,0)
  }
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(index,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(weight,4))
 }
 const m=new T.SkinnedMesh(g,source.material),base=new T.Bone(),mid=new T.Bone(),end=new T.Bone();
 m.name=source.name;m.castShadow=m.receiveShadow=true;m.add(base);base.add(mid,end);
 mid.position.set(jx,jy,0);end.position.copy(mid.position);
 m.bind(new T.Skeleton([base,mid,end]));
 // The rest-pose bounding sphere is insufficient for a high kick or a folded elbow.
 m.boundingSphere=new T.Sphere(vec(0,-.245,0),.88);
 const rest=new T.Quaternion();
 return {m,end,bend(){mid.quaternion.copy(rest).slerp(end.quaternion,.5)}}
}
function sculptFace({loft,strip,oval,thread,line}){
 // z(x,y) is shared by the face and every inlaid detail. No detached eyes, nose or lips.
 const rows=[[-.021,.022,.028,-.056],[-.018,.036,.045,-.043],[-.011,.05,.061,-.03],[.002,.061,.071,-.022],[.016,.0685,.079,-.015],[.025,.0727,.0837,-.011],[.032,.0758,.0864,-.009],[.041,.0795,.0892,-.007],[.047,.0818,.091,-.006],[.052,.0835,.0925,-.005],[.058,.0855,.094,-.0042],[.065,.0875,.0955,-.0034],[.074,.0891,.0971,-.0026],[.083,.09,.098,-.002],[.093,.089,.098,-.002],[.102,.089,.098,-.001],[.111,.089,.097,0],[.128,.09,.098,.001],[.146,.088,.096,.005],[.168,.083,.092,.007],[.188,.063,.073,.01],[.201,.04,.047,.012]];
 const bump=(a,w)=>Math.exp(-((a/w)**2));
 function sculpt(x,y){
  const q=Math.abs(x);
  return .009*bump(y-.082,.017)*bump(q-.036,.021)
   -.004*bump(y-.103,.011)*bump(q-.037,.027)
   -.003*bump(y-.065,.023)*bump(q-.046,.023)
   -.004*bump(y-.029,.009)*bump(x,.027)
   -.014*bump(y-.064,.028)*bump(x,.011)
   -.008*bump(y-.057,.009)*bump(x,.014)
   -.007*bump(y-.053,.006)*bump(q-.011,.006)
 }
 const power=.85;
 const front=(x,y)=>{
  let j=0;while(j<rows.length-2&&y>rows[j+1][0])j++;
  const a=rows[j],b=rows[j+1],t=(y-a[0])/(b[0]-a[0]),w=mix(a[1],b[1],t),d=mix(a[2],b[2],t);
  return mix(a[3],b[3],t)-d*Math.max(0,1-Math.abs(x/w)**(2/power))**(power/2)+sculpt(x,y)
 };
 loft(skin,rows,72,power,(v,a)=>{
  const [x,y]=v,q=Math.abs(x);
  if(Math.sin(a)>0)return .88;
  v[2]+=sculpt(x,y);
  return .98-.16*bump(y-.082,.017)*bump(q-.037,.024)-.15*bump(y-.048,.006)*bump(x,.017)-.15*smooth((y-.105)*26)-.12*smooth((.016-y)*33)+.05*bump(y-.057,.026)*bump(q-.045,.024)
 });
 const band=(c,start,end,mid,width,raise,steps=14)=>{
  const d=[],u=[];
  for(let i=0;i<=steps;i++){
   const t=i/steps,x=mix(start,end,t),y=mid(t),r=width(t),z=raise(t);
   d.push([x,y-r,front(x,y-r)-z]);u.push([x,y+r,front(x,y+r)-z])
  }
  strip(c,d,u)
 };
 for(const k of [-1,1]){
  oval(skin,k*.09,.068,.002,.015,.031,.018);
  oval(warm,k*.1,.069,.001,.005,.019,.012);
  thread(0xe7ac83,.0027,[k*.1,.055,.012],[k*.104,.084,.009],[k*.1,.089,-.006],[k*.097,.072,-.011]);
  const eye=t=>.081+.0027*t+.0013*Math.sin(pi*t);
  band(0xe6d9c7,k*.018,k*.054,eye,t=>.0051*Math.sin(pi*t),()=>.0013);
  for(const [tone,r,rise] of [[0x4d3027,.0055,.0019],[0x18191c,.0036,.0024]]){
   band(tone,k*(.035-r),k*(.035+r),()=>.0835,t=>r*Math.sqrt(4*t*(1-t)),()=>rise,10)
  }
  const x=k*.033;oval(tee,x,.085,front(x,.085)-.003,.0012,.0011,.0009);
  band(0x312324,k*.017,k*.058,t=>eye(t)+Math.sin(pi*t)*.0044,t=>.0006+.0009*Math.sin(pi*t),()=>.003);
  band(0xa46048,k*.021,k*.055,t=>eye(t)+Math.sin(pi*t)*.0054+.0037,t=>.00066*Math.sin(pi*t),()=>.0019);
  band(0x372a27,k*.015,k*.065,t=>.099+.003*Math.sin(t*pi)+.003*t-.004*t**7,t=>.0032*Math.sin(pi*(.13+.87*t))**.65,()=>.0019);
  band(0x96513a,k*.004,k*.013,t=>.051+.001*Math.sin(t*pi),t=>.0013*Math.sin(t*pi),()=>.0017,7)
 }
 const smile=t=>.029+.004*(2*t-1)**2+.0006*Math.sin(2*pi*t);
 band(0xb86552,-.022,.022,t=>smile(t)+.001,t=>.002*Math.sin(pi*t),()=>.0014);
 band(0xbf7159,-.02,.02,t=>smile(t)-.0023,t=>.0025*Math.sin(pi*t),()=>.0014);
 band(0x783d37,-.023,.023,smile,t=>.0009*Math.sin(pi*t)**.45,()=>.0028)
}
function build(kit){
 const shapes={};
 function part(key,fn){
  const b=studio(),finish=(kit?.[key]??fn)(b);
  const m=b.mesh();m.name=key;shapes[key]=m;
  if(typeof finish==='function')finish(m);
  // Baked soft occlusion along hems and between cloth panels.
  const {position:p,color:d,normal:n}=m.geometry.attributes;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),nx=n.getX(i),nz=n.getZ(i);
   let shade=1;
   if(key==='face')shade=.94+.06*smooth((y+.02)*12);
   else if(key==='jacket')shade=.82+.18*smooth((y-.04)*3)-.15*smooth((Math.abs(x)-.115)*13);
   else if(key==='pelvis'||key.startsWith('thigh'))shade=.94-.19*smooth((y+.18)*5);
   else if(key.startsWith('upper')||key.startsWith('lower'))shade=.91+.08*Math.sign(x)*nx;
   else if(key.startsWith('calf'))shade=.86+.14*smooth((y+.41)*6);
   d.setXYZ(i,d.getX(i)*shade,d.getY(i)*shade,d.getZ(i)*shade)
  }
 }
 part('pelvis',({loft,box,line})=>{
  loft(twill,[[-.095,.096,.062,.036],[-.067,.153,.098,.021],[-.004,.175,.127,.008],[.062,.161,.115,.008],[.1,.155,.107]]);
  loft(ink,[[.052,.162,.119,.007],[.089,.16,.115,.006]]);
  for(const k of [-1,1]){
   box(edge,k*.085,.006,.118,.095,.073,.009,0,k*.21,k*.08);
   line(0x685e55,.003,[k*.037,.02,.131],[k*.095,.014,.128],[k*.128,.021,.107])
  }
 });
 part('jacket',({loft,line,box,oval,rod,geo,strip,thread})=>{
  loft(blue,[[.039,.144,.104,.009],[.074,.167,.119,.005],[.109,.179,.123,.009],[.142,.171,.114,.008],[.164,.176,.121,.006],[.224,.168,.111,.007],[.297,.184,.119,-.001],[.364,.2,.13,-.006],[.423,.214,.124,.003],[.461,.213,.108,.009],[.49,.169,.092,.008],[.514,.105,.081,.004]],28,.91,(v,a,i)=>{
   const f=Math.sin(2*a+v[1]*45),k=smooth((.275-v[1])*10)*smooth((v[1]-.042)*22);v[1]+=.009*k*f;v[2]+=.002*k*Math.sin(a*4);
   return 1+.078*f*k-.026*Math.cos(8*a)
  });
  loft(cuff,[[.028,.157,.11,.004],[.075,.166,.121,.006],[.083,.17,.122,.007]]);
  loft(skin,[[.462,.081,.076],[.524,.062,.063,-.009],[.625,.056,.059,-.021]]);
  loft(tee,[[.471,.085,.092,-.014],[.498,.073,.08,-.017],[.517,.072,.07,-.023],[.521,.068,.068,-.021]]);
  loft(shadow,[[.474,.129,.1,.019],[.517,.111,.088,.028],[.54,.098,.082,.029]],22,.92,(v,a)=>{v[1]-=.042*smooth(-Math.sin(a));return .95-.14*Math.sin(a)});
  // Exposed T-shirt, zipper tape and two panel seams.
  const channel=[[.04,.032,-.111],[.081,.033,-.119],[.112,.034,-.118],[.143,.034,-.111],[.167,.034,-.118],[.23,.033,-.111],[.299,.034,-.124],[.363,.034,-.14],[.422,.039,-.129],[.454,.043,-.111],[.488,.057,-.103],[.506,.067,-.091]];
  strip(tee,...[-1,1].map(k=>channel.map(([y,x,z])=>[k*x,y,z])));
  for(const k of [-1,1]){
   thread(cuff,.006,...channel.map(([y,x,z])=>[k*x,y,z-.001]));
   thread(0x657985,.0015,...channel.map(([y,x,z])=>[k*(x-.002),y,z-.007]));
   thread(light,.003,[k*.054,.432,.129],[k*.128,.414,.112],[k*.181,.405,.078]);
   line(shadow,.007,[k*.083,.122,-.104],[k*.139,.21,-.071],[k*.143,.237,-.061]);
   line(0x78969d,.002,[k*.086,.126,-.109],[k*.141,.212,-.076]);
   thread(shadow,.003,[k*.144,.471,-.068],[k*.132,.424,-.104],[k*.13,.323,-.102]);
   line(light,.004,[k*.063,.098,.125],[k*.115,.127,.102],[k*.151,.154,.071]);
   line(cuff,.004,[k*.118,.25,.092],[k*.128,.173,.091],[k*.133,.143,.085]);
  }
  box(brass,.037,.26,-.125,.012,.031,.007);
  box(zip,-.082,.352,-.126,.051,.017,.009,0,-.29);

  // Shoulder webbing with joined edges and solid underside; follows both sides of the jacket.
  const strap=[[-.146,.076,.082],[-.1,.18,.118],[-.049,.291,.127],[.03,.384,.129],[.091,.453,.112],[.126,.496,.082],[.13,.514,.016],[.126,.498,-.046],[.104,.455,-.106],[.048,.375,-.149],[.023,.336,-.154],[-.039,.241,-.134],[-.082,.184,-.121],[-.129,.12,-.103],[-.161,.083,-.054],[-.167,.074,.015],[-.146,.076,.082]];
  const web=[],indices=[];
  for(let i=0;i<strap.length;i++){
   const p=vec(...strap[i]),v=vec(...strap[(i+1)%(strap.length-1)]).sub(vec(...strap[(i+strap.length-2)%(strap.length-1)])).normalize();
   const n=vec(p.x<-.1?-.42:0,p.y>.43?(p.y-.43)*12:0,p.z*8).normalize(),w=v.clone().cross(n).normalize();
   for(const [x,d] of [[-.021,0],[.021,0],[.021,-.007],[-.021,-.007]])web.push(...p.clone().addScaledVector(w,x).addScaledVector(n,d).toArray());
   if(i)for(let j=0;j<4;j++){const a=4*i+j,b=4*i+(j+1)%4;indices.push(a-4,b-4,a,b-4,b,a)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(web,3));g.setIndex(indices);g.computeVertexNormals();geo(g,ink);
  // Padded oxford sling with a curved gusset, stitched zip and leather pull.
  const angle=v=>{const [x,y]=v;v[0]=-.028+x*.952-y*.306;v[1]=.217+x*.306+y*.952;return .88+.12*smooth((y+.072)*18)};
  loft(ink,[[-.074,.087,.022,.135],[-.069,.107,.034,.135],[-.052,.116,.042,.135],[.04,.117,.043,.135],[.061,.11,.039,.135],[.073,.088,.031,.135],[.077,.065,.023,.135]],24,.54,angle);
  loft(0x384047,[[-.058,.081,.012,.175],[-.052,.099,.019,.175],[-.041,.104,.02,.175],[.017,.104,.02,.175],[.029,.099,.018,.175],[.035,.088,.014,.175]],22,.54,angle);
  const seam=(c,r,y,depth)=>thread(c,r,...[-.101,-.084,0,.087,.102].map(x=>{const v=[x,y,depth-(Math.abs(x)>.1?.011:.001)];angle(v);return v}));
  seam(0x0f171d,.004,.025,.195);seam(0x858d91,.0016,.027,.199);seam(0x737f82,.0012,-.045,.196);
  box(zip,-.116,.196,.199,.011,.039,.009,0,0,.08);
  box(0xc3ad83,.024,.219,.198,.038,.017,.005,0,0,.31);
  box(0x52595c,.059,.414,.127,.053,.043,.011,0,0,-.58);
  box(ink,.059,.414,.135,.036,.029,.007,0,0,-.58)
 });
 part('face',sculptFace);
 part('hair',({loft,oval,thread})=>{
  // A side part and tapered nape shaped on one continuous swept shell.
  loft(hair,[[.039,.057,.042,.06],[.057,.076,.047,.061],[.083,.089,.067,.047],[.105,.095,.089,.026],[.123,.098,.102,.011],[.146,.1,.11,.004],[.167,.1,.114,.001],[.187,.093,.108,.003],[.206,.079,.09,.006],[.218,.057,.068,.01],[.225,.033,.041,.012],[.228,.011,.012,.014]],40,.94,(v,a,i)=>{
   const [x,y]=v,f=Math.max(0,-Math.sin(a)),t=smooth((y-.115)*10),part=Math.exp(-(((x-.047)/.008)**2));
   v[1]+= (.028-.008*Math.sin(5*a+.8)+.004*Math.cos(2*a))*f*(1-t)-x*.09*t;
   v[0]-=.014*t;v[2]+=.008*f*part+.006*f*f*Math.sin(pi*t);
   return .93+.085*Math.sin(19*a+y*37)*smooth((y-.095)*18)-.26*part*f-.14*(1-t)
  });
  for(const k of [-1,1]){
   loft(hair,[[.067,.004,.005,-.026,k*.087],[.077,.007,.013,-.023,k*.087],[.099,.01,.025,-.023,k*.086],[.124,.012,.043,-.017,k*.084],[.146,.011,.047,-.015,k*.083]],12);
  }
 });
 part('helmet',({loft,oval,box,line,thread})=>{
  const rim=[[.02,.077,.056,.059],[.037,.092,.06,.061],[.078,.112,.077,.051],[.102,.12,.09,.043],[.126,.126,.105,.025],[.141,.127,.123,.009],[.168,.126,.127,.007],[.195,.119,.116,.009],[.22,.099,.098,.012],[.239,.073,.071,.014],[.25,.044,.044,.015],[.254,.016,.018,.015]];
  loft(sole,rim,32,.93,(v,a,j)=>{const stripe=Math.abs(v[0]);return (j<2?.56:j===2?.84:1)-.035*Math.cos(4*a)});
  loft(ink,[[.023,.081,.056,.061],[.034,.093,.06,.062],[.04,.099,.061,.062]],24);
  loft(0x304652,[[.077,.114,.077,.052],[.087,.117,.082,.05],[.093,.119,.085,.046]],28);
  loft(zip,[[.094,.119,.086,.046],[.099,.122,.089,.044]],26);
  oval(ink,0,.145,-.065,.133,.012,.104);
  oval(0x3b515c,0,.15,-.065,.13,.01,.102);
  box(ink,0,.132,.129,.065,.022,.005);
  box(zip,0,.132,.133,.042,.007,.002);
  for(const k of [-1,1]){
   oval(ink,k*.099,.078,.009,.024,.068,.055);oval(edge,k*.115,.084,.014,.013,.036,.036);
   oval(brass,k*.127,.084,.014,.003,.011,.011);
   thread(ink,.006,[k*.11,.077,-.014],[k*.085,.038,-.027],[k*.064,.002,-.034],[k*.045,-.015,-.045],[0,-.025,-.068])
  }
 });

 for(const s of [-1,1]){
  // Root-local sweeps stay continuous through each bend. Sparse folds point to load-bearing seams.
  const wrinkles=(v,a,j)=>{
   const f=Math.sin(53*v[1]+2*a)*.6+Math.sin(113*v[1]+3*a)*.4;
   v[1]+=.005*f;v[2]+=.0018*f;return .985+.047*f
  };
  part('upper'+s,({loft,thread,oval,box})=>{
   const u=.017*s;
   const rows=[
    [-.568,.042,.041,0,u],[-.546,.049,.048,0,u],[-.532,.054,.052,0,u],[-.505,.051,.05,0,u],[-.486,.055,.052,0,u],
    [-.459,.056,.056,.001,u],[-.418,.06,.062,.004,u],[-.37,.065,.064,.005,u],[-.343,.063,.066,.004,u],[-.326,.064,.065,.002,u],[-.308,.065,.066,0,u],[-.289,.065,.065,.001,u],[-.269,.064,.065,.005,.015*s],[-.25,.067,.066,.006,.014*s],[-.232,.065,.067,.004,.013*s],
    [-.192,.069,.071,0,.012*s],[-.147,.071,.078,0,.011*s],[-.105,.073,.079,-.001,.01*s],[-.065,.075,.081,0,.006*s],
    [-.027,.074,.082,0,0],[.009,.067,.076,0,-.009*s],[.043,.053,.063,0,-.02*s],[.06,.037,.042,0,-.029*s],[.067,.019,.022,0,-.033*s]];
   loft(blue,rows,22,.96,wrinkles);
   loft(cuff,[[-.582,.04,.041,0,u],[-.574,.044,.044,0,u],[-.552,.047,.049,0,u],[-.544,.051,.05,0,u]],18);
   loft(light,[[-.159,.073,.08,0,s*.011],[-.15,.074,.081,0,s*.011]],20);
   thread(light,.0024,[s*.027,.041,-.029],[s*.072,-.037,-.032],[s*.081,-.103,-.029],[s*.08,-.149,-.023]);
   thread(light,.002,[s*.075,-.154,.039],[s*.079,-.239,.03],[s*.081,-.305,.028],[s*.079,-.381,.029],[s*.069,-.49,.027],[u+s*.049,-.529,.025]);
   if(s===1){
    oval(cuff,.082,-.104,0,.006,.035,.03);
    oval(zip,.086,-.104,0,.004,.029,.025);
    thread(tee,.0022,[.09,-.108,-.018],[.091,-.101,-.004],[.091,-.109,.007],[.09,-.1,.018])
   }else{
    loft(ink,[[-.596,.035,.035,0,u],[-.571,.037,.037,0,u]]);
    box(0x6b7076,u-.035,-.584,0,.009,.034,.036);
    box(0x22323b,u-.041,-.584,0,.006,.027,.028)
   }
  });
  part('hand'+s,b=>palm(b,s,skin));
  part('grip'+s,({loft,oval,thread,rod})=>{
   // In this local frame +Z is toward sleeve, X is the axis of the handlebar.
   oval(skin,0,.011,.051,.035,.026,.043,-.23);
   oval(skin,0,.025,.02,.045,.023,.035,.12);
   for(let i=0;i<4;i++){
    const x=(i-1.5)*s*.019,short=i===3?.005:0,r=.0107-i*.00035;
    thread(skin,r,[x,.033,.024],[x,.032,.002],[x,.025,-.019+short],[x,.012,-.03+short],[x,-.007,-.031+short],[x,-.022,-.019+short],[x,-.025,-.006]);
    oval(skin,x,-.025,-.006,r,r,r)
   }
   thread(skin,.013,[-s*.022,.013,.048],[-s*.039,.001,.033],[-s*.046,-.016,.017],[-s*.038,-.023,-.002]);
  });
  part('thigh'+s,({loft,thread,box})=>{
   loft(twill,[[-.844,.052,.056],[-.817,.056,.057,.002],[-.793,.055,.056,.005],[-.772,.06,.06,.005],[-.741,.056,.06,.006],[-.693,.057,.063,.008],[-.622,.064,.07,.014],[-.559,.067,.073,.013],[-.513,.067,.069,.006],[-.485,.066,.066,.005],[-.467,.064,.068,.001],[-.449,.066,.068,0],[-.43,.067,.069,-.002],[-.411,.067,.069,-.002],[-.394,.067,.07,-.003],[-.372,.069,.068],[-.35,.067,.072],[-.292,.074,.081,.001],[-.211,.081,.094,.004],[-.138,.086,.104,.007],[-.074,.091,.112,.007],[-.023,.091,.113,.005],[.013,.083,.104],[.055,.067,.072]],22,.95,wrinkles);
   loft(edge,[[-.847,.055,.058],[-.83,.058,.06],[-.824,.057,.061]]);
   thread(edge,.0022,[s*.089,-.057,.023],[s*.082,-.208,.018],[s*.067,-.367,.016],[s*.069,-.437,.011],[s*.067,-.55,.017],[s*.06,-.678,.009],[s*.055,-.779,.009]);
   thread(edge,.004,[s*.078,-.1,-.044],[s*.064,-.065,-.076],[s*.024,-.048,-.104]);
   if(s<0){
    loft(0x323f51,[[-.244,.004,.042,0,-.081],[-.234,.01,.057,0,-.08],[-.154,.012,.061,0,-.083],[-.149,.008,.056,0,-.085]],14,.65);
    thread(edge,.0025,[-.09,-.173,-.059],[-.096,-.188,0],[-.091,-.173,.059]);
    box(0x677785,-.097,-.181,0,.003,.006,.027)
   }
  });
  part('sneaker'+s,({loft,box,thread,oval})=>{
   loft(0x394046,[[-.09,.048,.117,-.054],[-.086,.059,.129,-.059],[-.08,.062,.132,-.061]],20,.69);
   loft(sole,[[-.082,.061,.131,-.061],[-.076,.063,.134,-.061],[-.057,.063,.134,-.061]],20,.69);
   loft(0x566369,[[-.058,.062,.133,-.062],[-.037,.062,.13,-.061],[-.022,.061,.113,-.047],[0,.057,.086,-.018],[.027,.056,.067],[.047,.055,.062,.004],[.052,.054,.059,.004]],20,.76);
   for(let i=0;i<4;i++){
    const y=-.014+.0095*i,z=-.127+.0147*i;
    thread(tee,.003,[-.034,y-.005,z+.004],[0,y,z],[.034,y-.005,z+.004])
   }
   thread(sole,.006,[s*.057,-.038,.036],[s*.063,-.021,-.04],[s*.062,-.045,-.105]);
   box(zip,0,-.017,.068,.037,.044,.011);
   box(0x414e55,0,-.015,.075,.021,.023,.003)
  })
 }
 return shapes
}
// A resting hand has an angled thumb and naturally staggered, slightly curled fingers.
export function palm({loft,oval,thread,rod},s,c,small=false,hold=false){
 loft(c,[[-.084,.015,.028],[-.073,.022,.038],[-.044,.026,.041],[-.02,.027,.033],[-.003,.027,.029],[.017,.026,.029]],small?10:14,.84);
 for(let i=0;i<4;i++){
  const z=-.029+.0185*i,f=[.113,.121,.115,.104][i],r=.0105-.00045*i;
  if(small){
   const middle=[.007*s,-(hold?.082:f-.017),z],end=[(hold?-.029:-.014)*s,-(hold?.089:f),z+.002];
   rod(c,[.003*s,-.063,z],middle,r,r*.94,7);
   rod(c,middle,end,r*.93,r*.81,7);
   if(hold)rod(c,end,[-.033*s,-.07,z+.004],r*.79,r*.7,7)
  }
  else {
   thread(c,r,[s*.004,-.066,z],[s*.003,-f+.02,z],[-s*.005,-f,z+.003],[-s*.019,-f-.009,z+.004]);
   oval(c,-s*.019,-f-.009,z+.004,r*.91,r*.92,r*.91)
  }
 }
 if(small)oval(c,-.022*s,-.05,-.034,.015,.03,.014,.22);
 else thread(c,.013,[-.012*s,-.028,-.02],[-.02*s,-.052,-.039],[-.023*s,-.071,-.04],[-.032*s,-.083,-.035])
}

const bodies=new Map();
const quat=()=>new T.Quaternion();
const downAxis=vec(0,-1,0);
function gripIK(s,bike,chest,arm,lower,grip,blend){
 // Handlebar position measured in scooter.glb after fleet normalization. Steering wheel
 // contact uses the two points beside the hub for the open buggy and shuttle.
 const toLocal=chest.quaternion.clone().invert().multiply(chest.parent.quaternion.clone().invert());
 const q=quat().setFromEuler(bike?new T.Euler(0,-s*.432,-s*.069,'YXZ'):new T.Euler(.38,0,-s*1.05,'XZY')).premultiply(toLocal);
 const target=bike?vec(.266*s,.271,-.469):vec(.124*s,.39,-.436);
 const offset=vec(0,.01,.068).applyQuaternion(q);
 const wrist=target.applyQuaternion(toLocal).add(offset).sub(arm.position);
 const l=lower.position.length(),r=.273,d=clamp(wrist.length(),.001,l+r-.001);
 const u=wrist.clone().normalize(),h=(l*l-r*r+d*d)/(2*d),pole=vec(s*.23,-1,.16);
 const elbow=pole.addScaledVector(u,-pole.dot(u)).normalize().multiplyScalar(Math.sqrt(Math.max(0,l*l-h*h))).addScaledVector(u,h);
 const upperQ=quat().setFromUnitVectors(lower.position.clone().normalize(),elbow.clone().normalize());
 const foreQ=quat().setFromUnitVectors(downAxis,wrist.sub(elbow).normalize());
 arm.quaternion.slerp(upperQ,blend);
 lower.quaternion.slerp(upperQ.invert().multiply(foreQ),blend);
 grip.quaternion.copy(foreQ.invert()).multiply(q);
 grip.position.set(0,-r,0).sub(vec(0,.01,.068).applyQuaternion(grip.quaternion));
}
export function createHero(kit){
 // A new costume must never leak to passing riders or the assistant coach.
 if(!bodies.has(kit))bodies.set(kit,build(kit));
 const shared=bodies.get(kit);
 const root=new T.Group(),pelvis=new T.Group(),chest=new T.Group(),neck=new T.Group(),limbs=[];
 root.name='player';root.add(pelvis);pelvis.add(chest);chest.add(neck);neck.position.set(0,.565,-.041);
 function attach(key,parent,x=0,y=0,z=0){
  const m=shared[key].clone();m.position.set(x,y,z);parent.add(m);return m
 }
 attach('pelvis',pelvis);attach('jacket',chest);const face=attach('face',neck);
 const hairMesh=attach('hair',neck),helmet=attach('helmet',neck);
 for(const side of [-1,1]){
  const leg=rigPart(shared['thigh'+side],0,-.431,.096),sleeve=rigPart(shared['upper'+side],side*.017,-.308,.085);
  const {m:thigh,end:calf}=leg,{m:arm,end:forearm}=sleeve;
  pelvis.add(thigh);thigh.position.x=side*.092;thigh.rotation.order='YXZ';
  chest.add(arm);arm.position.set(side*.196,.426,0);
  const foot=attach('sneaker'+side,calf,0,-.423),hand=attach('hand'+side,forearm,0,-.273),grip=attach('grip'+side,forearm);
  limbs.push({side,leg,sleeve,thigh,calf,foot,arm,forearm,hand,grip})
 }
 let lastTime=-1,lastMeters=0,yaw=0,amount=0,pace=0,turning=0,cycle=0;
 root.userData.pose=(meters=0,moving=false,seated=false,time=0,speed,turn,seatBlend=seated?1:0,kind='car',ground=null,stop=1)=>{
  mask.visible=false;pelvis.rotation.x=pelvis.rotation.z=0;
  kit?.blink?.(face,time);
  for(const l of limbs){l.thigh.rotation.z=l.foot.rotation.z=l.calf.rotation.y=l.calf.rotation.z=0;if(l.fin)l.fin.visible=false}
  const first=lastTime<0||time<lastTime,dt=first?0:clamp(time-lastTime,0,.12),ds=meters-lastMeters;
  const vel=Number.isFinite(speed)?Math.abs(speed):dt>0?Math.abs(ds/dt):1.6;
  const approach=first?1:1-Math.exp(-dt*12),run=smooth((vel-1.95)/2.8),sit=Number.isFinite(seatBlend)?clamp(seatBlend,0,1):+seated;
  const dyaw=root.rotation.y-yaw;
  const turnTarget=Number.isFinite(turn)?turn:dt>0&&Number.isFinite(dyaw)?Math.atan2(Math.sin(dyaw),Math.cos(dyaw))/(dt*3):0;
  amount+=((moving&&!seated?1:0)-amount)*approach;pace+=(run-pace)*approach;
  if(!Number.isFinite(turning))turning=0;
  turning+=(clamp(turnTarget,-1,1)-turning)*approach;
  // Extend a full-speed stride without changing the simulation speed. The
  // very same half-stride drives both phase and stance travel (no skating).
  const runGain=ground?pace*pace:0,travel=.687+.366*pace+.077*runGain;
  if(first)cycle=0;
  if(moving&&!seated)cycle=(cycle+(Math.abs(ds)<1.3?ds:0)/(2*travel)+1)%1;
  root.userData.gaitPhase=cycle;
  lastTime=time;lastMeters=meters;yaw=root.rotation.y;
  const walk=amount*(1-sit)*stop,swing=Math.cos(tau*cycle)*walk,shift=Math.sin(tau*cycle)*walk;
  let hip=.94+walk*(-.031-.021*pace-(.033+.002*pace)*Math.cos(2*tau*cycle));
  const bike=kind==='bike',idle=(1-walk)*(1-sit);
  pelvis.position.set(.017*shift+.009*idle*Math.sin(time*.9),hip*(1-sit),0);
  pelvis.rotation.y=.047*swing;
  chest.rotation.set(-.023-.048*walk-.132*pace*walk-(bike?.077:.015)*sit+.007*Math.sin(3*time),-.187*swing+.127*turning,.031*shift+.07*turning);
  neck.rotation.set(-chest.rotation.x*.75+.011*Math.sin(time*1.6),.104*swing+.28*turning+.067*Math.sin(time*.89)*idle,-chest.rotation.z*.61);
  helmet.visible=bike&&sit>.36;hairMesh.visible=!helmet.visible;
  const gaitYaw=root.rotation.y+pelvis.rotation.y,co=Math.cos(gaitYaw),sn=Math.sin(gaitYaw);
  for(const l of limbs){
   const {side}=l;
   const u=(cycle+(side===1?0:.5)+1)%1,stance=.53-.152*pace;
   const support=u<stance,t=support?u/stance:(u-stance)/(1-stance);
   const span=travel*stance;
   // Forward motion during contact exactly opposes root travel. Roll over heel, then toe.
   const stride=support?2*t-1:Math.cos(pi*t)+.12*Math.sin(tau*t);
   const dz=span*stride*walk;
   let pitch=(support?.153*(1-smooth(t/.21))-.34*smooth((t-.71)/.29):-.34+.493*smooth(t)-.33*Math.sin(pi*t))*walk;
   const lift=support?0:(.085+.165*pace+.031*runGain)*Math.sin(pi*t)**2*walk;
   let roll=0,clearance=.09*Math.cos(pitch)+Math.max(.064*Math.sin(pitch),-.196*Math.sin(pitch));
   if(ground){
     // Independent heel, forefoot and outer-edge contacts follow a verge in
     // either direction. Ignore floors on other levels and airborne limbs.
     const x=root.position.x+pelvis.position.x*Math.cos(root.rotation.y)+co*side*.092+sn*dz;
     const z=root.position.z-pelvis.position.x*Math.sin(root.rotation.y)-sn*side*.092+co*dz;
     const weight=1-smooth((lift-.036)/.123);
     if(weight>0){
       const at=(u,v)=>ground(x+co*u+sn*v,z-sn*u+co*v)*weight;
       const toe=at(0,-.174),heel=at(0,.062),left=at(-.055,0),right=at(.055,0);
       const centre=(left+right)*.5;
       pitch+=clamp(Math.atan2(toe-heel,.236),-.176,.176);
       roll=clamp(Math.atan2(right-left,.11),-.168,.168);
       clearance=.09*Math.cos(pitch)+Math.max(centre,toe-.174*Math.sin(pitch),heel+.062*Math.sin(pitch));
     }
     // Lower the hips only when the rear or leading leg would otherwise
     // exceed its true length. This also keeps the planted ankle grounded.
     hip=Math.min(hip,clearance+lift+Math.sqrt(.8538**2-dz*dz));
   }
   l.step={dz,pitch,roll,clearance,lift};
  }
  pelvis.position.y=hip*(1-sit);
  for(const {side,leg,sleeve,thigh,calf,foot,arm,forearm,hand,grip,step} of limbs){
   const {dz,pitch,roll,clearance,lift}=step;
   const down=hip-clearance-lift,L1=.431,L2=.423,dist=clamp(Math.hypot(dz,down),.14,L1+L2-.0001);
   const knee=-Math.acos(clamp((dist*dist-L1*L1-L2*L2)/(2*L1*L2),-1,1));
   const angle=Math.atan2(-dz,down)+Math.acos(clamp((dist*dist+L1*L1-L2*L2)/(2*dist*L1),-1,1));
   thigh.rotation.x=mix(angle,bike?1.726:1.465,sit);
   thigh.rotation.y=-side*((bike?.087:.044)*sit+.018*idle);
   calf.rotation.x=mix(knee,bike?-1.978:-1.16,sit);leg.bend();
   foot.rotation.x=mix(pitch-angle-knee,bike?.252:-.305,sit);
   foot.rotation.y=-side*(.065*idle+.03*walk);foot.rotation.z=roll;
   const counter=-side*swing;
   arm.rotation.set(-.152+counter*(.401+.235*pace+.052*runGain)-.19*walk*pace+.025*idle*Math.sin(time*1.7+side),-.04*side*walk,side*(.07+.04*walk+.009*Math.cos(2*time)));
   forearm.rotation.set(.296+(.088+.015*runGain)*counter+walk*(.093+.804*pace),0,-side*(.099+.075*pace*walk));
   hand.rotation.set(-.065-.106*shift*side,side*.114,-side*.046);
   hand.visible=sit<.77;grip.visible=!hand.visible;
   if(sit>0)gripIK(side,bike,chest,arm,forearm,grip,smooth(sit));
   sleeve.bend()
  }
 };
 // The hips are the buoyancy pivot. Blend *from* this frame's standing
 // pose, rather than adding a second model or fading duplicate meshes.
 const goggles=studio();
 for(const k of [-1,1]){
   goggles.oval(0x142c3a,k*.039,.082,-.095,.045,.03,.018);
   goggles.oval(0x42afab,k*.039,.082,-.107,.038,.024,.011);
   goggles.oval(0x92dbce,k*.027,.09,-.116,.017,.004,.002);
   goggles.thread(0x192632,.009,[k*.068,.08,-.087],[k*.096,.095,-.025],[k*.094,.102,.041],[k*.055,.102,.095],[0,.103,.108]);
 }
 goggles.box(0xeea756,0,.087,-.104,.02,.012,.015);
 const mask=goggles.mesh();mask.name='潜泳镜';neck.add(mask);mask.visible=false;
 // Soft travel fins flare from the toe during a dive. Their thin
 // asymmetric web and side rails bend with the ankle instead of intersecting it.
 for(const limb of limbs){
   const b=studio(),rows=[[-.098,.065,-.074],[-.205,.07,-.071],[-.36,.094,-.046],[-.53,.107,-.025]];
   const stripAt=(lo,hi,tone,h=0)=>b.strip(tone,...[lo,hi].map(k=>rows.map(([z,w,y],i)=>[k*w,y+h+Math.abs(k)*.013,z-(i===3?.021*Math.abs(k):0)])),[0,1,0]);
   stripAt(-1,1,0x1d6e78);stripAt(-.65,.65,0x254059,.003);
   for(const k of [-1,1]){
    b.thread(0x6dcfc7,.009,...rows.map(([z,w,y],i)=>[k*w,y+.011,z-(i===3?.021:0)]));
    b.thread(0x162833,.006,...rows.map(([z,w,y],i)=>[k*w,y+.005,z-(i===3?.021:0)]));
   }
   b.oval(0x123648,0,-.041,-.108,.073,.052,.112);
   b.box(0xffb05a,0,-.023,-.46,.145,.009,.021,.113,0,0);
   const fin=b.mesh();fin.name='潜泳 · 青尾鳍';
   fin.material=fin.material.clone();fin.material.side=T.DoubleSide;
   fin.visible=false;limb.foot.add(fin);limb.fin=fin;
 }
 root.userData.swim=(s,v,t)=>{
   const a=s.amount;mask.visible=a>.93;
   if(a<=0)return;
   const sub=smooth(s.depth/.85),drive=smooth(v/1.66+.37*Math.abs(s.vel)),pulse=s.cycle*tau;
   const plunge=clamp(s.vel/2,-1,1);
   const horizontal=mix(.58,1.08,drive)+sub*(.58-.27*drive);
   const stream=smooth(s.vel/1.88)*smooth(s.depth/.65);
   const pitch=clamp(horizontal+.52*plunge,.28,1.92);
   const sweep=.5-.5*Math.cos(pulse),scull=Math.sin(pulse);
   pelvis.position.set(mix(pelvis.position.x,.016*scull,a),mix(pelvis.position.y,1.006+.035*scull,a),0);
   pelvis.rotation.x=-pitch*a;
   pelvis.rotation.z=.08*Math.sin(pulse+.45)*drive*a;
   pelvis.rotation.y=mix(pelvis.rotation.y,.051*Math.cos(pulse*2),a);
   chest.rotation.set(mix(chest.rotation.x,-.044+.082*scull,a),mix(chest.rotation.y,.025*Math.cos(pulse),a),mix(chest.rotation.z,.07*drive*Math.sin(pulse+.22),a));
   neck.rotation.set(mix(neck.rotation.x,Math.min(.91,pitch*(.9-.38*sub))+.05*Math.cos(pulse),a),mix(neck.rotation.y,.09*Math.sin(t*1.9),a),mix(neck.rotation.z,-chest.rotation.z*.8,a));
   for(const {side,leg,sleeve,thigh,calf,foot,arm,forearm,hand,fin} of limbs){
     const finK=smooth((s.depth-.56)/.79);
     fin.visible=finK>.001;
     if(fin.visible){fin.scale.z=finK;fin.scale.x=fin.scale.y=.36+.64*finK}
     const u=pulse*2+side*pi*.5, kick=Math.sin(u)*(1-.67*stream), reach=smooth(.5+.49*Math.cos(pulse)),
       stretch=drive*(.79+.21*sub),spread=.28+1.10*Math.pow(Math.sin(pi*sweep),2)*(.6+.4*drive);
     thigh.rotation.x=mix(thigh.rotation.x,.27-.11*drive+(.18+.092*drive)*kick,a);
     thigh.rotation.z=side*(.086+.075*Math.sin(u+.3))*a;
     calf.rotation.x=mix(calf.rotation.x,-.27+.17*drive-.23*Math.max(0,kick),a);leg.bend();
     foot.rotation.x=mix(foot.rotation.x,-1.26+.12*Math.cos(u+.34),a);
     arm.rotation.set(mix(arm.rotation.x,.59+1.16*reach+(.23+1.04*reach)*stretch,a),
        mix(arm.rotation.y,side*(.07-.27*scull),a),mix(arm.rotation.z,side*spread,a));
     forearm.rotation.set(mix(forearm.rotation.x,.12+1.01*sweep+.21*scull,a),0,mix(forearm.rotation.z,-side*(.18+.52*sweep),a));
     hand.rotation.set(mix(hand.rotation.x,-.12+.18*scull,a),a*side*.47,-a*side*.16);
     arm.rotation.x=mix(arm.rotation.x,2.97,stream);
     arm.rotation.z=mix(arm.rotation.z,side*.12,stream);
     forearm.rotation.x=mix(forearm.rotation.x,.17,stream);
     forearm.rotation.z=mix(forearm.rotation.z,-side*.14,stream);
     sleeve.bend();
   }
 };
 root.userData.gesture=(sign,power,extend)=>{
  chest.rotation.y+=sign*(extend*.54-.19*power);
  chest.rotation.x-=.126*extend;
  neck.rotation.y-=sign*(extend*.36-.126*power);
  for(const {side,arm,forearm,sleeve,hand,grip} of limbs){
   const k=side===sign?extend:0;
   arm.rotation.x=mix(arm.rotation.x,.49+.95*k,power);
   arm.rotation.z=mix(arm.rotation.z,side*(.255-.19*k),power);
   forearm.rotation.x=mix(forearm.rotation.x,1.63-1.45*k,power);
   forearm.rotation.z=mix(forearm.rotation.z,-side*(.237-.16*k),power);
   if(power>.42){hand.visible=false;grip.visible=true;grip.position.set(0,-.313,-.04);
      grip.rotation.set(-.26,side*.22,-side*1.11,'ZXY')}
   sleeve.bend();
  }
 };
 Object.defineProperty(root.userData,'courtRig',{value:{pelvis,chest,neck,limbs}});
 root.userData.pose();lastTime=-1;return root
}

