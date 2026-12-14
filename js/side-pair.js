// Two fictional adult practice partners. They have no dialogue trigger, quest,
// recorded likeness or voice. Their quiet rally yields to the playable match.
import * as T from 'three';
import {studio} from './hero.js';
import {portrait} from './walkers.js';
const chalk=0xeeeede,navy=0x162f44,grip=0x203144,skin=0xdca17a;
function partner(near){
 const root=new T.Group(),jersey=near?0x22798d:0xb23f48,trim=near?0xf2d675:0xf5e6d6;
 const body=studio(),legs=[],arms=[];
 body.loft(jersey,[[.791,.161,.119],[.946,.157,.118],[1.016,.148,.11],[1.202,.181,.128],[1.294,.19,.115],[1.363,.175,.093],[1.395,.09,.075]],16);
 body.loft(skin,[[1.36,.066,.068],[1.509,.056,.057,-.025]],12);
 body.loft(trim,[[1.368,.099,.088],[1.393,.082,.075]],14);
 body.loft(navy,[[.734,.166,.121],[.848,.164,.119],[.884,.161,.117]],16);
 for(const k of [-1,1]){
   body.thread(trim,.009,[k*.074,1.38,-.043],[k*.112,1.366,-.059],[k*.161,1.336,-.055],[k*.199,1.317,-.025]);
   body.thread(trim,.009,[k*.072,1.38,.044],[k*.119,1.366,.059],[k*.162,1.336,.055],[k*.197,1.317,.018]);
   const leg=studio(),arm=studio();
   leg.loft(navy,[[-.382,.072,.085],[-.342,.074,.088],[-.184,.079,.091],[-.057,.087,.108],[.03,.082,.097]],12);
   leg.loft(skin,[[-.78,.046,.054,.032],[-.58,.066,.065,.014],[-.472,.059,.057,-.014],[-.397,.056,.06,-.01],[-.328,.062,.066]],12);
   leg.loft(chalk,[[-.796,.054,.068,.023],[-.668,.06,.062,.023]],12);
   leg.loft(jersey,[[-.714,.059,.068,.021],[-.692,.059,.067,.02]],12);
   leg.loft(chalk,[[-.869,.057,.131,-.038],[-.818,.062,.128,-.035],[-.786,.057,.097,-.008],[-.758,.055,.069,.021]],12);
   leg.loft(trim,[[-.876,.057,.129,-.041],[-.86,.062,.133,-.042]],12);
   leg.line(navy,.006,[k*.055,-.81,-.091],[k*.062,-.79,-.046],[k*.059,-.815,-.004]);
   arm.loft(jersey,[[-.183,.061,.065],[-.146,.071,.071],[-.019,.074,.076],[.039,.057,.058],[.062,.032,.034]],12);
   arm.loft(trim,[[-.181,.066,.068],[-.157,.07,.071]],12);
   arm.loft(skin,[[-.46,.04,.046,-.215],[-.39,.046,.061,-.118],[-.335,.048,.066,-.054],[-.277,.047,.054,-.008],[-.238,.049,.05],[-.15,.054,.056]],12);
   arm.oval(skin,0,-.459,-.221,.047,.058,.067);
   arm.loft(trim,[[-.41,.053,.065,-.142],[-.382,.05,.065,-.105]],10);
   if(k===1){
     arm.rod(grip,[0,-.405,-.222],[0,-.612,-.231],.016,.013);
     arm.rod(navy,[0,-.61,-.231],[0,-.778,-.238],.006);
     const L=[];
     for(let i=0;i<=22;i++){
       const a=i*Math.PI/11;
       L.push([.106*Math.cos(a),-.90+.137*Math.sin(a),-.24])
     }
     arm.line(near?0xe4a72d:0x234168,.008,...L);
     for(let i=-4;i<=4;i++){
       const a=i/5,l=Math.sqrt(1-a*a);
       arm.line(chalk,.0015,[-l*.108,-.9+.136*a,-.24],[l*.108,-.9+.136*a,-.24]);
       arm.line(chalk,.0015,[a*.106,-.9-l*.137,-.24],[a*.106,-.9+l*.137,-.24])
     }
   }
   const hip=leg.mesh(),joint=arm.mesh();
   hip.position.set(k*.087,.867,0);joint.position.set(k*.186,1.296,0);
   legs.push(hip);arms.push(joint);root.add(hip,joint)
 }
 const head=portrait({n:near?1:4,skin,bun:near,top:jersey,male:!near,coach:true});
 head.position.set(0,1.447,-.012);head.scale.set(1.028,1.07,1.023);root.add(body.mesh(),head);
 root.traverse(p=>{if(p.isMesh){p.castShadow=false;p.receiveShadow=false}});
 function pose(t,side,move,swing,focus,weight){
   const cycle=side*8;
   const lean=Math.sin(t*2.3)*.013;
   head.rotation.set(lean-.18*focus,-.13*side+.044*Math.sin(1.41*t),.01);
   const blink=(t+(near?1.7:0))%3.6;
   head.morphTargetInfluences[1]=blink<.162?Math.sin(blink/.162*Math.PI):0;
   for(const [i,k] of [[0,-1],[1,1]]){
     const step=k*.195+.165*move*Math.sin(cycle);
     legs[i].rotation.set(.033*k-.02*move,0,step);
     legs[i].position.y=.871*Math.cos(step)+.071*move*Math.max(0,k*Math.cos(cycle));
     arms[i].rotation.set(k===1?.135+weight*.875+.88*swing: .25+.414*weight+.21*swing,0,k*(.17+.21*weight-.27*swing)+lean);
   }
 }
 pose(0,0,0,0,0,0);
 return {root,pose}
}
export function sidePair({hall,player,actors,scene,ui}){
 const x=-8.12,at=(side,z)=>hall.point(x+side,z);
 const duo=[1,-1].map((sign,i)=>{
   const {root,pose}=partner(!i);
   const actor={root,id:'hall-partner-'+i,label:'练球的街坊',still:true,external:true,rest:0,...at(sign*.77,sign*4.2)};
   root.name='9 号场 · 球友 '+(i+1);root.visible=false;
   root.rotation.y=hall.heading+i*Math.PI;scene.add(root);actors.push(actor);
   return {actor,pose,sign}
 });
 const feather=studio();feather.oval(0xffffee,0,0,0,.026,.024,.024);feather.cyl(chalk,0,.036,0,.042,.065,.016);
 const fly=feather.mesh();fly.visible=false;fly.castShadow=false;hall.root.add(fly);
 let clock=0,weight=0;
 const location=(i,t)=> (i?-1:1)*(.77+Math.sin(t*1.974+i*.51)*.67);
 return function tick(dt,t,mode){
   const pos=hall.frame(player),visible=pos.z<17&&pos.z> -15&&Math.abs(pos.x)<19&&mode!=='end';
   const play=visible&&pos.x> -4.8&&!ui.guiding&&!mode;
   if(!visible){for(const o of duo)o.actor.root.visible=false;fly.visible=false;return}
   weight+=((play?1:0)-weight)*(1-Math.exp(-7*dt));
   if(play)clock+=dt/1.66;
   const n=Math.floor(clock),u=clock-n,i=n%2,s=i?-1:1;
   const start=location(i,n)+s*.256,end=location(1-i,n+1)-s*.256;
   fly.visible=play&&weight>.92;
   fly.position.set(x+start+(end-start)*u,1.80+5.98*u*(1-u),s*3.42*(1-2*u));
   fly.rotation.x=s*(.72+1.74*u);
   for(const [index,{actor:a,pose,sign}] of duo.entries()){
     const side=location(index,clock),next=at(side,sign*4.2);
     if(play){a.x=next.x;a.z=next.z}
     const hold=hall.frame(a).x-x;
     a.root.visible=true;a.root.position.set(a.x,a.y+.008,a.z);
     const k=index===i?u:1-u;
     pose(t,hold,play?.74*Math.abs(Math.cos(clock*1.974+index*.51)):0,weight*Math.max(0,1-k*3.57)**2,weight*Math.sin(u*Math.PI),weight)
   }
 }
}
