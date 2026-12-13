import * as THREE from 'three';

function createCanvas(size = 512) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return { c, ctx: c.getContext('2d') };
}

function finalizeTex(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates realistic weathered cobblestone / temple courtyard textures (albedo + bump).
 */
export function createCobblestoneTextures(repeatX = 14, repeatY = 14) {
  const size = 512;
  const { c, ctx } = createCanvas(size);
  const { c: bc, ctx: bctx } = createCanvas(size);

  ctx.fillStyle = '#241c2c';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#181818';
  bctx.fillRect(0, 0, size, size);

  const rows = 8;
  const cols = 8;
  const tileW = size / cols;
  const tileH = size / rows;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (tileW * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * tileW + offset + 3;
      const y = r * tileH + 3;
      const w = tileW - 6;
      const h = tileH - 6;

      const shade = 52 + Math.floor(Math.random() * 24);
      const warm = Math.floor(Math.random() * 14);
      ctx.fillStyle = `rgb(${shade + warm}, ${shade - 4}, ${shade + 10})`;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 8);
      ctx.fill();

      // Subtle stone grain speckles
      for (let s = 0; s < 18; s++) {
        ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.14)';
        ctx.fillRect(x + Math.random() * w, y + Math.random() * h, 3, 3);
      }

      const bVal = 175 + Math.floor(Math.random() * 55);
      bctx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bctx.beginPath();
      bctx.roundRect(x + 2, y + 2, w - 4, h - 4, 7);
      bctx.fill();
    }
  }

  return {
    map: finalizeTex(c, repeatX, repeatY, true),
    bumpMap: finalizeTex(bc, repeatX, repeatY, false),
  };
}

/**
 * Generates authentic Ayutthaya weathered terracotta brick textures (albedo + bump).
 */
export function createAyutthayaBrickTextures(repeatX = 4, repeatY = 2) {
  const size = 512;
  const { c, ctx } = createCanvas(size);
  const { c: bc, ctx: bctx } = createCanvas(size);

  ctx.fillStyle = '#3b241c';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#202020';
  bctx.fillRect(0, 0, size, size);

  const rows = 12;
  const cols = 6;
  const bw = size / cols;
  const bh = size / rows;

  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (bw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * bw + off + 2;
      const y = r * bh + 2;
      const w = bw - 4;
      const h = bh - 4;

      const red = 128 + Math.floor(Math.random() * 38);
      const green = 58 + Math.floor(Math.random() * 20);
      const blue = 38 + Math.floor(Math.random() * 14);
      ctx.fillStyle = `rgb(${red},${green},${blue})`;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 3);
      ctx.fill();

      // Aging / moss speckles
      if (Math.random() > 0.65) {
        ctx.fillStyle = 'rgba(20, 35, 18, 0.22)';
        ctx.fillRect(x + Math.random() * w * 0.5, y, w * 0.4, h);
      }

      const bv = 160 + Math.floor(Math.random() * 65);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(x + 1, y + 1, w - 2, h - 2);
    }
  }

  return {
    map: finalizeTex(c, repeatX, repeatY, true),
    bumpMap: finalizeTex(bc, repeatX, repeatY, false),
  };
}

/**
 * Generates warm Thai teakwood plank texture for booths, stage, and counters.
 */
export function createWoodTextures(repeatX = 2, repeatY = 2) {
  const size = 256;
  const { c, ctx } = createCanvas(size);

  ctx.fillStyle = '#6b3a1e';
  ctx.fillRect(0, 0, size, size);

  const planks = 6;
  const ph = size / planks;
  for (let i = 0; i < planks; i++) {
    const y = i * ph;
    const tone = 90 + Math.floor(Math.random() * 25);
    ctx.fillStyle = `rgb(${tone + 18}, ${Math.floor(tone * 0.62)}, ${Math.floor(tone * 0.34)})`;
    ctx.fillRect(0, y + 2, size, ph - 3);

    // Wood grain lines
    ctx.strokeStyle = 'rgba(40, 18, 6, 0.25)';
    ctx.lineWidth = 1.5;
    for (let g = 0; g < 6; g++) {
      const gy = y + 5 + (g / 6) * (ph - 8);
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(size * 0.3, gy + 2, size * 0.7, gy - 2, size, gy);
      ctx.stroke();
    }
  }

  return finalizeTex(c, repeatX, repeatY, true);
}

/**
 * Generates overlapping Thai temple clay roof tile texture.
 */
export function createRoofTileTexture(baseColor = '#991b1b', repeatX = 4, repeatY = 4) {
  const size = 256;
  const { c, ctx } = createCanvas(size);

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);

  const rows = 8;
  const cols = 8;
  const tw = size / cols;
  const th = size / rows;

  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const x = col * tw;
      const y = r * th;
      ctx.fillStyle = (r + col) % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.16)';
      ctx.beginPath();
      ctx.arc(x + tw / 2, y + th * 0.5, tw * 0.48, 0, Math.PI);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.28)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  return finalizeTex(c, repeatX, repeatY, true);
}

/**
 * Generates a soft radial glow sprite texture for lanterns, streetlamps, and spotlights.
 */
export function createGlowSpriteTexture(innerColor = 'rgba(254, 240, 138, 1)', outerColor = 'rgba(254, 240, 138, 0)') {
  const size = 128;
  const { c, ctx } = createCanvas(size);
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.22, innerColor);
  grad.addColorStop(1, outerColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a warm golden-hour twilight / dusk sky dome texture with soft sunset glow.
 */
export function createNightSkyTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#1e1b4b');
  grad.addColorStop(0.32, '#4338ca');
  grad.addColorStop(0.55, '#7e22ce');
  grad.addColorStop(0.72, '#db2777');
  grad.addColorStop(0.86, '#f97316');
  grad.addColorStop(1.0, '#fde047');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Faint early-evening stars high in the sky
  for (let i = 0; i < 90; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 190;
    const r = Math.random() * 1.2 + 0.35;
    ctx.fillStyle = `rgba(254, 249, 195, ${0.25 + Math.random() * 0.45})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
