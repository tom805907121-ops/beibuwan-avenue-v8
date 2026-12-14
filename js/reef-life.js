// All wildlife built from authored sections and articulated sub-meshes, with no downloads.
import * as T from 'three';
import {Batch,V,rng,tone,scale,tau,clamp} from './reef-core.js';
const {sin,cos,sqrt,max,min,abs,hypot,PI}=Math;

function eye(g,x,y,z,r,color=0xd8bd76){
 for(const s of [-1,1]){
   g.blob(x,y,z*s,r*1.13,r,.42*r,0x152321,12);
   g.blob(x+.018*r,y,(z+.27*r)*s,r*.88,r*.78,r*.23,color,12);
   g.blob(x+.09*r,y,(z+.41*r)*s,r*.55,r*.61,r*.21,0x101821,12);
   g.blob(x+.26*r,y+.23*r,(z+.61*r)*s,r*.16,r*.16,r*.064,0xf5ffff,7)
 }
}
function fishBody(b,rows,color,n=16){
 b.grid(n,rows.length-1,(u,v,i,j)=>{
   const [x,y,h,w]=rows[j],a=u*tau;
   b.point(x,y+h*sin(a),w*cos(a),color(x,sin(a),j,a))
 },true)
}
function fin(b,p,q,r,s,c,edge=null){
 b.grid(7,5,(u,v)=>{
   const k=sin(PI*v)*sin(PI*u);
   const a=p.map((value,i)=>value+(q[i]-value)*u),z=r.map((value,i)=>value+(s[i]-value)*u);
   const t=a.map((value,i)=>value+(z[i]-value)*v);
   b.point(t[0]-.018*k,t[1],t[2]+.014*k,scale(edge?tone(c,edge,clamp((v-.69)*4,0,1)):c,.91+.09*cos(u*7*PI)))
 })
}
function predator(shark){
 const b=new Batch(),blue=shark?0x536670:0x628a95,black=0x162933;
 const rows=shark?
 [[-1.06,.09,.006,.006],[-.95,.063,.072,.044],[-.77,.006,.1,.079],[-.52,-.002,.149,.116],[-.23,0,.196,.149],[.14,0,.232,.18],[.43,.001,.222,.167],[.67,-.007,.166,.128],[.83,-.024,.092,.106],[.99,-.034,.007,.008]]:
 [[-.59,.016,.003,.003],[-.505,0,.036,.024],[-.392,.003,.044,.037],[-.26,.006,.062,.047],[-.1,.008,.083,.055],[.16,.011,.084,.056],[.32,.012,.076,.053],[.425,0,.068,.044],[.543,-.008,.034,.031],[.634,-.017,.004,.004]];
 fishBody(b,rows,(x,h)=>tone(blue,shark?0xe7dfc8:0xd8ebe7,clamp(.46-h*1.97,0,1)),shark?24:16);
 if(shark){
   fin(b,[.16,.19,0],[-.25,.18,0],[-.165,.54,0],[-.211,.492,0],blue,black);
   fin(b,[-.55,.125,0],[-.788,.089,0],[-.738,.248,0],[-.753,.225,0],blue,black);
   fin(b,[-.87,.075,0],[-1.075,.017,0],[-1.343,.54,0],[-1.382,.51,0],blue,black);
   fin(b,[-.88,.008,0],[-1.108,.039,0],[-1.27,-.258,0],[-1.307,-.228,0],0x779399,black);
   eye(b,.668,.026,.124,.024);
   for(const sign of [-1,1]){
    fin(b,[.44,-.066,sign*.119],[.056,-.13,sign*.136],[-.119,-.175,sign*.74],[-.171,-.21,sign*.66],0x829a9e,black);
    fin(b,[-.25,-.14,sign*.046],[-.48,-.13,sign*.035],[-.61,-.219,sign*.23],[-.625,-.201,sign*.196],0x708489);
    for(let j=0;j<5;j++){
      const x=.365-j*.044,z=sign*(.179-.003*(4-j));
      b.pipe([[x-.015,.09,z*.943],[x,.041,z],[x-.018,-.066,z*.96]],[.002,.007,.001],0x243943,5)
    }
    b.pipe([[.892,-.069,sign*.061],[.81,-.095,sign*.087],[.682,-.096,sign*.117]],[.003,.007,.002],black,5)
   }
 }else{
   eye(b,.422,.026,.042,.022);
   for(const sign of [-1,1]){
     fin(b,[-.46,sign*.016,0],[-.607,0,0],[-.707,sign*.161,0],[-.72,sign*.129,0],0x698386,0x2a4553);
     fin(b,[.242,.017,sign*.041],[.322,-.024,sign*.033],[.129,-.042,sign*.124],[.12,-.065,sign*.121],0x798e8f);
     b.pipe([[.628,-.011,sign*.007],[.545,-.007,sign*.032],[.463,-.014,sign*.044]],[.002,.004,.002],black,4);
     for(let j=0;j<13;j++){
       const x=.317-j*.055,k=1-max(0,-x)*1.22;
       b.leaf([x,.072*k,.045*k*sign],[x+.024,.059*k,.049*k*sign],[x-.008,.001,k*.059*sign],0x223d4b)
     }
     b.pipe([[.31,.003,.055*sign],[.085,.003,.056*sign],[-.14,.003,.053*sign],[-.44,.009,.035*sign]],[.002,.006,.005,.001],0xe2eac1,4);
   }
   for(const x of [.13,-.225])fin(b,[x,.063,0],[x-.139,.054,0],[x-.038,.154,0],[x-.092,.127,0],0x52676a);
 }
 return b
}
function clown(){
 const b=new Batch(),rows=[];
 for(let j=0;j<=40;j++){
    const f=j/40,x=(f-.5)*.334,k=Math.pow(max(0,sin(PI*f)),.65)*(.63+.58*f);
    rows.push([x,.0,.085*k+.003,.047*k+.002])
 }
 fishBody(b,rows,(x,t)=>{
   const p=min(abs(x-.069-.018*t),abs(x+.026+.021*cos(3*t)),abs(x+.124-.005*t));
   return p<.0151?0xfff9e4:p<.0231?0x16111c:t<-.81?0xf69023:0xff6316
 },22);
 eye(b,.118,.016,.036,.015,0xffb530);
 for(const s of [-1,1]){
   fin(b,[-.125,.017*s,0],[-.135,0,0],[-.199,.059*s,0],[-.211,-.006*s,0],0xe75e1d,0x1f2220);
   fin(b,[.052,.004,s*.036],[.032,-.034,s*.04],[-.013,-.024,s*.098],[-.001,-.061,s*.086],0xf98426,0x142223)
 }
 fin(b,[.069,.067,0],[-.089,.044,0],[.026,.116,0],[-.103,.078,0],0xef7b22,0x121919);
 fin(b,[0,-.051,0],[-.095,-.028,0],[-.043,-.109,0],[-.119,-.069,0],0xfd8023,0x121919);
 return b
}
function turtle(mat){
 const root=new T.Group(),b=new Batch(),w=.591,d=.408,h=.226;
 const top=(x,z)=>h*sqrt(max(0,1-x*x/(w*w)-z*z/(d*d)));
 b.blob(0,.001,0,w,.23,d,(a,b,u,v)=>v>.5?0x494530:0xb7a064,38);
 // Curved scutes with a thin ivory stitch at their perimeter.
 for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
   const X=i*.213,Z=(j+(abs(i)%2)*.5)*.184;
   if((X/w)**2+(Z/d)**2>.81)continue;
   const col=[0x806339,0x957343,0x6f642f,0x614c32][(7+i+3*j+8)%4];
   b.grid(24,7,(u,v)=>{
     const a=u*tau,R=.11*(.926+.056*cos(6*a))*(.008+.99*v),x=X+R*1.177*cos(a),z=Z+R*.934*sin(a);
     b.point(x,top(x,z)+.013+.015*(1-v),z,scale(col,.974+.091*cos(v*18)+.096*sin(a*7)))
   },true)
 }
 const rim=[];for(let i=0;i<=48;i++)rim.push([w*cos(i*tau/48),.012+.01*cos(i*5*tau/48),d*sin(i*tau/48)]);
 b.pipe(rim,.021,0xbf965e,7);b.blob(.519,0,0,.236,.12,.132,0x969260,16);
 b.blob(.709,.042,0,.164,.139,.141,(a,b)=>b<-.21?0xd0ba7a:scale(0xb9a15b,.65+.17*cos(a*7+sin(4*b))+.17*sin(9*b)),24);
 b.blob(.817,.002,0,.076,.055,.103,0xcbb87e,14);
 eye(b,.746,.071,.13,.036,0xc4aa5e);
 for(const sign of [-1,1]){
   b.pipe([[.889,-.001,0],[.853,-.015,.08*sign],[.789,-.012,.107*sign]],[.002,.005,.001],0x362d1c,7);
   for(let j=0;j<7;j++)b.blob(.67+.082*cos(j),.058+.077*sin(j),.114*sign,.016,.021,.008,0x493f2c,8);
   b.blob(-.509,-.084,.285*sign,.234,.044,.153,0x978855,14,.023,.12);
 }
 root.add(b.mesh(mat));const flippers=[];
 for(const sign of [-1,1]){
   const a=new Batch();
   a.grid(12,20,(u,t)=>{
     const q=u*tau,w=(.096+.058*sin(t*PI))*(1-t**2)+.004;
     a.point(.045*sin(t*6)-.32*t*t+w*cos(q),.049*sin(q)*(1-t*t),sign*t*.769,scale(0xab955a,.84+.14*sin(q*4+t*27)+.135*cos(t*41)))
   },true);
   for(let j=0;j<8;j++){const t=.13+j*.098;a.blob(.045*sin(t*6)-.32*t*t,.047*(1-t*t),sign*t*.769,.046*(1-t*.6),.008,.026,0x605431,7)}
   const p=a.mesh(mat);p.position.set(.336,-.057,.235*sign);p.userData.sign=sign;
   root.add(p);flippers.push(p)
 }
 return {root,flippers}
}
function clam(mat){
 const shell=new Batch(),skin=new Batch(),r=rng(8243);
 // A paired folded shell, stepped growth ribs and two scalloped iridescent lips.
 for(const side of [-1,1]){
   const edge=(a)=>1+.208*cos(11*a+.33)+.037*sin(a*21);
   shell.grid(96,17,(u,t)=>{
     const a=PI*(u-.5),k=edge(a),f=.37+.63*t;
     shell.point(.66*sin(a)*f,-.511+.43*t+.125*cos(11*a+.33)*t**2,.37*side*cos(a)*k*f,
       scale(0xecd8aa,.67+.22*t+.088*cos(11*a)+.08*cos(32*t)))
   });
   for(let q=0;q<5;q++){
     const l=[],t=.48+.109*q;
     for(let j=0;j<=54;j++){
       const a=(j/54-.5)*PI,f=.373+.636*t;
       l.push([.66*sin(a)*f,-.51+.43*t+.125*cos(11*a+.33)*t*t,.37*side*cos(a)*edge(a)*f])
     }shell.pipe(l,.012,0xd5b18a,4)
   }
   skin.grid(105,17,(u,t)=>{
     const a=PI*(u-.5),k=edge(a);
     const c=tone(0x1c3d87,0x04d1b3,.5+.44*sin(33*a+.7*sin(t*21)));
     skin.point(.66*sin(a),-.022+.116*cos(11*a+.33)*t*t+.065*sin(PI*t),(.04+.344*t*k)*side*cos(a),t>.92?0x5ee7d4:c)
   });
   for(let j=0;j<103;j++){
      const a=(r()-.5)*PI,t=r()*.89+.064;
      skin.blob(.66*sin(a),-.013+.116*cos(11*a+.33)*t*t+.065*sin(PI*t),(.04+.344*t*edge(a))*side*cos(a),.013,.009,.012,j%3===0?0xa9ec64:0x03295f,5)
   }
 }
 skin.blob(-.24,.044,-.137,.071,.042,.063,0x07516e,12);
 skin.blob(-.24,.073,-.137,.044,.021,.049,0x12233c,12);
 const root=new T.Group(),mantle=skin.mesh(mat);root.add(shell.mesh(mat),mantle);return {root,mantle}
}
function moray(mat){
 const b=new Batch(),jaw=new Batch(),r=rng(499);
 b.pipe([[-.59,-.35,-.44],[-.392,-.155,-.32],[-.22,-.13,-.085],[-.156,-.029,.271],[.04,.074,.46],[.184,.09,.515]],[.207,.19,.146,.139,.146,.117],(f,a)=>scale(0x70713f,.82+.23*sin(17*f+6*a)+.19*cos(21*f-7*a)),17);
 b.blob(.226,.137,.528,.256,.116,.134,0x95884c,25,.04,.028);
 b.blob(.37,.105,.516,.148,.074,.112,0x8d7d48,16);
 jaw.blob(.134,-.03,0,.19,.047,.11,0x958753,18);
 jaw.blob(.158,-.009,0,.149,.032,.088,0x993b41,16);
 for(let j=0;j<66;j++){
    const a=r()*tau,x=r()*.385+.024,k=sqrt(max(0,1-((x-.228)/.254)**2));
    b.blob(x,.137+.115*k*sin(a),.528+.134*k*cos(a),.019,.012,.012,0x353928,6)
 }
 for(const sign of [-1,1]){
    b.blob(.293,.168,.528+sign*.129,.026,.024,.018,0xdfce95,12);
    b.blob(.296,.17,.528+sign*.146,.013,.015,.009,0x181821,9);
    b.pipe([[.442,.15,.527+.065*sign],[.473,.175,.527+.068*sign],[.486,.191,.527+.079*sign]],[.011,.009,.004],0x998956,6)
 }
 const root=new T.Group(),lower=jaw.mesh(mat);lower.position.set(.169,.049,.523);
 root.add(b.mesh(mat),lower);return {root,lower}
}
function nudibranch(){
 const b=new Batch();
 b.blob(0,-.054,0,.228,.078,.103,0x9054b1,25);
 b.grid(80,8,(u,v)=>{
   const a=u*tau,R=v+.005;
   b.point(.248*cos(a)*R,.025+.027*sin(7*a+.37)*v*v-.041*v,.132*sin(a)*R*(1+.091*cos(a*6)),v>.84?0xffbd47:v>.74?0x4d2b69:0xf0c6ff)
 },true);
 for(let i=0;i<22;i++){const a=i*2.37,R=.176*sqrt(i/22);
   b.blob(R*cos(a),.037-.031*R/.24+.014*sin(7*a),R*.43*sin(a),.013,.008,.012,0x602373,8)
 }
 for(const k of [-1,1]){
   b.pipe([[.128,.014,k*.043],[.136,.057,k*.048],[.161,.109,k*.054],[.173,.125,k*.056]],[.01,.02,.019,.002],0xd76827,10);
   for(let j=0;j<4;j++)b.blob(.138+j*.006,.063+j*.012,k*.05,.017,.005,.02,0xffce6a,7)
 }
 for(let j=0;j<8;j++){
   const a=tau*j/8; b.pipe([[-.114,.018,0],[-.135+.042*cos(a),.091,.042*sin(a)],[-.141+.056*cos(a),.134,.056*sin(a)]],[.014,.018,.001],0xe86e31,7)
 }
 return b
}
function krait(mat){
 const snake=new T.Group(),b=new Batch(),n=114,m=10;
 const rad=u=>.047*(1-.52*u)*(.73+.27*min(1,(1-u)*9));
 b.grid(m,n,(u,v,k,j)=>b.point(0,0,0,Math.floor(j/4)%2?0xe5dcc2:0x162833),true);
 const body=b.mesh(mat);body.frustumCulled=false;snake.add(body);
 const head=new Batch();head.blob(.024,0,0,.087,.049,.056,0x233035,14);
 head.blob(.071,-.014,0,.047,.027,.054,0xe5c260,12);eye(head,.04,.014,.055,.01);
 const face=head.mesh(mat);snake.add(face);
 return {root:snake,tick(t){
   const p=body.geometry.attributes.position;
   for(let j=0;j<=n;j++){
     const f=j/n,q=f*10.55-2.87*t,z=.162*sin(q),y=.135*sin(q*.86);
     const R=rad(f),tip=clamp((f-.86)/.14,0,1);
     for(let k=0;k<m;k++){const a=k/m*tau;p.setXYZ(j*m+k,1.051-2.16*f,y+R*sin(a)*(1+1.32*tip),z+R*cos(a)*(1-.8*tip))}
     if(!j){face.position.set(1.051,y,z);face.rotation.y=Math.atan(.87*cos(q))}
   }
   p.needsUpdate=true;body.geometry.computeVertexNormals()
 }}
}

// Objects use local anatomical +X as forward. Elliptical paths preserve the apparent
// size of the shoal and keep the blacktip several metres beyond the visitor boundary.
export function life(scene,art,terrain){
 const {marks,floor,ash}=terrain,[solid,,soft,swim]=art.materials,actions=[],r=rng(54461),period=46;
 const add=(o,m)=>{o.position.copy(m.pos);scene.add(o);return o};
 function orbit(o,m,t,h,w,d,clock,speed=0){
   const a=clock*t+speed;
   o.position.set(m.pos.x+w*sin(a),m.pos.y+h*sin(a*2.8+.36),m.pos.z+d*cos(a));
   o.rotation.y=Math.atan2(d*sin(a),w*cos(a));o.rotation.z=.036*cos(a*2.6+.71)
 }
 if(!ash){
   const {root,flippers}=turtle(solid);add(root,marks[0]);
   actions.push(t=>{
     orbit(root,marks[0],t,.137,1.28,.68,.286,-.5);
     root.rotation.x=.06*sin(t*1.42);
     for(const f of flippers){
       f.rotation.x=f.userData.sign*(.19+.45*sin(1.92*t));
       f.rotation.y=f.userData.sign*(.18*cos(1.92*t)-.08)
     }
   });
   const a=clown().mesh(solid);
   for(let j=0;j<2;j++){
     const fish=add(a.clone(),marks[1]);fish.scale.setScalar(j?.84:1.04);
     actions.push(t=>{
       orbit(fish,marks[1],t,.059,j?.235:.318,j?.118:.201,j?1.24:.96,j*PI);
       fish.position.y+=j?.169:.015;fish.rotation.y+=.099*sin(t*9+j)
     })
   }
   const {root:clamRoot,mantle}=clam(solid);add(clamRoot,marks[2]);clamRoot.rotation.y=.307;
   actions.push(t=>{mantle.scale.z=.981+.022*sin(1.63*t);mantle.position.y=.008*sin(1.63*t)});
   const barracuda=predator(false).mesh(swim);
   for(let j=0;j<22;j++){
      const fish=add(barracuda.clone(),marks[3]);fish.scale.setScalar(.83+r()*.26);
      const seed=(j%6-2.5)*.472+r()*.24,Y=(Math.floor(j/6)-1.37)*.47+r()*.18,z=.4+r()*.58;
      actions.push(t=>{
        const a=t*.34+seed+.35;
        fish.position.set(marks[3].pos.x+3.8*sin(a),marks[3].pos.y+Y+sin(a*2+j)*.11,marks[3].pos.z+1.43*z*cos(a)+.18*sin(j*2));
        fish.rotation.y=Math.atan2(z*1.43*sin(a),3.8*cos(a));fish.rotation.z=.05*cos(j+t)
      })
   }
 }else{
    const eel=moray(solid);add(eel.root,marks[0]);
    actions.push(t=>{eel.lower.rotation.z=-.046-.249*(.5+.5*sin(t*1.97));eel.root.rotation.y=.078*sin(.85*t)-.061});
    const n=add(nudibranch().mesh(solid),marks[1]);
    actions.push(t=>{n.position.x=marks[1].pos.x+.078*sin(t*.18);n.position.y=floor(n.position.x,n.position.z)+.066;n.rotation.y=-.376+.093*sin(.82*t)});
    const k=krait(solid);add(k.root,marks[2]);
    actions.push(t=>{k.tick(t);orbit(k.root,marks[2],t,.153,.85,.42,.33,-.4)});
    const shark=add(predator(true).mesh(swim),marks[3]);shark.scale.setScalar(1.19);
    actions.push((t,gaze)=>{
      const beat=(t+26)%period;
      const guided=typeof gaze==='number',u=guided?(gaze%11):beat,d=guided?11:10;
      shark.visible=u<d;
      if(!shark.visible)return;
      shark.position.set(marks[3].pos.x+(guided?4.02:7.61)*sin((u/d-.5)*PI),marks[3].pos.y+.202*sin(.91*t),marks[3].pos.z+.63*cos(.64*t));
      shark.rotation.y=.236*sin(.64*t)-.176;shark.rotation.z=.076*cos(.82*t);
      // After the pass, the animal swims into the blue before returning from the other side.
      if(guided&&u>8.65){shark.position.z-=4.7*(u-8.65);shark.rotation.y+=clamp((u-8.65)*.94,0,1.48)}
      if(guided&&u<1.65){shark.position.z-=7.63*(1.65-u);shark.rotation.y-=clamp((1.65-u)*1.12,0,1.54)}
    })
 }
 // Small reef damsels are a single batched flock, not pursuit targets.
 const school=new Batch();
 for(let j=0;j<19;j++){
    const x=r()*4,y=r()*1.56,z=r()*1.63,c=j%4===1?0xeeb937:ash?0x869ea1:0x46b7ca;
    school.blob(x,y,z,.137,.072,.04,c,8);
    school.leaf([x-.072,y,z],[x-.187,y+.062,z],[x-.175,y-.046,z],c);
    for(const s of [-1,1])school.blob(x+.077,y+.011,z+s*.033,.011,.011,.006,0x12232e,5)
 }
 const flock=school.mesh(solid);scene.add(flock);
 actions.push(t=>{flock.position.set(-9.34+2.68*sin(.26*t),ash?-4.21:-3.18,-5.6+1.9*cos(.26*t));flock.rotation.y=Math.atan2(1.9*sin(.26*t),2.68*cos(.26*t))});
 return {tick(t,gaze){for(const fn of actions)fn(t,gaze)},present(index,t){return !ash||index!==3||(t+26)%period<10}}
}
