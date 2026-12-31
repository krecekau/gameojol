import * as THREE from 'three';


const texLoader = new THREE.TextureLoader();

/**
 * Mencoba mengganti CanvasTexture prosedural dengan file tekstur PBR CC0 asli
 * dari `public/textures/<folder>/<file>` jika sudah diunduh lewat `scripts/fetch-assets.ps1`.
 */
function tryApplyExternalTexture(targetTex, url, repeatX, repeatY, isColor = true) {
  fetch(url, { method: 'HEAD' })
    .then((res) => {
      if (!res.ok) return;
      texLoader.load(url, (loaded) => {
        loaded.wrapS = loaded.wrapT = THREE.RepeatWrapping;
        loaded.repeat.set(repeatX, repeatY);
        if (isColor) loaded.colorSpace = THREE.SRGBColorSpace;
        targetTex.image = loaded.image;
        targetTex.needsUpdate = true;
      });
    })
    .catch(() => {});
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function createWetAsphaltTextures() {
  const size = 512;
  const colorCanvas = makeCanvas(size, size);
  const roughCanvas = makeCanvas(size, size);
  const bumpCanvas = makeCanvas(size, size);
  const ctx = colorCanvas.getContext('2d');
  const rctx = roughCanvas.getContext('2d');
  const bctx = bumpCanvas.getContext('2d');

  ctx.fillStyle = '#191d24';
  ctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#929292';
  rctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  // Fine stone aggregate + micro cracks
  for (let i = 0; i < 8500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const s = 18 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgb(${s},${s + 2},${s + 5})`;
    ctx.fillRect(x, y, 2, 2);

    const r = 95 + Math.floor(Math.random() * 120);
    rctx.fillStyle = `rgb(${r},${r},${r})`;
    rctx.fillRect(x, y, 2, 2);

    const b = 90 + Math.floor(Math.random() * 75);
    bctx.fillStyle = `rgb(${b},${b},${b})`;
    bctx.fillRect(x, y, 2, 2);
  }

  // Glossy wet tire tracks & puddles
  for (let i = 0; i < 18; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const rad = 28 + Math.random() * 72;
    const rg = rctx.createRadialGradient(x, y, 4, x, y, rad);
    rg.addColorStop(0, 'rgba(12,12,12,0.96)');
    rg.addColorStop(1, 'rgba(140,140,140,0)');
    rctx.fillStyle = rg;
    rctx.beginPath();
    rctx.arc(x, y, rad, 0, Math.PI * 2);
    rctx.fill();

    const cg = ctx.createRadialGradient(x, y, 4, x, y, rad);
    cg.addColorStop(0, 'rgba(8,12,18,0.52)');
    cg.addColorStop(1, 'rgba(8,12,18,0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle asphalt cracks
  ctx.strokeStyle = 'rgba(5,7,10,0.65)';
  ctx.lineWidth = 1.5;
  for (let k = 0; k < 5; k++) {
    let cx = Math.random() * size;
    let cy = Math.random() * size;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let s = 0; s < 6; s++) {
      cx += (Math.random() - 0.5) * 44;
      cy += (Math.random() - 0.5) * 44;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  [map, roughnessMap, bumpMap].forEach((t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(6, 6);
  });
  map.colorSpace = THREE.SRGBColorSpace;
  tryApplyExternalTexture(map, './textures/asphalt/color.jpg', 6, 6, true);
  tryApplyExternalTexture(roughnessMap, './textures/asphalt/roughness.jpg', 6, 6, false);
  return { map, roughnessMap, bumpMap };
}

export function createDampWallTexture(baseHex = '#525b66', grimeHex = '#1a232e') {
  const c = makeCanvas(512, 512);
  const bc = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  const bctx = bc.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);

  // Subtle plaster/brick courses
  ctx.strokeStyle = 'rgba(0,0,0,0.14)';
  bctx.strokeStyle = '#505050';
  ctx.lineWidth = 2;
  bctx.lineWidth = 2;
  for (let y = 0; y < 512; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();

    bctx.beginPath();
    bctx.moveTo(0, y);
    bctx.lineTo(512, y);
    bctx.stroke();

    const offset = (y / 32) % 2 === 0 ? 0 : 32;
    for (let x = offset; x < 512; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 32);
      ctx.stroke();
    }
  }

  // Water leak streaks from top
  for (let i = 0; i < 18; i++) {
    const sx = Math.random() * 512;
    const len = 80 + Math.random() * 200;
    const wg = ctx.createLinearGradient(sx, 0, sx, len);
    wg.addColorStop(0, 'rgba(15,20,25,0.42)');
    wg.addColorStop(1, 'rgba(15,20,25,0)');
    ctx.fillStyle = wg;
    ctx.fillRect(sx - 6, 0, 8 + Math.random() * 14, len);
  }

  // Damp moss & grime from bottom
  const grad = ctx.createLinearGradient(0, 290, 0, 512);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, grimeHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 290, 512, 222);

  // Micro speckles
  for (let i = 0; i < 2000; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.04)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
    const bv = 105 + Math.floor(Math.random() * 45);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
  }

  const map = new THREE.CanvasTexture(c);
  const bumpMap = new THREE.CanvasTexture(bc);
  map.wrapS = map.wrapT = bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  tryApplyExternalTexture(map, './textures/wall/color.jpg', 1, 1, true);
  return { map, bumpMap };
}

export function createRoofTileTexture(baseHex = '#52291f') {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Indonesian genteng terracotta ridges
  for (let y = 0; y < 256; y += 24) {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(0, y + 20, 256, 4);
    for (let x = 0; x < 256; x += 24) {
      const g = ctx.createLinearGradient(x, y, x + 24, y);
      g.addColorStop(0, 'rgba(0,0,0,0.25)');
      g.addColorStop(0.5, 'rgba(255,210,180,0.12)');
      g.addColorStop(1, 'rgba(0,0,0,0.25)');
      ctx.fillStyle = g;
      ctx.fillRect(x, y, 24, 20);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tryApplyExternalTexture(tex, './textures/roof/color.jpg', 3, 2, true);
  return tex;
}

export function createRollingDoorTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 12) {
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(0, y, 256, 3);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(0, y + 8, 256, 4);
  }
  // Bottom rust
  const g = ctx.createLinearGradient(0, 200, 0, 256);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(92,45,25,0.65)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 200, 256, 56);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSidewalkTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#374151';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
  }
  // Slight wet variation
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.09)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tryApplyExternalTexture(tex, './textures/sidewalk/color.jpg', 16, 1, true);
  return tex;
}

export function createGroundTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#121d16';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 9000; i++) {
    const g = 18 + Math.floor(Math.random() * 30);
    ctx.fillStyle = `rgb(${Math.floor(g * 0.6)},${g},${Math.floor(g * 0.68)})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(24, 24);
  tex.colorSpace = THREE.SRGBColorSpace;
  tryApplyExternalTexture(tex, './textures/ground/color.jpg', 24, 24, true);
  return tex;
}

export function createSignTexture(title, subtitle = '', bg = '#15803d', fg = '#fef08a') {
  const c = makeCanvas(512, 160);
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = fg;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 144);

  ctx.fillStyle = fg;
  ctx.font = 'bold 46px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, subtitle ? 64 : 82);

  if (subtitle) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(subtitle, 256, 118);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGlowTexture(color = 'rgba(255, 220, 150, 0.9)') {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, color);
  g.addColorStop(0.35, color.replace(/[\d.]+\)$/, '0.42)'));
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function createMistTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 12, 128, 128, 120);
  g.addColorStop(0, 'rgba(200, 220, 240, 0.28)');
  g.addColorStop(0.6, 'rgba(150, 175, 200, 0.12)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}
