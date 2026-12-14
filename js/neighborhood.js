import {steerPedestrian,contact} from './contact.js';
import {voiceLine} from './voices.js';
import * as T from 'three';
import {createWalker} from './walkers.js';
import {cast,story} from './neighborhood-story.js';

const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const face=(a,b)=>Math.atan2(a.x-b.x,a.z-b.z);
const inside=s=>s.zone==='pub'||s.zone==='seven'||s.zone==='shop'||s.zone==='seafood';

function dialogue(select,close){
  const css=document.createElement('style');
  css.textContent=`
  #bay-chat{position:fixed;inset:0;z-index:120;display:flex;align-items:flex-end;justify-content:center;padding:14px 12px max(18px,env(safe-area-inset-bottom));background:linear-gradient(transparent 28%,#0614237a);font:15px/1.5 'PingFang SC','Microsoft YaHei',sans-serif;color:#f5fcff}
  #bay-chat[hidden]{display:none}
  #bay-chat article{width:min(570px,98vw);padding:17px;background:#071926f7;box-shadow:0 6px 28px #0006;border-radius:14px;border-top:3px solid #fdd36b;max-height:92dvh;overflow:auto;touch-action:pan-y}
  #bay-chat header{position:static;display:flex;align-items:center;gap:10px;font-size:13px;color:#74dfcb;letter-spacing:0}
  #bay-chat strong{font-size:19px;color:#ffda7d}
  #bay-chat small{margin-left:auto;color:#bcdae3}
  #bay-chat p em{display:block;margin-top:9px;color:#ffdc7e;font-size:14px;font-style:normal;font-weight:700}#bay-chat p{margin:10px 0 14px;line-height:1.6;font-size:16px;color:white}
  #bay-chat button{width:100%;display:block;margin:5px 0;padding:10px 12px;min-height:40px;text-align:left;font-weight:600;color:#ebfaff;border:1px solid #ffffff26;background:#19354a;border-radius:7px}
  #bay-chat button:first-child{background:#255152;border-color:#7ad8bb80}
  #bay-chat button:hover,#bay-chat button:focus-visible{outline:1px solid #fdd36b}
  #bay-chat header button{width:auto;color:#adc7cf;font-size:12px;padding:4px 8px;min-height:32px;margin:0}
  @media(max-height:480px){#bay-chat{justify-content:flex-end;padding:8px}#bay-chat article{width:min(430px,64vw);padding:10px}#bay-chat p{margin:6px 0;font-size:14px}#bay-chat button{padding:6px 9px;min-height:32px}}
  `;
  document.head.append(css);
  const pane=document.createElement('div');pane.id='bay-chat';pane.hidden=true;
  pane.setAttribute('role','dialog');pane.setAttribute('aria-modal','true');
  pane.setAttribute('aria-labelledby','bay-person');
  pane.innerHTML='<article><header><strong id="bay-person"></strong><span></span><small></small><button>告辞 Esc</button></header><p></p><div></div></article>';
  document.body.append(pane);
  pane.querySelector('header button').onclick=close;
  pane.addEventListener('pointerdown',e=>e.stopPropagation());
  return {
    show(id,menu,state){
      pane.querySelector('strong').textContent=menu.name;
      pane.querySelector('span').textContent=menu.role||cast[id]?.[1]||'失物';
      pane.querySelector('small').textContent='¥'+state.cash+' · 声望 '+state.trust;
      pane.querySelector('p').textContent=menu.text;
      if(menu.note){const msg=document.createElement('em');msg.textContent=menu.note;pane.querySelector('p').append(msg)}
      pane.querySelector('article').scrollTop=0;
      const row=pane.querySelector('article>div');row.replaceChildren();
      menu.choices.forEach((c,i)=>{
        const b=document.createElement('button');b.textContent=(i+1)+'　'+c.label;
        b.onclick=()=>select(i+1);row.append(b);
      });
      pane.hidden=false;
    },
    hide(){pane.hidden=true}
  };
}

function buildKite(scene){
  const g=new T.Group();
  const face=new T.Mesh(new T.OctahedronGeometry(.72),new T.MeshStandardMaterial({color:0xf74439,roughness:.65}));
  face.scale.set(.7,.99,.06);g.add(face);
  const bar=new T.Mesh(new T.BoxGeometry(.035,1.4,.04),new T.MeshBasicMaterial({color:0xffd98d}));
  bar.position.z=.05;g.add(bar);
  const ribbon=new T.Mesh(new T.BoxGeometry(.08,.65,.02),new T.MeshBasicMaterial({color:0xffcc49}));
  ribbon.position.set(-.12,-.96,0);ribbon.rotation.z=-.4;g.add(ribbon);
  g.rotation.x=-1.19;g.visible=false;scene.add(g);return g;
}

export function createNeighborhood({scene,world,player,ui}){
  const walk=world.walk,actors=[],spots=walk.spots||{},way=walk.waypoints;
  const sample=p=>walk.sample(p.x,p.z);
  function anchor(id){
    const pt=spots[id]||way[id];
    if(!pt)throw new Error('Missing neighborhood anchor: '+id);
    return Array.isArray(pt)?{x:pt[0],z:pt[1]}:{x:pt.x,z:pt.z};
  }
  function safeSpot(key,dx,dz,expected){
    const base=anchor(key);
    let best=null;
    for(let k=0;k<95;k++){
      const a=k*2.4,r=Math.sqrt(k)*.43;
      const p={x:base.x+dx+Math.cos(a)*r,z:base.z+dz+Math.sin(a)*r};
      const s=sample(p);p.y=s.y;
      if(s.water||s.terrain==='road'||expected&&s.zone!==expected||!expected&&inside(s))continue;
      if(actors.some(o=>dist(o,p)<1.9)||dist(player,p)<1.35)continue;
      if((walk.doors||[]).some(d=>Math.hypot(p.x-d.pos[0],p.z-d.pos[2])<1.7))continue;
      if((walk.doors||[]).some(d=>{
        if(!d.normal)return false;
        const x=p.x-d.pos[0],z=p.z-d.pos[2],u=x*d.normal[0]+z*d.normal[1],v=x*d.normal[1]-z*d.normal[0];
        return u> -1.8&&u<5.3&&Math.abs(v)<1.32;
      }))continue;
      if(dist(walk.move(p,p,.36),p)>.06)continue;
      best=p;break;
    }
    return best||{...base,y:sample(base).y};
  }
  // Keep the complete doorway approach and both auto-walk endpoints clear.
  if(walk.home){
    const [x,z]=walk.home(-5.95,9.6);spots.guCorner={x,z};
    const [sx,sz]=walk.home(6.10,15.2);spots.noodleTill={x:sx,z:sz};
  }
  const specs=[
    ['chen',spots.shopNPC?'shopNPC':'shop',0,0,'shop'],
    ['gu',walk.home?'guCorner':'shopOutside',walk.home?0:3,walk.home?0:2],['peng','shopOutside',4.5,-10.7],
    ['su','beach',1,2,'beach'],['deng','beach',-1,-4,'beach'],
    ['zhou','park',0,0],['lin','park',4,-4],['jiang','park',2,2],
    ['luo','promenade',1,2],['sun',walk.home?'noodleTill':'seafood',walk.home?0:1,0,'seafood'],
    ['he','promenade',1,-3],['tao','beach',2,6,'beach'],
    ['hu','park',-4,4],['yu','park',-5,-2],['wang','beach',3,-6,'beach'],
    ['wei','shopOutside',5,-5]
  ];
  for(const [id,key,dx,dz,zone] of specs){
    const [label,role,kind]=cast[id],i=actors.length;
    const root=createWalker(kind,i+3);scene.add(root);
    const p=safeSpot(key,dx,dz,zone),yaw=face(p,player);
    root.position.set(p.x,p.y,p.z);root.rotation.y=yaw;
    actors.push({id,label,role,root,...p,yaw,home:p,phase:i*1.37,velocityX:0,velocityZ:0,
      distance:0,flinch:0,rest:0,still:!!zone&&zone!=='beach',kind});
  }
  const byId=Object.fromEntries(actors.map(a=>[a.id,a]));
  const kite={id:'kite',label:'红燕风筝',...safeSpot('beach',-2,-7,'beach')};
  const item=buildKite(scene);item.position.set(kite.x,kite.y+.31,kite.z);
  const diamond=new T.Mesh(new T.OctahedronGeometry(.23),new T.MeshBasicMaterial({color:0xffd258,toneMapped:false}));
  diamond.scale.y=1.52;diamond.visible=false;scene.add(diamond);
  const amp=new T.Group();
  const cabinet=new T.Mesh(new T.BoxGeometry(.51,.73,.4),new T.MeshStandardMaterial({color:0x172535}));
  cabinet.position.y=.38; amp.add(cabinet);
  const rim=new T.Mesh(new T.TorusGeometry(.176,.021,6,18),new T.MeshBasicMaterial({color:0x6effe7}));
  rim.position.set(0,.32,.21);amp.add(rim);scene.add(amp);
  const base=byId.zhou.home;
  const speaker=walk.move(base,{x:base.x+1.2,z:base.z-.8},.29);
  amp.position.set(speaker.x,speaker.y,speaker.z);
  let model=story(),open=null,time=0,nextBeat=0,note=0;
  const phrase=[0,7,9,12,7,4,2,null,4,7,12,14,9,7,4,null];
  function music(){
    const d=dist(byId.zhou,player);
    amp.visible=d<44;
    if(!amp.visible)return;
    const settled=model.s.music===3;
    amp.rotation.y=settled?-1.6:.25;
    rim.scale.setScalar(1+Math.sin(time*18)*.045);
    const sound=ui.audio;
    if(d>=10||!sound?.ctx||sound.muted||open||model.s.music===2||sound.ctx.state!=='running')return;
    const ctx=sound.ctx,t=ctx.currentTime;
    if(t<nextBeat)return;
    nextBeat=t+.32;
    const n=phrase[note++%phrase.length];
    if(n===null)return;
    const osc=ctx.createOscillator(),gain=ctx.createGain();
    osc.type='triangle';osc.frequency.value=293.665*2**(n/12);
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime((settled?.005:.026)*(1-d/10)*(sound.radioGain??1),t+.018);
    gain.gain.exponentialRampToValueAtTime(.00001,t+.28);
    osc.connect(gain).connect(sound.output||ctx.destination);
    osc.start(t);osc.stop(t+.29);
  }
  const panel=dialogue(choice=>act({type:'choice',choice}),()=>act({type:'back'}));
  function close(){open=null;panel.hide();ui.stopVoice?.()}
  function say(clip,caption=false){
    if(!clip)return;
    const {id,text,speaker,duration}=clip;
    if(caption)ui.subtitle((cast[speaker]?.[0]||(speaker==='bike-driver'?'车主':'司机'))+'：'+text,Math.max(2.6,duration+.4));
    ui.voice?.(id,text,speaker);
  }
  function nearLine(a){
    const d=dist(player,a);
    if(d>(a.id==='sun'?4.95:3.8)||Math.abs(player.y-a.y)>1.65)return false;
    const one=sample(player),two=sample(a);
    if((inside(one)||inside(two))&&one.zone!==two.zone)return false;
    // Low service counter is not a wall. From the shop entry aisle the clerk can hear you.
    if(a.id==='chen'&&walk.home&&one.zone==='shop'&&two.zone==='shop')return true;
    if(a.id==='sun'&&walk.home&&one.zone==='seafood'&&two.zone==='seafood')return true;
    // The first runner can accept the bag from the safe side of the curb.
    // Retain line of sight and the regular shop separation checks.
    if(d>(a.id==='gu'&&model.s.carrying&&model.s.round===0?3.79:2.8))return false;
    let prev=player;
    const steps=Math.ceil(d/.24);
    for(let j=1;j<steps;j++){
      const to={x:player.x+(a.x-player.x)*j/steps,z:player.z+(a.z-player.z)*j/steps};
      prev=walk.move(prev,to,.08);
      if(dist(prev,to)>.095||sample(prev).water)return false;
    }
    return true;
  }
  function nearby(){
    if(open||player.mode!=='foot')return null;
    let a=null;
    if(model.s.kite===1&&nearLine(kite))a=kite;
    for(const p of actors)if(!p.external&&p.rest<=0&&(!a||dist(player,p)<dist(player,a))&&nearLine(p))a=p;
    return a?{id:a.id,x:a.x,z:a.z,label:a===kite?'拾取红燕风筝':'与'+a.label+'交谈'}:null;
  }
  function target(){
    const [id,label]=model.target(),a=id==='kite'?kite:byId[id];
    return {id,label,x:a.x,y:a.y,z:a.z};
  }
  function visit(menu){
    if(!menu){close();return true}
    open={id:'damao',menu,start:time};
    panel.show('damao',menu,model.s);
    ui.voice?.('damao-hello',menu.text,'damao');return true
  }
  function act(e){
    if(e.type==='damao')return !open&&ui.damao?.near()&&visit(ui.damao.menu());
    if(e.type==='back'){const had=!!open;close();return had}
    if(e.type==='swap'){
      if(open||!['bay-driver','bike-driver'].includes(e.actorId))return false;
      model.s.trust=Math.max(-99999,model.s.trust-2);
      ui.stopVoice?.();say(voiceLine(e.actorId,'swap'),true);
      ui.save();return true;
    }
    if(e.type==='brush'){
      const a=byId[e.actorId];if(!a||a.still||a.rest>0||open)return false;
      a.flinch=.24;a.rest=.44;a.stepAway=face(a,player);return true;
    }
    if(e.type==='contact'){
      const a=byId[e.actorId];if(!a||a.rest>0||open)return false;
      a.flinch=.8;a.rest=2.4;
      a.stepAway=face(a,player);
      if(model.offend(a.id))ui.save();
      return true;
    }
    if(e.type==='choice'){
      const c=open?.menu.choices[e.choice-1];if(!c)return false;
      if(open.id==='damao')return visit(ui.damao.choose(c.to,model.s));
      const result=c.apply();close();
      if(result){
        if(result.headline)ui.banner(result.headline,result.text);
        else if(!result.clip)ui.subtitle(result.text,4);
        say(result.clip,true);
        ui.save();
      }
      return true;
    }
    if(e.type!=='use'||open)return false;
    const a=nearby();if(!a)return false;
    if(Math.abs(player.speed)>.2){ui.subtitle('先停稳，再和街坊聊聊。',1.8);return true}
    const menu=model.talk(a.id);
    ui.stopVoice?.();open={id:a.id,menu,start:time};panel.show(a.id,menu,model.s);say(menu.clip);
    return true;
  }
  function tick(dt){
    time+=dt;
    music();
    const mark=target();
    diamond.visible=!ui.hideStoryMarker&&player.mode==='foot'&&!open&&dist(mark,player)<32&&sample(mark).zone===sample(player).zone;
    if(diamond.visible){
      diamond.position.set(mark.x,mark.y+(mark.id==='kite'?1.05:2.28)+Math.sin(time*3)*.08,mark.z);
      diamond.rotation.y=time*1.7;
    }
    item.visible=model.s.kite===1;
    if(item.visible)item.rotation.z=.38+Math.sin(time*1.8)*.08;
    for(const a of actors){
      if(a.external)continue;
      const d=dist(player,a),root=a.root;
      root.visible=d<82;
      a.rest=Math.max(0,a.rest-dt);a.flinch=Math.max(0,a.flinch-dt);
      if(!root.visible)continue;
      const dx=a.x,dz=a.z,beat=Math.sin(time*3+a.phase);
      let vx=0,vz=0;
      if(a.flinch>0){vx=Math.sin(a.stepAway)*.65;vz=Math.cos(a.stepAway)*.65}
      else if(!a.still&&a.rest===0&&d>3.2&&!open){
        const pace=time*.33+a.phase;
        vx=a.home.x+.78*Math.sin(pace)-a.x;vz=a.home.z+.68*Math.cos(pace*.72)-a.z;
      }
      if(vx||vz){
        if(a.flinch<=0)[vx,vz]=steerPedestrian(a,actors,vx,vz);
        const k=dt*Math.min(1,.76/Math.hypot(vx,vz));
        const q=walk.move(a,{x:a.x+vx*k,z:a.z+vz*k},.32),s=sample(q);
        const door=(walk.doors||[]).some(t=>{
          const x=q.x-t.pos[0],z=q.z-t.pos[2],u=x*t.normal[0]+z*t.normal[1];
          return u> -1.74&&u<4.81&&Math.abs(x*t.normal[1]-z*t.normal[0])<.78;
        });
        if(!door&&!s.water&&!ui.occupied?.(q)&&s.zone===sample(a.home).zone&&s.terrain!=='road'&&dist(q,a)<.2&&
           !actors.some(b=>b!==a&&contact(q,b).d<.14&&dist(a,b)>dist(q,b))){
          a.x=q.x;a.z=q.z;a.y=s.y;
        }
      }
      a.velocityX=(a.x-dx)/Math.max(.001,dt);a.velocityZ=(a.z-dz)/Math.max(.001,dt);
      const moved=Math.hypot(a.x-dx,a.z-dz);a.distance+=moved;
      if(d<3.5||a.still&&d<6)a.yaw=face(a,player);
      else if(moved>.001)a.yaw=Math.atan2(-a.velocityX,-a.velocityZ);
      const practice=a.kind==='dance'&&d>3.5&&!open&&model.s.music!==2;
      root.position.set(a.x,a.y,a.z);
      root.rotation.y=a.yaw+(practice?.18*beat:0);
      root.rotation.z=a.flinch>0?.14*Math.sin(a.flinch/.8*Math.PI):practice?.045*beat:0;
      root.userData.pose(a.distance+(practice?.18*beat:0),moved>.001||practice,false,time+a.phase);
      if(open?.id!==a.id)root.userData.speak?.(0,0);
      if(open?.id===a.id){
        const t=time-open.start;
        const gesture=Math.max(0,Math.min(1,t*5,((open.menu.clip?.duration||2.2)-t)*3));
        root.rotation.z=.025*gesture*Math.sin(t*5);
        const hand=root.children[0]?.children[4];
        if(hand)hand.rotation.x+=gesture*(.49+.16*Math.sin(t*6));
        root.userData.speak?.(gesture,t,ui.voiceLevel?.(a.id));
      }
    }
  }
  return {payPub(cost){
    if(open||!Number.isSafeInteger(cost)||cost<1||cost>model.s.cash||sample(player).zone!=='pub')return false;
    model.s.cash-=cost;ui.save();return true;
  },focusOrder(){model.s.focus='order';ui.save()},get rounds(){return model.s.round},get bag(){return model.s.carrying},get orderFocus(){return model.s.focus==='order'},paySeven(cost){
    if(open||!Number.isSafeInteger(cost)||cost<1||cost>model.s.cash||sample(player).zone!=='seven')return false;
    model.s.cash-=cost;ui.save();return true;
  },adjustTrust(d){if(Number.isSafeInteger(d)){model.s.trust=Math.max(-99999,model.s.trust+d);ui.save()}},tick,act,actors,nearby,get speakerId(){return open?.id},snapshot:()=>model.snapshot(),restore:s=>{close();model=story(s||{})},
    get modal(){return !!open},get target(){return target()},get objective(){return target().label},
    get cash(){return model.s.cash},get trust(){return model.s.trust}};
}
