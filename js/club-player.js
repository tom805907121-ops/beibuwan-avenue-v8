import * as T from 'three';
import {createHero,studio,palm} from './hero.js';
import {yunfeiPortrait} from './alice-portrait.js';
const clamp=T.MathUtils.clamp,up=new T.Vector3(0,1,0);
const sea=0x287ca0,sunset=0xe78042,cream=0xfdf5dc;
// Alice's own court kit. Its geometries are never shared with riders or passersby.
const skin=0xe2ac91, soft=0xfff5dc, ink=0x234258, river=0x147d85,
 mist=0xb6efe1, coral=0xf76654, lake=0x15969a, sun=0xffc561;
const mix=T.MathUtils.lerp, wave=x=>Math.exp(-x*x), TAU=Math.PI*2;
const kit={
 pelvis({loft,thread}){
    loft(ink,[[-.111,.081,.069,.019],[-.091,.145,.102,.017],[-.057,.181,.12,.016],[-.008,.187,.128,.009],[.052,.169,.119,.007],[.079,.161,.113,.006]],44,.92);
    loft(0x274861,[[.023,.183,.130,.007],[.041,.18,.126,.007],[.063,.173,.12,.008]],42);
    loft(river,[[.051,.176,.124,.007],[.062,.175,.123,.007]],42);
 },
 jacket(b){
    // A single continuous cross-section from hem to neck. The old collar was
    // a second closed shell: in profile it crossed the clavicle in two places.
    // Here the seam and exposed skin have the same exact boundary ring.
    const rows=[
      [.044,.182,.133,.006],[.09,.177,.125,.006],[.158,.163,.111,.007],
      [.205,.155,.104,.006],[.253,.163,.111,.003],[.30,.176,.125,-.002],
      [.35,.182,.134,-.005],[.39,.179,.122,-.005],[.419,.182,.11,-.003],
      [.452,.199,.094,-.003],[.475,.187,.077,-.004],[.488,.151,.068,-.005],
      [.498,.12,.061,-.007],[.510,.083,.054,-.016],[.525,.061,.0465,-.018],
      [.538,.052,.043,-.019],[.545,.037,.029,-.022],[.555,.019,.017,-.021]
    ];
    const smooth=(a,b,x)=>{let v=clamp((x-a)/(b-a),0,1);return v*v*(3-2*v)};
    function section(y){
      let j=1;while(j<rows.length-1&&y>rows[j][0])j++;
      let [p,q,r,s]=[rows[Math.max(0,j-2)],rows[j-1],rows[j],rows[Math.min(j+1,rows.length-1)]];
      let h=r[0]-q[0],v=clamp((y-q[0])/h,0,1);
      return [1,2,3].map(k=>mix(q[k],r[k],v*v*(3-2*v))+v*(1-v)*h*((1-v)*(r[k]-p[k])/(r[0]-p[0])-v*(s[k]-q[k])/(s[0]-q[0])));
    }
    function cut(a,y){
       const [r,h,z]=section(y),c=Math.cos(a),s=Math.sin(a),f=Math.max(0,-s),af=Math.abs(s);
       const x=r*c,ax=Math.abs(x),sleeve=.119+.063*wave((y-.31)/.062)-.004*wave((y-.433)/.035);
       // The scooped neck and high athletic armholes cut a curved strap.
       const arc=Math.min(.503,(s<0?.414:.459)+.072*(ax/.085)**2.6);
       const neck=arc-y,side=sleeve-ax;
       const edge=Math.min(neck,Math.max(side,.327-y));
       let cloth=smooth(-.0018,.0018,edge);
       const rim=wave((edge-.0038)/.0035),piping=wave((edge-.0095)/.00155);
       const fold=.0026*wave((y-.104)/.05)*Math.sin(y*127+c*3.4)+.00123*wave((y-.256)/.092)*Math.sin(12*a+.9*y);
       const seam=.001*rim+.0011*cloth+cloth*fold;
       const fitness=wave((ax-.071)/.056)*wave((y-.34)/.064)*.009;
       const clav=wave((y-.46-ax*.156)/.008)*wave((ax-.069)/.053)*f;
       const tendon=wave((ax-.015-(y-.47)*.218)/.011)*wave((y-.533)/.047)*f;
       const zz=z+s*(h+seam)-f*fitness-.0027*clav-.0016*tendon;
       let xx=x+c*seam;
       const sky=.934+.032*Math.sin(31*y+13*xx)-.102*wave((y-.108)/.047);
       const paint=new T.Color(0xf4f8ee).lerp(new T.Color(0x96ddd5),.043+.18*wave((y-.165)/.126));
       const panel=smooth(.091,.101,ax-.035*wave((y-.32)/.086)-.023*wave((y-.084)/.05)+.014*wave((y-.464)/.06));
       paint.lerp(new T.Color(0x0b8b8b),panel);
       paint.lerp(new T.Color(0x126571),1-smooth(.052,.055,y));
       paint.lerp(new T.Color(0xf46d50),wave((y-.057)/.002));
       paint.multiplyScalar(sky-.04*wave((edge-.012)/.006)+.008*Math.cos(y*310+9*x));
       paint.lerp(new T.Color(0x086f74),1-smooth(.006,.0085,edge));
       paint.lerp(new T.Color(0x7ad8c8),.94*piping);
       const neckShadow=smooth(.47,.557,y),under=.10*wave(ax/.023)*wave((y-.469)/.014);
       const col=new T.Color(skin).multiplyScalar((1.03-.19*neckShadow-.12*wave((edge+.001)/.006)-under+.037*clav-.03*tendon)*(1+.07*smooth(.119,.181,ax)));
       col.lerp(paint,cloth);
       return [[xx,y+.0025*Math.sin(a*3+.67)*wave((y-.044)/.014),zz],col]
    }
    const pts=[],colors=[],idx=[],n=156;
    const levels=rows.slice(0,-1).flatMap(([y],i)=>{const count=[8,8,6,6,6,7,10,17,15,12,10,8,7,5,4,4,3][i];return Array.from({length:count},(_,k)=>mix(y,rows[i+1][0],k/count))});
    levels.push(rows.at(-1)[0]);
    for(let j=0;j<levels.length;j++)for(let i=0;i<n;i++){
       const [q,r]=cut(TAU*i/n,levels[j]);
       const a=j*n+i,b=j*n+(i+1)%n;
       pts.push(...q);colors.push(r.r,r.g,r.b);if(j)idx.push(a-n,a,b-n,b-n,a,b)
    }
    const gray=new T.BufferGeometry();gray.setAttribute('position',new T.Float32BufferAttribute(pts,3));gray.setAttribute('color',new T.Float32BufferAttribute(colors,3));gray.setIndex(idx);gray.computeVertexNormals();b.geo(gray,soft);
    const badge=(u,v)=>{const a=cut(-Math.PI/2+u,v)[0];a[2]-=.0019;return a};
    for(let j=-1;j<=1;j++)b.thread(j===0?coral:ink,.00194,badge(.433+j*.089,.391),badge(.43+j*.057,.38),badge(.425+j*.018,.37));
    b.oval(sun,...badge(.425,.363),.0054,.004,.003)
 }
};
// Court grip in the racket frame: +Y along the shaft and +Z facing the
// wrist. Unlike a handlebar grip this has an offset index and an opposed
// thumb. The fingertips and thenar pad close on the same 18 mm wrap.
kit.grip1=b=>{
 const pads=0xe1a98e;
 b.loft(skin,[[-.046,.005,.009,.033,.005],[-.04,.017,.022,.038,.004],
   [-.032,.023,.028,.043,.002],[-.018,.027,.032,.045,.001],[-.004,.028,.036,.046],
   [.012,.026,.028,.043],[.024,.023,.018,.032,.002],[.034,.017,.013,.027,.007],[.04,.006,.006,.026,.008]],26,.857);
 b.oval(skin,0,-.009,.067,.0265,.029,.027);
 function finger(points,rad,tone){
   const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
   const n=26,k=12,g=new T.TubeGeometry(path,n,1,k),p=g.attributes.position;
   for(let j=0;j<=n;j++){
     const t=j/n,q=path.getPointAt(t),d=rad*(1-.18*t-.104*wave((t-.45)/.042)-.081*wave((t-.746)/.038));
     for(let i=0;i<=k;i++){
       const h=j*(k+1)+i;
       p.setXYZ(h,q.x+(p.getX(h)-q.x)*d,q.y+(p.getY(h)-q.y)*d,q.z+(p.getZ(h)-q.z)*d)
     }
   }
   g.computeVertexNormals();b.geo(g,tone);
   const tip=points.at(-1);b.oval(tone,...tip,rad*.83,rad*.825,rad*.827)
 }
 for(let i=0;i<4;i++){
   const y=[.031,.009,-.0105,-.029][i],r=.0105-.00054*i,slant=i===0?.005:.001-i*.00064;
   const tip=.013-.0018*i;
   finger([[.012,y-.003,.031],[.022,y,.019],[.028,y+slant,.003],[.021,y+slant,-.016],
     [.005,y,-.0262],[-.007,y-slant,-.025],[-tip,y-.002-slant,-.0225]],r,skin);
   b.oval(0xeab49d,-tip-.001,y-.001-slant,-.0291+.00041*i,.0061,.0059,.0021,0,.24)
 }
 b.oval(pads,-.015,.008,.038,.017,.021,.023,-.59);
 finger([[-.012,.004,.048],[-.023,.008,.034],[-.028,.014,.017],[-.029,.021,.001],[-.025,.03,-.014]],.0126,pads);
 b.oval(0xeab499,-.031,.029,-.011,.0042,.0064,.008,-.44,-.14)
};
// Preserve the deltoid silhouette through a bent elbow by interpolating in
// physical distances. A short section around the joint needs more than one
// weight sample on either side of the intermediate bone.
function contour(rows){
 const out=[];
 for(let i=0;i<rows.length-1;i++){
   const p=rows[Math.max(0,i-1)],q=rows[i],r=rows[i+1],s=rows[Math.min(i+2,rows.length-1)],h=r[0]-q[0];
   const steps=Math.max(2,Math.ceil(h/(q[0]<-.22&&q[0]>-.38?.009:.014)));
   for(let j=0;j<steps;j++){
     const t=j/steps;
     out.push(q.map((v,k)=>mix(v,r[k],t*t*(3-2*t))+h*t*(1-t)*((1-t)*(r[k]-p[k])/(r[0]-p[0])-t*(s[k]-v)/(s[0]-q[0]))))
   }
 }
 return out.concat([rows.at(-1)])
}
for(const s of [-1,1]){
 kit['upper'+s]=({loft,oval,box,thread})=>{
    const c=.017*s;
    const rows=[[-.589,.026,.03,0,c],[-.565,.029,.033,.001,c],[-.504,.033,.036,.002,c],[-.443,.042,.044,.006,c],[-.391,.048,.051,.006,c],[-.352,.047,.047,.001,c],[-.325,.045,.044,.002,c],[-.308,.046,.047,.003,c],[-.29,.046,.046,.002,c],[-.269,.044,.046,.003,c],[-.234,.045,.049,.003,.014*s],[-.188,.049,.054,.001,.012*s],[-.14,.052,.059,-.001,.011*s],[-.1,.053,.060,0,.006*s],[-.066,.052,.062,0,.004*s],[-.027,.057,.065,0,-.002*s],[.006,.06,.067,0,-.008*s],[.032,.058,.062,0,-.017*s],[.049,.051,.053,0,-.023*s],[.059,.038,.041,0,-.033*s],[.065,.024,.032,0,-.043*s],[.069,.008,.013,.001,-.049*s]];
    loft(0xe0ab94,contour(rows),40,.993,(v,a)=>{
     const y=v[1],f=Math.max(0,-Math.sin(a)),out=Math.max(0,s*Math.cos(a));
     const deltoid=wave((y+.046)/.059),biceps=wave((y+.166)/.069),joint=wave((y+.307)/.024);
     v[2]-=.0053*f*biceps+.0024*f*deltoid-.0032*joint;
     v[0]+=s*(.0035*out*deltoid+.0021*out*biceps-.0021*wave((y+.096)/.028));
     return 1.026-.123*joint*f-.082*wave((y+.511)/.042)+.061*out+.036*wave((y-.016)/.058)
    });
    if(s===1){
     loft(soft,[[-.541,.032,.036,0,c],[-.531,.035,.039,0,c],[-.476,.041,.045,.003,c],[-.47,.039,.044,.003,c]],34,.97,(p,a)=>.93+.042*Math.sin(15*a));
     loft(coral,[[-.534,.035,.04,.001,c],[-.527,.036,.04,.001,c]],34);
     loft(river,[[-.493,.04,.044,.002,c],[-.485,.041,.045,.002,c]],34);
     loft(mist,[[-.483,.041,.045,.002,c],[-.478,.041,.046,.002,c]],34);
    }else{
     loft(ink,[[-.554,.034,.037,0,c],[-.526,.035,.039,.002,c]],24);
     box(0xabc5b7,c-.033,-.539,0,.011,.036,.031,0,0,-.06);
     box(0x183f43,c-.039,-.539,0,.004,.03,.026,0,0,-.06)
    }
 };
 kit['hand'+s]=b=>{
    if(s>0)return palm(b,s,skin);
    const {loft,thread,oval}=b;
    loft(skin,[[-.081,.012,.026],[-.069,.019,.039],[-.044,.023,.041],[-.02,.026,.033],[-.003,.027,.029],[.017,.026,.03]],18,.89);
    for(let i=0;i<4;i++){
      const z=-.028+.0185*i,tip=[.136,.146,.141,.123][i],r=.0098-.00048*i,fan=(i-1.38)*.008;
      thread(skin,r,[-.004,-.063,z],[-.004,-.089,z+.28*fan],[.002,-tip+.021,z+.83*fan],[.011,-tip,z+fan]);
      oval(skin,.011,-tip,z+fan,r*.91,r,r*.91)
    }
    thread(skin,.013,[.014,-.027,-.018],[.022,-.052,-.039],[.027,-.066,-.052],[.029,-.083,-.059])
 };
 kit['thigh'+s]=({loft,thread,line})=>{
    const rows=[[-.85,.039,.041,.002],[-.8,.036,.041,.007],[-.756,.038,.045,.009],[-.704,.044,.052,.013],[-.625,.055,.061,.016],[-.566,.055,.063,.012],[-.519,.048,.058,.007],[-.478,.048,.053,.001],[-.456,.05,.056,0],[-.431,.052,.058,-.003],[-.406,.054,.059,-.003],[-.38,.055,.061,-.001],[-.34,.059,.067,0],[-.306,.065,.072,0],[-.267,.072,.079,.002],[-.215,.078,.088,.005],[-.187,.079,.094,.006]];
    loft(skin,rows,34,.96,(v,a)=>{
      const f=Math.max(0,-Math.sin(a)),y=v[1];
      v[2]-=.005*f*wave((y+.436)/.031);
      return .969-.144*wave((y+.462)/.032)*f-.14*wave((y+.255)/.025)+.064*Math.cos(a)*s
    });
    // Lined shorts. The two legs are separate skinned surfaces: no dress planes.
    loft(0x203f5b,[[-.264,.075,.087,.003],[-.252,.079,.091,.004],[-.208,.083,.096,.008],[-.15,.086,.103,.006]],34,.93);
    const drape=(v,a)=>{
      const k=wave((v[1]+.202)/.058);
      v[1]+=.016*k*Math.max(0,Math.cos(a)*s)**4;
      v[2]+=.0021*Math.sin(a*13)*k;
      return .926+.038*Math.sin(a*12)+.05*Math.cos(v[1]*64+a*2)
    };
    loft(0x294964,[[-.223,.088,.102,.003],[-.188,.087,.105,.004],[-.157,.086,.108,.004],[-.118,.087,.113,.004],[-.072,.092,.121,.006],[-.014,.094,.121,.009],[.024,.089,.118,.012],[.052,.074,.088,.01]],36,.94,drape);
    loft(soft,[[-.222,.089,.103,.003],[-.214,.089,.104,.003]],38,.94,drape);
    loft(river,[[-.212,.089,.104,.003],[-.203,.089,.105,.003]],38,.94,drape);
    thread(lake,.0055,[s*.092,-.027,-.036],[s*.084,-.078,-.052],[s*.081,-.149,-.043],[s*.089,-.196,-.021]);
    thread(coral,.0025,[s*.088,-.065,.019],[s*.087,-.121,.019],[s*.087,-.185,.012]);
    loft(soft,[[-.847,.045,.051,.006],[-.8,.042,.047,.005],[-.725,.044,.054,.009],[-.718,.046,.055,.009],[-.695,.05,.057,.01]],30);
    loft(river,[[-.719,.047,.055,.009],[-.712,.049,.056,.01]],30);
    loft(coral,[[-.71,.05,.056,.01],[-.706,.05,.057,.01]],30)
 };
 kit['sneaker'+s]=({loft,thread,box})=>{
    loft(0x305360,[[-.09,.049,.12,-.055],[-.083,.061,.133,-.057],[-.078,.063,.134,-.057]],30,.695);
    loft(soft,[[-.079,.063,.132,-.058],[-.073,.063,.136,-.054],[-.052,.061,.13,-.059]],32,.712);
    loft(0xedeadf,[[-.054,.06,.128,-.058],[-.036,.06,.126,-.058],[-.021,.059,.108,-.047],[.012,.052,.073,-.013],[.029,.047,.056,.002]],34,.83);
    loft(mist,[[.016,.052,.067,-.006],[.028,.049,.059,0],[.037,.045,.051,.002]],28);
    for(let j=0;j<4;j++)thread(soft,.0033,[-.036,-.02+.009*j,-.148+.017*j],[0,-.017+.009*j,-.15+.017*j],[.035,-.02+.009*j,-.147+.017*j]);
    thread(lake,.006,[s*.06,-.036,.047],[s*.065,-.045,-.009],[s*.059,-.04,-.102],[s*.052,-.051,-.155]);
    thread(coral,.0026,[s*.062,-.035,.019],[s*.065,-.037,-.037],[s*.059,-.032,-.09])
 };
}

export function coach(){
 const root=createHero(kit),{neck,chest}=root.userData.courtRig;
 root.name='Alice · 云飞助教';root.scale.set(.802,.94,.899);
 for(const part of [...neck.children])if(['face','hair','helmet'].includes(part.name))neck.remove(part);
 // Smooth the weight derivative at the elbow and the two cutoffs.
 // These two skinned geometries belong only to this coach's costume.
 for(const limb of root.userData.courtRig.limbs){
   const g=limb.arm.geometry;
   if(g.userData.yunfeiElbow)continue;
   const w=g.attributes.skinWeight;
   for(let i=0;i<w.count;i++){
     const f=w.getY(i),v=mix(f,f*f*(3-2*f),.735);
     w.setXY(i,1-v,v)
   }
   w.needsUpdate=true;g.userData.yunfeiElbow=true
 }
 const {head,tail,animate:facePose}=yunfeiPortrait();
 neck.add(head);
 // The face uses its own local key light; sample the same clavicle shadows
 // as the vest while playing, speaking or turning to watch the sunset.
 head.onBeforeRender=()=>head.material.userData.headToKit.value.multiplyMatrices(neck.matrix,head.matrix);

 root.userData.yunfei=true;
 const jersey=chest.getObjectByName('jacket');
 jersey.name='云飞 · 潮汐夏训衫';
 // Soft bounce from the court lights. One shared, character-local shader;
 // no extra world lights, draw passes or changes to any other resident.
 const bounce={value:0},fabric=jersey.material.clone();
 fabric.onBeforeCompile=shader=>{
   shader.uniforms.shuttleLight=bounce;
   shader.fragmentShader='uniform float shuttleLight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',
     'outgoingLight = mix(outgoingLight, diffuseColor.rgb, shuttleLight);\n#include <opaque_fragment>');
 };
 // A shared anatomical normal field across the shoulder join. The arm
 // bends independently; compute its falloff in the same torso coordinates
 // as the exposed skin beside the armhole, without changing the shirt.
 function shoulderShade(shader,arm){
   const coords=arm?'atShoulder':'garment';
   if(arm){
     shader.uniforms.toChest={value:arm.matrix};
     shader.vertexShader='uniform mat4 toChest; varying vec3 atShoulder; varying mat3 shoulderView;\n'+shader.vertexShader.replace('#include <skinning_vertex>',`
       #include <skinning_vertex>
       atShoulder=(toChest*vec4(transformed,1.)).xyz;
       shoulderView=normalMatrix*transpose(mat3(toChest));
     `);
     shader.fragmentShader='varying vec3 atShoulder; varying mat3 shoulderView;\n'+shader.fragmentShader
   }else{
     shader.vertexShader='varying mat3 shoulderView;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nshoulderView=normalMatrix;');
     shader.fragmentShader='varying mat3 shoulderView;\n'+shader.fragmentShader
   }
   shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`
     #include <normal_fragment_begin>
     vec3 joint=${coords};
     float axj=abs(joint.x);
     float shoulder=smoothstep(.121,.145,axj)*(1.-smoothstep(.172,.207,axj))
       *smoothstep(.325,.381,joint.y)*(1.-smoothstep(.094,.123,abs(joint.z)));
     shoulder*=${arm?'1.':'skinD'};
     vec3 cap=vec3(sign(joint.x)*(.011+max(0.,axj-.164)),.93*(joint.y-.416),joint.z+.003);
     normal=normalize(mix(normal,normalize(shoulderView*cap),.948*shoulder));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.79,.432,.314),shoulder);
   `)
 }
 // Compute the neckline in fragment space. A filtered distance field keeps
 // the 6 mm binding and topstitch stable as the camera backs out or swings.
 const jerseyMat=fabric.clone();
 jerseyMat.onBeforeCompile=shader=>{
   shader.uniforms.keySoft=head.material.userData.fill;
   shader.uniforms.shuttleLight=bounce;
   shader.vertexShader='varying vec3 garment;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ngarment=position;');
   shader.fragmentShader='varying vec3 garment; uniform float shuttleLight; uniform vec3 keySoft;\n'+shader.fragmentShader
    .replace('#include <color_fragment>',`
     #include <color_fragment>
     float x=abs(garment.x), y=garment.y;
     float u=garment.z;
     bool crest=y>.35&&y<.398&&u<-.09&&x>.034&&x<.112&&
       (vColor.b<vColor.r*.36||vColor.g<.135);
     float skinD=0.;
     if(y>.07&&!crest){
       float ax=x/.084;
       float neckY=mix(.414,.449,smoothstep(-.060,.052,u))+.078*pow(ax,2.46);
       float outer=.127+.065*exp(-pow(abs(y-.314)/.063,2.))-.005*exp(-pow(abs(y-.437)/.041,2.));
       float opening=(neckY-y)/sqrt(1.+4.56*pow(ax,2.66));

       float edge=min(opening,max(outer-x,.328-y));
       float aa=max(.00055,.63*fwidth(edge));
       float cloth=smoothstep(-aa,aa,edge);
       float binding=1.-smoothstep(.0065-aa,.0065+aa,edge);
       float stitch=1.-smoothstep(.0011-aa,.0011+aa,abs(edge-.009));
       float flank=x-.039*exp(-pow(abs(y-.329)/.088,2.))-.017*exp(-pow(abs(y-.085)/.04,2.));
       float body=1.-smoothstep(.086,.093,flank);
       vec3 knit=mix(vec3(.008,.242,.241),vec3(.879,.931,.816),body);
       knit=mix(knit,vec3(.007,.156,.163),binding);
       knit=mix(knit,vec3(.173,.654,.531),.84*stitch);
       knit*=.94+.034*sin(31.*y+13.*garment.x)-.108*exp(-pow(abs(y-.108)*21.,2.));
       knit*=1.-.112*exp(-pow(abs(edge-.012)/.004,2.));
       float w=min(1.,.0018/max(.0001,fwidth(garment.x)));
       knit*=1.+w*.013*sin(garment.x*1420.+y*363.)*sin(1816.*y);
       vec3 skinTone=vec3(.744,.405,.297)*(1.+.087*smoothstep(.091,.175,x));
       float clav=exp(-pow(abs(y-.457-x*.145)/.006,2.)-pow(abs(x-.061)/.047,2.));
       float pocket=exp(-pow(abs(y-.468-x*.145)/.009,2.)-pow(abs(x-.064)/.048,2.));
       skinTone*=1.-.089*exp(-pow(abs(edge+.004)/.005,2.))+.071*clav-.109*pocket;
       diffuseColor.rgb=mix(skinTone,knit,cloth);
       skinD=1.-cloth;
     }
     `)
    .replace('#include <opaque_fragment>',`
       outgoingLight=mix(outgoingLight,diffuseColor.rgb,shuttleLight);
       #include <opaque_fragment>
     `)
    .replace('#include <tonemapping_fragment>',`
       #include <tonemapping_fragment>
       if(skinD>0.){
         vec3 N=normalize(normal);
         float side=smoothstep(.079,.163,x);

         float fade=smoothstep(.448,.51,y)*(1.-smoothstep(.071,.13,x));
         float across=abs(garment.x);
    float tendon=exp(-pow(abs(across-.020-.315*(garment.y-.50))/.010,2.));
    float depth=smoothstep(.016,.064,-garment.z);
    float occ=exp(-pow(abs((garment.y-.564)-.32*across)/.021,2.));
    float pearl=.903-.390*smoothstep(.477,.563,garment.y)+.025*cos(across*62.)
        -.011*tendon-.127*occ*depth+.043*smoothstep(.53,.589,garment.y)*smoothstep(0.,.05,garment.z);
    float dim=pearl;
         vec3 neckColour=keySoft*vec3(.703,.407,.306)*dim;
         vec3 bounce=mix(gl_FragColor.rgb*vec3(.951,.949,.924),neckColour,fade);
         gl_FragColor.rgb=mix(gl_FragColor.rgb,bounce,skinD*(1.-side*.973));
       }
     `);
   shoulderShade(shader,null)
 };
 jersey.material=jerseyMat;

 root.traverse(o=>{if(o.isMesh&&/^(upper|hand|grip|thigh|pelvis|sneaker)/.test(o.name))o.material=fabric});
 for(const {arm} of root.userData.courtRig.limbs){
   const material=fabric.clone();
   material.onBeforeCompile=shader=>{fabric.onBeforeCompile(shader);shoulderShade(shader,arm)};
   arm.material=material
 }
 const left=root.userData.courtRig.limbs[0],beat={pre:0,hop:0,trackX:0,trackY:0,watch:0,split:0,at:0};
 root.userData.courtBeat=beat;
 function animate(t,run,talk,level,light,beach,page,age,point,still,play){
   const evening=light==='night';
   bounce.value=evening?.365:beach?.21:.269;
   const welcome=page==='hello'||page==='later';
   const good=page==='thanks'||page==='extra'||page==='date'||page==='friend';
   const expressive=welcome||good,move=still?0:1;
   const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
   const hi=move*ease((age-.085)/.435)*(1-ease((age-1.07)/.57));
   const cue=expressive?hi:0;
   const phase=point?.phase,step=phase==='return'?point.t/point.duration:0;
   const load=phase==='ready'?wave((point.t-.95)/.23):wave((step-.20)/.097)+.62*wave((step-.567)/.118);
   beat.pre=point?load*move:0;beat.hop=point?wave((step-.391)/.121)*move:0;
   // Look at the actual shuttle in court metres. Eyes anticipate the shot,
   // then the neck follows, without moving the gameplay sweet spot.
   const dt=clamp(t-beat.at,0,.07);beat.at=t;
   const bird=play?.shuttle;
   const active=!!(bird?.show&&!still);
   const x=active?bird.x-play.alice:0,z=active?Math.max(.63,4.50+bird.z):1;
   const yaw=active?clamp(Math.atan2(x,z),-.385,.385):0;
   const pitch=active?clamp(Math.atan2(bird.y-1.574,Math.hypot(x,z)),-.171,.62):0;
   const focus=1-Math.exp(-dt*12.7);
   beat.watch=active?1:0;
   beat.trackX=mix(beat.trackX,yaw,focus);beat.trackY=mix(beat.trackY,pitch,focus);
   beat.eyeX=clamp(yaw-beat.trackX*.61,-.173,.173);
   beat.eyeY=clamp(pitch-beat.trackY*.67,-.157,.197);
   beat.split=move*(phase==='receive'?wave((point.t/point.duration-.922)/.122):phase==='return'?.53*wave(step/.16):0);
   const finish=phase==='finish'?Math.sin(point.t/point.duration*Math.PI):0;
   const smile=(beach?.14:expressive?.084:0)+.116*cue+.257*finish;
   facePose(t,run,talk,level,light,beach,smile,beat.hop,move,beat);
   neck.rotation.z=point?(.026*Math.sin(t*3.12)-run*.04):.026*Math.cos(t*1.54)+cue*(welcome?.109:-.095);
   if(point)return;
   chest.rotation.y+=move*(.134+.025*Math.sin(t*.94));neck.rotation.y-=move*.102;
   if(move&&!beach){
     const l=root.userData.courtRig.limbs[0],r=root.userData.courtRig.limbs[1];
     const tilt=.5+.5*Math.sin(t*1.34);
     l.arm.rotation.x+=.112+.029*tilt;l.forearm.rotation.x+=.187+.035*tilt;
     l.arm.rotation.z-=.063;l.sleeve.bend();
     r.arm.rotation.x-=.095;r.forearm.rotation.x+=.29-.022*tilt;
     r.arm.rotation.z+=.067;r.sleeve.bend();
     root.userData.courtRig.pelvis.rotation.y-=.039;
   }
   chest.rotation.z+=move*(.031-.016*Math.cos(t*1.25));
   neck.rotation.z-=move*(.043+.013*Math.cos(t*.86));
   neck.rotation.x+=.012*Math.sin(t*2.22)+.048*cue*Math.sin(6.8*age+.13);
   neck.rotation.y+=.022*Math.sin(t*.57)+.041*cue;
   if(talk){
     neck.rotation.x+=.021*Math.sin(t*4.03)*(.46+.54*(level??.5));
     chest.rotation.y+=.024*Math.sin(t*1.21)+.084*cue
   }
   // A brief wave to a new student; a smaller bent-elbow cheer after a point.
   // Both end before the answering pose and never touch the live racket bones.
   if(cue>0){
     const {arm,forearm,hand,sleeve}=left;
     const sweep=Math.sin((age-.48)*10.6);
     arm.rotation.set(mix(arm.rotation.x,welcome?.672:.86,cue),mix(arm.rotation.y,welcome?-.39:-.035,cue),mix(arm.rotation.z,welcome?-1.14:-.48,cue));
     forearm.rotation.set(mix(forearm.rotation.x,welcome?1.432+.224*sweep:1.56,cue),0,mix(forearm.rotation.z,welcome?-.802+sweep*.094:.065,cue));
     hand.rotation.z+=cue*sweep*.078;hand.rotation.y-=cue*(welcome?.337+sweep*.13:.214);
     sleeve.bend()
   }
 }
 return {root,animate}
}
function racket(fit){
 const b=studio(),n=30;
 b.cyl(0x233344,0,.039,0,.016,.173,.013);
 b.cyl(0xf3d79e,0,.117,0,.021,.041,.014);
 b.cyl(0x233344,0,.235,0,.006,.28);
 const loop=[];
 for(let i=0;i<=n;i++){
  const a=i*Math.PI*2/n;
  loop.push([.112*Math.cos(a),.511+.146*Math.sin(a),0])
 }
 for(let i=1;i<=n;i++)b.line(i%15<3?0xffbf5e:0x246b80,.007,loop[i-1],loop[i]);
 for(let i=-6;i<=6;i++){
  const x=i/7,y=Math.sqrt(1-x*x);
  b.line(cream,.0012,[x*.112,.511-.146*y,0],[x*.112,.511+.146*y,0]);
  b.line(cream,.0012,[-.112*y,.511+.146*x,0],[.112*y,.511+.146*x,0]);
 }
 const item=b.mesh(),wrap=new T.Mesh(new T.CylinderGeometry(.017,.019,.153,10),new T.MeshStandardMaterial({color:sea}));
 if(fit){
   // Translate the head, do not flatten the oval or stretch its strings.
   // Only the straight section between cone and throat changes length.
   const g=item.geometry,p=g.attributes.position,shift=new Float32Array(p.count*3);
   for(let i=0;i<p.count;i++)shift[3*i+1]=clamp((p.getY(i)-.138)/.219,0,1);
   g.morphTargetsRelative=true;
   g.morphAttributes.position=[new T.BufferAttribute(shift,3)];item.updateMorphTargets();
 }
 wrap.position.y=.022;item.add(wrap);item.name='云飞 · 双打球拍';return {item,wrap}
}
export function bindRacket(root){
 const {limbs,chest,neck,pelvis}=root.userData.courtRig;
 const fit=!!root.userData.yunfei,{item,wrap}=racket(fit),handle=limbs[1].grip;
 const xAxis=new T.Vector3(),shaft=new T.Vector3(),palmZ=new T.Vector3(),frame=new T.Matrix4();
 // Two fixed-length bones and the racket cone form two triangles. Take
 // the pole from the animated elbow, keeping the original wind-up and
 // follow-through but avoiding a sharp wrist kink at full reach.
 const ray=new T.Vector3(),guide=new T.Vector3(),axis=new T.Vector3(),tip=new T.Vector3();
 const adjust=new T.Quaternion(),local=new T.Quaternion();
 function aim(bone,dir,distance,length,offset,pole){
   guide.copy(dir).normalize().applyQuaternion(bone.quaternion);
   const c=clamp((distance*distance+length*length-offset*offset)/(2*length*distance),-.998,.998);
   axis.copy(pole).addScaledVector(ray,-pole.dot(ray));
   if(axis.lengthSq()<1e-4)axis.set(1,0,0).addScaledVector(ray,-ray.x);
   axis.setLength(Math.sqrt(1-c*c)).addScaledVector(ray,c);
   bone.quaternion.premultiply(adjust.setFromUnitVectors(guide,axis));
 }
 function settleArm(target,k){
   const {arm,forearm,hand,sleeve}=limbs[1];
   chest.worldToLocal(tip.copy(target)).sub(arm.position);
   const shoulder=tip.length(),upper=forearm.position.length(),lower=hand.position.length();
   const elbow=Math.max(shoulder-upper+.012,.719-.017*k);
   const pole=shaft.set(-.112+.386*k*k,-.759,-.71+.155*k);
   ray.copy(tip).normalize();aim(arm,forearm.position,shoulder,upper,elbow,pole);
   tip.applyQuaternion(local.copy(arm.quaternion).invert()).sub(forearm.position);
   const dist=tip.length(),reach=.529+Math.max(0,dist-.727)*.919;
   // Keep a continuous roll pole through the old forearm/target
   // alignment. Projecting a nearly parallel guide flips the wrist.
   const m=clamp((k-.308)/.692,0,1),u=m*m*(3-2*m);
   pole.set(-.305-.555*Math.sin(Math.PI*k)+.046*k,.125+.591*u-.169*Math.sin(Math.PI*k),-.94+1.56*u);
   pole.applyQuaternion(local);
   ray.copy(tip).normalize();aim(forearm,hand.position,dist,lower,reach,pole);
   sleeve.bend()
 }
 function setWrist(target){
   // Solve in the forearm frame, where the wrist is fixed. The racket sweet
   // spot and wrist remain exact even under the character's nonuniform scale.
   const wrist=limbs[1].hand.position;
   p.copy(limbs[1].forearm.worldToLocal(target)).sub(wrist);
   const d=p.length();p.divideScalar(Math.max(d,1e-5));
   palmZ.copy(up).addScaledVector(p,-p.y);
   if(palmZ.lengthSq()<1e-5)palmZ.set(0,0,1).addScaledVector(p,-p.z);
   palmZ.normalize();
   const sine=Math.min(.999,.066/Math.max(.066,d)),cosine=Math.sqrt(1-sine*sine);
   shaft.copy(p).multiplyScalar(cosine).addScaledVector(palmZ,sine);
   palmZ.multiplyScalar(cosine).addScaledVector(p,-sine);
   xAxis.crossVectors(shaft,palmZ);
   handle.quaternion.setFromRotationMatrix(frame.makeBasis(xAxis,shaft,palmZ));
   handle.position.copy(wrist).addScaledVector(palmZ,-.066).addScaledVector(shaft,.009);
   item.morphTargetInfluences[0]=d*cosine-.009-.511;
 }
 handle.add(item);item.visible=false;
 const p=new T.Vector3(),forward=new T.Vector3();
 function pose(k,side,t,call=0,x=0){
   item.visible=true;
   chest.rotation.y=.17-.36*k+.025*Math.sin(t*3);
   chest.rotation.x-=.05+.045*k;
   neck.rotation.y=-chest.rotation.y*.9;neck.rotation.x=-.07-.14*k;
   // Side shuffle in court-local metres. One shoe carries the weight while
   // the other lifts, then they trade places. A settled player plants both.
   const travel=clamp(Math.abs(side)*1.75,0,1),roll=side*.037;
   const gaze=root.userData.courtBeat;
   const {hop=0,pre=0,split=0}=gaze||{};
   if(gaze?.watch){
     neck.rotation.y=-chest.rotation.y+.61*gaze.trackX;
     neck.rotation.x=-chest.rotation.x+.67*gaze.trackY;
     neck.rotation.z+=.023*gaze.trackX;
   }
   pelvis.rotation.z=roll;pelvis.position.y=.92-.029*travel-.033*pre+.014*hop-.011*split;
   pelvis.position.x=.006*Math.sin(t*1.5);pelvis.rotation.y=0;
   for(const l of limbs){
     const {leg,thigh,calf,arm,forearm,sleeve,hand,grip}=l;
     const step=x*6.82+l.side*Math.PI/2;
     const angle=l.side*(.166+.046*hop+.026*split)-.138*travel*Math.sin(step);
     const lift=.022*hop+.109*travel*Math.max(0,-Math.cos(step))**2;
     const down=pelvis.position.y+l.side*.092*Math.sin(roll)-.09-lift;
     const length=clamp(down/Math.cos(angle),.4,.853);
     const knee=-Math.acos(clamp((length*length-.431*.431-.423*.423)/(2*.431*.423),-1,1));
     const pitch=Math.acos(clamp((length*length+.431*.431-.423*.423)/(2*length*.431),-1,1));
     thigh.rotation.set(pitch,-l.side*.025,angle-roll,'YXZ');calf.rotation.x=knee;
     l.foot.rotation.set(-pitch-knee,-l.side*.047,-angle);leg.bend();
     if(l.side>0){
       if(fit){
         const snap=k*(1-k),relax=.033*Math.sin(t*2.9)*(1-k);
         arm.rotation.set(1.05+.637*k+.072*snap+relax,.073-.153*k,.343-.204*k+.088*snap);
         forearm.rotation.set(.815-.301*k+.135*snap-relax,-.119+.201*k,.141-.226*k);
       }else{
         arm.rotation.set(1.16+.59*k,.12-.13*k,.29-.16*k);
         forearm.rotation.set(.69-.21*k,0,.135-.21*k);
       }
       hand.visible=false;grip.visible=true;
       if(!fit){grip.position.set(0,-.312,-.03);grip.rotation.set(-.26,.22,-1.11,'ZXY')}
     }else{
       arm.rotation.set(.43+.23*k+(call<0?1.04:0),call<0?-.96:0,-.45-(call>0?.83:0));
       forearm.rotation.set(.79-.23*k,0,.03-.45*Math.abs(call));
     }
     sleeve.bend();
   }
   // Both playing ends have the same precise sweet spot irrespective of scale.
   forward.set(.707-.417*k,1.49+.31*k,-.54-.28*k).divide(root.scale);
   root.localToWorld(forward);
   if(fit){settleArm(forward,k);setWrist(forward);return}
   p.copy(handle.worldToLocal(forward));item.quaternion.setFromUnitVectors(up,p.clone().normalize());
   item.scale.y=clamp(p.length()/.511,.65,1.36);
 }
 return {pose,show(on){item.visible=on},tint(medal){wrap.material.color.setHex(medal==='orange'?sunset:sea)}}
}
export function birdie(parent){
 const b=studio();
 b.oval(0xffedb4,0,-.025,0,.036,.036,.036);
 b.cyl(0xff8826,0,-.009,0,.036,.019);
 for(let i=0;i<12;i++){
   const a=i*Math.PI/6;
   b.rod(0xfef9d7,[Math.cos(a)*.021,0,Math.sin(a)*.021],[Math.cos(a)*.052,.083,Math.sin(a)*.052],.005,.014);
 }
 const mesh=b.mesh();mesh.scale.setScalar(1.27);
 mesh.material=mesh.material.clone();mesh.material.emissive.setHex(0xffeb99);mesh.material.emissiveIntensity=.83;
 const make=(r,c)=>new T.Mesh(new T.RingGeometry(r-.036,r,32),new T.MeshBasicMaterial({color:c,side:T.DoubleSide,toneMapped:false}));
 const landing=make(.351,0xffdf81),track=make(.149,0x78eac9);
 track.rotation.x=landing.rotation.x=-Math.PI/2;
 for(const q of [mesh,landing,track]){q.visible=false;parent.add(q)}
 const v=new T.Vector3();
 return function draw(f){
   mesh.visible=track.visible=!!f?.shuttle.show;
   landing.visible=!!f?.landing;
   if(!f)return;
   const {x,y,z,dy,dz}=f.shuttle;mesh.position.set(x,y,z);
   if(dy||dz)mesh.quaternion.setFromUnitVectors(up,v.set(0,-dy,-dz).normalize());
   track.position.set(x,.019,z);
   if(f.landing){landing.position.set(f.landing.x,.022,f.landing.z);
     landing.scale.setScalar(1.27-.43*f.u);landing.material.color.set(f.u>.55?0x8dfce1:0xffd861)}
 }
}
