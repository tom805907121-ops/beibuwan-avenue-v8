// 灯下潮汐 / original 80 BPM lounge trio. Seven-note piano voicings with circular tails.
// Render a single local stereo buffer at first entry; one shared audio clock, no media requests.
export function lateSet(ctx,output){
 const mix=ctx.createGain();mix.gain.value=0;mix.connect(output);
 let source=null,prior=-1;
 function make(){
  const sr=24000,beat=.75,beats=32,frames=sr*beat*beats;
  const b=ctx.createBuffer(2,frames,sr),L=b.getChannelData(0),R=b.getChannelData(1);
  let seed=9801;const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296-.5);
  const hz=k=>440*2**((k-69)/12);
  function part(t,len,vol,pan,wave){
   const start=Math.round(t*beat*sr),n=Math.round(len*sr),l=vol*(.72-pan*.38),r=vol*(.72+pan*.38);
   for(let i=0;i<n;i++){const dt=i/sr,x=wave(dt,i/n)*Math.min(1,dt*215,(n-i)/256),k=(start+i)%frames;L[k]+=l*x;R[k]+=r*x}
  }
  function key(t,k,vol,pan=.1,d=2.1){
   const w=hz(k)*Math.PI*2;
   part(t,d,vol,pan,(s,q)=>Math.exp(-3.17*q)*(Math.sin(w*s+.49*Math.exp(-9*s)*Math.sin(w*s*2))+.21*Math.exp(-4*q)*Math.sin(2.007*w*s)+.08*Math.sin(.998*w*s)));
  }
  const pads=[[53,57,60,64],[50,55,59,62],[52,55,59,62],[49,55,58,64],[50,53,57,60],[48,53,58,62],[47,52,55,60],[47,52,56,62]];
  const bass=[29,31,28,33,26,34,36,28],lead=[76,72,69,67,71,74,72,69,67,71,74,76,77,76,72,71];
  pads.forEach((ch,i)=>{
   const t=4*i;
   ch.forEach((k,j)=>{key(t+.018*j,k,.045,-.37,.05+2.22);key(t+2.65+.014*j,k,.032,-.21,1.04)});
   for(const [at,k] of [[0,bass[i]],[1.64,bass[i]+12],[2.24,bass[i]+7],[3.64,bass[(i+1)%8]-1]]){
    const w=hz(k)*2*Math.PI;part(t+at,at>3?.23:.738,.165,0,(s,q)=>Math.exp(-2.44*q)*(Math.sin(w*s)+.27*Math.sin(2*w*s)));
   }
   key(t+(i%2?.68:1.18),lead[i*2],.076,.61,1.6);key(t+2.55,lead[i*2+1],.073,.42,1.85);
   if(i%2)key(t+3.31,lead[i*2+1]+2,.037,.55,1.03);
   for(let j=0;j<8;j++){
    const d=t+.5*j+(j%2?.071:0);let prev=0;
    part(d,.137,.021*(j%2?.65:1),.21,(s,q)=>{let a=rand(),b=a-prev;prev=a;return Math.exp(-6*q)*b});
    if(j===0||j===5)part(d,.33,.133,.1,(s,q)=>Math.sin((48*s+.7*(1-Math.exp(-33*s)))*6.283)*Math.exp(-5.2*q));
    if(j===2||j===6)part(d,.225,.041,-.34,(s,q)=>(Math.sin(1150*s)*.37+rand())*Math.exp(-5.8*q));
   }
  });
  for(let i=0;i<frames;i++){const k=(i+frames-10833)%frames,j=(i+frames-5241)%frames;L[i]=Math.tanh((L[i]+.092*R[k]+.066*L[j])*1.52);R[i]=Math.tanh((R[i]+.094*L[k]+.065*R[j])*1.52)}
  source=ctx.createBufferSource();source.buffer=b;source.loop=true;source.connect(mix);source.start();
 }
 return amount=>{if(amount>0&&!source)make();if(prior!==amount){mix.gain.setTargetAtTime(amount,ctx.currentTime,.145);prior=amount}};
}
