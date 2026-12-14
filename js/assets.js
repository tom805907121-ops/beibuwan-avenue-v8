import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * 专门对照防城港实景图（01-新华网航拍、08-阳光海岸三期街景、10-倒水坳大桥、12-滨海航拍）
 * 程序化生成高精细度 1024px 建筑 PBR 贴图（Albedo + Bump + Night Emission）与植物叶片 Alpha 贴图，
 * 以及多枝干+羽状叶大王椰、多层次阔叶榕树的高还原 3D 植物几何体。
 */

// 1) 高精防城港实景建筑立面 PBR 生成器（带真实内凹暗窗、挑出阳台栏杆、竖向壁柱与凹凸法线深度）
export function createFangchenggangFacadeMaterials() {
  const styles = [
    {
      name: 'sunshine_cream', // 阳光海岸标志性暖米黄高层（对照 01 号图主体）
      wallA: '#e5d3b5',
      wallB: '#d6c19e',
      trim: '#f2e8d5',
      railing: '#453e38',
      glass: '#28384a',
      glassHi: '#4a6580',
      roughness: 0.72,
      metalness: 0.06,
      cols: 6,
      rows: 8,
    },
    {
      name: 'sunshine_sand', // 暖沙棕/浅杏色滨海高层（对照 01 号图前排）
      wallA: '#d9be9c',
      wallB: '#c8ab86',
      trim: '#eee0c9',
      railing: '#3d3630',
      glass: '#253445',
      glassHi: '#435e78',
      roughness: 0.75,
      metalness: 0.05,
      cols: 6,
      rows: 8,
    },
    {
      name: 'coastal_white_modern', // 洁白海景现代公寓（对照 01 号图中上部白色弧形/板式楼群）
      wallA: '#ebeef2',
      wallB: '#dce2ea',
      trim: '#ffffff',
      railing: '#506070',
      glass: '#2b4764',
      glassHi: '#6290bc',
      roughness: 0.52,
      metalness: 0.14,
      cols: 7,
      rows: 8,
    },
    {
      name: 'terracotta_warm', // 红陶暖砖海滨住宅
      wallA: '#cc9778',
      wallB: '#b98364',
      trim: '#ebd8c4',
      railing: '#382d28',
      glass: '#233242',
      glassHi: '#445d75',
      roughness: 0.78,
      metalness: 0.04,
      cols: 6,
      rows: 8,
    },
    {
      name: 'glass_tower', // 西湾港口蓝灰玻璃幕墙地标塔楼
      wallA: '#3b536b',
      wallB: '#2d4156',
      trim: '#8ba4bc',
      railing: '#1e2c3b',
      glass: '#244568',
      glassHi: '#6ea4d4',
      roughness: 0.2,
      metalness: 0.45,
      cols: 8,
      rows: 10,
    },
    {
      name: 'street_podium', // 阳光海岸 2 层石材底商（对照 08 号图干挂石材+玻璃橱窗+彩色招牌）
      wallA: '#c7b59e',
      wallB: '#8e7c68',
      trim: '#e4d8c8',
      railing: '#2b2b2e',
      glass: '#1c2836',
      glassHi: '#4d6a88',
      roughness: 0.65,
      metalness: 0.12,
      cols: 4,
      rows: 2,
      isPodium: true,
    },
  ];

  return styles.map((st, sIdx) => {
    const W = 1024;
    const H = 1024;

    const cAlb = document.createElement('canvas');
    cAlb.width = W;
    cAlb.height = H;
    const ctx = cAlb.getContext('2d');

    const cBump = document.createElement('canvas');
    cBump.width = W;
    cBump.height = H;
    const bCtx = cBump.getContext('2d');

    const cEmi = document.createElement('canvas');
    cEmi.width = W;
    cEmi.height = H;
    const eCtx = cEmi.getContext('2d');

    // 底色墙面
    ctx.fillStyle = st.wallA;
    ctx.fillRect(0, 0, W, H);
    bCtx.fillStyle = '#c8c8c8'; // 墙体凸出
    bCtx.fillRect(0, 0, W, H);
    eCtx.fillStyle = '#000000';
    eCtx.fillRect(0, 0, W, H);

    // 细腻真石漆/墙面微颗粒质感
    for (let i = 0; i < 4500; i++) {
      const x = (i * 197 + sIdx * 53) % W;
      const y = (i * 313 + sIdx * 97) % H;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.045)';
      ctx.fillRect(x, y, 4, 4);
    }

    const cellW = W / st.cols;
    const cellH = H / st.rows;
    const signColors = ['#d94e1f', '#1d6ec8', '#228b52', '#e69b1e', '#b8283c'];

    for (let r = 0; r < st.rows; r++) {
      const y0 = r * cellH;
      // 水平楼层腰线/挑出阳台底板阴影
      ctx.fillStyle = st.trim;
      ctx.fillRect(0, y0, W, Math.max(8, cellH * 0.12));
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(0, y0 + Math.max(8, cellH * 0.12), W, 6);

      bCtx.fillStyle = '#ffffff'; // 楼层挑板最高
      bCtx.fillRect(0, y0, W, Math.max(8, cellH * 0.12));

      for (let c = 0; c < st.cols; c++) {
        const x0 = c * cellW;
        // 竖向壁柱区分
        if (c % 2 === 0) {
          ctx.fillStyle = st.wallB;
          ctx.fillRect(x0, y0 + cellH * 0.12, cellW * 0.11, cellH * 0.88);
          bCtx.fillStyle = '#e6e6e6';
          bCtx.fillRect(x0, y0 + cellH * 0.12, cellW * 0.11, cellH * 0.88);
        }

        // 内凹窗洞与阳台玻璃
        const padX = cellW * 0.16;
        const padTop = cellH * 0.20;
        const winW = cellW - padX * 2;
        const winH = cellH * (st.isPodium ? 0.62 : 0.68);
        const wx = x0 + padX;
        const wy = y0 + padTop;

        // 窗洞深度阴影
        ctx.fillStyle = 'rgba(12,16,24,0.65)';
        ctx.fillRect(wx - 4, wy - 4, winW + 8, winH + 6);

        // 玻璃渐变反光（天空蓝反光感）
        const gGrad = ctx.createLinearGradient(wx, wy, wx + winW, wy + winH);
        gGrad.addColorStop(0, st.glassHi);
        gGrad.addColorStop(0.45, st.glass);
        gGrad.addColorStop(1, '#141e2a');
        ctx.fillStyle = gGrad;
        ctx.fillRect(wx, wy, winW, winH);

        // 凹凸图：窗洞内凹（深灰）
        bCtx.fillStyle = '#303030';
        bCtx.fillRect(wx, wy, winW, winH);

        // 窗棂分隔竖条
        ctx.fillStyle = st.railing;
        ctx.fillRect(wx + winW * 0.48, wy, 4, winH);

        // 住宅阳台栏杆（下半部）
        if (!st.isPodium && st.name !== 'glass_tower') {
          const railY = wy + winH * 0.56;
          const railH = winH * 0.44;
          ctx.fillStyle = 'rgba(235, 224, 206, 0.25)';
          ctx.fillRect(wx, railY, winW, railH);
          ctx.fillStyle = st.railing;
          ctx.fillRect(wx, railY, winW, 5);
          for (let bar = 1; bar < 6; bar++) {
            ctx.fillRect(wx + (winW / 6) * bar, railY, 3, railH);
          }
          bCtx.fillStyle = '#9a9a9a';
          bCtx.fillRect(wx, railY, winW, 5);
        }

        // 底商彩色招牌（对照 08 号图）
        if (st.isPodium && r === 1) {
          ctx.fillStyle = signColors[(c + sIdx) % signColors.length];
          ctx.fillRect(wx - 6, y0 + 18, winW + 12, cellH * 0.18);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(wx + 12, y0 + 36, winW * 0.55, 14);
        }

        // 夜间亮灯房间（随机自然亮起 38% 的暖黄/冷白房间，不死板）
        const hash = Math.abs(Math.sin((r * 31 + c * 17 + sIdx * 13) * 12.9898) * 43758.5453) % 1;
        if (hash < (st.isPodium ? 0.85 : 0.36)) {
          eCtx.fillStyle = st.isPodium
            ? '#ffe3ad'
            : hash < 0.26
              ? '#ffd894'
              : '#d4ebff';
          eCtx.fillRect(wx + 4, wy + 4, winW - 8, winH * 0.65);
        }
      }
    }

    const albTex = new THREE.CanvasTexture(cAlb);
    const bumpTex = new THREE.CanvasTexture(cBump);
    const emiTex = new THREE.CanvasTexture(cEmi);
    for (const t of [albTex, bumpTex, emiTex]) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 8;
    }
    albTex.colorSpace = THREE.SRGBColorSpace;
    emiTex.colorSpace = THREE.SRGBColorSpace;

    return new THREE.MeshStandardMaterial({
      map: albTex,
      bumpMap: bumpTex,
      bumpScale: 0.42,
      emissiveMap: emiTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.08,
      roughness: st.roughness,
      metalness: st.metalness,
    });
  });
}

// 2) 高精红瓦屋顶材质（对照 01 号图满城地中海红陶瓦片）
export function createTerracottaRoofMaterial() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#b44d36';
  ctx.fillRect(0, 0, 512, 512);
  // 瓦垄条纹
  for (let y = 0; y < 512; y += 24) {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(0, y, 512, 4);
    ctx.fillStyle = 'rgba(255,215,175,0.12)';
    ctx.fillRect(0, y + 4, 512, 4);
  }
  for (let x = 0; x < 512; x += 20) {
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(x, 0, 3, 512);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.05, side: THREE.DoubleSide });
}

// 3) 高精阔叶树叶簇 Alpha 透明贴图（告别多面体绿石头！）
export function createBroadleafFoliageTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 512);

  const greens = ['#1f5624', '#2a6b2d', '#377e36', '#4a9440', '#5fa649', '#255f28'];
  // 画 180 片有机分布的真实椭圆形树叶簇（中心密、边缘疏，自然透光）
  for (let i = 0; i < 190; i++) {
    const ang = (i * 2.39996) % (Math.PI * 2); // 黄金角分布
    const dist = Math.sqrt(i / 190) * 195;
    const x = 256 + Math.cos(ang) * dist + Math.sin(i * 7) * 14;
    const y = 256 + Math.sin(ang) * dist + Math.cos(i * 5) * 14;
    const rx = 20 + (i % 5) * 6;
    const ry = 11 + (i % 4) * 4;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang + (i % 3) * 0.4);
    ctx.fillStyle = greens[i % greens.length];
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    // 叶片高光叶脉
    ctx.strokeStyle = 'rgba(180,235,140,0.28)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.7, 0);
    ctx.lineTo(rx * 0.7, 0);
    ctx.stroke();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 4) 高精大王椰羽状复叶 Alpha 透明贴图（每一片都是清晰羽状棕榈叶！）
export function createPalmFrondTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 512);

  // 中央叶轴
  ctx.strokeStyle = '#4e7a34';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(128, 505);
  ctx.lineTo(128, 16);
  ctx.stroke();

  // 两侧 26 对细长尖锐羽状小叶
  for (let i = 0; i < 26; i++) {
    const t = i / 25;
    const y = 485 - t * 455;
    const span = Math.sin(Math.pow(t, 0.72) * Math.PI) * 116;
    for (const side of [-1, 1]) {
      ctx.fillStyle = i % 2 === 0 ? '#2f7a32' : '#3d8f3c';
      ctx.beginPath();
      ctx.moveTo(128, y);
      ctx.quadraticCurveTo(128 + side * span * 0.55, y - 18, 128 + side * span, y - 4);
      ctx.quadraticCurveTo(128 + side * span * 0.5, y + 6, 128, y + 9);
      ctx.closePath();
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 5) 构建高精多枝干阔叶榕树几何体（自然圆润树干 + 丰满层次交叉叶簇）
export function buildBroadleafTreeGeometries() {
  const trunkParts = [];
  // 主干略微锥形过渡，根部微粗
  const main = new THREE.CylinderGeometry(0.18, 0.34, 3.8, 8);
  main.translate(0, 1.9, 0);
  trunkParts.push(main.toNonIndexed());

  // 3 根紧贴主干顶部的斜枝（终点隐藏在树冠内部，避免生硬外露折角）
  const branchSpecs = [
    [0.32, 3.55, 0.18, 0.34, 0.22, 1.6],
    [-0.34, 3.45, -0.2, -0.36, -0.2, 1.55],
    [0.12, 3.6, -0.34, -0.15, 0.35, 1.5],
  ];
  for (const [bx, by, bz, rz, rx, len] of branchSpecs) {
    const br = new THREE.CylinderGeometry(0.08, 0.14, len, 6);
    br.rotateZ(rz);
    br.rotateX(rx);
    br.translate(bx, by, bz);
    trunkParts.push(br.toNonIndexed());
  }
  const trunkGeo = mergeGeometries(trunkParts, false);
  trunkParts.forEach((g) => g.dispose());

  // 16 张立体交叉有机树叶卡，更低沉饱满，覆盖枝干接头
  const leafParts = [];
  const cardCenters = [
    [0, 5.2, 0, 4.1],
    [1.35, 4.5, 0.65, 3.3],
    [-1.35, 4.4, -0.65, 3.4],
    [0.65, 4.6, -1.35, 3.2],
    [-0.7, 4.7, 1.25, 3.3],
    [0.1, 6.1, 0.15, 3.0],
    [-1.1, 5.3, 0.85, 2.9],
    [1.1, 5.2, -0.85, 2.9],
  ];
  cardCenters.forEach(([cx, cy, cz, sz], idx) => {
    for (let k = 0; k < 2; k++) {
      const card = new THREE.PlaneGeometry(sz, sz);
      card.rotateY(idx * 0.85 + k * Math.PI * 0.5);
      card.rotateX(k === 0 ? 0.3 : -0.26);
      card.translate(cx, cy, cz);
      leafParts.push(card.toNonIndexed());
    }
  });
  const foliageGeo = mergeGeometries(leafParts, false);
  leafParts.forEach((g) => g.dispose());

  return { trunkGeo, foliageGeo };
}

// 6) 构建高精防城港大王椰几何体（微弯多段环纹树干 + 14 片舒展拱形羽状棕榈叶）
export function buildRoyalPalmGeometries() {
  const trunkParts = [];
  let y = 0;
  let x = 0;
  for (let s = 0; s < 5; s++) {
    const h = 1.95;
    const rTop = s === 4 ? 0.15 : 0.25 - s * 0.024;
    const rBot = s === 0 ? 0.34 : 0.27 - s * 0.024;
    const seg = new THREE.CylinderGeometry(rTop, rBot, h + 0.1, 8);
    seg.rotateZ(-0.025 * s);
    seg.translate(x + s * 0.04, y + h * 0.5, 0);
    trunkParts.push(seg.toNonIndexed());
    y += h;
    x += s * 0.045;
  }
  const trunkGeo = mergeGeometries(trunkParts, false);
  trunkParts.forEach((g) => g.dispose());

  // 14 片分上下两层的优雅拱形羽状棕榈叶
  const frondParts = [];
  const topX = x + 0.08;
  const topY = y + 0.25;
  for (let i = 0; i < 14; i++) {
    const isUpper = i >= 8;
    const ang = (i / (isUpper ? 6 : 8)) * Math.PI * 2 + (isUpper ? 0.35 : 0);
    const frondLen = isUpper ? 3.5 : 4.5;
    const plane = new THREE.PlaneGeometry(1.65, frondLen, 1, 6);
    const pos = plane.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      const py = pos.getY(v);
      const u = (py + frondLen * 0.5) / frondLen;
      const dist = u * (frondLen * 0.94);
      const archY = isUpper
        ? Math.sin(u * Math.PI * 0.85) * 1.75 - u * u * 0.55
        : Math.sin(u * Math.PI * 0.72) * 1.25 - u * u * 1.45;
      pos.setY(v, archY);
      pos.setZ(v, dist);
    }
    plane.computeVertexNormals();
    plane.rotateY(ang);
    plane.translate(topX, topY, 0);
    frondParts.push(plane.toNonIndexed());
  }
  const foliageGeo = mergeGeometries(frondParts, false);
  frondParts.forEach((g) => g.dispose());

  return { trunkGeo, foliageGeo };
}

// 7) 程序化生成防城港海滨草坪/公园地面肌理贴图（告别大片单调纯绿塑料地）
export function createCoastalLandTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5e7a4e';
  ctx.fillRect(0, 0, 512, 512);

  // 柔和草地色块斑驳
  for (let i = 0; i < 420; i++) {
    const x = (i * 173) % 512;
    const y = (i * 257) % 512;
    const r = 12 + (i % 5) * 9;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(112, 145, 86, 0.22)' : i % 3 === 1 ? 'rgba(66, 94, 54, 0.20)' : 'rgba(148, 152, 114, 0.14)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // 细微草叶与土壤颗粒
  for (let i = 0; i < 6000; i++) {
    const x = (i * 97 + 13) % 512;
    const y = (i * 193 + 29) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(95, 95);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
