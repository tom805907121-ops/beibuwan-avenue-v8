import {kit} from './city-craft.js';

// Every product lies on an existing counter, display or wall. Empty path to
// each store remains 1.8 m. X is depth, Z is the shopfront axis (mirrored).
export function retail({shopAnchor:a},stats,show,ink){
 const warm=0xf1d8a8,wood=0x95613c,cedar=0x6a422b,brass=0xc38e4e,black=0x253437,al=0xaab4b6,
   steel=0x718284,jade=0x1e6055,leaf=0x598646,peel=0xe6a133,cream=0xf5e9ca;
 const F=kit(a,'骑楼及雨檐',stats,show,154),L=kit(a,'湾口灯箱和印刷品',stats,show,121),
 M=kit(a,'便利店陈列',stats,show,66),N=kit(a,'鲜粉铺陈列',stats,show,70),
 G=kit(a,'冷柜玻璃',stats,show,36),E=kit(a,'柜灯',stats,show,63);
 const zEnds=[3.2,6.5,9.8];
 for(const z of zEnds){
   F.r(-2.35,1.525,z,.115,2.638,.115,0x607581);
   F.r(-2.35,.276,z,.148,.071,.148,0x414f58);
   F.b(-2.35,.139,z,.243,.064,.243,0x51585c);
   for(const d of [-.08,.08])for(const s of [-.08,.08])F.r(-2.35+d,.18,z+s,.032,.027,.032,steel);
   F.rail([-2.35,2.13,z],[-1.24,2.911,z],.075,.071,0x68829a);
   F.b(-1.266,2.917,z,2.46,.092,.086,0x6e7780,0,0,.078);
   F.b(-.056,2.809,z,.128,.432,.162,0x485560);
 }
 F.b(-2.469,2.89,6.50,.223,.094,7.23,0x234262);
 F.b(-2.561,2.887,6.50,.044,.123,7.28,0x7694a5);
 F.r(-2.344,1.52,9.921,.076,2.739,.076,0x778588);
 for(const y of [.36,1.67,2.64])F.b(-2.35,y,9.86,.165,.038,.218,0x455560);
 // Clip-on store blade: two tension members, cap, two-sided faces.
 for(const z of [3.07,11.061,18.951]){
   const market=z<8;
   for(const y of [3.35,4.12])F.b(-.64,y,z,1.38,.056,.062,black);
   F.b(-.117,3.743,z,.226,.998,.105,steel);F.b(-.964,3.742,z,.838,.878,.163,market?jade:cedar);
   for(const s of [-1,1])L.sign(-.964,3.742,z+.083*s,.756,.787,market?0:z<15?4:5,s===1?0:Math.PI);
 }
 // The noodle shop's own support runners, valance and rain ribs leave its name visible.
 for(const z of [11.15,12.893,15.0,17.17,18.88]){
   F.b(-.655,3.012,z,1.29,.075,.069,0x434f42,0,0,.102);
   F.b(-.115,2.903,z,.092,.423,.097,black);
   F.rail([-.15,2.718,z],[-1.10,2.968,z],.048,.045,0x59635a);
 }
 for(let j=0;j<36;j++){
   const z=11.121+j*.222;
   F.b(-.692,3.074,z,1.29,.06,.223,j%4===0?0xb7bda6:0x206558,0,0,.105);
   F.b(-1.346,2.932,z,.041,.192,.224,j%4===0?0xe1d3b6:0x164c43);
 }
 F.b(-1.363,2.843,15,.052,.023,7.994,brass);
 // Support the existing light housings; don't add point lights to the shader.
 for(const z of [4.65,8.36])for(const s of [-1,1])F.b(-1.155,2.942,z+s*.909,.056,.211,.038,al);
 // Frosted edge rail, recessed handle, door seals and open foot vents.
 const fridge=5.411,left=4.109;
 for(let j=0;j<=5;j++){
   const z=left+j*1.044;
   M.b(fridge,1.16,z,.063,1.995,.038,0x424f52);
   M.b(fridge-.033,1.157,z,.018,1.993,.014,0xc3caca);
   if(j===5)continue;
   const t=z+.522;
   G.b(fridge+.012,1.159,t,.0028,1.833,.996,0xa4c3bf);
   E.b(fridge,.198,t,.035,.032,1.021,0xc9f2ed);
   E.b(fridge+.005,2.105,t,.033,.028,1.021,0xc2efeb);
   for(const y of [.891,1.407])M.b(fridge-.059,y,z+.061,.111,.026,.028,steel);
   M.r(fridge-.11,1.147,z+.061,.028,.558,.028,black);
   for(let k=0;k<8;k++)M.b(fridge-.031,.153,z+.109+k*.118,.015,.05,.075,black);
 }
 for(const y of [2.145,.164])M.b(fridge+.024,y,6.72,.122,.066,5.29,0x65777e);
 M.b(5.605,2.231,6.72,.442,.128,5.29,0x206556);
 // A stepped fruit display on the back wall, alongside (not in) the cashier's footprint.
 for(const y of [.814,1.281,1.748]){
   M.b(5.987,y,3.46,.592,.061,1.076,wood);
   M.b(5.711,y+.083,3.46,.044,.151,1.061,0xc38542);
   for(const z of [3,3.93])M.b(6.032,y-.097,z,.47,.131,.024,cedar);
   for(let k=0;k<3;k++)for(let j=0;j<6;j++){
     const z=3.043+j*.163+.015*(k%2),x=5.821+k*.151;
     const c=[0xda7735,0x98aa48,0xf2b22d,0xd85231,0xced055][(j+k+Math.floor(y*5))%5];
     M.s(x,y+.133,z,.154,.169,.156,c);M.s(x-.01,y+.213,z+.019,.076,.017,.042,leaf,-.44);
   }
 }
 for(const z of [2.975,3.955])M.b(6.236,1.251,z,.055,2.29,.057,cedar);
 L.sign(6.160,2.173,3.386,.756,.488,0);
 M.b(6.216,2.173,3.386,.103,.546,.805,wood);
 // A wall-mounted tea print and a thin oak frame, not a free-floating billboard.
 M.b(4.355,1.984,2.817,1.383,1.498,.062,wood);
 L.sign(4.355,1.984,2.851,1.286,1.392,2,0);
 M.b(2.773,1.828,2.821,1.096,1.408,.084,0x736345);
 L.sign(2.773,1.828,2.866,1.019,1.329,9,0);
 // E-ink receipt, tap terminal, paper box, clipped counter rail, and glass tea jars.
 M.b(3.423,1.169,4.232,.244,.08,.184,black);
 M.b(3.422,1.213,4.232,.203,.025,.16,0x7d9995,0,0,.09);
 for(let j=0;j<4;j++)for(let k=0;k<3;k++)M.b(3.34+j*.03,1.229,4.19+k*.045,.019,.008,.031,k===2&&j===3?0xe1964a:0xb1bab1);
 M.b(3.39,1.194,3.485,.243,.127,.248,0x746451);
 M.b(3.365,1.266,3.481,.07,.01,.161,black);M.b(3.362,1.33,3.482,.008,.144,.141,cream,0,0,.236);
 for(let i=0;i<2;i++){
   const z=3.163+i*.246;
   M.r(3.903,1.156,z,.198,.057,.198,cedar);
   M.r(3.903,1.299,z,.187,.227,.187,[0xae682d,0x485d40,0x973b2e][i]);
   M.r(3.903,1.426,z,.198,.049,.198,brass);
   M.r(3.903,1.295,z,.194,.085,.194,warm);
 }
 M.b(3.186,1.018,3.949,.028,.076,2.175,wood);
 M.b(3.166,1.043,3.949,.014,.018,2.176,0xf1bd69);
 for(const z of [4.787,3.113])M.b(3.211,.514,z,.024,.673,.044,wood);
 // Shelving behind and alongside the serving line: stacks of rice bowls, tea and utensils.
 for(const z of [12.032,18.377]){
   for(const y of [1.403,1.965,2.542]){
     N.b(6.603,y,z,.522,.059,.836,wood);
     for(const q of [-1,1]){
       N.b(6.845,y-.103,z+q*.314,.078,.236,.033,black);
       N.rail([6.85,y-.211,z+q*.314],[6.45,y-.026,z+q*.314],.03,.032,black);
     }
     for(const q of [-1,0,1])for(let j=0;j<1+(Math.abs(q*3+Math.round(z*5+y*3))%4);j++){
       const v=z+q*.246+.021*Math.sin(z*6+y*4);
       N.cup(6.554,y+.095+j*.063,v,.228,.114,.228,0xf5e6c5);
       N.r(6.554,y+.147+j*.063,v,.233,.021,.233,j%2?jade:0x406378);
     }
   }
 }
 for(const z of [12.997,18.374]){
   N.b(4.802,2.619,z,.021,.205,.021,black);
   N.b(4.802,2.55,z,.177,.061,.196,brass); E.b(4.801,2.516,z,.141,.026,.157,0xffe0a2);
 }
 // Two brass hangers carry a high display shelf. Preserve sightlines to the existing menu.
 N.b(4.803,2.734,15.65,.49,.064,5.736,cedar);
 for(const z of [12.932,18.358]){
   N.b(4.802,2.935,z,.039,.358,.036,black);
   N.b(4.802,3.074,z,.202,.091,.172,steel);
 }
 E.b(4.761,2.689,15.645,.069,.021,5.48,0xffd190);
 for(const z of [12.93,17.85]){
   const x=5.14;
   const tiers=z<15?2:3;
   for(let j=0;j<tiers;j++){
      const y=1.27+j*.117;
      N.r(x,y,z,.384,.14,.384,0xb47e3e);N.r(x,y+.052,z,.39,.037,.39,0xf2c780);
      for(let i=0;i<12;i++){
        const t=i*Math.PI/6;
        N.b(x+.191*Math.sin(t),y,z+.191*Math.cos(t),.026,.081,.013,wood,t);
      }
   }
   N.r(x,1.606-(3-tiers)*.117,z,.34,.037,.34,warm);N.r(x,1.642-(3-tiers)*.117,z,.083,.062,.083,cedar);
 }
 for(let i=0;i<6;i++){
   const z=13.25+i*.69;
   for(const q of [0,.032])N.b(4.756+q,1.224,z,.012,.012,.456,0x764329,.088);
   N.s(5.111,1.236,z,.077,.051,.129,cream);
   N.b(5.108,1.25,z+.126,.03,.017,.158,cream);
 }
 for(let j=0;j<22;j++)N.b(4.608,.627,12.897+j*.267,.034,.797,.022,0x183f38);
 for(const j of [2]){
    const z=13.786+1.86*j;
    N.b(4.574,.641,z,.068,.681,.709,wood);
    L.sign(4.537,.641,z,.623,.605,[6,7,8][j]);
 }
 for(const z of [11.13,18.87]){
   const q=z<15?1:-1;
   N.b(4.859,1.975,z,1.501,1.718,.077,cedar);
   L.sign(4.86,1.975,z+q*.041,1.388,1.595,z<15?6:7,z<15?0:Math.PI);
 }
 // Actual glazing rails, small hanging paper labels, no new door solids.
 for(const [z,w] of [[3.51,1.52],[8.237,3.868],[12.51,2.884],[17.48,2.877]]){
    F.b(-.068,.523,z,.109,.039,w,al);
    F.b(-.084,2.441,z,.076,.051,w,steel);
 }
 for(const [z,k] of [[3.552,1],[9.189,3],[12.58,6],[17.56,7]]){
    for(const v of [-.217,.217])F.r(-.093,2.207,z+v,.008,.484,.008,black);
    F.b(-.098,1.697,z,.041,.622,.617,cedar);L.sign(-.121,1.696,z,.569,.578,k);
 }
 F.finish({roughness:.66});M.finish();N.finish();L.finish(ink);
 G.finish({transparent:true,depthWrite:false,opacity:.142,roughness:.21,metalness:.12});
 E.finish({emissive:0xffddbc,emissiveIntensity:.61});
}

