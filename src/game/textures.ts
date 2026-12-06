import * as THREE from 'three';

export interface BunkerTextureSet {
  concreteWall: THREE.CanvasTexture;
  concreteBump: THREE.CanvasTexture;
  concreteRoughness: THREE.CanvasTexture;
  floorGrate: THREE.CanvasTexture;
  floorBump: THREE.CanvasTexture;
  floorRoughness: THREE.CanvasTexture;
  floorMetalness: THREE.CanvasTexture;
  metalPillar: THREE.CanvasTexture;
  metalBump: THREE.CanvasTexture;
  metalRoughness: THREE.CanvasTexture;
  terminalScreen: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function addGrain(ctx: CanvasRenderingContext2D, w: number, h: number, amount: number): void {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const delta = ((Math.random() - 0.5) * amount) | 0;
    d[i] = Math.max(0, Math.min(255, d[i] + delta));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + delta));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + delta));
  }
  ctx.putImageData(img, 0, 0);
}

function configTex(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  aniso: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = aniso;
  return tex;
}

export function createBunkerTextures(maxAnisotropy: number): BunkerTextureSet {
  const aniso = Math.min(4, Math.max(1, maxAnisotropy));

  // 1. Dark Reinforced Concrete Wall (Albedo + Bump + Roughness)
  const [wallC, wCtx] = makeCanvas(512, 512);
  const [wallBumpC, wbCtx] = makeCanvas(512, 512);
  const [wallRoughC, wrCtx] = makeCanvas(512, 512);

  wCtx.fillStyle = '#23262d';
  wCtx.fillRect(0, 0, 512, 512);
  wbCtx.fillStyle = '#909090';
  wbCtx.fillRect(0, 0, 512, 512);
  wrCtx.fillStyle = '#dcdcdc';
  wrCtx.fillRect(0, 0, 512, 512);

  // Subtle vertical grime / moisture streaks
  for (let i = 0; i < 42; i++) {
    const x = Math.random() * 512;
    const w = 4 + Math.random() * 14;
    const h = 80 + Math.random() * 320;
    const grad = wCtx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'rgba(8, 10, 14, 0.34)');
    grad.addColorStop(1, 'rgba(8, 10, 14, 0)');
    wCtx.fillStyle = grad;
    wCtx.fillRect(x, 0, w, h);

    wrCtx.fillStyle = 'rgba(130, 130, 130, 0.25)'; // damp patches slightly glossier
    wrCtx.fillRect(x, 0, w, h * 0.6);
  }

  // Formwork panel seams (beveled recessed lines in albedo + bump)
  wCtx.strokeStyle = '#111318';
  wCtx.lineWidth = 4;
  wbCtx.strokeStyle = '#202020';
  wbCtx.lineWidth = 5;
  for (let y = 0; y <= 512; y += 128) {
    wCtx.beginPath();
    wCtx.moveTo(0, y);
    wCtx.lineTo(512, y);
    wCtx.stroke();
    wbCtx.beginPath();
    wbCtx.moveTo(0, y);
    wbCtx.lineTo(512, y);
    wbCtx.stroke();
  }
  for (let x = 0; x <= 512; x += 256) {
    wCtx.beginPath();
    wCtx.moveTo(x, 0);
    wCtx.lineTo(x, 512);
    wCtx.stroke();
    wbCtx.beginPath();
    wbCtx.moveTo(x, 0);
    wbCtx.lineTo(x, 512);
    wbCtx.stroke();
  }

  // Tactical crimson & dark slate hazard band
  wCtx.fillStyle = '#6b141a';
  wCtx.fillRect(0, 412, 512, 18);
  wrCtx.fillStyle = '#888888'; // painted stripe has semi-gloss sheen
  wrCtx.fillRect(0, 412, 512, 18);
  wCtx.fillStyle = '#15171d';
  for (let x = -32; x < 544; x += 48) {
    wCtx.beginPath();
    wCtx.moveTo(x, 412);
    wCtx.lineTo(x + 24, 412);
    wCtx.lineTo(x + 8, 430);
    wCtx.lineTo(x - 16, 430);
    wCtx.closePath();
    wCtx.fill();
  }

  // Steel formwork tie-rod bolts
  for (let y = 64; y < 512; y += 128) {
    for (let x = 32; x < 512; x += 128) {
      wCtx.fillStyle = '#0c0d11';
      wCtx.beginPath();
      wCtx.arc(x, y, 5, 0, Math.PI * 2);
      wCtx.fill();
      wbCtx.fillStyle = '#252525';
      wbCtx.beginPath();
      wbCtx.arc(x, y, 6, 0, Math.PI * 2);
      wbCtx.fill();
    }
  }

  addGrain(wCtx, 512, 512, 22);
  addGrain(wbCtx, 512, 512, 26);
  addGrain(wrCtx, 512, 512, 24);

  const concreteWall = configTex(wallC, true, aniso);
  const concreteBump = configTex(wallBumpC, false, aniso);
  const concreteRoughness = configTex(wallRoughC, false, aniso);

  // 2. Industrial Steel-Grate Floor (Albedo + Bump + Roughness + Metalness)
  const [floorC, fCtx] = makeCanvas(512, 512);
  const [floorBumpC, fbCtx] = makeCanvas(512, 512);
  const [floorRoughC, frCtx] = makeCanvas(512, 512);
  const [floorMetalC, fmCtx] = makeCanvas(512, 512);

  fCtx.fillStyle = '#171920';
  fCtx.fillRect(0, 0, 512, 512);
  fbCtx.fillStyle = '#707070';
  fbCtx.fillRect(0, 0, 512, 512);
  frCtx.fillStyle = '#a0a0a0';
  frCtx.fillRect(0, 0, 512, 512);
  fmCtx.fillStyle = '#7a7a7a';
  fmCtx.fillRect(0, 0, 512, 512);

  // Steel floor plate seams
  fCtx.strokeStyle = '#090a0d';
  fCtx.lineWidth = 5;
  fbCtx.strokeStyle = '#1a1a1a';
  fbCtx.lineWidth = 6;
  for (let i = 0; i <= 512; i += 128) {
    fCtx.beginPath();
    fCtx.moveTo(i, 0);
    fCtx.lineTo(i, 512);
    fCtx.stroke();
    fCtx.beginPath();
    fCtx.moveTo(0, i);
    fCtx.lineTo(512, i);
    fCtx.stroke();

    fbCtx.beginPath();
    fbCtx.moveTo(i, 0);
    fbCtx.lineTo(i, 512);
    fbCtx.stroke();
    fbCtx.beginPath();
    fbCtx.moveTo(0, i);
    fbCtx.lineTo(512, i);
    fbCtx.stroke();
  }

  // Raised diamond tread & grate inserts per tile
  for (let ty = 0; ty < 512; ty += 128) {
    for (let tx = 0; tx < 512; tx += 128) {
      fCtx.strokeStyle = '#2a2f3a';
      fCtx.lineWidth = 2;
      fCtx.strokeRect(tx + 12, ty + 12, 104, 104);

      fmCtx.fillStyle = '#d0d0d0';
      fmCtx.fillRect(tx + 14, ty + 14, 100, 100);
      frCtx.fillStyle = '#5c5c5c'; // polished worn steel grate ribs
      frCtx.fillRect(tx + 14, ty + 14, 100, 100);

      for (let gx = tx + 24; gx < tx + 110; gx += 16) {
        for (let gy = ty + 24; gy < ty + 110; gy += 16) {
          fCtx.fillStyle = '#0c0d11';
          fCtx.fillRect(gx, gy, 8, 8);
          fbCtx.fillStyle = '#d8d8d8';
          fbCtx.fillRect(gx - 2, gy - 2, 4, 4);
        }
      }
    }
  }

  addGrain(fCtx, 512, 512, 16);
  addGrain(frCtx, 512, 512, 18);

  const floorGrate = configTex(floorC, true, aniso, 14, 14);
  const floorBump = configTex(floorBumpC, false, aniso, 14, 14);
  const floorRoughness = configTex(floorRoughC, false, aniso, 14, 14);
  const floorMetalness = configTex(floorMetalC, false, aniso, 14, 14);

  // 3. Brushed Gunmetal Armor Pillar (Albedo + Bump + Roughness)
  const [metalC, mCtx] = makeCanvas(256, 256);
  const [metalBumpC, mbCtx] = makeCanvas(256, 256);
  const [metalRoughC, mrCtx] = makeCanvas(256, 256);

  mCtx.fillStyle = '#2b303c';
  mCtx.fillRect(0, 0, 256, 256);
  mbCtx.fillStyle = '#888888';
  mbCtx.fillRect(0, 0, 256, 256);
  mrCtx.fillStyle = '#686868';
  mrCtx.fillRect(0, 0, 256, 256);

  // Horizontal brushed steel grain
  for (let y = 0; y < 256; y += 2) {
    const shade = 38 + ((Math.random() * 16) | 0);
    mCtx.fillStyle = `rgba(${shade}, ${shade + 4}, ${shade + 10}, 0.25)`;
    mCtx.fillRect(0, y, 256, 1);
  }

  mCtx.strokeStyle = '#14171f';
  mCtx.lineWidth = 4;
  mCtx.strokeRect(8, 8, 240, 240);
  mbCtx.strokeStyle = '#2c2c2c';
  mbCtx.lineWidth = 4;
  mbCtx.strokeRect(8, 8, 240, 240);

  // Crimson sector warning stripe
  mCtx.fillStyle = '#991b1b';
  mCtx.fillRect(14, 198, 228, 16);
  mrCtx.fillStyle = '#484848';
  mrCtx.fillRect(14, 198, 228, 16);

  addGrain(mCtx, 256, 256, 12);
  const metalPillar = configTex(metalC, true, aniso);
  const metalBump = configTex(metalBumpC, false, aniso);
  const metalRoughness = configTex(metalRoughC, false, aniso);

  // 4. Override Terminal Screen Texture (sRGB)
  const [termC, tCtx] = makeCanvas(256, 256);
  tCtx.fillStyle = '#06090d';
  tCtx.fillRect(0, 0, 256, 256);
  tCtx.strokeStyle = '#ef4444';
  tCtx.lineWidth = 4;
  tCtx.strokeRect(10, 10, 236, 236);
  tCtx.fillStyle = '#ef4444';
  tCtx.font = 'bold 20px monospace';
  tCtx.fillText('SECTOR-09 LOCKED', 24, 54);
  tCtx.fillStyle = '#e2e8f0';
  tCtx.font = '14px monospace';
  tCtx.fillText('BLAST DOOR OVERRIDE', 24, 96);
  tCtx.fillText('HOLD PROXIMITY: 3.0s', 24, 124);
  tCtx.fillStyle = '#22c55e';
  tCtx.fillRect(24, 168, 208, 20);
  tCtx.fillStyle = '#06090d';
  tCtx.font = 'bold 12px monospace';
  tCtx.fillText('ROOT AUTH // READY', 50, 182);

  const terminalScreen = configTex(termC, true, aniso);

  return {
    concreteWall,
    concreteBump,
    concreteRoughness,
    floorGrate,
    floorBump,
    floorRoughness,
    floorMetalness,
    metalPillar,
    metalBump,
    metalRoughness,
    terminalScreen,
    dispose: () => {
      concreteWall.dispose();
      concreteBump.dispose();
      concreteRoughness.dispose();
      floorGrate.dispose();
      floorBump.dispose();
      floorRoughness.dispose();
      floorMetalness.dispose();
      metalPillar.dispose();
      metalBump.dispose();
      metalRoughness.dispose();
      terminalScreen.dispose();
    },
  };
}
