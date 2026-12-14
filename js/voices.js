import {curbLines} from './curb-lines.js';
// Offline synthesized Mandarin; fully bundled. Ignore stale or mismatched lines.
const clips={"chen_hello":["米粉趁热吃啊，别放坨了。",2.34],
"chen_upset":["哎哟，我差点把粉洒了。",2.39],
"chen_calm":["没事，往后慢一点就好。",2.4],
"sun_hello":["花甲刚开口，来碗粉还是来碗粥？",4.13],
"sun_upset":["小心，别让汤烫着了。",1.86],
"sun_calm":["嗯，没事了，你慢点啊。",2.52],
"gu_hello":["刚跑完一圈，正想吃点热乎的。",2.75],
"gu_upset":["哎，吓我一跳，让我缓缓。",2.47],
"gu_calm":["没事儿，咱们接着聊。",1.85],
"zhou_hello":["跟着我数八拍，咱们排朵花儿。",3.1],
"zhou_upset":["哎，先停一下，吓着我了。",2.53],
"zhou_calm":["行啊，咱们好好说。",2.03],
"lin_hello":["拍白鹭这事儿，得有耐心。",3.14],
"lin_upset":["小心啊，我的相机。",2.36],
"lin_calm":["还好，镜头没碰着。",2.08],
"su_hello":["这燕子的翅膀，是竹篾扎的。",3.34],
"su_upset":["哎呀，让我先歇一歇。",1.92],
"su_calm":["没事了，别往心里去。",2.23],
"deng_hello":["要涨潮了，先把鞋子收好啊。",3.0],
"deng_upset":["哎，别急，海边路滑。",2.36],
"deng_calm":["没事啦，慢点儿啊。",1.78],
"luo_hello":["两片陈皮，再来点咸柠檬。",2.14],
"luo_upset":["哎哟，茶都快洒出来了。",1.95],
"luo_calm":["好了好了，没烫着。",1.4],
"peng_hello":["车铃再响，也得刹车灵才行啊。",3.31],
"peng_upset":["哎，慢点儿，吓我一跳。",2.39],
"peng_calm":["没事，别着急啊。",1.42],
"he_hello":["我唱中音，这海风倒唱起高音了。",3.74],
"he_upset":["哎呀，我都唱跑调了。",2.34],
"he_calm":["缓过来了，没事儿。",1.66],
"tao_hello":["贝壳留在海边，画你带回去吧。",3.21],
"tao_upset":["哎，小心，画还没干呢。",2.6],
"tao_calm":["没事，补两笔就好了。",2.22],
"hu_hello":["你瞧，这叶子晚上还会睡觉呢。",2.9],
"hu_upset":["哎呀，我这心都提起来了。",2.76],
"hu_calm":["知道啦，我没事。",1.96],
"yu_hello":["我一跳马，老梁就愣了。",2.34],
"yu_upset":["哎呀，差点忘了该走哪步棋了。",2.77],
"yu_calm":["没事，我再想想。",1.42],
"jiang_hello":["鼓槌上裹块布，别惊着鸟。",3.07],
"jiang_upset":["哎哟，差点把鼓槌掉了。",2.76],
"jiang_calm":["我没事，咱慢点儿来。",1.62],
"wang_hello":["往边上挪半步，手心就能接住太阳了。",2.68],
"wang_upset":["哎，先等一下，让我站稳。",2.04],
"wang_calm":["好啦，咱们接着拍。",1.88],
"wei_hello":["想用竹篮装海风？那得先编个盖儿。",4.14],
"wei_upset":["哎呀，竹片可扎手了。",2.74],
"wei_calm":["没事没事，别担心。",1.71],
"chen_offer0":["阿桂，顾姨的海鲜粉，帮我捎过去好吗？",3.49],
"gu_receive":["哎，我的海鲜粉到了？",1.95],
"gu_thanks":["谢谢啊，我这刚好跑完一圈。",2.52],
"chen_offer1":["把这包红糖糍粑，捎给苏婆婆吧。",3.94],
"su_receive":["哎，是我的红糖糍粑吧？",2.03],
"su_thanks":["谢谢啊，我趁热尝一个。",1.74],
"chen_offer2":["给林奶奶的柠檬茶，麻烦你捎过去。",4.05],
"lin_receive":["我的柠檬茶送来啦？",2.04],
"lin_thanks":["谢谢啊，这下不用挪地方了。",2.7],
"chen_offer3":["罗阿婆的芋头糕，麻烦你跑一趟。",2.64],
"luo_receive":["我闻见芋头糕的香味了。",1.8],
"luo_thanks":["还热乎呢，谢谢你跑这一趟。",2.29],
"chen_offer4":["周老师的鲜虾卷，能帮我送过去吗？",3.15],
"zhou_receive":["鲜虾卷到啦？正好歇一会儿。",3.37],
"zhou_thanks":["辛苦你跑一趟了。",1.8],
"chen_offer5":["邓姐的凉粉好了，帮我送过去吧。",2.9],
"deng_receive":["凉粉是给我的吧？",1.4],
"deng_thanks":["正好解解暑，谢谢啦。",2.74],
"chen_offer6":["给孙姐的米饺蒸好了，帮我送一下吧。",3.1],
"sun_receive":["陈姨让你送米饺来了？",2.6],
"sun_thanks":["多谢啊，我这会儿正走不开。",2.51],
"chen_packed":["来，拿好了啊，路上慢点。",2.34],
"chen_tea":["冰咸柠茶，喝一口解解渴。",2.31],
"chen_cake":["这糍粑啊，得趁热蘸红糖。",3.32],
"chen_short":["零钱不够？先帮我送一单吧。",2.9],
"sun_soup":["先尝一口汤，再挤青柠。",2.76],
"sun_congee":["把咸蛋黄拌开，粥就香了。",3.31],
"sun_short":["要不去隔壁问问陈姨？",2.36],
"su_lost":["我的红燕子飞丢了，帮我找找吧。",3.12],
"su_hint":["去沙滩找一找，翅膀是红的。",2.22],
"su_home":["哎，真是我的小燕子，谢谢你啊！",3.06],
"zhou_loud":["林奶奶说鼓声吓跑了白鹭，你说咋办？",4.0],
"zhou_ask":["你帮我问问林奶奶，她怎么说？",2.57],
"zhou_argue":["你先别急，咱们慢慢说。",1.94],
"zhou_turn":["音箱朝里转一转，我们先练脚步？",2.42],
"zhou_agree":["好啊，那我们小点声。",1.84],
"lin_noise":["你听，鼓一响，白鹭就飞走了。",3.0],
"lin_quiet":["让我拍几分钟，拍完我就走。",1.72],
"bike-driver_swap":["哎，等一下，我的海鸭蛋还在车上呢。",2.7],
"bay-driver_swap":["哎，这车我还用着呢，有话好好说。",3.58]};
Object.assign(clips,{
 "cross-bird": [
  "春梅，你瞅那儿，有只白鹭。",
  3.18
 ],
 "cross-stop": [
  "叔，先等一下，这儿是红灯。",
  2.34
 ],
 "cross-oops": [
  "哎呀，谢了啊。",
  1.56
 ],
 "cross-warn": [
  "老范，快回来，红灯呢。",
  2.0
 ],
 "cross-go": [
  "绿了，瞅瞅两边儿再走。",
  2.28
 ],
 "cross-pair": [
  "你瞅，我把它俩都拍上了。",
  2.64
 ],
 "cross-leave": [
  "咋还动手呢？春梅，咱走吧。",
  2.98
 ],
 "alice-hello": ["阿桂，你好呀！我是 Alice，云飞的助教。正好，陪我热热身吧？", 7.37],
 "alice-lesson": ["你跟着球走。小圆点一进青色那一段，就按空格，或者点回球。接到三个就好，没接住也没事。", 7.99],
 "alice-thanks": ["刚才那球，你是故意挑高的吧？我都快跑不回来了，你还在等我呢。", 6.01],
 "alice-ask": ["那个，周日我有场双打，想再练练反手。下了班，咱俩换换？你来给我喂球。", 9.92],
 "alice-later": ["阿桂，来啦？你这支拍子，我多缠了半圈蓝色的手胶。陪我练四个左右调动吧？", 6.62],
 "alice-direction": ["等青色亮了，左边按 A，右边按 D。手机上点箭头就行。", 5.53],
 "alice-open": ["那天我赢了，第一件事就是去看台上找你。今天也想多陪你一会儿。", 7.89],
 "alice-confess": ["其实，早就不上课了，我还是每周都盼着见你。我喜欢你。周日去西湾看落日，好不好？这回，不带球拍。", 12.1],
 "alice-date": ["那说好啦，周四打球，周日约会。下次换手胶，你想要什么颜色？", 6.7],
 "alice-friend": ["好啊，周四，老时间。下回你练反手，我可不让着你了。", 6.81],
 "alice-together": ["还记得咱们头一回约会吗？那天风可真大。今天风小，陪我打一局？", 6.34],
 "alice-hang": ["这周日，去看日出吗？我带早餐。咸柠茶，不加冰，没记错吧？", 8.72],
 "alice-partners": ["你那支拍子，我给你留着呢。今天练九个球，看看咱俩能连上几拍？", 7.51],
 "alice-extra": ["先歇会儿。要不要再来一局？说不定，能破刚才的纪录呢。", 6.03]
});
Object.assign(clips,{
 "cross-sight": [
  "春梅，那俩白鹭，搁哪儿呢？",
  3.85
 ],
 "cross-wrong": [
  "老范！你走反啦！快回来！",
  2.8
 ],
 "cross-curb": [
  "大爷，您走反了，快往边上靠！",
  2.99
 ],
 "cross-bonnet": [
  "我说这车，咋都冲我来呢？",
  2.72
 ],
 "cross-wings": [
  "白鹭有翅膀，你也有啊？",
  1.84
 ],
 "cross-short": [
  "我呀？我就两条腿。",
  2.47
 ],
 "cross-board": [
  "快回来，人行道在这边儿呢！",
  2.08
 ]
});
for(const [key,[,text,time]] of Object.entries(curbLines))clips['cross-'+key]=[text,time];
export function voiceURL(lineId,text,speaker){
  const clip=clips[lineId];
  if(!clip || (text && text!==clip[0]) || (speaker && !lineId.startsWith(speaker+'_') && !lineId.startsWith(speaker+'-')))return null;
  return './audio/voices/'+lineId+'.mp3';
}
export function voiceLine(speaker,event) {
  const id=speaker+'_'+event,clip=clips[id];
  return clip?{id,text:clip[0],duration:clip[1],speaker}:null;
}
