// Export helpers: PNG combined, per-layer PNGs, per-layer SVGs.
import { hexToRgb } from "./riso";

export function downloadDataURL(url, filename) {
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export function canvasToPNG(canvas, filename) {
  const url = canvas.toDataURL("image/png");
  downloadDataURL(url, filename);
}

// Convert a per-layer canvas (colored pixels + transparency) to an SVG.
// For halftone mode we output real vector <circle> elements from provided dotList.
// Otherwise, we embed the canvas as base64 <image>.
export function layerCanvasToSVG({ canvas, name, hex, dots }) {
  const w = canvas.width;
  const h = canvas.height;
  const { r, g, b } = hexToRgb(hex);
  let body;
  if (dots && dots.length) {
    // Vector halftone
    const circles = dots
      .map(
        (d) =>
          `<circle cx="${d.x.toFixed(2)}" cy="${d.y.toFixed(2)}" r="${d.r.toFixed(2)}"/>`
      )
      .join("");
    body = `<g fill="rgb(${r},${g},${b})">${circles}</g>`;
  } else {
    const dataUrl = canvas.toDataURL("image/png");
    body = `<image href="${dataUrl}" width="${w}" height="${h}"/>`;
  }
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<title>Riso Layer — ${name}</title>
${body}
</svg>`;
  return svg;
}

export function downloadSVG(svgString, filename) {
  const blob = new Blob([svgString], { type: "image/svg+xml" });
  const url = URL.createObjectURL(blob);
  downloadDataURL(url, filename);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function slugify(s) {
  return String(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
