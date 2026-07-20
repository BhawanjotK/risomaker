import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Download,
  Package,
  Printer,
  RotateCcw,
  Layers,
  Settings2,
  Sparkles,
  X,
  Github,
} from "lucide-react";

import { UploadZone } from "@/components/riso/UploadZone";
import { LayerRow } from "@/components/riso/LayerRow";
import { RecipesPanel } from "@/components/riso/RecipesPanel";
import { DEFAULT_LAYERS, PRESETS, RISO_INKS } from "@/lib/palette";
import {
  extractChannel,
  adjustDensity,
  ditherBayer,
  renderDitherToCanvas,
  renderHalftone,
  renderFlat,
  composeLayers,
  drawImageToCanvas,
  loadFileToImage,
  hexToRgb,
} from "@/lib/riso";
import {
  canvasToPNG,
  layerCanvasToSVG,
  downloadSVG,
  slugify,
} from "@/lib/exporter";

const PAPER_COLORS = [
  { name: "Newsprint", hex: "#F4F1EA" },
  { name: "White", hex: "#FFFFFF" },
  { name: "Cream", hex: "#F7E9C7" },
  { name: "Kraft", hex: "#D9BE8A" },
  { name: "Charcoal", hex: "#222222" },
];

export default function RisoStudio() {
  const [sourceCanvas, setSourceCanvas] = useState(null);
  const [sourceName, setSourceName] = useState("");
  const [layers, setLayers] = useState(DEFAULT_LAYERS.slice(0, 3));
  const [paper, setPaper] = useState(PAPER_COLORS[0].hex);
  const [misreg, setMisreg] = useState(1.5);
  const [grain, setGrain] = useState(0.35);
  const [rendering, setRendering] = useState(false);
  const [recipes, setRecipes] = useState(() => {
    try {
      const raw = localStorage.getItem("riso-lab-recipes");
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const previewCanvasRef = useRef(null);
  const layerCanvasesRef = useRef([]); // filled during render
  const layerDotsRef = useRef([]); // vector halftone dot data for SVG export

  // Handle upload
  const onFile = useCallback(async (file) => {
    try {
      const { img, url } = await loadFileToImage(file);
      const canvas = drawImageToCanvas(img, 900);
      URL.revokeObjectURL(url);
      setSourceCanvas(canvas);
      setSourceName(file.name.replace(/\.[^.]+$/, "") || "riso");
      toast.success("Image loaded — riso engine warmed up.");
    } catch (e) {
      toast.error("Could not load that file.");
    }
  }, []);

  // Render pipeline
  const render = useCallback(async () => {
    if (!sourceCanvas) return;
    setRendering(true);
    const src = sourceCanvas;
    const w = src.width;
    const h = src.height;
    const previewCanvas = previewCanvasRef.current;
    if (!previewCanvas) return;
    previewCanvas.width = w;
    previewCanvas.height = h;

    const srcCtx = src.getContext("2d", { willReadFrequently: true });
    const srcData = srcCtx.getImageData(0, 0, w, h);

    const layerCanvases = [];
    const layerDots = [];

    for (let i = 0; i < layers.length; i++) {
      const L = layers[i];
      const off = document.createElement("canvas");
      off.width = w;
      off.height = h;
      const ctx = off.getContext("2d");
      // clear as transparent
      ctx.clearRect(0, 0, w, h);

      if (!L.visible) {
        layerCanvases.push(off);
        layerDots.push([]);
        continue;
      }

      let map = extractChannel(srcData, L.channel);
      map = adjustDensity(map, {
        contrast: L.contrast,
        threshold: L.threshold,
        density: L.density,
      });

      // Simulate misregistration by offsetting each layer slightly
      const offX = (i - (layers.length - 1) / 2) * misreg;
      const offY = ((i * 1.3) % 3) - 1;
      ctx.save();
      ctx.translate(offX, offY);

      let dots = [];
      if (L.mode === "dither") {
        const dith = ditherBayer(map);
        renderDitherToCanvas(dith, L.ink.hex, ctx);
      } else if (L.mode === "flat") {
        renderFlat(map, ctx, L.ink.hex);
      } else {
        // halftone (with dot capture for SVG)
        dots = renderHalftoneWithDots(map, ctx, {
          hexColor: L.ink.hex,
          dotSize: L.dotSize,
          angle: L.angle,
          w,
          h,
        });
      }
      ctx.restore();
      layerCanvases.push(off);
      layerDots.push(dots);
    }

    // Composite
    const pctx = previewCanvas.getContext("2d");
    composeLayers(layerCanvases, pctx, paper);

    // Grain overlay
    if (grain > 0) {
      const g = document.createElement("canvas");
      g.width = w;
      g.height = h;
      const gctx = g.getContext("2d");
      const img = gctx.createImageData(w, h);
      for (let p = 0; p < img.data.length; p += 4) {
        const n = Math.random();
        const v = n < 0.5 ? 0 : 255;
        img.data[p] = v;
        img.data[p + 1] = v;
        img.data[p + 2] = v;
        img.data[p + 3] = Math.round(grain * 60);
      }
      gctx.putImageData(img, 0, 0);
      pctx.save();
      pctx.globalCompositeOperation = "multiply";
      pctx.drawImage(g, 0, 0);
      pctx.restore();
    }

    layerCanvasesRef.current = layerCanvases;
    layerDotsRef.current = layerDots;
    setRendering(false);
  }, [sourceCanvas, layers, paper, misreg, grain]);

  // Re-render on any dependency change (debounced)
  useEffect(() => {
    if (!sourceCanvas) return;
    const t = setTimeout(render, 60);
    return () => clearTimeout(t);
  }, [sourceCanvas, layers, paper, misreg, grain, render]);

  const updateLayer = (idx, next) => {
    setLayers((prev) => prev.map((l, i) => (i === idx ? next : l)));
  };
  const addLayer = () => {
    if (layers.length >= 4) {
      toast.info("Max 4 layers.");
      return;
    }
    setLayers((prev) => [
      ...prev,
      { ...DEFAULT_LAYERS[Math.min(prev.length, 3)], id: `L${prev.length + 1}` },
    ]);
  };
  const removeLayer = (idx) => {
    setLayers((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
  };

  const moveLayer = (idx, dir) => {
    setLayers((prev) => {
      const j = idx + dir;
      if (j < 0 || j >= prev.length) return prev;
      const next = prev.slice();
      [next[idx], next[j]] = [next[j], next[idx]];
      return next;
    });
  };

  const saveRecipe = (name) => {
    const recipe = {
      id: `r-${Date.now().toString(36)}`,
      name,
      createdAt: new Date().toISOString(),
      layers: layers.map((l) => ({ ...l })),
      paper,
      misreg,
      grain,
    };
    setRecipes((prev) => {
      const next = [recipe, ...prev].slice(0, 30);
      try {
        localStorage.setItem("riso-lab-recipes", JSON.stringify(next));
      } catch {}
      return next;
    });
    toast.success(`Recipe saved: ${name}`);
  };

  const applyRecipe = (r) => {
    setLayers(r.layers.map((l, i) => ({ ...l, id: `L${i + 1}` })));
    if (r.paper) setPaper(r.paper);
    if (typeof r.misreg === "number") setMisreg(r.misreg);
    if (typeof r.grain === "number") setGrain(r.grain);
    toast.success(`Recipe applied: ${r.name}`);
  };

  const deleteRecipe = (id) => {
    setRecipes((prev) => {
      const next = prev.filter((r) => r.id !== id);
      try {
        localStorage.setItem("riso-lab-recipes", JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const applyPreset = (preset) => {
    const next = preset.layers.slice(0, 4).map((p, i) => ({
      ...DEFAULT_LAYERS[i % DEFAULT_LAYERS.length],
      id: `L${i + 1}`,
      channel: p.channel,
      ink: p.ink,
      visible: true,
      angle: [45, 15, 75, 0][i] || 45,
    }));
    setLayers(next);
    toast.success(`Preset: ${preset.name}`);
  };

  const exportCombinedPNG = () => {
    const c = previewCanvasRef.current;
    if (!c) return;
    canvasToPNG(c, `${slugify(sourceName || "riso")}-combined.png`);
  };

  const exportTransparentPNG = () => {
    if (!sourceCanvas) return;
    const canvases = layerCanvasesRef.current;
    if (!canvases || !canvases.length) return;
    // Compose visible layers on a transparent canvas.
    const w = sourceCanvas.width;
    const h = sourceCanvas.height;
    const out = document.createElement("canvas");
    out.width = w;
    out.height = h;
    const octx = out.getContext("2d");
    const visible = canvases.filter((_, i) => layers[i]?.visible);
    composeLayers(visible, octx, null);
    canvasToPNG(out, `${slugify(sourceName || "riso")}-combined-transparent.png`);
  };

  const exportAllPNG = () => {
    const canvases = layerCanvasesRef.current;
    if (!canvases || !canvases.length) return;
    layers.forEach((L, i) => {
      if (!L.visible) return;
      canvasToPNG(
        canvases[i],
        `${slugify(sourceName || "riso")}-L${i + 1}-${slugify(L.ink.name)}.png`
      );
    });
    toast.success("Layer PNGs exported.");
  };

  const exportAllSVG = () => {
    const canvases = layerCanvasesRef.current;
    const dots = layerDotsRef.current;
    if (!canvases || !canvases.length) return;
    layers.forEach((L, i) => {
      if (!L.visible) return;
      const svg = layerCanvasToSVG({
        canvas: canvases[i],
        name: L.ink.name,
        hex: L.ink.hex,
        dots: L.mode === "halftone" ? dots[i] : null,
      });
      downloadSVG(
        svg,
        `${slugify(sourceName || "riso")}-L${i + 1}-${slugify(L.ink.name)}.svg`
      );
    });
    toast.success("Layer SVGs exported.");
  };

  const exportLayerPNG = (i) => {
    const c = layerCanvasesRef.current[i];
    if (!c) return;
    const L = layers[i];
    canvasToPNG(
      c,
      `${slugify(sourceName || "riso")}-L${i + 1}-${slugify(L.ink.name)}.png`
    );
  };

  const exportLayerSVG = (i) => {
    const c = layerCanvasesRef.current[i];
    if (!c) return;
    const L = layers[i];
    const svg = layerCanvasToSVG({
      canvas: c,
      name: L.ink.name,
      hex: L.ink.hex,
      dots: L.mode === "halftone" ? layerDotsRef.current[i] : null,
    });
    downloadSVG(
      svg,
      `${slugify(sourceName || "riso")}-L${i + 1}-${slugify(L.ink.name)}.svg`
    );
  };

  const reset = () => {
    setSourceCanvas(null);
    setSourceName("");
    setLayers(DEFAULT_LAYERS.slice(0, 3));
    setPaper(PAPER_COLORS[0].hex);
    setMisreg(1.5);
    setGrain(0.35);
  };

  const totalLayers = layers.length;

  return (
    <div className="min-h-screen bg-[#F4F1EA] text-[#111111] flex flex-col">
      {/* Header */}
      <header
        className="border-b-2 border-[#111111] px-4 md:px-6 py-3 flex items-center justify-between bg-[#F4F1EA] sticky top-0 z-30"
        data-testid="app-header"
      >
        <div className="flex items-center gap-3">
          <div
            className="w-8 h-8 border-2 border-[#111111] flex items-center justify-center"
            style={{ background: "#FF48B0" }}
          >
            <Printer size={16} strokeWidth={2.5} />
          </div>
          <div className="leading-none">
            <div className="font-display text-xl md:text-2xl font-black uppercase tracking-tighter">
              RISO/LAB
            </div>
            <div className="text-[10px] font-mono-riso uppercase tracking-[0.16em] text-[#555]">
              client-side risograph simulator
            </div>
          </div>
        </div>
        <div className="hidden md:flex items-center gap-2">
          <span className="text-[10px] font-mono-riso uppercase tracking-[0.14em] text-[#555]">
            v1 · print-ready · {totalLayers}/4 plates
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn-riso"
            onClick={reset}
            data-testid="reset-button"
          >
            <RotateCcw size={12} strokeWidth={2.5} /> Reset
          </button>
        </div>
      </header>

      {/* Main workstation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 min-h-0">
        {/* Canvas */}
        <section
          className="col-span-1 lg:col-span-8 lg:border-r-2 border-[#111111] bg-[#EAE7DF] relative min-h-[60vh] lg:h-[calc(100vh-64px)] overflow-hidden paper-grain flex items-center justify-center p-4 md:p-10"
          data-testid="canvas-area"
        >
          {!sourceCanvas ? (
            <UploadZone onFile={onFile} />
          ) : (
            <div className="relative w-full h-full flex items-center justify-center">
              <div
                className="relative border-2 border-[#111111] shadow-[8px_8px_0_0_#111111] max-w-full max-h-full checker"
                style={{ background: paper }}
              >
                <canvas
                  ref={previewCanvasRef}
                  className="block max-w-[70vw] max-h-[72vh]"
                  style={{ imageRendering: "auto" }}
                  data-testid="preview-canvas"
                />
              </div>
              {rendering && (
                <div className="absolute top-2 right-2 border-2 border-[#111111] bg-[#FFE800] px-2 py-0.5 text-[10px] font-mono-riso uppercase tracking-[0.16em] font-bold">
                  Printing…
                </div>
              )}
              <button
                type="button"
                onClick={reset}
                className="absolute top-2 left-2 border-2 border-[#111111] bg-[#F4F1EA] w-7 h-7 flex items-center justify-center hover:bg-[#111111] hover:text-[#F4F1EA]"
                data-testid="new-image-button"
                title="New image"
              >
                <X size={14} strokeWidth={2.5} />
              </button>
              <div className="absolute bottom-2 left-2 border-2 border-[#111111] bg-[#F4F1EA] px-2 py-0.5 text-[10px] font-mono-riso uppercase tracking-[0.14em]">
                {sourceName || "untitled"} · {sourceCanvas.width}×{sourceCanvas.height}
              </div>
            </div>
          )}
        </section>

        {/* Controls */}
        <aside
          className="col-span-1 lg:col-span-4 bg-[#F4F1EA] lg:h-[calc(100vh-64px)] overflow-y-auto scroll-thin"
          data-testid="controls-area"
        >
          {/* Presets */}
          <div className="border-b-2 border-[#111111] p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Sparkles size={12} strokeWidth={2.5} />
                <h2 className="font-display text-sm font-bold uppercase tracking-tight">
                  Presets
                </h2>
              </div>
              <span className="text-[10px] font-mono-riso uppercase tracking-[0.14em] text-[#555]">
                ONE-TAP
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => applyPreset(p)}
                  className="border-2 border-[#111111] bg-[#F4F1EA] p-2 hover:bg-[#111111] hover:text-[#F4F1EA] transition-none flex items-center justify-between gap-2"
                  data-testid={`preset-${slugify(p.name)}`}
                >
                  <span className="text-[10px] font-mono-riso uppercase tracking-[0.1em] font-bold">
                    {p.name}
                  </span>
                  <span className="flex -space-x-1.5">
                    {p.layers.map((l, i) => (
                      <span
                        key={i}
                        className="w-4 h-4 border-2 border-[#111111]"
                        style={{ background: l.ink.hex }}
                      />
                    ))}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Recipes */}
          <RecipesPanel
            recipes={recipes}
            onSave={saveRecipe}
            onApply={applyRecipe}
            onDelete={deleteRecipe}
          />

          {/* Paper */}
          <div className="border-b-2 border-[#111111] p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Settings2 size={12} strokeWidth={2.5} />
                <h2 className="font-display text-sm font-bold uppercase tracking-tight">
                  Paper & feel
                </h2>
              </div>
            </div>
            <div className="flex gap-1 mb-3">
              {PAPER_COLORS.map((p) => (
                <button
                  key={p.hex}
                  type="button"
                  onClick={() => setPaper(p.hex)}
                  title={p.name}
                  className={`flex-1 h-8 border-2 ${
                    paper === p.hex ? "border-[#FF48B0]" : "border-[#111111]"
                  }`}
                  style={{ background: p.hex }}
                  data-testid={`paper-${slugify(p.name)}`}
                />
              ))}
            </div>
            <div className="grid grid-cols-[80px_1fr_42px] items-center gap-2 mb-1.5">
              <div className="text-[10px] font-mono-riso uppercase tracking-[0.12em] text-[#555]">
                Misreg
              </div>
              <input
                type="range"
                className="riso-slider"
                min={0}
                max={6}
                step={0.1}
                value={misreg}
                onChange={(e) => setMisreg(parseFloat(e.target.value))}
                data-testid="misreg-slider"
              />
              <div className="text-[10px] font-mono-riso text-right tabular-nums">
                {misreg.toFixed(1)}
              </div>
            </div>
            <div className="grid grid-cols-[80px_1fr_42px] items-center gap-2">
              <div className="text-[10px] font-mono-riso uppercase tracking-[0.12em] text-[#555]">
                Grain
              </div>
              <input
                type="range"
                className="riso-slider"
                min={0}
                max={1}
                step={0.02}
                value={grain}
                onChange={(e) => setGrain(parseFloat(e.target.value))}
                data-testid="grain-slider"
              />
              <div className="text-[10px] font-mono-riso text-right tabular-nums">
                {grain.toFixed(2)}
              </div>
            </div>
          </div>

          {/* Layers */}
          <div className="border-b-2 border-[#111111]">
            <div className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers size={12} strokeWidth={2.5} />
                <h2 className="font-display text-sm font-bold uppercase tracking-tight">
                  Color plates
                </h2>
                <span className="text-[10px] font-mono-riso uppercase tracking-[0.14em] text-[#555]">
                  ({layers.length}/4)
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={addLayer}
                  disabled={layers.length >= 4}
                  className="btn-riso"
                  data-testid="add-layer-button"
                >
                  + Add
                </button>
              </div>
            </div>
            <div>
              {layers.map((L, i) => (
                <div key={L.id} className="relative">
                  <LayerRow
                    layer={L}
                    index={i}
                    total={layers.length}
                    onChange={(nl) => updateLayer(i, nl)}
                    onExportPNG={() => exportLayerPNG(i)}
                    onExportSVG={() => exportLayerSVG(i)}
                    onMoveUp={() => moveLayer(i, -1)}
                    onMoveDown={() => moveLayer(i, 1)}
                  />
                  {layers.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeLayer(i)}
                      className="absolute top-2 right-2 border-2 border-[#111111] w-5 h-5 flex items-center justify-center bg-[#F4F1EA] hover:bg-[#FF48B0]"
                      data-testid={`layer-${i + 1}-remove`}
                      title="Remove layer"
                    >
                      <X size={10} strokeWidth={2.5} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Export */}
          <div className="p-4 flex flex-col gap-2">
            <div className="flex items-center gap-2 mb-1">
              <Package size={12} strokeWidth={2.5} />
              <h2 className="font-display text-sm font-bold uppercase tracking-tight">
                Export
              </h2>
            </div>
            <button
              type="button"
              onClick={exportCombinedPNG}
              disabled={!sourceCanvas}
              className="btn-riso primary"
              data-testid="export-combined-png"
            >
              <Download size={12} strokeWidth={2.5} /> Combined PNG
            </button>
            <button
              type="button"
              onClick={exportTransparentPNG}
              disabled={!sourceCanvas}
              className="btn-riso"
              data-testid="export-transparent-png"
            >
              <Download size={12} strokeWidth={2.5} /> Combined · Transparent BG
            </button>
            <button
              type="button"
              onClick={exportAllPNG}
              disabled={!sourceCanvas}
              className="btn-riso"
              data-testid="export-all-png"
            >
              <Download size={12} strokeWidth={2.5} /> Separated PNGs
            </button>
            <button
              type="button"
              onClick={exportAllSVG}
              disabled={!sourceCanvas}
              className="btn-riso"
              data-testid="export-all-svg"
            >
              <Download size={12} strokeWidth={2.5} /> Separated SVGs
            </button>
            <div className="text-[10px] font-mono-riso uppercase tracking-[0.12em] text-[#555] mt-1 leading-relaxed">
              Print separations use each ink at 100%. Send one file per plate to your
              risograph.
            </div>
          </div>

          <div className="p-4 border-t-2 border-[#111111] text-[10px] font-mono-riso uppercase tracking-[0.14em] text-[#555] flex items-center justify-between">
            <span>RISO/LAB · MADE OFFLINE</span>
            <a
              href="#"
              className="flex items-center gap-1 hover:text-[#111111]"
              onClick={(e) => e.preventDefault()}
            >
              <Github size={11} strokeWidth={2.5} /> readme
            </a>
          </div>
        </aside>
      </div>
    </div>
  );
}

/**
 * Halftone renderer that also returns a list of dot positions
 * for optional vector SVG export.
 */
function renderHalftoneWithDots(map, ctx, { hexColor, dotSize, angle, w, h }) {
  const { data, width, height } = map;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = hexColor;
  const rad = (angle * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const diag = Math.ceil(Math.hypot(width, height));
  const cx = width / 2;
  const cy = height / 2;
  const step = Math.max(2, dotSize);
  const dots = [];
  for (let v = -diag; v < diag; v += step) {
    for (let u = -diag; u < diag; u += step) {
      const x = cx + u * cos - v * sin;
      const y = cy + u * sin + v * cos;
      const ix = Math.round(x);
      const iy = Math.round(y);
      if (ix < 0 || iy < 0 || ix >= width || iy >= height) continue;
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
      dots.push({ x, y, r: radius });
    }
  }
  return dots;
}
