import { useCallback, useRef, useState } from "react";
import { Upload, Image as ImageIcon } from "lucide-react";

export function UploadZone({ onFile }) {
  const ref = useRef(null);
  const [drag, setDrag] = useState(false);

  const handleFiles = useCallback(
    (files) => {
      if (!files || !files.length) return;
      const f = files[0];
      if (!/(png|jpe?g|svg|webp|gif)/i.test(f.type + " " + f.name)) return;
      onFile(f);
    },
    [onFile]
  );

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDrag(true);
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        handleFiles(e.dataTransfer.files);
      }}
      className={`relative border-2 border-dashed border-[#111111] bg-[#F4F1EA] w-full max-w-[560px] aspect-[4/3] flex flex-col items-center justify-center gap-4 p-8 transition-none ${
        drag ? "bg-[#FFE800]" : ""
      }`}
      data-testid="upload-dropzone"
    >
      <div className="border-2 border-[#111111] w-14 h-14 flex items-center justify-center bg-[#F4F1EA]">
        <Upload size={22} strokeWidth={2.5} />
      </div>
      <div className="text-center">
        <div className="font-display text-2xl md:text-3xl font-black uppercase tracking-tighter">
          Drop file to riso
        </div>
        <div className="text-[11px] font-mono-riso uppercase tracking-[0.14em] text-[#555] mt-1">
          .PNG · .JPG · .SVG · .WEBP · MAX ~10MB
        </div>
      </div>
      <button
        type="button"
        className="btn-riso primary"
        onClick={() => ref.current?.click()}
        data-testid="upload-choose-button"
      >
        <ImageIcon size={12} strokeWidth={2.5} /> Choose file
      </button>
      <input
        ref={ref}
        type="file"
        accept="image/png,image/jpeg,image/svg+xml,image/webp,image/gif"
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
        data-testid="upload-file-input"
      />
      <div className="absolute -top-2 -left-2 bg-[#FF48B0] border-2 border-[#111111] px-2 py-0.5 text-[10px] font-mono-riso uppercase tracking-[0.14em] font-bold">
        NO UPLOAD · CLIENT-SIDE
      </div>
    </div>
  );
}
