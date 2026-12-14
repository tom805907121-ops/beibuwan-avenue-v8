// Game time, not the system clock. A conversation with this fictional local is free.
// His plans and the single thank-you are independent of the player's tabs and work.
export const episodes=[
 {slot:'cafe',light:'day',button:'上午',clock:'09:30',label:'西湾小满咖啡',verb:'喝咖啡'},
 {slot:'beach',light:'day',button:'午后',clock:'15:20',label:'西湾沙滩',verb:'坐看潮汐'},
 {slot:'fish',light:'sunset',button:'日落',clock:'17:45',label:'西湾浅滩',verb:'海钓'},
 {slot:'pub',light:'night',button:'夜景',clock:'20:40',label:'探寻精酿',verb:'和老友小聚'}
];
export function schedule(index,meet){
 if(index===1&&meet)return {...episodes[1],slot:'pub',label:episodes[3].label,verb:'赴约'};
 return episodes[index]||episodes[2]
}
// 75 of 250 equiprobable accepted values, independent of any story or order RNG.
// Discard only the six unused byte values BEFORE deciding, not a failed award.
export function firstGift(byte=()=>crypto.getRandomValues(new Uint8Array(1))[0]){
 let b;do{b=byte()}while(b>=250);return b<75?3:0
}
export function ledger(saved={}){
 return {gift:saved?.gift===3?3:saved?.gift===0?0:null,meet:saved?.meet===true,slot:Number.isInteger(saved?.slot)&&episodes[saved.slot]?saved.slot:2}
}
const lessons=[
 ['一开始没客人，你怎么办？','我第一家店刚开，到了中午，店里就一桌人。我坐过去问，才知道码头那拨人十一点就换班。第二天我把饭提早半个钟头做好，头一锅就卖空了。'],
 ['旺季排长队，怎么留住熟客？','有回游客排到街口，隔壁阿婆没买着给孙子带的粉。后来我让她出门前打个电话，到点留一份。你记得她赶哪班车，她就记得你这家店。'],
 ['忙了一整天，为什么还没赚头？','以前我看收银机里钱多就高兴。后来把冰、油、送货、小菜和倒掉的那半锅汤都摊进一碗粉里，才发现卖得最火的那碗，做一碗还贴两毛。'],
 ['你是怎么开第二家店的？','先别急着签铺面。我把第一家交给伙计，自己带狗去钓了三天鱼。头天电话响了十一次，我就回来把十一个问题挨个理顺。能安心坐到退潮，才敢开下一家。']
];
const greeting={
 cafe:'阿桂，早啊。又让它给我领到小满咖啡来了。我管着几家店，它倒好，天天就管我几点出来遛弯。',
 beach:'这小短腿走两步就刨个坑，自己坐进去乘凉。我也偷个闲。阿桂，想听我刚做生意那会儿的事吗？',
 fish:'嘘，漂动了……嗨，又是浪。阿桂，做买卖跟等鱼倒有点像，光盯着竿尖，常常就看不见潮水变了。',
 pub:'阿桂，往这边坐。它在我脚边呢，别踩着。酒是我自己的，你不点东西也行，咱们就聊两句。'
};
const pup={
 cafe:'它有自己的水碗。每回我一坐下，它就把肚皮贴在凉地上，两条后腿朝外一撇。',
 beach:'它腿短，走到这儿就够累了。等太阳没那么晒，我俩再沿着沙滩慢慢回去。',
 fish:'我守鱼漂，它守我的包。前天风把帽子刮跑了，它追出好远，叼回来往我脚边一搁。',
 pub:'它闻见麦芽香就凑过来，我只给它清水。等我跟老朋友说完话，我俩就散步回去。'
};
// A tiny local conversation tree. Menu open, dog chatter, leaving and taking
// a rain check never spend the one gift opportunity. A lesson itself is useful
// without a gift, so every answer can be revisited after reload.
export function lines(slot,state,page='hello',note=''){
 const menu=(text,choices)=>({name:'老周',role:'街坊 · 生意人',text,choices:choices.map(([label,to])=>({label,to}))});
 if(page==='hello'){
  const choices=[['跟你取个生意经','learn'],['这小短腿也跟你来啦？','dog']];
  if(slot==='cafe')choices.push(state.meet?['午后改去沙滩坐坐吧','cancel']:['下午在探寻碰头？','invite']);
  return menu(greeting[slot],choices)
 }
 if(page==='learn')return menu('你先挑件想听的。我这些年开的店，有的排长队，有的也关过门。',lessons.map(([label],i)=>[label,'case'+i]));
 if(page==='dog')return menu(pup[slot],[['聊聊你的店','learn'],['给它打个招呼，回头见','bye']]);
 if(page==='invite'||page==='cancel')return menu(page==='invite'?'好，下午三点二十，探寻精酿，靠里那排木凳。我带狗过去。咱们各喝各的，见面不用买酒。':'行，下午我带它去小满咖啡前面的沙滩坐坐。你顺着海风那边找我。',[['再问点开店的事','learn'],['说好了，回见','bye']]);
 const i=Number(page.slice(4)),q=lessons[i]||lessons[0];
 return {...menu(q[1],[['再问一件事','learn'],['我记住了，回头见','bye']]),note,role:'生意经 · '+['看客流','记住人','算细账','带伙计'][i]}
}

