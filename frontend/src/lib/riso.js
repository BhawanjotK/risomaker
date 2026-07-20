// Client-side Risograph image processing
// Layer separation: RGB -> CMYK-style channels. User can swap ink color per channel.
// Rendering: per-layer halftone dots OR ordered (Bayer) dithering, composited via multiply.

export const hexToRgb = (hex) => {
  const h = hex.replace("#", "");
  const bigint = parseInt(
    h.length === 3
      ? h
          .split("")
          .map((c) => c + c)
          .join("")
      : h,
    16
  );
  return {
    r: (bigint >> 16) & 255,
    g: (bigint >> 8) & 255,
    b: bigint & 255,
  };
};

// 8x8 Bayer matrix (normalized 0..1)
const BAYER_8 = (() => {
  const raw = [
    [0, 32, 8, 40, 2, 34, 10, 42],
    [48, 16, 56, 24, 50, 18, 58, 26],
    [12, 44, 4, 36, 14, 46, 6, 38],
    [60, 28, 52, 20, 62, 30, 54, 22],
    [3, 35, 11, 43, 1, 33, 9, 41],
    [51, 19, 59, 27, 49, 17, 57, 25],
    [15, 47, 7, 39, 13, 45, 5, 37],
    [63, 31, 55, 23, 61, 29, 53, 21],
  ];
  return raw.map((row) => row.map((v) => (v + 0.5) / 64));
})();

// Extract normalized channel density [0..1] map from RGBA ImageData.
// channel: 'K' | 'C' | 'M' | 'Y' | 'LUM' (inverse luminance).
export function extractChannel(imageData, channel) {
  const { data, width, height } = imageData;
  const out = new Float32Array(width * height);
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    const r = data[i] / 255;
    const g = data[i + 1] / 255;
    const b = data[i + 2] / 255;
    const a = data[i + 3] / 255;
    let v = 0;
    if (channel === "LUM") {
      // inverse luminance = darkness
      v = 1 - (0.299 * r + 0.587 * g + 0.114 * b);
    } else {
      const k = 1 - Math.max(r, g, b);
      if (channel === "K") v = k;
      else {
        const denom = 1 - k;
        if (denom <= 0.0001) v = 0;
        else if (channel === "C") v = (1 - r - k) / denom;
        else if (channel === "M") v = (1 - g - k) / denom;
        else if (channel === "Y") v = (1 - b - k) / denom;
      }
    }
    out[p] = Math.max(0, Math.min(1, v)) * a;
  }
  return { data: out, width, height };
}

// Apply contrast, brightness, threshold clamp on a density map (returns new Float32Array).
export function adjustDensity(map, { contrast = 1, threshold = 0.5, density = 1 }) {
  const out = new Float32Array(map.data.length);
  // Map threshold: values below "1 - threshold" get pushed down.
  // We treat threshold as a midpoint: pixels < midpoint fade out.
  const mid = 1 - threshold; // 0.5 threshold => mid 0.5 (no shift)
  for (let i = 0; i < map.data.length; i++) {
    let v = map.data[i];
    // contrast around 0.5
    v = (v - 0.5) * contrast + 0.5;
    // shift based on threshold
    v = (v - (0.5 - (mid - 0.5))) ;
    v = v * density;
    out[i] = Math.max(0, Math.min(1, v));
  }
  return { data: out, width: map.width, height: map.height };
}

// Bayer dither: convert density map to binary on/off pixels.
// Returns Uint8Array (0 or 1).
export function ditherBayer(map) {
  const { data, width, height } = map;
  const out = new Uint8Array(data.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const t = BAYER_8[y & 7][x & 7];
      out[y * width + x] = data[y * width + x] > t ? 1 : 0;
    }
  }
  return { data: out, width, height };
}

// Render a Bayer-dithered density map to a colored canvas.
export function renderDitherToCanvas(dither, hexColor, targetCtx) {
  const { data, width, height } = dither;
  const { r, g, b } = hexToRgb(hexColor);
  const img = targetCtx.createImageData(width, height);
  for (let i = 0, p = 0; i < data.length; i++, p += 4) {
    if (data[i]) {
      img.data[p] = r;
      img.data[p + 1] = g;
      img.data[p + 2] = b;
      img.data[p + 3] = 255;
    } else {
      img.data[p] = 0;
      img.data[p + 1] = 0;
      img.data[p + 2] = 0;
      img.data[p + 3] = 0;
    }
  }
  targetCtx.putImageData(img, 0, 0);
}

// Halftone: sample density in dotSize-cells (rotated by angle), draw filled circles.
export function renderHalftone(map, ctx, { hexColor, dotSize = 6, angle = 45 }) {
  const { data, width, height } = map;
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = hexColor;

  const rad = (angle * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  // Iterate a grid in rotated space that covers the canvas.
  const diag = Math.ceil(Math.hypot(width, height));
  const cx = width / 2;
  const cy = height / 2;
  const step = Math.max(2, dotSize);

  for (let v = -diag; v < diag; v += step) {
    for (let u = -diag; u < diag; u += step) {
      // rotated coordinates -> image coordinates
      const x = cx + u * cos - v * sin;
      const y = cy + u * sin + v * cos;
      const ix = Math.round(x);
      const iy = Math.round(y);
      if (ix < 0 || iy < 0 || ix >= width || iy >= height) continue;
      // sample density with small area average
      let sum = 0;
      let cnt = 0;
      const rSample = Math.max(1, Math.floor(step / 2));
      for (let dy = -rSample; dy <= rSample; dy++) {
        for (let dx = -rSample; dx <= rSample; dx++) {
          const sx = ix + dx;
          const sy = iy + dy;
          if (sx < 0 || sy < 0 || sx >= width || sy >= height) continue;
          sum += data[sy * width + sx];
          cnt++;
        }
      }
      const density = cnt > 0 ? sum / cnt : 0;
      if (density < 0.02) continue;
      const radius = (step / 2) * Math.sqrt(density);
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// Flat rendering (no dither, no halftone) — soft fill using density as alpha.
export function renderFlat(map, ctx, hexColor) {
  const { data, width, height } = map;
  const { r, g, b } = hexToRgb(hexColor);
  const img = ctx.createImageData(width, height);
  for (let i = 0, p = 0; i < data.length; i++, p += 4) {
    const d = data[i];
    if (d > 0.01) {
      img.data[p] = r;
      img.data[p + 1] = g;
      img.data[p + 2] = b;
      img.data[p + 3] = Math.round(d * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
}

// Compose an array of same-sized layer canvases via multiply onto paper.
// If paperHex === null → transparent background (layers drawn as source-over
// so their own colors + alpha remain intact; used for cutout PNG export).
export function composeLayers(layerCanvases, targetCtx, paperHex = "#F4F1EA") {
  const w = targetCtx.canvas.width;
  const h = targetCtx.canvas.height;
  targetCtx.save();
  targetCtx.clearRect(0, 0, w, h);
  if (paperHex) {
    targetCtx.globalCompositeOperation = "source-over";
    targetCtx.fillStyle = paperHex;
    targetCtx.fillRect(0, 0, w, h);
    targetCtx.globalCompositeOperation = "multiply";
  } else {
    // Transparent background — stack the layer canvases directly.
    targetCtx.globalCompositeOperation = "source-over";
  }
  for (const c of layerCanvases) {
    targetCtx.drawImage(c, 0, 0);
  }
  targetCtx.restore();
}

// Loads a File (PNG/JPG/SVG) into an HTMLImageElement, sized to maxDim.
export async function loadFileToImage(file) {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.crossOrigin = "anonymous";
  await new Promise((res, rej) => {
    img.onload = res;
    img.onerror = rej;
    img.src = url;
  });
  return { img, url };
}

// Draws source image to a canvas, scaled to fit maxDim, on white background.
export function drawImageToCanvas(img, maxDim = 900) {
  let w = img.naturalWidth || img.width;
  let h = img.naturalHeight || img.height;
  if (!w || !h) {
    w = 900;
    h = 900;
  }
  const scale = Math.min(1, maxDim / Math.max(w, h));
  const cw = Math.round(w * scale);
  const ch = Math.round(h * scale);
  const c = document.createElement("canvas");
  c.width = cw;
  c.height = ch;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, cw, ch);
  ctx.drawImage(img, 0, 0, cw, ch);
  return c;
}
