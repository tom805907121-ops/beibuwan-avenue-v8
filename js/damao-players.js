import * as T from 'three';
import {studio} from './hero.js';
import {createDamao,createCorgi} from './damao-art.js';
import {clamp} from './simulation.js';
// Adapter contract: models face -Z, local feet at zero. The planner is the
// only owner of scene position and yaw; the model only animates local bones.
const soft=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
function stool(){
 const a=studio(),ash=0x695134,gold=0xdfb574,sea=0x387c7d,web=0xe8d9ae;
 for(const k of [-1,1]){
    const x=.217*k;
    for(const f of [-1,1]){
      a.rod(ash,[x+.011*f,.023,.207*f],[x+.011*f,.401,-.186*f],.019);
      a.rod(0x283134,[x+.011*f,.009,.208*f],[x+.011*f,.056,.158*f],.022);
    }
    a.rod(gold,[x-.037,.22,0],[x+.037,.22,0],.023);
    a.rod(ash,[-.239,.396,k*.191],[.239,.396,k*.191],.024);
 }
 for(let i=-5;i<=5;i++)a.box(i%3?sea:web,.035*i,.415,0,.035,.029,.407);
 const shape=a.mesh();shape.castShadow=false;shape.name='老周 · 帆布折叠凳';return shape
}
const bySlot={cafe:'coffee',beach:'beach',fish:'fish',pub:'bar'};
export function friends(scene){
 const man=createDamao(T),dog=createCorgi(T),seat=stool();
 const rig=new T.Group(),paws=new T.Group();rig.add(man.root);paws.add(dog.root);
 rig.name='西湾街坊 · 老周';paws.name='老周的短腿柯基';
 rig.visible=paws.visible=seat.visible=false;
 rig.add(seat);scene.add(rig,paws);
 let distance=0,pawPace=0;
 function pose(dt,f){
    const {time,slot,pace,seated,talk,focus,wave}=f,venue=bySlot[slot],sit=soft(seated);
    const drinking=(venue==='coffee'||venue==='bar'),sip=(time+1.2)%10.1;
    const drink=drinking?focus*soft((sip-1.9)/1.01)*soft((4.37-sip)/1.025):0;
    const fish=venue==='fish'?focus:0;
    const pet=wave*soft(Math.sin(time*.91)*4-2.93)*focus;
    const mood={time,venue,drink,fish,pet,talk,speed:pace,walk:soft(pace/1.17),seated:sit};
    man.update(dt,mood);
    pawPace+=(Math.min(2.1,(f.pup.distance-distance)/Math.max(dt,.001))-pawPace)*(1-Math.exp(-15*dt));
    distance=f.pup.distance;
    dog.update(dt,{...mood,speed:pawPace,walk:soft(pawPace/1.32),seated:soft(1-pawPace*4)*focus});
    seat.visible=sit>.01&&rig.visible;
    if(seat.visible){
      seat.position.set(0,0,.02);
      seat.scale.set(1,soft(sit*3.1),.36+.64*soft(sit*2.3));
    }
 }
 return {man:rig,pup:paws,seat,pose}
}

