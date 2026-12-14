import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {cluster} from './streetscape.js';

// Local reference set: 01/04/12 tidal bay, 02 park, 03 walkway, 07/08 street, 10 bridge.
// All additions are illustrative architectural and landscape detail, not measurements.
function waterMap(){
  const n=256,bytes=new Uint8Array(n*n*4);
  // Wrap exactly, including mip levels; no animated JS pixel buffers.
  const frequencies=[[1,7],[2,13],[-3,19],[5,11],[7,-8],[4,23],[13,17],[3,37],[9,29],[20,6],[-11,31],[17,41]];
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=(x+n*y)*4;
    let sx=0,sz=0,h=0;
    for(let k=0;k<frequencies.length;k++){
      const [p,q]=frequencies[k],t=(p*x+q*y)*Math.PI/128+k*1.33;
      const f=Math.cos(t)/Math.hypot(p,q);
      sx+=p*f;sz+=q*f;h+=Math.sin(t);
    }
    bytes[i]=T.MathUtils.clamp(128+sx*36,0,255);
    bytes[i+1]=T.MathUtils.clamp(128+sz*22,0,255);
    bytes[i+2]=T.MathUtils.clamp(128+h*23,0,255);
    bytes[i+3]=255;
  }
  const map=new T.DataTexture(bytes,n,n);map.wrapS=map.wrapT=T.RepeatWrapping;
  map.anisotropy=4;map.generateMipmaps=true;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true;return map;
}

// Shared shoreline function across both sides of the land-water boundary;
// the wet-sand pass uses the same normals as the swash on the ocean plane.
const TIDE_GLSL=/* glsl */`
    uniform sampler2D uWave,uCoast;
    uniform vec3 uLight;
    uniform float uClock,uNight,uWarm;
    // Decode both packed values before interpolation. RG8 filtering across a
    // low-byte carry creates metre-wide streaks on mobile and Metal GPUs.
    float offshore(vec2 p){
      float i=floor(p.y);
      vec2 uv=vec2((i+1024.5)/2048.,.5);
      vec2 h=vec2(65280.,255.)/31.;
      float lo=dot(texture2D(uCoast,uv).rg,h)-1024.;
      float hi=dot(texture2D(uCoast,uv+vec2(1./2048.,0.)).rg,h)-1024.;
      return mix(lo,hi,fract(p.y))-p.x;
    }
    float tidalBend(vec2 p){
      float shore=texture2D(uWave,p/15.+vec2(-.016,.009)*uClock).b;
      return 1.22+.41*sin(.83*uClock+.26*p.y+.53*sin(p.y*.49))
        +.25*sin(.57*p.y+uClock*.92)+.141*sin(p.y*1.49+uClock*1.35)+.69*(shore-.5);
    }
    vec3 surge(vec3 pos,float depth){
      vec2 p=pos.xz;
      vec3 v=normalize(cameraPosition-pos);
      float d=length(cameraPosition-pos);
      float t=uClock;
      mat2 turn=mat2(.78,.626,-.626,.78);
      vec3 a=texture2D(uWave,p/49.+vec2(t*.004,-t*.009)).rgb-.5;
      vec3 b=texture2D(uWave,turn*p/16.+vec2(-t*.007,t*.021)+a.xy*.024).rgb-.5;
      vec3 c=texture2D(uWave,turn*turn*p/5.4+vec2(.011,-.035)*t+b.xy*.021).rgb-.5;
      vec3 micro=texture2D(uWave,p/2.67+vec2(t*.016,-t*.041)+c.xy*.039).rgb-.5;
      float z=depth+a.z*.22+b.z*.18+c.z*.14+micro.z*.08;
      vec2 chop=(a.xy*.14+turn*b.xy*.135+c.xy*.135+micro.xy*.087);
      chop.x+=.036*(1.-smoothstep(.08,.37,abs(z-.12)));
      vec3 n=normalize(vec3(chop.x,1.,chop.y));
      vec3 refl=reflect(-v,n);
      float f=pow(1.-clamp(dot(n,v),0.,1.),3.9);
      float q=clamp(dot(refl,uLight),0.,1.);
      vec3 sky=mix(vec3(.37,.59,.73),vec3(.85,.49,.256),uWarm);
      vec3 sand=mix(vec3(.187,.168,.135),vec3(.182,.15,.112),uWarm);
      vec3 shallow=mix(vec3(.031,.171,.163),vec3(.064,.130,.116),uWarm);
      vec3 ocean=mix(sand,shallow,smoothstep(-.08,2.36,z+.28*b.z));
      ocean*=.90+.19*a.z+.13*b.z+.09*c.z;
      float mirror=smoothstep(-.11,.22,refl.y);
      vec3 col=mix(ocean,sky,(.313*f+.078)*(.41+mirror));
      col=mix(col,vec3(.006,.018,.033)+f*vec3(.017,.046,.092),uNight);
      vec3 gold=mix(vec3(1.,.95,.85),vec3(1.,.56,.24),uWarm);
      col+=gold*(1.-.94*uNight)*(.083*pow(q,32.)+.38*pow(q,372.)+.89*pow(q,1830.));
      // A narrow advancing edge, torn into little fingers and islands by backwash.
      float silt=clamp(.42+.64*b.z+.68*c.z+.59*micro.y,.0,1.);
      float lip=1.-smoothstep(.009,.087+.099*silt,abs(z-.053));
      float film=(1.-smoothstep(.02,.64,abs(z-.15)))*smoothstep(.49,.81,silt);
      float foam=min(.67,lip*(.023+.62*smoothstep(.29,.64,silt))+film*.54);
      col=mix(col,vec3(.81,.91,.88)*(1.-uNight*.91),foam);
      return mix(col,mix(sky,vec3(.018,.034,.088),uNight),smoothstep(350.,1850.,d)*.65);
    }
`;
export function sea(scene,walk,sun){
  const layout=new Uint8Array(2048*4);
  // 1-D coastline lookup masks shore wash at exactly the same locations as walk.sample().
  for(let i=0;i<2048;i++){
    const z=i-1024,x=walk.shoreX(Math.min(840.99,Math.max(-706.49,z)));
    const a=Math.round(((Number.isFinite(x)?x:-1024)+1024)*31);
    layout[4*i]=a>>8;layout[4*i+1]=a&255;layout[4*i+2]=Math.round(walk.beachWidth(z)*7.5);
  }
  const shore=new T.DataTexture(layout,2048,1);shore.minFilter=shore.magFilter=T.LinearFilter;shore.needsUpdate=true;
  const clock={value:0},night={value:0},warm={value:1},wave={value:waterMap()};
  const uniforms={uWave:wave,uClock:clock,uCoast:{value:shore},uLight:{value:new T.Vector3()},uNight:night,uWarm:warm};
  const geo=new T.PlaneGeometry(9200,9200).rotateX(-Math.PI/2).translate(0,-1.4,0);
  const water=new T.ShaderMaterial({uniforms,vertexShader:`
    varying vec3 vSea;
    void main(){vSea=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,fragmentShader:`
    varying vec3 vSea;
    ${TIDE_GLSL}
    void main(){
      float depth=offshore(vSea.xz);
      // Leave the full water plane intact behind the swash, including MSAA samples.
      gl_FragColor=vec4(surge(vSea,depth+tidalBend(vSea.xz)),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  const sheet=new T.Mesh(geo,water);scene.add(sheet);
  const ridges=[];
  for(let j=0;j<3;j++){
    const p=[],cols=[],idx=[];
    // OSM does not contain western terrain elevations. Layered low ridge silhouettes
    // convey the enclosed bay in the source photos, not a surveyed far shoreline.
    for(let i=0;i<=270;i++){
      const z=i*16-2210, x=-1090-j*385+112*Math.sin(z*.0037+j);
      const h=9+12*j+3*Math.sin(z*.0214)+2*Math.cos(z*.0189)+2*Math.cos(.127*z)+Math.max(0,33*Math.sin(.008*z+j*1.7)+24*Math.sin(.002*z-j)+10*Math.sin(.028*z-j)+2*Math.sin(.15*z));
      p.push(x,-4,z,x-95,h,z);
      const tint=.71+j*.12,cap=.90+.04*Math.sin(.033*z);cols.push(tint,tint,tint,cap,cap,cap);
      if(i){const k=i*2;idx.push(k-2,k-1,k,k,k-1,k+1);}
    }
    const g=new T.BufferGeometry();g.setIndex(idx);
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(cols,3));
    const m=new T.MeshBasicMaterial({vertexColors:true,fog:false,side:T.DoubleSide});ridges.push(m);scene.add(new T.Mesh(g,m));
  }
  return {uniforms,sheet,shared:TIDE_GLSL,update(t){clock.value=t;},mode(m){
    uniforms.uLight.value.copy(sun.position).normalize();
    if(m==='sunset')uniforms.uLight.value.set(-.71,.145,.696).normalize();
    warm.value=m==='sunset'?1:0;night.value=m==='night'?1:0;
    ridges.forEach((mat,i)=>mat.color.setHex((m==='night'?[0x101c30,0x182842,0x1b2c45]:m==='day'?[0x617e8b,0x809ca9,0xa0b3bf]:[0x786762,0xad8980,0xceb3a1])[i]));
  }};
}
export function wetEdge(material,uniforms){
  material.polygonOffset=false;
  material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,uniforms);
    s.vertexShader='varying vec3 vBeach;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBeach=position;');
    s.fragmentShader='varying vec3 vBeach;\n'+TIDE_GLSL+s.fragmentShader
    .replace('#include <color_fragment>',`#include <color_fragment>
      float edge=-offshore(vBeach.xz);
      float grit=texture2D(uWave,vBeach.xz/18.).b-.5;
      float wet=1.-smoothstep(3.,8.,edge+grit*.79+.61*sin(vBeach.z*.59));
      float tidepool=texture2D(uWave,mat2(.011,.001,-.003,.021)*vBeach.xz).b;
      float ochre=smoothstep(.29,.66,tidepool+.14*sin(vBeach.z*.092));
      float grass=smoothstep(16.,31.,edge+7.*grit)*smoothstep(.32,.71,tidepool);
      float wash=tidalBend(vBeach.xz)-edge;
      float wall=1.-smoothstep(0.,1.4,34.-edge);
      float fleck=texture2D(uWave,vBeach.xz/2.3).r;
      diffuseColor.rgb*=mix(vec3(.95,.90,.75),vec3(.71,.63,.44),ochre);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.52,.74,.33),grass);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.47,.55,.60),wet)*(1.-.31*wall)*(.97+.15*grit+.13*fleck);
    `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,.36+.23*abs(grit),wet);
    `).replace('#include <opaque_fragment>',`
      if(wash>-.56){
        float lens=1.-smoothstep(.09,.53,-wash);
        vec3 tide=surge(vec3(vBeach.x,-1.4,vBeach.z),wash);
        outgoingLight=mix(outgoingLight,tide,lens);
      }
      #include <opaque_fragment>
    `);
  };
}

// Compact static mesh packs. No per-frame mesh rebuilds or per-balcony draw calls.
function kit(parent) {
  const geos=[];
  function put(g,c,x=0,y=0,z=0,ry=0,rz=0){
    g.rotateZ(rz).rotateY(ry).translate(x,y,z);
    const count=g.attributes.position.count,colors=new Float32Array(count*3),tint=new T.Color(c);
    for(let i=0;i<count;i++)tint.toArray(colors,i*3);
    g.setAttribute('color',new T.BufferAttribute(colors,3));geos.push(g);
  }
  function box(x,y,z,w,h,l,c,ry=0,rz=0){put(new T.BoxGeometry(w,h,l),c,x,y,z,ry,rz);}
  function rod(x,y,z,r,h,c){put(new T.CylinderGeometry(r,r,h,8),c,x,y,z);}
  function pipe(pts,r,c,n=12){
    put(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),n,r,8,false),c);
  }
  function end(opts={}){
    const g=mergeGeometries(geos,false);
    geos.forEach(g=>g.dispose());
    const mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.7,...opts}));
    parent.add(mesh);return mesh;
  }
  return {box,rod,pipe,end,put};
}
export function spans(foot,arch){
  const strut=kit(arch),bridge=kit(foot),blue=kit(foot);
  const {rod,box,pipe}=strut;
  const steel=0x62747b, zinc=0xbac4c8, white=0xf2f3ef, iron=0x384755;
  const rib=[],lip=[];
  for(const s of [-1,1]){
    for(const m of [-28,0,28]){
      // Exact continuous parabola replaces the conspicuous cylinder joints in the exported GLB.
      const arc=Array.from({length:49},(_,i)=>{
        const u=i/24-1;return [s*13.8,.2+15.8*(1-u*u),m+u*13.8];
      });
      const spine=new T.CatmullRomCurve3(arc.map(a=>new T.Vector3(...a)));
      rib.push(new T.TubeGeometry(spine,56,.483,14,false));
      const thin=arc.map(([x,y,z])=>new T.Vector3(x-s*.446,y-.08,z));
      lip.push(new T.TubeGeometry(new T.CatmullRomCurve3(thin),52,.043,6,false));
      for(let k=-4;k<=4;k++){
        const z=m+2.76*k,y=.2+15.8*(1-k*k/25);
        for(const end of [1.3,y-.58]){
          rod(13.8*s,end,z,.108,.42,steel);
          rod(13.8*s,end-.17,z,.13,.064,zinc);
          rod(13.8*s,end+.17,z,.13,.064,zinc);
        }
        box(13.8*s,1.05,z,.48,.68,.37,white);
        for(const offset of [-.11,.11])rod(13.8*s+offset,1.43,z,.04,.12,iron);
      }
    }
    for(const z of [-42,-14,14,42]){
      box(s*13.75,1.59,z,1.66,.16,2.4,steel);
      for(const d of [-.91,.91]){
        box(s*13.75,1.78,z+d,1.46,.3,.25,zinc);
        for(const r of [-.57,-.27,.27,.57])rod(s*13.75+r,1.99,z+d,.055,.14,iron);
      }
      box(s*12.81,.78,z,.11,.77,1.16,iron);
      for(const d of [-.34,0,.34])box(s*12.735,.75,z+d,.052,.68,.16,0xf5c545,0,0);
    }
    // Blue-and-white crash barriers with recessed shadow line, reflectors and paired anchor rails.
    for(const [x,y,c] of [[12.85,.41,0x274761],[12.91,.89,0x3b6483],[13.05,1.22,0xf4f5ea],[14.36,.45,0xeadede],[17.21,1.96,0xe7ebea]]){
      box(s*x,y,0,.096,.08,88,c);
    }
    for(let i=-43;i<=43;i+=2){
      box(s*13.06,1.1,i,.095,.25,.085,steel);
      box(s*14.08,.39,i,.21,.025,.84,0xf7eedd);
      for(const d of [-.39,.39])rod(17.21*s,1.48,i+d,.026,.94,steel);
    }
    // Standard-inspired forked light poles outside the motor lanes.
    for(const z of [-39,-14,14,39]){
      rod(14.39*s,4.42,z,.092,8.5,0xa4b1b7);rod(14.39*s,1.04,z,.19,1.62,zinc);
      for(const q of [-1,1]){
        pipe([[14.39*s,7.41,z],[14.16*s,8.47,z+q*.31],[13.52*s,8.96,z+q*1.18],[12.81*s,9.12,z+q*1.9]],.062,zinc,7);
        box(12.68*s,9.1,z+q*1.98,.71,.12,.31,steel);
        box(12.68*s,9.018,z+q*1.98,.58,.052,.25,0xffe2b8);
      }
    }
    for(const d of [-1,1]){
      const z=d*44;
      for(const o of [0,.13,.32])box(s*6.82,.261,z+d*o,11.9,.019,.047,iron);
      box(s*13.12,.76,z,.47,.95,.40,0xe9edef);
      box(s*12.93,.81,z+d*.3,.22,.74,.09,0x3265a2);
    }
  }
  // Centre parapet and non-reflective joint recesses hide the road-green seam below.
  box(0,.395,0,2.85,.17,88,0x969b9b);
  box(0,.67,0,.57,.57,88,0xa6b2b7);box(0,.99,0,.62,.09,88,white);
  for(let i=-43;i<=43;i+=2.6){
    box(0,1.11,i,.16,.2,.09,steel);box(0,1.23,i,.17,.09,.13,0xe0b156);
  }
  const pack=(arr,color)=>{const m=new T.Mesh(mergeGeometries(arr,false),new T.MeshStandardMaterial({color,metalness:.10,roughness:.49}));arch.add(m);arr.forEach(g=>g.dispose());};
  pack(rib,0xf6f6ec);pack(lip,0xb5cddd);
  strut.end({roughness:.54,metalness:.135});
  // Clipped arc casings end at deck level. Reference 03 shows a blue luminaire inside each ring.
  const rings=kit(foot);
  for(let j=0;j<14;j++){
    const x=-16.9+j*2.6;
    const radial=r=>Array.from({length:39},(_,i)=>{
      const a=-.35+(Math.PI+.70)*i/38;
      return [x,7.35+r*Math.sin(a),r*Math.cos(a)];
    });
    rings.pipe(radial(2.62),.167,0x45648b,46);
    blue.pipe(radial(2.451),.038,0x95caff,46);
    for(const s of [-1,1]){
      bridge.box(x,6.54,s*2.33,.52,.34,.67,0x627889);
      bridge.box(x,6.69,s*2.36,.36,.076,.46,0xd6dbe1);
      bridge.box(x,6.15,s*2.255,.21,.48,.13,0xadb8c4);
    }
  }
  const ringMat=rings.end({roughness:.45,metalness:.24}).material;
  for(const s of [-1,1]){
    blue.box(0,6.65,s*2.01,37.75,.037,.041,0x92b8ff);
    blue.box(0,5.73,s*2.274,38,.024,.026,0x91bdff);
    for(const y of [6.85,7.16,7.31,7.58])bridge.box(0,y,s*2.055,38,.026,.046,zinc);
    for(const x of [-18.2,0,18.2]){
      bridge.box(x,5.28,s*1.32,1.15,.25,1.24,steel);
      bridge.box(x,4.8,s*1.32,1,.064,1,0x566979);
      for(const y of [1.56,2.87,4.21])bridge.rod(x,y,s*1.30,.438,.038,0x939996);
    }
    // Stair outline, individual treads and open side rails instead of a solid tilted panel.
    const x=s*19.6;
    // Extend the playable deck to the top tread. Leave the entire stair mouth open.
    bridge.box(s*19.76,6.392,0,2.17,.202,4.045,0xafb4b4);
    for(const y of [6.66,7.11,7.56]){
      bridge.box(s*20.78,y,0,.064,.067,4.06,zinc);
      bridge.box(s*19.86,y,-2.015,1.97,.067,.074,zinc);
    }
    for(const z of [-2,0,2])bridge.rod(s*20.78,7.05,z,.045,1.18,zinc);
    // The landing sits on its own low island, within the collider's 3.2 m
    // clear width. Stop the steps short of the adjacent service lane.
    bridge.box(x,.193,6.51,2.82,.078,13.58,0xb6b0a5);
    for(const a of [-1.34,1.34]){
      bridge.box(x+a,.258,6.59,.136,.102,13.45,0xd4d2c7);
      for(let j=0;j<13;j++)bridge.box(x+a,.309,j+.2,.138,.009,.028,0x686261);
    }
    for(let k=-7;k<=7;k++)bridge.box(x+k*.139,.247,13.01,.099,.026,.367,0xd1ab54);
    bridge.rod(x,1.67,7.26,.238,3.04,zinc);
    for(const d of [-.89,.89])bridge.put(new T.BoxGeometry(.174,.24,12.18).rotateX(.5173),steel,x+d,3.13,7.297);
    for(let k=0;k<34;k++){
      const z=2.05+k*.318,y=6.30-k*.181;
      bridge.box(x,y,z,2.28,.189,.325,0xafb3b5);
      bridge.box(x,y+.088,z+.132,2.24,.018,.041,0xebd28b);
      if(k%3===0)for(const dx of [-1.05,1.05])bridge.rod(x+dx,y+.58,z,.037,1.15,zinc);
    }
    for(const dx of [-1.05,1.05])for(const dh of [.37,.74,1.14]){
      bridge.pipe([[x+dx,6.3+dh,2.05],[x+dx,3.314+dh,7.297],[x+dx,.327+dh,12.544]],.035,steel,3);
    }
  }
  for(let x=-17;x<18;x+=1.5){
    bridge.box(x,5.59,0,.076,.09,4.31,0x81919b);
    bridge.box(x,6.498,0,.019,.009,4.06,0x536177);
  }
  const frameMat=bridge.end({roughness:.63}).material;
  const blueMat=blue.end({emissive:0x185aff,emissiveIntensity:1.3}).material;
  return viaductLights(foot,ringMat,blueMat,frameMat);
}


// A bay-sized draw call is surprisingly expensive on a phone even if all of
// its trees are behind the camera. Share meshes, culling at a street-block scale.
export function treeBlocks(scene,stems,tops){
  // Compact just the visible instances. The same four draws as V3, but no
  // geometry overdraw from the thousands of trees behind or far off-axis.
  const clusters=new Map(), xf=new T.Matrix4(), p=new T.Vector3();
  for(let i=0;i<stems.count;i++){
    stems.getMatrixAt(i,xf);p.setFromMatrixPosition(xf);
    const key=Math.floor(p.x/52)+1000*Math.floor(p.z/52);
    if(!clusters.has(key))clusters.set(key,{ids:[],box:new T.Box3()});
    const cell=clusters.get(key);cell.ids.push(i);cell.box.expandByPoint(p);
  }
  for(const cell of clusters.values()){
    cell.box.min.add(new T.Vector3(-9,-1,-9));
    cell.box.max.add(new T.Vector3(9,21,9));
  }
  const full=stems.instanceMatrix.array.slice(),tint=tops.instanceColor?.array.slice();
  const clip=new T.Frustum(),prev=scene.onBeforeRender,modelView=new T.Matrix4();
  const active=new Int32Array(stems.count);active.fill(-1);
  stems.frustumCulled=tops.frustumCulled=false;
  scene.onBeforeRender=function(renderer,scene,camera,...rest){
    prev.call(this,renderer,scene,camera,...rest);
    clip.setFromProjectionMatrix(modelView.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    let n=0,dirty=false;
    for(const {ids,box} of clusters.values()){
      if(!clip.intersectsBox(box))continue;
      for(const id of ids){
        if(active[n]!==id){
          dirty=true;active[n]=id;
          for(let a=0;a<16;a++)stems.instanceMatrix.array[16*n+a]=tops.instanceMatrix.array[16*n+a]=full[16*id+a];
          if(tint)for(let a=0;a<3;a++)tops.instanceColor.array[3*n+a]=tint[3*id+a];
        }
        n++;
      }
    }
    stems.count=tops.count=n;
    if(dirty){
      stems.instanceMatrix.needsUpdate=tops.instanceMatrix.needsUpdate=true;
      if(tint)tops.instanceColor.needsUpdate=true;
    }
  };
  scene.add(stems,tops);
}

// Keep the broad silhouettes of the derived OSM blocks. Actual geometry for
// projecting balconies near the avenue; a matching recess shader everywhere else.
export function elevations(scene,axis,mats,uniforms){
  const cells=new Map(),unit=new T.BoxGeometry(),stone=new T.MeshStandardMaterial({roughness:.66});
  const xf=new T.Object3D(),col=new T.Color();
  mats.forEach((m,i)=>{
    m.bumpScale=.09;
    if(i===5)for(const t of [m.map,m.emissiveMap,m.bumpMap])t.repeat.y=25.6/5.8;
    m.onBeforeCompile=s=>{
      Object.assign(s.uniforms,uniforms);
      s.fragmentShader='uniform vec2 uGrid; uniform float uNight,uWarm;\n'+s.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\n'+
        'vec2 cell=fract(vMapUv*uGrid); float edge=min(.34-abs(cell.x-.5),.34-abs(cell.y-.46));\n'+
        'float windowMask=smoothstep(.001,.025,edge); float ledge=smoothstep(.4,.88,cell.y)*(1.-smoothstep(.85,.89,cell.y));\n'+
        'diffuseColor.rgb*=1.-ledge*.36-windowMask*(.26*(1.-smoothstep(.0,.11,edge)));')
      .replace('#include <opaque_fragment>',
        'vec3 gaze=normalize(vViewPosition);vec3 refl=reflect(-gaze,normal);\n'+
        'float horizon=smoothstep(-.15,.48,refl.y); float pane=fract(vMapUv.x*uGrid.x*2.);\n'+
        'float glass=windowMask*(.11+.43*pow(1.-abs(dot(gaze,normal)),3.)+.05*step(.52,pane));\n'+
        'vec3 sky=mix(vec3(.11,.25,.39),vec3(.306,.245,.193),uWarm);\n'+
        'outgoingLight+=sky*glass*(.28+.72*horizon)*(1.-.88*uNight);\n#include <opaque_fragment>');
      s.uniforms.uGrid={value:new T.Vector2([6,6,7,6,8,4][i],[8,8,8,8,10,2][i])};
    };
  });
  function facade(b,h,style){
    if(h<15||style===4)return;
    const pts=b.pts;
    const c=pts.reduce(([a,q],[x,z])=>[a+x/pts.length,q+z/pts.length],[0,0]);
    if(c[1]<-655||c[1]>867||Math.abs(c[0]-axis(c[1]))>195)return;
    let area=0;
    pts.forEach(([x,z],i)=>{const [X,Z]=pts[(i+1)%pts.length];area+=x*Z-X*z;});
    const sign=Math.sign(area),tone=[0xe2c7a1,0xd9b389,0xe1e0db,0xd49e7a][style];
    const spacing=22/(style===2?7:6);
    pts.forEach(([x,z],i)=>{
      const [X,Z]=pts[(i+1)%pts.length],L=Math.hypot(X-x,Z-z);
      if(L<4.1)return;
      const u=(X-x)/L,v=(Z-z)/L,nx=v*sign,nz=-u*sign, mid=(z+Z)*.5;
      if((axis(mid)-(x+X)*.5)*nx<.5||Math.abs(nx)<.22)return;
      const byZ=Math.abs(v)>Math.abs(u),q=byZ?z:x,r=byZ?Z:X;
      const step=Math.abs((r-q)/L),angle=Math.atan2(-v,u);
      const key=Math.floor((x+X)/206)+Math.floor(mid/103)*1000;
      if(!cells.has(key))cells.set(key,[]);
      const items=cells.get(key);
      const place=(a,y,d,w,ht,depth,tint)=>{
        xf.position.set(x+a*u+d*nx,y,z+a*v+d*nz);xf.scale.set(w,ht,depth);xf.rotation.y=angle;xf.updateMatrix();
        items.push([xf.matrix.clone(),tint]);
      };
      const lo=h>=22?6.45:0,hi=h>=44?h*.82:h;
      if(L>7){
        for(const a of [.19,L-.19])place(a,(lo+hi)*.5,.12,.37,hi-lo,.31,tone);
        place(L/2,hi-.26,.24,L,.32,.73,tone);
      }
      if(L>9.5&&h>34&&Math.abs((x+X)*.5-axis(mid))<189){
        const band=style===2?0x3e565e:0x48515a,tint=style===2?0xede7d9:0xe3c097;
        const w=Math.min(3.37,L*.216),col=L*(b.id%2?.23:.75);
        place(col,(lo+hi)*.5,.206,w,hi-lo,.42,band);
        for(const d of [-1,1])place(col+d*(w*.5+.12),(lo+hi)*.5,.274,.25,hi-lo,.52,tint);
        for(let j=lo+.71;j<hi-.73;j+=3.20){
          place(col,j,.42,w+.067,.112,.114,0x828e93);
          place(col,j+.89,.43,.069,1.68,.098,0x788787);
        }
      }
      for(let k=Math.ceil(Math.min(q,r)/spacing);(k+1)*spacing<Math.max(q,r);k++){
        const a=((k+.5)*spacing-q)/(r-q)*L,w=spacing/step;
        if((k+b.id)%3===0){
          place(a,(lo+hi)/2,.095,.057,hi-lo,.22,0x50616a);
          continue;
        }
        for(let j=h>=22?2:0;j*3.2+2.9<hi;j++){
          const y=j*3.2+.36;
          const fancy=Math.abs((x+X)*.5-axis(mid))<142;
          place(a,y,.42,w*.81,.16,.98,tone);
          place(a,y+.23,.79,w*.76,.31,.11,0x756556);
          place(a,y+1.0,.86,w*.77,.061,.074,0x443e3b);
          for(const o of [-.37,.37])place(a+o*w,y+.56,.86,.062,.95,.075,0x483f3e);
          if(fancy){
            place(a,y+.58,.88,w*.74,.052,.06,0x453933);
            place(a,y+.76,.88,.052,.47,.07,0x4f4442);
            if((j*11+k*5+Math.abs(b.id))%7===0)place(a+.48,y+.67,.90,1,.60,.08,[0x9d7c60,0x6a9c91,0x879bac,0xf0d7b3][j%4]);
          }
        }
      }
    });
  }
  function bake(){
    for(const items of cells.values()){
      if(!items.length)continue;
      const m=new T.InstancedMesh(unit,stone,items.length);
      items.forEach(([xf,t],i)=>{m.setMatrixAt(i,xf);m.setColorAt(i,col.setHex(t));});
      m.computeBoundingSphere();const center=m.boundingSphere.center.clone();
      const lod=new T.LOD();lod.position.copy(center);m.position.copy(center).negate();
      lod.addLevel(m,0);lod.addLevel(new T.Group(),278,.07);
      lod.name='阳光海岸 · 近景阳台';scene.add(lod);
    }
    cells.clear();
  }
  return {facade,bake};
}

// Handmade shopfront cladding and street props, based on reference 08.
// This layer is cosmetic. It does not add any solids, alter doorways, or touch
// the two furnished interiors.
export function arcade(group){
  const a=kit(group),{box,pipe,rod,put}=a;
  const bronze=0x54453d,black=0x303941,pale=0xe9d7b6,grey=0x839099;
  function canvas(w,h,draw){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);
    t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;
  }
  let bareTiles;
  const floor=canvas(512,2048,(p,W,H)=>{
    // The centre opening is asphalt, not an extension of the shop tiles.
    p.fillStyle='#6e6259';p.fillRect(0,0,W,H);
    for(let y=0;y<48;y++)for(let x=0;x<11;x++){
      let k=13*Math.sin(x*29+y*167.13);
      p.fillStyle='rgb('+(181+k)+','+(151+k)+','+(117+k)+')';
      p.fillRect(x*W/11,y*H/48,W/11-1.5,H/48-1.6);
      p.fillStyle='#edd9b173';p.fillRect(x*W/11,y*H/48,W/11,1);
    }
    for(let i=1;i<35000;i++){
      p.fillStyle=i%2?'#30384017':'#fffcdc18';p.fillRect(i*155.31%W,i*i*28.37%H,1.5,1.5);
    }
    for(const z of [6.55,-7.5,15]){
      p.save();p.translate(W,(z+1)/22*H+H/2);p.scale(1,z===15?1.06:1);
      const grad=p.createLinearGradient(-340,0,0,0);
      grad.addColorStop(0,'#14213500');grad.addColorStop(.24,'#16233464');grad.addColorStop(.83,'#14223583');grad.addColorStop(1,'#142434ca');
      p.fillStyle=grad;p.fillRect(-340,-355,340,710);p.restore();
    }
    bareTiles=document.createElement('canvas');bareTiles.width=W;bareTiles.height=H;
    bareTiles.getContext('2d').drawImage(p.canvas,0,0);
    for(const [x,z,size] of [[-2.35,3.2,.54],[-2.35,6.5,.54],[-2.35,9.8,.54],...Array.from({length:4},(_,i)=>[-1.4,-4.8-1.15*i,1.34])]){
      const X=W+x*W/4.5,Z=(z+1)/22*H+H/2;
      p.save();p.translate(X,Z);p.scale(size,size*.59);
      const grad=p.createRadialGradient(0,0,4,0,0,90);
      grad.addColorStop(0,'#0a112abc');grad.addColorStop(1,'#0a112a00');
      p.fillStyle=grad;p.fillRect(-90,-90,180,180);p.restore();
    }
  });
  const paver=new T.Mesh(new T.PlaneGeometry(4.48,22).rotateX(-Math.PI/2),new T.MeshStandardMaterial({map:floor,roughness:.73}));
  paver.position.set(-2.24,.096,-1);group.add(paver);
  const paver2=paver.clone();paver2.material=paver.material.clone();paver2.material.map=new T.CanvasTexture(bareTiles);paver2.material.map.colorSpace=T.SRGBColorSpace;paver2.material.map.anisotropy=4;
  // Use the same stone joints but do not repeat the scooters' contact
  // shadows under the noodle-bar door.
  paver2.material.map.repeat.y=.26;paver2.material.map.offset.y=.027;
  paver2.material.map.needsUpdate=true;
  paver2.scale.z=.38;paver2.position.z=14.6;group.add(paver2);
  // Separate canopy fabric, dark perimeter and visible tension members.
  for(let k=0;k<29;k++){
    const z=3.026+.248*k;
    box(-1.30,3.004,z,2.54,.029,.243,k%2?0x345484:0x2c517f,0,.08);
    box(-2.562,2.77,z,.048,.246,.247,k%2?0x244979:0x325d8f);
    box(-2.59,2.681,z,.014,.016,.239,0xe4ddc5);
  }
  for(const z of [3.2,6.5,9.8]){
    rod(-2.35,.215,z,.081,.26,grey);
    box(-2.35,2.74,z,.17,.088,.16,grey);
    box(-1.92,2.62,z,.98,.043,.048,grey,0,.52);
  }
  for(const z of [4.65,8.36]){
    box(-1.16,2.829,z,.28,.092,2.36,black);box(-1.16,2.77,z,.212,.024,2.17,0xffecc1);
  }
  // Split-unit condensers: twin brackets, intake slots and guards.
  for(const y of [4.6,5.3]){
    for(const z of [9.68,10.31])box(-.28,y-.293,z,.58,.052,.06,bronze);
    for(let i=0;i<9;i++)box(-.376,y+.19-.048*i,10.23,.024,.021,.23,grey);
    const fan=new T.CylinderGeometry(.242,.242,.04,20).rotateZ(Math.PI/2);
    put(fan,0x43525a,-.383,y,9.876);
    for(const r of [.079,.139,.199,.231])put(new T.TorusGeometry(r,.009,4,18).rotateY(-Math.PI/2),0xafb7bc,-.413,y,9.876);
    for(let k=0;k<4;k++)put(new T.BoxGeometry(.014,.46,.012).rotateX(k*Math.PI/4),0xb9c4c9,-.422,y,9.876);
  }
  // Rich balcony reveals, patterned side walls, sliding windows, coping and drainage.
  for(const [z,base,W,wall] of [[6.5,5.4,7.6,0xd5be9d],[-7.5,6.8,8.2,0x916b58]]){
    for(const side of [-1,1]){
      const edge=z+W/2*side;
      for(let k=0;k<3;k++){
        const y=base+1.57+k*3.14;
        for(const x of [2.14,5.88]){
          box(x,y,edge+side*.03,2.21,2.14,.12,black);
          box(x,y,edge+side*.11,2.02,1.99,.06,k%2?0x556473:0x3b505d);
          for(const a of [-.97,0,.97])box(x+a,y,edge+side*.16,.055,2.14,.07,bronze);
          box(x,y+.53,edge+side*.16,2.12,.06,.07,bronze);
          box(x,y-1.02,edge+side*.16,2.29,.12,.42,wall);
          box(x,y+1.08,edge+side*.23,2.35,.12,.58,pale);
        }
        box(4.43,y,edge+side*.08,.48,3.16,.36,wall);
        box(-.22,y+1.31,z,1.05,.11,6.66,0x836e5d);
        for(const p of [-1.8,-.6,.6,1.8])box(.018,y+.09,z+p,.09,1.99,.056,black);
        if(side===1)for(let j=0;j<2;j++){
          const q=z-2.32+(k+j)%3*1.81;
          box(-.23,y-.73,q,.38,.22,.77,0xb16d49);
          for(let f=-2;f<=2;f++)put(new T.SphereGeometry(.139,5,3).scale(1,1.8,1),f%2?0x68833d:0x3d653b,-.23,y-.53+.06*Math.sin(f*17),q+.119*f);
        }
      }
      rod(.564,base+4.6,edge+side*.18,.069,9.37,grey);
      box(4.41,base+9.69,z,9.46,.23,W+.59,bronze);
      box(4.62,base+9.99,z,8.86,.42,W+.26,wall);
      for(let j=0;j<3;j++){
        const y=1.28+j*1.41;
        box(3.12,y,edge+.015*side,6.09,.026,.048,bronze);
      }
    }
    for(const dy of [3.38,4.91])if(z>0)box(-.34,dy,z,.24,.091,7.36,bronze);
  }
  // Gatehouse window and stonework, terracotta roof ribs, reflective boom arm.
  for(let j=0;j<5;j++)box(-.166,.267+j*.194,0,.034,.022,2.68,0x847c6c);
  for(const z of [-1.18,1.18])box(-.165,1.87,z,.201,1.58,.19,pale);
  box(-.103,1.96,0,.057,.966,1.84,0x2d4552);
  for(const z of [-.98,-.34,.34,.98])box(-.14,1.95,z,.052,1.03,.047,black);
  for(const y of [1.41,2.17,2.497])box(-.168,y,0,.08,.046,2.06,bronze);
  box(-.20,1.399,0,.29,.125,2.29,pale);
  for(let i=0;i<11;i++)box(-.855,.929,-1.55+i*.285,.032,.079,.121,0xf7f1de);
  for(let k=0;k<4;k++){
    const z=-4.8-1.15*k,C=[0x30587a,0x953f39,0x383b42,0x52858a][k];
    // The original GLB's tyres were horizontal discs. These rest on the slab.
    for(const x of [-1.88,-.85]){
      put(new T.TorusGeometry(.189,.052,6,18),0x25252a,x,.334,z);
      put(new T.CylinderGeometry(.139,.139,.115,16).rotateX(Math.PI/2),grey,x,.334,z);
      put(new T.CylinderGeometry(.05,.05,.158,12).rotateX(Math.PI/2),black,x,.334,z);
    }
    put(new T.SphereGeometry(1,12,6).scale(.47,.215,.256),C,-1.02,.629,z);
    put(new T.SphereGeometry(1,12,7).scale(.245,.392,.234),C,-1.806,.816,z);
    box(-1.395,.38,z,.946,.081,.407,C);
    for(const s of [-1,1]){
      pipe([[-1.81,1.31,z+s*.248],[-1.78,1.55,z+s*.32],[-1.81,1.585,z+s*.398]],.015,grey,4);
      put(new T.SphereGeometry(1,8,4).scale(.042,.079,.117),0x232c38,-1.81,1.585,z+s*.397);
      box(-1.939,.923,z+s*.147,.135,.081,.077,0xf69745);
    }
  }
  a.end();
}

export function fascia(name,red){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=208;
  const c=canvas.getContext('2d'),g=c.createLinearGradient(0,0,0,208);
  g.addColorStop(0,red?'#b53e19':'#3879a5');g.addColorStop(.31,red?'#df562b':'#79b3ca');g.addColorStop(1,red?'#923519':'#2b6a8f');
  c.fillStyle=g;c.fillRect(0,0,1024,208);
  for(let x=0;x<1024;x+=12){c.fillStyle='#20252d2e';c.fillRect(x,0,2,208);c.fillStyle='#faf4dc23';c.fillRect(x+2,0,1,208);}
  c.textAlign='center';c.textBaseline='middle';c.font='900 109px "PingFang SC",sans-serif';
  c.shadowColor='#162434';c.shadowBlur=5;c.shadowOffsetX=2;c.shadowOffsetY=5;c.lineWidth=3;
  c.strokeStyle=red?'#ffe9cf':'#dce6e6';c.strokeText(name.split('').join(' '),512,88);
  c.fillStyle=red?'#fff6dc':'#a12e2a';c.fillText(name.split('').join(' '),512,88);
  c.shadowBlur=0;c.shadowOffsetX=0;c.shadowOffsetY=0;c.font='bold 22px "PingFang SC",sans-serif';
  c.fillStyle='#fff2d2';c.fillText(red?'日 用 百 货     ·     便 民 服 务     ·     冰 饮 零 食':'食 品 饮 料     ·     生 活 用 品',512,177);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
  // Counter-reflect only the printed lettering; the shop itself is mirrored.
  tex.repeat.x=-1;tex.offset.x=1;return tex;
}

// One programmable bath of light rather than fourteen point lights; timed to
// the bridge control circuit, not the road simulation. The deck's narrow ribs
// take a soft reflection in the same hue as the LED hoops in reference 03.
function viaductLights(foot,ringMat,blueMat,frameMat){
  const wash={value:0};
  for(const m of [ringMat,frameMat]){
    m.onBeforeCompile=s=>{
      s.uniforms.uWash=wash;
      s.fragmentShader='uniform float uWash;\n'+s.fragmentShader.replace('#include <opaque_fragment>',
        'outgoingLight+=uWash*vec3(.002,.032,.29)*(.59+.34*abs(normal.y));\n#include <opaque_fragment>');
    };
  }
  const deck=new T.MeshStandardMaterial({color:0x849299,roughness:.53});
  deck.onBeforeCompile=s=>{
    s.uniforms.uWash=wash;
    s.vertexShader='varying vec2 vPanel;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPanel=position.xz;');
    s.fragmentShader='uniform float uWash; varying vec2 vPanel;\n'+s.fragmentShader.replace('#include <opaque_fragment>',
      'float band=.5+.5*cos((vPanel.x+16.9)*2.41661);\n'+
      'float bevel=1.-smoothstep(.0,.051,abs(fract(vPanel.x*.735)-.5));\n'+
      'float seam=1.-smoothstep(.0,.032,abs(fract(vPanel.y*1.96)-.5));\n'+
      'float grain=fract(sin(dot(floor(vPanel*96.),vec2(127.1,77.7)))*43758.53);\n'+
      'float edge=pow(abs(vPanel.y)*.5,3.);float dist=abs(vPanel.x)/19.;\n'+
      'outgoingLight+=uWash*(vec3(.001,.043,.34)*(.41+band*.47+edge*.8)+vec3(.21,.072,.015)*pow(dist,9.));\n'+
      'outgoingLight*=1.-.22*bevel-.25*seam-.12*grain;\n#include <opaque_fragment>');
  };
  const slab=new T.PlaneGeometry(38.1,4).rotateX(-Math.PI/2).translate(0,6.496,0);
  foot.add(new T.Mesh(slab,deck));
  const lamps=kit(foot);
  for(const s of [-1,1]){
    for(const r of [2.236,2.284]){
      lamps.box(0,5.74,s*r,37.96,.073,.039,0x4169ff);
      lamps.box(0,6.263,s*r,37.96,.057,.036,0x4169ff);
    }
    for(const q of [-1.05,1.05]){
      lamps.pipe([[19.6*s+q,7.43,2.05],[19.6*s+q,4.454,7.297],[19.6*s+q,1.467,12.544]],.032,0x5793ee,4);
    }
  }
  const rim=lamps.end({emissive:0x1d66ff}).material;
  const glow=new T.MeshBasicMaterial({color:0x2457ff,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});
  const sections=[];
  for(let i=0;i<14;i++){
    const x=-16.9+i*2.6;
    const line=new T.CatmullRomCurve3(Array.from({length:25},(_,k)=>{
      const theta=-.32+k*(Math.PI+.64)/24;
      return new T.Vector3(x,7.35+2.48*Math.sin(theta),2.48*Math.cos(theta));
    }));
    sections.push(new T.TubeGeometry(line,32,.204,6));
  }
  const bloom=new T.Mesh(mergeGeometries(sections,false),glow);
  bloom.renderOrder=1;foot.add(bloom);
  sections.forEach(g=>g.dispose());
  return mode=>{
    const v=mode==='night'?1:mode==='sunset'?.23:0;
    wash.value=v;rim.emissiveIntensity=.02+v*1.85;blueMat.emissiveIntensity=.27+v*3.36;
    glow.opacity=v*.12;bloom.visible=v>0;
  };
}

// Cosmetic layers conform to the sand slope and existing wall and rail lines;
// the collision and acoustic surfaces continue to come exclusively from walk.
export function shoreLife(scene,w,umbrellas,sign,skiffs){
  const {shoreX,beachY}=w,detail=kit(scene),shadeLayers=[],{box,rod,pipe,put}=detail;
  const ivory=0xe8dbc2,metal=0x495969;
  const soft=document.createElement('canvas');soft.width=soft.height=128;
  const ctx=soft.getContext('2d'),radial=ctx.createRadialGradient(64,64,13,64,64,64);
  radial.addColorStop(0,'rgba(18,26,43,.66)');radial.addColorStop(.54,'rgba(18,26,43,.44)');radial.addColorStop(1,'rgba(18,26,43,0)');
  ctx.fillStyle=radial;ctx.fillRect(0,0,128,128);
  const shadow=(x,z,L,W,turn=0)=>{
    const g=new T.PlaneGeometry(L,W,4,4).rotateX(-Math.PI/2).rotateY(turn).translate(x,0,z);
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++)p.setY(i,beachY(p.getX(i)-shoreX(p.getZ(i)),34)+.014);
    shadeLayers.push(g);
  };
  const tau=Math.PI*2;
  for(const [z,c] of umbrellas){
    const x=shoreX(z)+15,y=beachY(15,34);
    shadow(x+.68,z-.63,6,5.6);
    rod(x,y+.27,z,.121,.47,0xf0e6d5);
    rod(x,y+2.03,z,.099,.13,metal);rod(x,y+2.966,z,.069,.19,ivory);
    for(let i=0;i<12;i++){
      const a=tau*i/12,b=tau/12;
      // The ribs tension twelve alternating canvas gores.
      put(new T.ConeGeometry(2.36,.78,4,2,true,a,b),i%2?ivory:c,x,y+2.51,z);
      put(new T.CylinderGeometry(2.36,2.36,.139,4,1,true,a,b),i%2?ivory:c,x,y+2.054,z);
      const u=Math.sin(a),v=Math.cos(a);
      pipe([[x,y+2.88,z],[x+u*1.21,y+2.464,z+v*1.21],[x+u*2.35,y+2.10,z+v*2.35]],.019,ivory,3);
      pipe([[x,y+1.99,z],[x+u*.52,y+2.19,z+v*.52],[x+u*1.13,y+2.491,z+v*1.13]],.023,metal,3);
    }
    for(const side of [-1,1]){
      const zc=z+side*.927;
      // Register both sides of the exact striped sunbed pair, with a low collision capsule.
      (w.loungers??=[]).push({x,y,z:zc});
      w.line([x-.66,zc],[x+.66,zc],'lounger',.315);
      shadow(x,zc,2.65,1.16);
      const oak=0x936642;
      for(const dz of [-.334,.334]){
        for(const dx of [-.71,.56])box(x+dx,y+.16,zc+dz,.076,.29,.069,oak);
        box(x,y+.239,zc+dz,1.91,.093,.067,oak);
        box(x+.691,y+.495,zc+dz,.82,.056,.06,oak,0,.659);
      }
      for(let j=-2;j<=2;j++){
        box(x-.328,y+.279,zc+j*.123,1.31,.057,.118,j%2?c:ivory);
        box(x+.648,y+.528,zc+j*.123,.793,.066,.118,j%2?c:ivory,0,.659);
      }
      box(x+.802,y+.736,zc,.189,.122,.589,ivory,0,.659);
    }
  }
  // Riveted steel posts, two guard heights, life rings and stair edging.
  for(const r of w.ramps){
    const run=34-r.start,H=beachY(r.start,34),rise=-.19-H,phi=Math.atan2(rise,run);
    for(const side of [-1,1]){
      const z=r.z+r.half*side,x=shoreX(z)+r.start,nb=Math.ceil(run/2.5);
      for(let j=0;j<=nb;j++){
        const k=j/nb;
        box(x+run*k,H+rise*k+.033,z,.171,.07,.137,metal);
        box(x+run*k,H+rise*k+.822,z,.114,.118,.122,0xc4cecf);
      }
      for(let i=0;i<3;i++)box(x+run*.5,H+rise*.5+.21+.192*i,z,Math.hypot(run,rise),.029,.032,metal,0,phi);
      const x0=x+run;
      box(x0,.061,z,.316,.79,.326,0xcac1ab);box(x0,.48,z,.355,.09,.355,ivory);
      if(side<0){
        box(x0,.72,z-.67,.13,1.81,.14,metal);
        box(x0,1.27,z-.67,.126,.086,.71,metal);
        for(let k=0;k<8;k++){
          const g=new T.TorusGeometry(.337,.088,6,6,Math.PI/4).rotateZ(k*Math.PI/4).rotateY(Math.PI/2);
          put(g,k%2?0xe24b1c:ivory,x0+.12,.93,z-.67);
        }
        const panel=new T.Mesh(new T.PlaneGeometry(1.53,.457),new T.MeshBasicMaterial({map:sign(r.n?'西湾  ·  亲水台阶':'西湾  ·  沙滩入口','#14595e','#fcf2dc','#bad3bb',512,144,47)}));
        panel.rotation.y=Math.PI/2;panel.position.set(x0+.085,1.59,z-.67);scene.add(panel);
      }
    }
    // The granite returns were previously textured with zero UV area.
    for(let j=0;j<r.n;j++){
      const d=r.start+run*j/r.n,lo=r.z-r.half,hi=r.z+r.half;
      const dx=shoreX(hi)-shoreX(lo),dz=hi-lo;
      box((shoreX(hi)+shoreX(lo))*.5+d+.039,H+rise*(j+1)/r.n+.011,r.z,.091,.021,Math.hypot(dx,dz)-.12,0xe7ce89,Math.atan2(dx,dz));
    }
  }
  for(let i=0;i<351;i++){
    const z=-423+i*.705+.18*Math.sin(i*143),d=4.86+Math.sin(.63*z)+1.5*Math.sin(i*1.67),x=shoreX(z)+d;
    const f=.023+.043*Math.sin(i*123.11)**2;
    const g=new T.SphereGeometry(f,5,3).scale(1.42,.37,.81);
    put(g,[0x77583f,0xe9cb9f,0x887461,0xceb991][i%4],x,beachY(d,34)+.006,z,i*1.11);
  }
  const beachProps=detail.end({side:T.DoubleSide});
  beachProps.name='西湾 · 沙滩与亲水台阶';
  const sunShadows=new T.Mesh(mergeGeometries(shadeLayers,false),new T.MeshBasicMaterial({map:new T.CanvasTexture(soft),transparent:true,depthWrite:false,opacity:.74}));
  scene.add(sunShadows);shadeLayers.forEach(g=>g.dispose());

  // A handful of small moored local skiffs. The hull, strakes, wheelhouse, rope,
  // rubber fenders and marker buoys are original geometry; only the roots animate.
  if(skiffs)return skiffs(scene,w);
  const fleet=[];
  for(const [z,off,yaw,C] of [[-298,57,-.42,0x157783],[-240,122,1.1,0x487794],[-353,121,-.75,0xa64736],[-110,163,.31,0x185469]]){
    const ship=new T.Group(),h=kit(ship),cream=0xefdfbf,gun=0x283941;
    ship.position.set(shoreX(z)-off,-1.4,z);ship.rotation.y=yaw;scene.add(ship);
    for(const [y,r,a,l,col] of [[.012,.77,1.1,.91,C],[.526,1.12,1.14,.167,cream],[.643,1.14,1.17,.114,gun]]){
      const body=new T.CylinderGeometry(a,r,l,18),p=body.attributes.position;
      for(let j=0;j<p.count;j++){
        const u=p.getX(j),v=p.getZ(j);
        p.setXYZ(j,u*4,p.getY(j)+.28*Math.max(u-.25,0)**2,v*(1.33-.24*u));
      }
      body.computeVertexNormals();h.put(body,col,0,y,0);
    }
    h.box(-.99,1.311,0,2.94,1.28,2.17,cream);
    for(const s of [-1,1]){
      for(const x of [-1.85,-.965,-.076])h.box(x,1.482,1.093*s,.752,.652,.052,gun);
      h.box(.507,1.494,.486*s,.074,.661,.832,gun);
      for(const x of [-2.5,-.1,1.86])h.put(new T.TorusGeometry(.218,.088,6,12),0x252832,x,.515,(1.46-.069*x)*s);
      h.pipe([[.31,3.807,0],[.965,2.175,.38*s],[2.32,.765,.92*s]],.019,gun,5);
    }
    h.box(-.91,1.969,0,3.33,.157,2.468,C);h.rod(.333,2.655,0,.04,2.21,gun);
    h.box(.337,3.451,0,.071,.071,1.92,cream);h.rod(.333,3.846,0,.062,.208,0xdb6543);
    h.box(-2.36,2.34,.61,.109,.671,.113,gun);
    h.end();fleet.push(ship);
  }
  return t=>{
    for(let i=0;i<fleet.length;i++){
      const m=fleet[i];m.position.y=-1.4+.067*Math.sin(t*1.68+i*2.27);
      m.rotation.z=.019*Math.sin(t*1.43+i*3.11);m.rotation.x=.047*Math.cos(t+i*4.01);
    }
  };
}

// 08: street-level planted divider, arch-headed gatehouse window, white
// directional arrow, tactile registration, and the inlet's roadside canopy.
export function gateDetails(group){
  const d=kit(group),{box,pipe}=d,iron=0x3d4b56,stone=0xbeb098;
  box(-2.45,.204,.45,3.84,.245,.96,stone);
  for(let i=0;i<64;i++){
    const x=-.72-(i%16)*.224,z=.18+.18*Math.floor(i/16),y=.83+.086*Math.sin(i*13.2);
    d.put(new T.SphereGeometry(.213,5,4).scale(1,.78,1),[0x678138,0x7f9936,0x607e32,0x5d7537][(i*13+Math.floor(i/7))%4],x,y,z);
  }
  const curve=Array.from({length:17},(_,k)=>[-.192,2.121+.44*Math.sin(k*Math.PI/16),.956*Math.cos(k*Math.PI/16)]);
  pipe(curve,.068,stone,19);
  for(const s of [-1,1]){
    box(-.19,1.79,s*.95,.168,.69,.106,stone);
    box(-.186,1.924,s*1.18,.189,.34,.141,iron);
    box(-.286,1.928,s*1.18,.041,.234,.117,0xffdeb6);
  }
  // The arrow points down the entrance drive, staying clear of both doors.
  box(-3.04,.136,-1.43,1.55,.008,.121,0xeee8d8);
  for(const s of [-1,1])box(-2.49,.136,-1.43+s*.19,.69,.008,.092,0xeee8d8,s*.616);
  for(let i=0;i<12;i++)box(.56+i*.591,.13,-2.49,.519,.019,.059,0xe6e0cc);
  d.end();
}

// 09: four individual white glyphs suspended in bare steel frames with
// cycads poking through a continuous hedge, not black billboards.
export function plazaDetail(parent){
  const d=kit(parent);
  for(let i=0;i<11;i++){
    const z=i*1.42-7;
    d.put(new T.SphereGeometry(1,9,5).scale(1.47,.39,1.32),i%2?0x647139:0x604238,0,1.046,z);
    if(i%2===0)continue;
    const k=-.21;
    d.rod(k,1.47,z,.127,.66,0x714d30);
    for(let q=0;q<12;q++){
      const angle=q*2.39;
      const g=new T.PlaneGeometry(.21,1.04,1,5),p=g.attributes.position;
      for(let v=0;v<p.count;v++){
        const t=p.getY(v)+.52;
        p.setXYZ(v,p.getX(v)*Math.sin(.03+t*2.94),.41*Math.sin(t*3.2)-.11*t,t);
      }
      g.computeVertexNormals();d.put(g,q%2?0x617139:0x425933,k,1.67,z,angle);
    }
  }
  d.end({side:T.DoubleSide});
}

export function plazaGlyph(ch){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const p=canvas.getContext('2d');p.fillStyle='#f1eee4';p.font='900 241px "PingFang SC",sans-serif';
  p.lineWidth=5;p.strokeStyle='#e1ddd7';p.textAlign='center';p.textBaseline='middle';
  p.strokeText(ch,128,126);p.fillText(ch,128,126);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}

// 01/07: low clusters of red-tile hipped roof caps on the tallest
// apricot blocks. Do not turn a concave OSM outline into a giant pyramid.
export function crowns(scene,osm,axis){
  const tile=kit(scene);
  let n=0;
  for(const b of osm.buildings){
    if(b.h<32||b.h>=78||b.pts.length<=10)continue;
    const c=b.pts.reduce(([X,Z],[x,z])=>[X+x/b.pts.length,Z+z/b.pts.length],[0,0]);
    if(c[1]>405||c[1]<-680||Math.abs(axis(c[1])-c[0])>266)continue;
    const edges=[];
    b.pts.forEach(([x,z],i)=>{
      const [u,v]=b.pts[(i+1)%b.pts.length],L=Math.hypot(u-x,v-z);
      if(L<9)return;
      edges.push({L,x:(x+u)*.42+.16*c[0],z:(z+v)*.42+.16*c[1],angle:Math.atan2(x-u,z-v)});
    });
    const used=[];
    for(const edge of edges.sort((a,b)=>b.L-a.L)){
      if(used.length>2)break;
      const {x,z,L,angle}=edge;
      if(used.some(p=>Math.hypot(p.x-x,p.z-z)<15))continue;
      used.push(edge);n++;
      const width=Math.min(13,L*.81);
      tile.box(x,b.h+1.35,z,5.01,2.79,width,0xc1a885,angle);
      tile.box(x,b.h+2.82,z,5.81,.22,width+.64,0xd7bd96,angle);
      const roof=new T.CylinderGeometry(.28,1,2.11,4,1,false,Math.PI*.25);
      roof.scale(4.35,1,(width+.99)*.707);
      tile.put(roof,n%2?0x9c4a39:0xb4523e,x,b.h+3.95,z,angle);
      tile.box(x,b.h+5.03,z,1.84,.13,(width+.99)*.281,0x914838,angle);
      if([1324165310,1324165311,1324165314].includes(b.id)&&used.length===1){
        // The prominent slim red corner caps in the first street fly-through.
        tile.box(x,b.h+4.94,z,4.27,4.36,4.68,0xe8c2a2,angle);
        tile.box(x,b.h+7.25,z,4.75,.21,5.08,0xe0c6a9,angle);
        tile.put(new T.ConeGeometry(4.02,5.94,4,1,false,Math.PI*.25),0xa34435,x,b.h+10.29,z,angle);
        tile.rod(x,b.h+13.43,z,.081,.65,0x957343);
      }
    }
  }
  if(n)tile.end();
}

// 02:33–02:51 and 03:03–03:21: two distinct seafront spaces, separated by
// an open public walk. Pavilion footprint 1362883983 is the OSM octagon; its
// eaves, heights, paving and the abstract monument are visual estimates.
export function civicBay(scene,w,stoneApron=false){
  const k=kit(scene),{rod,box,put,pipe}=k,{post,line}=w;
  const x=-315.85,z=208.58,h=-.105,n=8,delta=Math.PI/4,phase=Math.PI/8;
  const stone=0xd8c9a7,trim=0xc7a573,eave=0x684329,clay=0x433e3b;
  const P=(i,r,Y)=>[x+Math.cos(i*delta+phase)*r,Y,z+Math.sin(i*delta+phase)*r];
  const pillar=(i,r,y,R,H,C)=>{const [a,b,c]=P(i,r,y);rod(a,b,c,R,H,C)};
  const beam=(i,r,y,w,d,c)=>{
    const a=i*delta+phase+delta/2;
    box(x+r*Math.cos(a)*Math.cos(delta/2),y,z+r*Math.sin(a)*Math.cos(delta/2),2*r*Math.sin(delta/2)+.034,w,d,c,Math.PI/2-a);
  };
  const disk=(x,y,z,r,n,col)=>{
    put(new T.CylinderGeometry(r,r,.143,n,1,false,phase),col,x,y-.0715,z);
    w.path([[x,z],[x,z]],2*r,y,'park');
  };
  disk(x,-.15,z,8.7,40,0xbab8ad);disk(x,-.129,z,6.6,32,0xddcfb0);disk(x,h,z,5.7,8,0xb7a58b);
  // Open on all eight sides. Only the visible stone bases obstruct the player.
  for(let i=0;i<n;i++){
    const [X,_,Z]=P(i,4.50,h);
    post(X,Z,.325,'column');
    for(const [y,r,H,C] of [[.07,.375,.32,0x97846c],[.261,.311,.104,0xb49873],[1.896,.234,3.23,stone],[3.22,.293,.25,trim],[3.49,.37,.24,stone]]){
      pillar(i,4.50,y,r,H,C);
    }
    beam(i,4.5,3.4,.19,.23,trim);beam(i,4.53,3.18,.114,.18,eave);
    beam(i,4.5,3.73,.12,.41,eave);beam(i,3.06,4.66,.33,.34,eave);
    for(let a=0;a<4;a++){
      const r=4.5+.26*a,Y=3.39+.13*a;
      box(...P(i,r,Y),.89-.09*a,.11,.376,trim,-i*delta-phase);
    }
    pillar(i,2.79,4.72,.108,1.21,eave);
  }
  // Concentric octagonal tile surfaces with a lifted corner at every ridge,
  // not two flat cones. Copper cap and individual radiating tile battens.
  for(const [r0,r1,low,high,bow] of [[6.40,2.58,3.75,4.97,.54],[4.58,.22,5.01,7.43,.69]]){
    const roof=new T.PlaneGeometry(1,1,96,9),V=roof.attributes.position;
    const pt=(u,v)=>{
      const r=r0+(r1-r0)*v,a=Math.floor(u),t=u-a,A=P(a,r,0),B=P(a+1,r,0);
      return [A[0]+(B[0]-A[0])*t,low+(high-low)*Math.pow(v,1.73)+bow*Math.pow(2*t-1,4)*Math.pow(1-v,2),A[2]+(B[2]-A[2])*t];
    };
    for(let j=0;j<=9;j++)for(let i=0;i<=96;i++)V.setXYZ(j*97+i,...pt(i/12,j/9));
    roof.computeVertexNormals();put(roof,clay);
    for(let i=0;i<8;i++){
      const edge=Array.from({length:13},(_,j)=>pt(i+j/12,0));
      pipe(edge,.124,trim,14);
      for(let j=0;j<12;j++){
        const arr=Array.from({length:7},(_,q)=>pt(i+j/12,q/6));
        if(!j){const [a,b,c]=arr[0];arr.unshift([a+(a-x)*.055,b+.41,c+(c-z)*.055]);}
        pipe(arr,j?.034:.107,j?0x6f6251:0xb59765,8);
      }
    }
  }
  for(const [Y,R,H,C] of [[7.34,.446,.279,0x7a5b39],[7.63,.23,.58,trim],[8.01,.122,.46,trim]])rod(x,Y,z,R,H,C);
  put(new T.SphereGeometry(.25,12,7),0xb89158,x,7.90,z);
  // Tide-facing terrace. This is an original, faceted civic silhouette; the
  // recording, private photographs and logos are never textures.
  const X=-228,Z=105;
  disk(X,-.152,Z,24,76,0xd1cabe);disk(X,-.136,Z,17.5,72,0x999892);
  disk(X,-.116,Z,16.8,72,0xe1d5bf);disk(X,-.098,Z,8.18,54,0x453c34);
  disk(X,-.075,Z,6.31,50,0x36332d);
  const plinth=new T.CylinderGeometry(1.62,2.95,6.88,4,1,false,.58);
  put(plinth,0xe0d8c6,X,3.326,Z);
  post(X,Z,2.48,'plinth');
  for(let j=0;j<3;j++)box(X,6.75+j*.11,Z,3.2-j*.21,.126,3.19-j*.21,0xc5bda7,.18);
  // Bronze abstraction on a high white base.
  for(const [Y,top,btm,H,c] of [[7.37,1.04,1.35,.77,0x564638],[8.49,.7,1.18,1.74,0x423930],[9.79,1.05,.66,1.22,0x58473b],[10.48,.33,.68,.45,0x392e27],[10.96,.433,.36,.63,0x5b4735],[11.35,.45,.52,.26,0x3d3528]]){
    put(new T.CylinderGeometry(top,btm,H,8),c,X,Y,Z);
  }
  for(const s of [-1,1]){
    pipe([[X-.08,10.21,Z+s*.75],[X+.33,9.62,Z+s*1.22],[X+.78,9.39,Z+s*.76]],.27,0x4d4037,5);
    pipe([[X-.1,10.32,Z+s*.63],[X-.74,9.26,Z+s*.66],[X-1.23,7.84,Z+s*.92]],.32,0x4a4137,7);
  }
  // The pale columns shown beside the plaza in the overhead reference.
  for(let i=0;i<5;i++){
    const a=X-8+i*4.15,b=Z-20.19;
    rod(a,2.97,b,.338,6.23,0xd6c4a7);rod(a,.22,b,.61,.72,0xbcb4a4);
    rod(a,5.795,b,.53,.36,0x8e785f);rod(a,6.11,b,.48,.33,stone);post(a,b,.56,'column');
  }
  if(!stoneApron){
  const rail=kit(scene);
  // Guard on the same polyline as the contact segments. Keep the two
  // wheelchair / stair accesses clear instead of placing a hidden barrier.
  for(let i=1;i<w.coast.length;i++){
    const [a,b]=w.coast[i-1],[A,B]=w.coast[i];
    if(Math.min(b,B)<20||Math.max(b,B)>275)continue;
    const dx=A-a,dz=B-b,L=Math.hypot(dx,dz),N=Math.floor(L/.38);
    if(N<=0)continue;
    const t=Math.atan2(dx,dz);
    rail.box((a+A)/2,.91,(b+B)/2,.097,.081,L+.044,0x3e4344,t);
    rail.box((a+A)/2,.11,(b+B)/2,.088,.051,L+.029,0x4c5152,t);
    for(let j=0;j<N;j++)rail.box(a+dx*j/N,.47,b+dz*j/N,.039,.84,.039,0x4a5052,t);
    for(let j=.6;j<L;j+=1.33){
      const d=.74+Math.sin(j*3.5)*.44;
      const indexed=new T.SphereGeometry(.69,5,3);indexed.scale(.88,1.12,1);
      rail.put(indexed,j%2<1?0x605e57:0x454843,a+dx*j/L-d,-.89+.13*Math.sin(j*14),b+dz*j/L,t);
    }
  }
  rail.end({roughness:.87}).name='伏波岸线 · 护栏和消浪石';
  }
  const mesh=k.end({roughness:.79,side:T.DoubleSide});mesh.name='伏波文化园 · 八角双檐亭与广场';
  Object.assign(w.waypoints,{pavilion:[x,z],monument:[-219,105]});
  Object.assign(w.spots,{pavilion:{x,z},monument:{x:-219,z:105}});
}


// The crescent roofs are open belvederes, not buildings. Preserve their outer
// vertices and exposed column lines. The boardwalk remains passable underneath.
export function parkCanopies(scene,walk,osm){
  walk.paveArcades?.(osm);
  const fascia=kit(scene),{box,rod,put}=fascia;
  for(const b of osm.buildings.filter(b=>[1362883985,1362883987,1362883988].includes(b.id))){
    const points=b.pts;
    for(let i=0;i<points.length;i++){
      const [x,z]=points[i],[X,Z]=points[(i+1)%points.length],L=Math.hypot(X-x,Z-z),a=Math.atan2(X-x,Z-z);
      const N=Math.ceil(L/5);
      for(let k=0;k<N;k++){
        const u=x+(X-x)*k/N,v=z+(Z-z)*k/N;
        rod(u,1.311,v,.155,3.19,0x9b4332);rod(u,.037,v,.234,.46,0x7d7466);
        rod(u,2.712,v,.217,.28,0xb38463);
        walk.post(u,v,.177,'column');
      }
      box((x+X)/2,2.96,(z+Z)/2,.22,.39,L+.12,0x884538,a);
      box((x+X)/2,3.204,(z+Z)/2,.37,.137,L+.12,0xbcae96,a);
      box((x+X)/2,3.316,(z+Z)/2,.19,.092,L+.09,0x625949,a);
    }
  }
  // Small planted arcs edge the plaza but do not block the radial pathways.
  for(let s=0;s<3;s++){
    const start=[.16,2.12,4.02][s];
    for(let n=0;n<15;n++){
      const a=start+n*.054,cos=Math.cos(a),sin=Math.sin(a);
      const X=-228+14.4*cos,Z=105+14.4*sin;
      box(X,.062,Z,1.87,.31,.88,0x827661,-a);
      box(X,.254,Z,1.64,.286,.89,0x304f29,-a);
      const leaf=new T.SphereGeometry(.65,6,4);leaf.scale(1.4,.49,.93);put(leaf,n%3===0?0x477035:0x5f7837,X,.395,Z,-a);
    }
  }
  // Dark stone waterline under the two projected roofs.
  const mesh=fascia.end({roughness:.81,side:T.DoubleSide});mesh.name='西湾 · 红柱弧廊与弧形花坛';
}

export function bayBackdrop(scene,osm){
  const kit0=kit(scene),{box,rod,put}=kit0;
  // The two parallel OSM ways sit well beyond the playable map, not near the
  // northern gate. Reflect the low pier cadence visible around 00:57 and 02:57.
  const spans=osm.roads.filter(r=>r.name==='西湾跨海大桥');
  for(const span of spans.slice(0,1)){
    let [[x,z],[X,Z]]=span.pts;
    const dx=X-x,dz=Z-z,L=Math.hypot(dx,dz),a=Math.atan2(dx,dz),n=Math.ceil(L/29);
    box((x+X)/2,10.65,(z+Z)/2+3.94,18.75,1.64,L,0xbcb6ac,a);
    for(let i=0;i<=n;i++){
      const u=x+dx*i/n,v=z+dz*i/n+3.94;
      box(u,9.52,v,16.2,1.03,2.76,0xa6a099,a);
      for(const d of [-5.2,5.2])rod(u,3.57,v+d,1.14,11.84,0x9b9a93);
      rod(u+.28,13.37,v,.106,5.27,0x898d8f);
    }
  }
  const isle=osm.coastlines.find(c=>c.id===628408405);
  if(isle){
    const [X,Z]=isle.pts.reduce(([a,b],[x,z])=>[a+x/isle.pts.length,b+z/isle.pts.length],[0,0]);
    let i=0;
    for(const [x,z] of isle.pts){
      const t=++i;
      for(let j=0;j<3;j++){
        const f=.80-.21*j,h=9+j*4+2.2*Math.cos(17.1*t);
        const shape=new T.SphereGeometry(1,9,6);shape.scale(12.51,h,14+j*4);
        put(shape,[0x395d36,0x446837,0x325931,0x54733b][(t+j)%4],X+(x-X)*f,1.04,Z+(z-Z)*f);
      }
    }
  }
  const mesh=kit0.end({roughness:.91});mesh.name='远景 · 西湾跨海桥轮廓与湾中树岛';
}

