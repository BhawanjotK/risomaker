# RISO/LAB — PRD

## Original Problem Statement
"need to build something that turns uploaded png or vector into a risograph where colors and other things can be adjusted later on + the color layers can be separated"

## User Choices (Feb 2026)
- Extended Risograph ink palette (~25 authentic Riso ink hexes)
- Both halftone dots and Bayer/ordered dithering — user toggles per layer
- Up to 4 separable color plates
- Export: combined PNG + separated PNG per layer + separated SVG per layer
- 100% client-side processing (no AI, no backend calls)

## Architecture
- 100% client-side React app. Backend is left untouched (existing status endpoint kept).
- Image processing pipeline in `src/lib/riso.js`:
  1. Upload PNG/JPG/SVG/WEBP → draw to source canvas.
  2. For each layer: extract CMYK-or-luminance density map → adjust contrast/threshold/density → render via halftone (angled dots) OR Bayer 8×8 dither OR flat alpha.
  3. Composite layers on paper color via `multiply` blend, add optional grain + misregistration.
- SVG export: halftone mode outputs real vector `<circle>` elements (true separated print plates); dither/flat mode embeds colored PNG in SVG wrapper.

## What's Built (2026-02)
- Brutalist print-studio UI (Syne + IBM Plex Mono, exposed 2px grid, hard shadows, paper grain)
- Drag/drop or click upload for PNG/JPG/SVG/WEBP
- 25-ink Riso palette picker per layer + custom hex input
- Per-layer controls: channel (K/C/M/Y/Luminance), mode (halftone/dither/flat), threshold, contrast, density, dot size, angle, visibility toggle, add/remove
- Global controls: paper color (5 stocks), misregistration slider, grain slider
- 4 one-tap presets (MONO PINK, BLUE/RED, CMYK RISO, ZINE CLASSIC)
- Export: combined PNG, all separated PNGs, all separated SVGs; also per-layer PNG/SVG buttons
- Live re-render on any control change (debounced)

## Backlog (P1)
- Drag-to-reorder layers
- Larger source canvas / export at original resolution
- Vector SVG output for dither mode (rects) as toggle
- Save/load riso "recipes" locally (localStorage)
- Split-view before/after slider

## Backlog (P2)
- Real potrace SVG tracer for original vector look
- Print-ready CMYK PDF export
- Community share URL
