// Public edition: an existing fictional street character, not a portrait.
import {studio} from './hero.js';
import {createWalker} from './walkers.js';
export function createDamao(){
 const root=createWalker('fan',5);
 root.name='西湾街坊 · 老周';
 root.scale.set(.98,.97,.99);
 root.traverse(o=>{if(o.name==='accessory')o.visible=false});
 let meters=0;
 function update(dt,m={}){
  const t=m.time||0, sit=m.seated||0;
  meters+=dt*(m.speed||0);
  root.userData.pose(meters,(m.speed||0)>.03,sit>.5,t,m.speed,0,sit);
  root.children[0].position.y+=.49*sit;
  root.userData.speak(m.talk||0,t);
  root.traverse(o=>{if(o.name==='accessory')o.visible=false});
 }
 update(0);return {root,update}
}

function dmPiece(group,name,draw,at=[0,0,0]){
 const b=studio();draw(b);
 const m=b.mesh();m.name=name;m.position.set(...at);group.add(m);return m
}
function dmRing(T,b,c,r,t,x,y,z,rx=0,ry=0,rz=0,n=20){
 const g=new T.TorusGeometry(r,t,6,n);g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);b.geo(g,c)
}
export function createCorgi(T){
 const {PI,sin,cos,abs,sqrt,max,min}=Math,tau=PI*2;
 const root=new T.Group();root.name='短腿柯基 · 阿麦';
 const ginger=0xcb7b39,dark=0x9d592d,cream=0xffefd3,pink=0xc4775e,ink=0x231d20,white=0xfffbeb;
 const smooth=x=>(x=max(0,min(1,x)),x*x*(3-2*x)),mix=T.MathUtils.lerp;
 const node=(n,p,x=0,y=0,z=0)=>{const g=new T.Group();g.name=n;p.add(g);g.position.set(x,y,z);return g};
 const coat=node('背线',root),skull=node('抬头',root);
 function painted(m,fn){
   const {position:p,color:c}=m.geometry.attributes,t=new T.Color();
   for(let i=0;i<p.count;i++){
    const [base,light=1]=fn(p.getX(i),p.getY(i),p.getZ(i));
    t.setHex(base);c.setXYZ(i,t.r*light,t.g*light,t.b*light)
   }return m
 }
 const body=dmPiece(coat,'赤白双色被毛',b=>{
   b.loft(ginger,[[-.24,.044,.058,-.056],[-.215,.078,.094,-.045],[-.187,.099,.122,-.029],[-.149,.103,.131,-.023],[-.109,.101,.119,-.005],[-.061,.098,.112,0],[-.022,.098,.106,.002],[.016,.098,.104,.001],[.065,.1,.103,-.002],[.119,.104,.105,-.002],[.173,.107,.107,.002],[.216,.093,.091,.004],[.242,.066,.065,0],[.258,.032,.038,.001]],32,.94,(v,a,i)=>{
    const [x,z,y]=v;v[1]=-y;v[2]=z;return 1
   })
 });
 painted(body,(x,y,z)=>{
   const rim=.008*sin(x*98+z*61)+.005*cos(y*219+x*121);
   const white=z<-.15-.35*y+rim||y<-.075+.18*abs(x)+rim;
   return [white?cream:(z<-.092||y<-.025?0xd78a4b:ginger),(.94+.082*cos(x*31)+.08*sin(z*29-y*51)+.06*cos(76*x+273*y))*(.8+.25*smooth((y+.089)*7))]
 });
 const tail=node('短尾',coat,0,.045,.219);
 dmPiece(tail,'尾尖',b=>{
   b.oval(ginger,0,.021,.031,.042,.043,.047,.3);
   b.oval(cream,0,.042,.057,.033,.032,.033)
 });
 dmPiece(coat,'围脖和黄铜牌',b=>{
   b.loft(cream,[[-.097,.032,.045,-.182],[-.074,.061,.063,-.182],[-.026,.087,.085,-.184],[.022,.097,.089,-.188],[.052,.088,.085,-.184],[.082,.079,.076,-.188],[.139,.075,.068,-.191]],24);
   b.loft(0x246763,[[.052,.091,.088,-.185],[.058,.094,.09,-.185],[.076,.089,.088,-.187],[.079,.085,.085,-.187]],24);
   dmRing(T,b,0xb27d3a,.01,.0028,0,.05,-.277);
   b.cyl(0xdca044,0,.026,-.281,.018,.006,.018,PI/2,0,18);
   b.oval(0xf5da92,0,.026,-.285,.009,.009,.002)
 });
 // Bake a continuous forehead rather than placing spheres behind a decal.
 const head=dmPiece(skull,'额头和狐形颊毛',b=>{
   b.loft(ginger,[[-.077,.039,.043,-.017],[-.068,.064,.063,-.011],[-.053,.085,.078,-.007],[-.039,.099,.087,-.001],[-.026,.103,.091,.001],[-.011,.101,.093,.001],[.006,.097,.094,.004],[.019,.094,.092,.006],[.037,.089,.088,.008],[.055,.08,.078,.01],[.073,.064,.061,.012],[.084,.045,.042,.013],[.091,.022,.023,.015]],48,.92,(v,a)=>{
    if(sin(a)<0)v[2]+=.005*cos(v[0]*68)*cos(v[1]*31);
    return 1
   })
 });
 painted(head,(x,y,z)=>{
   const f=.004*sin(x*138+y*173)+.002*cos(y*199-z*121);
   const blaze=z<-.013&&abs(x-.004*sin(y*38))<.012-.052*y+.021*smooth((-y+.015)*33)+.5*f;
   const pale=blaze||y<-.041+.11*abs(x)+f;
   const warm=y<.019&&abs(x)>.075;
   return [pale?cream:(warm?0xe29852:ginger),.971+.058*sin(y*134+x*192)+.042*cos(z*172-x*102)-.22*smooth((-.013-y)*13)]
 });
 const ears=[],eyes=[];
 for(const s of [-1,1]){
   const ear=node('立耳 · '+s,skull,s*.063,.047,.017);ears.push({s,ear});
   dmPiece(ear,'耳廓',b=>{
     b.loft(ginger,[[-.01,.046,.038],[.012,.051,.042,0,s*.006],[.041,.045,.031,.002,s*.015],[.073,.036,.023,.001,s*.027],[.102,.023,.015,.003,s*.035],[.119,.012,.009,.006,s*.039],[.123,.005,.005,.008,s*.04]],24,1,(v,a,i)=>.84+.21*i/6+.085*cos(a*3));
     b.loft(dark,[[.008,.022,.011,-.032,s*.01],[.025,.036,.015,-.026,s*.011],[.062,.029,.013,-.017,s*.022],[.092,.019,.009,-.011,s*.031],[.111,.007,.005,-.004,s*.038]],20);
     b.loft(pink,[[.015,.017,.009,-.038,s*.012],[.031,.028,.011,-.034,s*.014],[.061,.024,.009,-.024,s*.025],[.087,.014,.006,-.016,s*.032],[.104,.004,.005,-.01,s*.037]],18);
     b.thread(0xf5bc7a,.004,[s*.012,.018,-.044],[s*.022,.039,-.038],[s*.034,.068,-.028])
   });
   const eye=node('杏仁眼 · '+s,skull,s*.048,.011,-.075);eyes.push(eye);
   dmPiece(eye,'眼神',b=>{
     b.oval(0x9e5a35,0,.001,.003,.021,.019,.012,0,-s*.22);
     b.oval(0x3e251b,0,0,-.004,.019,.019,.0125);
     b.oval(0x161318,-.002*s,.002,-.009,.015,.016,.012);
     b.oval(white,-.005,.008,-.019,.004,.004,.0024);
     b.oval(0xce9868,.006,-.007,-.017,.0019,.0019,.0015)
   });
   dmPiece(skull,'奶油眉斑 · '+s,b=>{
     b.oval(0xf6c788,.047*s,.039,-.066,.018,.008,.008,0,-.22*s,-.22*s);
     b.oval(cream,.028*s,-.025,-.093,.042,.032,.048,.12,-.32*s);
     b.thread(ink,.0028,[0,-.044,-.14],[s*.016,-.048,-.137],[s*.041,-.048,-.121],[s*.06,-.039,-.091]);
     for(let j=0;j<3;j++)b.oval(0x8e6656,s*(.028+.007*j),-.033+.006*(j%2),-.137+.003*j,.0017,.0017,.0017)
   })
 }
 dmPiece(skull,'鼻梁和湿鼻头',b=>{
   b.oval(cream,0,-.01,-.096,.035,.03,.044,.24);
   b.oval(ink,0,-.016,-.139,.028,.019,.018);
   b.oval(0x645b59,0,-.008,-.153,.014,.003,.002);
   for(const s of [-1,1])b.oval(0x0f0d0e,.013*s,-.017,-.153,.007,.004,.005);
   b.thread(ink,.0027,[0,-.019,-.149],[0,-.032,-.144],[0,-.045,-.139])
 });
 const jaw=node('喘气',skull,0,-.045,-.073);
 dmPiece(jaw,'下颌和舌尖',b=>{
   b.oval(cream,0,-.017,-.025,.048,.019,.044);
   b.oval(0x4b2529,0,-.005,-.028,.049,.018,.046);
   b.oval(0xde7974,0,-.014,-.063,.025,.012,.031,-.4);
   b.oval(0xe88981,0,-.026,-.08,.022,.014,.012);
   b.thread(0xc66869,.0017,[0,-.012,-.088],[0,-.024,-.092],[0,-.032,-.09])
 });
 const legs=[];
 for(const s of [-1,1])for(const rear of [false,true]){
  const h=node((rear?'后腿':'前腿')+s,root),paw=node('爪垫',root);
  dmPiece(h,'腿和白袜',b=>{
    b.loft(rear?ginger:0xde9252,[[-.124,.033,.039,.004],[-.108,.036,.042,.003],[-.084,.041,.048,-.007],[-.054,.046,.056,-.012],[-.015,.048,.06,-.006],[.015,.044,.047,.003],[.035,.032,.038,.005]],16,.93);
    b.loft(cream,[[-.165,.029,.032],[-.145,.032,.034,.001],[-.125,.034,.039,.003],[-.106,.0365,.043,.002],[-.093,.032,.034,.003]],16)
  });
  dmPiece(paw,'软爪',b=>{
    b.oval(cream,0,.029,-.012,.036,.029,.05);
    for(let i=-1;i<=1;i++)b.oval(0xf0d7b6,i*.019,.018,-.047+.005*abs(i),.016,.017,.018)
  });
  legs.push({s,rear,h,paw})
 }
 let phase=0;
 function update(dt,m={}){
   const {time:t=0,walk=0,seated:sit=0,speed=0,talk=0,pet=0}=m;
   phase=(phase+dt*min(2.2,max(0,speed))/.52)%1;
   const wave=phase*tau,sniff=sin(3.1*t),bob=.012*walk*abs(sin(wave)),wag=sin(t*(10+5*pet));
   coat.position.set(.007*walk*cos(wave),.205-.054*sit+bob,.01*sit);
   coat.rotation.set(.273*sit+.037*walk*cos(2*wave),.043*walk*cos(wave),.025*walk*sin(wave));
   skull.position.set(.009*walk*cos(wave),.319+bob+.012*sit+.004*sniff,-.205-.009*walk*sin(wave));
   skull.rotation.set(.112+.073*sniff+.166*talk+.061*sit-.186*walk,.17*sin(t*.97)+.147*pet,.043*sin(t*.73)+.173*pet+.078*talk);
   jaw.rotation.x=-.096-.075*sin(t*8.4)-.054*walk;
   tail.rotation.y=wag*(.45+.31*pet+.13*talk);
   for(const {ear,s} of ears)ear.rotation.set(-.056+.117*cos(t*2.17+s)*pet+.041*walk*sin(wave),-.096*s,-s*(.021+.068*walk+.124*smooth((sin(4*t+s)-.94)*19)));
   for(const eye of eyes)eye.scale.y=1-.894*smooth(1-abs((t+.83)%4.047-2.19)/.118);
   for(const {s,rear,h,paw} of legs){
     const u=(phase+(rear===(s===1)?0:.5))%1,stance=u<.5,f=stance?u*2:(u-.5)*2;
     const step=walk*.124*(stance?f*2-1:cos(PI*f));
     const y=stance?0:.042*walk*sin(f*PI)**2;
     h.position.set(s*((rear?.065:.061)+(rear?.02:0)*sit),.191+bob-(rear?.107:0)*sit,(rear?.148:-.153));
     paw.position.set(h.position.x+s*.004,y,h.position.z+step-(rear?.095:.025)*sit);
     const dz=paw.position.z-h.position.z,down=h.position.y-y-.031;
     h.rotation.x=Math.atan2(-dz,down);h.scale.y=Math.hypot(down,dz)/.16;
     paw.rotation.y=-s*(.082+.137*sit);paw.rotation.x=.12*y/.042
   }
 }
 update(0);return {root,update}
}

