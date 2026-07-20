import { useState } from "react";
import { Bookmark, Trash2, Plus } from "lucide-react";

export function RecipesPanel({ recipes, onSave, onApply, onDelete }) {
  const [name, setName] = useState("");

  const submit = () => {
    const v = name.trim();
    if (!v) return;
    onSave(v);
    setName("");
  };

  return (
    <div className="border-b-2 border-[#111111] p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Bookmark size={12} strokeWidth={2.5} />
          <h2 className="font-display text-sm font-bold uppercase tracking-tight">
            Recipes
          </h2>
        </div>
        <span className="text-[10px] font-mono-riso uppercase tracking-[0.14em] text-[#555]">
          {recipes.length} SAVED
        </span>
      </div>

      <div className="flex gap-1 mb-3">
        <input
          type="text"
          placeholder="NAME YOUR RECIPE…"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") submit();
          }}
          className="flex-1 border-2 border-[#111111] rounded-none px-2 py-1.5 text-[11px] font-mono-riso uppercase tracking-[0.06em] bg-white outline-none focus:bg-[#FFE800]"
          data-testid="recipe-name-input"
          maxLength={30}
        />
        <button
          type="button"
          onClick={submit}
          disabled={!name.trim()}
          className="btn-riso"
          data-testid="recipe-save-button"
        >
          <Plus size={12} strokeWidth={2.5} /> Save
        </button>
      </div>

      {recipes.length === 0 ? (
        <div className="text-[10px] font-mono-riso uppercase tracking-[0.12em] text-[#555] leading-relaxed">
          Save the current plates, paper, misreg &amp; grain as a recipe. Apply
          it to any new upload with one tap.
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          {recipes.map((r) => (
            <div
              key={r.id}
              className="flex items-center gap-1 border-2 border-[#111111] bg-[#F4F1EA]"
              data-testid={`recipe-item-${r.id}`}
            >
              <button
                type="button"
                onClick={() => onApply(r)}
                className="flex-1 flex items-center justify-between gap-2 px-2 py-1.5 hover:bg-[#111111] hover:text-[#F4F1EA] transition-none"
                data-testid={`recipe-apply-${r.id}`}
                title={`Apply recipe: ${r.name}`}
              >
                <span className="text-[11px] font-mono-riso uppercase tracking-[0.08em] font-bold truncate">
                  {r.name}
                </span>
                <span className="flex -space-x-1.5 shrink-0">
                  {r.layers.slice(0, 4).map((l, i) => (
                    <span
                      key={i}
                      className="w-3.5 h-3.5 border-2 border-[#111111]"
                      style={{ background: l.ink.hex }}
                    />
                  ))}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onDelete(r.id)}
                className="border-l-2 border-[#111111] w-7 h-full min-h-[28px] flex items-center justify-center hover:bg-[#FF48B0]"
                data-testid={`recipe-delete-${r.id}`}
                title="Delete recipe"
              >
                <Trash2 size={11} strokeWidth={2.5} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
