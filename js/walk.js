import {segmentTouches} from './contact.js';
import {overpass} from './overpass.js';
import {corridor} from './corridor.js';
import * as T from 'three';
const sq=(a,b)=>a*a+b*b;
const clamp=v=>Math.max(0,Math.min(1,v));
function near(x,z,a,b){
  const u=b[0]-a[0],v=b[1]-a[1];
  const k=clamp(((x-a[0])*u+(z-a[1])*v)/(sq(u,v)||1));
  return [x-a[0]-k*u,z-a[1]-k*v];
}
export function createWalk(osm,axis,start) {
  const measured=axis.length>=24?axis.slice(-24,-1):axis,route=corridor(measured),bridge=overpass(measured);
  const segments=[],bins=new Map(),surfaces=new Map(),doors=[],waypoints={};
  const key=(x,z)=>(Math.floor(x/16)*10000+Math.floor(z/16));
  const insert=(grid,o,pad)=>{
    const [x,z]=o.a,[X,Z]=o.b;
    for(let i=Math.floor((Math.min(x,X)-pad)/16);i<=Math.floor((Math.max(x,X)+pad)/16);i++)
      for(let j=Math.floor((Math.min(z,Z)-pad)/16);j<=Math.floor((Math.max(z,Z)+pad)/16);j++){
        const k=i*10000+j;
        if(!grid.has(k))grid.set(k,[]);
        grid.get(k).push(o);
      }
  };
  function line(a,b,kind='wall',radius=0,top=null) {
    if(Math.max(a[1],b[1]) < -660 || Math.min(a[1],b[1])>880)return;
    const l={a,b,kind,radius,top};segments.push(l);insert(bins,l,2+radius);
  }
  const post=(x,z,r=.25,kind='tree')=>line([x,z],[x,z],kind,r);
  function path(pts,w,y,zone='street',terrain='walk',grid=surfaces){
    pts.slice(1).forEach((p,i)=>insert(grid,{a:pts[i],b:p,w:w/2,y,zone,terrain},w/2));
  }
  // A centre-line capsule cannot describe the unequal outside pavements,
  // mitred bends or ramped shoulders. Bin the actual triangles once, while
  // the ribbons still exist, then do a small barycentric test per contact.
  const roads=new Map(),fallback=new Map();let hasRoads=false;
  function deck(geo,terrain='road',zone='street'){
    const p=geo?.attributes.position;
    if(!p)return;
    if(zone==='street')hasRoads=true;
    for(let i=0;i<p.count;i+=3){
      const x=p.getX(i),z=p.getZ(i),y=p.getY(i);
      const dx=p.getX(i+1)-x,dz=p.getZ(i+1)-z,ex=p.getX(i+2)-x,ez=p.getZ(i+2)-z;
      const lo=[Math.min(x,x+dx,x+ex),Math.min(z,z+dz,z+ez)];
      const hi=[Math.max(x,x+dx,x+ex),Math.max(z,z+dz,z+ez)];
      const det=dx*ez-dz*ex;
      if(y>.31||hi[1]<-660||lo[1]>860||lo[0]>555||Math.abs(det)<1e-8)continue;
      const du=p.getY(i+1)-y,dv=p.getY(i+2)-y;
      insert(roads,{a:lo,b:hi,x,z,y,terrain,zone,u:ez/det,v:-ex/det,w:-dz/det,t:dx/det,
        gx:(du*ez-dv*dz)/det,gz:(dv*dx-du*ex)/det},0);
    }
  }
  function polygon(pts,kind){
    pts.forEach((a,i)=>line(a,pts[(i+1)%pts.length],kind));
  }
  function xy(s,d,q=0){return [s.pos.x+s.right.x*d+s.dir.x*q,s.pos.z+s.right.z*d+s.dir.z*q]}
  // Reference 08, facing the gate: 表妹 on the left; 七天 on the right.
  // Reflect the frontage around the original door, not the road or its crossing.
  const home=(u,v)=>xy(start,-35.4-u,48.70-v);
  const [hx,hz]=home(0,0);
  const local=(x,z)=>[-(x-hx)*start.right.x-(z-hz)*start.right.z,-(x-hx)*start.dir.x-(z-hz)*start.dir.z];
  function migrate(x,z,yaw){
    const [u,newV]=local(x,z),v=10.70-newV;
    if(u< -12||u>16.5||Math.abs(v)>22)return [x,z,yaw];
    const projected=home(u,v);
    return [...projected,Math.PI+2*start.heading-yaw];
  }
  function rect(x,z,w,d,kind='furniture'){
    polygon([home(x-w/2,z-d/2),home(x+w/2,z-d/2),home(x+w/2,z+d/2),home(x-w/2,z+d/2)],kind);
  }
  // GeoJSON source is ordered: preserve the full inlet in the land mesh. Never sort all bay ways by Z.
  const chain=osm.coastlines.find(c=>c.id===525520495).pts;
  const coast=chain.slice(chain.findIndex(p=>p[1]===-706.52),chain.findIndex(p=>p[1]===841.2)+1);
  const shoreX=z=>{
    let x=-Infinity;
    for(let i=1;i<coast.length;i++){
      const [a,b]=coast[i-1],[c,d]=coast[i];
      if((z-b)*(z-d)<=0&&d!==b)x=Math.max(x,a+(c-a)*(z-b)/(d-b));
    }
    return x;
  };
  const beachWidth=z=>34*clamp(Math.min((z+535)/95,(-103-z)/56));
  const beachY=(d,w)=>-1.398+.39*clamp(d/(w||1));
  const ramps=[{z:-325,half:3,start:16,n:0},{z:-258,half:3,start:30,n:7}];
  function terrain(x,z,hint) {
    const upper=bridge?.sample(x,z,hint);if(upper)return upper;
    const plinth=bridge?.baseHeight(x,z);
    if(plinth)return {y:plinth,zone:'street',terrain:'walk',water:false};
    const edge=shoreX(z),d=x-edge,w=beachWidth(z);
    if(d<0)return {y:-1.4,zone:'sea',terrain:'water',water:true};
    if(w>0&&d<w){
      for(const r of ramps)if(Math.abs(z-r.z)<=r.half&&d>=r.start){
        const k=clamp((d-r.start)/(34-r.start)),f=r.n?Math.min(1,(Math.floor(k*r.n)+1)/r.n):k;
        return {y:beachY(r.start,34)*(1-f)-.19*f,terrain:r.n?'steps':'ramp',zone:'beach',water:false};
      }
      return {y:beachY(d,w),zone:'beach',terrain:'sand',water:false};
    }
    const [u,v]=local(x,z);
    // The forecourt joins the storefront step to the service lane. Keep the
    // scooter tyres and pedestrian crossing on the pavement, not in the lawn.
    if((v>=20.4&&v<=46.4&&u>=1.25&&u<=23.36)||(v>=25.5&&v<=41.3&&u>=-4.54&&u<1.25)){
      const inside=u>1.3&&Math.abs(v-33.4)<13;
      return {y:inside?.246:.234,zone:inside?'club':'street',terrain:inside?'floor':'walk',water:false};
    }
    if(u>=-12&&u< -4.5&&Math.abs(v)<=22)return {y:.201,zone:'street',terrain:'walk',water:false};
    if(u>=-4.5&&u<=16.5&&Math.abs(v)<=22){
      const zone=u>.02&&u<8.9&&v> -20.43&&v< -11.87?'pub':u>.02&&u<6.8&&v> -11.6&&v< -3.4?'seven':u>.02&&u<6.4&&v>2.7&&v<10.3?'shop':u>.02&&u<7&&v>11&&v<19?'seafood':'street';
      return {y:zone==='street'?(Math.abs(v)<=2.75?.32:.28):.30,terrain:zone==='street'?'walk':'floor',zone,water:false};
    }
    let y=-.25,zone=d-w<14?'promenade':z>0&&z<299&&x< -90?'park':'street',terrain='grass';
    for(const a of surfaces.get(key(x,z))||[]){
      if(a.y>=y&&sq(...near(x,z,a.a,a.b))<a.w*a.w){
        y=a.y;terrain=a.terrain;zone=a.zone;
      }
    }
    const cell=key(x,z);
    if(!hasRoads)for(const a of fallback.get(cell)||[]){
      if(a.y>=y&&sq(...near(x,z,a.a,a.b))<a.w*a.w){y=a.y;terrain=a.terrain;zone=a.zone}
    }
    let gx=0,gz=0;
    for(const a of roads.get(cell)||[]){
      if(x<a.a[0]||z<a.a[1]||x>a.b[0]||z>a.b[1])continue;
      const dx=x-a.x,dz=z-a.z,u=dx*a.u+dz*a.v,v=dx*a.w+dz*a.t;
      if(u< -1e-7||v< -1e-7||u+v>1.0000001)continue;
      const h=a.y+dx*a.gx+dz*a.gz;if(h<y)continue;
      y=h;gx=a.gx;gz=a.gz;terrain=a.terrain;
      if(terrain!=='grass')zone=a.zone;
    }
    return {y,terrain,zone,water:false,gx,gz};
  }
  function move(from,to,r=.34,allowSea=false) {
    let {x,z,y}=from,blocked=false;
    const n=Math.max(1,Math.ceil(Math.hypot(to.x-x,to.z-z)/Math.min(.22,Math.max(.05,r*.8))));
    const ux=(to.x-x)/n,uz=(to.z-z)/n;
    for(let j=0;j<n;j++){
      let X=x+ux,Z=z+uz;
      const upper=bridge?.step({x,y,z},{x:X,z:Z},r);
      if(upper){x=upper.x;z=upper.z;y=upper.y;blocked=blocked||upper.blocked;continue}
      y=undefined;
      for(let pass=0;pass<3;pass++){
        let hit=false;
        for(const wall of bins.get(key(X,Z))||[]){
          if(wall.kind==='riser'&&r<=.39){
            const here=bridge.at({x:X,z:Z});
            if(here.q< -12.68&&Math.abs(Math.abs(here.d)-bridge.lane)<1.10-r)continue;
          }
          const [dx,dz]=near(X,Z,wall.a,wall.b),L=r+wall.radius;
          if(sq(dx,dz)>=L*L-1e-8)continue;
          const h=Math.hypot(dx,dz);
          if(h<1e-8){X=x;Z=z;}else{X+=dx*(L/h-1);Z+=dz*(L/h-1);}
          hit=blocked=true;
        }
        if(!hit)break;
      }
      if((!allowSea&&X<shoreX(Z)+r+.35)||Z< -625||Z>814||X>530){blocked=true;break;}
      x=X;z=Z;
    }
    return {x,z,y:y??terrain(x,z).y,blocked};
  }
  // Infinitely tall pedestrian barriers are not necessarily camera barriers.
  // The boom may pass over low rails at the beach or a low traffic divider, but
  // shop windows, door jambs, building walls, columns and trees remain solid.
  function roomFor(v){
   const tested=new Set();
   for(const x of [v.x-3.15,v.x+3.15])for(const z of [v.z-3.15,v.z+3.15]){
     for(const item of bins.get(key(x,z))||[]){
       if(tested.has(item))continue;tested.add(item);
       if(segmentTouches(v,item))return false;
     }
   }
   return true;
  }
  function beachRailAt(x,z){
    return (bins.get(key(x,z))||[]).some(o=>o.top&&o.kind==='seawall'&&
      sq(...near(x,z,o.a,o.b))<(.225+o.radius)**2);
  }
  function cameraBlocked(x,z,y,r=.225){
    if(bridge?.camera(x,z,y))return true;
    for(const o of bins.get(key(x,z))||[]){
      if(sq(...near(x,z,o.a,o.b))>=(r+o.radius)**2)continue;
      if(['riser','stair','pier'].includes(o.kind)&&bridge?.near(x,z)){
        const local=bridge.at({x,z}),q=local.q;
        // A stair support ends at its own tread, not up in the follow camera.
        if(q< -2.03&&q> -13.5&&y>Math.max(.45,6.4+(q+2.05)*.569)+.17)continue;
      }
      if(y>5.48&&['pier','riser','stair','lamp'].includes(o.kind)&&bridge?.near(x,z))continue;
      if((o.kind==='median'||o.kind==='hedge'||o.kind==='gate')&&y>1.34)continue;
      if(o.kind==='seat'&&y>1.38)continue;
      if(o.kind==='lounger'&&y>terrain(x,z).y+.92)continue;
      if(o.kind==='court-net'&&y>1.69)continue;
      if(o.kind==='seawall'&&y>1.03)continue;
      if(o.kind==='handrail'&&y>terrain(x,z).y+1.27)continue;
      return true;
    }
    return false;
  }
  function cameraPortal(x,z){
    if(Math.abs(x-hx)>54||Math.abs(z-hz)>54)return false;
    const [u,v]=local(x,z);
    if(u>.94&&u<1.59&&v>20.4&&v<46.4)return true;
    return u>-.42&&u<.52&&((v> -20.54&&v< -11.71)||(v>2.32&&v<19.39)||(v> -11.68&&v< -3.32));
  }
  function cameraRoof(x,z,h=0){
    if(Math.hypot(x+315.85,z-208.58)<6)return 3.33;
    const cap=bridge?.roof(x,z,h);if(Number.isFinite(cap))return cap;
    if(Math.abs(x-hx)>54||Math.abs(z-hz)>54)return Infinity;
    const [u,v]=local(x,z);
    if(v>20.4&&v<46.4&&u>-.37&&u<23.36)return u>1.45?6.51:2.94;
    if(u> -2.99&&u<.33&&v>2.38&&v<10.56)return 2.405;
    if(u> -1.7&&u<.33&&v>10.67&&v<19.34)return 2.59;
    if(u>-.28&&u<9.01&&v> -20.48&&v< -11.82)return 2.806;
    if(u>-.18&&u<6.94&&v> -11.65&&v< -3.35)return 2.805;
    if(u>0&&u<7.1&&v>2.38&&v<19.34)return 2.87;
    return Infinity;
  }
  // Road collision follows the same path as rendering. Include the shop crossing at start+43m.
  const {open}=route;
  if(bridge)for(const sign of [-1,1]){
   const p=(dx,q)=>{const v=bridge.pos(sign*bridge.lane+dx,q);return [v.x,v.z]};
   line(p(-1.124,-12.676),p(1.124,-12.676),'riser',.027);
   for(const d of [-1.134,1.134])line(p(d,-12.61),p(d,-7.97),'stair',.067);
   post(...p(0,-7.26),.243,'pier');
  }
  for(let i=1;i<axis.length;i++){
    const a=axis[i-1],b=axis[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/1.8);
    const at=k=>a.map((v,h)=>v+(b[h]-v)*k/n);
    for(let j=0;j<n;j++)if(!route.crossingAt(...at(j+.5),1.95))line(at(j),at(j+1),'median',1.4);
  }
  path(axis,36.8,.24,'street','road',fallback);path(axis,69,.161,'street','walk',fallback);
  // Keep the cycleways at the road surface while preserving the shop forecourt.
  for(const sign of [-1,1]){
    const pts=[];
    for(let m=0;m<route.road.end;m+=3){const p=route.road.pose(m,sign*25.25);pts.push([p.x,p.z])}
    path(pts,8.4,.195,'street','road',fallback);
  }
  for(const r of osm.roads)if(r.name!=='北部湾大道')path(r.pts,r.name==='北部湾大道辅路'?7.6:8,r.name==='北部湾大道辅路'?.154:.12,'street','road',fallback);
  Object.assign(waypoints,{
    pub:home(1.35,-14.17),pubOutside:home(-3.85,-14.17),seven:home(1.35,-9.97),sevenOutside:home(-3.8,-9.97),shop:home(2.4,5.35),seafood:home(2.55,15),shopNPC:home(4.79,4.1),
    shopOutside:home(-4,5.35),seafoodOutside:home(-4,15),parking:home(-4,8.5),
    road:xy(start,-15,43.35),crossing:xy(start,15,43.35),
    beach:[shoreX(-325)+13,-325],ramp:[shoreX(-325)+26,-325],stairs:[shoreX(-258)+32,-258],
    promenade:[shoreX(-325)+40,-325],park:[-179.21,118.7]
  });
  waypoints.start=waypoints.shopOutside;
  const spots=Object.fromEntries(Object.entries(waypoints).map(([k,[x,z]])=>[k,{x,z}]));
  for(const [id,v,label] of [['shop',5.35,'表妹便利店'],['seafood',15,'湾口海鲜粉'],['seven',-9.97,'七天便利店'],['pub',-14.17,'探寻精酿酒馆']]){
    const [x,z]=home(0,v);
    doors.push({id,label,pos:[x,.30,z],normal:[start.right.x,start.right.z],width:1.8});
  }
  return {...route,deck,bridge,roomFor,beachRailAt,nearbyLines:(x,z)=>bins.get(key(x,z))||[],sample:terrain,move,migrate,cameraBlocked,cameraPortal,cameraRoof,segments,doors,waypoints,spots,coast,shoreX,beachWidth,beachY,ramps,xy,line,polygon,post,rect,home,local,path,open};
}

