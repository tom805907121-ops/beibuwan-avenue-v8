// Merchants, locations and dialogue are fictional. Delivery alone changes the wallet.
const chapter=[
 {title:'海风里的第一单',where:'顾姨 · 店外晨跑点',food:'海鲜粉',pay:2,pick:'先拿这一袋。她在店外晨跑点等你，别洒了汤。',hand:'上回我把水杯落在探寻，朱院长还特地送过来。',end:'顾姨收到了。陈姨还留了一包糍粑。'},
 {title:'纸鸢压住了信',where:'苏婆婆 · 西湾沙滩',food:'红糖糍粑',pay:3,pick:'她在沙滩补风筝。我把纸包扎紧了，慢慢走。',hand:'这张燕子画也送你。朱院长说，墙上就差一只飞鸟。',end:'苏婆婆托你把燕子画带到探寻。'},
 {title:'天黑前的底片',where:'林奶奶 · 伏波文化园',food:'柠檬茶',pay:3,pick:'摄影师在文化园等白鹭，柠檬茶不加冰。',hand:'我刚拍到一只！跟那张燕子画一起带去，给酒馆添点海风。',end:'到探寻找朱院长，看看那块贴纸墙。'},
 {title:'环海茶摊的旧谱',where:'罗阿婆 · 海堤步道',food:'芋头糕',pay:3,pick:'罗阿婆在步道煮茶，纸袋底压着半张曲谱。',hand:'这谱子是我跟舞队当年写的，正好托你捎个口信。',end:'旧谱回来了，周老师正找它。'},
 {title:'一小节留白',where:'周老师 · 伏波文化园',food:'鲜虾卷',pay:4,pick:'舞队今天歇一歇，送到就好，不赶时间。',hand:'你听，琴声停了一拍，刚好能听见潮水。',end:'接下来去海边看看潮线吧。'},
 {title:'退潮以后的椅子',where:'邓姐 · 沙滩',food:'凉粉',pay:3,pick:'邓姐在收沙滩椅，说帮她打包，少放糖。',hand:'等收了最后这把椅子，我就能下班了。',end:'邓姐下班了，还剩最后一趟街口单。'},
 {title:'打烊前的米饺',where:'孙姐 · 湾口海鲜粉',food:'米饺',pay:2,pick:'忙着给别人做饭的孙姐，自己倒还没吃。',hand:'这一口来得刚好。把窗边的位置留给你，晚风进来了。',end:'七份餐都送到了。去探寻听一会儿琴？'}
];
export function dispatchNote(state){
 const n=state.round??0;
 if(n>=chapter.length)return {active:false,title:'海风留声',step:'去探寻看看贴纸墙'};
 const page=chapter[n];
 return {...page,active:true,step:state.carrying?page.where:'陈姨处取餐'};
}
export function dispatchLog(round){return chapter.map((p,i)=>({...p,done:round>i}))}
