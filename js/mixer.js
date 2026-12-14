import {createSoundtrack} from './soundtrack.js';
import {voiceURL} from './voices.js';

export function mixer(ui) {
 let ctx,master,bed,voices,track,source,serial=0,speaking=false;
 const enabled={mute:false,music:true,voice:true,sfx:true};
 try{for(const id in enabled){
  const v=localStorage.getItem('xiwan8previewA.on.'+id);
  if(v!==null)enabled[id]=v==='true';
 }}catch{}
 const cache=new Map(),curves=new WeakMap();
 // Follow speech energy rather than cycling lips through breaths. A 25-ms
 // envelope reuses the decoded local buffer, not a microphone or network.
 function envelope(buffer){
   if(curves.has(buffer))return curves.get(buffer);
   const data=buffer.getChannelData(0),size=Math.round(buffer.sampleRate/40);
   const curve=new Float32Array(Math.ceil(data.length/size)+2);
   for(let j=0;j<data.length;j+=size){
     let power=0;
     for(let k=j;k<Math.min(j+size,data.length);k+=2)power+=data[k]*data[k];
     const rms=Math.sqrt(power*2/size);
     curve[1+j/size]=Math.min(.91,Math.sqrt(Math.max(0,rms-.0038)*4.45));
   }
   curves.set(buffer,curve);return curve;
 }
 ui.voiceLevel=speaker=>{
   if(!source||!ctx||speaker!==source.speaker)return null;
   const f=(ctx.currentTime-source.at)*40+.5;
   if(f<0)return 0;
   const i=Math.floor(f),mix=f-i,s=source.curve;
   const smooth=j=>.23*(s[j-1]||0)+.54*(s[j]||0)+.23*(s[j+1]||0);
   return (1-mix)*smooth(i)+mix*smooth(i+1)
 };
 let localVoice=null;
 function speech(id,text){
  const synth=window.speechSynthesis;
  if(!synth||!text||!/^(alice|cross|damao)-[a-z]+$/.test(id))return;
  const native=synth.getVoices().find(v=>v.localService&&/^zh[-_](CN|Hans)/i.test(v.lang));
  if(!native)return;
  const u=new SpeechSynthesisUtterance(text);u.voice=native;u.lang=native.lang;
  u.volume=volume('voice');u.rate=1;u.pitch=id.startsWith('alice-')?1.09:id==='cross-bird'||id==='cross-oops'?.87:1;
  const done=()=>{if(localVoice===u){localVoice=null;speaking=false;level(bed,1,.15)}};
  u.onend=u.onerror=done;localVoice=u;speaking=true;level(bed,.19);synth.speak(u);
 }
 function level(node,value,time=.04){
   if(node)node.gain.setTargetAtTime(value,ctx.currentTime,time);
 }
 function start(){
  if(!window.AudioContext)return;
  if(!ctx){
   ctx=new AudioContext();
   master=ctx.createGain();master.gain.value=enabled.mute?0:1;bed=ctx.createGain();voices=ctx.createGain();// Treat the whole cast consistently, including older takes. Leave
   // music and effects on their own bus; never change a saved user slider.
   const clean=ctx.createBiquadFilter(),presence=ctx.createBiquadFilter(),air=ctx.createBiquadFilter();
   clean.type='highpass';clean.frequency.value=68;clean.Q.value=.69;
   presence.type='peaking';presence.frequency.value=3150;presence.Q.value=.85;presence.gain.value=-1.7;
   air.type='highshelf';air.frequency.value=5700;air.gain.value=-1.05;
   voices.connect(clean).connect(presence).connect(air).connect(master);
   const limit=ctx.createDynamicsCompressor();
   limit.threshold.value=-6;limit.knee.value=6;limit.ratio.value=8;
   bed.connect(master);master.connect(limit).connect(ctx.destination);
   track=createSoundtrack(ctx,bed);
   applyGains();track.setMusic(enabled.music);track.setSFX?.(enabled.sfx);
  }
  ctx.resume().catch(()=>{});
 }
 function stop(){
  serial++;speaking=false;
  if(localVoice){localVoice=null;window.speechSynthesis?.cancel()}
  if(source){
    const now=ctx.currentTime,env=source.gain.gain;
    if(env.cancelAndHoldAtTime)env.cancelAndHoldAtTime(now);else env.cancelScheduledValues(now);
    env.setTargetAtTime(0,now,.013);source.node.stop(now+.065);source=null
  }
  level(bed,1,.19);
 }
 function play(name){if(track&&enabled.sfx)track.play(name)}
 async function speak(id,text,speaker){
   stop();
   if(!ctx||!enabled.voice||enabled.mute||volume('voice')===0)return;
   const url=voiceURL(id,text,speaker);
   if(!url){speech(id,text);return}
   const token=serial;
   try{
    if(!cache.has(url))cache.set(url,fetch(url).then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)));
    const buffer=await cache.get(url);
    if(token!==serial)return;
    if(cache.size>24)cache.delete(cache.keys().next().value);
    const node=ctx.createBufferSource(),gain=ctx.createGain();
    node.buffer=buffer;node.connect(gain).connect(voices);
    // Tiny attack/release curves avoid clicks at a new line or a dialogue skip.
    const at=ctx.currentTime+.045,end=at+buffer.duration,env=gain.gain;
    env.setValueAtTime(0,at);env.linearRampToValueAtTime(1,at+.009);
    env.setValueAtTime(1,end-.032);env.linearRampToValueAtTime(0,end);
    source={node,gain,speaker,at,curve:envelope(buffer)};speaking=true;level(bed,.18,.032);
    node.onended=()=>{if(token===serial){source=null;speaking=false;level(bed,1,.18)}};
    node.start(at);
   }catch(e){cache.delete(url);console.warn('语音暂不可用',id)}
 }
 const names={mute:'总声',voice:'对白',music:'电台',sfx:'音效'};
 function toggle(id){
  enabled[id]=!enabled[id];try{localStorage.setItem('xiwan8previewA.on.'+id,String(enabled[id]))}catch{}
  if(id==='mute')level(master,enabled.mute?0:1);
  if(id==='music')track?.setMusic(enabled.music);
  if(id==='sfx')track?.setSFX?.(enabled.sfx);
  if(!enabled.voice||enabled.mute)stop();
  button(id);
 }
 function button(id){
  const btn=document.getElementById(id),on=id==='mute'?!enabled.mute:enabled[id];
  btn.textContent=names[id]+(on?' 开':' 关');btn.setAttribute('aria-pressed',on);
 }
 const volume=id=>Number(document.getElementById(id+'Gain').value)/100;
 function applyGains(){
  track?.setMusicVolume?.(volume('music'));track?.setSFXVolume?.(volume('sfx'));level(voices,volume('voice'));
 }
 for(const id of ['music','voice','sfx']){
   const key='xiwan8previewA.mix.'+id,slider=document.getElementById(id+'Gain');
   try{if(localStorage.getItem(key)!==null)slider.value=localStorage.getItem(key)}catch{}
   slider.oninput=()=>{applyGains();if(id==='voice'&&volume(id)===0)stop();try{localStorage.setItem(key,slider.value)}catch{}};
 }
 for(const id in enabled)button(id);
 Object.defineProperty(ui,'audio',{get:()=>ctx?{ctx,output:bed,radioGain:volume('music'),muted:enabled.mute||!enabled.music||speaking}:null});
 Object.defineProperty(ui,'speaking',{get:()=>speaking});
 ui.voice=speak;ui.stopVoice=stop;ui.cue=play;
 document.addEventListener('visibilitychange',()=>document.hidden?ctx?.suspend():ctx?.resume());
 return {start,play,toggle,tick(dt,data){track?.tick(dt,{...data,dialogue:speaking||data.dialogue})}};
}
