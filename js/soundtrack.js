// West Bay • After Sundown — original 96 BPM, 24-bar stereo loop.
// Shared output owns pause, master, and dialogue ducking.
import {lateSet} from './closing-time.js';
export function createSoundtrack(ctx,output){
 const lounge=lateSet(ctx,output);let interior=false;
 const bus=(gain)=>{const g=ctx.createGain(); g.gain.value=gain;g.connect(output);return g};
 const radio=bus(0),fx=bus(1);
 let enabled=true,lastGain=-1,level=.22,step=0,left=1,sfx=true,musicGain=1,fxGain=1,priorFoot=-1;
 const ramp=(g,v,t)=>g.gain.setTargetAtTime(v,ctx.currentTime,t);
 function refresh(){
   const target=enabled&&!interior?level*musicGain:0;lounge(enabled&&interior?.51*musicGain:0);
   if(lastGain!==target){ramp(radio,target,.19); lastGain=target}
 }
 fetch('./audio/bay-radio.mp3').then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(buffer=>{
   const loop=ctx.createBufferSource();loop.buffer=buffer;loop.loop=true;
   loop.connect(radio); loop.start();refresh();
 }).catch(err=>console.warn('West Bay radio unavailable:',err));
 // Reuse one sample bank, but choose a different start, pitch and envelope per contact.
 const noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
 const samples=noise.getChannelData(0);
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
 // Gentle, procedurally filtered stereo surf swells build as you approach
 // the water. A quiet motor hum and tyre hiss follow speed, not frame rate.
 const coast=ctx.createGain(),rolling=ctx.createGain(),motor=ctx.createGain();
 coast.gain.value=rolling.gain.value=motor.gain.value=0;
 for(const bus of [coast,rolling,motor])bus.connect(fx);
 function bed(out,frequency,rate,pan){
   const source=ctx.createBufferSource(),low=ctx.createBiquadFilter(),high=ctx.createBiquadFilter();
   source.buffer=noise;source.loop=true;source.playbackRate.value=rate;
   low.type='lowpass';low.frequency.value=frequency;low.Q.value=.45;
   high.type='highpass';high.frequency.value=130;high.Q.value=.5;
   source.connect(low).connect(high);
   if(ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=pan;high.connect(p).connect(out)}else high.connect(out);
   source.start(0,Math.random()*.8);
   return low;
 }
 const wash=bed(coast,850,.581,-.56);bed(coast,1140,.731,.54);
 const tires=bed(rolling,540,.93,0);
 const voices=[1,1.996,3.019].map((ratio,i)=>{
   const tone=ctx.createOscillator(),g=ctx.createGain();
   tone.frequency.value=62*ratio;g.gain.value=[1,.47,.24][i];
   tone.connect(g).connect(motor);tone.start();return {tone,ratio}
 });
 const lanes=[-1,1].map(dir=>{const g=ctx.createGain();g.gain.value=0;g.connect(fx);return {g,filter:bed(g,812,.77+dir*.19,dir*.81)}});
 let due=0,swash=-1,bubbles=0;
 const tide=ctx.createGain();tide.gain.value=0;tide.connect(fx);
 bed(tide,295,.264,-.26);bed(tide,370,.34,.34);
 function ambience(mode,v,distance,traffic,listener,yaw,zone){
   if(ctx.currentTime<due)return;
   due=ctx.currentTime+.05;
   const t=ctx.currentTime,wave=.51+.26*Math.sin(1.33*t)+.19*Math.sin(.95*t+.78)+.04*Math.cos(3.3*t);
   const proximity=Math.min(1,Math.max(0,(61-distance)/54));
   const loud=[0,0],high=[0,0];
   if(traffic&&listener&&mode!=='vista')for(const car of traffic){
     const dx=car.x-listener.x,dz=car.z-listener.z,d=Math.hypot(dx,dz);
     if(!(d<29&&car.motion>1))continue;
     const pan=(dx*Math.cos(yaw)-dz*Math.sin(yaw))/(d+1.4);
     const scooter=car.kind==='bike',amount=(1-d/29)**2*Math.min(1,car.motion/10)*(scooter?.63:1);
     for(let i=0;i<2;i++){const vol=amount*(1+(i?pan:-pan))*.5;loud[i]+=vol;high[i]+=vol*(scooter?2:1)}
   }
   const wall=mode==='car'?.39:zone==='shop'||zone==='seafood'||zone==='club'?.165:1;
   for(let i=0;i<2;i++){
     ramp(lanes[i].g,wall*.126*Math.min(loud[i],1.21),.067);
     lanes[i].filter.frequency.setTargetAtTime(510+1120*wall*Math.min(1.7,high[i]),t,.081)
   }
   const bike=mode==='bike',drive=bike||mode==='car',speed=drive?Math.min(1,v/14):0;
   ramp(coast,(mode==='dive'?.007:.015+.064*wave)*proximity,.275);
   ramp(tide,mode==='dive'?.109+.071*wave:0,.29);
   wash.frequency.setTargetAtTime(540+1200*wave,t,.3);
   ramp(rolling,.065*speed,.13);tires.frequency.setTargetAtTime(505+1244*speed,t,.1);
   const rev=bike?170+205*speed:49+Math.min(1,v/9)*67+Math.sin(t*16)*.4;
   ramp(motor,drive?(bike?.007*speed:.011+.019*speed):0,.135);
   for(const {tone,ratio} of voices)tone.frequency.setTargetAtTime(rev*ratio,t,.08);
 }
 function hit(delay,duration,freq,end,amp,kind='sine',pan=0){
   const start=ctx.currentTime+delay, env=ctx.createGain();
   const noisy=kind==='noise',source=noisy?ctx.createBufferSource():ctx.createOscillator();
   const filter=noisy?ctx.createBiquadFilter():source;
   if(noisy){source.buffer=noise;filter.type='lowpass';filter.Q.value=.68;source.connect(filter)}
   else source.type=kind;
   const hz=filter.frequency;
   hz.setValueAtTime(freq,start);hz.exponentialRampToValueAtTime(end,start+duration*.81);
   filter.connect(env);env.gain.setValueAtTime(0,start);
   env.gain.linearRampToValueAtTime(amp,start+Math.min(.009,duration*.09));
   env.gain.exponentialRampToValueAtTime(.0001,start+duration);
   if(pan&&ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=pan;env.connect(p);p.connect(fx)}
   else env.connect(fx);
   if(noisy)source.start(start,Math.random()*.45);else source.start(start);
   source.stop(start+duration+.005);
 }
 function foot(ground,run){
   const soft=ground==='sand'||ground==='grass',h=ground==='floor'||ground==='steps';
   const a=(.86+Math.random()*.21)*(1+.33*run),p=(left*=-1)*.145;
   hit(0,.139,(soft?102:136)+left*5,65,(soft?.044:.085)*a,'sine',p);
   hit(.003,soft?.235:.115,soft?2900:h?4300:2300,460,(soft?.18:.15)*a,'noise',p);
   hit(soft?.063:.046,soft?.21:.104,soft?4400:1750,680,(soft?.107:.072)*a,'noise',p);
   if(h)hit(.016,.067,730,420,.028*a,'triangle',p);
 }
 function play(name){
   if(!sfx)return;
   const air=(t,d=.18)=>hit(t,d,3200,550,.165,'noise');
   const latch=t=>{air(t,.073);hit(t,.078,780,390,.071,'triangle');hit(t+.042,.084,445,282,.049)};
   const slam=t=>{hit(t,.255,148,49,.23);hit(t,.131,1670,160,.41,'noise');latch(t+.031)};
   switch(name){
    case 'car-in':case 'car-out':
      latch(0);hit(.072,.22,306,188,.04,'triangle');air(.154,.34);slam(name==='car-in'?.47:.38);break;
    case 'scooter-in':case 'scooter-out':{
      const stand=name==='scooter-in'?.02:.28;
      hit(stand,.15,1960,1370,.039);latch(stand);hit(stand+.05,.175,610,440,.045);
      const seat=stand>.1?0:.2; air(seat,.26);hit(seat,.208,159,74,.136);break;
    }
    case 'shutter':hit(0,.035,2600,550,.12,'noise');hit(.063,.038,1550,345,.09,'noise');break;
    case 'bird':hit(0,.053,1990,470,.22,'noise',-.17);hit(.016,.112,870,745,.068,'sine',-.18);break;
    case 'hit':hit(0,.058,2470,601,.32,'noise',.2);hit(.008,.136,690,515,.091,'sine',.14);hit(.025,.074,2190,1370,.07,'triangle');break;
    case 'net':hit(0,.074,375,263,.04);hit(.08,.178,150,124,.03);break;
    case 'air':air(.012,.12);break;
    case 'point':for(let i=0;i<4;i++)hit(i*.094,.46,[659,740,988,1318][i],[660,740,988,1318][i],.05);break;
    case 'shallows':hit(0,.23,1420,420,.16,'noise');hit(.05,.27,2230,870,.09,'noise');break;
    case 'plunge':hit(0,.55,2400,239,.26,'noise');hit(.044,.38,170,55,.062);break;
    case 'splash':hit(0,.48,3200,360,.28,'noise');hit(.072,.42,630,2400,.067,'noise');hit(.013,.24,175,55,.046);break;
    case 'bubble':{
      for(let i=0;i<4;i++){
        const hz=319+Math.random()*470;
        hit(i*.054,.078,hz,1.48*hz,.018,'sine',Math.random()*.65-.325);
      }
      break;
    }
    case 'brush':hit(0,.17,1870,285,.052,'noise');hit(.028,.12,156,92,.027);break;
    case 'arc':hit(0,.174,1100,4900,.173,'noise',-.086);air(.071,.183);break;
    case 'tap':hit(0,.18,177,71,.192);hit(.005,.096,1850,440,.41,'noise');hit(.039,.138,135,55,.064);break;
    case 'latch':latch(0);air(.03,.37);break;
    case 'shut':slam(0);break;
    case 'swap':air(0,.32);hit(.075,.23,182,72,.116);air(.18,.29);break;
    case 'push-off':hit(0,.102,122,66,.066);hit(.028,.245,1190,2480,.091,'noise');break;
    case 'land-soft':foot('sand',.55);hit(.03,.28,1830,420,.127,'noise');break;
    case 'land':foot('walk',.64);hit(.032,.175,129,53,.101);break;
    case 'door':latch(0);hit(.095,.35,880,882,.043);hit(.184,.36,660,659,.036);break;
    case 'pour':
      hit(0,.1,1220,780,.044,'noise');hit(.056,.61,700,3100,.038,'noise',.19);hit(.14,.64,1780,810,.028,'noise',.16);
      for(let j=0;j<12;j++)hit(.082+j*.056,.051,620+j*36,1360+j*68,.009,'sine',.12);
      break;
    case 'cup-rest':hit(0,.14,1388,1280,.019,'sine',.21);hit(.009,.081,2430,2280,.01,'triangle',.2);hit(.021,.081,361,238,.012,'noise',.2);break;
    case 'coffee':hit(0,.285,1630,750,.032,'noise',.12);hit(.145,.20,470,250,.018,'noise');hit(.23,.19,325,191,.009);break;
    case 'cash':hit(0,.155,990,990,.055);hit(.088,.32,1320,1320,.05);break;
    case 'bump':hit(0,.244,132,40,.205);air(.009,.21);break;
   }
 }
 return {
   play,
   setMusic(v){enabled=!!v;refresh()},
   setSFX(v){sfx=!!v;ramp(fx,sfx?fxGain:0,.015)},
   setSFXVolume(v){fxGain=v;ramp(fx,sfx?v:0,.036)},
   setMusicVolume(v){musicGain=v;refresh()},
   tick(dt,{mode,terrain,moving,speed=0,zone,shore=999,phase,traffic,listener,yaw=0,stroke=0}){
     interior=zone==='pub';level=mode==='coffee'?.047:mode==='dive'?.11:mode==='swim'?.19:mode==='car'?.48:mode==='bike'?.385:zone==='club'?.115:zone==='shop'||zone==='seafood'?.14:.23;
     refresh();
     const v=Math.abs(speed);
     ambience(mode,v,shore,traffic,listener,yaw,zone);
     if(sfx&&mode==='dive'&&ctx.currentTime>bubbles){bubbles=ctx.currentTime+1.35+Math.random()*1.15;play('bubble')}
     const key=mode==='wade'?Math.floor(phase*2):mode==='swim'?Math.floor(stroke+.37):-1;
     if(sfx&&key>=0&&key!==swash&&moving)play('shallows');
     swash=key;
     if(!sfx||mode!=='foot'||!(moving??v>.1)){step=0;priorFoot=-1;return}
     const run=Math.min(1,Math.max(0,(v-1.6)/3.8));
     if(Number.isFinite(phase)){
       const current=Math.floor(2*phase);
       if(priorFoot!==current)foot(terrain,run);
       priorFoot=current;return;
     }
     step-=Math.min(.1,dt);
     if(step<=0){foot(terrain,run);step+=.462-.168*run}
   }
 };
}
