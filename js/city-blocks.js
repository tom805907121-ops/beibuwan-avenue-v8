import * as T from 'three';

// Keep original footprints. Choose road-facing polygon edges in the projected
// OSM frame, then scale the balcony and podium offsets about the same centroid
// as the existing building extrusion. No invented addresses or extra doorways.
function station(axis,z){
 for(let i=1;i<axis.length;i++){
   const [x0,z0]=axis[i-1],[x1,z1]=axis[i];
   if(z>=Math.min(z0,z1)&&z<=Math.max(z0,z1)&&z1!==z0)return x0+(x1-x0)*(z-z0)/(z1-z0);
 }
 return -Infinity;
}
export function blocks(o,stats,pool,show,tex){
 const {scene,world,axis}=o;
 const skin=new T.MeshStandardMaterial({roughness:.688,metalness:.068});
 skin.onBeforeCompile=s=>{
   s.uniforms.parapetMineral=tex;
   s.vertexShader='varying vec3 facadePos;\n'+s.vertexShader.replace('#include <project_vertex>',`
     facadePos=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
     #include <project_vertex>`);
   s.fragmentShader='varying vec3 facadePos;uniform sampler2D parapetMineral;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec2 uvBrick=vec2(facadePos.x+facadePos.z*.963,facadePos.y);
     vec3 runoff=texture2D(parapetMineral,uvBrick*vec2(.74,.216)).rgb;
     float lower=1.-smoothstep(.16,.86,facadePos.y);
     diffuseColor.rgb*=(.775+.308*runoff.g+.095*runoff.r)*(1.-.19*lower);
   `);
 };
 const unit=new T.BoxGeometry();
 const stays=pool(scene,unit,skin,'立面中景',stats),fixtures=pool(scene,unit,skin,'外机和百叶',stats),
      inlay=pool(scene,unit,skin,'窗框细部',stats);
 let blocks=0,families=0,coolers=0,shops=0,scuppers=0;
 const pale=0xe4d7bf,al=0x99a1a2,iron=0x465259,shade=0x324447;
 for(const b of world.osm.buildings){
   const pts=b.pts,n=pts.length,id=Math.abs(b.id||1),h=Math.min(180,b.h||0);
   if(n<3||h<13)continue;
   let cx=0,cz=0,area=0;for(let j=0;j<n;j++){
     const [x,z]=pts[j],[X,Z]=pts[(j+1)%n];cx+=x/n;cz+=z/n;area+=x*Z-z*X;
   }
   const offset=Math.abs(cx-station(axis,cz));
   if(!Number.isFinite(offset)||offset>186||cz<-454||cz>853)continue;
   const sign=Math.sign(area),glass=h>=78&&(id%7===2||id%7===5);
   const style=h>=78?[0,2,4,1,2,4,0][id%7]:h>=34?[0,0,1,1,2,3][id%6]:[0,1,3,2][id%4];
   const wall=[0xd9c3a3,0xc3a686,0xced2ce,0xb98361,0x6e888b][style],channel=[0xa08369,0x997253,0x738487,0x935a40,0x4a697b][style];
   const detail=offset<124;
   let kept=0;
   for(let j=0;j<n;j++){
     const [x,z]=pts[j],[X,Z]=pts[(j+1)%n];
     const L=Math.hypot(X-x,Z-z);if(L<5.8)continue;
     const u=(X-x)/L,v=(Z-z)/L,nx=sign*v,nz=-sign*u;
     const mx=(x+X)*.5,mz=(z+Z)*.5,axisX=station(axis,mz);
     if(!Number.isFinite(axisX)||Math.abs(nx)<.374||(axisX-mx)*nx<.6)continue;
     if(Math.abs(mx-axisX)<=33||Math.abs(mx-axisX)>181)continue;
     kept++;families++;
     const angle=Math.atan2(-v,u),lo=h>=22?6.45:.25,hi=h>=44?h*.82:h;
     const part=(set,d,y,e,w,height,depth,col,scale=1)=>{
       set.add(cx+(x+d*u-cx)*scale+nx*e,y,cz+(z+d*v-cz)*scale+nz*e,w*scale,height,depth,col,angle);
     };
     const fast=(...args)=>part(stays,...args),fit=(...args)=>part(fixtures,...args),edge=(...args)=>part(inlay,...args);
     if(h>=22){
       // A physically attached shadow cornice, louvers and pale stone skirting.
       // Everything below head height is surface relief on the existing wall.
       const inset=1.03;
       fast(.5*L,.376,.018,L,.467,.065,channel,inset);
       fast(.5*L,3.795,.089,L,.148,.224,iron,inset);
       fast(.5*L,4.103,.105,L,.458,.236,shade,inset);
       fast(.5*L,4.412,.377,L,.123,.817,channel,inset);
       fast(.5*L,4.479,.442,L,.031,.921,wall,inset);
       fast(.5*L,5.552,.169,L,.235,.367,wall,inset);
       for(let k=0;k<4;k++)fit(.5*L,3.934+.103*k,.236,L,.027,.035,k===3?al:0x637678,inset);
       const bays=Math.max(2,Math.round(L/3.68)),w=L/bays;
       for(let k=0;k<=bays;k++){
         const d=k*w;
         fast(d,2.135,.047,.14,3.20,.108,0x778284,inset);
         fit(d,4.999,.065,.108,1.037,.177,iron,inset);
         fit(d,3.55,.209,.097,.43,.487,iron,inset);
         if(k===bays)continue;
         fit(d+w*.5,2.817,.071,w-.05,.064,.041,iron,inset);
         edge(d+w*.5,1.741,.078,.047,2.133,.036,0x98adb0,inset);
         if((id+k+j)%3!==0){
           const trim=[0x365359,0x6b5c4d,0x705140,0x2f4b61][(k+id)%4];
           fast(d+w*.5,3.389,.108,w-.173,.459,.177,trim,inset);
           edge(d+w*.5,3.197,.207,w-.33,.022,.032,0xb0a189,inset);
           shops++;
         }
       }
     }
     if(hi-lo<5.4)continue;
     const big=detail&&L>9.7;
     if(L>8){
        const where=id%2?.49:L-.49,delta=hi-lo;
        fast(where,(lo+hi)*.5,.257,.122,delta,.158,0xa8a398);
        fast(where+.092,(lo+hi)*.5,.222,.044,delta,.055,0x536061);
        fit(where,lo+.089,.184,.17,.18,.331,0x787670);
        for(let y=lo+1.71;y<hi-.25;y+=3.2)edge(where,y,.165,.166,.071,.342,0x79756c);
        scuppers++;
     }
     if(h>=44&&L>7){
       fast(L*.5,hi+.213,.048,L,.108,.169,channel,1.04);
       fast(L*.5,h+.52,.043,L,.137,.151,channel,.89);
       for(const d of [.282,L-.282])fast(d,(h+hi+.7)*.5,.095,.322,h-hi-.7,.206,wall,.84);
       if(h>54&&L>10&&!glass){
         fit(.5*L,h-.41,.12,L-.275,.143,.28,0xd1b692,.84);
         for(let v=2;v<L-1;v+=2.08)fit(v,h-.216,.17,.136,.417,.34,channel,.84);
       }
     }
     if(glass)continue;
     const pitch=style===2?22/7:22/6, alongZ=Math.abs(v)>Math.abs(u),first=alongZ?z:x,last=alongZ?Z:X;
     const delta=last-first;if(!delta)continue;
     for(let k=Math.ceil(Math.min(first,last)/pitch);(k+1)*pitch<Math.max(first,last);k++){
       const d=((k+.5)*pitch-first)/delta*L;if(d<.83||d>L-.83)continue;
       const free=(k+b.id)%3===0;
       for(let floor=h>=22?2:0;floor*3.2+3.02<hi;floor++){
          const y=floor*3.2+.354,seed=Math.abs((id%113)+floor*23+k*7);
          if(!free){
            if(detail&&seed%7===2){
              fit(d-.55,y+.242,.465,.763,.351,.318,0x90604a);
              fit(d-.55,y+.458,.457,.71,.212,.294,0x527a45);
            }
            if(big&&seed%5===3){
              fit(d,y+2.418,.35,2.782,.102,.759,wall);
              fit(d,y+2.288,.704,2.724,.181,.074,seed%2?0x667975:0x966140);
            }
            continue;
          }
          if(seed%5>2||y<2.5)continue;
          const a=d+(seed%2?.507:-.507);
          // Condenser on two stand-offs with louver and conduit. Set back
          // from the walkable ground and only on the blank gap columns.
          fit(a,y+.433,.233,.852,.55,.381,seed%3===2?0xc2c4bb:pale);
          fit(a-.106,y+.438,.439,.543,.412,.038,0x6e7c7e);
          if(detail){
             for(const dx of [-.292,.292])edge(a+dx,y+.124,.226,.061,.064,.466,iron);
             for(let k=0;k<4;k++)edge(a-.106,y+.28+.091*k,.467,.554,.036,.033,0x9caaac);
             edge(a+.452,y+.419,.30,.047,.387,.041,0xb4aca1);
          }
          coolers++;
       }
     }
   }
   if(kept)blocks++;
 }
 show.push(stays.done(251),fixtures.done(164),inlay.done(79));
 stats.facades={blocks,faces:families,vents:coolers,podiumBands:shops,leaders:scuppers};
}

