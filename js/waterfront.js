import {shoreLife,civicBay} from './bayDetail.js';
import {beachFinish,hardFinish,canvasFinish} from './tidelands.js';
import {shoreScenery,skiffs} from './bay-landscape.js';
import * as T from 'three';
import {cluster} from './streetscape.js';
const mat=(color,opts={})=>new T.MeshStandardMaterial({color,roughness:.89,side:T.DoubleSide,...opts});
function strip(scene,material){
  const pos=[],uv=[],colors=[];
  const vertex=([x,y,z,u,v,c=0xffffff])=>{pos.push(x,y,z);uv.push(u,v);colors.push(...new T.Color(c).toArray());};
  return {quad(a,b,c,d){[a,b,c,a,c,d].forEach(vertex);},finish(){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
    material.vertexColors=true;const mesh=new T.Mesh(g,material);mesh.receiveShadow=true;scene.add(mesh);return mesh;
  }};
}
export function waterfront(scene,w,ribbon,sign,uniforms){
  const {shoreX,beachWidth,beachY,coast,post,line,ramps}=w;
  const stone=strip(scene,hardFinish(mat(0x9d9990),uniforms,'wall')),sand=strip(scene,mat(0xffffff));
  const props=cluster(scene);
  const wallX=z=>shoreX(z)+beachWidth(z);
  const inland=coast.map(([x,z])=>[x+beachWidth(z),z]);
  const tideline=[];
  // Preserve OSM bends and insert exact openings. The narrow return inlet keeps its original order.
  for(let i=1;i<coast.length;i++){
    const [a,b]=coast[i-1],[x,z]=coast[i];
    tideline.push([a,b]);
    if(z>-600&&b< -100){
      const zs=[-535,-440,-159,-103,...ramps.flatMap(r=>[r.z-r.half,r.z+r.half])];
      for(let q=Math.ceil(b/4)*4;q<z;q+=4)zs.push(q);
      for(const q of [...new Set(zs)].filter(t=>t>b&&t<z).sort((a,b)=>a-b))tideline.push([shoreX(q),q]);
    }
  }
  tideline.push(coast.at(-1));
  const inner=tideline.map(([x,z])=>[x+beachWidth(z),z]);
  let total=0,spacing=0;
  for(let i=1;i<tideline.length;i++){
    const [a,b]=tideline[i-1],[x,z]=tideline[i],A=inner[i-1][0],X=inner[i][0];
    const L=Math.hypot(X-A,z-b),t=total;total+=L;
    const cut=ramps.find(r=>Math.abs((b+z)/2-r.z)<r.half);
    const v=(u,h,q)=>[u,h,q,u/5,q/5];
    if(A>a || X>x){
      // Low microrelief away from the wet junction, ramp and lounger feet.
      const ft=(x,z,d,w)=>{
        const nearRamp=ramps.some(r=>Math.abs(z-r.z)<r.half+2);
        const weight=nearRamp?0:Math.max(0,Math.min(1,(d-3.1)/3.4,(w-d)/3,Math.abs(d-15)/2));
        const ripple=.012*Math.sin(d*1.66+z*.81)+.011*Math.sin(d*.477-z*1.011);
        return [x+d,beachY(d,w)+weight*ripple,z,d/6,z/6];
      };
      for(let k=0;k<18;k++){const p=k/18,q=(k+1)/18;sand.quad(ft(a,b,p*(A-a),A-a),ft(x,z,p*(X-x),X-x),ft(x,z,q*(X-x),X-x),ft(a,b,q*(A-a),A-a))}
    }
    const nx=-(z-b)/L,nz=(x-a)/L;
    if(!cut){
      stone.quad([A,-1.62,b,t/4,0],[A,-.06,b,t/4,.5],[X,-.06,z,total/4,.5],[X,-1.62,z,total/4,0]);
      const span=(d,h,l,c)=>props.box((A+X)/2+d*nx,h,(b+z)/2+d*nz,.35,l,L+.01,c,Math.atan2(X-A,z-b));
      span(0,-.11,.20,0xd1c9b5);
      for(const h of [.29,.75])props.box((A+X)/2,h,(b+z)/2,.07,.066,L+.03,z>20&&z<275?0x485257:0x899397,Math.atan2(X-A,z-b));
      while(spacing<L){
        const f=spacing/L;
        props.box(A+(X-A)*f,.36,b+(z-b)*f,.138,.89,.138,z>20&&z<275?0x414b50:0xe3ded1);
        spacing+=3.35;
      }
      spacing-=L;
      // Only this two-rail, pale-post fixture above dry sand is a vault.
      // Its upper post cap is .36+.89/2. The sea-only lengths stay solid.
      const low=z>b&&Math.min(A-a,X-x)>3.5;
      line([A,b],[X,z],'seawall',.17,low?[.805,.805]:null);
    }
  }
  for(const r of ramps){
    const lo=r.z-r.half,hi=r.z+r.half;
    const point=(q,d,h)=>[shoreX(q)+d,h,q,d/4,q/4];
    const side=(q,d,h)=>[shoreX(q)+d,h,q,d/4,h/4];
    const base=beachY(r.start,34),h=t=>base+(-.19-base)*t;
    const n=r.n||1;
    for(let j=0;j<n;j++){
      const a=r.start+(34-r.start)*j/n,b=r.start+(34-r.start)*(j+1)/n;
      const y=h((j+1)/n),Y=r.n?y:h(j/n);
      stone.quad(point(lo,a,Y),point(hi,a,Y),point(hi,b,y),point(lo,b,y));
      if(r.n)stone.quad(point(lo,a,Y),point(lo,a,h(j/n)),point(hi,a,h(j/n)),point(hi,a,Y));
      for(const q of [lo,hi])stone.quad(side(q,a,Y),side(q,b,y),side(q,b,-1.25),side(q,a,-1.25));
    }
    for(const q of [lo,hi]){
      line([shoreX(q)+r.start,q],[wallX(q),q],'handrail',.065,
        r.n?null:[base+.884,-.19+.884]);
      const rise=-.19-base,run=34-r.start;
      props.box(wallX(q)-run/2,base+rise/2+.85,q,Math.hypot(run,rise),.068,.07,0xc8d0d0,0,Math.atan2(rise,run));
      const count=Math.ceil(run/2.5);
      for(let j=0;j<=count;j++)props.box(wallX(q)-run+j*run/count,h(j/count)+.41,q,.065,.88,.065,0x849496);
    }
  }
  stone.finish().name='西湾 · 花岗岩堤面与坡道';
  const strand=sand.finish();
  strand.name='西湾 · 潮间带湿沙';beachFinish(strand.material,uniforms,w.coastShader);
  // Meandering red track and branch paths; locations based on local way centers, not a survey.
  const tracks=[];
  function path(pts,width,c,y,zone){
    const run=c===0xb94735,table=zone==='promenade';
    // The sports surface crosses OVER stone. A service path should not visibly
    // splice the red lane into triangles as it traverses the boardwalk.
    const surfaceY=run?-.156:table&&y>-.191?-.196:y;
    let clean=pts;
    // Paired route polylines include a few acute survey kinks. Chaikin's
    // corner rule is only applied to the visual ribbons near the colonnades.
    if(pts.length>40)for(let pass=0;pass<2;pass++){
      let p=[clean[0]];
      for(let k=1;k<clean.length-1;k++){
        const a=clean[k-1],b=clean[k],c=clean[k+1];
        if(b[1]<22||b[1]>277){p.push(b);continue;}
        for(const t of [a,c]){
          const f=Math.min(.25,.35/Math.max(.01,Math.hypot(t[0]-b[0],t[1]-b[1])));
          p.push([b[0]+(t[0]-b[0])*f,b[1]+(t[1]-b[1])*f])
        }
      }
      p.push(clean.at(-1));clean=p;
    }
    const g=ribbon(clean,width,surfaceY);if(!g)return;
    const surface=hardFinish(mat(run?0xffffff:c===0xd1c9b5?0xa6a092:c===0x8ba8b3?0x7993a8:c===0xccc6b8?0xbab9af:0xbeb9ae),uniforms,run?'track':'granite');
    const mesh=new T.Mesh(g,surface);mesh.name=run?'西湾 · 白边红道':'西湾 · 石砌步道';mesh.receiveShadow=true;
    scene.add(mesh);w.deck(g,'walk',zone);
    tracks.push(pts);
  }
  const control=[[-510,6],[-440,6],[-375,6],[-325,6],[-288,6],[-258,6],[-220,6],[-164,7],[-130,13],[-80,22],[-27,22],[13,18],[30,12],[40,8],[51,7.4],[60,6],[74,6.3],[90,6.7],[102,7],[119,8],[132,7],[146,5.2],[157,4.4],[173,4.45],[184,6.1],[194,9.8],[200,13.9],[206,20.7],[211,21.2],[217,19.4],[228,12],[243,10],[258,14],[274,21],[296,18],[310,27],[327,25],[350,15],[383,16],[432,13],[496,26],[523,16],[610,13],[737,13],[805,13]].map(([z,d])=>[wallX(z)+d,z]);
  const spline=new T.CatmullRomCurve3(control.map(([x,z])=>new T.Vector3(x,0,z)));
  const main=spline.getPoints(354).map(v=>[Math.max(v.x,wallX(v.z)+4.35),v.z]);
  path(main,6.5,0xd1c9b5,-.208,'promenade');path(main,4.4,0xb94735,-.19,'promenade');
  // Waterfront public realm: blue arc in pale granite paired with the red
  // jogging strip. Use route coordinates for both the mesh and collision layer.
  const extent=main.filter(([x,z])=>z>25&&z<=274);
  const shift=d=>extent.map(([x,z])=>[Math.max(shoreX(z)+(d===2?8.53:5.1),x+d+1.1*Math.sin(z*.079)),z]);
  path(shift(2),12.12,0xccc6b8,-.224,'promenade');
  path(shift(5.36),2.53,0x8ba8b3,-.196,'promenade');
  path(shift(7.21),.26,0xe7ded1,-.185,'promenade');
  path([[-296,194],[-304,196.73],[-315.85,208.58]],3.9,0xd4cec3,-.175,'promenade');
  path([[-236,99],[-252,89],[wallX(90)+6.7,90]],6.49,0xc7c0b3,-.163,'park');
  path([[-228,105],[-209,114],[-195,119],w.waypoints.park],8.8,0xd4c8b1,-.163,'park');
  path([[-228,105],[-233,119],[-246,121],[-263,119]],6.4,0xc9c5be,-.161,'park');
  path([[-251,123],[-266,150],[-272,169],[wallX(173)+4.45,173]],3.69,0xd0c8b4,-.167,'park');
  civicBay(scene,w,true);
  const m=w.waypoints;
  path([m.crossing,[102,-336],[66,-341],[40,-338],m.promenade,[wallX(-325),-325]],4.7,0xd6c7ac,-.177,'promenade');
  path([[18,-213],[4,-232],[-33,-247],[wallX(-258),-258]],4.9,0xdbd2bd,-.173,'promenade');
  path([[18,-213],[2,-143],[-13,-117],[-41,-63],[-76,-2],[-135,66],m.park,[-217,99],[wallX(90)+16,90]],4.3,0xd6c6ac,-.176,'park');
  path([[-128.58,146.66],[-154,133],m.park,[-179,83],[-153,60],[-76,32]],5,0xd2c6b3,-.174,'park');
  path([[-226,165],[-193,167],[-177,144],m.park],4.4,0xc9b89d,-.18,'park');
  // Plinth, patterned plaza and wrapped seat edges inspired by reference 02.
  for(const [r,y,c] of [[14,-.169,0xd6d0c0],[11,-.16,0xc3b6a5],[9.6,-.15,0xddd6c6]]){
    const g=new T.CircleGeometry(r,68).rotateX(-Math.PI/2);
    const f=new T.Mesh(g,hardFinish(mat(c),uniforms,'base'));f.position.set(m.park[0],y,m.park[1]);scene.add(f);
    w.path([m.park,m.park],2*r,y,'park');
  }
  for(let i=0;i<30;i++){
    const a=i*Math.PI/15;if(i%5===0)continue;
    const x=m.park[0]+12*Math.cos(a),z=m.park[1]+12*Math.sin(a);
    props.box(x,.14,z,2.25,.52,.63,0xa48362,-a+Math.PI/2);
    post(x,z,.84,'bench');
  }
  const umbrellas=[[-381,0xef7056],[-364,0x297887],[-305,0xf0bb56],[-292,0x2c9c9e],[-237,0xc06448],[-208,0x266b95],[-190,0xeba034]];
  for(const [z] of umbrellas){
    const x=shoreX(z)+15,y=beachY(15,34);
    props.box(x,y+1.15,z,.085,2.5,.085,0xcdc6aa);post(x,z,.13,'sunshade');
  }
  props.finish();
  const fleet=shoreLife(scene,w,umbrellas,sign,skiffs);
  shoreScenery(scene,w,umbrellas,tracks,uniforms);
  return {inner,update:fleet};
}
