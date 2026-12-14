// Fictional, adult characters. Choices advance only on explicit input.
export const pages={
 hello:['01 / 初见','阿桂，你好呀！我是 Alice，云飞的助教。正好，陪我热热身吧？',[
    ['好，借我一支球拍','lesson'],['我先逛逛，晚点再来','leave']]],
 lesson:['01 / 初见','你跟着球走。小圆点一进青色那一段，就按空格，或者点回球。接到三个就好，没接住也没事。',[
    ['准备好了，开始','play'],['等我一下','leave']]],
 thanks:['01 / 散场以后','刚才那球，你是故意挑高的吧？我都快跑不回来了，你还在等我呢。',[
    ['我也舍不得这么快结束','ask'],['和你打球，比记分有意思','ask'],['今天先到这儿','leave']]],
 ask:['02 / 换我当学生','那个，周日我有场双打，想再练练反手。下了班，咱俩换换？你来给我喂球。',[
    ['好，老时间，这块场地','later'],['我还没想好，改天吧','leave']]],
 later:['02 / 三周后 · 周四晚','阿桂，来啦？你这支拍子，我多缠了半圈蓝色的手胶。陪我练四个左右调动吧？',[
    ['你来报方向，我来回球','direction'],['今天先歇一会儿','leave']]],
 direction:['02 / 球搭子','等青色亮了，左边按 A，右边按 D。手机上点箭头就行。',[
    ['发球吧，Alice','play'],['稍后再练','leave']]],
 open:['03 / 球馆打烊后','那天我赢了，第一件事就是去看台上找你。今天也想多陪你一会儿。',[
    ['我也总盼着星期四','confess'],['我想和你一直做球友','friend'],['让我想一想','leave']]],
 confess:['03 / 蓝色手胶','其实，早就不上课了，我还是每周都盼着见你。我喜欢你。周日去西湾看落日，好不好？这回，不带球拍。',[
    ['我也喜欢你。周日去约会吧','date'],['谢谢你，我更想做球友','friend'],['我想认真考虑一下','leave']]],
 date:['尾声 / 两个人的西湾','那说好啦，周四打球，周日约会。下次换手胶，你想要什么颜色？',[
    ['还是蓝色，跟海一样','blue'],['选晚霞的橘色吧','orange']]],
 friend:['尾声 / 最好的球搭子','好啊，周四，老时间。下回你练反手，我可不让着你了。',[
    ['一言为定','friends']]],
 together:['周日之后 / 恋人','还记得咱们头一回约会吗？那天风可真大。今天风小，陪我打一局？',[
    ['来一局九球挑战','play'],['今天只想和你聊两句','hang'],['下次见','leave']]],
 hang:['周日之后 / 恋人','这周日，去看日出吗？我带早餐。咸柠茶，不加冰，没记错吧？',[
   ['嗯，我去买热乎的米粉','leave']]],
 partners:['球友 / 星期四','你那支拍子，我给你留着呢。今天练九个球，看看咱俩能连上几拍？',[
   ['好，开始九球挑战','play'],['改天再练','leave']]],
 extra:['加练结束','先歇会儿。要不要再来一局？说不定，能破刚才的纪录呢。',[
   ['好，再来一局','play'],['下次再约','leave']]]
};
export function relationship(saved={}){
 const cap=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max?n:0;
 if(!saved||typeof saved!=='object')saved={};
 const state={page:Object.hasOwn(pages,saved.page)?saved.page:'hello',stage:cap(saved.stage,2),returns:0,
   best:cap(saved.best,9),medal:['blue','orange','friends'].includes(saved.medal)?saved.medal:null,extra:cap(saved.extra,9999)};
 if(state.medal){state.stage=2;state.page=state.medal==='friends'?'partners':'together'}
 else if(['together','partners','hang','extra'].includes(state.page))state.page='hello';
 state.returns=cap(saved.returns,[2,3,8][state.stage]);
 return state;
}

