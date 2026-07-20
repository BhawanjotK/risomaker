import { Eye, EyeOff, Download, FileImage, ArrowUp, ArrowDown } from "lucide-react";
import { InkPicker } from "./InkPicker";

const CHANNELS = [
  { id: "K", label: "K • DARK" },
  { id: "C", label: "C • CYAN" },
  { id: "M", label: "M • MAGENTA" },
  { id: "Y", label: "Y • YELLOW" },
  { id: "LUM", label: "LUMINANCE" },
];

const MODES = [
  { id: "halftone", label: "HALFTONE" },
  { id: "dither", label: "DITHER" },
  { id: "flat", label: "FLAT" },
];

function Row({ label, children, testId }) {
  return (
    <div className="grid grid-cols-[80px_1fr] items-center gap-2" data-testid={testId}>
      <div className="text-[10px] font-mono-riso uppercase tracking-[0.12em] text-[#555]">
        {label}
      </div>
      <div>{children}</div>
    </div>
  );
}

export function LayerRow({
  layer,
  index,
  total,
  onChange,
  onExportPNG,
  onExportSVG,
  onMoveUp,
  onMoveDown,
}) {
  const set = (patch) => onChange({ ...layer, ...patch });

  return (
    <div
      className="border-b-2 border-[#111111] p-3 flex flex-col gap-2.5"
      style={{ opacity: layer.visible ? 1 : 0.55 }}
      data-testid={`layer-row-${index + 1}`}
    >
      {/* Header row */}
      <div className="flex items-center gap-2">
        <span
          className="border-2 border-[#111111] w-6 h-6 flex items-center justify-center font-mono-riso text-[11px] font-bold"
          style={{ background: layer.ink.hex, color: pickContrast(layer.ink.hex) }}
        >
          {index + 1}
        </span>
        <button
          type="button"
          onClick={() => set({ visible: !layer.visible })}
          className="border-2 border-[#111111] w-6 h-6 flex items-center justify-center bg-[#F4F1EA] hover:bg-[#111111] hover:text-[#F4F1EA]"
          data-testid={`layer-${index + 1}-visibility`}
          aria-label="Toggle layer visibility"
        >
          {layer.visible ? <Eye size={12} strokeWidth={2.5} /> : <EyeOff size={12} strokeWidth={2.5} />}
        </button>
        <button
          type="button"
          onClick={onMoveUp}
          disabled={index === 0}
          title="Move layer up (renders earlier / under)"
          className="border-2 border-[#111111] w-6 h-6 flex items-center justify-center bg-[#F4F1EA] hover:bg-[#111111] hover:text-[#F4F1EA] disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-[#F4F1EA] disabled:hover:text-[#111111]"
          data-testid={`layer-${index + 1}-move-up`}
          aria-label="Move layer up"
        >
          <ArrowUp size={12} strokeWidth={2.5} />
        </button>
        <button
          type="button"
          onClick={onMoveDown}
          disabled={index === total - 1}
          title="Move layer down (renders later / over)"
          className="border-2 border-[#111111] w-6 h-6 flex items-center justify-center bg-[#F4F1EA] hover:bg-[#111111] hover:text-[#F4F1EA] disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-[#F4F1EA] disabled:hover:text-[#111111]"
          data-testid={`layer-${index + 1}-move-down`}
          aria-label="Move layer down"
        >
          <ArrowDown size={12} strokeWidth={2.5} />
        </button>
        <div className="flex-1 min-w-0">
          <InkPicker
            ink={layer.ink}
            onChange={(ink) => set({ ink })}
            label={`LAYER ${index + 1}`}
            testId={`layer-${index + 1}-ink-picker`}
          />
        </div>
        <button
          type="button"
          onClick={onExportPNG}
          title="Export layer PNG"
          className="border-2 border-[#111111] w-6 h-6 flex items-center justify-center bg-[#F4F1EA] hover:bg-[#111111] hover:text-[#F4F1EA]"
          data-testid={`layer-${index + 1}-export-png`}
        >
          <FileImage size={12} strokeWidth={2.5} />
        </button>
        <button
          type="button"
          onClick={onExportSVG}
          title="Export layer SVG"
          className="border-2 border-[#111111] w-6 h-6 flex items-center justify-center bg-[#F4F1EA] hover:bg-[#111111] hover:text-[#F4F1EA]"
          data-testid={`layer-${index + 1}-export-svg`}
        >
          <Download size={12} strokeWidth={2.5} />
        </button>
      </div>

      <Row label="Channel">
        <div className="flex flex-wrap gap-1">
          {CHANNELS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => set({ channel: c.id })}
              className={`text-[10px] font-mono-riso uppercase tracking-[0.08em] px-1.5 py-0.5 border-2 border-[#111111] transition-none ${
                layer.channel === c.id
                  ? "bg-[#111111] text-[#F4F1EA]"
                  : "bg-[#F4F1EA] hover:bg-[#111111] hover:text-[#F4F1EA]"
              }`}
              data-testid={`layer-${index + 1}-channel-${c.id}`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </Row>

      <Row label="Mode">
        <div className="flex gap-1">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => set({ mode: m.id })}
              className={`flex-1 text-[10px] font-mono-riso uppercase tracking-[0.08em] px-1.5 py-1 border-2 border-[#111111] transition-none ${
                layer.mode === m.id
                  ? "bg-[#111111] text-[#F4F1EA]"
                  : "bg-[#F4F1EA] hover:bg-[#111111] hover:text-[#F4F1EA]"
              }`}
              data-testid={`layer-${index + 1}-mode-${m.id}`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </Row>

      <SliderRow
        label="Threshold"
        value={layer.threshold}
        min={0}
        max={1}
        step={0.01}
        onChange={(v) => set({ threshold: v })}
        testId={`layer-${index + 1}-threshold`}
      />
      <SliderRow
        label="Contrast"
        value={layer.contrast}
        min={0.2}
        max={3}
        step={0.05}
        onChange={(v) => set({ contrast: v })}
        testId={`layer-${index + 1}-contrast`}
      />
      <SliderRow
        label="Density"
        value={layer.density}
        min={0}
        max={1.5}
        step={0.05}
        onChange={(v) => set({ density: v })}
        testId={`layer-${index + 1}-density`}
      />
      {layer.mode === "halftone" && (
        <>
          <SliderRow
            label="Dot Size"
            value={layer.dotSize}
            min={2}
            max={20}
            step={1}
            onChange={(v) => set({ dotSize: v })}
            testId={`layer-${index + 1}-dotsize`}
          />
          <SliderRow
            label="Angle"
            value={layer.angle}
            min={0}
            max={90}
            step={1}
            onChange={(v) => set({ angle: v })}
            testId={`layer-${index + 1}-angle`}
          />
        </>
      )}
    </div>
  );
}

function SliderRow({ label, value, min, max, step, onChange, testId }) {
  return (
    <div className="grid grid-cols-[80px_1fr_42px] items-center gap-2">
      <div className="text-[10px] font-mono-riso uppercase tracking-[0.12em] text-[#555]">
        {label}
      </div>
      <input
        type="range"
        className="riso-slider"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        data-testid={testId}
      />
      <div className="text-[10px] font-mono-riso text-right tabular-nums">
        {typeof value === "number" ? value.toFixed(step < 1 ? 2 : 0) : value}
      </div>
    </div>
  );
}

function pickContrast(hex) {
  const h = hex.replace("#", "");
  const r = parseInt(h.substr(0, 2), 16);
  const g = parseInt(h.substr(2, 2), 16);
  const b = parseInt(h.substr(4, 2), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.55 ? "#111111" : "#F4F1EA";
}
