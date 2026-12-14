// 探寻·精酿酒馆（金海湾打酒站）｜小程序 2026-12-13。省略号沿用原截图，不推测店价或完整后缀。
// IDs 9–23 remain reserved for drinks paid for on the preceding chalkboard.
// Price is a fictional in-game sample cost. No delivery or payment integration.
import * as T from 'three';
export const menuDate='2026.12.13';
export const taps=[
 // 厂牌、品名、酒款、ABV、游戏价、杯中色泽、格内简称
 ['高狗精酿','德式白啤','德式小麦','3.7%',6,0xe6ad42],
 ['朝日','Asahi Super Dry','拉格','4.7%',7,0xe8bd62,'Super Dry'],
 ['保拉纳','纯正拉格','拉格','4.3%',8,0xecc478],
 ['高狗精酿','橙香','比利时小麦','4.1%',7,0xffac31],
 ['啤术院','柚见清风','无醇','0.5%',2,0xffb583],
 ['制乐厂','草台班子 草莓覆盆子芭乐…','果泥/甜点酸艾尔','3.2%',10,0xc8324e,'草台班子'],
 ['醒社酿造','夏日山黄皮芒果救援计划','水果增味苹果…','4.0%',12,0xf3b639,'夏日山黄皮'],
 ['高狗精酿','荔春 荔枝接骨木西打','水果增味苹果…','3.3%',8,0xedd181,'荔春'],
 ['悠航鲜啤','甜水园硬苏打：桃子康普茶','康普茶','2.4%',10,0xf6aa73,'甜水园硬苏打'],
 ['啤魂','蜜雨 蜜桃黄皮果泥西打','水果增味苹果…','3.3%',11,0xfaa078,'蜜雨'],
 ['云朴','极光 轻脆浑浊IPA','浑浊/新英格兰I…','6.5%',11,0xe4b14d,'极光'],
 ['虽吾酿造','火之灵 摩登金色艾尔','英式金色艾尔','5.8%',9,0xd79d38,'火之灵'],
 ['嘉乐酿造','各自修行','比利时烈性艾尔','6.5%',10,0xe1aa47],
 ['酝许发酵','三月三上西山 西海岸IPA','西海岸IPA','6.0%',12,0xd58d24,'三月三上西山'],
 ['鼻行兽','古典的胜利 马瑟兰农舍…','野菌艾尔','7.0%',11,0x9d3645,'古典的胜利']
].map(([brand,name,kind,abv,price,color,short=name],i)=>({
 brand,name,kind,abv,short,price,color,alcohol:true,number:i+1,flavour:kind,
 recent:[5,8,15].includes(i+1),
 taste:i===4?'柚香和细泡，杯壁还挂着一层水珠。':'放慢一点，听见身后的钢琴了吗？'
}));
// A paid glass must not change identity on a menu refresh. These IDs are invisible to new orders.
export const previousTaps=[
 ['GooGo','德式白啤','小麦白啤','5.0%',6,0xe6ad42],
 ['朝日 Asahi','Super Dry','日式拉格','4.5%',7,0xe8bd62],
 ['SAPPORO','三宝乐（进口）','日式拉格',null,8,0xecc478],
 ['GooGo','橙香','比利时小麦','≥4.5%',7,0xffac31],
 ['Bow','黄金帅','无醇气泡果汁','≤0.1%',2,0xeebe4d],
 ['醒室','夏日救援企划','山黄皮香芒西打','≥4.0%',10,0xe5a22c],
 ['','烟雨楼','烟熏乌梅 · 生姜苹果西打','≥4.0%',12,0x89392e],
 ['','长岛冰茶','机打鸡尾酒','≥6%',8,0x843b15],
 ['GooGo','莓果大红袍','艾尔',null,10,0xc35b5b],
 ['','真心话','黄桃凤梨罐头西打','≥8.0%',11,0xf4bb4a],
 ['明日酿造','Come back to 2016','西海岸 IPA','≥6.6%',11,0xdc8f34],
 ['E.T.','萤石','德式黑拉格','≥4.6%',9,0x44211c],
 ['BearHead','俄罗斯拉格','拉格','≥4.6%',10,0xedc469],
 ['明日酿造','明日的选择 · 蜜桃林','三倍干投浑浊 IPA',null,12,0xf1bb79],
 ['牛啤堂','帝都海盐','海盐拉格',null,11,0xf4c249],
].map(([brand,name,kind,abv,price,color])=>({
 brand,name,kind,abv,price,color,alcohol:true,flavour:kind,taste:'放慢一点，听见身后的钢琴了吗？'
}));
export const mark=i=>String(i).padStart(2,'0');
export const spout=n=>({x:8.208,z:-12.769-.309*(n-1),y:n%2?1.397:1.333});
export function rail(group,s){
 const B=s.box,R=s.rod,C=s.cyl,O=s.oval;
 B(0x2e2e2d,8.624,1.789,-14.943,.259,2.31,4.981);
 const W=4.812,H=1.248,top=2.857;
 const a=document.createElement('canvas');a.width=3072;a.height=816;
 const c=a.getContext('2d');let seed=4115;
 const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const pale='#fff4d5',pink='#faac9a',yellow='#eddc88';
 c.fillStyle='#242721';c.fillRect(0,0,a.width,a.height);
 function ink(t,x,y,max,h,color,eng=false,align='left'){
   c.save();c.translate(x,y);c.rotate((rnd()-.5)*.039);c.transform(1,0,-.059,1,0,0);
   c.textAlign=align;c.textBaseline='middle';c.font=(eng?'italic ':'')+'600 '+h+'px '+(eng?'"Chalkboard SE",':'')+'"Kaiti SC","STKaiti","KaiTi","PingFang SC",serif';
   c.fillStyle=color;c.globalAlpha=.96;c.fillText(t,0,0,max);c.globalAlpha=.15;c.fillText(t,.9,1.15,max);c.restore()
 }
 for(let i=0;i<15;i++){
   const row=i%5,col=Math.floor(i/5),d=taps[i],x=col*1024,y=row*163;
   c.save();c.translate(x+11,y+7);
   const board=c.createLinearGradient(0,0,1001,130);
   board.addColorStop(0,['#272724','#30312d','#343530'][col]);board.addColorStop(.68,['#353630','#393936','#41413c'][col]);board.addColorStop(1,'#393934');
   c.fillStyle=board;c.fillRect(0,0,1001,148);
   for(let n=0;n<1460;n++){c.fillStyle='rgba(251,239,206,'+rnd()*.064+')';c.fillRect(rnd()*997,rnd()*145,2+rnd()*8,1+rnd()*1.4)}
   for(let n=0;n<5;n++){c.fillStyle='#ede7dc06';c.fillRect(0,25*rnd()+n*24,995,1+rnd()*4)}
   for(const v of [26,974]){c.fillStyle='#121211';c.beginPath();c.arc(v,14,5,0,7);c.fill()}
   ink(mark(i+1),15,81,94,61,pale,true);
   ink(d.brand,117,36,346,36,yellow);
   if(d.recent)ink('最近更新',459,36,163,31,'#99d6ff');
   ink(d.name,117,97,504,d.name.length>8?43:54,pale,i===1);
   ink(d.kind,655,44,318,d.kind.length>6?34:39,yellow);
   ink('ABV '+d.abv,655,102,318,40,pink,true);
   c.restore();
 }
 const texture=new T.CanvasTexture(a);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
 // The storefront's parent is mirrored across its local depth: preserve physical left-to-right lettering.
 const plates=new T.MeshBasicMaterial({map:texture,toneMapped:false});
 const geo=new T.PlaneGeometry(W,H);
 const uv=geo.getAttribute('uv');for(let k=0;k<uv.count;k++)uv.setX(k,1-uv.getX(k));
 const plaque=new T.Mesh(geo,plates);plaque.rotation.y=-Math.PI/2;plaque.position.set(8.434,top-H/2,-14.93);group.add(plaque);
 for(let i=0;i<15;i++){
   const z=-13.326-Math.floor(i/5)*W/3,y=top-(i%5+.5)*H/5;
   B(0x191a18,8.464,y,z,.047,.246,W/3-.022);
   for(const k of [-1,1])R(0x6d6c62,[8.447,y+.099,z+.732*k],[8.419,y+.144,z+.732*k],.0035);
 }
 const m=new T.MeshStandardMaterial({color:0xd8d6c8,metalness:.46,roughness:.21});
 const steel=[];function rod(a,b,r,s=r,n=16){
  const start=new T.Vector3(...a),axis=new T.Vector3(...b).sub(start);
  const g=new T.CylinderGeometry(s,r,axis.length(),n);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.clone().normalize()));
  g.translate(...start.addScaledVector(axis,.5).toArray());steel.push(g.toNonIndexed())
 }
 const handles=[];
 for(let n=1;n<=15;n++){
   const {x,y,z}=spout(n),u=y+.087,h=n%2?.189:.145;
   rod([8.486,u,z],[8.412,u,z],.061,.049);rod([8.428,u,z],[8.265,u,z],.027);
   for(let k=0;k<4;k++)rod([8.434-.041*k,u,z],[8.419-.041*k,u,z],.035);
   rod([8.29,u,z],[8.236,u,z],.044);rod([8.246,u,z],[x,y,z],.021,.014);
   C(0x292929,x,y-.001,z,.012,.004,.012);O(0xe8e5c6,8.23,u,z,.018,.033,.033);
   rod([8.287,u+.016,z],[8.287,u+.058,z],.012);
   const hnd=new T.Group();group.add(hnd);hnd.position.set(8.287,u+.048,z);handles.push(hnd);
   const k=n===13?0xd1722f:0x1b1b19,sw=n===2?.043:.018;
   const shape=new T.LatheGeometry([[sw*.7,0],[sw,.009],[sw*.82,.024],[.021,h-.043],[.021,h-.02],[.018,h-.007],[.011,h],[0,h+.003]].map(([r,y])=>new T.Vector2(r,y)),12);
   const lever=new T.Mesh(shape,new T.MeshStandardMaterial({color:k,metalness:.23,roughness:.24}));hnd.add(lever);
   if(n===13){C(0xd4cab0,8.287,u+h+.051,z,.072,.011,.076);O(0x9da291,8.287,u+h+.064,z,.035,.036,.035)}
   if(n===2){O(0xebe6d6,8.287,u+h+.03,z,.023,.052,.052)}
 }
 const types=document.createElement('canvas');types.width=3072;types.height=248;const tx=types.getContext('2d');tx.textBaseline='middle';tx.font='58px "Kaiti SC","PingFang SC",serif';tx.textAlign='center';tx.fillStyle='#e8e3d4';
 for(let n=1;n<=15;n++)tx.fillText(n+'号',73+198*(n-1),n%2?208:54,117);
 const lab=new T.CanvasTexture(types);lab.colorSpace=T.SRGBColorSpace;lab.repeat.x=-1;lab.offset.x=1;
 const num=new T.Mesh(new T.PlaneGeometry(4.813,.359),new T.MeshBasicMaterial({map:lab,transparent:true,toneMapped:false,depthWrite:false}));num.rotation.y=-Math.PI/2;num.position.set(8.49,1.401,-15.053);group.add(num);
 const all=new T.BufferGeometry();
 for(const name of ['position','normal']){const values=[];for(const g of steel)values.push(...g.attributes[name].array);all.setAttribute(name,new T.Float32BufferAttribute(values,3))}
 group.add(new T.Mesh(all,m));
 return {handles,art:a};
}
