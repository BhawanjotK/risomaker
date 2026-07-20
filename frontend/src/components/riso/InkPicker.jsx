import { useState } from "react";
import { RISO_INKS } from "@/lib/palette";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import { ChevronDown } from "lucide-react";

export function InkSwatch({ hex, size = 24, testId }) {
  return (
    <span
      data-testid={testId}
      className="inline-block border-2 border-[#111111]"
      style={{ background: hex, width: size, height: size }}
    />
  );
}

export function InkPicker({ ink, onChange, label = "INK", testId }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-testid={testId}
          className="w-full flex items-center justify-between gap-2 border-2 border-[#111111] bg-[#F4F1EA] px-2 py-1.5 hover:bg-[#111111] hover:text-[#F4F1EA] transition-none"
        >
          <span className="flex items-center gap-2">
            <InkSwatch hex={ink.hex} size={18} />
            <span className="font-mono-riso text-[11px] uppercase tracking-[0.08em] truncate max-w-[110px]">
              {ink.name}
            </span>
          </span>
          <ChevronDown size={12} strokeWidth={2.5} />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={4}
        className="w-[260px] p-0 border-2 border-[#111111] rounded-none bg-[#F4F1EA]"
      >
        <div className="p-2 border-b-2 border-[#111111] text-[11px] font-mono-riso uppercase tracking-[0.14em]">
          {label} — RISO INKS ({RISO_INKS.length})
        </div>
        <div className="grid grid-cols-5 gap-1 p-2 max-h-[300px] overflow-y-auto scroll-thin">
          {RISO_INKS.map((r) => {
            const active = r.hex === ink.hex;
            return (
              <button
                key={r.hex}
                type="button"
                data-testid={`ink-option-${r.hex.slice(1)}`}
                onClick={() => {
                  onChange(r);
                  setOpen(false);
                }}
                title={r.name}
                className={`h-9 w-full border-2 ${
                  active ? "border-[#FF48B0]" : "border-[#111111]"
                } transition-none hover:scale-[0.95]`}
                style={{ background: r.hex }}
              />
            );
          })}
        </div>
        <div className="border-t-2 border-[#111111] px-2 py-1.5 flex items-center gap-2">
          <span className="text-[10px] font-mono-riso uppercase tracking-[0.14em]">
            HEX
          </span>
          <input
            data-testid="ink-custom-hex"
            type="text"
            defaultValue={ink.hex}
            className="flex-1 border-2 border-[#111111] rounded-none px-2 py-0.5 text-[11px] font-mono-riso bg-white outline-none focus:bg-[#FFE800]"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                const v = e.currentTarget.value.trim();
                if (/^#?[0-9a-f]{6}$/i.test(v)) {
                  const hex = v.startsWith("#") ? v : `#${v}`;
                  onChange({ name: "Custom", hex: hex.toUpperCase() });
                  setOpen(false);
                }
              }
            }}
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}
