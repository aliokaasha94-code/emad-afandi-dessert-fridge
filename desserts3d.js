import * as THREE from "three";

// =========================================================
// Helpers: Noise, Sobel Normal Maps & UV Normalization
// =========================================================
function hash2(x, y, seed = 1) {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

function fbm(x, y, seed = 1, octaves = 3) {
  let val = 0, amp = 0.5, freq = 1;
  for (let o = 0; o < octaves; o++) {
    const ix = Math.floor(x * freq), iy = Math.floor(y * freq);
    const fx = x * freq - ix, fy = y * freq - iy;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy, seed + o * 17);
    const b = hash2(ix + 1, iy, seed + o * 17);
    const c = hash2(ix, iy + 1, seed + o * 17);
    const d = hash2(ix + 1, iy + 1, seed + o * 17);
    val += amp * ((a + (b - a) * ux) + ((c - a) + (a - b - c + d) * ux) * uy);
    amp *= 0.5;
    freq *= 2.02;
  }
  return val;
}

function heightToNormalTexture(heightCanvas, strength = 2.2) {
  const w = heightCanvas.width, h = heightCanvas.height;
  const src = heightCanvas.getContext("2d").getImageData(0, 0, w, h).data;
  const out = document.createElement("canvas");
  out.width = w; out.height = h;
  const octx = out.getContext("2d");
  const dst = octx.createImageData(w, h);
  const d = dst.data;
  const lum = (x, y) => src[((Math.max(0, Math.min(h - 1, y)) * w) + Math.max(0, Math.min(w - 1, x))) * 4] / 255;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (lum(x + 1, y) - lum(x - 1, y)) * strength;
      const dy = (lum(x, y + 1) - lum(x, y - 1)) * strength;
      let nx = -dx, ny = -dy, nz = 1;
      const len = Math.hypot(nx, ny, nz) || 1;
      const i = (y * w + x) * 4;
      d[i] = Math.round(((nx / len) * 0.5 + 0.5) * 255);
      d[i + 1] = Math.round(((ny / len) * 0.5 + 0.5) * 255);
      d[i + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
      d[i + 3] = 255;
    }
  }
  octx.putImageData(dst, 0, 0);
  const tex = new THREE.CanvasTexture(out);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return [c, c.getContext("2d")];
}

function toSRGB(canvas, repeatX = 1, repeatY = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

function organicDisplace(geo, amp = 0.002, seed = 1) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const n = (fbm(x * 18 + seed, z * 18 + y * 12, seed, 2) - 0.5) * 2 * amp;
    pos.setXYZ(i, x + n, y + n * 0.55, z + n);
  }
  geo.computeVertexNormals();
  return geo;
}

function roundedRectShape(w, d, r) {
  const s = new THREE.Shape();
  const hw = w / 2, hd = d / 2, rad = Math.min(r, hw * 0.45, hd * 0.45);
  s.moveTo(-hw + rad, -hd);
  s.lineTo(hw - rad, -hd);
  s.quadraticCurveTo(hw, -hd, hw, -hd + rad);
  s.lineTo(hw, hd - rad);
  s.quadraticCurveTo(hw, hd, hw - rad, hd);
  s.lineTo(-hw + rad, hd);
  s.quadraticCurveTo(-hw, hd, -hw, hd - rad);
  s.lineTo(-hw, -hd + rad);
  s.quadraticCurveTo(-hw, -hd, -hw + rad, -hd);
  return s;
}

// Curved-back round pie slice shape (tip at origin/front, circular arc at back!)
function makePieSliceShape(radius = 0.23, angle = 0.86) {
  const s = new THREE.Shape();
  const half = angle / 2;
  // Move tip slightly forward so slice sits visually centered
  const zShift = radius * 0.48;
  s.moveTo(0, -zShift);
  const segs = 20;
  for (let i = 0; i <= segs; i++) {
    const a = -half + (angle * i) / segs;
    const x = Math.sin(a) * radius;
    const y = Math.cos(a) * radius - zShift;
    s.lineTo(x, y);
  }
  s.closePath();
  return s;
}

function normalizeExtrudePlanarUVs(geo, w, d) {
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) + w / 2) / w, (pos.getZ(i) + d / 2) / d);
  }
  uv.needsUpdate = true;
}

// Side-mapped UV for pie slices so painted cake layers wrap horizontally around the slice
function applySliceHeightUVs(geo, height) {
  const pos = geo.attributes.position, norm = geo.attributes.normal, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const ny = Math.abs(norm.getY(i));
    if (ny < 0.5) {
      // Side wall: U along horizontal perimeter, V along cake height [0..1]
      const u = (pos.getX(i) + pos.getZ(i)) * 4.5 + 0.5;
      const v = Math.max(0, Math.min(1, pos.getY(i) / height));
      uv.setXY(i, u, v);
    } else {
      // Top/bottom: planar map
      uv.setXY(i, pos.getX(i) * 4.2 + 0.5, pos.getZ(i) * 4.2 + 0.5);
    }
  }
  uv.needsUpdate = true;
}

// =========================================================
// Shared High-Res Painted PBR Textures
// =========================================================
let _shared = null;
function getSharedTextures() {
  if (_shared) return _shared;

  // 1) Warm Golden Honey-Oak Wood PBR (matches Emad Afandi menu trays!)
  const [woodC, wCtx] = makeCanvas(512, 512);
  const [woodH, whCtx] = makeCanvas(512, 512);
  const [woodR, wrCtx] = makeCanvas(512, 512);
  const wGrad = wCtx.createLinearGradient(0, 0, 512, 0);
  wGrad.addColorStop(0, "#b8864c");
  wGrad.addColorStop(0.28, "#cea063");
  wGrad.addColorStop(0.55, "#ab7942");
  wGrad.addColorStop(0.82, "#c69658");
  wGrad.addColorStop(1, "#b17f47");
  wCtx.fillStyle = wGrad; wCtx.fillRect(0, 0, 512, 512);
  whCtx.fillStyle = "#808080"; whCtx.fillRect(0, 0, 512, 512);
  wrCtx.fillStyle = "#a8a8a8"; wrCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 320; i++) {
    const x = hash2(i, 1, 3) * 512;
    const width = 0.8 + hash2(i, 2, 3) * 3.8;
    const isDark = hash2(i, 4, 3) > 0.36;
    const drift = Math.sin(i * 0.25) * 4;
    wCtx.strokeStyle = isDark ? `rgba(76, 44, 18, ${0.12 + hash2(i, 5, 3) * 0.2})` : `rgba(240, 204, 148, ${0.12 + hash2(i, 6, 3) * 0.14})`;
    wCtx.lineWidth = width;
    wCtx.beginPath();
    wCtx.moveTo(x, 0);
    wCtx.bezierCurveTo(x + drift, 170, x - drift, 340, x + drift * 0.5, 512);
    wCtx.stroke();
    whCtx.strokeStyle = isDark ? "rgb(90,90,90)" : "rgb(172,172,172)";
    whCtx.lineWidth = width;
    whCtx.beginPath(); whCtx.moveTo(x, 0); whCtx.lineTo(x + drift * 0.5, 512); whCtx.stroke();
    wrCtx.strokeStyle = isDark ? "rgb(205,205,205)" : "rgb(142,142,142)";
    wrCtx.lineWidth = width;
    wrCtx.beginPath(); wrCtx.moveTo(x, 0); wrCtx.lineTo(x + drift * 0.5, 512); wrCtx.stroke();
  }
  // Subtle organic dark oak knot for realism
  const knotG = wCtx.createRadialGradient(256, 390, 2, 256, 390, 22);
  knotG.addColorStop(0, "rgba(48,26,10,0.65)");
  knotG.addColorStop(0.5, "rgba(74,44,18,0.28)");
  knotG.addColorStop(1, "rgba(74,44,18,0)");
  wCtx.fillStyle = knotG; wCtx.beginPath(); wCtx.ellipse(256, 390, 14, 24, 0.2, 0, Math.PI * 2); wCtx.fill();

  // 2) Fine Sponge / Crumb Normal Map
  const [spH, spCtx] = makeCanvas(256, 256);
  spCtx.fillStyle = "#888888"; spCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 950; i++) {
    const x = hash2(i, 1, 21) * 256, y = hash2(i, 2, 21) * 256;
    const r = 0.9 + hash2(i, 3, 21) * 2.6;
    const v = hash2(i, 4, 21) > 0.45 ? 45 : 195;
    spCtx.fillStyle = `rgba(${v},${v},${v},0.48)`;
    spCtx.beginPath(); spCtx.arc(x, y, r, 0, Math.PI * 2); spCtx.fill();
  }

  // 3) Biscuit / Sable Cookie Albedo + Normal
  const [bisC, bCtx] = makeCanvas(256, 256);
  const [bisH, bhCtx] = makeCanvas(256, 256);
  bCtx.fillStyle = "#c79a63"; bCtx.fillRect(0, 0, 256, 256);
  bhCtx.fillStyle = "#808080"; bhCtx.fillRect(0, 0, 256, 256);
  const bisCols = ["#a97740", "#d4ae79", "#8c5d2e", "#e3c492", "#b88850"];
  for (let i = 0; i < 1200; i++) {
    const x = hash2(i, 1, 33) * 256, y = hash2(i, 2, 33) * 256;
    const r = 1.2 + hash2(i, 3, 33) * 3.0;
    bCtx.fillStyle = bisCols[i % bisCols.length];
    bCtx.beginPath(); bCtx.arc(x, y, r, 0, Math.PI * 2); bCtx.fill();
    const hv = 60 + Math.floor(hash2(i, 4, 33) * 155);
    bhCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
    bhCtx.beginPath(); bhCtx.arc(x, y, r, 0, Math.PI * 2); bhCtx.fill();
  }

  // 4) Oreo / Dark Cocoa Biscuit Crumb
  const [oreoC, oCtx] = makeCanvas(256, 256);
  oCtx.fillStyle = "#221b18"; oCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const x = hash2(i, 1, 44) * 256, y = hash2(i, 2, 44) * 256;
    const r = 0.8 + hash2(i, 3, 44) * 2.5;
    oCtx.fillStyle = i % 9 === 0 ? "#dfd8ce" : i % 2 === 0 ? "#140f0d" : "#3a2d27";
    oCtx.beginPath(); oCtx.arc(x, y, r, 0, Math.PI * 2); oCtx.fill();
  }

  // 5) Burnt Basque San Sebastian Top Crust
  const [basqC, bqCtx] = makeCanvas(256, 256);
  const bqG = bqCtx.createRadialGradient(128, 138, 14, 128, 128, 145);
  bqG.addColorStop(0, "#7b3d17");
  bqG.addColorStop(0.42, "#4f210a");
  bqG.addColorStop(0.75, "#2b1004");
  bqG.addColorStop(1, "#1e0902");
  bqCtx.fillStyle = bqG; bqCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 450; i++) {
    const x = hash2(i, 1, 55) * 256, y = hash2(i, 2, 55) * 256;
    const r = 4 + hash2(i, 3, 55) * 14;
    const a = 0.08 + hash2(i, 4, 55) * 0.14;
    bqCtx.fillStyle = i % 2 === 0 ? `rgba(28,10,3,${a})` : `rgba(148,78,28,${a})`;
    bqCtx.beginPath(); bqCtx.arc(x, y, r, 0, Math.PI * 2); bqCtx.fill();
  }

  // 6) Painted 10-Layer Honey Cake (Medovik) Side Texture
  const [honC, hnCtx] = makeCanvas(512, 512);
  hnCtx.fillStyle = "#e8cb92"; hnCtx.fillRect(0, 0, 512, 512);
  const hLayers = 10;
  for (let l = 0; l < hLayers; l++) {
    const yBase = (l / hLayers) * 512;
    const bh = 512 / hLayers;
    // Honey biscuit layer (golden toasted brown with organic wave)
    hnCtx.fillStyle = l % 2 === 0 ? "#c88d42" : "#be8238";
    hnCtx.beginPath(); hnCtx.moveTo(0, yBase);
    for (let x = 0; x <= 512; x += 16) hnCtx.lineTo(x, yBase + Math.sin(x * 0.03 + l * 1.4) * 3.5);
    hnCtx.lineTo(512, yBase + bh * 0.56);
    for (let x = 512; x >= 0; x -= 16) hnCtx.lineTo(x, yBase + bh * 0.56 + Math.cos(x * 0.025 + l) * 3.0);
    hnCtx.closePath(); hnCtx.fill();
    // Cream filling band
    hnCtx.fillStyle = "#f9edd2";
    hnCtx.fillRect(0, yBase + bh * 0.56, 512, bh * 0.44);
  }
  for (let i = 0; i < 2400; i++) {
    hnCtx.fillStyle = i % 2 === 0 ? "rgba(130,78,24,0.28)" : "rgba(255,244,218,0.28)";
    hnCtx.fillRect(hash2(i, 1, 61) * 512, hash2(i, 2, 61) * 512, 2.2, 2.2);
  }

  // 7) Painted Tiramisu Ladyfinger & Mascarpone Layers
  const [tirC, tCtx] = makeCanvas(512, 512);
  const [tirH, thCtx] = makeCanvas(512, 512);
  tCtx.fillStyle = "#f2e7d0"; tCtx.fillRect(0, 0, 512, 512);
  thCtx.fillStyle = "#888888"; thCtx.fillRect(0, 0, 512, 512);
  const tBands = [
    { y: 0, h: 120, type: "sponge" },
    { y: 120, h: 85, type: "cream" },
    { y: 205, h: 105, type: "sponge" },
    { y: 310, h: 90, type: "cream" },
    { y: 400, h: 112, type: "sponge" }
  ];
  tBands.forEach((b, bi) => {
    if (b.type === "cream") {
      tCtx.fillStyle = "#f6ebd4";
      tCtx.beginPath(); tCtx.moveTo(0, b.y);
      for (let x = 0; x <= 512; x += 16) tCtx.lineTo(x, b.y + Math.sin(x * 0.03 + bi) * 8);
      tCtx.lineTo(512, b.y + b.h);
      for (let x = 512; x >= 0; x -= 16) tCtx.lineTo(x, b.y + b.h + Math.cos(x * 0.025 + bi) * 8);
      tCtx.closePath(); tCtx.fill();
    } else {
      tCtx.fillStyle = "#6b4322";
      tCtx.fillRect(0, b.y, 512, b.h);
      // Distinct rounded espresso-soaked ladyfinger cushions
      for (let cx = 24; cx < 512; cx += 92) {
        const lg = tCtx.createRadialGradient(cx + 22, b.y + b.h * 0.5, 6, cx + 22, b.y + b.h * 0.5, 48);
        lg.addColorStop(0, "#8f6036");
        lg.addColorStop(0.7, "#5e3819");
        lg.addColorStop(1, "#3b210c");
        tCtx.fillStyle = lg;
        tCtx.beginPath(); tCtx.ellipse(cx + 22, b.y + b.h * 0.5, 44, b.h * 0.44, 0, 0, Math.PI * 2); tCtx.fill();
      }
    }
  });
  for (let i = 0; i < 2200; i++) {
    const x = hash2(i, 1, 77) * 512, y = hash2(i, 2, 77) * 512;
    tCtx.fillStyle = i % 3 === 0 ? "rgba(42,20,8,0.28)" : "rgba(255,244,224,0.12)";
    tCtx.fillRect(x, y, 2.5, 2.5);
    const hv = i % 2 === 0 ? 110 : 155;
    thCtx.fillStyle = `rgb(${hv},${hv},${hv})`; thCtx.fillRect(x, y, 3, 3);
  }

  // 8) Painted Cocoa Powder Dust Top
  const [cocC, ccCtx] = makeCanvas(256, 256);
  const [cocH, chCtx] = makeCanvas(256, 256);
  ccCtx.fillStyle = "#5c2e19"; ccCtx.fillRect(0, 0, 256, 256);
  chCtx.fillStyle = "#808080"; chCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3600; i++) {
    const x = hash2(i, 1, 88) * 256, y = hash2(i, 2, 88) * 256;
    const r = 1 + hash2(i, 3, 88) * 3.4;
    ccCtx.fillStyle = i % 3 === 0 ? "#401d0e" : i % 2 === 0 ? "#7a4225" : "#64331a";
    ccCtx.beginPath(); ccCtx.arc(x, y, r, 0, Math.PI * 2); ccCtx.fill();
    const hv = 50 + Math.floor(hash2(i, 4, 88) * 165);
    chCtx.fillStyle = `rgb(${hv},${hv},${hv})`; chCtx.beginPath(); chCtx.arc(x, y, r, 0, Math.PI * 2); chCtx.fill();
  }

  // 9) Painted Mango Skin Airbrushed Gradient
  const [manC, mCtx] = makeCanvas(256, 256);
  const mg = mCtx.createLinearGradient(0, 0, 0, 256);
  mg.addColorStop(0, "#d44b2c");
  mg.addColorStop(0.28, "#f09326");
  mg.addColorStop(0.7, "#f7c22d");
  mg.addColorStop(1, "#d9b024");
  mCtx.fillStyle = mg; mCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    mCtx.fillStyle = i % 2 === 0 ? "rgba(255,244,180,0.22)" : "rgba(180,68,24,0.16)";
    mCtx.beginPath(); mCtx.arc(hash2(i, 1, 91) * 256, hash2(i, 2, 91) * 256, 1.3, 0, Math.PI * 2); mCtx.fill();
  }

  // 10) Painted Vanilla Bean Ice Cream Texture
  const [iceC, icCtx] = makeCanvas(256, 256);
  icCtx.fillStyle = "#faf3e4"; icCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    icCtx.fillStyle = i % 11 === 0 ? "#2e2219" : i % 2 === 0 ? "#fffaf0" : "#ede2cc";
    const r = i % 11 === 0 ? 1.1 : 3.2;
    icCtx.beginPath(); icCtx.arc(hash2(i, 1, 99) * 256, hash2(i, 2, 99) * 256, r, 0, Math.PI * 2); icCtx.fill();
  }

  _shared = {
    oakMap: toSRGB(woodC),
    oakNormal: heightToNormalTexture(woodH, 2.2),
    oakRough: new THREE.CanvasTexture(woodR),
    spongeNormal: heightToNormalTexture(spH, 2.0),
    biscuitMap: toSRGB(bisC),
    biscuitNormal: heightToNormalTexture(bisH, 2.6),
    oreoMap: toSRGB(oreoC),
    basqueTopMap: toSRGB(basqC),
    honeySideMap: toSRGB(honC),
    tiramisuSideMap: toSRGB(tirC),
    tiramisuSideNormal: heightToNormalTexture(tirH, 2.2),
    cocoaMap: toSRGB(cocC),
    cocoaNormal: heightToNormalTexture(cocH, 2.8),
    mangoMap: toSRGB(manC),
    vanillaIceMap: toSRGB(iceC)
  };
  return _shared;
}

// =========================================================
// Unified Warm Golden-Oak Rounded Wooden Tray
// =========================================================
export function createGoldenOakTray(w = 0.36, d = 0.46, aoTex) {
  const tx = getSharedTextures();
  const tray = new THREE.Group();

  const matOakRim = new THREE.MeshStandardMaterial({
    map: tx.oakMap, normalMap: tx.oakNormal, normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: tx.oakRough, roughness: 0.62, metalness: 0.03
  });
  const matOakWell = new THREE.MeshStandardMaterial({
    color: 0xe6d4bc, map: tx.oakMap, normalMap: tx.oakNormal, normalScale: new THREE.Vector2(1.0, 1.0),
    roughnessMap: tx.oakRough, roughness: 0.68, metalness: 0.02
  });

  if (aoTex) {
    const trayAo = new THREE.Mesh(
      new THREE.PlaneGeometry(w + 0.09, d + 0.09),
      new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, opacity: 0.68, depthWrite: false })
    );
    trayAo.rotation.x = -Math.PI / 2; trayAo.position.y = 0.002; tray.add(trayAo);
  }

  const outerShape = roundedRectShape(w, d, 0.048);
  outerShape.holes.push(roundedRectShape(w - 0.048, d - 0.048, 0.028));
  const rimGeo = new THREE.ExtrudeGeometry(outerShape, {
    depth: 0.021, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 3
  });
  rimGeo.rotateX(-Math.PI / 2); rimGeo.translate(0, 0.011, 0);
  normalizeExtrudePlanarUVs(rimGeo, w, d);
  const rimMesh = new THREE.Mesh(rimGeo, matOakRim);
  rimMesh.castShadow = true; rimMesh.receiveShadow = true; tray.add(rimMesh);

  const baseGeo = new THREE.ExtrudeGeometry(roundedRectShape(w - 0.008, d - 0.008, 0.044), {
    depth: 0.017, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2
  });
  baseGeo.rotateX(-Math.PI / 2); baseGeo.translate(0, 0.003, 0);
  normalizeExtrudePlanarUVs(baseGeo, w, d);
  const baseSlab = new THREE.Mesh(baseGeo, matOakWell);
  baseSlab.castShadow = true; baseSlab.receiveShadow = true; tray.add(baseSlab);

  const ringShape = roundedRectShape(w + 0.026, d + 0.026, 0.056);
  ringShape.holes.push(roundedRectShape(w + 0.004, d + 0.004, 0.048));
  const ringGeo = new THREE.ExtrudeGeometry(ringShape, { depth: 0.004, bevelEnabled: false });
  ringGeo.rotateX(-Math.PI / 2);
  const ring = new THREE.Mesh(
    ringGeo,
    new THREE.MeshBasicMaterial({ color: 0xc9a24b, transparent: true, opacity: 0.95 })
  );
  ring.position.y = 0.004; ring.visible = false; tray.add(ring);

  return { tray, wellY: 0.021, ring };
}

// =========================================================
// Drip & Rosette Geometry Builders
// =========================================================
function makeDripDrop(x, yTop, z, len, r, mat) {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(x, yTop, z),
    new THREE.Vector3(x * 1.005, yTop - len * 0.52, z * 1.005),
    new THREE.Vector3(x * 1.008, yTop - len, z * 1.008)
  ]);
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, r * 0.72, 8, false), mat);
  const bead = new THREE.Mesh(new THREE.SphereGeometry(r * 1.02, 10, 8), mat);
  bead.scale.set(1, 1.28, 1);
  bead.position.set(x * 1.008, yTop - len, z * 1.008);
  const g = new THREE.Group();
  g.add(tube, bead);
  return g;
}

function makeGlazeMat(color, roughness = 0.12) {
  return new THREE.MeshPhysicalMaterial({
    color, roughness, metalness: 0.03, clearcoat: 1.0, clearcoatRoughness: 0.06, envMapIntensity: 1.9
  });
}

function makeCreamMat(color = 0xfff5e4, roughness = 0.55) {
  const tx = getSharedTextures();
  return new THREE.MeshPhysicalMaterial({
    color, roughness, sheen: 0.48, sheenColor: new THREE.Color(0xfff8ec), sheenRoughness: 0.68,
    normalMap: tx.spongeNormal, normalScale: new THREE.Vector2(0.16, 0.16)
  });
}

function addPieceAO(parent, aoTex, sx = 0.24, sz = 0.24) {
  if (!aoTex) return;
  const ao = new THREE.Mesh(
    new THREE.PlaneGeometry(sx, sz),
    new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, opacity: 0.58, depthWrite: false })
  );
  ao.rotation.x = -Math.PI / 2; ao.position.y = 0.002; parent.add(ao);
}

// =========================================================
// Flavor Palettes for Live 3D Texture/Color Swapping
// =========================================================
const CHEESECAKE_FLAVORS = {
  "أوريو": { body: 0xf4eee6, glaze: 0x221b18, base: "oreo", top: 0x1a1513 },
  "كراميل": { body: 0xfaf0df, glaze: 0xc57d24, base: "graham", top: 0xd99434 },
  "شوكليت": { body: 0x6b452f, glaze: 0x2d1409, base: "oreo", top: 0x3b1b0c },
  "فراولة": { body: 0xf6c0c8, glaze: 0xb11424, base: "oreo", top: 0x991120 },
  "لوتس": { body: 0xe6c7a0, glaze: 0xaa6425, base: "graham", top: 0x96541d },
  "نوتيلا": { body: 0x80563c, glaze: 0x3a1c0d, base: "oreo", top: 0x452211 },
  "بلوبيري": { body: 0xe6dce9, glaze: 0x48226b, base: "graham", top: 0x33164d },
  "رافيلو": { body: 0xfaf7f0, glaze: 0xf0e7d6, base: "graham", top: 0xffffff },
  "مانجا": { body: 0xfce6a8, glaze: 0xef9f18, base: "graham", top: 0xe08212 },
  "كيندر": { body: 0xeed9c0, glaze: 0x5c3018, base: "graham", top: 0xf4ece0 },
  "بستاشيو": { body: 0xd6e0b8, glaze: 0x6e9134, base: "graham", top: 0x5a7a26 }
};

const TROMPE_FLAVORS = {
  "مانجا": { color: 0xf4b223, map: true, sx: 1.08, sy: 0.9, sz: 0.9 },
  "فراولة": { color: 0xc21728, sx: 0.88, sy: 1.08, sz: 0.88 },
  "تفاح أخضر": { color: 0x72ab32, sx: 1.0, sy: 0.96, sz: 1.0 },
  "تفاح أحمر": { color: 0xa61922, sx: 1.0, sy: 0.96, sz: 1.0 },
  "خوخ": { color: 0xf09d7a, sx: 1.02, sy: 0.95, sz: 1.0 },
  "بلوبيري": { color: 0x385086, sx: 1.02, sy: 0.86, sz: 1.02 },
  "توت أزرق": { color: 0x385086, sx: 1.02, sy: 0.86, sz: 1.02 },
  "راسبيري": { color: 0xa81845, sx: 0.92, sy: 0.98, sz: 0.92 },
  "ليمون": { color: 0xf1d42b, sx: 1.22, sy: 0.84, sz: 0.84 },
  "برتقال": { color: 0xed8218, sx: 1.0, sy: 0.94, sz: 1.0 },
  "يوسفي": { color: 0xeb7814, sx: 1.04, sy: 0.82, sz: 1.04 },
  "أفوكادو": { color: 0x5c7334, sx: 0.88, sy: 1.15, sz: 0.88 },
  "فستق": { color: 0x7ea042, sx: 0.96, sy: 0.92, sz: 0.9 },
  "بندق": { color: 0x8c5932, sx: 0.98, sy: 0.92, sz: 0.98 },
  "جوز عين الجمل": { color: 0x9b6e42, sx: 1.06, sy: 0.88, sz: 0.96 },
  "روشيه": { color: 0x4b2612, sx: 1.0, sy: 0.96, sz: 1.0 },
  "رافيلو": { color: 0xf5efe6, sx: 1.0, sy: 0.96, sz: 1.0 },
  "كرز": { color: 0x7c0e1e, sx: 1.0, sy: 0.94, sz: 1.0 },
  "بطيخ": { color: 0x2f7536, sx: 1.12, sy: 0.9, sz: 1.0 },
  "كمثرى": { color: 0xa8b44c, sx: 0.88, sy: 1.18, sz: 0.88 },
  "تين": { color: 0x5b304e, sx: 0.92, sy: 1.05, sz: 0.92 },
  "موز": { color: 0xf5d649, sx: 1.32, sy: 0.72, sz: 0.68 },
  "قهوة": { color: 0x4a2a16, sx: 1.08, sy: 0.78, sz: 0.84 },
  "جوز هند": { color: 0xf2ebe0, sx: 1.02, sy: 0.95, sz: 1.02 }
};

const SAN_SAUCE_COLORS = {
  "سادة": null,
  "كراميل": 0xc77f22,
  "رافيلو": 0xf2eadc,
  "لوتس": 0xa86022,
  "نوتيلا": 0x3b1d0d,
  "أوريو": 0x241d1a,
  "بلوبيري": 0x4b236e,
  "شوكليت": 0x2d1409,
  "كيندر": 0x62341c,
  "فستق": 0x6f9436
};

// =========================================================
// 9 Genuine Sculpted Photorealistic 3D Desserts
// =========================================================
export function createRealisticDessert3D(familyId, aoTex) {
  const tx = getSharedTextures();
  const group = new THREE.Group();
  let applyFlavor = () => {};

  if (familyId === "san_sebastian") {
    addPieceAO(group, aoTex, 0.28, 0.28);
    // Curved-back Basque slice
    const sliceShape = makePieSliceShape(0.24, 0.88);
    const bodyGeo = new THREE.ExtrudeGeometry(sliceShape, { depth: 0.115, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.004, bevelSegments: 3 });
    bodyGeo.rotateX(-Math.PI / 2);
    organicDisplace(bodyGeo, 0.0028, 4);
    applySliceHeightUVs(bodyGeo, 0.12);
    const bodyMat = makeCreamMat(0xf8e7bd, 0.52);
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.castShadow = true; body.receiveShadow = true;
    group.add(body);

    // Sculpted burnt caramelized top cap with slightly sunken middle
    const topGeo = new THREE.ExtrudeGeometry(makePieSliceShape(0.236, 0.86), { depth: 0.016, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.005, bevelSegments: 3 });
    topGeo.rotateX(-Math.PI / 2);
    topGeo.translate(0, 0.11, 0);
    // Gently dip center of top crust like authentic Basque cheesecake
    const tp = topGeo.attributes.position;
    for (let i = 0; i < tp.count; i++) {
      const dist = Math.hypot(tp.getX(i), tp.getZ(i) - 0.02);
      if (tp.getY(i) > 0.12) tp.setY(i, tp.getY(i) - Math.max(0, 0.014 - dist * 0.09));
    }
    organicDisplace(topGeo, 0.0022, 12);
    normalizeExtrudePlanarUVs(topGeo, 0.24, 0.26);
    const burntMat = new THREE.MeshStandardMaterial({
      map: tx.basqueTopMap, normalMap: tx.spongeNormal, normalScale: new THREE.Vector2(0.45, 0.45), roughness: 0.38, metalness: 0.04
    });
    const crust = new THREE.Mesh(topGeo, burntMat);
    crust.castShadow = true;
    group.add(crust);

    // Optional flavor glaze pour + drips (hidden on "سادة")
    const sauceGroup = new THREE.Group();
    const sauceMat = makeGlazeMat(0xc77f22, 0.12);
    const pour = new THREE.Mesh(new THREE.ExtrudeGeometry(makePieSliceShape(0.19, 0.72), { depth: 0.008, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.003, bevelSegments: 2 }), sauceMat);
    pour.geometry.rotateX(-Math.PI / 2); pour.position.y = 0.124;
    sauceGroup.add(pour);
    sauceGroup.add(makeDripDrop(-0.042, 0.125, -0.02, 0.055, 0.007, sauceMat));
    sauceGroup.add(makeDripDrop(0.036, 0.125, 0.01, 0.048, 0.007, sauceMat));
    sauceGroup.add(makeDripDrop(0.0, 0.125, -0.095, 0.068, 0.008, sauceMat));
    sauceGroup.visible = false;
    group.add(sauceGroup);

    group.rotation.y = 0.24;

    applyFlavor = (label) => {
      const col = SAN_SAUCE_COLORS[label];
      if (col) {
        sauceMat.color.setHex(col);
        sauceGroup.visible = true;
      } else {
        sauceGroup.visible = false;
      }
    };
  } else if (familyId === "cheesecake") {
    addPieceAO(group, aoTex, 0.27, 0.27);
    // Smooth biscuit side UVs so crumbs look crisp and round (never stretched!)
    const bisSideTex = tx.biscuitMap.clone(); bisSideTex.needsUpdate = true; bisSideTex.repeat.set(4, 1);
    const bisNormTex = tx.biscuitNormal.clone(); bisNormTex.needsUpdate = true; bisNormTex.repeat.set(4, 1);
    const baseMat = new THREE.MeshStandardMaterial({
      map: bisSideTex, normalMap: bisNormTex, normalScale: new THREE.Vector2(0.85, 0.85), roughness: 0.92
    });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.104, 0.026, 36), baseMat);
    base.position.y = 0.013; base.castShadow = true; base.receiveShadow = true;
    group.add(base);

    // Clean upright creamy cylinder (fixes dark smooth-normal seam at bottom!) + rounded shoulder ring
    const bodyMat = makeCreamMat(0xf8efe2, 0.58);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.104, 0.104, 0.076, 40), bodyMat);
    body.position.y = 0.063; body.castShadow = true; body.receiveShadow = true;
    group.add(body);

    // Glossy thick glaze cap + 14 hugging organic 3D drips fused directly into the cheesecake rim
    const glazeMat = makeGlazeMat(0xb11424, 0.09);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.099, 0.1055, 0.016, 40), glazeMat);
    cap.position.y = 0.101; cap.castShadow = true;
    group.add(cap);

    const dripsGroup = new THREE.Group();
    const dripCount = 14;
    for (let i = 0; i < dripCount; i++) {
      const a = (i / dripCount) * Math.PI * 2 + (hash2(i, 1, 7) - 0.5) * 0.22;
      const len = 0.022 + hash2(i, 2, 7) * 0.056;
      const r = 0.0058 + hash2(i, 3, 7) * 0.0042;
      const x = Math.cos(a) * 0.1018;
      const z = Math.sin(a) * 0.1018;
      const drip = makeDripDrop(x, 0.101, z, len, r, glazeMat);
      dripsGroup.add(drip);
    }
    group.add(dripsGroup);

    // Berry cluster (for berry flavors) + Caramel/Sauce swirl ribbon (for caramel/lotus/nutella/chocolate/etc.)
    const topMat = makeGlazeMat(0x8a0e1d, 0.14);
    const berryCluster = new THREE.Group();
    for (let k = 0; k < 4; k++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.014, 14, 12), topMat);
      const a = (k / 4) * Math.PI * 2 + 0.4;
      b.position.set(Math.cos(a) * 0.026, 0.116, Math.sin(a) * 0.026);
      b.castShadow = true;
      berryCluster.add(b);
    }
    group.add(berryCluster);

    const swirlGroup = new THREE.Group();
    for (let s = -2; s <= 2; s++) {
      const zOff = s * 0.028;
      const halfSpan = Math.sqrt(Math.max(0.0001, 0.092 * 0.092 - zOff * zOff));
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-halfSpan, 0.11, zOff),
        new THREE.Vector3(0, 0.114, zOff + 0.006),
        new THREE.Vector3(halfSpan, 0.11, zOff)
      ]);
      swirlGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.0042, 8, false), topMat));
    }
    swirlGroup.visible = false;
    group.add(swirlGroup);

    applyFlavor = (label) => {
      const f = CHEESECAKE_FLAVORS[label];
      if (!f) return;
      bodyMat.color.setHex(f.body);
      glazeMat.color.setHex(f.glaze);
      topMat.color.setHex(f.top);
      const isBerry = label === "فراولة" || label === "بلوبيري";
      berryCluster.visible = isBerry;
      swirlGroup.visible = !isBerry;
      if (f.base === "oreo") {
        const oreoSide = tx.oreoMap.clone(); oreoSide.needsUpdate = true; oreoSide.repeat.set(4, 1);
        baseMat.map = oreoSide;
      } else {
        baseMat.map = bisSideTex;
      }
      baseMat.needsUpdate = true;
    };
  } else if (familyId === "honey_cake") {
    addPieceAO(group, aoTex, 0.26, 0.26);
    // Square 10-layer Medovik block matching Ali's honey_cake.webp!
    const sideMat = new THREE.MeshStandardMaterial({
      map: tx.honeySideMap, normalMap: tx.spongeNormal, normalScale: new THREE.Vector2(0.85, 0.85), roughness: 0.84
    });
    const topMat = new THREE.MeshStandardMaterial({
      map: tx.biscuitMap, normalMap: tx.biscuitNormal, normalScale: new THREE.Vector2(1.15, 1.15), color: 0xdfb164, roughness: 0.92
    });
    const block = new THREE.Mesh(
      organicDisplace(new THREE.BoxGeometry(0.185, 0.128, 0.185, 4, 4, 4), 0.002, 5),
      [sideMat, sideMat, topMat, topMat, sideMat, sideMat]
    );
    block.position.y = 0.064; block.castShadow = true; block.receiveShadow = true;
    group.add(block);

    // Translucent glossy golden amber honey glaze pooling on top + corner drips (fast without heavy transmission pass)
    const honeyMat = new THREE.MeshPhysicalMaterial({
      color: 0xe08e16, roughness: 0.08, metalness: 0.04, clearcoat: 1.0, clearcoatRoughness: 0.04,
      transparent: true, opacity: 0.86, envMapIntensity: 2.2
    });
    const pool = new THREE.Mesh(organicDisplace(new THREE.CylinderGeometry(0.072, 0.082, 0.01, 24), 0.002, 9), honeyMat);
    pool.position.y = 0.132;
    group.add(pool);
    group.add(makeDripDrop(0.092, 0.13, 0.045, 0.078, 0.007, honeyMat));
    group.add(makeDripDrop(-0.045, 0.13, 0.092, 0.062, 0.006, honeyMat));
    group.add(makeDripDrop(0.025, 0.13, 0.093, 0.042, 0.006, honeyMat));
    group.add(makeDripDrop(0.092, 0.13, -0.055, 0.058, 0.006, honeyMat));
    group.rotation.y = 0.52;
  } else if (familyId === "red_velvet") {
    addPieceAO(group, aoTex, 0.28, 0.28);
    // Tall curved-back pie slice with bulging cream cheese seams
    const sliceRed = makePieSliceShape(0.24, 0.86);
    const sliceCream = makePieSliceShape(0.244, 0.87);
    const redMat = new THREE.MeshStandardMaterial({
      color: 0x8d1522, normalMap: tx.spongeNormal, normalScale: new THREE.Vector2(1.25, 1.25), roughness: 0.86
    });
    const creamMat = makeCreamMat(0xfff7ef, 0.5);
    const heights = [
      { h: 0.032, cream: false }, { h: 0.014, cream: true },
      { h: 0.032, cream: false }, { h: 0.014, cream: true },
      { h: 0.032, cream: false }, { h: 0.015, cream: true }
    ];
    let cy = 0;
    heights.forEach((l, i) => {
      const geo = new THREE.ExtrudeGeometry(l.cream ? sliceCream : sliceRed, {
        depth: l.h, bevelEnabled: true, bevelSize: l.cream ? 0.003 : 0.0015, bevelThickness: 0.002, bevelSegments: 2
      });
      geo.rotateX(-Math.PI / 2);
      organicDisplace(geo, 0.0016, i + 3);
      const m = new THREE.Mesh(geo, l.cream ? creamMat : redMat);
      m.position.y = cy; m.castShadow = i === 0; m.receiveShadow = true;
      group.add(m);
      cy += l.h;
    });

    // Sculpted buttercream swirl rosette (TubeGeometry spiral)
    const pts = [];
    for (let t = 0; t <= 24; t++) {
      const p = t / 24;
      const a = p * Math.PI * 5;
      const r = (1 - p) * 0.034;
      pts.push(new THREE.Vector3(Math.cos(a) * r, cy + 0.008 + p * 0.03, 0.03 + Math.sin(a) * r));
    }
    const rosette = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 42, 0.011, 10, false), creamMat);
    rosette.castShadow = true;
    group.add(rosette);

    // Instanced crimson velvet crumb dusting on top
    const crumbInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.0055, 0), redMat, 40);
    const dum = new THREE.Object3D();
    for (let k = 0; k < 40; k++) {
      const r = 0.03 + hash2(k, 1, 7) * 0.14;
      const a = (hash2(k, 2, 7) - 0.5) * 0.72;
      dum.position.set(Math.sin(a) * r, cy + 0.005, Math.cos(a) * r - 0.11);
      dum.rotation.set(k, k * 0.6, 0.3); dum.scale.setScalar(0.6 + hash2(k, 3, 7) * 0.7);
      dum.updateMatrix(); crumbInst.setMatrixAt(k, dum.matrix);
    }
    crumbInst.instanceMatrix.needsUpdate = true;
    group.add(crumbInst);
    group.rotation.y = 0.22;
  } else if (familyId === "matilda_cake") {
    addPieceAO(group, aoTex, 0.28, 0.28);
    const sliceChoc = makePieSliceShape(0.24, 0.88);
    const spongeMat = new THREE.MeshStandardMaterial({
      color: 0x33180c, normalMap: tx.spongeNormal, normalScale: new THREE.Vector2(1.2, 1.2), roughness: 0.78
    });
    const fudgeMat = makeGlazeMat(0x1f0b04, 0.14);
    let cy = 0;
    [
      { h: 0.034, g: false }, { h: 0.015, g: true },
      { h: 0.034, g: false }, { h: 0.015, g: true },
      { h: 0.034, g: false }, { h: 0.016, g: true }
    ].forEach((l, i) => {
      const geo = new THREE.ExtrudeGeometry(l.g ? makePieSliceShape(0.245, 0.89) : sliceChoc, {
        depth: l.h, bevelEnabled: true, bevelSize: l.g ? 0.004 : 0.0015, bevelThickness: 0.002, bevelSegments: 2
      });
      geo.rotateX(-Math.PI / 2);
      organicDisplace(geo, 0.0016, i + 20);
      const m = new THREE.Mesh(geo, l.g ? fudgeMat : spongeMat);
      m.position.y = cy; m.castShadow = i === 0; m.receiveShadow = true;
      group.add(m);
      cy += l.h;
    });
    // Thick glossy fudge drips off the edges
    group.add(makeDripDrop(-0.045, cy, -0.02, 0.072, 0.008, fudgeMat));
    group.add(makeDripDrop(0.032, cy, 0.02, 0.056, 0.007, fudgeMat));
    group.add(makeDripDrop(0.0, cy, -0.102, 0.088, 0.009, fudgeMat));
    // Sculpted chocolate curls on top
    for (let c = 0; c < 3; c++) {
      const curl = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.006, 8, 18, Math.PI * 1.45), fudgeMat);
      curl.position.set((c - 1) * 0.032, cy + 0.016, 0.028 + (c % 2) * 0.02);
      curl.rotation.set(0.6 + c * 0.3, c * 0.8, 0.4);
      group.add(curl);
    }
    group.rotation.y = 0.2;
  } else if (familyId === "trompe_loeil") {
    addPieceAO(group, aoTex, 0.24, 0.24);
    // Chunky textured oat/sable cookie base (matches Ali's trompe l'oeil menu photos!)
    const cookieMat = new THREE.MeshStandardMaterial({
      map: tx.biscuitMap, normalMap: tx.biscuitNormal, normalScale: new THREE.Vector2(1.4, 1.4), roughness: 0.94
    });
    const cookie = new THREE.Mesh(organicDisplace(new THREE.CylinderGeometry(0.088, 0.092, 0.028, 28), 0.0038, 17), cookieMat);
    cookie.position.y = 0.014; cookie.castShadow = true; cookie.receiveShadow = true;
    group.add(cookie);

    // Sculpted organic fruit entremet (Mango default with blush gradient!)
    const fruitMat = new THREE.MeshPhysicalMaterial({
      map: tx.mangoMap, color: 0xffffff, roughness: 0.22, clearcoat: 0.85, clearcoatRoughness: 0.14,
      sheen: 0.38, sheenColor: new THREE.Color(0xffe096), normalMap: tx.spongeNormal, normalScale: new THREE.Vector2(0.14, 0.14), envMapIntensity: 1.7
    });
    const fruitGeo = organicDisplace(new THREE.SphereGeometry(0.072, 32, 24), 0.0025, 22);
    // Sculpt slightly curved mango silhouette
    const fp = fruitGeo.attributes.position;
    for (let i = 0; i < fp.count; i++) {
      const y = fp.getY(i);
      const x = fp.getX(i);
      fp.setX(i, x + Math.sin(y * 18) * 0.006);
    }
    fruitGeo.computeVertexNormals();
    const fruit = new THREE.Mesh(fruitGeo, fruitMat);
    fruit.scale.set(1.08, 0.9, 0.9);
    fruit.position.y = 0.084;
    fruit.castShadow = true;
    group.add(fruit);

    // Curved woody stem & sculpted veined green leaf
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.145, 0),
      new THREE.Vector3(0.006, 0.168, 0.002),
      new THREE.Vector3(0.016, 0.178, -0.004)
    ]);
    const stem = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 10, 0.0045, 8, false), new THREE.MeshStandardMaterial({ color: 0x4b321d, roughness: 0.85 }));
    group.add(stem);
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.026, 14, 10), new THREE.MeshStandardMaterial({ color: 0x2c782f, roughness: 0.42 }));
    leaf.scale.set(1.5, 0.22, 0.65); leaf.position.set(0.036, 0.156, 0.008); leaf.rotation.z = -0.35;
    group.add(leaf);

    applyFlavor = (label) => {
      const f = TROMPE_FLAVORS[label];
      if (!f) return;
      fruitMat.map = f.map ? tx.mangoMap : null;
      fruitMat.color.setHex(f.map ? 0xffffff : f.color);
      fruitMat.needsUpdate = true;
      fruit.scale.set(f.sx, f.sy, f.sz);
      fruit.position.y = 0.028 + 0.068 * f.sy;
    };
  } else if (familyId === "molten_cake") {
    addPieceAO(group, aoTex, 0.26, 0.26);
    // Tapered baked cocoa dome with soft top crater
    const pts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.098, 0),
      new THREE.Vector2(0.094, 0.038),
      new THREE.Vector2(0.082, 0.088),
      new THREE.Vector2(0.072, 0.104),
      new THREE.Vector2(0.044, 0.098),
      new THREE.Vector2(0, 0.092)
    ];
    const cakeMat = new THREE.MeshStandardMaterial({
      color: 0x442214, normalMap: tx.biscuitNormal, normalScale: new THREE.Vector2(0.95, 0.95), roughness: 0.88
    });
    const dome = new THREE.Mesh(organicDisplace(new THREE.LatheGeometry(pts, 32), 0.0022, 13), cakeMat);
    dome.castShadow = true; dome.receiveShadow = true;
    group.add(dome);

    // Continuous glossy chocolate lava stream clearly flowing outside the cake wall into the puddle
    const lavaMat = makeGlazeMat(0x280d04, 0.06);
    const lavaCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.096, 0.056),
      new THREE.Vector3(0, 0.082, 0.088),
      new THREE.Vector3(0, 0.052, 0.102),
      new THREE.Vector3(0, 0.022, 0.116),
      new THREE.Vector3(0, 0.005, 0.138)
    ]);
    const lavaStream = new THREE.Mesh(new THREE.TubeGeometry(lavaCurve, 22, 0.022, 12, false), lavaMat);
    lavaStream.scale.set(1.16, 1, 0.85);
    lavaStream.castShadow = true;
    group.add(lavaStream);
    const puddle = new THREE.Mesh(organicDisplace(new THREE.CylinderGeometry(0.06, 0.068, 0.006, 26), 0.003, 6), lavaMat);
    puddle.position.set(0, 0.003, 0.13);
    group.add(puddle);

    // Textured vanilla-bean ice cream scoop melting on top (matches molten_cake.webp!)
    const iceMat = new THREE.MeshPhysicalMaterial({
      map: tx.vanillaIceMap, normalMap: tx.spongeNormal, normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.42, sheen: 0.55, sheenColor: new THREE.Color(0xffffff)
    });
    const scoop = new THREE.Mesh(organicDisplace(new THREE.SphereGeometry(0.045, 24, 20), 0.003, 31), iceMat);
    scoop.scale.set(1.06, 0.94, 1.02);
    scoop.position.y = 0.128; scoop.castShadow = true;
    group.add(scoop);
  } else if (familyId === "mega_stick") {
    addPieceAO(group, aoTex, 0.28, 0.28);
    // Thick dark-chocolate-coated layered bar
    const chocMat = makeGlazeMat(0x2f1508, 0.14);
    const barGeo = new THREE.BoxGeometry(0.155, 0.088, 0.285, 4, 3, 4);
    organicDisplace(barGeo, 0.0022, 14);
    const bar = new THREE.Mesh(barGeo, chocMat);
    bar.position.y = 0.044; bar.castShadow = true; bar.receiveShadow = true;
    group.add(bar);

    // Sculpted wavy 3D golden caramel ribbons draped across top
    const carMat = makeGlazeMat(0xd48e2c, 0.09);
    for (let r = -2; r <= 2; r++) {
      const zc = r * 0.052;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.08, 0.072, zc - 0.014),
        new THREE.Vector3(-0.05, 0.093, zc + 0.008),
        new THREE.Vector3(0.0, 0.094, zc - 0.008),
        new THREE.Vector3(0.05, 0.093, zc + 0.01),
        new THREE.Vector3(0.08, 0.072, zc - 0.012)
      ]);
      const ribbon = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.006, 8, false), carMat);
      ribbon.castShadow = true;
      group.add(ribbon);
    }

    // Instanced roasted chopped hazelnut halves
    const nutInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.011, 1), new THREE.MeshStandardMaterial({ color: 0xc89352, roughness: 0.68 }), 14);
    const dum = new THREE.Object3D();
    for (let k = 0; k < 14; k++) {
      dum.position.set((hash2(k, 1, 12) - 0.5) * 0.115, 0.094, (hash2(k, 2, 15) - 0.5) * 0.22);
      dum.rotation.set(k * 0.7, k * 1.1, 0.4); dum.scale.set(1.1, 0.68, 0.9);
      dum.updateMatrix(); nutInst.setMatrixAt(k, dum.matrix);
    }
    nutInst.instanceMatrix.needsUpdate = true;
    group.add(nutInst);
  } else if (familyId === "tiramisu_cups") {
    addPieceAO(group, aoTex, 0.24, 0.24);
    // Real inner filling with painted wavy ladyfinger & mascarpone layers
    const innerPts = [
      new THREE.Vector2(0, 0.005),
      new THREE.Vector2(0.078, 0.005),
      new THREE.Vector2(0.094, 0.148),
      new THREE.Vector2(0, 0.148)
    ];
    const fillMat = new THREE.MeshStandardMaterial({
      map: tx.tiramisuSideMap, normalMap: tx.tiramisuSideNormal, normalScale: new THREE.Vector2(0.65, 0.65), roughness: 0.66
    });
    const fill = new THREE.Mesh(new THREE.LatheGeometry(innerPts, 32), fillMat);
    fill.castShadow = true;
    group.add(fill);

    // Mounded velvety dark cocoa-powder dome on top (matches classic_tiramisu_cup.webp!)
    const cocoaMat = new THREE.MeshStandardMaterial({
      map: tx.cocoaMap, normalMap: tx.cocoaNormal, normalScale: new THREE.Vector2(1.4, 1.4), roughness: 0.96
    });
    const mound = new THREE.Mesh(organicDisplace(new THREE.SphereGeometry(0.094, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.42), 0.004, 7), cocoaMat);
    mound.scale.set(1, 0.36, 1); mound.position.y = 0.142;
    group.add(mound);

    // Tapered crystal-clear acrylic cup shell + rolled top lip
    const cupPts = [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(0.082, 0),
      new THREE.Vector2(0.102, 0.162),
      new THREE.Vector2(0.107, 0.165),
      new THREE.Vector2(0.104, 0.168),
      new THREE.Vector2(0.099, 0.164)
    ];
    const cupMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff, transparent: true, opacity: 0.28, roughness: 0.04, metalness: 0.04,
      clearcoat: 1.0, clearcoatRoughness: 0.04, ior: 1.49, envMapIntensity: 2.2, depthWrite: false, side: THREE.DoubleSide
    });
    const cup = new THREE.Mesh(new THREE.LatheGeometry(cupPts, 36), cupMat);
    group.add(cup);
  }

  return { group, applyFlavor };
}
