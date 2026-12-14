import {dispatchNote} from './last-order.js';
import {voiceLine} from './voices.js';
// The three threads are independent; only a fresh handover can earn money.
export const cast = {
  chen:['陈姨','表妹便利店 · 掌柜','market','午市不拼手速，拼的是米粉送到还不坨。'],
  zhou:['周老师','海风舞队领队','dance','等我数八拍，咱这队形可像朵金花！'],
  lin:['林奶奶','候鸟摄影师','camera','一只白鹭能站半个钟头，我可比它有耐心。'],
  su:['苏婆婆','纸鸢手艺人','fan','我这燕子翅是竹篾扎的，飞起来可轻巧了。'],
  deng:['邓姐','观潮志愿者','sunhat','涨潮前先收好鞋子，别让浪花替你跑腿。'],
  luo:['罗阿婆','社区茶摊主','market','你猜我这壶茶放了啥？两片陈皮，一点咸柠檬。'],
  sun:['孙姐','湾口海鲜粉 · 主厨','market','花甲刚开口，热汤正鲜！来碗粉，还是要海鸭蛋配粥？'],
  gu:['顾姨','晨跑教练','sunhat','海边跑一圈，回来吃碗热乎的。店门开着，陈姨在里头。'],
  peng:['彭师傅','自行车修理师','fan','车铃儿响亮不算本事，刹车得比铃儿还灵。'],
  he:['何姨','合唱团中音','dance','我唱低声部，海风唱高声部。今儿这调儿还挺齐！'],
  tao:['陶奶奶','贝壳画家','fan','小贝壳别带走，画在明信片上还能送人。'],
  hu:['胡大姐','园艺社社长','sunhat','这些小叶子晚上要合起来睡觉，挺讲究吧。'],
  yu:['于姨','社区棋手','fan','我这马一跳，老梁就得琢磨到吃晚饭。'],
  jiang:['姜姐','舞队鼓手','dance','我这鼓槌裹了软布，练节拍也不抢海鸟的戏。'],
  wang:['王姨','旅拍爱好者','camera','你往旁边站半步，落日就落你手心里了！'],
  wei:['韦阿婆','竹编老师','market','竹篮子能装海风吗？能，得先编个盖儿。']
};
const recipients=['gu','su','lin','luo','zhou','deng','sun'];
const menus=['海鲜粉','红糖糍粑','柠檬茶','芋头糕','鲜虾卷','凉粉','米饺'];
const fares=[2,3,3,3,4,3,2];
export function story(saved={}) {
  const cap=(n,def,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max?n:def;
  const s={version:3,cash:cap(saved.cash,0,9999999),trust:Number.isSafeInteger(saved.trust)?Math.max(-99999,Math.min(99999,saved.trust)):0,round:cap(saved.round,0,999999),
    carrying:saved.carrying===true,music:cap(saved.music,0,3),kite:cap(saved.kite,0,3),focus:['music','kite','order'].includes(saved.focus)?saved.focus:'order',
    upset:[...new Set(Array.isArray(saved.upset)?saved.upset.filter(k=>Object.hasOwn(cast,k)):[])]};
  let serial=0;
  function task(id){
    const destination=recipients[s.round%recipients.length];
    if(id==='music'&&s.music<3)return s.music===1?['lin','听林奶奶的想法']:['zhou',s.music===2?'找周老师商量音量':'海风舞队 · 找周老师'];
    if(id==='kite'&&s.kite<3)return s.kite===1?['kite','沙滩 · 寻找红燕风筝']:['su',s.kite===2?'把风筝交还苏婆婆':'沙滩 · 找苏婆婆'];
    const ticket=dispatchNote(s);if(ticket.active)return [s.carrying?destination:'chen',ticket.title+' · '+ticket.step];
    return s.carrying?[destination,'送'+menus[s.round%7]+'给'+cast[destination][0]]:['chen','进表妹便利店找陈姨'];
  }
  function target(){return task(s.focus)}
  function offend(id){
    if(!Object.hasOwn(cast,id)||s.upset.includes(id))return false;
    s.upset.push(id);s.trust=Math.max(-99999,s.trust-1);serial++;return true;
  }
  // Stale pointer/keyboard choices cannot repeat a transaction after a state change.
  function talk(id){
    const at=++serial;
    let event='hello';
    const choices=[];
    const add=(label,fn)=>choices.push({label,apply:()=>{
      if(serial!==at)return null;
      serial++;return fn();
    }});
    const result=(text,headline='',reply='')=>({text,headline,clip:reply?voiceLine(id,reply):null});
    function earn(amount,trust,title,reply){
      s.cash+=amount;s.trust+=trust;
      return result('收入 +¥'+amount+'　街坊声望 +'+trust,title,reply);
    }
    function serve(item,price,line,event){
      add(item+' · ¥'+price,()=>{
        if(s.cash<price)return result('还差 ¥'+(price-s.cash)+'，零钱还不够。','余额不足','short');
        s.cash-=price;
        return result(line,item+' · −¥'+price,event);
      });
    }
    let text=cast[id]?.[3]||'红色燕尾挂着一根断线。';
    const name=cast[id]?.[0]||'红燕风筝';
    if(id==='kite'){
      if(s.kite===1)add('收好风筝',()=>{s.kite=2;s.focus='kite';return result('翅膀没坏，送回给苏婆婆吧。')});
    }else if(s.upset.includes(id)){
      event='upset';text='刚才那一下给我吓一跳。咱先缓口气，成不？';
      add('道个歉，给对方留点空间',()=>{s.upset=s.upset.filter(k=>k!==id);return result('街坊愿意继续聊天。','','calm')});
      add('先离开',()=>result('给街坊留点时间。'));
    }else{
      const n=s.round%recipients.length;
      if(s.carrying&&id===recipients[n]){
        event='receive';text='哎，是陈姨托你送来的'+menus[n]+'吧？';
        add('交给'+name+' · ¥'+fares[n],()=>{
          s.carrying=false;s.round++;
          if(s.focus==='order'&&s.round>7)s.focus=s.kite<3?'kite':s.music<3?'music':'order';
          const outcome=earn(fares[n],1,'热乎到手 · 第 '+s.round+' 单','thanks');
          if(s.round<=7){const done=dispatchNote({round:s.round-1});outcome.headline=done.title+'　+¥'+fares[n];outcome.text=done.end}
          return outcome;
        });
      }
      if(id==='chen'){
        if(!s.carrying){
          event='offer'+n;text=cast[recipients[n]][0]+'订了份'+menus[n]+'，帮我捎过去？跑腿费 '+fares[n]+' 块，慢点儿走。';
          add('接下这单 · ¥'+fares[n],()=>{s.carrying=true;s.focus='order';return result(task('order')[1],'已接单','packed')});
        }else add('查看手里的订单',()=>{s.focus='order';return result(task('order')[1])});
        serve('咸柠茶',3,'冰凉酸甜。陈姨：去沙滩瞅瞅，苏婆婆在找东西。','tea');
        serve('红糖糍粑',5,'纸袋还是热的。陈姨：隔壁孙姐的花甲粉也刚开锅。','cake');
      }
      if(id==='sun'){
        serve('鲜煮花甲粉',12,'孙姐撒上一把葱花：先尝汤，再挤青柠，别把鲜味盖住喽！','soup');
        serve('海鸭蛋鲜鱼粥',8,'咸蛋黄拌开，粥里冒出一股鲜香。孙姐：吃饱再去海边转转！','congee');
      }
      if(id==='zhou'&&s.music<3){
        if(s.music===2){
          event='turn';text='原来是等白鹭落脚呀！那咱们把音箱朝里转，先练一段无声的？';
          add('帮她调低音量，约好错峰',()=>{s.music=3;s.focus=s.carrying?'order':s.kite<3?'kite':'order';s.trust+=3;return result('街坊声望 +3','八拍休止 · 舞队和摄影师达成约定','agree')});
        }else{
          if(!choices.length)event='loud';if(!choices.length)text='林奶奶说这曲子把白鹭吓跑啦。咱练了一早上，眼看要排齐了，你说咋办？';
          add('先听听林奶奶怎么说',()=>{s.music=1;s.focus='music';return result('林奶奶就在附近。','','ask')});
          add('顶一句：非得这么大声吗？',()=>{offend(id);return result('周老师放下了扇子。','','argue')});
        }
      }
      if(id==='lin'&&s.music<3){
        if(!choices.length)event='noise';if(!choices.length)text='白鹭一听鼓点就飞。这一张我可蹲了大半天，不是不让她们跳。';
        add('问问能不能错开时间',()=>{s.music=2;s.focus='music';return result('回去找周老师。','','quiet')});
      }
      if(id==='su'&&s.kite<3){
        if(s.kite===2)add('归还红燕风筝',()=>{s.kite=3;s.focus=s.carrying?'order':s.music<3?'music':'order';s.trust+=2;return result('街坊声望 +2','燕子回家 · 交还红燕风筝','home')});
        else{
          if(!choices.length)event='lost';if(!choices.length)text='我的红燕子让海风拐跑啦！帮我沿着沙滩找找？不用下水。';
          add('去沙滩找风筝',()=>{s.kite=1;s.focus='kite';return result('留意沙地上那对红翅膀。','','hint')});
        }
      }
      if(!choices.length){
        if(s.kite<3)add('问问海边有什么事',()=>{s.focus='kite';return result(task('kite')[1])});
        if(s.music<3)add('聊聊舞队',()=>{s.focus='music';return result(task('music')[1])});
      }
      if(choices.length<3&&id!=='chen')add(s.carrying?'追踪手里的外卖':'问路去便利店',()=>{s.focus='order';return result(task('order')[1])});
    }
    const clip=voiceLine(id,event),ticket=dispatchNote(s),line=clip?.text||text;
    const note=!ticket.active?'':event.startsWith('offer')?ticket.pick:event==='receive'?ticket.hand:'';
    return {name,text:note?line+'  '+note:line,clip,choices:choices.slice(0,3)};
  }
  return {s,offend,talk,target,snapshot:()=>({...s,upset:[...s.upset]})};
}
