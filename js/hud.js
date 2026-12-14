import {range,clamp} from './simulation.js';
const el=id=>document.getElementById(id);
const text=(id,v)=>{const n=el(id);if(n.textContent!==v)n.textContent=v};
export function uiKit(){
 let speech,banner;
 return {
  subtitle(message,duration=3){if(!message)return;text('speech',message);clearTimeout(speech);speech=setTimeout(()=>text('speech',''),duration*1000)},
  banner(title,detail=''){const n=el('banner');n.firstElementChild.textContent=title;n.lastElementChild.textContent=detail;n.classList.add('show');clearTimeout(banner);banner=setTimeout(()=>n.classList.remove('show'),1850)},
  save:()=>{}
 };
}
export function makeHud({world,player,street,rides,ui,sim,swim,club,cross,jump}){
 const ctx=el('radar').getContext('2d');
 const wp=world.walk.waypoints;
 const names={pub:'探寻精酿酒馆',seven:'七天便利店',club:'云飞羽毛球馆',sea:'西湾 · 浅海',footbridge:'北部湾人行天桥',street:'北部湾大道',beach:'西湾沙滩',promenade:'滨海步道',park:'伏波文化园',shop:'表妹便利店',seafood:'湾口海鲜粉'};
 const spots=Object.entries({pubOutside:'探寻精酿酒馆',seven:'七天便利店',shop:'表妹便利店',seafood:'海鲜粉店',ramp:'海堤坡道',beach:'西湾沙滩',park:'伏波文化园',promenade:'滨海步道'}).filter(([k])=>wp[k]).map(([k,label])=>({x:wp[k][0],z:wp[k][1],label}));
 if(world.walk.bridge)for(const n of [-1,1])spots.push({...world.walk.bridge.pos(n*21.168,-13.7),label:n<0?'天桥 · 城侧楼梯':'天桥 · 海侧楼梯'});
 const sea={x:world.walk.shoreX(-325)-17,z:-325,label:'西湾 · 潜游区'};
 spots.splice(4,0,sea);
 const lounge=world.walk.loungers?.reduce((a,b)=>Math.abs(a.z+325)<Math.abs(b.z+325)?a:b);
 if(lounge)spots.splice(5,0,{x:lounge.x-1.59,z:lounge.z,label:'西湾 · 躺椅咖啡'});
 const end=world.goalSample.pos;
 spots.push({x:end.x,z:end.z,label:'西湾广场'});
 let tracked=null,zone='',last=0;
 const goal=()=>tracked?.id==='cross'?cross.original||street.target:tracked||(club.inHall?club.target:street.target);
 const distance=q=>Math.round(range(q,player))+' m';
 function map(){
  const d=el('dest');d.replaceChildren();
  for(const point of [...(ui.damao?[ui.damao.pin]:[]),...spots.slice(0,5),club.target,...cross.stops,...spots.slice(5),...rides.filter(v=>!v.dynamic),...world.walk.crossings.map(c=>({...c,label:c.label+' · 过街'})),null]){
    const b=document.createElement('button');const dist=document.createElement('span');
    b.textContent=point?point.label:'跟随故事';dist.textContent=point?distance(point):'★';b.append(dist);
    b.onclick=()=>{tracked=point;el('atlas').hidden=true;ui.subtitle(point?'已标记 · '+point.label:'已恢复故事导航')};d.append(b);
  }
  text('guide','你是阿桂。按 N 或点时段，上午在小满咖啡、午后在沙滩、日落到浅滩、晚上去探寻找老周和短腿柯基。靠近后按 Y 或点「聊老周」，不必购买饮品。B 打开跑单簿，找表妹便利店陈姨，交餐后才收钱。七天旁探寻精酿酒馆，进店 E 选饮品，G 到窗边，X 出门。阳光海岸附近按 H 步行进云飞球馆，靠近 Alice 按 E。球局中空格回球，左右调动按 A / D。七天便利店在小区门右边，E 进店选冷饮，靠窗按 G 坐下或起身，坐下后 E 喝饮料。按 X 出门。在表妹便利店门前转身看向大道，范大爷迎车走时按 T 或点「提醒靠边」，不用走进车道。往七天便利店走，听锦姨和宋叔拌嘴。沿街还有热茶、跳舞、等车等小故事，地图上可查看支线。原来的看灯、缓坡和靠边三处也在。站在人行道上按 T 或点提示按钮即可。拖动环顾，C 切换跟拍、高位、第一视角；步行时按空格跳跃，靠近低栏正向按空格翻越。海堤与干沙滩可双向翻越，手机点右侧跳跃键。按 J 挥拳，打扰行人会降低声望。靠近街坊按 E 对话；到车旁按 F 换乘。上车后 A / D 转向；刹停后按 F 下车。进店可直接穿门，也可在门前按 E。X 出门。空车按 F。有人驾驶的车、电驴停稳后，靠近按 G 换乘（声望 −2）。雷达白色横纹是可过街的开口，绿带及高护栏不通。西湾沙滩的条纹躺椅旁按 G 躺下喝咖啡，拖动看海，E 再喝一口，G 或 Esc 起身。到西湾沙滩往海里走会自动游泳。水深足够后按 E 潜入或浮回水面，按住 Z 下潜、空格上浮，松开悬停。浮标圈内可自由探索，沿雷达返回沙滩。');
  el('atlas').hidden=false;
 }
 function radar(yaw,encounter){
  const ctx2=ctx,w=190,scale=player.mode==='foot'?3.05:1.58;
  ctx.resetTransform();ctx.fillStyle='#182630';ctx.fillRect(0,0,380,380);
  const c=Math.cos(yaw),s=Math.sin(yaw);
  ctx.translate(w,w);ctx.rotate(yaw);ctx.scale(scale,scale);ctx.translate(-player.x,-player.z);
  function line(pts,color,width,fill=false){
   if(!pts?.length)return;
   ctx.beginPath();ctx.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)ctx.lineTo(...pts[i]);
   if(fill){ctx.closePath();ctx.fillStyle=color;ctx.fill()}
   else{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin='round';ctx.stroke()}
  }
  const coast=world.walk.coast;
  if(coast?.length)line([...coast,[-3000,coast.at(-1)[1]],[-3000,coast[0][1]]],'#11677c',0,true);
  for(const b of world.osm.buildings){
   const [x,z]=b.pts[0]||[];
   if(Math.abs(x-player.x)<180&&Math.abs(z-player.z)<180)line(b.pts,'#41505c',0,true)
  }
  for(const road of world.osm.roads)line(road.pts,'#60747a',road.hw==='trunk'?10:5);
  line(world.missionRoute,'#788a92',36);
  line(world.missionRoute,'#37584d',3.2);
  for(const p of world.walk.crossings){
   if(range(p,player)>130)continue;
   ctx.save();ctx.translate(p.x,p.z);ctx.rotate(-p.h);
   ctx.fillStyle='#73878e';ctx.fillRect(-4,-p.half,8,p.half*2);
   ctx.fillStyle='#e8eee6';for(let i=-15;i<16;i+=2)ctx.fillRect(i,-3.1,.97,6.2);
   ctx.restore();
  }
  if(coast?.length)line(coast,'#dbca92',2.8);
  if(player.z>-515&&player.z< -99){
    const edge=z=>[world.walk.shoreX(z)-105,z],bounds=Array.from({length:56},(_,j)=>edge(-438+j*5));
    ctx.setLineDash([2,3]);line([[world.walk.shoreX(-438),-438],...bounds,[world.walk.shoreX(-163),-163]],'#ffb16c',1.25);
    ctx.setLineDash([]);
  }
  ctx.resetTransform();ctx.translate(w,w);
  const loc=(p,r=169)=>{
    const dx=p.x-player.x,dz=p.z-player.z,L=Math.hypot(dx,dz),k=Math.min(scale,r/Math.max(.01,L));
    return [(dx*c-dz*s)*k,(dx*s+dz*c)*k];
  };
  function pin(p,col,size,mark=''){
    if(range(p,player)*scale>174&&!mark)return;
    const [x,z]=loc(p);
    ctx.beginPath();ctx.arc(x,z,size,0,Math.PI*2);ctx.fillStyle=col;ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#082033';ctx.stroke();
    if(mark){ctx.font='bold 20px sans-serif';ctx.fillStyle='#082033';ctx.textAlign='center';ctx.fillText(mark,x,z+6)}
  }
  for(const p of street.actors)pin(p,'#ffa999',6);
  for(const v of rides)if(v.id!==player.vehicleId)pin(v,v.occupiedBy?'#ff8544':'#61eadb',8);
  for(const p of spots)pin(p,'#ffdb57',7);
  if(range(player,club.target)<55)pin(club.target,'#73ecd1',13,'羽');
  if(cross.target&&range(player,cross.target)<33)pin(cross.target,'#ffbe74',11,'!');
  let hint='';
  const returnSpot={x:world.walk.shoreX(player.z)+4,z:player.z};
  const g=encounter?.target||(swim.state.wet&&!tracked?returnSpot:goal());
  if(g){
   const [x,z]=loc(g,151);ctx.beginPath();ctx.setLineDash([5,7]);ctx.moveTo(0,0);ctx.lineTo(x,z);ctx.strokeStyle='#ffd74c';ctx.lineWidth=4;ctx.stroke();ctx.setLineDash([]);
   pin(g,'#ffdb57',15,'★');const f=Math.atan2(x,-z);
   hint=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(f/(Math.PI/4))+8)%8]+' '+(tracked?'已标记':swim.state.wet?'回沙滩':'目标')+' · '+distance(g);
   // An encounter is not a waypoint. The starting position is already 2 m
   // from the birders, facing the shop. Keep the pin until the event ends.
   if(encounter&&cross.tip)hint=cross.tip;
   else if(encounter){
    const d=range(g,player),facing=Math.cos(f)>.30;
    if(encounter.phase==='idle'&&d<8)hint='从店前转身看大道';
    if(encounter.phase==='enter')hint='留意走向车道的范大爷';
    if(encounter.phase==='rush'&&encounter.talk)hint='站在路边提醒他';
    if(encounter.phase==='back')hint='正往安全岛退';
    if(encounter.phase==='island')hint='确认辅道安全';
    if(encounter.phase==='across')hint='范大爷正往人行道走';
   }
   if(tracked&&tracked.id!=='cross'&&range(g,player)<3&&!encounter){ui.subtitle('到达 · '+g.label);tracked=null}
  }
  text('target',hint);
  ctx.rotate(-player.yaw+yaw);
  ctx.beginPath();ctx.moveTo(0,-16);ctx.lineTo(12,13);ctx.lineTo(0,8);ctx.lineTo(-12,13);ctx.closePath();ctx.fillStyle='white';ctx.fill();ctx.stroke();
  const b=el('bearing');b.style.left=(50+47*s)+'%';b.style.top=(50-47*c)+'%';
 }
 function draw(yaw,mode,near,door,now){
  if(now-last<.09)return;last=now;
  const sample=world.walk.sample(player.x,player.z,player.y);
  const water=swim.state,wet=water.wet&&mode==='play';
  const area=sample.zone;
  const label=names[area]||'防城港 · 西湾';
  if(area!==zone&&(zone==='pub'||zone==='shop'||zone==='seafood'||zone==='seven')&&el('banner').lastElementChild.textContent==='X 出门')el('banner').classList.remove('show');
  if(area!==zone&&zone&&area!=='street'&&!street.modal)ui.banner(label,area==='pub'||area==='shop'||area==='seafood'||area==='seven'?'X 出门':'广西 · 防城港');
  zone=area;
  text('area',mode==='vista'?'自由巡游':wet&&water.under?'西湾 · 水下':label);
  const visit=player.mode==='foot'&&!wet&&mode==='play'&&!ui.visiting&&!club.active&&!street.modal;
  const point=cross.target;
  if(tracked?.id==='cross')tracked=cross.original;
  if(tracked?.id?.startsWith?.('curb-')&&point?.id!==tracked.id&&range(player,tracked)<14)tracked=null;
  const stage=point&&cross.phase;
  const talk=visit&&!!cross.hint;
  const focus=visit&&point&&area==='street'&&!ui.guiding&&
   (tracked?.id==='cross'||((!tracked||tracked.id===point.id)&&!street.bag&&stage!=='idle'&&range(point,player)<16));
  const encounter=focus?{target:point,phase:stage,talk}:null;
  text('mission',mode==='vista'?'••• → 返回':talk&&!street.bag||focus?cross.title:club.inHall?club.label:tracked?tracked.label:street.objective||'和附近街坊聊聊');
  el('goClub').hidden=!visit||club.near||!club.local;
  text('goClub',ui.guiding?'停止引导 H':club.inHall?'回接待区 H':club.finished?'再去打球 H':'步行去云飞球馆 H');
  el('crossT').hidden=!talk;if(talk)text('crossT',cross.button+' T');
  // Keep all exits and controls usable; make the timed prompt the primary one.
  el('interact').classList.toggle('sun',!talk);
  if(club.near)near={label:'与 Alice 交谈'};
  text('wallet','阿桂　¥'+Number(street.cash||0).toLocaleString('zh-CN'));text('rep','街坊声望  '+(street.trust||0));
  text('speed',mode==='vista'?'西湾上空':player.mode==='foot'?(sample.terrain==='sand'?'沙滩漫步':'步行'):Math.round(Math.abs(player.speed)*3.6)+' km/h');
  const rail=mode==='play'&&!ui.busy&&jump.preview(yaw);
  const verb=rail?.climb?'攀回':'翻越';
  text('jump',rail?verb:'跳跃');
  el('jump').classList.toggle('ready',!!rail);
  el('jump').disabled=jump.active||ui.guiding;
  if(rail)text('speed',matchMedia('(pointer:coarse)').matches?'可'+verb:'空格 · '+verb);
  const r=wet?null:sim.nearRide();
  el('depthGauge').hidden=!wet;el('dive').hidden=!wet||water.limit<.69&&water.depth<.05;
  if(wet){
    const peak=water.depth>.05,up=water.auto||water.depth>.1&&water.goal>.04;
    const state=water.under?'潜游':water.swimming?'游泳':'涉水';
    text('mission',!water.swimming?'往深处走，自动游泳':water.limit<.69&&!peak?'再游几米，就能潜水':matchMedia('(pointer:coarse)').matches?'点按切换，长按调节深度':'E 切换潜浮 · Z 下潜 · 空格上浮');
    text('depthNum',water.depth.toFixed(1)+' m');
    text('depthMode',state+' · 水深 '+water.depthFull.toFixed(1)+' m');
    el('depthFill').style.transform='scaleX('+clamp(water.depth/Math.max(water.depthFull,.01),0,1)+')';
    text('dive',up?'回水面 E':'潜入 E');
  }
  const inside=area==='pub'||area==='seven'||area==='shop'||area==='seafood'||area==='club';
  document.body.classList.toggle('inHall',area==='club');
  el('interact').hidden=wet||mode==='vista'||player.mode!=='foot'||(!near&&!door);
  text('interact',door?'进店 E':(near?.label||'交谈')+' E');
  const occupied=mode==='play'&&r?.occupiedBy&&!inside;
  el('swap').hidden=!occupied;
  if(occupied){
    const moving=(r.motion||0)>.08;
    text('swap',moving?'等车停稳':r.label.replace('橙标 · ','')+' · G 换乘 −2');
    el('swap').disabled=moving;
  }
  el('ride').hidden=mode==='vista'||!r||inside||!!r.occupiedBy;text('ride',player.mode==='foot'?'上车 F · '+(r?.label||''):'下车 F');
  el('exit').hidden=mode==='vista'||!inside;
  text('exit',area==='shop'&&street.bag&&!street.rounds?'出门送餐 X':'出门 X');
  text('flight',mode==='vista'?'返回':'巡游');
  text('shiftkey',wet?'快游':player.mode==='foot'?'跑步':'加速');
  radar(yaw,encounter);
  if(mode==='play'&&area==='pub')ui.pub?.hud();
  else if(mode==='play'&&door?.id==='pub'){
    text('interact','进探寻 E');text('mission','探寻精酿酒馆 · 朱院长');text('target','进店听音乐，窗边有座位')
  }else if(mode==='play'&&area==='seven')ui.seven?.hud();
  else if(mode==='play'&&door?.id==='seven'){
    text('interact','进七天便利店 E');
    text('mission','七天便利店 · 西湾街口');text('target','进店选冷饮，窗边有空位');
  }
 }
 return {draw,map,goal,track(p){tracked=p}};
}
