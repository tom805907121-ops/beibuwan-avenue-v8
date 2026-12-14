import * as T from 'three';
import {builder} from './street-mesh.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Body-space tyre contact, sidewall ridges, layered skylight and a moving
// glass reflection. No cubemap capture or per-car texture readbacks.
function coat(m,suv,mineral,sun,night){
 if(m.userData.coveFinish)return;
 const glass=/Glass|Windshield/.test(m.name),shell=/Paint/.test(m.name),
    tire=/Tire/.test(m.name),skirt=/Trim/.test(m.name);
 if(!glass&&!shell&&!tire&&!skirt)return;
 m.userData.coveFinish=true;
 if(glass){m.opacity=.47;m.roughness=.17;m.metalness=.13;}
 if(tire){m.color.setHex(0x24282b);m.roughness=.82;m.metalness=.015;}
 if(shell){m.roughness=.253;m.metalness=.214;}
 const old=m.onBeforeCompile,key=m.customProgramCacheKey();
 m.customProgramCacheKey=()=>key+'-car8-'+m.name+'-'+Number(suv);
 m.onBeforeCompile=function(s,r){
   old.call(this,s,r);
   s.uniforms.carMineral=mineral;s.uniforms.carSun=sun;s.uniforms.carNight=night;
   s.vertexShader='varying vec3 coatLocal;varying vec3 coatWorld;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     coatLocal=position;coatWorld=(modelMatrix*vec4(position,1.)).xyz;`);
   s.fragmentShader='uniform sampler2D carMineral;uniform float carNight;uniform vec3 carSun;varying vec3 coatLocal;varying vec3 coatWorld;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec2 axle=vec2(coatLocal.y-${suv?'.38':'.33'},abs(coatLocal.z)-${suv?'1.44':'1.36'});
     float rAxis=length(axle)/${suv?'.38':'.33'};
     float lower=1.-smoothstep(.05,.5,coatLocal.y);
     float nearRoad=1.-smoothstep(13.,52.,length(vViewPosition));
     ${shell||skirt?`
       if(rAxis<1.079&&abs(coatLocal.x)>${suv?'.777':'.705'})discard;
       diffuseColor.rgb*=1.-.16*lower;
     `:''}
     ${tire?`
       float a=atan(axle.x,axle.y);
       float slots=smoothstep(.61,.95,cos(a*49.-abs(coatLocal.x)*33.));
       float band=1.-smoothstep(.0,.027,abs(rAxis-.797));
       float light=1.-smoothstep(.0,.011,abs(rAxis-.907));
       diffuseColor.rgb*=.73+.12*rAxis+.35*light+.15*band-.23*slots*smoothstep(.91,.962,rAxis)*nearRoad;
     `:''}
   `);
   if(glass||shell)s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 vv=normalize(vViewPosition);
     vec3 cand=inverseTransformDirection(reflect(-vv,normal),viewMatrix);
     vec3 skyView=mix(vec3(.135,.204,.25),vec3(.55,.715,.83),smoothstep(-.04,.62,cand.y));
     float az=dot(cand.xz,vec2(.47,.94));
     vec2 sampleAt=vec2(az*.65+coatWorld.z*.018,coatWorld.x*.012+cand.y*.125);
     vec3 field=texture2D(carMineral,sampleAt).rgb;
     float sill=.036+floor(11.*field.g)*.022;
     float estate=1.-smoothstep(sill-.018,sill+.018,cand.y);
     float stripe=(1.-smoothstep(.043,.172,abs(fract(az*9.73+coatWorld.z*.068)-.5)));
     float pane=(1.-smoothstep(.12,.34,abs(fract(cand.y*18.3)-.5)));
     vec3 skyline=mix(vec3(.062,.113,.135),vec3(.239,.193,.119),stripe*pane)*(.45+.83*field.g);
     skyline=mix(skyline,vec3(.042,.076,.083),1.-smoothstep(-.047,.03,cand.y));
     vec3 reflection=mix(skyView,skyline,estate);
     float fall=pow(1.-clamp(dot(normal,vv),0.,1.),2.27);
     float shine=pow(clamp(dot(cand,carSun),0.,1.),114.);
     reflection*=1.-.807*carNight;
     reflection+=vec3(1.,.82,.588)*shine*(1.-carNight);
     reflection+=carNight*(stripe*pane*estate*.058)*vec3(.984,.675,.379);
     ${glass?`
       outgoingLight=outgoingLight*.344+reflection*(.34+.75*fall);
       diffuseColor.a=clamp(.393+.264*fall,.35,.66);
     `:`
       float crease=1.-smoothstep(.0,.063,abs(coatLocal.y-${suv?'.93':'.74'}));
       float skirtShade=smoothstep(.07,.68,coatLocal.y);
       outgoingLight*=.762+.154*skirtShade;
       outgoingLight+=reflection*(.088+.299*fall+.083*crease)*(1.-.56*lower);
       outgoingLight+=.014*diffuseColor.rgb*skirtShade;
     `}
     #include <opaque_fragment>`);
 };
 m.needsUpdate=true;
}
// Re-profile only the original outer trim shell. The moving rig, occupancy,
// camera, steering, brake and wheel nodes keep their original identities.
function contourTrim(mesh,s){
 const g=mesh.geometry;if(g.userData.reprofiled)return;
 const p=g.attributes.position,light=/HeadLED/.test(mesh.material.name),trim=/Trim/.test(mesh.material.name);
 if(!light&&!trim)return;g.userData.reprofiled=true;
 const L=s?2.36:2.26;
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),depth=Math.min(1,Math.max(0,(Math.abs(z)-L+.392)/.335));
   if(light){
     p.setY(i,(p.getY(i)-(s?.92:.72))*.52+(s?.932:.735));
     p.setZ(i,z+.093+.169*Math.pow(Math.abs(x)/.9,3));
   }else if(depth>0&&z<0){
     const lateral=Math.pow(Math.min(1,Math.abs(x)/.916),3);
     p.setZ(i,z-Math.sign(z)*depth*(lateral*.103+.039));
     p.setX(i,x*(1.-.043*depth));
   }
 }
 p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();
}
function localDetail(s){
 const b=builder(),{box,geo,rod,cyl}=b;
 const body=s?.986:.932,r=s?.38:.33,z=s?1.44:1.36,front=s?-2.413:-2.299;
 const dark=0x192229,velvet=0x293238,alloy=0xa9b3b4,bright=0xdde1da;
 // Continuous rolled bumper, slotted intake and tapered corner lamp bowls.
 const arc=(x)=>front-.013+.128*Math.pow(Math.abs(x)/(s?.956:.905),3.58);
 const profile=(xmin,xmax,Z,y,height,rise,color,n=13)=>{
   const pts=[],faces=[];
   for(let i=0;i<=n;i++){
     const t=i/n,x=xmin+(xmax-xmin)*t,z=arc(x)+Z;
     const corner=Math.pow(Math.abs(x)/.948,3.1),dy=corner*rise,h=height*(1.-.33*corner);
     pts.push(x,y+dy-h,z+.017,x,y+dy+.003,z-.019,x,y+dy+h,z+.009);
     if(i){const j=i*3;for(let k=0;k<2;k++){
       const p=j+k;faces.push(p-3,p-2,p,p-2,p+1,p);
     }}
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(faces);g.computeVertexNormals();geo(g,color);
 };
 const bumper=s?.937:.894;
 profile(-bumper,bumper,.024,s?.576:.462,s?.222:.186,.045,0x303a46,24);
 profile(-bumper,bumper,.011,s?.379:.315,.028,.025,0x515d64,24);
 profile(-bumper,bumper,.008,s?.701:.569,.018,.033,alloy,21);
 profile(-.484,.484,.003,s?.803:.669,.112,.036,dark,17);
 for(let k=0;k<4;k++)profile(-.483,.483,-.014,(s?.729:.595)+.043*k,.008,.04,k===3?0x738088:0x434f59,14);
 for(const side of [-1,1]){
   const cut=(a,b,o,y,e,d,col)=>profile(side===1?a:-b,side===1?b:-a,o,y,e,d,col,7);
   const Y=s?.907:.715;
   cut(.455,.903,-.005,Y,.088,.067,dark);
   cut(.474,.872,-.025,Y+.016,.047,.065,0xabc6c9);
   cut(.477,.844,-.036,Y+.043,.015,.067,0xebf9fd);
   cut(.846,.892,-.035,Y+.005,.035,.068,0xdb974d);
   cut(.578,.817,-.011,Y-.242,.049,.084,0x111d25);
   cut(.601,.80,-.025,Y-.247,.012,.089,0x8ba1aa);
   const g=side*.621;
   for(const X of [g,g+.118*side]){
      cyl(0x374651,X,Y+.019+.076*Math.pow(Math.abs(X)/.948,3.1),arc(X)-.037,.031,.023,.031,Math.PI*.5,0,10);
      cyl(0xd5edef,X,Y+.019+.076*Math.pow(Math.abs(X)/.948,3.1),arc(X)-.051,.014,.01,.014,Math.PI*.5,0,10);
   }
 }
 for(const side of [-1,1]){
   const x=side*(s?1.086:1.003);
   for(const q of [-1,1]){
     const Z=z*q;
     // A stepped rolled bead and a broken arch lip; the lower sill is not a complete circle.
     const hoop=(at,radius,d,c,n=24,arc=Math.PI*2,offset=0)=>{
       const g=new T.TorusGeometry(radius,d,4,n,arc).rotateZ(offset).rotateY(Math.PI*.5).translate(at,r,Z);
       geo(g,c);
     };
     hoop(x,r*.958,.013,0x25292c);hoop(x+side*.003,r*.813,.006,0x44494b);
     hoop(x+side*.012,r*.659,.011,alloy);
     hoop(side*(body+.014),r*1.073,.026,dark,19,3.29,-.071);
     hoop(side*(body+.023),r*1.117,.009,0x606873,19,3.12,.011);
     for(let j=0;j<5;j++){
       const a=j*1.256637;
       cyl(bright,side*(body+.118),r+.045*Math.sin(a),Z+.045*Math.cos(a),.009,.009,.009,0,Math.PI*.5,6);
     }
     cyl(velvet,side*(body+.119),r,Z,.031,.014,.031,0,Math.PI*.5,10);
   }
   const a=side*(body+.015),y=s?1.076:.857;
   rod(dark,[a,y,-.845],[a,y,1.005],.02,.02,6);
   rod(alloy,[a,y+.015,-.796],[a,y+.015,1.073],.009,.009,6);
   box(0x35434a,a,s?.449:.345,.003,.058,.073,1.949);
   box(alloy,a+side*.028,s?.46:.355,.003,.014,.015,1.913);
   const mx=side*(s?1.048:.997),my=s?1.24:1.004,mz=s?-.66:-.693;
   rod(dark,[a,y+.018,mz+.061],[mx,my-.037,mz],.029,.031);
   box(0x708e9c,mx,my,mz+.079,.172,.085,.011);
   box(0xd5ddda,mx,my-.023,mz-.081,.178,.014,.011);
 }
 // Offset a front plate tray under the grille; fabricated in-world markings only.
 box(0x233543,0,s?.525:.439,front-.031,.502,.171,.028);
 box(s?0x237564:0x294c88,0,s?.525:.439,front-.049,.46,.132,.008);
 for(let i=0;i<7;i++){
   const x=(i-3)*.059,h= s?.525:.439;
   box(0xcdd4cb,x,h,front-.058,.009,.066,.002);
   box(0xcdd4cb,x+.011,h+.03*(i%2?-1:1),front-.058,.032,.009,.002);
   if(i%2)box(0xcdd4cb,x+.023,h,front-.058,.008,.066,.002);
 }
 const m=b.mesh();m.material=m.material.clone();m.material.roughness=.416;m.material.metalness=.206;
 m.name='轮缘、窗带、反射碗及中网';return m;
}
function distant(parts,material){
 const base=[];
 for(const m of parts){
   if(/Plate|Chrome/.test(m.material.name))continue;
   const g=m.geometry.clone(),n=g.attributes.position.count,colors=new Float32Array(3*n);
   const c=m.material.color.clone();
   if(/Glass|Windshield/.test(m.material.name))c.setHex(0x354753);
   if(/HeadLED/.test(m.material.name))c.setHex(0xcccfc5);
   for(let i=0;i<n;i++)c.toArray(colors,i*3);
   g.setAttribute('color',new T.BufferAttribute(colors,3));base.push(g);
 }
 const geo=mergeGeometries(base);for(const g of base)g.dispose();
 const mesh=new T.Mesh(geo,material);mesh.name='远距合批车身';return mesh;
}
export function automotive(o,stats,show,mineral){
 const {world}=o,sky={value:new T.Vector3(0,1,0)},night={value:0};
 const rigs=[],fine=new Map(),far=new Map(),farMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.56,metalness:.09});
 const spot=new T.Vector3();
 stats.fleet={loaded:0,models:0,near:0,far:0};
 show.push((cam,f,k)=>{
   sky.value.copy(world.sunLight.position).normalize();night.value=world.mode==='night'?1:world.mode==='sunset'?.34:0;
   let close=0,count=0;
   for(const rig of rigs){
     if(!rig.c.root.visible)continue;
     const d=spot.setFromMatrixPosition(rig.c.root.matrixWorld).distanceToSquared(cam);
     const swap=rig.isFar?(k<1?49:80):(k<1?55:88),distant=d>swap*swap;
     if(distant!==rig.isFar){
       for(const m of rig.parts)m.visible=!distant;
       rig.far.visible=distant;rig.isFar=distant;
     }
     rig.micro.visible=d<(k<1?15*15:31*31);
     if(rig.micro.visible)close++;
     if(distant)count++;
   }
   stats.fleet.near=close;stats.fleet.far=count;
 });
 return c=>{
   const parts=c.root.children.filter(m=>m.isMesh&&m.material?.isMeshStandardMaterial&&/^(CarPaint|BlackTrim|Windshield|Chrome|HeadLED|PlateGuiP|AlloyRim|TireRubber|SuvPaint|SuvTrim|SuvGlass|SuvChrome|PlateEV|SuvHeadLED|SuvRim|SuvTire)$/.test(m.material.name));
   if(!parts.length)return;
   for(const m of parts){contourTrim(m,c.suv);coat(m.material,c.suv,mineral,sky,night);}
   if(!fine.has(c.suv))fine.set(c.suv,localDetail(c.suv));
   const micro=fine.get(c.suv).clone();c.details.add(micro);
   let key=(c.suv?'V':'C')+c.color;
   if(!far.has(key))far.set(key,distant(parts,farMat));
   const farShell=far.get(key).clone();farShell.visible=false;c.root.add(farShell);
   rigs.push({c,parts,micro,far:farShell,isFar:false});
   stats.fleet.loaded=rigs.length;stats.fleet.models=far.size;
 };
}

