import {upgradeStreet} from './city-cells.js';
import {createOcean} from './ocean.js';
import {avenue,rainTreeMap,stemFinish} from './avenue.js';
import {sea,spans,arcade,elevations,treeBlocks,fascia,gateDetails,plazaDetail,plazaGlyph,crowns,parkCanopies,bayBackdrop} from './bayDetail.js';
import {hall} from './hall.js';
import {taproom} from './tanxun-room.js';
import {sevenRoom} from './seven-room.js';
import {createWalk} from './walk.js';
import {waterfront} from './waterfront.js';
import {rooms} from './rooms.js';
import { sky as makeSkyTexture, roadFinish, pavement, shops, bridgeDetails } from './streetscape.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  createFangchenggangFacadeMaterials,
  createTerracottaRoofMaterial,
  createPalmFrondTexture,
  buildBroadleafTreeGeometries,
  buildRoyalPalmGeometries,
  createCoastalLandTexture,
} from './assets.js';

/**
 * 防城港北部湾大道真实 OpenStreetMap 3D 开放城市引擎（v2 实景精修版）：
 * - 彻底修复道路背面剔除 bug（正面朝上 + DoubleSide + 清晰车道线/箭标/中央绿化带）
 * - 1,956 栋真实 OSM 建筑轮廓拉伸 + 1024px 阳光海岸高精凹凸立面 + 3D 挑出腰线 + 真四坡地中海红瓦屋顶
 * - 告别积木块树：全部替换为高精羽状叶大王椰 + 多枝干有机叶簇阔叶榕树 + 沿路灌木绿化带
 */

function makeSignTexture(text, bgColor, textColor, borderColor = null, w = 512, h = 160, fontSize = 52) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d',{willReadFrequently:true});
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, w, h);
  if (borderColor) {
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, w - 10, h - 10);
  }
  ctx.fillStyle = textColor;
  ctx.font = `900 ${fontSize}px "PingFang SC", "Microsoft YaHei", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lines = text.split('\n');
  lines.forEach((line, idx) => {
    const y = h / 2 + (idx - (lines.length - 1) / 2) * (fontSize * 1.24);
    ctx.fillText(line, w / 2, y, w-32);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeRoadAsphaltTexture(kind = 'trunk') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d',{willReadFrequently:true});
  // The paired ribbons run in each carriageway's own traffic direction;
  // u=0 touches the median. Four 4.15m lanes, not a repetitive three-lane arrow.
  ctx.fillStyle='#59595b';ctx.fillRect(0,0,512,512);
  ctx.fillStyle='#dfded4';
  if(kind==='trunk'){
    for(const u of [9,499])ctx.fillRect(u,0,4.6,512);
    for(const u of [126,254,382]){
      ctx.fillRect(u,12,4.35,94);ctx.fillRect(u,268,4.35,94);
    }
  }else if(kind==='cycle'){
    for(const u of [19,311,486])ctx.fillRect(u,0,7,512);
  }else if(kind==='major'){
    for(const u of [17,489])ctx.fillRect(u,0,7,512);
    ctx.fillStyle='#e6c575';ctx.fillRect(249,0,5,512);ctx.fillRect(260,0,5,512);
  }
  roadFinish(ctx,kind==='trunk');
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 将 2D OSM 轮廓多边形（[[x, z], ...]）转换为世界比例 UV 均匀的 3D 拉伸体
 */
function buildExtrudedPolygon(pts, yBase, height, shrink = 1.0) {
  if (!pts || pts.length < 3 || height <= 0.2) return null;
  let cx = 0;
  let cz = 0;
  for (const p of pts) {
    cx += p[0];
    cz += p[1];
  }
  cx /= pts.length;
  cz /= pts.length;

  const shape = new THREE.Shape();
  for (let i = 0; i < pts.length; i++) {
    const px = cx + (pts[i][0] - cx) * shrink;
    const pz = cz + (pts[i][1] - cz) * shrink;
    if (i === 0) shape.moveTo(px, -pz);
    else shape.lineTo(px, -pz);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: false,
    curveSegments: 1,
  });
  geo.rotateX(-Math.PI / 2);
  if (yBase !== 0) geo.translate(0, yBase, 0);

  // 世界比例 UV：每 24 米横向 1 组 6 窗开间，每 26 米纵向 8 层楼（严格对应真实 3.2m 层高！）
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));
    if (ny > 0.6) {
      uv.setXY(i, x * 0.04, z * 0.04);
    } else if (nx > nz) {
      uv.setXY(i, z / 22.0, y / 25.6);
    } else {
      uv.setXY(i, x / 22.0, y / 25.6);
    }
  }
  uv.needsUpdate = true;
  return geo.index ? geo.toNonIndexed() : geo;
}

/**
 * 为阳光海岸/防城港高层直接从真实 OSM 轮廓生成地中海四坡红瓦屋顶（告别平盒子楼顶！）
 */
function buildPitchedRoofFromPolygon(pts, yBase, roofH, shrink = 1.0) {
  if (!pts || pts.length < 3) return null;
  let cx = 0;
  let cz = 0;
  for (const p of pts) {
    cx += p[0];
    cz += p[1];
  }
  cx /= pts.length;
  cz /= pts.length;

  // 屋檐略微外挑 1.04 倍，屋脊向中心收拢形成真实四坡瓦顶
  const positions = [];
  const uvs = [];
  const n = pts.length;
  const eaveScale = shrink * 1.04;
  const ridgeScale = shrink * 0.35;

  for (let i = 0; i < n; i++) {
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const e1x = cx + (p1[0] - cx) * eaveScale;
    const e1z = cz + (p1[1] - cz) * eaveScale;
    const e2x = cx + (p2[0] - cx) * eaveScale;
    const e2z = cz + (p2[1] - cz) * eaveScale;

    const r1x = cx + (p1[0] - cx) * ridgeScale;
    const r1z = cz + (p1[1] - cz) * ridgeScale;
    const r2x = cx + (p2[0] - cx) * ridgeScale;
    const r2z = cz + (p2[1] - cz) * ridgeScale;

    // 坡面 2 个三角形
    positions.push(
      e1x, yBase, e1z,
      e2x, yBase, e2z,
      r1x, yBase + roofH, r1z,
      e2x, yBase, e2z,
      r2x, yBase + roofH, r2z,
      r1x, yBase + roofH, r1z
    );
    uvs.push(0, 0, 1, 0, 0.2, 1, 1, 0, 0.8, 1, 0.2, 1);

    // 顶面封口三角形
    positions.push(
      r1x, yBase + roofH, r1z,
      r2x, yBase + roofH, r2z,
      cx, yBase + roofH + 0.3, cz
    );
    uvs.push(0, 0, 1, 0, 0.5, 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * 重构版：Miter Join 连续无缝带状道路/沙滩/跑道几何体（消除弯道锯齿断口，法线严格朝 +Y）
 */
function buildRoadRibbon(pts, width, yOffset) {
  if (!pts || pts.length < 2) return null;
  // 先去重过近的顶点，防止零长度段导致法向异常
  const clean = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const prev = clean[clean.length - 1];
    if (Math.hypot(pts[i][0] - prev[0], pts[i][1] - prev[1]) >= 0.4) {
      clean.push(pts[i]);
    }
  }
  if (clean.length < 2) return null;

  const half = width * 0.5;
  const nPts = clean.length;
  const leftVerts = [];
  const rightVerts = [];
  const cumDist = [0];

  for (let i = 0; i < nPts; i++) {
    if (i > 0) {
      cumDist.push(cumDist[i - 1] + Math.hypot(clean[i][0] - clean[i - 1][0], clean[i][1] - clean[i - 1][1]));
    }
    let nx = 0;
    let nz = 0;
    if (i === 0) {
      const dx = clean[1][0] - clean[0][0];
      const dz = clean[1][1] - clean[0][1];
      const l = Math.hypot(dx, dz) || 1;
      nx = -dz / l;
      nz = dx / l;
    } else if (i === nPts - 1) {
      const dx = clean[i][0] - clean[i - 1][0];
      const dz = clean[i][1] - clean[i - 1][1];
      const l = Math.hypot(dx, dz) || 1;
      nx = -dz / l;
      nz = dx / l;
    } else {
      const dx1 = clean[i][0] - clean[i - 1][0];
      const dz1 = clean[i][1] - clean[i - 1][1];
      const l1 = Math.hypot(dx1, dz1) || 1;
      const n1x = -dz1 / l1;
      const n1z = dx1 / l1;

      const dx2 = clean[i + 1][0] - clean[i][0];
      const dz2 = clean[i + 1][1] - clean[i][1];
      const l2 = Math.hypot(dx2, dz2) || 1;
      const n2x = -dz2 / l2;
      const n2z = dx2 / l2;

      let mx = n1x + n2x;
      let mz = n1z + n2z;
      const ml = Math.hypot(mx, mz);
      if (ml < 0.05) {
        nx = n1x;
        nz = n1z;
      } else {
        mx /= ml;
        mz /= ml;
        const dot = Math.max(0.55, mx * n1x + mz * n1z);
        const miterScale = Math.min(1.45, 1 / dot);
        nx = mx * miterScale;
        nz = mz * miterScale;
      }
    }
    const [cx, cz] = clean[i];
    rightVerts.push([cx - nx * half, yOffset, cz - nz * half]);
    leftVerts.push([cx + nx * half, yOffset, cz + nz * half]);
  }

  const positions = [];
  const uvs = [];
  const normals = [];
  for (let i = 0; i < nPts - 1; i++) {
    const v0 = rightVerts[i];
    const v1 = leftVerts[i];
    const v2 = rightVerts[i + 1];
    const v3 = leftVerts[i + 1];
    const vStart = cumDist[i] / 22;
    const vEnd = cumDist[i + 1] / 22;
    positions.push(...v0, ...v1, ...v2, ...v1, ...v3, ...v2);
    uvs.push(0, vStart, 1, vStart, 0, vEnd, 1, vStart, 1, vEnd, 0, vEnd);
    for (let k = 0; k < 6; k++) normals.push(0, 1, 0);
  }

  if (positions.length === 0) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return geo;
}

// 计算点到线段的最短距离平方（用于严格防止树种进马路！）
function distSqPointToSegment(px, pz, x1, z1, x2, z2) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-6) return (px - x1) ** 2 + (pz - z1) ** 2;
  let t = ((px - x1) * dx + (pz - z1) * dz) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const projX = x1 + t * dx;
  const projZ = z1 + t * dz;
  return (px - projX) ** 2 + (pz - projZ) ** 2;
}

export function sampleCenterline(centerline, t) {
  if (!centerline || centerline.length < 2) {
    return { pos: new THREE.Vector3(0, 0, 0), dir: new THREE.Vector3(0, 0, -1), right: new THREE.Vector3(1, 0, 0), heading: 0 };
  }
  const clamped = Math.max(0, Math.min(1, t));
  const scaled = clamped * (centerline.length - 1);
  const idx = Math.min(centerline.length - 2, Math.floor(scaled));
  const frac = scaled - idx;
  const p1 = centerline[idx];
  const p2 = centerline[idx + 1];
  const x = p1[0] + (p2[0] - p1[0]) * frac;
  const z = p1[1] + (p2[1] - p1[1]) * frac;
  const dx = p2[0] - p1[0];
  const dz = p2[1] - p1[1];
  const len = Math.hypot(dx, dz) || 1;
  const heading = Math.atan2(-dx, -dz);
  return {
    pos: new THREE.Vector3(x, 0, z),
    dir: new THREE.Vector3(dx / len, 0, dz / len),
    right: new THREE.Vector3(-dz / len, 0, dx / len),
    heading,
  };
}

// OSM 导出点有的在分隔带，有的在某一幅车道。按同一北距取两幅道路的中点，不改原始数据和索引。
function roadAxis(osm) {
  const sides = osm.roads.filter(r=>r.name==='北部湾大道');
  return osm.centerline.map(([x,z])=>{
    const cuts=[];
    for (const {pts} of sides) for (let k=1;k<pts.length;k++) {
      const [a,b]=pts[k-1], [c,d]=pts[k];
      if (z>=Math.min(b,d) && z<=Math.max(b,d) && b!==d) cuts.push(a+(c-a)*(z-b)/(d-b));
    }
    const lo=Math.min(...cuts), hi=Math.max(...cuts);
    return [hi-lo>8 && hi-lo<45 ? (lo+hi)/2 : x,z];
  });
}
function xAt(points,z) {
  for(let i=1;i<points.length;i++){
    const [a,b]=points[i-1], [c,d]=points[i];
    if (z>=b && z<=d) return a+(c-a)*(z-b)/(d-b);
  }
  return -Infinity;
}

// Bake static local transforms once. Shared material batches reduce several hundred draw calls.
function bakedLandmark(root) {
  root.updateMatrixWorld(true);
  const groups = new Map();
  root.traverse(o=>{
    if (!o.isMesh) return;
    const geo=o.geometry.clone().applyMatrix4(o.matrixWorld);
    if (!groups.has(o.material)) groups.set(o.material,[]);
    groups.get(o.material).push(geo);
  });
  const result=new THREE.Group();
  for(const [material,parts] of groups) {
    const combined=mergeGeometries(parts,false);
    if (!combined) return root;
    const mesh=new THREE.Mesh(combined,material);
    mesh.castShadow=mesh.receiveShadow=true;
    result.add(mesh);
    parts.forEach(p=>p.dispose());
  }
  return result;
}

export async function buildWorld(scene) {
  const resp = await fetch('./data/fangchenggang_osm_3d.json');
  const osm = await resp.json();

  const fullCenterline = roadAxis(osm);
  // 真实地理路线：从北侧「阳光海岸三期三号门」(cl[23], z≈-320) 出发 → 向南经过真实人行天桥 → 伏波文化园 → 倒水坳景观拱桥 → 抵达南端真实「西湾广场」(cl[1], z≈+790)！
  const missionRoute = fullCenterline.slice(1, 24).reverse();

  const arch = sampleCenterline(missionRoute,.68), crossing=sampleCenterline(missionRoute,.16);
  const bySide=(points,d)=>points.map(([x,z],i)=>{
    const [a,b]=points[Math.max(0,i-1)], [c,e]=points[Math.min(points.length-1,i+1)];
    const len=Math.hypot(c-a,e-b);
    return [x-d*(e-b)/len,z+d*(c-a)/len];
  });
  const worldState = {
    removedOffshore: [],
    mode: 'day',
    osm,
    missionRoute,
    startSample: sampleCenterline(missionRoute, 0.02),
    goalSample: sampleCenterline(missionRoute, 0.98),
    oceanTex: null,
    skyMat: null,
    skyTextures: {
      day: makeSkyTexture('day'),
      sunset: makeSkyTexture('sunset'),
      night: makeSkyTexture('night'),
    },
    sunLight: null,
    hemiLight: null,
    facadeMats: [],
    emissiveMats: [],
    policeRed: null,
    policeBlue: null,
    goalRing: null,
    droneGroup: null,
    treeCount: 0,
    update: (elapsed) => {
      if (worldState.oceanTex) {
        worldState.oceanTex.offset.x = elapsed * 0.025;
        worldState.oceanTex.offset.y = Math.sin(elapsed * 0.2) * 0.015;
      }
    },
  };

  // 0) 真实北部湾云层天穹
  const skyMat = new THREE.MeshBasicMaterial({ map: worldState.skyTextures.day, side: THREE.BackSide, fog: false, toneMapped:false });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(4400, 32, 20), skyMat));
  worldState.skyMat = skyMat;

  // 1) 光照系统
  const hemi = new THREE.HemisphereLight(0xdef0ff, 0x4c6048, 1.15);
  scene.add(hemi);
  worldState.hemiLight = hemi;

  const sun = new THREE.DirectionalLight(0xfff5e0, 2.35);
  sun.position.set(-450, 620, 280);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 50;
  sun.shadow.camera.far = 2200;
  const sd = 650;
  sun.shadow.camera.left = -sd;
  sun.shadow.camera.right = sd;
  sun.shadow.camera.top = sd;
  sun.shadow.camera.bottom = -sd;
  sun.shadow.bias = -0.0005;
  scene.add(sun);
  worldState.sunLight = sun;

  // 2) 西湾大海 + 真实 OSM 海岸线裁出的陆地半岛 + 金色沙滩 + 红色海滨跑道
  const walk=worldState.walk=createWalk(osm,[...fullCenterline].reverse(),worldState.startSample);
  const tidal=sea(scene,walk,sun);
  worldState.ocean=createOcean(scene,walk,tidal);
  const bay=waterfront(scene,walk,buildRoadRibbon,makeSignTexture,tidal.uniforms);
  parkCanopies(scene,walk,osm);bayBackdrop(scene,osm);
  const westCoast=bay.inner;let vergeMaterial;
  if (westCoast.length >= 10) {
    const landShape = new THREE.Shape();
    // Extend the ground under outlying OSM blocks past the playable corridor.
    landShape.moveTo(810,3400);
    landShape.lineTo(810,1630);
    landShape.lineTo(450,1000);
    landShape.lineTo(westCoast[0][0], -westCoast[0][1]);
    for (let i = 1; i < westCoast.length; i++) {
      landShape.lineTo(westCoast[i][0], -westCoast[i][1]);
    }
    landShape.lineTo(-820, -2600);
    landShape.lineTo(-820,-3400);
    landShape.lineTo(3600,-3400);
    landShape.lineTo(3600,3400);
    landShape.closePath();

    const landGeo = new THREE.ShapeGeometry(landShape);
    landGeo.rotateX(-Math.PI / 2);
    const landTex = createCoastalLandTexture();
    landTex.repeat.set(.097,.091);landTex.rotation=.31;landTex.anisotropy=4;
    const landMesh = new THREE.Mesh(
      landGeo,
      new THREE.MeshStandardMaterial({ map: landTex, roughness: 0.94, side: THREE.DoubleSide })
    );
    landMesh.position.y = -0.25;
    landMesh.receiveShadow = true;
    landMesh.material.onBeforeCompile=s=>{
      s.uniforms.uNoise=tidal.uniforms.uWave;
      s.fragmentShader='uniform sampler2D uNoise;\n'+s.fragmentShader.replace('#include <map_fragment>', `
        vec2 q=vMapUv;
        float breaks=texture2D(uNoise,q*.032).z-.5;
        vec3 lawn=texture2D(map,q+breaks*.47).rgb;
        vec3 mottled=texture2D(map,mat2(.56,-.74,.74,.56)*q*.58).rgb;
        float grit=texture2D(uNoise,q*1.71).r;
        float patchColor=texture2D(uNoise,q*.0095).b;
        diffuseColor.rgb*=mix(lawn,mottled,.57)*vec3(.73,.81,.51)*(.79+.37*breaks+.15*grit+.42*patchColor);
      `);
    };
    scene.add(landMesh);vergeMaterial=landMesh.material;

  }
  // 真实西湾海湾绿岛（id 628408405）
  const islandCoast = osm.coastlines.find((c) => c.id === 628408405);
  if (islandCoast && islandCoast.pts.length >= 5) {
    const islGeo = buildExtrudedPolygon(islandCoast.pts, -1.65, 4.1, 1.0);
    if (islGeo) {
      scene.add(new THREE.Mesh(islGeo, new THREE.MeshStandardMaterial({ color: 0x2f6a32, roughness: 0.9 })));
    }
  }

  // 3) 高精 1024px 阳光海岸建筑 PBR 立面 + 3D 挑出腰线 + 真地中海四坡红瓦屋顶！
  const facadeMats = createFangchenggangFacadeMaterials();
  worldState.facadeMats = facadeMats;
  const facadeAxis=[...fullCenterline].reverse();
  const detail=elevations(scene,z=>xAt(facadeAxis,z),facadeMats,tidal.uniforms);
  const terracottaRoofMat = createTerracottaRoofMaterial();
  const corniceMat = new THREE.MeshStandardMaterial({ color: 0xeee4d2, roughness: 0.72 });
  const flatRoofMat = new THREE.MeshStandardMaterial({ color: 0x5d6470, roughness: 0.84 });

  const buckets = [[], [], [], [], [], []];
  const corniceGeos = [];
  const pitchedRoofGeos = [];
  const flatRoofGeos = [];

  for (const b of osm.buildings) {
    // Ignore footprints entirely beyond even the wet-sand fringe. Keep shoreline-straddling roofs.
    if (b.h <= 10 && b.pts.every(([x,z])=>x < xAt(westCoast,z)-25)) {
      worldState.removedOffshore.push(b.id);
      continue;
    }
    // Low curved OSM canopies near the promenade are open structures, not apartments.
    if (b.id===1362883983)continue; // pavilion built on the surveyed eight-sided canopy
    if (b.h<=3.2 && b.pts.length>=4 && b.pts.every(([x,z])=>x<xAt(westCoast,z)+120)){
      const deck=buildExtrudedPolygon(b.pts,2.9,.27);
      if([1362883985,1362883987,1362883988].includes(b.id)){
        if(deck)flatRoofGeos.push(deck);
        const slab=buildExtrudedPolygon(b.pts,-.34,.182);
        if(slab)corniceGeos.push(slab);
        continue;
      }
      if(deck)corniceGeos.push(deck);
      b.pts.forEach(([x,z],i)=>{
        const [a,c]=b.pts[(i+1)%b.pts.length], count=Math.ceil(Math.hypot(a-x,c-z)/5);
        for(let k=0;k<count;k++){
          const g=new THREE.CylinderGeometry(.126,.162,3.38,7).translate(x+(a-x)*k/count,1.3,z+(c-z)*k/count);
          corniceGeos.push(g.toNonIndexed());walk.post(x+(a-x)*k/count,z+(c-z)*k/count,.15,"column");
        }
      });
      continue;
    }
    if(b.pts.some(([x,z])=>Math.abs(x)<530&&z>-680&&z<850))walk.polygon(b.pts,'building');
    const h = b.name==='旅游公厕'||b.id===1362883958?3.8:Math.max(5.5,Math.min(180,b.h||20));
    const idSeed = Math.abs(b.id || 1);

    // 计算轮廓包围盒尺寸与细长比，过滤掉海边弧形公园廊架等异形矮构筑物，避免套畸形四坡红屋顶
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const p of b.pts) {
      if (p[0] < minX) minX = p[0];
      if (p[0] > maxX) maxX = p[0];
      if (p[1] < minZ) minZ = p[1];
      if (p[1] > maxZ) maxZ = p[1];
    }
    const bw = Math.max(1, maxX - minX);
    const bd = Math.max(1, maxZ - minZ);
    const aspect = Math.max(bw, bd) / Math.min(bw, bd);
    const allowPitchedRoof = h >= 14 && aspect < 3.4 && b.pts.length <= 10;

    // 对照 01 号新华网实景：绝大多数为阳光海岸暖米黄(0)/暖沙棕(1)/白现代(2)，少数为红陶(3)/玻璃幕墙(4)
    let matIdx;
    if (h >= 78) matIdx = [0,2,4,1,2,4,0][idSeed%7];
    else if (h >= 34) matIdx = [0, 0, 1, 1, 2, 3][idSeed % 6];
    else matIdx = [0, 1, 3, 2][idSeed % 4];

    detail.facade(b,h,matIdx);
    if (h >= 22) {
      // 商业裙楼 + 3D 挑出腰线檐口
      const podGeo = buildExtrudedPolygon(b.pts, 0, 5.8, 1.03);
      if (podGeo) buckets[5].push(podGeo);
      const podCornice = buildExtrudedPolygon(b.pts, 5.8, 0.65, 1.06);
      if (podCornice) corniceGeos.push(podCornice);

      const mainH = h >= 44 ? h * 0.82 - 6.45 : h - 6.45;
      const mainGeo = buildExtrudedPolygon(b.pts, 6.45, mainH, 1.0);
      if (mainGeo) buckets[matIdx].push(mainGeo);

      if (h >= 44) {
        const sbY = 6.45 + mainH;
        const midCornice = buildExtrudedPolygon(b.pts, sbY, 0.7, 1.04);
        if (midCornice) corniceGeos.push(midCornice);
        const sbGeo = buildExtrudedPolygon(b.pts, sbY + 0.7, h - sbY - 0.7, 0.84);
        if (sbGeo) buckets[matIdx].push(sbGeo);
        const topCornice = buildExtrudedPolygon(b.pts, h, 0.7, 0.89);
        if (topCornice) corniceGeos.push(topCornice);
        if (matIdx !== 4 && allowPitchedRoof) {
          const pRoof = buildPitchedRoofFromPolygon(b.pts, h + 0.7, 3.6, 0.86);
          if (pRoof) pitchedRoofGeos.push(pRoof);
        } else {
          const fRoof = buildExtrudedPolygon(b.pts, h + 0.7, 1.4, 0.84);
          if (fRoof) flatRoofGeos.push(fRoof);
        }
      } else {
        const topCornice = buildExtrudedPolygon(b.pts, h, 0.6, 1.04);
        if (topCornice) corniceGeos.push(topCornice);
        if (allowPitchedRoof) {
          const pRoof = buildPitchedRoofFromPolygon(b.pts, h + 0.6, 3.0, 1.01);
          if (pRoof) pitchedRoofGeos.push(pRoof);
        } else {
          const fRoof = buildExtrudedPolygon(b.pts, h + 0.6, 0.8, 1.0);
          if (fRoof) flatRoofGeos.push(fRoof);
        }
      }
    } else {
      const lowGeo = buildExtrudedPolygon(b.pts, 0, h, 1.0);
      if (lowGeo) buckets[matIdx].push(lowGeo);
      if (allowPitchedRoof) {
        const pRoof = buildPitchedRoofFromPolygon(b.pts, h, 2.2, 1.02);
        if (pRoof) pitchedRoofGeos.push(pRoof);
      } else {
        const fRoof = buildExtrudedPolygon(b.pts, h, 0.6, 1.0);
        if (fRoof) flatRoofGeos.push(fRoof);
      }
    }
  }

  detail.bake();
  crowns(scene,osm,z=>xAt(facadeAxis,z));
  for (let i = 0; i < buckets.length; i++) {
    if (buckets[i].length > 0) {
      const m = new THREE.Mesh(mergeGeometries(buckets[i], false), facadeMats[i]);
      m.castShadow = i < 4;
      m.receiveShadow = true;
      scene.add(m);
      buckets[i].forEach((g) => g.dispose());
    }
  }
  if (corniceGeos.length > 0) {
    scene.add(new THREE.Mesh(mergeGeometries(corniceGeos, false), corniceMat));
    corniceGeos.forEach((g) => g.dispose());
  }
  if (pitchedRoofGeos.length > 0) {
    const m = new THREE.Mesh(mergeGeometries(pitchedRoofGeos, false), terracottaRoofMat);
    m.castShadow = true;
    scene.add(m);
    pitchedRoofGeos.forEach((g) => g.dispose());
  }
  if (flatRoofGeos.length > 0) {
    scene.add(new THREE.Mesh(mergeGeometries(flatRoofGeos, false), flatRoofMat));
    flatRoofGeos.forEach((g) => g.dispose());
  }

  // 4) 重构全部 142 段真实 OpenStreetMap 弯曲道路 + 空间防穿模树过滤
  const trunkGeos = [],cycleGeos=[];
  const majorGeos = [];
  const minorGeos = [];
  const sidewalkGeos = [];
  const verge=[],vergeUV=[];
  // Cover the 41 cm vertical gap between the outer pavers and the lawn.
  // Both outside rows run in the same winding, from inner to outer edge.
  function shoulder(g){
    const p=g.attributes.position;
    const place=(i,j,t)=>{
      const x=p.getX(i),z=p.getZ(i),dx=x-p.getX(j),dz=z-p.getZ(j),k=2.55*t/Math.hypot(dx,dz);
      const a=x+k*dx,b=z+k*dz;
      verge.push(a,p.getY(i)-.411*t,b);vergeUV.push(a,-b)
    };
    for(let i=0;i<p.count;i+=6){
      const a=t=>place(i+1,i,t),b=t=>place(i+4,i+2,t);
      a(0);a(1);b(0);a(1);b(1);b(0)
    }
  }
  const roadSegs = []; // 用于严格防止树木种进任何机动车道
  const rawPalmCandidates = [];
  const rawBroadleafCandidates = [];
  const medianPalms = [];

  // Keep the exact OSM lane traces underneath; fill the exported gap between
  // the two carriageways with an uninterrupted rideable pavement + cycle edges.
  const axis = [...fullCenterline].reverse();
  for(const side of [-1,1]){
    const lane=bySide(axis,side*10.1);
    if(side===-1) lane.reverse();
    trunkGeos.push(buildRoadRibbon(lane,16.6,.24));
    const service=bySide(axis,side*25.25);
    const sidewalk=bySide(axis,side*(side===1?33.43:32.17));
    if(side===-1){service.reverse();sidewalk.reverse()}
    cycleGeos.push(buildRoadRibbon(service,8.43,.195));
    const paving=buildRoadRibbon(sidewalk,side===1?8.03:5.51,.161);
    sidewalkGeos.push(paving);shoulder(paving);
    sidewalkGeos.push(buildRoadRibbon(bySide(axis,side*19.75),2.86,.161));
    minorGeos.push(buildRoadRibbon(bySide(axis,side*19.75),2.86,.192));
  
  }
  for (const r of osm.roads) {
    const isBBW = r.name === '北部湾大道';
    const w = r.name === '北部湾大道辅路' ? 7.6 : isBBW ? (r.hw === 'trunk' ? 14.5 : 11.0) : r.hw === 'trunk' ? 14.5 : r.hw === 'primary' ? 13.0 : r.hw === 'secondary' ? 10.5 : 7.8;
    const y = r.name==='西湾跨海大桥'?11.45:r.name === '北部湾大道辅路' ? .154 : isBBW ? 0.205 : r.hw === 'trunk' || r.hw === 'primary' ? 0.18 : 0.12;
    const ribbon = buildRoadRibbon(r.pts, w, y);
    if (!ribbon) continue;

    if (isBBW || r.hw === 'trunk') trunkGeos.push(ribbon);
    else if (r.hw === 'primary' || r.hw === 'secondary') majorGeos.push(ribbon);
    else minorGeos.push(ribbon);

    // 为北部湾大道铺设外侧浅灰方砖人行道/电驴辅道基底（对照 07 号实景）
    if (isBBW) {
      const swRibbon = buildRoadRibbon(r.pts, w + 7.2, 0.16);
      if (swRibbon) sidewalkGeos.push(swRibbon);
    }

    // 记录道路线段包围盒用于树木防穿模检测
    const halfW = w * 0.5;
    for (let i = 0; i < r.pts.length - 1; i++) {
      const [x1, z1] = r.pts[i];
      const [x2, z2] = r.pts[i + 1];
      roadSegs.push({
        x1, z1, x2, z2, halfW,
        minX: Math.min(x1, x2) - halfW - 3.5,
        maxX: Math.max(x1, x2) + halfW + 3.5,
        minZ: Math.min(z1, z2) - halfW - 3.5,
        maxZ: Math.max(z1, z2) + halfW + 3.5,
      });
    }

    // 沿真实道路外侧采样候选行道树位置（稍后统一做防穿模过滤）
    if (isBBW || r.hw === 'trunk' || r.hw === 'primary' || r.hw === 'secondary') {
      for (let i = 0; i < r.pts.length - 1; i++) {
        const [x1, z1] = r.pts[i];
        const [x2, z2] = r.pts[i + 1];
        const len = Math.hypot(x2 - x1, z2 - z1);
        const steps = Math.max(1, Math.floor(len / 24));
        const nx = -(z2 - z1) / (len || 1);
        const nz = (x2 - x1) / (len || 1);
        const offset = halfW + 4.4;
        for (let s = 0; s < steps; s++) {
          const t = (s + 0.5) / steps;
          const bx = x1 + (x2 - x1) * t;
          const bz = z1 + (z2 - z1) * t;
          if (isBBW) {
            if (s % 2 === 0) rawPalmCandidates.push([bx + nx * offset, bz + nz * offset]);
            else rawBroadleafCandidates.push([bx + nx * offset, bz + nz * offset]);
            rawBroadleafCandidates.push([bx - nx * offset, bz - nz * offset]);
          } else {
            rawBroadleafCandidates.push([bx + nx * offset, bz + nz * offset]);
          }
        }
      }
    }
  }

  function isPointOnAnyRoad(px, pz, extraPad = 2.2) {
    for (let i = 0; i < roadSegs.length; i++) {
      const s = roadSegs[i];
      if (px < s.minX || px > s.maxX || pz < s.minZ || pz > s.maxZ) continue;
      const limit = s.halfW + extraPad;
      if (distSqPointToSegment(px, pz, s.x1, s.z1, s.x2, s.z2) < limit * limit) {
        return true;
      }
    }
    return false;
  }

  // The base asphalt continues underneath each real crossing. Raised planting
  // and end stones are emitted in avenue.js, keyed to the walkable openings.
  minorGeos.push(buildRoadRibbon(axis,3.99,.236));

  // 过滤所有外侧候选树，100% 剔除落入双幅机动车道中间的穿模树！
  const edgeClear=(x,z)=> {
    if(z>-339&&z< -246&&x>xAt(axis,z)&&x<xAt(axis,z)+58)return false;
    const dx=x-xAt(axis,z);
    return Math.abs(dx)>45 && x>xAt(westCoast,z)+5 && 
      (Math.abs(dx)>45 || Math.abs(z-arch.pos.z)>55) &&
      (Math.abs(dx)>45 || Math.abs(z-crossing.pos.z)>30);
  };
  const palmPositions = [...medianPalms];
  for (const [px, pz] of rawPalmCandidates) {
    if (edgeClear(px,pz) && !isPointOnAnyRoad(px, pz, 2.0)) palmPositions.push([px, pz]);
  }
  const concrete=new THREE.MeshStandardMaterial({color:0xeee6ce,roughness:.85,side:THREE.DoubleSide});
  for(let z=-495;z<759;z+=18){
    const x=walk.shoreX(z)+walk.beachWidth(z)+14;
    if(Math.abs(z+325)<6||Math.abs(z+258)<6||isPointOnAnyRoad(x,z,4)||walk.sample(x,z).terrain!=='grass')continue;
    if(z<16||z>275)palmPositions.push([x,z]);
    else{
      const a=x+8+4*Math.sin(z*.26);
      if(walk.sample(a,z).terrain==='grass')palmPositions.push([a,z,1.02]);
    }
  }
  const park=sampleCenterline(missionRoute,.32);
  const gateway=new THREE.Group();
  gateway.position.copy(park.pos).addScaledVector(park.right,16.2);
  gateway.rotation.y=park.heading;
  const entrance=new THREE.Mesh(new THREE.BoxGeometry(7.4,2,.5),
    new THREE.MeshBasicMaterial({map:makeSignTexture('伏波文化园  →\n西湾滨海绿道','#12655e','#fff4d9','#d8e4c7',512,160,52)}));
  entrance.position.set(23.5,2.75,0);
  gateway.add(entrance);
  for(const x of [21,26]){
    const post=new THREE.Mesh(new THREE.BoxGeometry(.25,2.08,.25),concrete);
    post.position.set(x,.79,0);walk.post(...walk.xy(park,x+16.2),.16,'lamp');
    gateway.add(post);
  }
  scene.add(gateway);
  const broadleafPositions = [];
  for (const [bx, bz] of rawBroadleafCandidates) {
    if (edgeClear(bx,bz) && !isPointOnAnyRoad(bx, bz, 2.4)) broadleafPositions.push([bx, bz]);
  }

  const trunkRoadMat = new THREE.MeshStandardMaterial({
    map: makeRoadAsphaltTexture('trunk'),
    roughness: 0.99,
    side: THREE.DoubleSide,
    polygonOffset:false,
  });
  // A breakup map controls both highlight width and the grazing-angle sky sheen.
  const skyBounce={value:new THREE.Color(0xd6c3b7)};
  trunkRoadMat.onBeforeCompile=s=>{
    s.uniforms.bayTint=skyBounce;
    s.fragmentShader='uniform vec3 bayTint;\n'+s.fragmentShader.replace('#include <opaque_fragment>', `
      float grazing = pow(1.0-clamp(dot(normal,normalize(vViewPosition)),0.0,1.0),2.4);
      outgoingLight += bayTint * grazing * (0.003+0.018*pow(1.0-roughnessFactor,2.0));
      #include <opaque_fragment>
    `);
  };
  const majorRoadMat = new THREE.MeshStandardMaterial({
    map: makeRoadAsphaltTexture('major'),
    roughness: 0.7,
    side: THREE.DoubleSide,
    polygonOffset:false,
  });
  const minorRoadMat = new THREE.MeshStandardMaterial({
    map: makeRoadAsphaltTexture('minor'),
    roughness: 0.75,
    side: THREE.DoubleSide,
  });
  const sidewalkMat = new THREE.MeshStandardMaterial({
    map: pavement(),
    roughness: 0.88,
    side: THREE.DoubleSide,
  });

  for(const g of [...trunkGeos,...majorGeos,...minorGeos,...cycleGeos])walk.deck(g,g.attributes.position.getY(0)===Math.fround(.192)?'walk':'road');
  for(const g of sidewalkGeos)walk.deck(g,'walk');
  if(verge.length&&vergeMaterial){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(verge,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(vergeUV,2));
    g.computeVertexNormals();walk.deck(g,'grass');
    const m=new THREE.Mesh(g,vergeMaterial);m.name='步道草坡';m.receiveShadow=true;scene.add(m);
  }
  if (sidewalkGeos.length > 0) {
    const m = new THREE.Mesh(mergeGeometries(sidewalkGeos, false), sidewalkMat);
    m.receiveShadow = true;
    scene.add(m);
    sidewalkGeos.forEach((g) => g.dispose());
  }

  if(cycleGeos.length){
    const m=new THREE.Mesh(mergeGeometries(cycleGeos,false),new THREE.MeshStandardMaterial({
      map:makeRoadAsphaltTexture('cycle'),side:THREE.DoubleSide,roughness:.98
    }));
    m.name='辅路与非机动车道';m.receiveShadow=true;scene.add(m);cycleGeos.forEach(g=>g.dispose());
  }
  if (trunkGeos.length > 0) {
    const m = new THREE.Mesh(mergeGeometries(trunkGeos, false), trunkRoadMat);
    m.receiveShadow = true;
    scene.add(m);
    trunkGeos.forEach((g) => g.dispose());
  }
  if (majorGeos.length > 0) {
    const m = new THREE.Mesh(mergeGeometries(majorGeos, false), majorRoadMat);
    m.receiveShadow = true;
    scene.add(m);
    majorGeos.forEach((g) => g.dispose());
  }
  if (minorGeos.length > 0) {
    const m = new THREE.Mesh(mergeGeometries(minorGeos, false), minorRoadMat);
    m.receiveShadow = true;
    scene.add(m);
    minorGeos.forEach((g) => g.dispose());
  }

  // 5) 彻底重构树木：高精羽状叶大王椰 + 多枝干有机叶簇阔叶榕树（告别绿石头！）
  const boulevard=avenue(scene,axis,walk,arch,crossing,palmPositions,broadleafPositions,buildRoadRibbon);
  const setCastMode=boulevard.mode;
  for(const plants of [broadleafPositions,palmPositions]){
    for(let i=plants.length-1;i>=0;i--){
      const [x,z]=plants[i];
      const [u,v]=walk.local(x,z);if(u>-1.4&&u<25&&v>19.55&&v<48.06){plants.splice(i,1);continue}
      if(walk.crossingAt(x,z,1.1)||walk.sample(x,z).water||walk.sample(x,z).terrain==='sand'||(z>-335&&z< -320&&x<125)){
        plants.splice(i,1);continue;
      }
      walk.post(x,z,.32,'tree');
    }
  }
  const maxBroadleaf = Math.min(1800, broadleafPositions.length);
  const maxPalms = Math.min(700, palmPositions.length);
  worldState.treeCount = maxBroadleaf + maxPalms;

  const barkMat = new THREE.MeshStandardMaterial({ color: 0x816c52, roughness: 0.92 });
  const palmBarkMat = new THREE.MeshStandardMaterial({ color: 0xa7917e, roughness: 0.9 });
  const broadleafLeafMat = new THREE.MeshStandardMaterial({
    map: rainTreeMap(),
    alphaTest: 0.32,
    side: THREE.DoubleSide,
    roughness: 0.78,
  });
  const palmLeafMat = new THREE.MeshStandardMaterial({
    map: createPalmFrondTexture(),color:0xdec79b,
    alphaTest: 0.32,
    side: THREE.DoubleSide,
    roughness: 0.72,
  });

  for(const m of [palmLeafMat,broadleafLeafMat]){
    m.onBeforeCompile=s=>{
      s.uniforms.uNight=tidal.uniforms.uNight;
      s.fragmentShader='uniform float uNight;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        outgoingLight+=diffuseColor.rgb*vec3(.47,.48,.36)*(.81-.7*uNight);
        #include <opaque_fragment>
      `);
    };
  }
  const dummy = new THREE.Object3D();
  const tintColor = new THREE.Color();

  if (maxBroadleaf > 0) {
    const { trunkGeo, foliageGeo } = buildBroadleafTreeGeometries();
    stemFinish(barkMat);
    // Give the three forked boughs continuous roots in a slender, tapering trunk.
    const b=trunkGeo.attributes.position;
    for(let i=0;i<b.count;i++){
      const v=b.getY(i),k=i<96?.596:v<3.48?.38:1.05;
      b.setX(i,b.getX(i)*k);b.setZ(i,b.getZ(i)*k);
    }
    trunkGeo.computeVertexNormals();
    const v=foliageGeo.attributes.position;
    for(let i=0;i<v.count;i++){
      v.setX(i,v.getX(i)*1.13);v.setZ(i,v.getZ(i)*1.07);
      v.setY(i,4.24+(v.getY(i)-4.2)*.86);
    }
    foliageGeo.computeVertexNormals();
    const tInst = new THREE.InstancedMesh(trunkGeo, barkMat, maxBroadleaf);
    const fInst = new THREE.InstancedMesh(foliageGeo, broadleafLeafMat, maxBroadleaf);
    for (let i = 0; i < maxBroadleaf; i++) {
      const [tx, tz] = broadleafPositions[i];
      const sc=broadleafPositions[i][2]??(1.23+((i*19)%10)*.063);
      dummy.position.set(tx,walk.sample(tx,tz).y-.06,tz);
      dummy.rotation.set(0, (i * 2.1) % (Math.PI * 2), 0);
      dummy.scale.set(sc, sc*(broadleafPositions[i][3]||1), sc);
      dummy.updateMatrix();
      tInst.setMatrixAt(i, dummy.matrix);
      fInst.setMatrixAt(i, dummy.matrix);
      // 树冠阳光色温微差，避免千篇一律的纯绿
      tintColor.setHSL(0.22 + ((i % 7) - 3) * 0.012, 0.21, 0.83 + ((i % 5) - 2) * 0.04);
      fInst.setColorAt(i, tintColor);
    }
    tInst.instanceMatrix.needsUpdate = true;
    fInst.instanceMatrix.needsUpdate = true;
    if (fInst.instanceColor) fInst.instanceColor.needsUpdate = true;
    treeBlocks(scene,tInst,fInst);
  }

  if (maxPalms > 0) {
    const { trunkGeo, foliageGeo } = buildRoyalPalmGeometries();
    stemFinish(palmBarkMat);
    // Slender royal palm trunk, sweeping droop on older lower fronds.
    trunkGeo.scale(.71,1,.71);
    const pv=foliageGeo.attributes.position;
    for(let i=0;i<pv.count;i++){
      const x=pv.getX(i)-.53,z=pv.getZ(i),f=Math.hypot(x,z)/4.32;
      pv.setX(i,x*.93+.384);pv.setZ(i,z*.93);
      pv.setY(i,pv.getY(i)-(i<576?1.82:.28)*Math.pow(f,3.36));
    }
    foliageGeo.computeVertexNormals();
    const ptInst = new THREE.InstancedMesh(trunkGeo, palmBarkMat, maxPalms);
    const pfInst = new THREE.InstancedMesh(foliageGeo, palmLeafMat, maxPalms);
    for (let i = 0; i < maxPalms; i++) {
      const [px, pz] = palmPositions[i];
      const sc=palmPositions[i][2]??(1.04+((i*13)%8)*.029);
      dummy.position.set(px,walk.sample(px,pz).y-.06,pz);
      dummy.rotation.set(0, (i * 1.7) % (Math.PI * 2), 0);
      dummy.scale.set(sc, sc*(palmPositions[i][3]||1), sc);
      dummy.updateMatrix();
      ptInst.setMatrixAt(i, dummy.matrix);
      pfInst.setMatrixAt(i, dummy.matrix);
    }
    ptInst.instanceMatrix.needsUpdate = true;
    pfInst.instanceMatrix.needsUpdate = true;
    treeBlocks(scene,ptInst,pfInst);
  }

  // The two verified bus stops are street-level shelters in avenue.js.
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff5d6,
    emissive: new THREE.Color(0xffcc66),
    emissiveIntensity: 0.25,
    roughness: 0.2,
  });
  worldState.emissiveMats.push(lampBulbMat);

  const lampSpots=boulevard.lampSpots;
  let streetLightPools = null;
  if (lampSpots.length > 0) {
    const bulbParts = [];
    for (const sx of [-2.75, 2.75]) {
      const b = new THREE.BoxGeometry(0.75, 0.18, 0.34);
      b.translate(sx, 8.98, 0);
      bulbParts.push(b.toNonIndexed());
    }
    const lampBulbGeo = mergeGeometries(bulbParts, false);
    bulbParts.forEach((g) => g.dispose());

    const bulbInst = new THREE.InstancedMesh(lampBulbGeo, lampBulbMat, lampSpots.length);

    // 夜间路面暖黄光晕贴花（彻底解决晚上马路死黑！）
    const poolCanvas = document.createElement('canvas');
    poolCanvas.width = 128;
    poolCanvas.height = 128;
    const pCtx = poolCanvas.getContext('2d',{willReadFrequently:true});
    const pGrad = pCtx.createRadialGradient(64, 64, 4, 64, 64, 62);
    pGrad.addColorStop(0, 'rgba(255, 206, 118, 0.52)');
    pGrad.addColorStop(0.5, 'rgba(255, 178, 86, 0.22)');
    pGrad.addColorStop(1, 'rgba(255, 160, 60, 0)');
    pCtx.fillStyle = pGrad;
    pCtx.fillRect(0, 0, 128, 128);
    const poolTex = new THREE.CanvasTexture(poolCanvas);
    poolTex.colorSpace = THREE.SRGBColorSpace;
    const poolMat = new THREE.MeshBasicMaterial({
      map: poolTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const poolGeo = new THREE.PlaneGeometry(22, 22);
    poolGeo.rotateX(-Math.PI / 2);
    streetLightPools = new THREE.InstancedMesh(poolGeo, poolMat, lampSpots.length);
    streetLightPools.visible = false;

    const ld = new THREE.Object3D();
    lampSpots.forEach((sp, idx) => {
      ld.position.set(sp.x, 0.3, sp.z);
      ld.rotation.set(0, sp.heading, 0);
      ld.scale.set(1, 1, 1);
      ld.updateMatrix();
      bulbInst.setMatrixAt(idx, ld.matrix);
      ld.position.set(sp.x, 0.32, sp.z);
      ld.updateMatrix();
      streetLightPools.setMatrixAt(idx, ld.matrix);
    });
    bulbInst.instanceMatrix.needsUpdate = true;
    streetLightPools.instanceMatrix.needsUpdate = true;
    scene.add(bulbInst, streetLightPools);
  }

  // 7.1 ~ 7.4 使用 Blender 5.3 工程建模导出的高精度 .glb 地标，并按真实防城港地理坐标精准落位！
  const glbLoader = new GLTFLoader();

  // 7.1 阳光海岸三期起点（放在起点前方 22m、东侧人行道外缘 x=-21m，骑行出发正前方左侧一眼可见，且绝不占机动车道！）
  const s0 = worldState.startSample;
  const startGroup = new THREE.Group();
  startGroup.position.copy(s0.pos);
  startGroup.rotation.y = s0.heading;
  const shopAnchor = new THREE.Group();
  // Reference 08 is not mirrored: 表妹 is left of the gate, 七天 right.
  // Reflect the local v axis about the unchanged playable doorway v=5.35.
  shopAnchor.position.set(-35.4, 0.19, -48.7);
  shopAnchor.scale.z=-1;
  shopAnchor.rotation.y = Math.PI;
  startGroup.add(shopAnchor);
  shops(shopAnchor);
  rooms(shopAnchor,walk,makeSignTexture);
  sevenRoom(shopAnchor,walk);taproom(shopAnchor,walk);
  arcade(shopAnchor);gateDetails(shopAnchor);
  const entryTree=buildBroadleafTreeGeometries();
  const canopy=new THREE.Group();
  canopy.add(new THREE.Mesh(entryTree.trunkGeo,barkMat.clone()),new THREE.Mesh(entryTree.foliageGeo,broadleafLeafMat));
  canopy.position.set(-1.18,.22,.46);canopy.scale.set(.77,1.15,.77);
  shopAnchor.add(canopy);

  glbLoader.load('./models/sunshine_shops.glb', (gltf) => {
    gltf.scene.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    const replaced=[];
    gltf.scene.traverse(o=>{if(/^((BM|S7)_(Building|Glass|Mullion)|Scoot(Body|W1|W2))/.test(o.name))replaced.push(o);});
    replaced.forEach(o=>o.removeFromParent());
    shopAnchor.add(bakedLandmark(gltf.scene));
  });

  // 高清中文字牌精准贴合在 Blender 招牌箱体正面
  const bmSignFace = new THREE.Mesh(
    new THREE.PlaneGeometry(7.1, 1.48),
    new THREE.MeshBasicMaterial({ map: fascia('表妹便利店',true) })
  );
  bmSignFace.position.set(-0.35, 4.15, 6.5);
  bmSignFace.rotation.y = -Math.PI / 2;
  shopAnchor.add(bmSignFace);

  const s7SignTex = fascia('七天便利店',false);
  for (const sy of [3.65, 5.45]) {
    const s7Face = new THREE.Mesh(new THREE.PlaneGeometry(7.1, 1.28), new THREE.MeshBasicMaterial({ map: s7SignTex }));
    s7Face.position.set(-0.35, sy, -7.5);
    s7Face.rotation.y = -Math.PI / 2;
    shopAnchor.add(s7Face);
  }
  scene.add(startGroup);
  worldState.hall=hall(scene,walk);

  // 7.2 图 01 的天桥轮廓和图 03 的蓝色氛围为参考，位置和跨度按通行净空推定。
  const sBridge = sampleCenterline(missionRoute, 0.16);
  const footbridge = new THREE.Group();
  footbridge.position.copy(sBridge.pos);
  footbridge.scale.x=1.08;
  footbridge.rotation.y = sBridge.heading;
  glbLoader.load('./models/bbw_footbridge.glb', (gltf) => {
    gltf.scene.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        if(o.material && o.material.name==='BridgeSteel')o.material.metalness=.22;
        if (o.material && o.material.name === 'NeonRing') {
          o.material.emissiveIntensity=worldState.mode==='day'?.45:1.6;
          worldState.emissiveMats.push(o.material);
        }
      }
    });
    const patches=[];
    gltf.scene.traverse(o=>{if(/^(NeonRing_|StairRail_|StairRun_|StairPillar_)/.test(o.name))patches.push(o);});
    patches.forEach(o=>o.removeFromParent());
    footbridge.add(bakedLandmark(gltf.scene));
  });
  const pRed = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.24, 0.26), new THREE.MeshBasicMaterial({ color: 0xff2222 }));
  pRed.position.set(-17.9, 5.65, 2.24);
  const pBlue = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.24, 0.26), new THREE.MeshBasicMaterial({ color: 0x2288ff }));
  pBlue.position.set(-18.5, 5.65, 2.24);
  footbridge.add(pRed, pBlue);
  worldState.policeRed = pRed;
  worldState.policeBlue = pBlue;
  scene.add(footbridge);
  for(const d of [-19.66,0,19.66])for(const t of [-1.3,1.3])walk.post(...walk.xy(sBridge,d,t),.46,'pier');
  // Layer-specific walk barriers are handled by the pedestrian-overpass model.

  // 7.3 倒水坳大桥标志性白色抛物线连拱段（t=0.68，加载 Blender daoshuiao_bridge.glb）
  const sArch = sampleCenterline(missionRoute, 0.68);
  const archGroup = new THREE.Group();
  archGroup.position.copy(sArch.pos);
  archGroup.scale.x=1.42; // guard axes ±18.74; keep traffic lanes clear
  archGroup.rotation.y = sArch.heading;
  glbLoader.load('./models/daoshuiao_bridge.glb', (gltf) => {
    gltf.scene.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    const sections=[];
    gltf.scene.traverse(o=>{if(/^Arch_/.test(o.name))sections.push(o);});
    sections.forEach(o=>o.removeFromParent());
    archGroup.add(bakedLandmark(gltf.scene));
  });
  scene.add(archGroup);
  for(const d of [-18.75,18.75,-24.48,24.48])walk.line(walk.xy(sArch,d,-44),walk.xy(sArch,d,44),'bridge',.29);
  bridgeDetails(footbridge,archGroup);
  const setBridgeLights=spans(footbridge,archGroup);

  // 7.4 西湾广场标识。南端采用游戏任务定位，并非桃花湾广场或经实测的广场入口。
  const sGoal = worldState.goalSample;
  const goalGroup = new THREE.Group();
  goalGroup.position.copy(sGoal.pos);
  goalGroup.rotation.y = sGoal.heading;
  const plazaAnchor = new THREE.Group();
  plazaAnchor.position.set(-21.6, 0.16, -6.0);
  plazaAnchor.rotation.y = Math.PI;
  goalGroup.add(plazaAnchor);

  glbLoader.load('./models/xiwan_plaza_landmark.glb', (gltf) => {
    gltf.scene.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    plazaAnchor.add(bakedLandmark(gltf.scene));
  });

  plazaDetail(plazaAnchor);
  const chars = ['西', '湾', '广', '场'];
  chars.forEach((ch, idx) => {
    const zPos = 5.4 - idx * 3.6;
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(2.45, 2.55),
      new THREE.MeshBasicMaterial({map:plazaGlyph(ch),alphaTest:.45})
    );
    face.position.set(-0.08, 2.9, zPos);
    face.rotation.y = -Math.PI / 2;
    plazaAnchor.add(face);
    const rear=face.clone();rear.rotation.y=Math.PI/2;rear.position.set(.08,2.9,-zPos);plazaAnchor.add(rear);
  });

  const goalRing = new THREE.Mesh(
    new THREE.CylinderGeometry(4.4, 4.4, 0.35, 32, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.92, side: THREE.DoubleSide })
  );
  goalRing.position.set(9, 0.36, 0);
  goalGroup.add(goalRing);
  scene.add(goalGroup);
  walk.line(walk.xy(sGoal,-21.6,-2.25),walk.xy(sGoal,-21.6,14.25),'planter',1.6);
  worldState.goalRing = goalRing;

  // 8) 真正的 3D 发光无人机点阵排字（约 600 架无人机光点，致敬 PDF 样例 580 架无人机排字！）
  const droneGroup = new THREE.Group();
  const dc = document.createElement('canvas');
  dc.width = 480;
  dc.height = 120;
  const dCtx = dc.getContext('2d',{willReadFrequently:true});
  dCtx.fillStyle = '#000';
  dCtx.fillRect(0, 0, 480, 120);
  dCtx.fillStyle = '#fff';
  dCtx.font = '900 44px "Arial Black", sans-serif';
  dCtx.textAlign = 'center';
  dCtx.textBaseline = 'middle';
  dCtx.fillText('FANGCHENGGANG', 240, 40);
  dCtx.font = '800 28px "PingFang SC", sans-serif';
  dCtx.fillText('北 部 湾 大 道', 240, 88);
  const imgData = dCtx.getImageData(0, 0, 480, 120).data;

  const dronePos = [];
  const droneColors = [];
  for (let y = 0; y < 120; y += 4) {
    for (let x = 0; x < 480; x += 4) {
      const idx = (y * 480 + x) * 4;
      if (imgData[idx] > 140) {
        const px = (x - 240) * 0.62;
        const py = (60 - y) * 0.62;
        const pz = ((x + y) % 5 - 2) * 0.6;
        dronePos.push(px, py, pz);
        if (y < 62) droneColors.push(0.45, 0.92, 1.0); // 青蓝上行
        else droneColors.push(1.0, 0.84, 0.32); // 金黄下行
      }
    }
  }
  const droneGeo = new THREE.BufferGeometry();
  droneGeo.setAttribute('position', new THREE.Float32BufferAttribute(dronePos, 3));
  droneGeo.setAttribute('color', new THREE.Float32BufferAttribute(droneColors, 3));

  const glowC = document.createElement('canvas');
  glowC.width = 64;
  glowC.height = 64;
  const gCtx = glowC.getContext('2d',{willReadFrequently:true});
  const gRad = gCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
  gRad.addColorStop(0, 'rgba(255,255,255,1)');
  gRad.addColorStop(0.35, 'rgba(200,245,255,0.85)');
  gRad.addColorStop(1, 'rgba(0,0,0,0)');
  gCtx.fillStyle = gRad;
  gCtx.fillRect(0, 0, 64, 64);
  const glowTex = new THREE.CanvasTexture(glowC);

  const dronePoints = new THREE.Points(
    droneGeo,
    new THREE.PointsMaterial({
      size: 6.5,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  droneGroup.add(dronePoints);
  droneGroup.position.set(sGoal.pos.x - 140, 128, sGoal.pos.z - 120);
  droneGroup.rotation.y = Math.PI - .55;
  droneGroup.visible = false;
  scene.add(droneGroup);
  worldState.droneGroup = droneGroup;

  // 在 update 中加入无人机编队柔和悬停呼吸
  const origUpdate = worldState.update;
  worldState.update = (elapsed) => {
    bay.update(elapsed);tidal.update(elapsed);boulevard.update(elapsed);
    origUpdate(elapsed);
    if (droneGroup.visible) {
      droneGroup.position.y = 128 + Math.sin(elapsed * 1.4) * 2.5;
    }
  };

  // 白天 / 日落 / 夜景三态切换（全面优化日落与夜景可视亮度与路灯光带）
  worldState.setTimeOfDay = (mode) => {
    worldState.mode = mode;
    setCastMode(mode);setBridgeLights(mode);
    skyBounce.value.setHex(mode==='night'?0x495676:mode==='day'?0x9bbad7:0xd9bca2);
    skyMat.map = worldState.skyTextures[mode] || worldState.skyTextures.day;
    skyMat.needsUpdate = true;
    if (mode === 'day') {
      scene.fog = new THREE.FogExp2(0xb8cee0, 0.00112);
      sun.color.setHex(0xfff5e0);
      sun.intensity = 2.35;
      sun.position.set(-450, 620, 280);
      hemi.color.setHex(0xdef0ff);
      hemi.groundColor.setHex(0x4c6048);
      hemi.intensity = 1.15;
      tidal.mode(mode);
      facadeMats.forEach((m) => (m.emissiveIntensity = 0.08));
      worldState.emissiveMats.forEach((m) => (m.emissiveIntensity = 0.45));
      if (streetLightPools) streetLightPools.visible = false;
      droneGroup.visible = false;
    } else if (mode === 'sunset') {
      scene.fog = new THREE.FogExp2(0xf2cbab, 0.00146);
      sun.color.setHex(0xffd197);
      sun.intensity = 3.35;
      sun.position.set(-560, 224, 485);
      hemi.color.setHex(0xc7d8f4);
      hemi.groundColor.setHex(0x847767);
      hemi.intensity = 1.94;
      tidal.mode(mode);
      facadeMats.forEach((m) => (m.emissiveIntensity = .21));
      worldState.emissiveMats.forEach((m) => (m.emissiveIntensity = 1.6));
      if (streetLightPools) streetLightPools.visible = true;
      droneGroup.visible = false;
    } else {
      scene.fog = new THREE.FogExp2(0x0f1c34, 0.00050);
      sun.color.setHex(0x88aaff);
      sun.intensity = 0.92;
      sun.position.set(-220, 340, 140);
      hemi.color.setHex(0x889fc8);
      hemi.groundColor.setHex(0x44546d);
      hemi.intensity = .94;
      tidal.mode(mode);
      facadeMats.forEach((m) => (m.emissiveIntensity = .78));
      worldState.emissiveMats.forEach((m) => (m.emissiveIntensity = 3.5));
      if (streetLightPools) streetLightPools.visible = true;
      droneGroup.visible = true;
    }
  };

  worldState.city=upgradeStreet({scene,world:worldState,walk,axis,shopAnchor,arch:archGroup,foot:footbridge,plaza:plazaAnchor,roadMats:{trunkRoadMat,majorRoadMat,minorRoadMat,sidewalkMat},palmPositions,broadleafPositions,palmLeafMat,broadleafLeafMat,palmBarkMat,barkMat,boulevard,skyBounce});
  worldState.setTimeOfDay('sunset');
  return worldState;
}
