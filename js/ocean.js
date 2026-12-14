// West Bay: a playable shallow-water cross section, not a hydrographic survey.
// Distances and heights in metres, time in seconds. Positive offshore distance
// points west, from the same OSM shoreline as the navigable beach.
import * as T from 'three';
import {coastAtlas} from './tidelands.js';
import {bottomLife} from './bay-landscape.js';
const datum=-1.4;
const sat = x=>Math.max(0,Math.min(1,x));
const herm = x=>{const k=sat(x);return k*k*(3-2*k)};
const sin=Math.sin,cos=Math.cos;
function wave(x,z,t) {
 return .117*sin(.421*x+.231*z-1.72*t)+.058*sin(.974*x-.37*z-2.57*t+1.73)+.025*sin(1.596*x+1.136*z-3.53*t+.35);
}
function bathymetry(d,z) {
 // Soft, gently rippled inshore sand; below it undulating banks give way
 // to darker silt. Avoid height discontinuities where the ankle shelf ends.
 if(d<=0)return datum;
 const shoal=herm((d-5)/18);
 const slope=10.9*Math.tanh(d*.0261);
 const bank=.29*sin(d*.39+z*.15)+.35*sin(d*.15-z*.22)+.17*cos(z*.58-d*.11)+.38*sin(.105*z+.057*d);
 const ledge=herm((d-13)/10)*Math.pow(Math.max(0,.51*cos(.56*d+.18*z)+.49*sin(.43*z-.14*d)),3);
 return datum-slope+shoal*(bank+.66*ledge)+herm(d*.32)*.042*sin(z*.81+d*1.4);
}
export function createOcean(scene,walk,tidal) {
 coastAtlas(tidal.uniforms);walk.bayU=tidal.uniforms;walk.coastShader=tidal.shared;walk.wave=wave;walk.v8counts={};
 const offshore=(x,z)=>walk.shoreX(z)-x;
 const rock=ledges(walk);
 const floor=(x,z)=>bathymetry(offshore(x,z),z)+rock.height(x,z);
 const surface=(x,z,t=0)=>datum+herm(offshore(x,z)/4.7)*wave(x,z,t);
 const boat={x:walk.shoreX(-298)-57,z:-298,r:5};
 const model={offshore,surface,floor,boat,update(){}};
 return setOcean(scene,walk,tidal,model,rock);
}

// Three wind trains at differing wavelengths. This mirrors wave() above. The
// metre-scale height is geometric. The centimetre glints use filtered normals,
// so strongly specular edges don't crawl in a moving aerial shot.
const waveField=/* glsl */`
  float swell(vec2 p, float t, float d) {
    vec3 k=vec3(dot(p,vec2(.421,.231)),dot(p,vec2(.974,-.37))+1.73,dot(p,vec2(1.596,1.136))+.35)-vec3(1.72,2.57,3.53)*t;
    return dot(sin(k),vec3(.117,.058,.025))*smoothstep(0.,4.7,d);
  }
  vec2 slope(vec2 p,float t) {
    vec3 k=vec3(dot(p,vec2(.421,.231)),dot(p,vec2(.974,-.37))+1.73,dot(p,vec2(1.596,1.136))+.35)-vec3(1.72,2.57,3.53)*t;
    vec3 a=cos(k)*vec3(.117,.058,.025);
    return vec2(dot(a,vec3(.421,.974,1.596)),dot(a,vec3(.231,-.37,1.136)));
  }
`;
const atSea=/* glsl */`
  uniform float uImmersion;
  uniform vec4 uWake,uSkiff;
  uniform vec3 uLocalHull;
  // Shore-locked analogue of a rough water reflection. Keel and wheelhouse
  // are separate bounds. The mirror ray, not the camera, samples each ripple.
  float scCross(vec3 o,vec3 v,vec3 box){
    vec3 q=v+mix(vec3(-.001),vec3(.001),step(vec3(0.),v));
    vec3 p=(-o)/q;
    vec3 b=box/abs(q);
    vec3 l=p-b,r=p+b;
    float nearest=max(.027,max(max(l.x,l.y),l.z));
    float last=min(r.x,min(r.y,r.z));
    return smoothstep(-.118,.214,last-nearest)*(1.-smoothstep(4.5,12.,nearest));
  }
  uniform vec2 uWakeDir;
  uniform sampler2D uCells,uScree;
  uniform vec3 uSeaFog;
  varying vec3 vSurface;

// Close the air-water interface identically for the visible surface,
// light-transport dome and submerged meshes. Energy decays with eye depth.
vec3 volumeColor(vec3 ray) {
 float eye=max(0.,-1.4-cameraPosition.y);
 float horizon=smoothstep(-.56,.47,ray.y);
 float sheen=smoothstep(-.45,.68,dot(ray.xz,uLight.xz))*.28+.72;
 return uSeaFog*mix(vec3(.39,.49,.58),vec3(1.27,1.43,1.30),horizon)*sheen
   +vec3(.009,.098,.099)*horizon*horizon*exp(-eye*.081)*(1.-.93*uNight);
}
vec3 shafts(vec3 ray,float range){
 // Integrate two depth slices along an oblique ray. The pattern is fixed
 // to the surface, so it advances with the swell instead of the lens.
 float eye=max(0.,-1.4-cameraPosition.y);
 vec2 sunDir=.748*uLight.xz*inversesqrt(max(.25,1.-.559*dot(uLight.xz,uLight.xz)));
 vec2 start=cameraPosition.xz+eye*sunDir;
 vec2 dir=ray.xz-ray.y*sunDir;
 float len=mix(5.1,12.2,smoothstep(.2,19.,range));
 mat2 R=mat2(.874,.486,-.486,.874);
 vec2 drift=vec2(.0037,-.0011)*uClock;
 vec2 beam=R*(start+dir*len);
 vec2 sheet=vec2(.012,.038)*beam+drift;
 vec3 f=texture2D(uWave,sheet+vec2(.1,.007*sin(beam.x*1.57+uClock*.36))).rgb;
 vec3 w=texture2D(uWave,(start+dir*(len*.53))*vec2(.02,.036)-drift+f.rg*.015).rgb;
 float broken=smoothstep(.49,.841,.53*f.b+.31*w.g+.15*w.b);
 float wide=smoothstep(.28,.82,.67*w.b+.36*f.g);
 float distanceGate=(1.-exp(-.14*range))*smoothstep(.0,.7,eye);
 float beamLight=(.013*wide+.056*broken*(.24+.96*wide))*(.77+.57*ray.y);
 return mix(vec3(.44,.95,.84),vec3(.98,.67,.4),uWarm)*beamLight
    *distanceGate*exp(-.059*eye)*(1.-.98*uNight)*(1.-.68*uWarm);
}

  // Signed slope and cap foam are deliberately separate. Short, moving arcs
  // originate at alternating hands; a broken V trails the immersed body.
  vec3 displacement(vec2 p,float rough,float t) {
    vec2 shift=p-uWake.xy;
    if(dot(shift,shift)>17.||uWake.z<.005)return vec3(0.);
    vec2 axis=uWakeDir;
    vec2 right=vec2(-axis.y,axis.x);
    float u=dot(shift,axis),v=dot(shift,right);
    float side=sign(v);
    float speed=smoothstep(.095,.62,uWake.z);
    float beat=sin(uWake.w*6.2831853+1.49*side);
    vec2 arm=vec2(u-.22-.075*beat,abs(v)-.31);
    float a=length(arm*vec2(.78,1.14));
    float phase=19.7*a-7.9*t+side*1.78+rough*.84;
    float stroke=(1.-smoothstep(.1,.82,a))*(.61+.39*beat);
    float offset=abs(v)-.39+.255*min(u,0.)+.136*rough+.066*sin(3.71*u+3.96*t+side*.96);
    float stern=smoothstep(-.14,.49,-u)*(1.-smoothstep(.4,2.28,-u));
    float trail=stern*(1.-smoothstep(.025,.47,abs(offset)))*(.14+.86*speed)*smoothstep(-.6,.17,rough+.249*sin(4.27*u+t*4.1+side));
    float comb=24.*offset+.93*rough+.96*sin(3.*u+t*4.);
    vec2 radial=normalize(axis*arm.x+right*side*arm.y+vec2(.001));
    vec2 slope=radial*cos(phase)*stroke+(.31*axis+right*side)*sin(comb)*.86*trail;
    float fleck=stroke*(.55+.45*sin(phase))+trail*(.5+.5*cos(comb));
    return vec3(.29*slope,.65*fleck)*min(1.,.31+1.38*uWake.z);
  }
  void main(){
    vec3 ray=cameraPosition-vSurface;
    float range=length(ray);
    vec3 v=ray/max(.001,range);
    vec2 p=vSurface.xz;
    float d=offshore(p);
    float t=uClock;
    float farFade=smoothstep(18.,355.,range);
    // At grazing angles a single pixel can cover many wave cycles. Mipmaps
    // filter the capillary ripples; integrate the analytical slope separately.
    float footprint=max(length(dFdx(p)),length(dFdy(p)));
    float unresolved=smoothstep(.35,4.1,footprint);
    float skyEdge=max(unresolved*.84,smoothstep(66.,420.,range));
    mat2 R=mat2(.838,.546,-.546,.838);
    vec2 front=vec2(.882,.471);
    // Broad, long crests, displaced by a finer secondary crossed breeze.
    vec3 A=texture2D(uWave,R*p/42.-front*t*.023).rgb-.5;
    vec3 B=texture2D(uWave,vec2(-p.y,p.x)/17.2+vec2(-.016,-.021)*t+A.xy*.023).rgb-.5;
    vec3 C=texture2D(uWave,vec2(p.y*.135,-p.x*.24)+vec2(.015,.046)*t+B.xy*.022).rgb-.5;
    vec3 D=texture2D(uWave,vec2(p.y+.19*p.x,p.x-.19*p.y)*vec2(.48,.631)+vec2(.019,-.067)*t+C.xy*.041).rgb-.5;
    vec3 reach=texture2D(uWave,R*p/198.-front*t*.0061).rgb-.5;
    vec3 billow=texture2D(uWave,vec2(p.y,-p.x)/527.+vec2(.002,-.003)*t).rgb-.5;
    // Reference 02:57 and 03:13: small wind streaks in a sheltered bay,
    // subdued blue-grey deep tones, not the white spray of an exposed reef.
    vec4 scBed=texture2D(uScree,p/163.+vec2(.00046,-.0008)*t);
    vec4 scWind=texture2D(uScree,R*p/22.+vec2(-.005,.008)*t);
    vec2 scFacets=texture2D(uScree,R*R*p/5.06+vec2(.01,-.025)*t).rg-.5;
    float drift=A.z*.67+.38*B.z+.23*C.z+.19*(scBed.r-.5)+.17*(scWind.r-.5);
    vec2 chop=.151*vec2(A.y,-A.x)+.126*R*B.xy+.166*vec2(C.y,-C.x)+.181*vec2(D.y,D.x);
    float patchStrength=smoothstep(.21,.8,scBed.r*.67+scWind.r*.33);
    vec2 wa=vec2(p.y+.236*p.x,p.x-.236*p.y)*vec2(.071,.171);
    vec2 catPaw=texture2D(uScree,wa+vec2(.002,-.022)*t+scWind.rg*.021).rg-.5;
    vec3 impulse=displacement(p,C.z+scFacets.g,t);
    float pulse=impulse.z;
    float windFall=(.54+.55*patchStrength)*(1.-.49*smoothstep(.041,.68,footprint));
    vec2 wind=chop+.074*scFacets+vec2(.201*catPaw.y,.077*catPaw.x);
    vec2 face=(slope(p,t)*smoothstep(.0,4.7,d)*.75+wind*windFall)*(1.-.90*skyEdge);
    // Resolve metre-scale corrugation with the projected pixel size, not a
    // flat horizon tint. Two tilted, differently advected fronts modulate it.
    float offshoreWind=(1.-smoothstep(4.,41.,footprint))*smoothstep(6.,57.,range);
    vec2 longWave=vec2(.137*reach.y+.10*billow.x,-.094*reach.x+.07*billow.y);
    face+=impulse.xy+offshoreWind*(longWave+.061*(scWind.rg-.5));
    float middle=smoothstep(9.,29.,range)*(1.-.51*uWarm);
    vec2 capUV=vec2(.78*p.x+.623*p.y,-.623*p.x+.78*p.y);
    vec2 cells=texture2D(uScree,capUV*vec2(.044,.083)+vec2(-.011,.012)*t+reach.xy*.133).rg-.5;
    // An oblique swell breaks up the broad strokes only at grazing angles.
    vec2 offAxis=vec2(cells.x*.116+scBed.g*.081-.0405,cells.y*.108-scBed.g*.069+.0345);
    face=mix(face,face*.81+offAxis,middle);
    face*=1.-.14*uWarm;
    float scRough=.061+.034*patchStrength+.056*smoothstep(.065,.79,footprint)+.038*skyEdge;
    vec3 N=normalize(vec3(-face.x*(1.-farFade*.32),1.,-face.y*(1.-farFade*.32)));
    float sun=1.-uNight;
    float cover=1.;
    vec3 color;
    if(!gl_FrontFacing){
      // Internal reflection surrounds a bright opening overhead (Snell's
      // window). Fast little facets deform that window as waves pass by.
      float incidence=max(0.,dot(-N,v));
      float windowLight=smoothstep(.60,.73,incidence);
      float azimuth=max(dot(normalize(-v+vec3(face*.18,0.).xzy),uLight),0.);
      vec3 roof=mix(vec3(.042,.37,.34),vec3(.18,.37,.31),uWarm);
      vec3 openSky=mix(vec3(.52,.84,.9),vec3(.85,.67,.35),uWarm);
      color=mix(roof*(.64+.36*incidence+.45*drift),openSky*(.85+.23*drift),windowLight);
      color+=vec3(1.,.91,.61)*(.7*pow(azimuth,40.)+1.65*pow(azimuth,215.));
      color*=mix(.13,1.,sun);
      vec3 scatter=volumeColor(-v);
      color=mix(color,scatter,1.-exp(-.047*range-.0018*range*range));
      color+=vec3(.05,.092,.083)*pulse+shafts(-v,range);
    } else {
      vec3 ref=reflect(-v,N);
      float fresnel=clamp(mix(dot(N,v),v.y,.16+.18*skyEdge),0.,1.);
      float f=.029+.911*pow(1.-fresnel,4.76);
      float q=clamp(dot(ref,uLight),.0,1.);
      float distanceToShore=d+.39*drift;
      float bank=1.-smoothstep(1.,27.,distanceToShore);
      float outer=smoothstep(-174.,-86.,p.y);
      vec3 shallows=mix(vec3(.037,.201,.192),vec3(.055,.154,.148),uWarm);
      shallows=mix(shallows,vec3(.052,.117,.145),outer*.78);
      vec3 bay=mix(vec3(.018,.081,.118),vec3(.034,.073,.096),uWarm);
      vec3 body=mix(bay,shallows,bank);
      body*=.91+.21*drift+.21*(vSurface.y+1.4)+.17*(scBed.r-.5)+.091*(scWind.r-.5);
      float coastalAO=1.-smoothstep(0.,6.1,d+.4*drift);
      body*=1.-.35*coastalAO*outer;
      float rim=smoothstep(.06,.53,ref.y);
      vec3 haze=mix(vec3(.423,.646,.719),vec3(.929,.481,.207),uWarm);
      vec3 sky=mix(haze,mix(vec3(.046,.198,.376),vec3(.169,.25,.299),uWarm),rim);
      float az=atan(ref.z,ref.x);
      float shoreZ=(1185.+p.x)*mix(-v.z,ref.z,.29)/max(.39,-ref.x)+p.y;
      float ridge=.017+.006*sin(az*5.)+.014*cos(az*19.)+.013*sin(az*11.)
                +max(0.,.027*sin(.008*shoreZ)+.021*sin(.002*shoreZ)+.008*sin(.028*shoreZ));
      vec3 horizon=mix(vec3(.023,.065,.085),vec3(.087,.063,.055),uWarm);
      float blur=scRough*(1.13+.54*skyEdge+.71*middle);
      vec3 shoreLight=mix(horizon,haze,.048+.15*skyEdge+.125*middle);
      sky=mix(shoreLight,sky,smoothstep(ridge-blur,ridge+blur,ref.y));
      // A darker band on the land-facing side, broken by palm foliage.
      float coastShade=smoothstep(.04,.48,ref.x)*(1.-smoothstep(.025,.65,ref.y));
      sky=mix(sky,vec3(.084,.128,.118),.43*coastShade);
      vec3 brokenLight=mix(horizon,haze,.217+.149*reach.z+.09*billow.z);
      sky=mix(sky,brokenLight,.68*skyEdge*(1.-.58*offshoreWind));
      color=mix(body,sky,f*(.83-.091*middle)+.054);
      float edge=clamp(.42*reach.z+.41*billow.z+.56*scBed.r-.247,-.55,.55);
      float fold=dot(face,normalize(v.xz+vec2(.002)));
      color*=1.+.13*edge-.41*fold*(1.-skyEdge)+.166*middle*(.49*cells.x+.48*cells.y+.42*scBed.g-.21);
      float crestLight=smoothstep(.048,.177,fold)*smoothstep(.12,.48,v.y)*(.87+.31*drift);
      color+=vec3(.141,.19,.189)*(1.-.39*uWarm)*crestLight;
      float pathGlow=exp(-32.*abs(dot(normalize(ref.xz+vec2(.001)),vec2(uLight.z,-uLight.x))))*max(0.,dot(ref.xz,uLight.xz));
      color+=uWarm*vec3(.335,.168,.061)*pathGlow*(.35+.77*scWind.a);
      color*=1.-coastalAO*outer*.31;
      vec3 gleam=mix(vec3(1.,.949,.812),vec3(1.,.59,.26),uWarm);
      float lens=1./(scRough*scRough);
      color+=gleam*(1.-.73*skyEdge)*(.071*pow(q,34.)+.57*pow(q,3.56*lens)+(1.-.83*farFade)*3.07*pow(q,12.98*lens));
      color=mix(color,vec3(.002,.012,.025)+f*vec3(.022,.042,.072)+vec3(.098,.164,.24)*pow(q,96.),uNight);
      float streak=clamp(.49+.41*drift+.4*C.z+.18*D.r,0.,1.);
      float thread=distanceToShore-1.46-.65*scWind.r+.28*sin(.44*p.y+.51*t)+.13*C.z+.08*D.x;
      float foam=(1.-smoothstep(.03,.42,abs(thread)))*smoothstep(.454,.806,streak)*.249
                  +pulse*(.083+.32*streak);
      color=mix(color,vec3(.77,.913,.91)*(1.-.90*uNight),foam);
      if(d<2.8)color=mix(color,surge(vSurface,d+tidalBend(p)),(1.-smoothstep(.0,2.8,d))*(1.-.81*outer));
      vec2 delta=p-uSkiff.xy;
      if(dot(delta,delta)<264.){
        mat2 local=mat2(uSkiff.z,uSkiff.w,-uSkiff.w,uSkiff.z);
        vec2 sk=local*delta/uLocalHull.x;
        float taper=.93-.16*smoothstep(1.6,3.6,abs(sk.x))-.46*smoothstep(2.29,4.06,sk.x);
        float keel=length(vec2((sk.x-.18)*.225,sk.y*.891/max(.29,taper))+.066*A.xy);
        float contact=1.-smoothstep(.745,1.85,keel);
        vec2 locRay=local*ref.xz;
        vec3 eyeR=vec3(sk.x,vSurface.y-uLocalHull.y,sk.y);
        eyeR.xz+=vec2(.13,.22)*(catPaw+scFacets);
        vec3 waterR=normalize(vec3(locRay.x,max(ref.y+.276*catPaw.x+.086*A.y,.014),locRay.y));
        float scDamp=clamp(.61+.61*catPaw.x+.24*B.z,.19,.93);
        float hull=scCross(eyeR-vec3(.13,.299,0.),waterR,vec3(3.86,.351,1.069));
        float cabin=scCross(eyeR-vec3(uLocalHull.z,1.363,0.),waterR,vec3(1.316,.73,.93));
        float glazing=scCross(eyeR-vec3(uLocalHull.z,1.451,0.),waterR,vec3(1.22,.294,1.02));
        float mirror=(1.-smoothstep(51.,144.,range))*(1.-uNight*.56);
        color=mix(color,vec3(.021,.061,.075),mirror*hull*(.54+.295*scDamp));
        color=mix(color,mix(vec3(.227,.265,.264),vec3(.282,.191,.131),uWarm),mirror*cabin*scDamp*.268*(1.-hull));
        color=mix(color,vec3(.059,.111,.147),mirror*glazing*scDamp*.31*(1.-hull));
        color*=1.-.416*contact;
        color+=vec3(.14,.153,.148)*(1.-uNight*.84)*(1.-smoothstep(.0,.114,abs(keel-1.048)))*streak;
      }
      color=mix(color,mix(haze,vec3(.018,.034,.088),uNight),smoothstep(350.,1850.,range)*.67);
      // Shallow water is partially transmissive. Opaque offshore avoids
      // revealing the bay's modelling limits in aerial or telephoto views.
      // Inshore the bottom falls away almost as fast as the eye ray.
      // Do not transmit the submerged terrain silhouette, horizon or bare sky.
      float incidence=smoothstep(.316,.526,v.y-.05*max(0.,v.x));
      float shallowsPath=smoothstep(.12,1.73,d)*(1.-smoothstep(1.5,10.,d));
      float waterT=.34*incidence*shallowsPath*(1.-f)*(1.-foam);
      vec2 localOffset=p-uWake.xy;
      float selfDist=length(localOffset)+.23*max(.0,-dot(localOffset,uWakeDir));
      float swimmerT=(1.-smoothstep(.36,1.23,selfDist))*.37*smoothstep(.012,.102,uWake.z);
      color*=1.-.31*swimmerT-.12*pulse;
      cover=1.-max(waterT,swimmerT)*(1.-smoothstep(6.,20.,range));
      cover=mix(1.,cover,smoothstep(-482.,-458.,p.y)*(1.-smoothstep(-148.,-122.,p.y))*(1.-smoothstep(10.,16.,cameraPosition.y)));
      if(uImmersion>.5){color=mix(color,uSeaFog,.52);cover=1.;}
    }
    gl_FragColor=vec4(max(vec3(.0),color),cover);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

// Concentrate vertices around the eye and decimate offshore. Positions, wave
// phase and lighting stay world-locked as the grid follows a moving camera.
function meshOcean(tidal,compact) {
 const {sheet,uniforms,shared}=tidal;
 const n=compact?53:78,S=2*n+1;
 const step=compact?.57:.39;
 const axis=i=>{
   const a=Math.abs(i),k=Math.max(a-n*.65,0)/(n*.35);
   return Math.sign(i)*(a===n?5500:a*step+111*k**3.3);
 };
 const pts=[],idx=[];
 for(let z=0;z<S;z++)for(let x=0;x<S;x++){
   pts.push(axis(x-n),datum,axis(z-n));
   if(x&&z){const p=z*S+x;idx.push(p-S-1,p-1,p,p-S-1,p,p-S)}
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(idx);
 const water=new T.ShaderMaterial({uniforms,side:T.DoubleSide,transparent:true,depthWrite:true,forceSinglePass:true,
 vertexShader:`
    uniform sampler2D uCoast;
    uniform float uClock;
    varying vec3 vSurface;
    ${waveField}
    void main(){
      vec3 world=(modelMatrix*vec4(position,1.)).xyz;
      vec2 uv=vec2((floor(world.z)+1024.5)/2048.,.5);
      vec2 h=vec2(65280.,255.)/31.;
      float a=dot(texture2D(uCoast,uv).rg,h)-1024.;
      float b=dot(texture2D(uCoast,uv+vec2(1./2048.,0.)).rg,h)-1024.;
      float d=mix(a,b,fract(world.z))-world.x;
      float falloff=1.-smoothstep(20.,61.,length(world.xz-cameraPosition.xz));
      world.y+=falloff*swell(world.xz,uClock,d);
      vSurface=world;
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`,fragmentShader:shared+waveField+atSea});
 sheet.geometry.dispose();sheet.material.dispose();
 sheet.geometry=g;sheet.material=water;sheet.frustumCulled=false;
 sheet.name='西湾 · 双面近岸涌浪';sheet.renderOrder=-8;
 return camera=>{
   sheet.position.x=step*Math.round(camera.position.x/step);
   sheet.position.z=step*Math.round(camera.position.z/step);
 };
}

// Periodic cellular texture: first channel is a thin optical caustic, second
// and third are decorrelated grain. Generated once; no network assets.
function cells() {
 const seed=rng(7541),size=256,g=11,sites=[],buf=new Uint8Array(size*size*4);
 for(let i=0;i<g*g;i++)sites.push([.1+.8*seed(),.1+.8*seed()]);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++) {
   const u=x*g/size,v=y*g/size,i=Math.floor(u),j=Math.floor(v);
   let near=99,second=99;
   for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
     const site=sites[(a+g)%g+g*((b+g)%g)];
     const ds=(u-a-site[0])**2+(v-b-site[1])**2;
     if(ds<near){second=near;near=ds}else if(ds<second)second=ds;
   }
   const lit=1-herm((Math.sqrt(second)-Math.sqrt(near))/.139);
   const n=(y*size+x)*4;buf[n]=lit*255;buf[n+1]=seed()*255;buf[n+2]=seed()*255;buf[n+3]=255;
 }
 const tex=new T.DataTexture(buf,size,size);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.minFilter=T.LinearMipmapLinearFilter;
 tex.magFilter=T.LinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;return tex;
}
function rng(n){return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)}
const optics=/* glsl */`
 uniform vec3 uSeaFog;
 uniform float uClock,uNight,uWarm;
 uniform sampler2D uWave,uCells,uScree;

 uniform float uImmersion;
 uniform vec3 uLight;
 uniform vec4 uSkiff;
 // Close the air-water interface identically for the visible surface,
// light-transport dome and submerged meshes. Energy decays with eye depth.
vec3 volumeColor(vec3 ray) {
 float eye=max(0.,-1.4-cameraPosition.y);
 float horizon=smoothstep(-.56,.47,ray.y);
 float sheen=smoothstep(-.45,.68,dot(ray.xz,uLight.xz))*.28+.72;
 return uSeaFog*mix(vec3(.39,.49,.58),vec3(1.27,1.43,1.30),horizon)*sheen
   +vec3(.009,.098,.099)*horizon*horizon*exp(-eye*.081)*(1.-.93*uNight);
}
vec3 shafts(vec3 ray,float range){
 // Integrate two depth slices along an oblique ray. The pattern is fixed
 // to the surface, so it advances with the swell instead of the lens.
 float eye=max(0.,-1.4-cameraPosition.y);
 vec2 sunDir=.748*uLight.xz*inversesqrt(max(.25,1.-.559*dot(uLight.xz,uLight.xz)));
 vec2 start=cameraPosition.xz+eye*sunDir;
 vec2 dir=ray.xz-ray.y*sunDir;
 float len=mix(5.1,12.2,smoothstep(.2,19.,range));
 mat2 R=mat2(.874,.486,-.486,.874);
 vec2 drift=vec2(.0037,-.0011)*uClock;
 vec2 beam=R*(start+dir*len);
 vec2 sheet=vec2(.012,.038)*beam+drift;
 vec3 f=texture2D(uWave,sheet+vec2(.1,.007*sin(beam.x*1.57+uClock*.36))).rgb;
 vec3 w=texture2D(uWave,(start+dir*(len*.53))*vec2(.02,.036)-drift+f.rg*.015).rgb;
 float broken=smoothstep(.49,.841,.53*f.b+.31*w.g+.15*w.b);
 float wide=smoothstep(.28,.82,.67*w.b+.36*f.g);
 float distanceGate=(1.-exp(-.14*range))*smoothstep(.0,.7,eye);
 float beamLight=(.013*wide+.056*broken*(.24+.96*wide))*(.77+.57*ray.y);
 return mix(vec3(.44,.95,.84),vec3(.98,.67,.4),uWarm)*beamLight
    *distanceGate*exp(-.059*eye)*(1.-.98*uNight)*(1.-.68*uWarm);
}

 float caustic(vec2 p,float depth){
   // Two independently refracted, broken folds, never the raw cell network.
   vec2 n=vec2(.0058,-.0084)*uClock;
   vec3 wave=texture2D(uWave,p/12.8+n).rgb-.5;
   vec3 knot=texture2D(uWave,p.yx/5.1+n.yx+wave.xy*.034).rgb-.5;
   vec2 flow=wave.xy*.049+knot.yx*.018;
   float a=texture2D(uCells,p*vec2(.216,.166)+flow+n*1.01).r;
   float b=texture2D(uCells,mat2(.096,.123,-.106,.091)*p+flow.yx*.61-n*.71).r;
   float light=smoothstep(.29,.82,.42+wave.z*.87+.51*knot.x);
   return (.46*a+.35*b+.82*a*b)*(.23+1.2*light)*exp(-depth*.144);
 }
 vec3 diffuseWater(vec3 p,vec3 base,float strength){
   vec3 v=p-cameraPosition;
   float dist=length(v);
   vec3 ray=v/max(.001,dist);
   float depth=max(0.,-1.4-p.y);
   vec3 irradiance=mix(vec3(.91,1.05,1.),vec3(1.08,.91,.71),uWarm);
   float day=1.-.86*uNight;
   vec3 extinct=exp(-vec3(.146,.064,.048)*depth);
   vec2 project=p.xz+depth*mix(vec2(-.37,.31),vec2(-.72,.51),uWarm);
   vec3 rolls=texture2D(uWave,project/69.+vec2(-.0041,.0052)*uClock).rgb-.5;
   float spill=smoothstep(-.27,.25,.61*rolls.z+.28*rolls.y+.18*rolls.x);
   float daylight=.85+.38*spill;
   vec2 boat=mat2(uSkiff.z,uSkiff.w,-uSkiff.w,uSkiff.z)*(project-uSkiff.xy);
   float shade=1.-.52*(1.-smoothstep(.52,1.39,length(boat*vec2(.226,.631))));
   vec3 c=base*extinct*irradiance*day*daylight*shade;
   float flux=caustic(project+.18*rolls.xy,depth)*(1.-smoothstep(4.,22.,dist));
   c*=1.+strength*flux*(.36+1.01*uImmersion)*(.53+.67*spill)*(1.-.83*uNight-.15*uWarm);
   c+=vec3(.003,.018,.023)*day;
   vec3 trans=exp(-vec3(.116,.053,.039)*dist-.00083*dist*dist);
   return mix(volumeColor(ray),c,trans)+shafts(ray,dist);
 }
`;

// Close-up relief. Each large rock actually modifies the floor collision
// sampler, with a soft shoulder so neither the swimmer nor camera jumps.
function ledges(walk) {
 const rand=rng(12321),rocks=[],byZ=new Map();
 const add=(x,z,rx,rz,h)=>{
   const rock={x,z,rx,rz,h};
   rocks.push(rock);
   for(let a=Math.floor(z-rz);a<=Math.floor(z+rz);a++){
      if(!byZ.has(a))byZ.set(a,[]);
      byZ.get(a).push(rock);
   }
 };
 for(let i=0;i<16;i++)for(let j=0;j<4;j++){
   const z=-445+19.1*i+rand()*11.5,d=20.9+24*j+rand()*8;
   const x=walk.shoreX(z)-d;
   for(let k=0;k<5;k++){
     const scale=k===0?1.2:.45+.45*rand();
     add(x+(k?10*(rand()-.5):0),z+(k?8.7*(rand()-.5):0),scale*(1.61+1.74*rand()),scale*(1.35+rand()*1.27),scale*(.61+rand()*1.25));
   }
 }
 const height=(x,z)=>{
   let rise=0;
   for(const r of byZ.get(Math.floor(z))||[]){
      const k=1-((x-r.x)/r.rx)**2-((z-r.z)/r.rz)**2;
      if(k>0)rise=Math.max(rise,r.h*k*(1.8-.8*k));
   }
   return rise;
 };
 return {rocks,height};
}

function bank(group,walk,uniforms,rock,compact) {
 const floorMesh=(start,end,part)=>{
   const gridD=compact?.99:.74,gridZ=compact?.98:.72;
   const a=Math.ceil(38/gridD),b=Math.ceil((end-start)/gridZ);
   const pos=[],idx=[],occlusion=[];
   for(let i=0;i<=b;i++){
     const z=start+(end-start)*i/b,shore=walk.shoreX(z);
     for(let j=0;j<=a;j++) {
       const d=38*(part+j/a)-.16,x=shore-d,y=bathymetry(d,z);
       const shadow=d<15?0:Math.max(rock.height(x-.66,z+.47),.69*rock.height(x-1.36,z+.88));
       occlusion.push(Math.round(255*(1.-.57*herm(shadow/.8))));
       const n=pos.length/3;pos.push(x,y-(d<=0?.022:0),z);
       if(i&&j)idx.push(n-a-2,n-a-1,n,n-a-2,n,n-1);
     }
   }
   const geom=new T.BufferGeometry();
   geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));geom.setAttribute('bankAO',new T.Uint8BufferAttribute(occlusion,1,true));geom.setIndex(idx);
   geom.computeVertexNormals();
   return geom;
 };
 const sand=new T.ShaderMaterial({uniforms,side:T.DoubleSide,
 vertexShader:`
 varying vec3 vFloor,vSlope; varying float vBankAO;
 attribute float bankAO;
 void main(){
   vBankAO=bankAO;vFloor=position;vSlope=normal;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,fragmentShader:optics+`
 varying vec3 vFloor,vSlope; varying float vBankAO;
 void main(){
   vec2 uv=vFloor.xz;
   float m=length(vFloor-cameraPosition);
   vec3 grit=texture2D(uScree,uv*.312).gab;
   float broad=texture2D(uScree,uv*.0198).r;
   float detail=texture2D(uScree,uv*.065).g;
   float fine=texture2D(uScree,uv*.242).r;
   float weed=smoothstep(.461,.893,broad*.658+detail*.27+fine*.13);
   vec3 sandColor=mix(vec3(.522,.447,.296),vec3(.079,.125,.064),weed);
   float phase=uv.x*16.13+uv.y*7.13+8.79*broad+2.37*detail+.47*sin(uv.y*2.81+uv.x*.93);
   float furrow=sin(phase)+.38*sin(phase*2.+.3);
   float fade=1.-smoothstep(.73,3.16,fwidth(phase));
   float ridges=1.+.067*furrow*fade*(.14+1.42*broad);
   float light=(.411+.741*max(0.,dot(normalize(vSlope),vec3(-.47,.78,.40))))*vBankAO;
   vec3 color=sandColor*(.81+.31*detail+.10*fine)*light*ridges*(.81+grit.g*.38);
   float shell=smoothstep(.77,.92,grit.b)*smoothstep(.41,.7,grit.r);
   color*=.85+.22*grit.b+.078*shell+.093*(broad-.5);
   color+=vec3(.18,.147,.109)*shell;
   vec3 c=diffuseWater(vFloor,color,.78);
   gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`});
 for(let j=0;j<10;j++)for(let q=0;q<4;q++){
   const g=floorMesh(-486+37*j,-449+37*j,q);
   const tile=new T.Mesh(g,sand);tile.name='潮下带 · 沙纹';tile.userData.compass=1;g.computeBoundingSphere();group.add(tile);
 }
 // Group the shale outcrops as one packed indexed geometry.
 const shards=new Map(),rand=rng(422);
 for(const r of rock.rocks){
   const key=Math.floor(r.x/45)+','+Math.floor(r.z/46);
   if(!shards.has(key))shards.set(key,{pos:[],idx:[],values:[]});
   const {pos,idx,values}=shards.get(key);
   const layers=compact?5:8,n=compact?11:16,c=rand()*.66+.22;
   const offset=pos.length/3,phi=rand()*Math.PI;
   for(let i=0;i<=layers;i++)for(let k=0;k<n;k++){
     const theta=2*Math.PI*k/n+phi,v=i/layers;
     const rad=(.023+v*.993)*(.969+.064*sin(theta*4.+phi)+.045*cos(theta*7.+v*5.+phi));
     const x=r.x+r.rx*rad*cos(theta),z=r.z+r.rz*rad*sin(theta);
     const d=walk.shoreX(z)-x;
     let y=bathymetry(d,z);
     const f=Math.max(0,1-rad*rad);
     // Keep the existing collision envelope while giving weathered outcrops
     // a shallow cleft and an angular ledge rather than perfect domes.
     const split=Math.max(0,.21-Math.abs(.43*cos(theta*2+phi)+v-.54))*.29;
     y+=r.h*f*(1.8-.8*f)-.013+.037*sin(phi*4.+theta*3.+v*1.8)*v-(i===layers?.18:split);
     pos.push(x,y,z);values.push(c,.69+.45*rand(),1.-v);
     const s=offset+i*n+k,nn=offset+i*n+(k+1)%n;
     if(i)idx.push(s-n,nn,s,s-n,nn-n,nn);
     if(i===0&&k>0&&k<n-1)idx.push(offset,nn,s);
   }
 }
 const rockM=new T.ShaderMaterial({uniforms,side:T.DoubleSide,
 vertexShader:`attribute vec3 tint;varying vec3 vP,vN,vT;
 void main(){vP=position;vN=normal;vT=tint;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:optics+`
 varying vec3 vP,vN,vT;
 void main(){
   vec2 uv=vP.xz+vP.y*vec2(.19,.64);
   float s=texture2D(uScree,uv*.194).r;
   float w=texture2D(uScree,uv*.27).g;
   float e=texture2D(uScree,mat2(.096,.729,-.62,.193)*uv+vP.y*.29).a;
   float vein=smoothstep(.77,.95,w+.18*e)*smoothstep(.21,.85,vT.z);
   float moss=smoothstep(.24,.89,.65*s+.32*e+.23*abs(vN.y));
   vec3 stone=mix(vec3(.116,.103,.091),vec3(.105,.147,.076),moss);
   stone*=.55+.86*vT.x;
   stone*=.57+.66*abs(dot(normalize(vN),vec3(-.39,.87,.31)));
   stone*=.39+.47*e+.35*w+.26*vT.z;
   stone=mix(stone,vec3(.264,.227,.142),vein*.61);
   stone*=.64+.36*smoothstep(.0,.39,vT.z);
   gl_FragColor=vec4(diffuseWater(vP,stone,1.11),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`});
 for(const {pos,idx,values} of shards.values()){
   const g=new T.BufferGeometry();g.setIndex(idx);
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('tint',new T.Float32BufferAttribute(values,3));
   g.computeVertexNormals();g.computeBoundingSphere();
   const boulders=new T.Mesh(g,rockM);boulders.name='西湾 · 石簇';boulders.userData.compass=1;group.add(boulders);
 }
 walk.v8counts.rockTiles=shards.size;walk.v8counts.floorTiles=40;
}

// Light suspended material is world-space, not screen-space static. The
// capped background keeps the dry city out of long underwater sight lines.
function medium(group,uniforms,compact){
 const dome=new T.Mesh(new T.SphereGeometry(47,28,16),new T.ShaderMaterial({
   side:T.BackSide,uniforms,depthWrite:true,
   vertexShader:`varying vec3 vDir;
   void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:optics+`varying vec3 vDir;
   void main(){
    vec3 ray=normalize(vDir);
    gl_FragColor=vec4(volumeColor(ray)+shafts(ray,47.),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 }));
 group.add(dome);dome.name='水下 · 消光层';
 const pt=[],size=[],rand=rng(329);
 for(let i=0;i<(compact?630:1410);i++){
   pt.push(rand()*23,rand()*15,rand()*23);
   size.push(rand());
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pt,3));
 g.setAttribute('glint',new T.Float32BufferAttribute(size,1));
 const dust=new T.Points(g,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
   vertexShader:`attribute float glint;uniform float uClock,uNight;varying float vOpacity;
   void main(){
     vec3 dim=vec3(23.,15.,23.);
     vec3 drift=vec3(uClock*.059+.2*sin(uClock*.58+position.z),uClock*.027+sin(position.z+uClock*.24)*.18,.22*cos(uClock*.45+position.x));
     vec3 local=mod(position-cameraPosition+drift,dim)-dim*.5;
     float d=length(local);
     float y=cameraPosition.y+local.y;
     vOpacity=(.043+glint*glint*.36)*(1.-smoothstep(3.,9.6,d))*smoothstep(.14,.9,d)*(1.-.71*uNight)*(1.-smoothstep(-1.9,-1.43,y));
     gl_Position=projectionMatrix*viewMatrix*vec4(local+cameraPosition,1.);
     gl_PointSize=clamp((4.+glint*6.)/max(1.,d),1.,5.);
   }`,fragmentShader:`varying float vOpacity;
   void main(){
      float f=1.-smoothstep(.0,.49,length(gl_PointCoord-.5));
      gl_FragColor=vec4(.58,.85,.72,f*vOpacity);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
   }`
 }));
 dust.name='水下 · 微粒';dust.frustumCulled=false;dust.renderOrder=3;group.add(dust);
 return c=>dome.position.copy(c.position);
}
function setOcean(scene,walk,tidal,model,rock){
 const compact=globalThis.matchMedia?.('(pointer:coarse)')?.matches||false;
 const U=tidal.uniforms;
 const color=new T.Color(.017,.161,.19);
 Object.assign(U,{uLocalHull:{value:new T.Vector3(1,-1.4,-.97)},uSkiff:{value:new T.Vector4(model.boat.x,model.boat.z,Math.cos(-.42),Math.sin(-.42))},uImmersion:{value:0},uWake:{value:new T.Vector4(0,0,0,0)},uWakeDir:{value:new T.Vector2(0,1)},uCells:{value:cells()},uSeaFog:{value:color}});
 const track=meshOcean(tidal,compact);
 const near=new T.Group(),inside=new T.Group();
 near.name='西湾 · 潮下带';inside.name='西湾 · 水中视野';
 near.visible=inside.visible=false;scene.add(near,inside);
 bank(near,walk,U,rock,compact);
 const anchor=medium(inside,U,compact);
 const aqua=new T.FogExp2(0x2b6e73,.056);
 let lastFog=scene.fog,deep=false;
 boundary(scene,walk,U);
 const exhale=bubbles(inside,U,compact);
 shoals(near,walk,U,model,compact);
 reeds(near,rock,U,model,compact);
 bottomLife(near,walk,rock,U,model,compact,optics);
 const sectors=near.children.filter(o=>o.userData.compass);
 model.update=({dt=1/60,t=0,camera,player,swimming=false,depth=0,speed=0})=>{
    if(!camera)return;
    track(camera);U.uClock.value=t;walk.coastView?.(camera,t);
    const p=camera.position;
    if(walk.fleet?.length){
      let best=Infinity,index=0;
      for(let i=0;i<walk.fleet.length;i++){
        const q=walk.fleet[i].ship.position;
        const dist=(q.x-p.x)**2+(q.z-p.z)**2;if(dist<best){best=dist;index=i}
      }
      const {ship,yaw}=walk.fleet[index];
      U.uSkiff.value.set(ship.position.x,ship.position.z,Math.cos(yaw),Math.sin(yaw));
      U.uLocalHull.value.set(ship.scale.x,ship.position.y,index===2?-.28:-.97);
    }
    const d=model.offshore(p.x,p.z);
    const inBay=d>-27&&d<143&&p.z>-490&&p.z< -117;
    near.visible=inBay&&p.y<16;
    const eye=model.surface(p.x,p.z,t)-p.y;
    deep=inBay&&d>.1&&eye>(deep?-.02:.02);
    inside.visible=deep;
    // Beyond these distances the sand is covered by opaque water or the
    // 47 m scattering layer. Keep one overlap zone at every section edge.
    if(near.visible)for(const tile of sectors){
      const s=tile.geometry.boundingSphere;
      const max=s.radius+(tile.userData.compass===1?(deep?51:36):(deep?30:20));
      tile.visible=s.center.distanceToSquared(p)<max*max;
    }
    U.uImmersion.value=deep?1:0;
    const night=U.uNight.value,amber=U.uWarm.value;
    const amount=sat(eye/11);
    color.setRGB(.014+.012*amber,.159-.02*amber,.206-.042*amber)
       .multiplyScalar((1.-.57*amount)*(1.-.82*night));
    if(scene.fog!==aqua)lastFog=scene.fog;
    if(deep){
       anchor(camera);aqua.color.copy(color);aqua.density=.046+.013*amount;
       scene.fog=aqua;
    }else if(scene.fog===aqua)scene.fog=lastFog;
    if(player) {
      exhale(player,swimming,depth,dt,t);
      const u=U.uWake.value;
      const s=model.surface(player.x,player.z,t);
      const contact=(swimming||model.offshore(player.x,player.z)>.04)&&player.y>s-2.13;
      const target=contact?(.11+Math.min(1,Math.abs(speed)*.45)*.65)*(1-herm((depth-.04)/.87)):0;
      u.set(player.x,player.z,u.z+(target-u.z)*(1.-Math.exp(-6.9*dt)),contact?(u.w+dt*(.39+.21*Math.abs(speed)))%1:0);
      U.uWakeDir.value.set(-sin(player.yaw||0),-cos(player.yaw||0));
    }
 };
 return model;
}

// A single indexed strip of rope and alternating warm, white and vermilion
// floats. Everything bobs on the wave field; no per-buoy JS draw calls.
function boundary(scene,walk,U){
 const p=[],rgb=[],idx=[],signals=[],n=8,rad=.0165;
 function ring(x,z,r,y,dx,dz,c,shade){
   const i=p.length/3;
   for(let j=0;j<n;j++){
     const a=Math.PI*2*j/n,l=r*cos(a);
     p.push(x+l*dz,y+r*sin(a),z-l*dx);
     const shadeY=shade*(.77+.31*sin(a)+.18*cos(a));
     rgb.push(c[0]*shadeY,c[1]*shadeY,c[2]*shadeY);
   }
   return i;
 }
 function connect(i,j){
   for(let k=0;k<n;k++){
      const m=(k+1)%n;
      idx.push(i+k,j+k,j+m,i+k,j+m,i+m);
   }
 }
 function line(segments,get){
    let last;
    for(let i=0;i<=segments*8;i++){
      const a=i/(segments*8),[x,z]=get(a),[xx,zz]=get(a+.001);
      const len=Math.hypot(xx-x,zz-z);
      const dx=(xx-x)/len,dz=(zz-z)/len;
      const k=ring(x,z,rad,datum+.009-.038*sin(i*Math.PI/8),dx,dz,[.237,.195,.082],.93);
      if(last!=null)connect(last,k);
      if(!(i%8)&&(i||!signals.length))signals.push({x,z,dx,dz});
      last=k;
    }
 }
 const xy=(z,d)=>[walk.shoreX(z)-d,z];
 line(28,a=>xy(-439.5,1+105.5*a));
 line(78,a=>xy(-439.5+278*a,106.5));
 line(28,a=>xy(-161.5,106.5-105.5*a));
 for(const [i,f] of signals.entries()){
    const {x,z,dx,dz}=f;
    const c=i%6===0?[1,.464,.026]:i%2===0?[.91,.071,.014]:[.84,.85,.74];
    const r=i%6===0?.255:.145;
    let last;
    for(let j=0;j<=6;j++){
      const t=(j-3)*Math.PI/6,k=1.16*r*sin(t);
      const ii=ring(x+k*dx,z+k*dz,r*cos(t),datum+.24*r,dx,dz,c,.93+.13*cos(t));
      if(j)connect(last,ii);last=ii;
    }
 }
 const g=new T.BufferGeometry();g.setIndex(idx);
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('tint',new T.Float32BufferAttribute(rgb,3));
 const marker=new T.Mesh(g,new T.ShaderMaterial({uniforms:U,side:T.DoubleSide,vertexShader:waveField+`
    uniform float uClock;attribute vec3 tint;varying vec3 vColor;
    void main(){
      vec3 q=position;
      float d=length(cameraPosition.xz-q.xz);
      q.y+=swell(q.xz,uClock,9.)*(1.-smoothstep(20.,61.,d));
      vColor=tint;gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
    }`,fragmentShader:`
    varying vec3 vColor;uniform float uNight,uWarm;
    void main(){
      gl_FragColor=vec4(vColor*mix(vec3(1.),vec3(1.,.79,.55),uWarm)*(1.-.88*uNight),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`}));
 marker.name='西湾 · 游区浮标';scene.add(marker);
}

// Small silver coastal fish. Instance-local positions describe a tapered
// body with independent tail lobes, pectorals and eyes. The group follows a
// curved path, individuals school and turn their tails out of phase.
function shoals(group,walk,U,model,compact) {
 const rand=rng(7291),p=[],rgb=[],index=[],centres=[],shape=[];
 const dorsal=[.032,.104,.104],silver=[.445,.526,.509],pale=[.61,.615,.479];
 const fin=[.405,.266,.063],shade=[.083,.148,.124],black=[.004,.008,.009];
 const add=(a,c)=>{const n=p.length/3;p.push(...a);rgb.push(...c);return n};
 const tri=(a,b,c,t)=>index.push(add(a,t),add(b,t),add(c,t));
 const hull=[[-.32,.032,.023],[-.2,.079,.061],[.02,.126,.075],[.22,.114,.065],[.36,.075,.053],[.43,.021,.023],[.46,.008,.003]];
 const n=10;
 for(let i=0;i<hull.length;i++){
   const [x,y,z]=hull[i];
   for(let j=0;j<n;j++){
     const a=j*Math.PI*2/n;
     const t=cos(a)>.56?dorsal:cos(a)>.01?shade:cos(a)>-.48?silver:pale;
     add([x,y*cos(a),z*sin(a)],t);
     if(i){
       const s=i*n+j,r=i*n+(j+1)%n;
       index.push(s-n,s,r,s-n,r,r-n);
     }
   }
 }
 tri([-.285,.024,0],[-.53,.144,0],[-.437,0,0],fin);
 tri([-.285,-.024,0],[-.53,-.135,0],[-.437,0,0],fin);
 tri([-.3,.029,0],[-.3,-.029,0],[-.455,0,0],shade);
 tri([-.188,.065,0],[-.123,.196,0],[.075,.106,0],shade);
 tri([-.218,-.062,0],[-.184,-.145,0],[.012,-.104,0],fin);
 for(const s of [-1,1]){
    tri([.163,-.016,s*.069],[.076,.002,s*.073],[-.021,-.09,s*.133],fin);
    for(const [r,z,col] of [[.026,.064,pale],[.017,.066,black]]){
       const a=[.309,.028,z*s];
       for(let k=0;k<6;k++){
         const point=j=>[a[0]+r*cos(j*Math.PI/3),a[1]+r*sin(j*Math.PI/3),a[2]];
         tri(a,point(k),point(k+1),col);
       }
    }
 }
 // Survey the highest ground under each little orbit so fish never swim into
 // a rock. Depth and density here are game art, not a local species survey.
 function school(d,z,y,phase,count,scale){
    const x=walk.shoreX(z)-d;
    const speed=.195+.145*rand(),hue=rand();
    for(let j=0;j<count;j++){
      const a=x+(rand()-.5)*3.18,b=z+(rand()-.5)*4.7;
      let high=-20;
      for(let k=0;k<26;k++){
         const w=2*Math.PI*k/26;
         high=Math.max(high,model.floor(a+2.56*cos(w),b+2.29*sin(w)));
      }
      const centre=Math.max(datum-y+(rand()-.5)*.95,high+.78);
      if(centre>datum-.67)continue;
      centres.push(a,centre,b,phase+.48*(rand()-.5));
      shape.push((.234+rand()*.174)*scale,speed,rand()*5.92,hue);
    }
 }
 school(23,-322.4,2.52,1.42,compact?8:13,1.08);
 school(31,-327,4.35,2.17,compact?8:14,1.18);
 school(39,-343,5.74,2.34,compact?7:10,1.25);
 school(18,-332,1.76,2.1,compact?5:8,.82);
 school(49,-320,6.4,1.06,compact?8:12,1.31);
 for(let j=0;j<14;j++)for(let k=0;k<4;k++){
   let z=-439+20*j+17*rand(),d=16+24.5*k+rand()*13;
   if(Math.abs(z+325)<11&&d<60)continue;
   const depth=.95+(Math.min(8.2,.224*d)-1)*rand();
   school(d,z,depth,rand()*6.28,(compact?4:7)+Math.floor(rand()*6),.73+.72*rand());
 }
 const g=new T.InstancedBufferGeometry();
 g.setIndex(index);g.instanceCount=centres.length/4;
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('tint',new T.Float32BufferAttribute(rgb,3));
 g.setAttribute('centre',new T.InstancedBufferAttribute(new Float32Array(centres),4));
 g.setAttribute('shape',new T.InstancedBufferAttribute(new Float32Array(shape),4));
 const fish=new T.Mesh(g,new T.ShaderMaterial({uniforms:U,side:T.DoubleSide,
 vertexShader:`
   attribute vec4 centre,shape;attribute vec3 tint;
   uniform float uClock;
   varying vec3 vTone,vPosition;
   void main(){
     vTone=tint;vPosition=centre.xyz;
     if (distance(centre.xyz,cameraPosition)>33.){gl_Position=vec4(2.,2.,2.,1.);return;}
     float a=uClock*shape.y+centre.w+.093*sin(uClock*.86+shape.z);
     vec2 dir=normalize(vec2(-2.56*sin(a),2.29*cos(a)));
     vec2 side=vec2(-dir.y,dir.x);
     vec2 arc=vec2(2.56*cos(a),2.29*sin(a));
     float flick=sin(uClock*(7.5+shape.z*.57)-5.*position.x+shape.z);
     float bend=flick*(.013+.168*(1.-smoothstep(-.6,.13,position.x)));
     vPosition.xz+=arc+shape.x*(dir*position.x+side*(position.z+bend));
     vPosition.y+=.17*sin(.91*uClock+shape.z)+position.y*shape.x*(1.+.49*shape.w);
     vec2 view=normalize(cameraPosition.xz-vPosition.xz+vec2(.0001));
     float shine=pow(abs(dot(view,side)),8.);
     vTone*=mix(vec3(.77,.94,1.),vec3(1.04,.93,.68),shape.w)*(.84+.59*shine);
     gl_Position=projectionMatrix*viewMatrix*vec4(vPosition,1.);
   }`,
 fragmentShader:optics+`
   varying vec3 vTone,vPosition;
   void main(){
      gl_FragColor=vec4(diffuseWater(vPosition,vTone,.85),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
   }`
 }));
 fish.frustumCulled=false;fish.name='潮下带 · 洄游小鱼';group.add(fish);
}

// Ribbon leaves grow in pockets rather than carpeting the entire sandy bay.
function reeds(group,rock,U,model,compact){
 const rand=rng(511),p=[],values=[],idx=[];
 for(let j=0;j<rock.rocks.length;j++){
   const r=rock.rocks[j];
   if(j%5!==0&&rand()>.28)continue;
   for(let k=0;k<(compact?3:5);k++){
     const a=rand()*Math.PI*2;
     const x=r.x+r.rx*cos(a)*(1.32+rand()*.31),z=r.z+r.rz*sin(a)*(1.3+rand()*.49);
     const count=(compact?5:10)+rand()*(compact?4:8);
     const hue=rand(),base=(.36+rand()*.41);
     for(let s=0;s<count;s++){
        const cx=x+rand()*1.19-.595,cz=z+rand()*1.29-.645,y=model.floor(cx,cz);
        const psi=rand()*Math.PI*2,w=.024+.024*rand();
        const h=base*(.61+rand()*.57),bend=h*(rand()*.7-.35),color=rand();
        for(let m=0;m<=3;m++){
           const v=m/3,b=w*(1.-.976*v*v),f=bend*v*v;
           const q=p.length/3;
           for(const sign of [-1,1]){
              p.push(cx+sign*b*cos(psi)+f*sin(psi),y-.086+v*h,cz-sign*b*sin(psi)+f*cos(psi));
              values.push(v,hue,color+.041*sign);
           }
           if(m>0)idx.push(q-2,q-1,q,q,q-1,q+1);
        }
     }
   }
 }
 const g=new T.BufferGeometry();g.setIndex(idx);
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('tint',new T.Float32BufferAttribute(values,3));
 const weeds=new T.Mesh(g,new T.ShaderMaterial({uniforms:U,side:T.DoubleSide,vertexShader:`
   attribute vec3 tint;uniform float uClock;
   varying vec3 vPosition,vTone;
   void main(){
     vPosition=position;
     float sway=.84*uClock+dot(position.xz,vec2(.67,.14))-.6*tint.x+tint.z*1.72;
     vPosition.xz+=tint.x*tint.x*vec2(.126+.149*sin(sway),.084*cos(sway*1.2));
     vTone=mix(vec3(.079,.134,.046),vec3(.177,.188,.067),tint.y)*(.56+.74*tint.z)*(.39+.88*tint.x);
     gl_Position=projectionMatrix*viewMatrix*vec4(vPosition,1.);
   }`,fragmentShader:optics+`
   varying vec3 vPosition,vTone;
   void main(){
     gl_FragColor=vec4(diffuseWater(vPosition,vTone,.91),1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`}));
 weeds.name='潮下带 · 流动藻丛';group.add(weeds);
}

// Emit intermittent trails in world space, rather than a fixed overlay.
// Each bubble rises and disperses independently of the player's next turn.
function bubbles(group,U,compact){
 const rand=rng(6121),count=compact?32:66;
 const geometry=new T.BufferGeometry();
 const origins=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage);
 const begin=new T.BufferAttribute(new Float32Array(count*2),2).setUsage(T.DynamicDrawUsage);
 geometry.setAttribute('position',origins);geometry.setAttribute('birth',begin);
 const jet=new T.Points(geometry,new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,
   vertexShader:`
     attribute vec2 birth;uniform float uClock,uNight;varying float opacity;
     void main(){
       float age=uClock-birth.x,r=birth.y;
       vec3 p=position;
       p.y+=age*(.48+.51*r);
       p.xz+=age*vec2(.06+sin(age*4.7+19.*r)*.051,cos(age*4.+9.*r)*.048);
       float d=distance(p,cameraPosition);
       gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
       gl_PointSize=clamp((6.+19.*r)*(1.+age*.14)/max(1.,d),1.,19.);
       opacity=step(.001,r)*smoothstep(.0,.12,age)*(1.-smoothstep(1.3,2.43,age))*
               (1.-smoothstep(-1.74,-1.45,p.y))*smoothstep(.34,1.02,d)*(1.-.78*uNight);
     }`,fragmentShader:`
     varying float opacity;
     void main(){
       vec2 u=gl_PointCoord-.5;
       float r=length(u);
       float body=.062+.48*smoothstep(.17,.46,r);
       float gloss=1.-smoothstep(.018,.18,length(u+vec2(.13,.23)));
       gl_FragColor=vec4(vec3(.55,.87,.97)+gloss*.6,opacity*(body+.68*gloss)*(1.-smoothstep(.4,.5,r)));
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 }));
 jet.frustumCulled=false;jet.name='潜游 · 气泡';jet.renderOrder=4;group.add(jet);
 let credit=0,k=0,prev=0;
 return (player,swimming,depth,dt,t)=>{
   const falling=depth>prev+.24*dt;prev=depth;
   if(!swimming||depth<.26)return;
   const burst=sin(t*3.44)>.36;
   credit+=Math.min(dt,.1)*(falling?24:burst?16:1.8)*(compact?.69:1);
   if(credit<1)return;
   const dir=player.yaw||0;
   while(credit>=1){
      const side=(rand()-.5)*.245+.081,forward=.53+.16*rand();
      origins.setXYZ(k,player.x-forward*sin(dir)+side*cos(dir),
        player.y+(falling?.91:1.17)+rand()*.1,player.z-forward*cos(dir)-side*sin(dir));
      begin.setXY(k,t,.09+rand()**1.4*.89);
      k=(k+1)%count;credit--;
   }
   origins.needsUpdate=true;begin.needsUpdate=true;
 };
}

